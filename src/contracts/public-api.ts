import { z } from 'zod';
import { ApiVersion, CURRENT_API_VERSION } from './api-versions.js';
import type { ApiKeyScope } from './api-keys.js';
import { AuditLine, AuditPublicKey, AuditQuery } from './audit.js';
import { ChangeEvent, EventType, WebhookEvent, WebhookTestEvent } from './events.js';
import { Instant, Ulid } from './primitives.js';
import { AUTOFILL_OPERATIONS } from './public-autofill.js';
import type { PublicErrorCode } from './public-errors.js';
import { FILE_UPLOAD_OPERATIONS } from './public-file-uploads.js';
import { IMPORT_OPERATIONS } from './public-imports.js';
import { ApiItem } from './public-items.js';
import { KEYWORD_OPERATIONS } from './public-keywords.js';
import { listPage, ListQuery } from './public-lists.js';
import { UPLOAD_OPERATIONS } from './public-uploads.js';
import { Space } from './spaces.js';
export const PUBLIC_API_URL = 'https://api.xipdrive.com';
export const PUBLIC_MCP_URL = 'https://mcp.xipdrive.com';
export const MCP_ENDPOINT_PATH = '/mcp';
export const KEY_LIMIT = { requests: 600, seconds: 60 } as const;
export const OPENAPI_PATH = '/openapi.json';
export const DEVELOPER_HOME = 'https://developer.xipdrive.com';
export const REFERENCE_PATH = '/docs/api/';
export const DOCS_PATH = '/docs/';
export const SDKS_PATH = '/docs/sdks/';
export const MCP_PATH = '/docs/mcp/';
export const ERRORS_ANCHOR = 'errors';
export function errorAnchorOf(name: string): string {
  return `error-${name}`;
}
export const IDEMPOTENCY_KEY_MAX = 255;
const InstantFilter = z.iso.datetime().transform((value) => new Date(value).toISOString());
export const PublicEventsQuery = ListQuery.extend({
  type: EventType.optional().describe('Only events of this type.'),
  created_at_gte: InstantFilter.optional().describe('Only events made at or after this instant.'),
  created_at_lt: InstantFilter.optional().describe('Only events made before this instant.'),
});
export type PublicEventsQuery = z.infer<typeof PublicEventsQuery>;
export const ApiSpace = z.object({ id: Ulid, title: Space.shape.title, created_at: Instant });
export type ApiSpace = z.infer<typeof ApiSpace>;
export const ApiItems = listPage(ApiItem);
export type ApiItems = z.infer<typeof ApiItems>;
export const ApiEvents = listPage(WebhookEvent);
export type ApiEvents = z.infer<typeof ApiEvents>;
export const RedeliverEvent = z.strictObject({
  webhook_endpoint_id: Ulid.optional().describe(
    'The endpoint to deliver it to; every enabled endpoint without it.',
  ),
});
export type RedeliverEvent = z.infer<typeof RedeliverEvent>;
export const ContentQuery = z.strictObject({
  acknowledge_unscannable: z
    .enum(['true', 'false'])
    .default('false')
    .describe(
      'true to download a file the virus scanner could not check, its warning acknowledged.',
    ),
});
export type ContentQuery = z.infer<typeof ContentQuery>;
export const PublicAuditQuery = AuditQuery.strict();
export const PublicApiError = z.object({
  error: z.looseObject({
    code: z.string(),
    details: z.array(z.object({ path: z.string() })),
    request_id: Ulid,
    doc_url: z.url(),
    valid_versions: z.array(ApiVersion).optional(),
    limit_bytes: z.number().int().positive().optional(),
  }),
});
export type PublicApiError = z.infer<typeof PublicApiError>;
export type PublicErrorAnswer =
  | 'BadRequest'
  | 'Unauthorized'
  | 'Forbidden'
  | 'ForbiddenForToken'
  | 'NotFound'
  | 'TooManyRequests'
  | 'InternalError'
  | 'ContentNotClean'
  | 'ContentNotReadable'
  | 'UploadTooLarge'
  | 'UploadState'
  | 'UploadRefused'
  | 'PublishingUnavailable'
  | 'ValueRefused'
  | 'FileUploadRefused'
  | 'FileUploadOpenRefused'
  | 'FileSaveRefused'
  | 'FileUploadPartsRefused'
  | 'FileKept'
  | 'AutofillImportState'
  | 'AutofillImportRefused'
  | 'ImportRefused'
  | 'WebhookEndpointDisabled'
  | 'IdempotencyKeyReused'
  | 'ServiceUnavailable';
export const PUBLIC_ERROR_ANSWERS: Readonly<Record<PublicErrorCode, PublicErrorAnswer>> = {
  parameter_unknown: 'BadRequest',
  parameter_invalid: 'BadRequest',
  cursor_invalid: 'BadRequest',
  idempotency_key_missing: 'BadRequest',
  version_invalid: 'BadRequest',
  authentication_required: 'Unauthorized',
  authentication_failed: 'Unauthorized',
  insufficient_scope: 'Forbidden',
  two_step_required: 'ForbiddenForToken',
  resource_not_found: 'NotFound',
  content_not_clean: 'ContentNotClean',
  webhook_endpoint_disabled: 'WebhookEndpointDisabled',
  unscannable_not_acknowledged: 'ContentNotReadable',
  key_unavailable: 'ContentNotReadable',
  idempotency_key_reused: 'IdempotencyKeyReused',
  rate_limit_exceeded: 'TooManyRequests',
  internal_error: 'InternalError',
  service_unavailable: 'ServiceUnavailable',
  upload_too_large: 'UploadTooLarge',
  upload_incomplete: 'UploadState',
  upload_not_receiving: 'UploadState',
  upload_mismatch: 'UploadRefused',
  storage_full: 'UploadRefused',
  subscription_required: 'UploadRefused',
  sharing_policy: 'UploadRefused',
  publish_under_team_key: 'UploadRefused',
  publish_too_large: 'UploadRefused',
  pinning_card_needed: 'UploadRefused',
  publishing_unavailable: 'PublishingUnavailable',
  held: 'UploadState',
  invalid_keyword_value: 'ValueRefused',
  keyword_required: 'ValueRefused',
  keywords_required: 'ValueRefused',
  too_many_file_keywords: 'ValueRefused',
  declared_record: 'FileKept',
  ends_now: 'FileKept',
  doc_type_not_found: 'NotFound',
  keyword_not_found: 'NotFound',
  autofill_import_running: 'AutofillImportState',
  too_many_jobs: 'AutofillImportRefused',
};
const ANSWER_OF_CODE: ReadonlyMap<string, PublicErrorAnswer> = new Map(
  Object.entries(PUBLIC_ERROR_ANSWERS),
);
export function docUrlOf(code: string, isByToken = false): string {
  const named = ANSWER_OF_CODE.get(code);
  const answer = isByToken && named === 'Forbidden' ? 'ForbiddenForToken' : named;
  const anchor = answer === undefined ? ERRORS_ANCHOR : errorAnchorOf(answer);
  return `${DEVELOPER_HOME}${REFERENCE_PATH}#${anchor}`;
}
export type PublicAnswer =
  | {
      readonly kind: 'json';
      readonly schema: z.ZodType;
      readonly example: unknown;
      readonly created?: string | null;
      readonly accepted?: string;
    }
  | {
      readonly kind: 'lines';
      readonly schema: z.ZodType;
      readonly example: string;
    }
  | {
      readonly kind: 'redirect';
      readonly example: string;
    };
export type PublicRefusal =
  | 'content_not_clean'
  | 'unscannable_not_acknowledged'
  | 'key_unavailable'
  | 'webhook_endpoint_disabled'
  | 'service_unavailable'
  | 'upload_too_large'
  | 'upload_incomplete'
  | 'upload_not_receiving'
  | 'upload_mismatch'
  | 'storage_full'
  | 'subscription_required'
  | 'sharing_policy'
  | 'publish_under_team_key'
  | 'publish_too_large'
  | 'pinning_card_needed'
  | 'publishing_unavailable'
  | 'held'
  | 'invalid_keyword_value'
  | 'keyword_required'
  | 'keywords_required'
  | 'too_many_file_keywords'
  | 'declared_record'
  | 'ends_now'
  | 'autofill_import_running'
  | 'too_many_jobs';
export type PublicScope = Exclude<ApiKeyScope, 'scim'>;
export interface PublicOperation {
  readonly id: string;
  readonly method: 'get' | 'post';
  readonly path: string;
  readonly scope: PublicScope;
  readonly auth?: 'oauth';
  readonly summary: string;
  readonly description: string;
  readonly query?: z.ZodType;
  readonly body?: {
    readonly schema: z.ZodType;
    readonly example: unknown;
  };
  readonly answer: PublicAnswer;
  readonly refusals?: readonly PublicRefusal[];
  readonly answerAt?: Readonly<Record<string, PublicErrorAnswer>>;
}
export interface PublicWebhook {
  readonly type: EventType;
  readonly summary: string;
  readonly description: string;
  readonly schema: z.ZodType;
  readonly example: WebhookEvent;
}
const SPACE_ID = '01JCB6Q2T7V8W9X0Y1Z2A3B4C5';
const FOLDER_ID = '01JCB6R4M5N6P7Q8R9S0T1V2W3';
const FILE_ID = '01JCB6S8E9F0G1H2J3K4M5N6P7';
const CURSOR = 'MjAyNi0xMS0wMlQxNDowNTowOS4xMjNafDAxSkNCNlM4RTlGMEcxSDJKM0s0TTVONlA3';
const EXAMPLE_FILE: ApiItem = {
  id: FILE_ID,
  type: 'file',
  space_id: SPACE_ID,
  parent_id: FOLDER_ID,
  name: 'Q3 board pack.pdf',
  created_at: '2026-11-02T14:05:09.123Z',
  size_bytes: 2483117,
  media_type: 'application/pdf',
  doc_type: { id: '01JCB6T9F0G1H2J3K4M5N6P7Q8', name: 'Board pack' },
  scan: 'clean',
};
const EXAMPLE_ITEMS: ApiItems = {
  data: [EXAMPLE_FILE],
  has_more: true,
  next_cursor: CURSOR,
  previous_cursor: CURSOR,
};
const TEAM_ID = '01JCB5K2M3N4P5Q6R7S8T9V0W1';
const EVENT_HASH = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const EXAMPLE_LINES = (
  [
    {
      kind: 'event',
      org_id: TEAM_ID,
      seq: 41,
      at: '2026-11-02T14:05:09.123Z',
      actor: { principal: 'key:01JCB6V3X4Y5Z6A7B8C9D0E1F2', kind: 'agent' },
      operation: 'read.item',
      targets: [{ kind: 'item', id: FILE_ID }],
      outcome: 'done',
      code: null,
      operation_id: null,
      client_address: '203.0.113.7',
      client_agent: 'example-app/1.0',
      detail: {},
      prev_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      hash: EVENT_HASH,
    },
    {
      kind: 'checkpoint',
      org_id: TEAM_ID,
      seq: 41,
      hash: EVENT_HASH,
      at: '2026-11-02T14:05:09.130Z',
      key_id: 'audit-2026-10',
      signature:
        '7mi1JXl4tKfsj_fM03R-rGpazWdduqJ1Qzy3gmlGp83g66nShzKhapl55diZDxrgQ1dms8dgcC2Ac4iHjAFBCg',
    },
  ] satisfies AuditLine[]
)
  .map((line) => `${JSON.stringify(line)}\n`)
  .join('');
const ENDPOINT_ID = '01JCB7E8R9S0T1V2W3X4Y5Z6A7';
const EXAMPLE_EVENT: ChangeEvent = {
  id: '01JCB7D5F6G7H8J9K0M1N2P3Q4',
  type: 'space.changed',
  api_version: CURRENT_API_VERSION,
  created_at: '2026-11-02T14:05:09.123Z',
  data: {
    space_id: SPACE_ID,
    seq: 42,
    change_id: '01JCB7F2G3H4J5K6M7N8P9Q0R1',
    op: 'rename',
    item_ids: [FILE_ID],
    version_ids: [],
    departed_ids: [],
  },
};
const EXAMPLE_TEST_EVENT: WebhookTestEvent = {
  id: '01JCB7G4H5J6K7M8N9P0Q1R2S3',
  type: 'webhook.test',
  api_version: CURRENT_API_VERSION,
  created_at: '2026-11-02T14:06:00.000Z',
  data: { webhook_endpoint_id: ENDPOINT_ID },
};
const EXAMPLE_EVENTS: ApiEvents = {
  data: [EXAMPLE_EVENT],
  has_more: true,
  next_cursor: CURSOR,
  previous_cursor: CURSOR,
};
export const PUBLIC_WEBHOOKS: readonly PublicWebhook[] = [
  {
    type: 'space.changed',
    summary: 'A space changed',
    description:
      "A change one of the team's spaces recorded: the space, the number of its entry in the space's journal, and the ids of the items and versions it touched and of the items that left the space. Read an item with a `files` key for how it is now.",
    schema: ChangeEvent,
    example: EXAMPLE_EVENT,
  },
  {
    type: 'webhook.test',
    summary: "An endpoint's test",
    description: 'What a test of an endpoint sends it, naming the endpoint.',
    schema: WebhookTestEvent,
    example: EXAMPLE_TEST_EVENT,
  },
];
export const PUBLIC_OPERATIONS = [
  {
    id: 'getSpace',
    method: 'get',
    path: '/spaces/{space_id}',
    scope: 'files',
    summary: 'Read a space',
    description: 'A space the key was given as a whole.',
    answer: {
      kind: 'json',
      schema: ApiSpace,
      example: { id: SPACE_ID, title: 'Finance', created_at: '2026-10-01T09:00:00.000Z' },
    },
  },
  {
    id: 'listSpaceItems',
    method: 'get',
    path: '/spaces/{space_id}/items',
    scope: 'files',
    summary: "List a space's root",
    description:
      'The folders and files at the root of a space the key was given as a whole, the oldest first, a page at a time. Nothing in the trash shows, and no shortcut to another place.',
    query: ListQuery,
    answer: { kind: 'json', schema: ApiItems, example: EXAMPLE_ITEMS },
  },
  {
    id: 'listFolderItems',
    method: 'get',
    path: '/folders/{folder_id}/items',
    scope: 'files',
    summary: 'List a folder',
    description:
      'The folders and files in a folder the key reaches, the oldest first, a page at a time. Nothing in the trash shows, and no shortcut to another place.',
    query: ListQuery,
    answer: { kind: 'json', schema: ApiItems, example: EXAMPLE_ITEMS },
  },
  {
    id: 'getItem',
    method: 'get',
    path: '/items/{item_id}',
    scope: 'files',
    summary: 'Read a folder or a file',
    description: 'A folder or a file the key reaches, while it is out of the trash.',
    answer: { kind: 'json', schema: ApiItem, example: EXAMPLE_FILE },
  },
  {
    id: 'getFileContent',
    method: 'get',
    path: '/files/{file_id}/content',
    scope: 'files',
    summary: "Download a file's content",
    description:
      "A file's current version, for a key given it as a downloader: answered `302 Found`, `Location` a signed address of the content that works for 15 minutes and needs no key. A file the virus scanner found infected, or has not checked yet, does not download; one it could not check downloads with `acknowledge_unscannable=true`.",
    query: ContentQuery,
    answer: {
      kind: 'redirect',
      example: 'https://content.example/01JCB6S8E9F0G1H2J3K4M5N6P7?signature=…',
    },
    refusals: ['content_not_clean', 'unscannable_not_acknowledged', 'key_unavailable'],
  },
  {
    id: 'listAuditEvents',
    method: 'get',
    path: '/audit/events',
    scope: 'audit',
    summary: "Read the team's audit trail",
    description:
      'The team\'s audit events after the sequence number `after`, at most `limit`, as JSON lines, each event chained to the one before it by its hash, and last a checkpoint of the trail\'s head, signed with the keys `GET /audit/public-key` gives. A page can hold fewer than `limit` events while more follow it; while they do, it answers `Link` with `rel="next"`, the page after it.',
    query: PublicAuditQuery,
    answer: { kind: 'lines', schema: AuditLine, example: EXAMPLE_LINES },
  },
  {
    id: 'getAuditPublicKey',
    method: 'get',
    path: '/audit/public-key',
    scope: 'audit',
    summary: "The audit trail's signing key",
    description: "The public keys the trail's checkpoints are signed with, to verify an export by.",
    answer: {
      kind: 'json',
      schema: AuditPublicKey,
      example: {
        key_id: 'audit-2026-10',
        spki_pem: '-----BEGIN PUBLIC KEY-----\n…\n-----END PUBLIC KEY-----\n',
        post_quantum: {
          key_id: 'audit-pq-2026-12',
          spki_pem: '-----BEGIN PUBLIC KEY-----\n…\n-----END PUBLIC KEY-----\n',
        },
      },
    },
  },
  {
    id: 'listEvents',
    method: 'get',
    path: '/events',
    scope: 'events',
    summary: "List the team's events",
    description:
      "The team's events of the last 30 days, as its endpoints were sent them, the oldest first, a page at a time: of one type, and made within the instants, where the query names them. A receiver that was down reads on from the last event it processed. A page can hold fewer than `limit` events while more follow it.",
    query: PublicEventsQuery,
    answer: { kind: 'json', schema: ApiEvents, example: EXAMPLE_EVENTS },
    refusals: ['service_unavailable'],
  },
  {
    id: 'getEvent',
    method: 'get',
    path: '/events/{event_id}',
    scope: 'events',
    summary: 'Read an event',
    description: "One of the team's events of the last 30 days, as its endpoints were sent it.",
    answer: { kind: 'json', schema: WebhookEvent, example: EXAMPLE_EVENT },
    refusals: ['service_unavailable'],
  },
  {
    id: 'redeliverEvent',
    method: 'post',
    path: '/events/{event_id}/redeliver',
    scope: 'events',
    summary: 'Deliver an event again',
    description:
      "One of the team's events of the last 30 days, delivered again to the endpoint `webhook_endpoint_id` names, or to every endpoint the team keeps enabled: each is owed it afresh, from its first attempt. Answers the event. An endpoint that is off, or a team with none on, is `409 webhook_endpoint_disabled`.",
    body: { schema: RedeliverEvent, example: { webhook_endpoint_id: ENDPOINT_ID } },
    answer: { kind: 'json', schema: WebhookEvent, example: EXAMPLE_EVENT },
    refusals: ['webhook_endpoint_disabled', 'service_unavailable'],
  },
  ...KEYWORD_OPERATIONS,
  ...UPLOAD_OPERATIONS,
  ...FILE_UPLOAD_OPERATIONS,
  ...AUTOFILL_OPERATIONS,
  ...IMPORT_OPERATIONS,
] as const satisfies readonly PublicOperation[];
