import { z } from 'zod';
import { IMPORT_INDEX_PATH_MAX, ImportJob, ImportPages } from './imports.js';
import { Ulid } from './primitives.js';
import type { PublicOperation } from './public-api.js';
import { PublicJobFailure } from './public-errors.js';
export const ImportApiZip = z.strictObject({
  file_id: Ulid.describe("The zip, a file of the key's folder or space."),
  index: z
    .string()
    .min(1)
    .max(IMPORT_INDEX_PATH_MAX)
    .describe("The path in the zip of the CSV file that names each file's type and values."),
  pages: ImportPages.optional().describe(
    "Where a mark hides words in a PDF: `kept` leaves the file as it is, so people can still find and copy the hidden words, and `pictured` turns all its pages into pictures, so nobody can read them. Used only while the team asks at each import. Left out, it's `kept`.",
  ),
});
export type ImportApiZip = z.infer<typeof ImportApiZip>;
export const ApiImport = ImportJob.omit({ lifts: true }).extend({
  stopped_by: PublicJobFailure.shape.code
    .nullable()
    .describe('The code of the refusal that stopped the import, told as `failure.code` is.'),
  failure: PublicJobFailure.nullable(),
});
export type ApiImport = z.infer<typeof ApiImport>;
const IMPORT_ID = '01JCBA1B2C3D4E5F6G7H8J9K0M';
const ZIP_ID = '01JCBA2C3D4E5F6G7H8J9K0M1N';
export const IMPORT_OPERATIONS = [
  {
    id: 'importZip',
    method: 'post',
    path: '/imports',
    scope: 'files',
    summary: "Import a zip's files by its index",
    description:
      "Asks for the files of a zip in the key's folder or space to be made there, each of the type and with the keyword values its line of the zip's index gives, and answers `202` with the import's job. The index is a CSV file in the zip: its first row names its columns, `file`, the file's path in the zip, `type`, a document type of the team by its name, and any of the team's keywords by name. The job waits for the zip's virus check, then checks the whole index before it makes a file. It fills nothing from the team's autofill sets, so the index gives every value.",
    body: { schema: ImportApiZip, example: { file_id: ZIP_ID, index: 'loans/index.csv' } },
    answer: {
      kind: 'json',
      schema: ApiImport,
      example: {
        id: IMPORT_ID,
        state: 'reading',
        lines: null,
        made: 0,
        skipped: 0,
        unnamed: null,
        fault: null,
        stopped_line: null,
        stopped_by: null,
        failure: null,
      },
      accepted: `/imports/${IMPORT_ID}`,
    },
    refusals: ['content_not_clean', 'key_unavailable', 'too_many_jobs', 'subscription_required'],
    answerAt: { '422': 'ImportRefused' },
  },
  {
    id: 'getImport',
    method: 'get',
    path: '/imports/{import_id}',
    scope: 'files',
    summary: 'Read an import',
    description:
      "The key's own import as it stands: `reading` while it waits for the zip and checks the index, `importing` while it makes files, then `done`, or `failed`, with the first `fault` of the index where it was at fault, or the line it `stopped_line` at.",
    answer: {
      kind: 'json',
      schema: ApiImport,
      example: {
        id: IMPORT_ID,
        state: 'done',
        lines: 1250,
        made: 1248,
        skipped: 2,
        unnamed: { count: 0, first: [] },
        fault: null,
        stopped_line: null,
        stopped_by: null,
        failure: null,
      },
    },
  },
] as const satisfies readonly PublicOperation[];
