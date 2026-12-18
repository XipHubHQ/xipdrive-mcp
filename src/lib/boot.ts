/**
 * The server started: its settings read from the environment, the folder it reads
 * files from, where one is named, resolved once to its real path and checked to be a folder, the
 * SDK's client made with the key, and the tools served over `transport`, standard input and output
 * unless another is given. A setting that is wrong ends it here, before any tool is offered. Standard
 * output belongs to the protocol, so what the server tells of itself goes to standard error.
 */
import { realpath, stat } from 'node:fs/promises';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js';
import { createClient } from '@xiphub/xipdrive-sdk';
import { createServer } from './server.js';
import { SETTING_NAMES, settingsOf } from './settings.js';

/** The real path of the folder `root` names, which may itself be a link. */
async function folderAt(root: string): Promise<string> {
  const real = await realpath(root).catch(() => null);
  const isFolder = real !== null && (await stat(real)).isDirectory();
  if (real === null || !isFolder) throw new Error(`${SETTING_NAMES.root} is not a folder.`);
  return real;
}

export async function boot(
  env: Readonly<Record<string, string | undefined>>,
  transport: Transport = new StdioServerTransport(),
): Promise<McpServer> {
  const settings = settingsOf(env);
  const root = settings.root === null ? null : await folderAt(settings.root);
  const client = createClient({
    apiKey: settings.apiKey,
    ...(settings.apiUrl === null ? {} : { baseUrl: settings.apiUrl }),
  });
  const server = createServer({ client, root, log: (line) => process.stderr.write(`${line}\n`) });
  await server.connect(transport);
  return server;
}
