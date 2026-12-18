import { z } from 'zod';
import {
  AutofillImportJob,
  AutofillLastImport,
  AutofillSet,
  ImportAutofillSet,
} from './autofill.js';
import { listPage, ListQuery } from './public-lists.js';
import { PublicJobFailure } from './public-errors.js';
import type { PublicOperation } from './public-api.js';
export const ApiAutofillSet = AutofillSet.pick({
  id: true,
  name: true,
  key_keyword_id: true,
  keyword_ids: true,
  row_count: true,
}).extend({
  last_import: AutofillLastImport.omit({ by: true })
    .extend({
      item_id: AutofillLastImport.shape.item_id
        .nullable()
        .describe('The file the rows came from; null where the key may not download it.'),
    })
    .nullable(),
  importing: z.boolean().describe('Whether an import of the set is running.'),
});
export type ApiAutofillSet = z.infer<typeof ApiAutofillSet>;
export const ApiAutofillSets = listPage(ApiAutofillSet);
export type ApiAutofillSets = z.infer<typeof ApiAutofillSets>;
export const ApiAutofillImportJob = AutofillImportJob.extend({
  failure: PublicJobFailure.nullable(),
});
export type ApiAutofillImportJob = z.infer<typeof ApiAutofillImportJob>;
export const ImportApiAutofill = z.strictObject(ImportAutofillSet.shape);
export type ImportApiAutofill = z.infer<typeof ImportApiAutofill>;
const SET_ID = '01JCB9A1B2C3D4E5F6G7H8J9K0';
const JOB_ID = '01JCB9B2C3D4E5F6G7H8J9K0M1';
const FILE_ID = '01JCB9C3D4E5F6G7H8J9K0M1N2';
const KEY_KEYWORD_ID = '01JCB9D4E5F6G7H8J9K0M1N2P3';
const FILLED_KEYWORD_ID = '01JCB9E5F6G7H8J9K0M1N2P3Q4';
const SETS_CURSOR = 'WyJhdXRvZmlsbC1zZXRzIiwiMDFKQ0I5QTFCMkMzRDRFNUY2RzdIOEo5SzAiXQ';
export const AUTOFILL_OPERATIONS = [
  {
    id: 'listAutofillSets',
    method: 'get',
    path: '/autofill-sets',
    scope: 'records',
    summary: "List the team's autofill sets",
    description:
      "The team's live autofill sets, the oldest first, a page at a time: each with its id, its key keyword, the keywords it fills, its rows, its last import that was done and whether an import of it is running.",
    query: ListQuery,
    answer: {
      kind: 'json',
      schema: ApiAutofillSets,
      example: {
        data: [
          {
            id: SET_ID,
            name: 'Loans',
            key_keyword_id: KEY_KEYWORD_ID,
            keyword_ids: [FILLED_KEYWORD_ID],
            row_count: 1250,
            last_import: { at: '2026-11-02T14:05:09.123Z', item_id: FILE_ID, row_count: 1250 },
            importing: false,
          },
        ],
        has_more: false,
        next_cursor: null,
        previous_cursor: SETS_CURSOR,
      },
    },
  },
  {
    id: 'importAutofillSet',
    method: 'post',
    path: '/autofill-sets/{set_id}/import',
    scope: 'records',
    summary: "Replace an autofill set's rows from a file",
    description:
      "Asks the set to take its rows from a CSV file the key's folder or space gives it to download, replacing every row it holds, and answers `202` with the import's job. The job waits for the file's virus check, then reads the whole file or changes nothing; read it with `getAutofillImport`.",
    body: { schema: ImportApiAutofill, example: { item_id: FILE_ID } },
    answer: {
      kind: 'json',
      schema: ApiAutofillImportJob,
      example: { id: JOB_ID, state: 'importing', failure: null, fault: null, row_count: null },
      accepted: `/autofill-sets/${SET_ID}/imports/${JOB_ID}`,
    },
    refusals: [
      'content_not_clean',
      'autofill_import_running',
      'key_unavailable',
      'too_many_jobs',
      'subscription_required',
    ],
    answerAt: { '409': 'AutofillImportState', '422': 'AutofillImportRefused' },
  },
  {
    id: 'getAutofillImport',
    method: 'get',
    path: '/autofill-sets/{set_id}/imports/{job_id}',
    scope: 'records',
    summary: 'Read an autofill import',
    description:
      "The key's own import of the set as it stands: `importing` until it is `done`, with the `row_count` it read, or `failed`, having changed nothing, with the first `fault` where the file was at fault.",
    answer: {
      kind: 'json',
      schema: ApiAutofillImportJob,
      example: { id: JOB_ID, state: 'done', failure: null, fault: null, row_count: 1250 },
    },
  },
] as const satisfies readonly PublicOperation[];
