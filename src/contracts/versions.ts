import { z } from 'zod';
import {
  ByteSize,
  ContentHash,
  Creator,
  Instant,
  MediaType,
  NameShown,
  Ulid,
} from './primitives.js';
export const ScanVerdict = z.enum(['unscanned', 'clean', 'infected', 'unscannable']);
export type ScanVerdict = z.infer<typeof ScanVerdict>;
export const VersionNote = z.string().trim().min(1).max(1000);
export type VersionNote = z.infer<typeof VersionNote>;
export const VersionSeq = z.number().int().positive();
export const Version = z.object({
  id: Ulid,
  org_id: Ulid,
  file_id: Ulid,
  seq: VersionSeq,
  content_id: Ulid,
  content_hash: ContentHash.nullable(),
  size_bytes: ByteSize,
  media_type: MediaType,
  scan: ScanVerdict,
  closed: z.boolean().default(false),
  creator: Creator,
  note: VersionNote.nullable(),
  supersedes_version_id: Ulid.nullable(),
  redacted_from_version_id: Ulid.nullable(),
  created_at: Instant,
});
export type Version = z.infer<typeof Version>;
export const ListedVersion = Version.extend({ creator_name: NameShown });
export type ListedVersion = z.infer<typeof ListedVersion>;
export const Content = z.object({ size_bytes: ByteSize });
export type Content = z.infer<typeof Content>;
