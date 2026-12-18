/**
 * The files the server may read: those under one folder, the root. A file's bytes
 * become a public pin, so an agent's path is trusted no further than that folder: it is taken from
 * the root, its links are followed, and a file whose real path is not under the root is refused,
 * as a missing one is, with the same code, so the agent learns nothing of what lies outside it. The
 * file is opened once, and its size and every part of its bytes are read from that one handle.
 */
import { constants } from 'node:fs';
import { open, realpath, type FileHandle } from 'node:fs/promises';
import path from 'node:path';
import { Refusal } from './refusal.js';

/**
 * How a file is opened: for reading only; without waiting, so that a named pipe, which a read open
 * holds until something writes to it, is opened to be refused; and without following a link, so
 * that a link put in the path's place after it was checked is refused too.
 */
const OPEN_FLAGS = constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW;

/** A file the server reads, opened: its size, its name and the handle its bytes are read from. */
export interface OpenedFile {
  readonly handle: FileHandle;
  readonly size: number;
  /** The file's name, the last segment of its real path. */
  readonly name: string;
}

/** Whether `target` is below `root`, never `root` itself: `path.relative` says, so `/root-other` is not below `/root`. */
function isBelow(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return (
    relative !== '' &&
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

/**
 * The regular file `requested` names, taken from `root`, which is a real path, opened for reading;
 * the caller closes its handle. A directory, a pipe, a device and a link out of the root are none.
 */
export async function openUnder(root: string, requested: string): Promise<OpenedFile> {
  const real = await realpath(path.resolve(root, requested)).catch(() => null);
  if (real === null || !isBelow(root, real)) throw new Refusal('file_refused');
  const handle = await open(real, OPEN_FLAGS).catch(() => null);
  if (handle === null) throw new Refusal('file_refused');
  const stats = await handle.stat();
  if (!stats.isFile()) {
    await handle.close();
    throw new Refusal('file_refused');
  }
  return { handle, size: stats.size, name: path.basename(real) };
}
