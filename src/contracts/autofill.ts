import { z } from 'zod';
import { IMPORT_FAULT_TEXT_MAX } from './imports.js';
import {
  characterCount,
  eachOnce,
  KeywordCellRefusal,
  type KeywordKind,
  KEYWORDS_MAX,
  KeywordValue,
  ShownKeywordValue,
} from './keywords.js';
import { Instant, PersonShown, Ulid } from './primitives.js';
import { JobFailure } from './transfers.js';
export const AUTOFILL_SETS_MAX = 20;
export const AUTOFILL_KEYWORDS_MAX = 20;
export const AUTOFILL_ROWS_MAX = 100000;
export const AUTOFILL_IMPORT_BYTES_MAX = 64 * 1024 * 1024;
export const AUTOFILL_SET_NAME_MAX = 100;
export const AUTOFILL_KEY_KINDS: readonly KeywordKind[] = ['text', 'number'];
export const AutofillSetName = z.string().trim().min(1).max(AUTOFILL_SET_NAME_MAX);
export type AutofillSetName = z.infer<typeof AutofillSetName>;
const Counted = z.number().int().nonnegative();
const FilledKeywords = z
  .array(Ulid)
  .min(1)
  .max(KEYWORDS_MAX)
  .superRefine(eachOnce((id) => id, [], 'a keyword the set already fills'));
export const AutofillFaultReason = z.enum([
  'cell',
  'blank_key',
  'repeated_key',
  'unknown_column',
  'repeated_column',
  'no_key_column',
  'too_many_rows',
  'too_large',
  'not_utf8',
  'malformed',
]);
export type AutofillFaultReason = z.infer<typeof AutofillFaultReason>;
const FaultQuote = z
  .string()
  .refine(
    (text) => characterCount(text) <= IMPORT_FAULT_TEXT_MAX + 1,
    `at most ${IMPORT_FAULT_TEXT_MAX} characters, and the … after a cut`,
  );
export const AutofillFault = z.object({
  line: z.number().int().positive().nullable(),
  column: z.number().int().positive().nullable(),
  reason: AutofillFaultReason,
  heading: FaultQuote.nullable(),
  text: FaultQuote.nullable(),
  why: KeywordCellRefusal.nullable(),
  keyword: z.string().nullable(),
  earlier_line: z.number().int().positive().nullable(),
});
export type AutofillFault = z.infer<typeof AutofillFault>;
export const AutofillImportJob = z.object({
  id: Ulid,
  state: z.enum(['importing', 'done', 'failed']),
  failure: JobFailure.nullable(),
  fault: AutofillFault.nullable(),
  row_count: Counted.nullable(),
});
export type AutofillImportJob = z.infer<typeof AutofillImportJob>;
export const AutofillLastImport = z.object({
  at: Instant,
  by: PersonShown,
  item_id: Ulid,
  row_count: Counted,
});
export type AutofillLastImport = z.infer<typeof AutofillLastImport>;
export const AutofillSet = z.object({
  id: Ulid,
  name: AutofillSetName,
  key_keyword_id: Ulid,
  keyword_ids: z.array(Ulid).min(1).max(AUTOFILL_KEYWORDS_MAX),
  row_count: Counted,
  last_import: AutofillLastImport.nullable(),
  import: AutofillImportJob.nullable(),
});
export type AutofillSet = z.infer<typeof AutofillSet>;
export const AutofillSets = z.object({ sets: z.array(AutofillSet).max(AUTOFILL_SETS_MAX) });
export type AutofillSets = z.infer<typeof AutofillSets>;
export const AddAutofillSet = z
  .object({ name: AutofillSetName, key_keyword_id: Ulid, keyword_ids: FilledKeywords })
  .superRefine((set, context) => {
    const at = set.keyword_ids.indexOf(set.key_keyword_id);
    if (at >= 0)
      context.addIssue({ code: 'custom', path: ['keyword_ids', at], message: 'the set’s key' });
  });
export type AddAutofillSet = z.infer<typeof AddAutofillSet>;
export const NameAutofillSet = z.object({ name: AutofillSetName });
export type NameAutofillSet = z.infer<typeof NameAutofillSet>;
export const SetAutofillKeywords = z.object({ keyword_ids: FilledKeywords });
export type SetAutofillKeywords = z.infer<typeof SetAutofillKeywords>;
export const ImportAutofillSet = z.object({ item_id: Ulid });
export type ImportAutofillSet = z.infer<typeof ImportAutofillSet>;
export const AutofillLookup = z.object({ keyword_id: Ulid, value: KeywordValue, item_id: Ulid });
export type AutofillLookup = z.infer<typeof AutofillLookup>;
export const AutofillValues = z.object({
  set_id: Ulid.nullable(),
  values: z.array(ShownKeywordValue).max(AUTOFILL_KEYWORDS_MAX),
});
export type AutofillValues = z.infer<typeof AutofillValues>;
