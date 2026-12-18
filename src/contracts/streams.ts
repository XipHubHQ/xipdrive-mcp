import { z } from 'zod';
import { KmsKeyArn } from './encryption-keys.js';
import { ByteSize, Instant, MediaType, Ulid } from './primitives.js';
import { Rendition } from './renditions.js';
const STREAMED_TYPES: ReadonlySet<string> = new Set([
  'video/mp4',
  'video/x-m4v',
  'video/quicktime',
  'video/webm',
  'video/x-matroska',
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
]);
export function isStreamedType(mediaType: string): boolean {
  return STREAMED_TYPES.has(mediaType.split(';', 1)[0]?.trim().toLowerCase() ?? '');
}
const ObjectKey = z.string().regex(/^[\w-]+(?:\/[\w-]+)*$/, 'an object key');
export const STREAM_TASK_VARIABLE = 'XIPDRIVE_STREAM_TASK';
export const StreamTask = z.object({
  org_id: Ulid,
  content_id: Ulid,
  media_type: MediaType,
  size_bytes: ByteSize,
  source_key: ObjectKey,
  stream_key: ObjectKey,
  playlist_key: ObjectKey,
  kms_key: KmsKeyArn.nullable(),
  held_until: Instant,
  deadline: Instant,
});
export type StreamTask = z.infer<typeof StreamTask>;
export const StreamMediaType = z.enum(['video/mp4', 'audio/mp4']);
export type StreamMediaType = z.infer<typeof StreamMediaType>;
export const StreamRendition = Rendition.extend({
  name: z.literal('stream'),
  media_type: StreamMediaType,
});
export type StreamRendition = z.infer<typeof StreamRendition>;
export function isStreamRendition(rendition: Rendition): rendition is StreamRendition {
  return StreamRendition.safeParse(rendition).success;
}
export const PlaylistRendition = Rendition.extend({
  name: z.literal('playlist'),
  media_type: z.literal('application/vnd.apple.mpegurl'),
});
export type PlaylistRendition = z.infer<typeof PlaylistRendition>;
export const STREAM_FAILURE_MAX = 1000;
export const StreamReport = z.object({
  kind: z.literal('streamed'),
  orgId: Ulid,
  contentId: Ulid,
  heldUntil: Instant,
  result: z.discriminatedUnion('made', [
    z.object({ made: z.literal(true), stream: StreamRendition, playlist: PlaylistRendition }),
    z.object({ made: z.literal(false), failure: z.string().min(1).max(STREAM_FAILURE_MAX) }),
  ]),
});
export type StreamReport = z.infer<typeof StreamReport>;
export const STREAM_PLAYLIST_MAX = 1000000;
export const STREAM_URL_MARGIN_SECONDS = 900;
const LONGEST_URL_SECONDS = 604800;
const SEGMENT_LENGTH = /^#EXTINF:(\d+(?:\.\d+)?)/gm;
export function streamUrlSecondsOf(playlist: string): number {
  let seconds = 0;
  for (const [, length] of playlist.matchAll(SEGMENT_LENGTH)) seconds += Number(length);
  return Math.min(Math.ceil(seconds) + STREAM_URL_MARGIN_SECONDS, LONGEST_URL_SECONDS);
}
