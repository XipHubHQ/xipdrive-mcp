import { z } from 'zod';
export const PUBLIC_ERROR_CODES = [
  'parameter_unknown',
  'parameter_invalid',
  'cursor_invalid',
  'idempotency_key_missing',
  'version_invalid',
  'authentication_required',
  'authentication_failed',
  'insufficient_scope',
  'two_step_required',
  'resource_not_found',
  'content_not_clean',
  'webhook_endpoint_disabled',
  'unscannable_not_acknowledged',
  'key_unavailable',
  'idempotency_key_reused',
  'rate_limit_exceeded',
  'internal_error',
  'service_unavailable',
  'upload_too_large',
  'upload_incomplete',
  'upload_not_receiving',
  'upload_mismatch',
  'storage_full',
  'subscription_required',
  'sharing_policy',
  'publish_under_team_key',
  'publish_too_large',
  'pinning_card_needed',
  'publishing_unavailable',
  'held',
  'invalid_keyword_value',
  'keyword_required',
  'keywords_required',
  'too_many_file_keywords',
  'declared_record',
  'ends_now',
  'doc_type_not_found',
  'keyword_not_found',
  'autofill_import_running',
  'too_many_jobs',
] as const;
export type PublicErrorCode = (typeof PUBLIC_ERROR_CODES)[number];
export const PUBLIC_JOB_FAILURE_CODES = [
  'autofill_import_invalid',
  'transfer_too_large',
  'archive_refused',
  'import_index_invalid',
  'import_index_missing',
  'import_notes_forbidden',
  'import_stopped',
] as const;
export type PublicJobFailureCode = (typeof PUBLIC_JOB_FAILURE_CODES)[number];
export const PUBLIC_JOB_FAILURE_WORDS: Readonly<Record<PublicJobFailureCode, string>> = {
  autofill_import_invalid:
    "The file does not read as the set's rows; the job's `fault` names the first fault, with its line and column where it has them.",
  transfer_too_large: 'The file took longer to read than a job may take.',
  archive_refused:
    'The zip holds more files and folders than an import reads, the zip or a file in it inflates past the bytes or the ratio allowed, or it is no archive it can read.',
  import_index_invalid:
    "The index does not read as an import asks; the job's `fault` names the first line that breaks it, and nothing is made.",
  import_index_missing: "The zip holds no file at the index's path; nothing is made.",
  import_notes_forbidden: 'The index brings notes that a key may not import; nothing is made.',
  import_stopped:
    "A batch of files was refused, at the line the job's `stopped_line` gives, by the refusal `stopped_by` names; the files made before it stay.",
};
export const PublicJobFailure = z.strictObject({
  code: z
    .enum([...PUBLIC_ERROR_CODES, ...PUBLIC_JOB_FAILURE_CODES])
    .describe(
      [
        "Why the job failed: a code of the public API's errors, or one a job alone carries:",
        ...PUBLIC_JOB_FAILURE_CODES.map(
          (code) => `- \`${code}\`: ${PUBLIC_JOB_FAILURE_WORDS[code]}`,
        ),
      ].join('\n'),
    ),
});
export type PublicJobFailure = z.infer<typeof PublicJobFailure>;
