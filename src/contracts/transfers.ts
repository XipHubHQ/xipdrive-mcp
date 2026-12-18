import { z } from 'zod';
import {
  ByteSize,
  Instant,
  MediaType,
  TransferUrl,
  UNKNOWN_MEDIA_TYPE,
  Ulid,
} from './primitives.js';
import { PageNumber } from './renditions.js';
import { ApiError } from './service.js';
import { STREAM_PLAYLIST_MAX, StreamMediaType } from './streams.js';
import { ScanVerdict } from './versions.js';
export const UNSCANNABLE_WARNING = "This file couldn't be checked for viruses.";
export const PartNumber = z.number().int().min(1).max(10000);
export type PartNumber = z.infer<typeof PartNumber>;
export const PartEtag = z.string().min(1).max(256);
export type PartEtag = z.infer<typeof PartEtag>;
function isDistinct(numbers: readonly number[]): boolean {
  return new Set(numbers).size === numbers.length;
}
export const CreateTransferUpload = z.object({
  space_id: Ulid,
  parent_id: Ulid.nullable(),
  length_bytes: ByteSize,
  media_type: z
    .union([z.literal('').transform((): MediaType => UNKNOWN_MEDIA_TYPE), MediaType])
    .default(UNKNOWN_MEDIA_TYPE),
});
export type CreateTransferUpload = z.input<typeof CreateTransferUpload>;
export const TransferUploadState = z.enum(['receiving', 'complete', 'aborted', 'expired']);
export type TransferUploadState = z.infer<typeof TransferUploadState>;
export const TransferUpload = z.object({
  id: Ulid,
  length_bytes: ByteSize,
  part_size_bytes: ByteSize,
  part_count: PartNumber,
  state: TransferUploadState,
  scan: ScanVerdict.nullable(),
  expires_at: Instant,
});
export type TransferUpload = z.infer<typeof TransferUpload>;
export const SIGNED_PARTS_MAX = 100;
export const PART_URL_SECONDS = 15 * 60;
export const PART_URL_FRESH_SECONDS = 60;
export const UPLOAD_EXPIRY_SECONDS = 24 * 60 * 60;
export const PART_SIZE_BYTES = 16 * 1024 * 1024;
export const SignUploadParts = z.object({
  part_numbers: z
    .array(PartNumber)
    .min(1)
    .max(SIGNED_PARTS_MAX)
    .refine(isDistinct, 'each part once'),
});
export type SignUploadParts = z.infer<typeof SignUploadParts>;
export const UploadPartUrl = z.object({
  part_number: PartNumber,
  url: z.url(),
  expires_at: Instant,
});
export type UploadPartUrl = z.infer<typeof UploadPartUrl>;
export const UploadPartUrls = z.object({ parts: z.array(UploadPartUrl) });
export type UploadPartUrls = z.infer<typeof UploadPartUrls>;
export const UploadPart = z.object({
  part_number: PartNumber,
  size_bytes: ByteSize,
  etag: PartEtag,
});
export type UploadPart = z.infer<typeof UploadPart>;
export const UploadParts = z.object({
  parts: z.array(UploadPart),
  next_cursor: z.string().nullable(),
});
export type UploadParts = z.infer<typeof UploadParts>;
export const CompleteTransferUpload = z.object({
  parts: z
    .array(z.object({ part_number: PartNumber, etag: PartEtag }))
    .min(1)
    .max(10000)
    .refine((parts) => isDistinct(parts.map((part) => part.part_number)), 'each part once'),
});
export type CompleteTransferUpload = z.infer<typeof CompleteTransferUpload>;
export const CreateDownload = z.object({
  file_id: Ulid,
  version_id: Ulid,
  acknowledge_unscannable: z.boolean().default(false),
});
export type CreateDownload = z.input<typeof CreateDownload>;
export const CreatePreview = z.object({ file_id: Ulid, version_id: Ulid });
export type CreatePreview = z.infer<typeof CreatePreview>;
export const Preview = TransferUrl.extend({
  media_type: MediaType,
  poster: TransferUrl.nullable(),
});
export type Preview = z.infer<typeof Preview>;
export const CreatePageView = z.object({
  file_id: Ulid,
  version_id: Ulid,
  page: PageNumber,
  open: Ulid.optional(),
});
export type CreatePageView = z.infer<typeof CreatePageView>;
export const PageView = z.object({
  page: PageNumber,
  page_count: PageNumber,
  url: TransferUrl.nullable(),
  downloadable: z.boolean(),
  open: Ulid.nullable(),
});
export type PageView = z.infer<typeof PageView>;
export const CreateStreamView = z.object({ file_id: Ulid, version_id: Ulid });
export type CreateStreamView = z.infer<typeof CreateStreamView>;
export const StreamView = z.discriminatedUnion('state', [
  z.object({ state: z.literal('making') }),
  z.object({
    state: z.literal('ready'),
    playlist: z.string().min(1).max(STREAM_PLAYLIST_MAX),
    media_type: StreamMediaType,
    media: TransferUrl,
    poster: TransferUrl.nullable(),
  }),
]);
export type StreamView = z.infer<typeof StreamView>;
export const CreateZip = z.object({
  item_ids: z.array(Ulid).min(1).max(100),
  name: z.string().trim().min(1).max(255).default('download.zip'),
  acknowledge_unscannable: z.boolean().default(false),
});
export type CreateZip = z.input<typeof CreateZip>;
export const JobFailure = ApiError.shape.error.pick({ code: true, message: true });
export type JobFailure = z.infer<typeof JobFailure>;
export const MOST_RUNNING_JOBS = 3;
export const SkippedFile = z.object({
  item_id: Ulid,
  scan: ScanVerdict,
  closed: z.boolean().default(false),
});
export type SkippedFile = z.infer<typeof SkippedFile>;
export const ZipJob = z.object({
  id: Ulid,
  state: z.enum(['building', 'ready', 'failed']),
  url: z.url().nullable(),
  expires_at: Instant.nullable(),
  skipped: z.array(SkippedFile),
  failure: JobFailure.nullable(),
});
export type ZipJob = z.infer<typeof ZipJob>;
export const Extraction = z.object({
  file_id: Ulid,
  space_id: Ulid,
  parent_id: Ulid.nullable(),
});
export type Extraction = z.infer<typeof Extraction>;
export const ExtractionJob = z.object({
  id: Ulid,
  state: z.enum(['extracting', 'done', 'failed']),
  failure: JobFailure.nullable(),
});
export type ExtractionJob = z.infer<typeof ExtractionJob>;
export const UploadLimit = z.object({ max_upload_bytes: ByteSize.min(1).nullable() });
export type UploadLimit = z.infer<typeof UploadLimit>;
export const UploadLimits = UploadLimit.extend({ service_max_upload_bytes: ByteSize.min(1) });
export type UploadLimits = z.infer<typeof UploadLimits>;
