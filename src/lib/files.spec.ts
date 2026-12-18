import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openUnder, type OpenedFile } from './files.js';
import { Refusal } from './refusal.js';

let base = '';
let root = '';

/** The text a file holds, read from its handle, which is then closed. */
async function textOf(file: OpenedFile): Promise<string> {
  const bytes = new Uint8Array(file.size);
  await file.handle.read(bytes, 0, file.size, 0);
  await file.handle.close();
  return new TextDecoder().decode(bytes);
}

beforeEach(async () => {
  base = await realpath(await mkdtemp(path.join(tmpdir(), 'xipdrive-mcp-files-')));
  root = path.join(base, 'root');
  await mkdir(path.join(root, 'docs'), { recursive: true });
  await mkdir(path.join(base, 'outside'));
  await mkdir(path.join(base, 'root-other'));
  await writeFile(path.join(root, 'note.txt'), 'inside');
  await writeFile(path.join(root, 'docs', 'plan.txt'), 'plan');
  await writeFile(path.join(base, 'outside', 'secret.txt'), 'secret');
  await writeFile(path.join(base, 'root-other', 'file.txt'), 'sibling');
});

afterEach(async () => {
  await rm(base, { recursive: true, force: true });
});

describe('a file under the root', () => {
  it('is opened by a path taken from the root, with its size and name read from the one handle', async () => {
    const file = await openUnder(root, 'note.txt');
    expect(file.name).toBe('note.txt');
    expect(file.size).toBe(6);
    expect(await textOf(file)).toBe('inside');
  });

  it('is opened in a folder of the root, and by an absolute path under it', async () => {
    expect(await textOf(await openUnder(root, 'docs/plan.txt'))).toBe('plan');
    expect(await textOf(await openUnder(root, path.join(root, 'docs', 'plan.txt')))).toBe('plan');
  });

  it('is opened through a link that stays under the root, by its real name', async () => {
    await symlink(path.join(root, 'docs', 'plan.txt'), path.join(root, 'alias.txt'));
    const file = await openUnder(root, 'alias.txt');
    expect(file.name).toBe('plan.txt');
    await file.handle.close();
  });
});

describe('a path that names no file under the root', () => {
  it.each<[string, () => string]>([
    ['one that climbs out of it', () => '../outside/secret.txt'],
    ['an absolute one outside it', () => path.join(base, 'outside', 'secret.txt')],
    [
      "one in a sibling folder whose name starts with the root's",
      () => path.join(base, 'root-other', 'file.txt'),
    ],
    ['the root itself', () => '.'],
    ['a folder of it', () => 'docs'],
    ['one that is missing', () => 'missing.txt'],
  ])('is refused: %s', async (_case, requested) => {
    await expect(openUnder(root, requested())).rejects.toMatchObject({ code: 'file_refused' });
  });

  it('is refused with the same code whether it is outside the root or missing', async () => {
    const outside = await openUnder(root, '../outside/secret.txt').catch((error: unknown) => error);
    const missing = await openUnder(root, 'missing.txt').catch((error: unknown) => error);
    expect(outside).toBeInstanceOf(Refusal);
    expect(missing).toEqual(outside);
  });

  it('is refused through a link out of the root, to a file or to a folder', async () => {
    await symlink(path.join(base, 'outside', 'secret.txt'), path.join(root, 'leak.txt'));
    await symlink(path.join(base, 'outside'), path.join(root, 'leaks'));
    await expect(openUnder(root, 'leak.txt')).rejects.toBeInstanceOf(Refusal);
    await expect(openUnder(root, 'leaks/secret.txt')).rejects.toBeInstanceOf(Refusal);
  });

  it('is refused when it is a named pipe, which is never read and never waited for', async () => {
    execFileSync('mkfifo', [path.join(root, 'pipe')]);
    await expect(openUnder(root, 'pipe')).rejects.toBeInstanceOf(Refusal);
  });
});
