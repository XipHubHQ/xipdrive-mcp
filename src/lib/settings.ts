/**
 * What the server is told by its environment: the team's API key, which only the
 * environment holds; where the public API answers; and the one folder the server reads files from.
 * Each name is written once, in the contracts (`MCP_SETTINGS`), with what it is. The key has no default, and neither has the folder: a stdio
 * server starts wherever its host starts it, which may be a person's home or `/`, so with no folder
 * named it reads no file.
 */
import path from 'node:path';
import { MCP_SETTINGS } from '../contracts/index.js';

/** The names of the environment variables the server reads. */
export const SETTING_NAMES = {
  key: MCP_SETTINGS.key.name,
  url: MCP_SETTINGS.url.name,
  root: MCP_SETTINGS.root.name,
} as const;

export interface Settings {
  /** The team's API key, of scope `pins`. */
  readonly apiKey: string;
  /** Where the public API answers; null for the SDK's own address. */
  readonly apiUrl: string | null;
  /** The one folder the server reads files from, as an absolute path; null where none is named. */
  readonly root: string | null;
}

/** A variable's value, or null where it is unset or blank. */
function valueOf(env: Readonly<Record<string, string | undefined>>, name: string): string | null {
  const value = env[name]?.trim() ?? '';
  return value === '' ? null : value;
}

/** The settings `env` gives; the key unset, or a folder that is not an absolute path, is a refusal. */
export function settingsOf(env: Readonly<Record<string, string | undefined>>): Settings {
  const apiKey = valueOf(env, SETTING_NAMES.key);
  if (apiKey === null) throw new Error(`${SETTING_NAMES.key} is not set.`);
  const root = valueOf(env, SETTING_NAMES.root);
  if (root !== null && !path.isAbsolute(root)) {
    throw new Error(`${SETTING_NAMES.root} is not an absolute path.`);
  }
  return { apiKey, apiUrl: valueOf(env, SETTING_NAMES.url), root };
}
