import { z } from 'zod';
import { DocType } from './doc-types.js';
import { Ulid } from './primitives.js';
export const FOLDER_TEMPLATES_MAX = 100;
export const FOLDER_TEMPLATE_NAME_MAX = 100;
export const CHECKLIST_ITEMS_MAX = 50;
export const CHECKLIST_NEEDED_MAX = 10;
export const FolderTemplateName = z.string().trim().min(1).max(FOLDER_TEMPLATE_NAME_MAX);
export type FolderTemplateName = z.infer<typeof FolderTemplateName>;
export const FolderTemplate = z.object({ id: Ulid, name: FolderTemplateName });
export type FolderTemplate = z.infer<typeof FolderTemplate>;
export const FolderTemplates = z.object({
  templates: z.array(FolderTemplate).max(FOLDER_TEMPLATES_MAX),
});
export type FolderTemplates = z.infer<typeof FolderTemplates>;
export const ChecklistNeeded = z.number().int().min(1).max(CHECKLIST_NEEDED_MAX);
export type ChecklistNeeded = z.infer<typeof ChecklistNeeded>;
export const ChecklistEntry = z.object({ type: DocType, needed: ChecklistNeeded });
export type ChecklistEntry = z.infer<typeof ChecklistEntry>;
export const ManagedFolderTemplate = FolderTemplate.extend({
  checklist: z.array(ChecklistEntry).min(1).max(CHECKLIST_ITEMS_MAX),
  folder_count: z.number().int().nonnegative(),
});
export type ManagedFolderTemplate = z.infer<typeof ManagedFolderTemplate>;
export const ManagedFolderTemplates = z.object({
  templates: z.array(ManagedFolderTemplate).max(FOLDER_TEMPLATES_MAX),
});
export type ManagedFolderTemplates = z.infer<typeof ManagedFolderTemplates>;
export const ChecklistEntryInput = z.object({ doc_type_id: Ulid, needed: ChecklistNeeded });
export type ChecklistEntryInput = z.infer<typeof ChecklistEntryInput>;
export const FolderTemplateInput = z.object({
  name: FolderTemplateName,
  checklist: z
    .array(ChecklistEntryInput)
    .min(1)
    .max(CHECKLIST_ITEMS_MAX)
    .superRefine((entries, context) => {
      const named = new Set<string>();
      entries.forEach((entry, index) => {
        if (named.has(entry.doc_type_id))
          context.addIssue({
            code: 'custom',
            path: [index, 'doc_type_id'],
            message: 'a type the checklist already names',
          });
        named.add(entry.doc_type_id);
      });
    }),
});
export type FolderTemplateInput = z.infer<typeof FolderTemplateInput>;
