import { z } from 'zod';
import { ApiVersion } from './api-versions.js';
import { Command } from './commands.js';
import { JournalEntry } from './journal.js';
import { ItemName, ListedItem } from './items.js';
import { ItemKeywords, MaskShown } from './keywords.js';
import { Assignee, Instant, PAGE_MAX, PersonShown, Ulid } from './primitives.js';
import { NameRule, PlainRefusalCode } from './refusals.js';
import { HostRef, Space, SpaceKind } from './spaces.js';
import { ListedVersion } from './versions.js';
export const CreateSpace = z.object({
  kind: SpaceKind.exclude(['personal']),
  title: z.string().trim().min(1).max(256),
  host_ref: HostRef.nullable(),
});
export type CreateSpace = z.infer<typeof CreateSpace>;
export const CommandRequest = z.object({
  command: Command,
  upload_id: Ulid.nullable(),
});
export type CommandRequest = z.infer<typeof CommandRequest>;
export const CommandResult = z.object({ entries: z.array(JournalEntry) });
export type CommandResult = z.infer<typeof CommandResult>;
export const PageQuery = z.object({
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(PAGE_MAX).default(PAGE_MAX),
});
export type PageQuery = z.infer<typeof PageQuery>;
export const ChildrenSort = z.enum(['name', '-name', 'modified', '-modified']);
export type ChildrenSort = z.infer<typeof ChildrenSort>;
export const ChildrenQuery = PageQuery.extend({
  sort: ChildrenSort.optional(),
  doc_type_id: Ulid.optional(),
});
export type ChildrenQuery = z.infer<typeof ChildrenQuery>;
export const Count = z.number().int().nonnegative();
export const PlaceCounts = z.object({ folders: Count, files: Count, links: Count });
export type PlaceCounts = z.infer<typeof PlaceCounts>;
export const Children = z.object({
  items: z.array(ListedItem),
  next_cursor: z.string().nullable(),
  counts: PlaceCounts,
  keywords: z.array(ItemKeywords).max(PAGE_MAX),
});
export type Children = z.infer<typeof Children>;
export const OwnRoot = Children.extend({ space: Space });
export type OwnRoot = z.infer<typeof OwnRoot>;
export const FolderLookup = z.strictObject({ parent_id: Ulid.nullable(), name: ItemName });
export type FolderLookup = z.infer<typeof FolderLookup>;
export const FolderFound = z.object({
  folder: z.object({ id: Ulid, name: ItemName }).nullable(),
});
export type FolderFound = z.infer<typeof FolderFound>;
export const TrashedItem = z.object({
  item: ListedItem,
  trashed_by_name: z.string().min(1).nullable(),
  parent_name: ItemName.nullable(),
});
export type TrashedItem = z.infer<typeof TrashedItem>;
export const TrashPage = z.object({
  items: z.array(TrashedItem),
  next_cursor: z.string().nullable(),
  window_days: Count,
});
export type TrashPage = z.infer<typeof TrashPage>;
export const VersionSort = z.enum(['seq', '-seq']);
export type VersionSort = z.infer<typeof VersionSort>;
export const VersionsQuery = PageQuery.extend({ sort: VersionSort.optional() });
export type VersionsQuery = z.infer<typeof VersionsQuery>;
export const Versions = z.object({
  versions: z.array(ListedVersion),
  next_cursor: z.string().nullable(),
});
export type Versions = z.infer<typeof Versions>;
export const SPACE_PAGE_MAX = 100;
export const SpacePageQuery = z.object({
  cursor: Ulid.optional(),
  limit: z.coerce.number().int().min(1).max(SPACE_PAGE_MAX).default(SPACE_PAGE_MAX),
});
export type SpacePageQuery = z.infer<typeof SpacePageQuery>;
export const Spaces = z.object({ spaces: z.array(Space), next_cursor: Ulid.nullable() });
export type Spaces = z.infer<typeof Spaces>;
export const HealthReport = z.object({
  ok: z.boolean(),
  version: z.string().nullable(),
  database: z.enum(['ok', 'failing']),
  object_store: z.enum(['ok', 'failing']),
});
export type HealthReport = z.infer<typeof HealthReport>;
export const ServiceErrorCode = z.enum([
  'invalid_request',
  'unauthorized',
  'unknown_org',
  'org_changed',
  'person_changed',
  'operation_reused',
  'host_ref_taken',
  'upload_mismatch',
  'upload_too_large',
  'upload_not_receiving',
  'upload_incomplete',
  'content_not_clean',
  'unscannable_not_acknowledged',
  'archive_refused',
  'transfer_too_large',
  'too_many_jobs',
  'preview_unavailable',
  'pages_unavailable',
  'not_redactable',
  'nothing_to_redact',
  'not_rewindable',
  'at_out_of_range',
  'held',
  'retained',
  'disposition_changed',
  'certificate_under_way',
  'declared_record',
  'not_kept',
  'ending_count_changed',
  'ends_now',
  'period_out_of_range',
  'retention_changed',
  'unavailable',
  'internal',
  'insufficient_scope',
  'origin_forbidden',
  'edge_required',
  'rate_limit_exceeded',
  'captcha_refused',
  'sign_in_code_incorrect',
  'sign_in_code_expired',
  'sign_in_code_exhausted',
  'sign_in_code_not_used',
  'test_identity_refused',
  'password_incorrect',
  'password_breached',
  'reset_link_invalid',
  'password_not_used',
  'fresh_sign_in_required',
  'email_unchanged',
  'email_taken',
  'email_held_by_company',
  'password_set',
  'two_step_code_incorrect',
  'backup_code_incorrect',
  'two_step_expired',
  'two_step_exhausted',
  'two_step_locked',
  'two_step_on',
  'two_step_off',
  'two_step_required',
  'text_code_incorrect',
  'text_code_expired',
  'phone_not_textable',
  'passkey_unknown',
  'passkey_failed',
  'passkey_unverified',
  'passkey_expired',
  'passkey_password_required',
  'passkey_not_offered',
  'passkeys_full',
  'passkey_none',
  'passkey_last_way',
  'member_exists',
  'member_last_owner',
  'member_owner_required',
  'member_successor_invalid',
  'member_folder_last_owner',
  'member_next_owner_required',
  'member_next_owner_invalid',
  'member_successor_required',
  'member_next_owners_over_limit',
  'member_suspended',
  'group_name_taken',
  'group_member_exists',
  'group_from_directory',
  'domain_claimed',
  'domain_taken',
  'domain_unproven',
  'sso_metadata_invalid',
  'sso_issuer_invalid',
  'verified_domain_required',
  'sso_not_set',
  'company_sign_in_required',
  'sso_owner_required',
  'invitation_closed',
  'invitation_for_another',
  'next_owner_required',
  'link_closed',
  'task_link_closed',
  'link_password_required',
  'link_password_incorrect',
  'link_email_required',
  'link_email_unproven',
  'link_folder_required',
  'sharing_policy',
  'grant_exists',
  'grant_last_owner',
  'grant_member_required',
  'stream_unavailable',
  'billing_subscribed',
  'billing_enterprise',
  'subscription_required',
  'storage_full',
  'link_paused',
  'too_many_api_keys',
  'api_key_revoked',
  'scim_owner_required',
  'key_owner_required',
  'key_connected',
  'key_region_mismatch',
  'key_unavailable',
  'too_many_saved_searches',
  'events_unavailable',
  'too_many_webhook_endpoints',
  'webhook_url_refused',
  'webhook_endpoint_disabled',
  'doc_type_name_taken',
  'too_many_doc_types',
  'doc_type_in_use',
  'doc_type_not_found',
  'folder_template_name_taken',
  'too_many_folder_templates',
  'folder_template_not_found',
  'keyword_name_taken',
  'too_many_keywords',
  'keyword_option_taken',
  'too_many_keyword_options',
  'last_keyword_option',
  'keyword_in_use',
  'keyword_option_in_use',
  'keyword_not_found',
  'too_many_type_keywords',
  'too_many_featured_keywords',
  'too_many_file_keywords',
  'invalid_keyword_value',
  'keywords_required',
  'keyword_required',
  'keyword_masked',
  'autofill_set_name_taken',
  'too_many_autofill_sets',
  'too_many_autofill_keywords',
  'autofill_set_not_found',
  'autofill_key_kind',
  'keyword_in_autofill_set',
  'autofill_import_running',
  'autofill_import_invalid',
  'import_index_invalid',
  'import_index_missing',
  'import_stopped',
  'import_notes_forbidden',
  'import_marks_missing',
  'idempotency_key_missing',
  'authentication_required',
  'authentication_failed',
  'version_invalid',
  'cursor_invalid',
  'parameter_unknown',
  'export_too_large',
  'capture_setting',
  'too_many_mentions',
  'mention_cannot_view',
  'related_self',
  'not_a_file',
  'already_related',
  'too_many_related',
  'not_related',
  'too_many_annotations',
  'not_author',
  'annotation_type_mismatch',
  'annotation_privacy_fixed',
  'annotation_type_name_taken',
  'too_many_annotation_types',
  'annotation_type_in_use',
  'annotation_type_fixed',
  'annotation_type_not_found',
  'xippy_unavailable',
  'xippy_refused',
  'xippy_key_refused',
  'upstream_error',
  'workflow_not_found',
  'run_in_progress',
  'assignee_cannot_view',
  'workflow_name_taken',
  'too_many_workflows',
  'task_closed',
  'file_in_trash',
  'version_changed',
  'opening_changed',
  'condition_keyword_kind',
  'no_step_applies',
  'docuware_address_refused',
  'docuware_unreadable',
  'docuware_refresh_unsupported',
  'docuware_import_running',
  'docuware_disconnected',
  'publishing_unavailable',
  'publish_under_team_key',
  'publish_too_large',
  'pinning_card_needed',
  'already_published',
  'blueprint_owner_required',
  'oauth_request_invalid',
  'oauth_request_expired',
  'oauth_app_off',
]);
export type ServiceErrorCode = z.infer<typeof ServiceErrorCode>;
export const TASK_OUTCOMES = ['approved', 'rejected', 'cancelled'] as const;
export const TaskOutcome = z.enum(TASK_OUTCOMES);
export type TaskOutcome = z.infer<typeof TaskOutcome>;
export const ApiError = z.object({
  error: z.object({
    code: z.union([
      ServiceErrorCode,
      PlainRefusalCode,
      z.enum(['name_invalid', 'version_conflict', 'locked']),
    ]),
    message: z.string(),
    details: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
    current_version_id: Ulid.optional(),
    holder: z.string().optional(),
    hold_ids: z.array(Ulid).optional(),
    kept_until: Instant.optional(),
    due_for_review: z.literal(true).optional(),
    item_ids: z.array(Ulid).optional(),
    locked_until: Instant.optional(),
    ending_count: z.number().int().min(0).optional(),
    doc_type_id: Ulid.nullable().optional(),
    folder_ids: z.array(Ulid).optional(),
    file_count: z.number().int().nonnegative().optional(),
    annotation_count: z.number().int().nonnegative().optional(),
    folder_count: z.number().int().nonnegative().optional(),
    rule_count: z.number().int().nonnegative().optional(),
    template_count: z.number().int().nonnegative().optional(),
    type_count: z.number().int().nonnegative().optional(),
    autofill_set_id: Ulid.optional(),
    row_count: z.number().int().nonnegative().optional(),
    workflow_count: z.number().int().nonnegative().optional(),
    keyword_id: Ulid.optional(),
    keyword_ids: z.array(Ulid).optional(),
    shown: MaskShown.optional(),
    valid_versions: z.array(ApiVersion).optional(),
    principal: z.string().optional(),
    expires_at: Instant.optional(),
    rule: NameRule.optional(),
    limit_bytes: z.number().int().positive().optional(),
    right: z.string().optional(),
    step_index: z.number().int().nonnegative().optional(),
    assignee: Assignee.optional(),
    decided_by: PersonShown.optional(),
    outcome: TaskOutcome.optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
