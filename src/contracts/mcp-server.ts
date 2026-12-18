import { PUBLIC_API_URL } from './public-api.js';
export const MCP_SETTINGS = {
  key: {
    name: 'XIPDRIVE_API_KEY',
    needed: 'yes',
    what: "A team's API key of scope `pins`. Without it the server does not start.",
  },
  root: {
    name: 'XIPDRIVE_MCP_ROOT',
    needed: 'for `upload_file`',
    what: 'The absolute path of the one folder `upload_file` reads files from. With it unset, `upload_file` refuses with `root_unset`.',
  },
  url: {
    name: 'XIPDRIVE_API_URL',
    needed: 'no',
    what: `Where the public API answers: \`${PUBLIC_API_URL}\` without it.`,
  },
} as const;
export const MCP_TOOLS = {
  upload: {
    name: 'upload_file',
    title: 'Upload a file and pin it',
    description:
      "Uploads a file from the folder this server reads, into the key's folder or space, and asks its pin. Answers the publication, which `get_publication` reads until its `state` is `live`, when `ipfs_url` and `https_url` carry the file's address.",
    inputs: {
      path: "The file's path, taken from the folder this server reads; nothing outside it.",
      name: "The file's name; its own name without it.",
      media_type: 'Its media type, such as `image/png`.',
    },
    input: '`path`; `name` and `media_type`, each optional',
    answers: 'The publication: its `state` is `asked` until the pin is made.',
  },
  publication: {
    name: 'get_publication',
    title: 'Read a publication',
    description:
      'Reads a publication this key made: its `state`, what the virus check says of the file, and, once it is `live`, its `ipfs_url` and `https_url`.',
    inputs: {
      publication_id: "The publication's id, as `upload_file` answered it.",
    },
    input: '`publication_id`',
    answers: 'The publication: `ipfs_url` and `https_url` once it is `live`.',
  },
} as const;
export const MCP_REFUSALS = [
  {
    code: 'file_refused',
    what: 'The path names no regular file under the folder: it is missing, outside, a folder, or a pipe.',
  },
  { code: 'root_unset', what: `\`${MCP_SETTINGS.root.name}\` is not set.` },
  { code: 'part_refused', what: "The storage refused a part's bytes." },
  { code: 'part_etag_missing', what: 'The storage took a part and gave no `ETag` for it.' },
  { code: 'part_url_missing', what: 'The API gave no URL for a part it was asked to sign.' },
  { code: 'file_changed', what: 'The file ended before the size it was opened with.' },
  {
    code: 'unexpected_error',
    what: "Something else stopped the tool; the server's log, on standard error, says what.",
  },
] as const;
export type McpRefusalCode = (typeof MCP_REFUSALS)[number]['code'];
