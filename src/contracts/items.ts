import { z } from 'zod';
import { DocType } from './doc-types.js';
import { FolderTemplate } from './folder-templates.js';
import { Lock } from './locks.js';
import { Properties, Tags } from './metadata.js';
import {
  ByteSize,
  Creator,
  Instant,
  MediaType,
  NameShown,
  TransferUrl,
  Ulid,
} from './primitives.js';
import { PageNumber } from './renditions.js';
import { ScanVerdict } from './versions.js';
export const ItemName = z.string().min(1).max(1024);
export type ItemName = z.infer<typeof ItemName>;
export const Handle = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, 'a lower-case handle');
export type Handle = z.infer<typeof Handle>;
export const Trashed = z.object({
  at: Instant,
  by: Creator,
  root_id: Ulid,
});
export type Trashed = z.infer<typeof Trashed>;
const home = {
  id: Ulid,
  org_id: Ulid,
  space_id: Ulid,
  parent_id: Ulid.nullable(),
  name: ItemName,
  trashed: Trashed.nullable(),
  created_at: Instant,
};
export const FolderDefault = z.object({ doc_type_id: Ulid.nullable() });
export type FolderDefault = z.infer<typeof FolderDefault>;
export const Folder = z.object({
  ...home,
  type: z.literal('folder'),
  tags: Tags,
  properties: Properties,
  template_id: Ulid.nullable(),
  default: FolderDefault.nullable(),
});
export type Folder = z.infer<typeof Folder>;
export const File = z.object({
  ...home,
  type: z.literal('file'),
  current_version_id: Ulid,
  lock: Lock.nullable(),
  tags: Tags,
  properties: Properties,
  doc_type_id: Ulid.nullable(),
});
export type File = z.infer<typeof File>;
export const ListedFolder = Folder.extend({
  count: z.number().int().nonnegative(),
  modified_at: Instant,
  modified_by: Creator.nullable(),
  modified_by_name: NameShown,
  template: FolderTemplate.nullable(),
});
export type ListedFolder = z.infer<typeof ListedFolder>;
export const ListedLock = Lock.extend({ holder_name: NameShown });
export type ListedLock = z.infer<typeof ListedLock>;
export const Declared = z.object({ at: Instant, until: Instant });
export type Declared = z.infer<typeof Declared>;
export const ListedFile = File.extend({
  lock: ListedLock.nullable(),
  doc_type: DocType.nullable(),
  size_bytes: ByteSize,
  media_type: MediaType,
  scan: ScanVerdict,
  closed: z.boolean(),
  modified_at: Instant,
  modified_by: Creator,
  modified_by_name: NameShown,
  thumbnail: TransferUrl.nullable(),
  rendering: z.boolean(),
  page_count: PageNumber.nullable(),
  kept_until: Instant.nullable(),
  due_at: Instant.nullable(),
  declared: Declared.nullable(),
});
export type ListedFile = z.infer<typeof ListedFile>;
export const Link = z
  .object({
    ...home,
    type: z.literal('link'),
    target_id: Ulid,
    target_type: z.enum(['file', 'folder']),
    pinned_version_id: Ulid.nullable(),
    handle: Handle.nullable(),
  })
  .refine((link) => link.target_type === 'file' || link.pinned_version_id === null, {
    path: ['pinned_version_id'],
    message: 'only a link to a file is pinned to a version',
  });
export type Link = z.infer<typeof Link>;
export const Item = z.discriminatedUnion('type', [Folder, File, Link]);
export type Item = z.infer<typeof Item>;
export type ItemType = Item['type'];
export const ListedItem = z.discriminatedUnion('type', [ListedFolder, ListedFile, Link]);
export type ListedItem = z.infer<typeof ListedItem>;
export const ReadFile = ListedFile.extend({
  can_edit: z.boolean(),
  original_scan: ScanVerdict.optional(),
});
export type ReadFile = z.infer<typeof ReadFile>;
export const TrailFolder = Folder.pick({
  id: true,
  space_id: true,
  parent_id: true,
  name: true,
  trashed: true,
});
export type TrailFolder = z.infer<typeof TrailFolder>;
export const ReadFolder = ListedFolder.extend({
  trail: z.array(TrailFolder),
});
export type ReadFolder = z.infer<typeof ReadFolder>;
export const ReadItem = z.discriminatedUnion('type', [ReadFolder, ReadFile, Link]);
export type ReadItem = z.infer<typeof ReadItem>;
export const ITEM_RIGHTS = [
  'view',
  'download',
  'upload',
  'edit',
  'delete',
  'share',
  'purge',
  'activity',
  'publish',
] as const;
export type ItemRight = (typeof ITEM_RIGHTS)[number];
export const ItemRights = z.object({ rights: z.array(z.enum(ITEM_RIGHTS)), belongs: z.boolean() });
export type ItemRights = z.infer<typeof ItemRights>;
