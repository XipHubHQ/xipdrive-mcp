import { z } from 'zod';
import { namedOnce } from './commands.js';
import { FILE_KEYWORDS_MAX } from './keywords.js';
import { Ulid } from './primitives.js';
import type { PublicOperation } from './public-api.js';
import { ApiItem } from './public-items.js';
import { ApiValuesToSet } from './public-keywords.js';
import {
  ApiUpload,
  CompleteApiUpload,
  CreateApiUpload,
  SignApiUploadParts,
} from './public-uploads.js';
import {
  PART_SIZE_BYTES,
  PART_URL_SECONDS,
  SIGNED_PARTS_MAX,
  UPLOAD_EXPIRY_SECONDS,
  UploadPartUrls,
} from './transfers.js';
export const CompleteApiFileUpload = z
  .strictObject({
    ...CompleteApiUpload.shape,
    doc_type_id: Ulid.nullable()
      .optional()
      .describe(
        "The team's document type the file is made of, or null for none; the type its folder gives new files where it names none.",
      ),
    values: ApiValuesToSet.optional().describe('Values to set on the file as it is made.'),
    clear: z
      .array(Ulid)
      .max(FILE_KEYWORDS_MAX)
      .optional()
      .describe("The keywords that take no value, not even the folder's default's."),
  })
  .superRefine((body, context) => {
    namedOnce(body.values ?? [], body.clear ?? [], 'clear', context);
  });
export type CompleteApiFileUpload = z.infer<typeof CompleteApiFileUpload>;
const UPLOAD_ID = '01JCB8D4E5F6G7H8J9K0M1N2P3';
const FILE_ID = '01JCB8E5F6G7H8J9K0M1N2P3Q4';
const SPACE_ID = '01JCB8F6G7H8J9K0M1N2P3Q4R5';
const FOLDER_ID = '01JCB8G7H8J9K0M1N2P3Q4R5S6';
const TYPE_ID = '01JCB8H8J9K0M1N2P3Q4R5S6T7';
const KEYWORD_ID = '01JCB8J9K0M1N2P3Q4R5S6T7V8';
export const FILE_UPLOAD_OPERATIONS = [
  {
    id: 'createFileUpload',
    method: 'post',
    path: '/file-uploads',
    scope: 'files',
    summary: 'Open a file upload',
    description: `A file to upload into the key's folder or space. Send each part's bytes in one \`PUT\` to its URL and keep the \`ETag\` the \`PUT\` answers. Every part is \`part_size_bytes\` long but the last, which takes the rest. The answer signs the first ${String(SIGNED_PARTS_MAX)} parts; \`signFileUploadParts\` signs the others. For a key made as an editor.`,
    body: { schema: CreateApiUpload, example: { size_bytes: 524288, media_type: 'text/plain' } },
    answer: {
      kind: 'json',
      schema: ApiUpload,
      example: {
        id: UPLOAD_ID,
        size_bytes: 524288,
        part_size_bytes: PART_SIZE_BYTES,
        part_count: 1,
        expires_at: '2026-11-03T14:05:09.123Z',
        parts: [
          {
            part_number: 1,
            url: 'https://uploads.example.com/part-1?signature=…',
            expires_at: '2026-11-02T14:20:09.123Z',
          },
        ],
      },
      created: null,
    },
    refusals: ['upload_too_large', 'storage_full', 'subscription_required', 'key_unavailable'],
    answerAt: { '422': 'FileUploadOpenRefused' },
  },
  {
    id: 'signFileUploadParts',
    method: 'post',
    path: '/file-uploads/{upload_id}/parts',
    scope: 'files',
    summary: 'Sign file part URLs',
    description: `A URL for each part named, each working for ${String(PART_URL_SECONDS / 60)} minutes. The same request sent again is answered with new URLs. Each call keeps the upload for ${String(UPLOAD_EXPIRY_SECONDS / 3600)} hours from then. For a key made as an editor.`,
    body: { schema: SignApiUploadParts, example: { part_numbers: [101, 102] } },
    answer: {
      kind: 'json',
      schema: UploadPartUrls,
      example: {
        parts: [
          {
            part_number: 101,
            url: 'https://uploads.example.com/part-101?signature=…',
            expires_at: '2026-11-02T14:20:09.123Z',
          },
          {
            part_number: 102,
            url: 'https://uploads.example.com/part-102?signature=…',
            expires_at: '2026-11-02T14:20:09.123Z',
          },
        ],
      },
    },
    refusals: [
      'upload_not_receiving',
      'upload_mismatch',
      'subscription_required',
      'key_unavailable',
    ],
    answerAt: { '422': 'FileUploadPartsRefused' },
  },
  {
    id: 'completeFileUpload',
    method: 'post',
    path: '/file-uploads/{upload_id}/complete',
    scope: 'files',
    summary: 'Complete an upload into a file',
    description:
      "The file made in the key's folder or space, `scan` `unscanned` until the virus check has answered. It is made of the type and holds the values the request names, held as `setFileType` holds them: a type named needs a value for each of its required keywords. For a key made as an editor.",
    body: {
      schema: CompleteApiFileUpload,
      example: {
        name: 'notes.txt',
        parts: [{ part_number: 1, etag: '"9b2cf535f27731c9"' }],
        doc_type_id: TYPE_ID,
        values: [{ keyword_id: KEYWORD_ID, value: 'AC0001' }],
      },
    },
    answer: {
      kind: 'json',
      schema: ApiItem,
      example: {
        id: FILE_ID,
        type: 'file',
        space_id: SPACE_ID,
        parent_id: FOLDER_ID,
        name: 'notes.txt',
        created_at: '2026-11-02T14:05:09.123Z',
        size_bytes: 524288,
        media_type: 'text/plain',
        doc_type: { id: TYPE_ID, name: 'Board pack' },
        scan: 'unscanned',
      },
      created: `/items/${FILE_ID}`,
    },
    refusals: [
      'upload_incomplete',
      'upload_not_receiving',
      'upload_mismatch',
      'subscription_required',
      'invalid_keyword_value',
      'keyword_required',
      'keywords_required',
      'too_many_file_keywords',
      'key_unavailable',
    ],
    answerAt: { '422': 'FileUploadRefused' },
  },
] as const satisfies readonly PublicOperation[];
