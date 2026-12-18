import { z } from 'zod';
import { DocType } from './doc-types.js';
import { ItemName } from './items.js';
import { ByteSize, Instant, MediaType, Ulid } from './primitives.js';
import { ScanVerdict } from './versions.js';
export const ApiItem = z.object({
  id: Ulid,
  type: z.enum(['folder', 'file']),
  space_id: Ulid,
  parent_id: Ulid.nullable(),
  name: ItemName,
  created_at: Instant,
  size_bytes: ByteSize.nullable(),
  media_type: MediaType.nullable(),
  doc_type: DocType.nullable(),
  scan: ScanVerdict.nullable(),
});
export type ApiItem = z.infer<typeof ApiItem>;
