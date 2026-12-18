import { z } from 'zod';
import { ApiVersion } from './api-versions.js';
import { JournalOp } from './journal.js';
import { Creator, Instant, Ulid } from './primitives.js';
import { PageQuery } from './service.js';
export const SpaceChangedData = z.object({
  space_id: Ulid,
  seq: z.number().int().positive(),
  change_id: Ulid,
  op: JournalOp,
  item_ids: z.array(Ulid),
  version_ids: z.array(Ulid),
  departed_ids: z.array(Ulid),
});
export type SpaceChangedData = z.infer<typeof SpaceChangedData>;
export const ChangeEvent = z.object({
  id: Ulid,
  type: z.literal('space.changed'),
  api_version: ApiVersion,
  created_at: Instant,
  data: SpaceChangedData,
});
export type ChangeEvent = z.infer<typeof ChangeEvent>;
export const WebhookTestEvent = z.object({
  id: Ulid,
  type: z.literal('webhook.test'),
  api_version: ApiVersion,
  created_at: Instant,
  data: z.object({ webhook_endpoint_id: Ulid }),
});
export type WebhookTestEvent = z.infer<typeof WebhookTestEvent>;
export const WebhookEvent = z.discriminatedUnion('type', [ChangeEvent, WebhookTestEvent]);
export type WebhookEvent = z.infer<typeof WebhookEvent>;
export const EVENT_TYPES = ['space.changed', 'webhook.test'] as const;
export const EventType = z.enum(EVENT_TYPES);
export type EventType = z.infer<typeof EventType>;
export const EventEnvelope = z.object({
  id: Ulid,
  type: z.string().min(1),
  api_version: z.string().min(1),
  created_at: Instant,
  data: z.record(z.string(), z.unknown()),
});
export type EventEnvelope = z.infer<typeof EventEnvelope>;
export const WEBHOOK_ENDPOINT_STATUSES = ['enabled', 'disabled'] as const;
export const WebhookEndpointStatus = z.enum(WEBHOOK_ENDPOINT_STATUSES);
export type WebhookEndpointStatus = z.infer<typeof WebhookEndpointStatus>;
export const WEBHOOK_DISABLED_REASONS = [
  'requested',
  'gone',
  'failing',
  'maker_lost_access',
] as const;
export const WebhookDisabledReason = z.enum(WEBHOOK_DISABLED_REASONS);
export type WebhookDisabledReason = z.infer<typeof WebhookDisabledReason>;
export const WEBHOOK_ENDPOINTS_PER_TEAM = 16;
export const WEBHOOK_SEND_TIMEOUT_MS = 15000;
export const WEBHOOK_FAILING_DAYS = 5;
export const SECRET_OVERLAP_SECONDS = 86400;
export const WebhookEndpointUrl = z
  .url({ protocol: /^https$/, hostname: z.regexes.domain, normalize: true })
  .max(2048)
  .refine((url) => {
    const parsed = new URL(url);
    return parsed.port === '' && parsed.username === '' && parsed.password === '';
  }, 'An https address on port 443, with no user or password in it.');
export const WebhookEndpointDescription = z.string().trim().min(1).max(256);
export const WebhookSecret = z
  .string()
  .regex(/^whsec_[A-Za-z0-9+/]{43}=$/, 'a webhook signing secret');
export type WebhookSecret = z.infer<typeof WebhookSecret>;
export const CreateWebhookEndpoint = z.strictObject({
  url: WebhookEndpointUrl,
  description: WebhookEndpointDescription.optional(),
});
export type CreateWebhookEndpoint = z.infer<typeof CreateWebhookEndpoint>;
export const UpdateWebhookEndpoint = z.strictObject({
  url: WebhookEndpointUrl.optional(),
  description: WebhookEndpointDescription.nullable().optional(),
  status: WebhookEndpointStatus.optional(),
});
export type UpdateWebhookEndpoint = z.infer<typeof UpdateWebhookEndpoint>;
export const WebhookEndpoint = z.object({
  id: Ulid,
  url: z.string(),
  description: z.string().nullable(),
  status: WebhookEndpointStatus,
  disabled: z.object({ reason: WebhookDisabledReason, at: Instant }).nullable(),
  failing_since: Instant.nullable(),
  previous_secret_expires_at: Instant.nullable(),
  created_by: Creator,
  created_at: Instant,
  updated_at: Instant,
});
export type WebhookEndpoint = z.infer<typeof WebhookEndpoint>;
export const MadeWebhookEndpoint = WebhookEndpoint.extend({ secret: WebhookSecret.nullable() });
export type MadeWebhookEndpoint = z.infer<typeof MadeWebhookEndpoint>;
export const WebhookEndpoints = z.object({ endpoints: z.array(WebhookEndpoint) });
export type WebhookEndpoints = z.infer<typeof WebhookEndpoints>;
export const DELIVERY_STATES = ['pending', 'delivered', 'failed'] as const;
export const ATTEMPT_FAILURES = [
  'timeout',
  'dns_error',
  'address_refused',
  'connection_refused',
  'connection_reset',
  'tls_error',
  'network_error',
] as const;
export const AttemptFailure = z.enum(ATTEMPT_FAILURES);
export type AttemptFailure = z.infer<typeof AttemptFailure>;
export const DELIVERY_FAILURES = [
  ...ATTEMPT_FAILURES,
  'endpoint_disabled',
  'sender_stopped',
] as const;
export type DeliveryFailure = (typeof DELIVERY_FAILURES)[number];
export const RESPONSE_BODY_KEPT_BYTES = 4096;
export const DeliveryAttempt = z.object({
  id: Ulid,
  webhook_endpoint_id: Ulid,
  event_id: Ulid,
  event_type: EventType,
  attempted_at: Instant,
  duration_ms: z.number().int().nonnegative(),
  status: z.number().int().min(100).max(999).nullable(),
  failure: AttemptFailure.nullable(),
  response_headers: z.record(z.string(), z.string()).nullable(),
  response_body: z.string().nullable(),
});
export type DeliveryAttempt = z.infer<typeof DeliveryAttempt>;
export const DELIVERY_ATTEMPTS_PAGE_MAX = 25;
export const DeliveryAttemptsQuery = PageQuery.extend({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(DELIVERY_ATTEMPTS_PAGE_MAX)
    .default(DELIVERY_ATTEMPTS_PAGE_MAX),
});
export type DeliveryAttemptsQuery = z.infer<typeof DeliveryAttemptsQuery>;
export const DeliveryAttempts = z.object({
  attempts: z.array(DeliveryAttempt),
  next_cursor: z.string().nullable(),
});
export type DeliveryAttempts = z.infer<typeof DeliveryAttempts>;
export const WEBHOOK_HEADERS = {
  id: 'webhook-id',
  timestamp: 'webhook-timestamp',
  signature: 'webhook-signature',
} as const;
export const EVENT_TOLERANCE_SECONDS = 300;
const SECRET_PREFIX = 'whsec_';
const SECRET_BYTES = { least: 24, most: 64 } as const;
export function eventSecretKey(secret: string): Uint8Array<ArrayBuffer> | null {
  if (!secret.startsWith(SECRET_PREFIX)) return null;
  const encoded = secret.slice(SECRET_PREFIX.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) return null;
  const binary = atob(encoded);
  if (binary.length < SECRET_BYTES.least || binary.length > SECRET_BYTES.most) return null;
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
function utf8(text: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(text);
}
function hmacKey(key: Uint8Array<ArrayBuffer>, usage: 'sign' | 'verify') {
  return globalThis.crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, [
    usage,
  ]);
}
async function mac(key: Uint8Array<ArrayBuffer>, signed: string): Promise<Uint8Array> {
  return new Uint8Array(
    await globalThis.crypto.subtle.sign('HMAC', await hmacKey(key, 'sign'), utf8(signed)),
  );
}
function base64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}
function keyOf(secret: string): Uint8Array<ArrayBuffer> {
  const key = eventSecretKey(secret);
  if (key === null)
    throw new Error('xipdrive: an event secret is whsec_ and 24 to 64 bytes, base64');
  return key;
}
export async function signEvent(
  secrets: readonly string[],
  id: string,
  timestamp: string,
  body: string,
): Promise<string> {
  const signatures: string[] = [];
  for (const secret of secrets)
    signatures.push(`v1,${base64(await mac(keyOf(secret), `${id}.${timestamp}.${body}`))}`);
  return signatures.join(' ');
}
export async function signedEventHeaders(input: {
  readonly secrets: readonly [string, ...string[]];
  readonly body: string;
  readonly eventId: string;
  readonly now: number;
}): Promise<Record<string, string>> {
  const timestamp = String(input.now);
  return {
    'content-type': 'application/json',
    [WEBHOOK_HEADERS.id]: input.eventId,
    [WEBHOOK_HEADERS.timestamp]: timestamp,
    [WEBHOOK_HEADERS.signature]: await signEvent(
      input.secrets,
      input.eventId,
      timestamp,
      input.body,
    ),
  };
}
export type EventHeaders = Readonly<Record<string, string | readonly string[] | undefined>>;
function header(headers: EventHeaders, name: string): string | undefined {
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers))
    if (key.toLowerCase() === wanted) return typeof value === 'string' ? value : value?.[0];
  return undefined;
}
function bytesOfBase64(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(text)) return null;
  try {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}
export type EventVerdict =
  | {
      readonly ok: true;
    }
  | {
      readonly ok: false;
      readonly reason: 'missing' | 'timestamp' | 'signature';
    };
export async function verifyEvent(input: {
  readonly secrets: readonly string[];
  readonly headers: EventHeaders;
  readonly body: string;
  readonly now?: number;
  readonly toleranceSeconds?: number;
}): Promise<EventVerdict> {
  const id = header(input.headers, WEBHOOK_HEADERS.id);
  const timestamp = header(input.headers, WEBHOOK_HEADERS.timestamp);
  const signatures = header(input.headers, WEBHOOK_HEADERS.signature);
  if (id === undefined || timestamp === undefined || signatures === undefined)
    return { ok: false, reason: 'missing' };
  if (!/^\d{1,12}$/.test(timestamp)) return { ok: false, reason: 'timestamp' };
  const now = input.now ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(timestamp)) > (input.toleranceSeconds ?? EVENT_TOLERANCE_SECONDS))
    return { ok: false, reason: 'timestamp' };
  const presented = signatures
    .split(' ')
    .flatMap((each) => (each.startsWith('v1,') ? [bytesOfBase64(each.slice(3))] : []))
    .filter((each) => each !== null);
  const signed = utf8(`${id}.${timestamp}.${input.body}`);
  let matched = false;
  for (const secret of input.secrets) {
    const key = eventSecretKey(secret);
    if (key === null) continue;
    const verifier = await hmacKey(key, 'verify');
    for (const signature of presented)
      if (await globalThis.crypto.subtle.verify('HMAC', verifier, signature, signed))
        matched = true;
  }
  return matched ? { ok: true } : { ok: false, reason: 'signature' };
}
