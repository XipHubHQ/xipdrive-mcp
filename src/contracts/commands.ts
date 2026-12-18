import { z } from 'zod';
import { Handle, ItemName } from './items.js';
import { FILE_KEYWORDS_MAX, KeywordValuesToSet, type FileKeywordValue } from './keywords.js';
import { PropertyKey, PropertyValue, Tags } from './metadata.js';
import { Instant, Ulid } from './primitives.js';
import { Content, VersionNote } from './versions.js';
const Numbered = z.boolean().optional();
const KeywordIds = z.array(Ulid).max(FILE_KEYWORDS_MAX);
export function namedOnce(
  set: readonly Pick<FileKeywordValue, 'keyword_id'>[],
  ids: readonly Ulid[],
  field: 'clear' | 'keep',
  context: z.RefinementCtx,
): void {
  const named = new Set(set.map((value) => value.keyword_id));
  ids.forEach((keywordId, index) => {
    if (named.has(keywordId))
      context.addIssue({
        code: 'custom',
        path: [field, index],
        message: `a keyword the change already sets or ${field === 'clear' ? 'clears' : 'keeps'}`,
      });
    named.add(keywordId);
  });
}
export const CreateFolder = z.object({
  op: z.literal('create_folder'),
  space_id: Ulid,
  parent_id: Ulid.nullable(),
  name: ItemName,
  numbered: Numbered,
  template_id: Ulid.optional(),
});
export const CreateFile = z
  .object({
    op: z.literal('create_file'),
    space_id: Ulid,
    parent_id: Ulid.nullable(),
    name: ItemName,
    content: Content,
    numbered: Numbered,
    doc_type_id: Ulid.nullable().optional(),
    values: KeywordValuesToSet.optional(),
    clear: KeywordIds.optional(),
  })
  .superRefine((command, context) =>
    namedOnce(command.values ?? [], command.clear ?? [], 'clear', context),
  );
export const AppendVersion = z.object({
  op: z.literal('append_version'),
  file_id: Ulid,
  expected_version_id: Ulid,
  content: Content,
});
export const RestoreVersion = z.object({
  op: z.literal('restore_version'),
  file_id: Ulid,
  expected_version_id: Ulid,
  version_id: Ulid,
});
export const Rename = z.object({
  op: z.literal('rename'),
  item_id: Ulid,
  name: ItemName,
});
export const Move = z.object({
  op: z.literal('move'),
  item_id: Ulid,
  parent_id: Ulid.nullable(),
});
export const MoveToSpace = z.object({
  op: z.literal('move_to_space'),
  item_id: Ulid,
  space_id: Ulid,
  parent_id: Ulid.nullable(),
});
export const CreateLink = z.object({
  op: z.literal('create_link'),
  space_id: Ulid,
  parent_id: Ulid.nullable(),
  name: ItemName,
  target_id: Ulid,
  pinned_version_id: Ulid.nullable(),
  handle: Handle.nullable(),
});
export const Copy = z.object({
  op: z.literal('copy'),
  item_id: Ulid,
  space_id: Ulid,
  parent_id: Ulid.nullable(),
  name: ItemName.nullable(),
});
export const Trash = z.object({
  op: z.literal('trash'),
  item_id: Ulid,
});
export const Restore = z.object({
  op: z.literal('restore'),
  item_id: Ulid,
});
export const AcquireLock = z.object({
  op: z.literal('acquire_lock'),
  file_id: Ulid,
  expires_at: Instant.nullable(),
});
export const ReleaseLock = z.object({
  op: z.literal('release_lock'),
  file_id: Ulid,
});
export const CheckIn = z.object({
  op: z.literal('check_in'),
  file_id: Ulid,
  expected_version_id: Ulid,
  content: Content,
  note: VersionNote,
});
export const SetTags = z.object({
  op: z.literal('set_tags'),
  item_id: Ulid,
  tags: Tags,
});
export const WriteProperties = z.object({
  op: z.literal('write_properties'),
  item_id: Ulid,
  set: z.record(PropertyKey, PropertyValue),
  remove: z.array(PropertyKey),
});
export const SetType = z.object({
  op: z.literal('set_type'),
  item_id: Ulid,
  doc_type_id: Ulid.nullable(),
  confirm_ends_now: z.boolean().optional(),
  values: KeywordValuesToSet.optional(),
});
export const SetKeywords = z
  .object({
    op: z.literal('set_keywords'),
    item_id: Ulid,
    set: KeywordValuesToSet,
    clear: KeywordIds,
  })
  .superRefine((command, context) => namedOnce(command.set, command.clear, 'clear', context));
export const SetTemplate = z.object({
  op: z.literal('set_template'),
  item_id: Ulid,
  template_id: Ulid.nullable(),
});
export const SetFolderDefault = z
  .object({
    op: z.literal('set_folder_default'),
    item_id: Ulid,
    doc_type_id: Ulid.nullable(),
    values: KeywordValuesToSet,
    keep: KeywordIds.optional(),
  })
  .superRefine((command, context) =>
    namedOnce(command.values, command.keep ?? [], 'keep', context),
  );
export const Purge = z.object({
  op: z.literal('purge'),
  item_id: Ulid,
});
export const Command = z.discriminatedUnion('op', [
  CreateFolder,
  CreateFile,
  AppendVersion,
  RestoreVersion,
  Rename,
  Move,
  MoveToSpace,
  CreateLink,
  Copy,
  Trash,
  Restore,
  AcquireLock,
  ReleaseLock,
  CheckIn,
  SetTags,
  WriteProperties,
  SetType,
  SetKeywords,
  SetTemplate,
  SetFolderDefault,
  Purge,
]);
export type Command = z.infer<typeof Command>;
export function declaredContent(command: Command): Content | null {
  return 'content' in command ? command.content : null;
}
export const CommandOp = z.enum([
  'create_folder',
  'create_file',
  'append_version',
  'restore_version',
  'rename',
  'move',
  'move_to_space',
  'create_link',
  'copy',
  'trash',
  'restore',
  'acquire_lock',
  'release_lock',
  'check_in',
  'set_tags',
  'write_properties',
  'set_type',
  'set_keywords',
  'set_template',
  'set_folder_default',
  'purge',
]);
export type CommandOp = z.infer<typeof CommandOp>;
