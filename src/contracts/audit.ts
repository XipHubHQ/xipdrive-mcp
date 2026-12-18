import { z } from 'zod';
import { ContentHash, Creator, Instant, Ulid } from './primitives.js';
export const GENESIS_HASH = '0'.repeat(64);
type Json =
  | null
  | boolean
  | number
  | string
  | Json[]
  | {
      [key: string]: Json;
    };
function encode(value: Json): string {
  if (Array.isArray(value)) return `[${value.map(encode).join(',')}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const keys = Object.keys(value).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${keys.map((key) => `${JSON.stringify(key)}:${encode(value[key] ?? null)}`).join(',')}}`;
}
export function canonical(value: unknown): string {
  const json: Json = JSON.parse(JSON.stringify(value) ?? 'null');
  return encode(json);
}
export const AuditTarget = z.object({
  kind: z.string().regex(/^[a-z][a-z_]{0,31}$/),
  id: Ulid,
});
export type AuditTarget = z.infer<typeof AuditTarget>;
export const AuditFields = z.object({
  org_id: Ulid,
  seq: z.number().int().positive(),
  at: Instant,
  actor: Creator,
  operation: z.string().regex(/^[a-z_]+(\.[a-z_]+)+$/),
  targets: z.array(AuditTarget),
  outcome: z.enum(['done', 'refused']),
  code: z.string().nullable(),
  operation_id: z.string().nullable(),
  client_address: z.string().max(64).nullable(),
  client_agent: z.string().max(512).nullable(),
  detail: z.record(z.string(), z.union([z.string(), z.number(), z.null()])),
  prev_hash: ContentHash,
});
export type AuditFields = z.infer<typeof AuditFields>;
export const AuditEvent = AuditFields.extend({ hash: ContentHash });
export type AuditEvent = z.infer<typeof AuditEvent>;
export const AuditCheckpoint = z.object({
  org_id: Ulid,
  seq: z.number().int().nonnegative(),
  hash: ContentHash,
  at: Instant,
  key_id: z.string().min(1),
  signature: z.string().regex(/^[A-Za-z0-9_-]+$/),
  pq_key_id: z.string().min(1).optional(),
  pq_signature: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .optional(),
});
export type AuditCheckpoint = z.infer<typeof AuditCheckpoint>;
export function checkpointBytes(
  checkpoint: Omit<AuditCheckpoint, 'signature' | 'pq_key_id' | 'pq_signature'>,
): Uint8Array {
  const { org_id, seq, hash, at, key_id } = checkpoint;
  return new TextEncoder().encode(canonical({ org_id, seq, hash, at, key_id }));
}
export function pqCheckpointBytes(
  checkpoint: Omit<AuditCheckpoint, 'signature' | 'pq_key_id' | 'pq_signature'> & {
    readonly pq_key_id: string;
  },
): Uint8Array {
  const { org_id, seq, hash, at, key_id, pq_key_id } = checkpoint;
  return new TextEncoder().encode(canonical({ org_id, seq, hash, at, key_id, pq_key_id }));
}
export const AuditLine = z.discriminatedUnion('kind', [
  AuditEvent.extend({ kind: z.literal('event') }),
  AuditCheckpoint.extend({ kind: z.literal('checkpoint') }),
]);
export type AuditLine = z.infer<typeof AuditLine>;
export const AuditPublicKey = z.object({
  key_id: z.string().min(1),
  spki_pem: z.string(),
  post_quantum: z.object({ key_id: z.string().min(1), spki_pem: z.string() }).optional(),
});
export type AuditPublicKey = z.infer<typeof AuditPublicKey>;
export const AuditQuery = z.object({
  after: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(0)
    .describe('The sequence number of the last event already read; 0 for the first.'),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .default(500)
    .describe('Events per page, 1 to 1000; 500 unless given.'),
});
export type AuditQuery = z.infer<typeof AuditQuery>;
