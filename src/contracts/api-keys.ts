import { z } from 'zod';
import { Creator, Instant, Ulid } from './primitives.js';
import { TeamPageQuery } from './teams.js';
export const KEY_PRINCIPAL_PREFIX = 'key:';
export const API_KEY_ENVIRONMENTS = ['live', 'test'] as const;
export const ApiKeyEnvironment = z.enum(API_KEY_ENVIRONMENTS);
export type ApiKeyEnvironment = z.infer<typeof ApiKeyEnvironment>;
export const API_KEY_SCOPES = ['files', 'audit', 'scim', 'events', 'pins', 'records'] as const;
export const ApiKeyScope = z.enum(API_KEY_SCOPES);
export type ApiKeyScope = z.infer<typeof ApiKeyScope>;
export type PlacedApiKeyScope = Extract<ApiKeyScope, 'files' | 'pins' | 'records'>;
export function isPlacedApiKeyScope(scope: ApiKeyScope): scope is PlacedApiKeyScope {
  return scope === 'files' || scope === 'pins' || scope === 'records';
}
export interface KeyScopesWhere {
  readonly isOwner: boolean;
  readonly canPin: boolean;
  readonly isOwnAccount: boolean;
}
export function keyScopesOffered({
  isOwner,
  canPin,
  isOwnAccount,
}: KeyScopesWhere): readonly ApiKeyScope[] {
  if (isOwnAccount) return canPin ? ['pins'] : [];
  return API_KEY_SCOPES.filter((scope) =>
    scope === 'scim' ? isOwner : scope !== 'pins' || canPin,
  );
}
export const API_KEY_ROLES = ['viewer', 'downloader', 'editor'] as const;
export const ApiKeyRole = z.enum(API_KEY_ROLES);
export type ApiKeyRole = z.infer<typeof ApiKeyRole>;
const API_KEY_SHAPE = String.raw`xd_key_(?:live|test)_[0-9A-HJKMNP-TV-Z]{26}\.[A-Za-z0-9_-]{43}`;
export const ApiKeySecret = z.string().regex(new RegExp(`^${API_KEY_SHAPE}$`), 'an API key');
export type ApiKeySecret = z.infer<typeof ApiKeySecret>;
const HELD_API_KEY = new RegExp(API_KEY_SHAPE);
export function holdsApiKey(text: string): boolean {
  return HELD_API_KEY.test(text);
}
export const ApiKeyResource = z.object({ kind: z.enum(['space', 'item']), id: Ulid });
export type ApiKeyResource = z.infer<typeof ApiKeyResource>;
export const API_KEYS_PER_TEAM = 50;
export const ApiKeyName = z.string().trim().min(1).max(100);
const FilesScope = z.object({
  scope: z.literal('files'),
  resource: ApiKeyResource,
  role: ApiKeyRole,
});
const AuditScope = z.object({ scope: z.literal('audit') });
const ScimScope = z.object({ scope: z.literal('scim') });
const EventsScope = z.object({ scope: z.literal('events') });
const PinsScope = z.object({ scope: z.literal('pins'), resource: ApiKeyResource });
const RecordsScope = z.object({ scope: z.literal('records'), resource: ApiKeyResource });
export const CreateApiKey = z.discriminatedUnion('scope', [
  FilesScope.extend({ name: ApiKeyName }),
  AuditScope.extend({ name: ApiKeyName }),
  ScimScope.extend({ name: ApiKeyName }),
  EventsScope.extend({ name: ApiKeyName }),
  PinsScope.extend({ name: ApiKeyName }),
  RecordsScope.extend({ name: ApiKeyName }),
]);
export type CreateApiKey = z.infer<typeof CreateApiKey>;
const KEY_FIELDS = {
  id: Ulid,
  name: z.string(),
  display: z.string(),
  created_by: Creator,
  created_at: Instant,
  revoked: z.object({ by: Creator, at: Instant }).nullable(),
};
export const ApiKey = z.discriminatedUnion('scope', [
  FilesScope.extend(KEY_FIELDS),
  AuditScope.extend(KEY_FIELDS),
  ScimScope.extend(KEY_FIELDS),
  EventsScope.extend(KEY_FIELDS),
  PinsScope.extend(KEY_FIELDS),
  RecordsScope.extend(KEY_FIELDS),
]);
export type ApiKey = z.infer<typeof ApiKey>;
const SHOWN = { secret: ApiKeySecret.nullable() };
export const MadeApiKey = z.discriminatedUnion('scope', [
  FilesScope.extend(KEY_FIELDS).extend(SHOWN),
  AuditScope.extend(KEY_FIELDS).extend(SHOWN),
  ScimScope.extend(KEY_FIELDS).extend(SHOWN),
  EventsScope.extend(KEY_FIELDS).extend(SHOWN),
  PinsScope.extend(KEY_FIELDS).extend(SHOWN),
  RecordsScope.extend(KEY_FIELDS).extend(SHOWN),
]);
export type MadeApiKey = z.infer<typeof MadeApiKey>;
export const ApiKeysQuery = TeamPageQuery.extend({ scope: ApiKeyScope.optional() });
export type ApiKeysQuery = z.infer<typeof ApiKeysQuery>;
export const ApiKeys = z.object({
  keys: z.array(ApiKey),
  next_cursor: z.string().nullable(),
  publishing: z.boolean(),
});
export type ApiKeys = z.infer<typeof ApiKeys>;
