import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client as McpClient } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { boot } from './boot.js';
import { SETTING_NAMES } from './settings.js';

const KEY = 'xd_key_live_spec';

let folder = '';

beforeEach(async () => {
  folder = await realpath(await mkdtemp(path.join(tmpdir(), 'xipdrive-mcp-boot-')));
  await mkdir(path.join(folder, 'root'));
  await writeFile(path.join(folder, 'plain.txt'), 'a file, not a folder');
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

/** An agent's client and the transport the server is to be started on. */
function pair(): { agent: McpClient; toAgent: InMemoryTransport; toServer: InMemoryTransport } {
  const [toAgent, toServer] = InMemoryTransport.createLinkedPair();
  return { agent: new McpClient({ name: 'spec', version: '0.0.0' }), toAgent, toServer };
}

describe('the server started', () => {
  it('serves its tools to an agent where the key is set, with no folder named', async () => {
    const { agent, toAgent, toServer } = pair();
    await boot({ [SETTING_NAMES.key]: KEY }, toServer);
    await agent.connect(toAgent);
    const { tools } = await agent.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(['get_publication', 'upload_file']);
    await agent.close();
  });

  it('refuses to start without the key, or with a folder that is no absolute path or no folder', async () => {
    await expect(boot({}, pair().toServer)).rejects.toThrow(SETTING_NAMES.key);
    await expect(
      boot({ [SETTING_NAMES.key]: KEY, [SETTING_NAMES.root]: 'root' }, pair().toServer),
    ).rejects.toThrow(SETTING_NAMES.root);
    await expect(
      boot(
        { [SETTING_NAMES.key]: KEY, [SETTING_NAMES.root]: path.join(folder, 'plain.txt') },
        pair().toServer,
      ),
    ).rejects.toThrow(`${SETTING_NAMES.root} is not a folder.`);
    await expect(
      boot(
        { [SETTING_NAMES.key]: KEY, [SETTING_NAMES.root]: path.join(folder, 'missing') },
        pair().toServer,
      ),
    ).rejects.toThrow(`${SETTING_NAMES.root} is not a folder.`);
  });

  it('starts with a folder that is itself a link, resolved once to its real path', async () => {
    await symlink(path.join(folder, 'root'), path.join(folder, 'link'));
    const { agent, toAgent, toServer } = pair();
    await boot(
      { [SETTING_NAMES.key]: KEY, [SETTING_NAMES.root]: path.join(folder, 'link') },
      toServer,
    );
    await agent.connect(toAgent);
    const result = await agent.callTool({
      name: 'upload_file',
      arguments: { path: '../plain.txt' },
    });
    expect(result).toHaveProperty('isError', true);
    await agent.close();
  });
});
