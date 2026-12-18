import { describe, expect, it } from 'vitest';
import { MCP_SETTINGS } from '../contracts/index.js';
import { SETTING_NAMES, settingsOf } from './settings.js';

const KEY = 'xd_key_live_spec';

describe('the settings', () => {
  it('are named as the contracts name them, which the docs’ page tells', () => {
    expect(SETTING_NAMES).toEqual({
      key: MCP_SETTINGS.key.name,
      url: MCP_SETTINGS.url.name,
      root: MCP_SETTINGS.root.name,
    });
  });

  it('give the key alone, with no address and no folder, where nothing else is set', () => {
    expect(settingsOf({ [SETTING_NAMES.key]: KEY })).toEqual({
      apiKey: KEY,
      apiUrl: null,
      root: null,
    });
  });

  it('read the address and an absolute folder, and take a blank value as unset', () => {
    expect(
      settingsOf({
        [SETTING_NAMES.key]: ` ${KEY} `,
        [SETTING_NAMES.url]: 'https://api.example.com',
        [SETTING_NAMES.root]: '/srv/files',
      }),
    ).toEqual({ apiKey: KEY, apiUrl: 'https://api.example.com', root: '/srv/files' });
    expect(
      settingsOf({
        [SETTING_NAMES.key]: KEY,
        [SETTING_NAMES.url]: '  ',
        [SETTING_NAMES.root]: '',
      }),
    ).toEqual({ apiKey: KEY, apiUrl: null, root: null });
  });

  it('refuse a start with no key, naming the setting', () => {
    expect(() => settingsOf({})).toThrow(SETTING_NAMES.key);
    expect(() => settingsOf({ [SETTING_NAMES.key]: ' ' })).toThrow(SETTING_NAMES.key);
  });

  it('refuse a folder that is not an absolute path, naming the setting, since the working directory is where the host started', () => {
    expect(() => settingsOf({ [SETTING_NAMES.key]: KEY, [SETTING_NAMES.root]: 'files' })).toThrow(
      SETTING_NAMES.root,
    );
  });
});
