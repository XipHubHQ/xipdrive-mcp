/**
 * The package's entry: what a program that starts the server by itself imports, the
 * server's making and its start, and the settings it reads, and nothing else of the package.
 */
import { describe, expect, it } from 'vitest';
import * as entry from './index.js';

describe('the package entry', () => {
  it('gives the server, its start and its settings, and nothing else', () => {
    expect(Object.keys(entry).sort()).toEqual([
      'SETTING_NAMES',
      'boot',
      'createServer',
      'settingsOf',
    ]);
  });
});
