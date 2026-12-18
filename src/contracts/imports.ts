import { z } from 'zod';
import { ANNOTATION_TYPES_MAX, AnnotationTypeName } from './annotations.js';
import { KeptKinds } from './kept-kinds.js';
import { KeywordCellRefusal } from './keywords.js';
import { Ulid } from './primitives.js';
import { Extraction, JobFailure } from './transfers.js';
export const IMPORT_INDEX_PATH_MAX = 4096;
export const IMPORT_UNNAMED_LISTED = 20;
export const IMPORT_SHUT_LISTED = 20;
export const IMPORT_INDEXES_LISTED = 100;
export const IMPORT_FAULT_TEXT_MAX = 256;
const Counted = z.number().int().nonnegative();
const Line = z.number().int().positive();
export const ImportMarks = z.enum(['shown', 'kept']);
export type ImportMarks = z.infer<typeof ImportMarks>;
export const ImportPages = z.enum(['kept', 'pictured']);
export type ImportPages = z.infer<typeof ImportPages>;
export const ImportPagesChoice = z.enum(['kept', 'asked', 'pictured']);
export type ImportPagesChoice = z.infer<typeof ImportPagesChoice>;
export const ImportPagesSetting = z.object({ pages: ImportPagesChoice });
export type ImportPagesSetting = z.infer<typeof ImportPagesSetting>;
export const ImportZip = Extraction.extend({
  index: z.string().min(1).max(IMPORT_INDEX_PATH_MAX),
  marks: ImportMarks.optional(),
  pages: ImportPages.optional(),
});
export type ImportZip = z.infer<typeof ImportZip>;
export const ImportIndexFaultReason = z.enum([
  'too_many_files',
  'too_large',
  'not_utf8',
  'malformed',
  'no_file_column',
  'unknown_column',
  'repeated_column',
  'blank_file',
  'no_such_file',
  'repeated_file',
  'name',
  'unknown_type',
  'cell',
  'keyword_required',
  'too_many_keywords',
]);
export type ImportIndexFaultReason = z.infer<typeof ImportIndexFaultReason>;
export const ImportIndexFault = z.object({
  line: Line.nullable(),
  column: z.number().int().positive().nullable(),
  reason: ImportIndexFaultReason,
  heading: z.string().nullable(),
  text: z.string().nullable(),
  why: KeywordCellRefusal.nullable(),
  keyword: z.string().nullable(),
  type: z.string().nullable(),
  limit: Counted.nullable(),
});
export type ImportIndexFault = z.infer<typeof ImportIndexFault>;
export const ImportUnnamed = z.object({
  count: Counted,
  first: z.array(z.string()).max(IMPORT_UNNAMED_LISTED),
});
export type ImportUnnamed = z.infer<typeof ImportUnnamed>;
export const AddedType = z.object({ id: Ulid, name: AnnotationTypeName });
export type AddedType = z.infer<typeof AddedType>;
export const ImportShut = z.object({
  count: Counted,
  first: z.array(z.string()).max(IMPORT_SHUT_LISTED),
});
export type ImportShut = z.infer<typeof ImportShut>;
export const ImportLifts = z.object({
  pending: Counted,
  lifted: Counted,
  marks: Counted,
  kept: Counted,
  redacts: Counted,
  failed: Counted,
  shut: ImportShut.default({ count: 0, first: [] }),
  kept_kinds: KeptKinds,
  types_added: z.array(AddedType).max(ANNOTATION_TYPES_MAX),
  types_other_kind: z.array(AnnotationTypeName).max(ANNOTATION_TYPES_MAX),
});
export type ImportLifts = z.infer<typeof ImportLifts>;
export const ImportJob = z.object({
  id: Ulid,
  state: z.enum(['reading', 'importing', 'done', 'failed']),
  lines: Counted.nullable(),
  made: Counted,
  skipped: Counted,
  unnamed: ImportUnnamed.nullable(),
  fault: ImportIndexFault.nullable(),
  stopped_line: Line.nullable(),
  stopped_by: JobFailure.shape.code.nullable(),
  failure: JobFailure.nullable(),
  lifts: ImportLifts,
});
export type ImportJob = z.infer<typeof ImportJob>;
export const ImportIndexes = z.object({
  count: Counted,
  first: z.array(z.string()).max(IMPORT_INDEXES_LISTED),
});
export type ImportIndexes = z.infer<typeof ImportIndexes>;
export const ImportMarksAskBody = z.object({
  index: z.string().min(1).max(IMPORT_INDEX_PATH_MAX),
});
export type ImportMarksAskBody = z.infer<typeof ImportMarksAskBody>;
export const ImportMarksAsk = z.object({ asks: z.boolean(), asks_pages: z.boolean() });
export type ImportMarksAsk = z.infer<typeof ImportMarksAsk>;
export const KEPT_IMPORT_PLACES_LISTED = 500;
export const ImportedPlace = z.object({ space_id: Ulid, parent_id: Ulid.nullable() });
export type ImportedPlace = z.infer<typeof ImportedPlace>;
export const KeptImportMarks = z.object({
  places: z.array(ImportedPlace).max(KEPT_IMPORT_PLACES_LISTED),
});
export type KeptImportMarks = z.infer<typeof KeptImportMarks>;
export const ImportMarksShown = z.object({ skipped: Counted });
export type ImportMarksShown = z.infer<typeof ImportMarksShown>;
