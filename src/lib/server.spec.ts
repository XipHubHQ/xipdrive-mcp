import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client as McpClient } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { CallToolResultSchema, type CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { MCP_TOOLS } from '../contracts/index.js';
import { createClient } from '@xiphub/xipdrive-sdk';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from './server.js';
import { refusalAnswer, stubFetch, type Sent } from '../testing/fetch.js';
import {
  API_KEY,
  PUBLICATION,
  PUBLICATION_ID,
  clock,
  routesOf,
  uploadsApi,
  type Opening,
} from '../testing/uploads.js';

let folder = '';
let agent: McpClient | null = null;

/** The server over a linked pair of transports, an agent's client connected to it, and the requests made. */
async function serving(options: {
  root: string | null;
  opening?: Opening;
  override?: (sent: Sent) => Response | null;
}) {
  const api = uploadsApi(options.opening ?? { size: 5, partSize: 16_777_216, carried: 1 });
  const stub = stubFetch((sent) => options.override?.(sent) ?? api(sent));
  const logged: string[] = [];
  const server = createServer({
    client: createClient({ apiKey: API_KEY, fetch: stub.fetch }),
    root: options.root,
    fetch: stub.fetch,
    now: clock,
    log: (line) => logged.push(line),
  });
  const [toAgent, toServer] = InMemoryTransport.createLinkedPair();
  await server.connect(toServer);
  const mcp = new McpClient({ name: 'spec', version: '0.0.0' });
  agent = mcp;
  await mcp.connect(toAgent);
  const call = async (name: string, args: Record<string, unknown>) =>
    CallToolResultSchema.parse(await mcp.callTool({ name, arguments: args }));
  return { call, sent: stub.sent, agent: mcp, logged };
}

/** The description an input's schema carries, where it carries one. */
const descriptionOf = (schema: unknown): unknown =>
  typeof schema === 'object' && schema !== null && 'description' in schema
    ? schema.description
    : undefined;

/** What a result says, as text. */
const textOf = (result: CallToolResult): string =>
  result.content.map((part) => (part.type === 'text' ? part.text : '')).join('');

beforeEach(async () => {
  folder = await realpath(await mkdtemp(path.join(tmpdir(), 'xipdrive-mcp-server-')));
  await mkdir(path.join(folder, 'root'));
  await writeFile(path.join(folder, 'root', 'note.txt'), 'hello');
  await writeFile(path.join(folder, 'secret.txt'), 'secret');
});

afterEach(async () => {
  await agent?.close();
  agent = null;
  await rm(folder, { recursive: true, force: true });
});

describe('the server', () => {
  it('offers the two tools, each with its input', async () => {
    const { agent: connected } = await serving({ root: null });
    const { tools } = await connected.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(['get_publication', 'upload_file']);
    const uploadFileTool = tools.find((tool) => tool.name === 'upload_file');
    expect(Object.keys(uploadFileTool?.inputSchema.properties ?? {}).sort()).toEqual([
      'media_type',
      'name',
      'path',
    ]);
    expect(uploadFileTool?.inputSchema.required).toEqual(['path']);
  });

  it('offers each tool with the title and the words the contracts give it, each input described', async () => {
    const { agent: connected } = await serving({ root: null });
    const { tools } = await connected.listTools();
    for (const expected of Object.values(MCP_TOOLS)) {
      const offered = tools.find((tool) => tool.name === expected.name);
      expect(offered?.title).toBe(expected.title);
      expect(offered?.description).toBe(expected.description);
      const described = Object.fromEntries(
        Object.entries(offered?.inputSchema.properties ?? {}).map(([input, schema]) => [
          input,
          descriptionOf(schema),
        ]),
      );
      expect(described).toEqual(expected.inputs);
    }
  });

  it('uploads a file under the root and answers its publication, as the API gave it', async () => {
    const { call, sent } = await serving({ root: path.join(folder, 'root') });
    const result = await call('upload_file', { path: 'note.txt', media_type: 'text/plain' });
    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toEqual(PUBLICATION);
    expect(JSON.parse(textOf(result))).toEqual(PUBLICATION);
    expect(routesOf(sent)).toEqual([
      'POST /uploads',
      'PUT /part-1',
      expect.stringMatching(/complete$/),
    ]);
  });

  it('refuses a path outside the root as an error the agent reads, and sends no request', async () => {
    const { call, sent } = await serving({ root: path.join(folder, 'root') });
    const result = await call('upload_file', { path: '../secret.txt' });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('file_refused');
    expect(sent).toEqual([]);
  });

  it('refuses every file where no root is named, with a code', async () => {
    const { call, sent } = await serving({ root: null });
    const result = await call('upload_file', { path: 'note.txt' });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('root_unset');
    expect(sent).toEqual([]);
  });

  it("tells the API's refusal as its status and code, and never the key", async () => {
    const { call } = await serving({
      root: path.join(folder, 'root'),
      override: () => refusalAnswer(402, 'pinning_card_needed'),
    });
    const result = await call('upload_file', { path: 'note.txt' });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('402 pinning_card_needed');
    expect(JSON.stringify(result)).not.toContain(API_KEY);
  });

  it('tells a failure no refusal names as a code, and the failure to its log, never the key', async () => {
    const { call, logged } = await serving({
      root: path.join(folder, 'root'),
      override: (sent) => {
        if (sent.method === 'PUT') throw new TypeError('fetch failed');
        return null;
      },
    });
    const result = await call('upload_file', { path: 'note.txt' });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('unexpected_error');
    expect(logged).toEqual(['fetch failed']);
    expect(JSON.stringify([result, logged])).not.toContain(API_KEY);
  });

  it('reads a publication, and tells a refusal of the read the same way', async () => {
    const { call, sent } = await serving({ root: null });
    const read = await call('get_publication', { publication_id: PUBLICATION_ID });
    expect(read.structuredContent).toEqual(PUBLICATION);
    expect(routesOf(sent)).toEqual([`GET /publications/${PUBLICATION_ID}`]);

    const missing = await serving({
      root: null,
      override: () => refusalAnswer(404, 'resource_not_found'),
    });
    const refused = await missing.call('get_publication', { publication_id: PUBLICATION_ID });
    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toBe('404 resource_not_found');
  });
});
