import { z } from 'zod';
import { ItemName } from './items.js';
import { ByteSize, Instant, MediaType, Ulid } from './primitives.js';
import type { PublicOperation } from './public-api.js';
import { Publication, PublicationEndReason, PublicationState } from './publications.js';
import {
  CompleteTransferUpload,
  PART_URL_SECONDS,
  PartNumber,
  SIGNED_PARTS_MAX,
  SignUploadParts,
  UploadPartUrl,
  UploadPartUrls,
  UPLOAD_EXPIRY_SECONDS,
} from './transfers.js';
import { ScanVerdict } from './versions.js';
export const CreateApiUpload = z.strictObject({
  size_bytes: ByteSize.describe("The file's size in bytes."),
  media_type: MediaType.optional().describe(
    'Its media type, such as `image/png`; `application/octet-stream` without it.',
  ),
});
export type CreateApiUpload = z.infer<typeof CreateApiUpload>;
export const ApiUpload = z.object({
  id: Ulid,
  size_bytes: ByteSize,
  part_size_bytes: ByteSize,
  part_count: PartNumber,
  expires_at: Instant,
  parts: z.array(UploadPartUrl).max(SIGNED_PARTS_MAX),
});
export type ApiUpload = z.infer<typeof ApiUpload>;
export const SignApiUploadParts = z.strictObject(SignUploadParts.shape);
export type SignApiUploadParts = z.infer<typeof SignApiUploadParts>;
export const CompleteApiUpload = z.strictObject({
  name: ItemName.describe(
    "The file's name in the key's folder or space: a character no name may hold is replaced, and a name taken there is numbered apart.",
  ),
  parts: CompleteTransferUpload.shape.parts,
});
export type CompleteApiUpload = z.infer<typeof CompleteApiUpload>;
export const ApiPublication = z.object({
  id: Ulid,
  file_id: Ulid,
  version_id: Ulid,
  state: PublicationState,
  scan: ScanVerdict.nullable(),
  ipfs_url: Publication.shape.ipfs_url,
  https_url: Publication.shape.https_url,
  created_at: Instant,
  ended_at: Instant.nullable(),
  ended_reason: PublicationEndReason.nullable(),
});
export type ApiPublication = z.infer<typeof ApiPublication>;
const UPLOAD_ID = '01JCB6T1A2B3C4D5E6F7G8H9J0';
const FILE_ID = '01JCB6S8E9F0G1H2J3K4M5N6P7';
const VERSION_ID = '01JCB6T9K8M7N6P5Q4R3S2T1V0';
const PUBLICATION_ID = '01JCB6V2W3X4Y5Z6A7B8C9D0E1';
const CID = 'bafkreigh2akiscaildcqabsyg3dfr6chu3fgpregiymsck7e7aqa4s52zy';
const partUrlOf = (partNumber: number): z.input<typeof UploadPartUrl> => ({
  part_number: partNumber,
  url: `https://uploads.example.com/part-${partNumber}?signature=…`,
  expires_at: '2026-11-02T14:20:09.123Z',
});
const EXAMPLE_ASKED: ApiPublication = {
  id: PUBLICATION_ID,
  file_id: FILE_ID,
  version_id: VERSION_ID,
  state: 'asked',
  scan: 'unscanned',
  ipfs_url: null,
  https_url: null,
  created_at: '2026-11-02T14:05:09.123Z',
  ended_at: null,
  ended_reason: null,
};
export const UPLOAD_OPERATIONS = [
  {
    id: 'createUpload',
    method: 'post',
    path: '/uploads',
    scope: 'pins',
    summary: 'Open an upload',
    description: `A file to upload into the key's folder or space. Send each part's bytes in one \`PUT\` to its URL and keep the \`ETag\` the \`PUT\` answers. Every part is \`part_size_bytes\` long but the last, which takes the rest. The answer signs the first ${String(SIGNED_PARTS_MAX)} parts; \`signUploadParts\` signs the others. A file that could never be pinned is refused here.`,
    body: { schema: CreateApiUpload, example: { size_bytes: 524288, media_type: 'image/png' } },
    answer: {
      kind: 'json',
      schema: ApiUpload,
      example: {
        id: UPLOAD_ID,
        size_bytes: 524288,
        part_size_bytes: 16777216,
        part_count: 1,
        expires_at: '2026-11-03T14:05:09.123Z',
        parts: [partUrlOf(1)],
      },
      created: null,
    },
    refusals: [
      'upload_too_large',
      'storage_full',
      'subscription_required',
      'sharing_policy',
      'publish_under_team_key',
      'publish_too_large',
      'pinning_card_needed',
      'publishing_unavailable',
    ],
  },
  {
    id: 'signUploadParts',
    method: 'post',
    path: '/uploads/{upload_id}/parts',
    scope: 'pins',
    summary: 'Sign part URLs',
    description: `A URL for each part named, each working for ${String(PART_URL_SECONDS / 60)} minutes. The same request sent again is answered with new URLs. Each call keeps the upload for ${String(UPLOAD_EXPIRY_SECONDS / 3600)} hours from then.`,
    body: { schema: SignApiUploadParts, example: { part_numbers: [101, 102] } },
    answer: {
      kind: 'json',
      schema: UploadPartUrls,
      example: { parts: [partUrlOf(101), partUrlOf(102)] },
    },
    refusals: ['upload_not_receiving', 'upload_mismatch', 'subscription_required'],
  },
  {
    id: 'completeUpload',
    method: 'post',
    path: '/uploads/{upload_id}/complete',
    scope: 'pins',
    summary: 'Complete an upload and pin its file',
    description:
      "The file made in the key's folder or space, and its publication asked. `getPublication` gives its address once the virus check has found it clean and it is pinned.",
    body: {
      schema: CompleteApiUpload,
      example: { name: 'cover.png', parts: [{ part_number: 1, etag: '"9b2cf535f27731c9"' }] },
    },
    answer: {
      kind: 'json',
      schema: ApiPublication,
      example: EXAMPLE_ASKED,
      created: `/publications/${PUBLICATION_ID}`,
    },
    refusals: [
      'held',
      'upload_incomplete',
      'upload_not_receiving',
      'upload_mismatch',
      'subscription_required',
      'sharing_policy',
      'publish_under_team_key',
      'publish_too_large',
      'pinning_card_needed',
      'publishing_unavailable',
    ],
  },
  {
    id: 'getPublication',
    method: 'get',
    path: '/publications/{publication_id}',
    scope: 'pins',
    summary: 'Read a publication',
    description:
      'A publication this key made. Ask until its `state` is `live`, when `ipfs_url` and `https_url` carry its address. A file the virus check does not find clean is never pinned: its publication ends, and `scan` says why.',
    answer: {
      kind: 'json',
      schema: ApiPublication,
      example: {
        ...EXAMPLE_ASKED,
        state: 'live',
        scan: 'clean',
        ipfs_url: `ipfs://${CID}`,
        https_url: `https://ipfs.xipdrive.com/ipfs/${CID}`,
      },
    },
  },
] as const satisfies readonly PublicOperation[];
