/**
 * The MCP server's tools, which let an AI agent pin files through XipDrive with a
 * team's API key: `upload_file` and `get_publication`, each one operation of the public API's
 * `pins` scope, called through the SDK's client. A tool's answer is the API's, its refusal the
 * SDK's own text, a status and a code, and nothing of the API's is decided here.
 */
import { createRequire } from 'node:module';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { ItemName, MCP_TOOLS, MediaType, Ulid } from '../contracts/index.js';
import { XipDriveError, type Client } from '@xiphub/xipdrive-sdk';
import { z } from 'zod';
import { openUnder } from './files.js';
import { Refusal } from './refusal.js';
import { uploadFile } from './upload.js';

/** The package's own manifest, where its version has its one home. */
const MANIFEST_FILE: unknown = createRequire(import.meta.url)('../../package.json');
const MANIFEST = z.object({ version: z.string() }).parse(MANIFEST_FILE);

export interface ServerOptions {
  /** The SDK's client, made with the team's key. */
  readonly client: Client;
  /** The one folder `upload_file` reads from, as a real path; null where none is named, and it reads none. */
  readonly root: string | null;
  /** The `fetch` the parts are sent by: the global one unless given. */
  readonly fetch?: typeof globalThis.fetch | undefined;
  /** The clock a part URL's end is read against, in milliseconds: `Date.now` unless given. */
  readonly now?: (() => number) | undefined;
  /** Where a failure no refusal names is told, a line of text: nowhere unless given. */
  readonly log?: ((line: string) => void) | undefined;
}

/**
 * What a refusal says to the agent: the API's, as the SDK tells it, a status and a code with the
 * path of each problem; the server's own, its code; and for any other failure, a code too, the
 * failure itself going to `log`, which is never the key.
 */
function refusalOf(failure: unknown, log: (line: string) => void): string {
  if (failure instanceof XipDriveError) {
    const paths = failure.details.map((detail) => detail.path);
    return paths.length === 0 ? failure.message : `${failure.message}: ${paths.join(', ')}`;
  }
  if (failure instanceof Refusal) return failure.code;
  log(failure instanceof Error ? failure.message : String(failure));
  return 'unexpected_error' satisfies Refusal['code'];
}

/** A tool's result: `run`'s value as the answer, or what stopped it as an error the agent reads. */
async function resultOf(
  run: () => Promise<Record<string, unknown>>,
  log: (line: string) => void,
): Promise<CallToolResult> {
  try {
    const value = await run();
    return { content: [{ type: 'text', text: JSON.stringify(value) }], structuredContent: value };
  } catch (failure) {
    return { isError: true, content: [{ type: 'text', text: refusalOf(failure, log) }] };
  }
}

/** The server whose tools call the public API through `options.client`. */
export function createServer(options: ServerOptions): McpServer {
  const server = new McpServer({ name: 'xipdrive', version: MANIFEST.version });
  const log = options.log ?? (() => undefined);

  const { upload, publication } = MCP_TOOLS;

  server.registerTool(
    upload.name,
    {
      title: upload.title,
      description: upload.description,
      inputSchema: {
        path: z.string().min(1).describe(upload.inputs.path),
        name: ItemName.optional().describe(upload.inputs.name),
        media_type: MediaType.optional().describe(upload.inputs.media_type),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    ({ path, name, media_type: mediaType }) =>
      resultOf(async () => {
        if (options.root === null) throw new Refusal('root_unset');
        const file = await openUnder(options.root, path);
        try {
          return await uploadFile(options.client, file, {
            name,
            mediaType,
            fetch: options.fetch,
            now: options.now,
          });
        } finally {
          await file.handle.close();
        }
      }, log),
  );

  server.registerTool(
    publication.name,
    {
      title: publication.title,
      description: publication.description,
      inputSchema: {
        publication_id: Ulid.describe(publication.inputs.publication_id),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    ({ publication_id: publicationId }) =>
      resultOf(() => options.client.getPublication({ publication_id: publicationId }), log),
  );

  return server;
}
