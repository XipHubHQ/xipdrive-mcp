import { z } from 'zod';
import { Instant } from './primitives.js';
export const KMS_KEY_ARN =
  /^arn:aws:kms:([a-z]{2}(?:-[a-z]+)+-\d):(\d{12}):key\/(?:mrk-[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
export const KmsKeyArn = z.string().regex(KMS_KEY_ARN);
export type KmsKeyArn = z.infer<typeof KmsKeyArn>;
export function kmsKeyRegionOf(arn: KmsKeyArn): string {
  const region = KMS_KEY_ARN.exec(arn)?.[1];
  if (region === undefined) throw new Error(`xipdrive: '${arn}' is not a KMS key's ARN`);
  return region;
}
export const KEY_STATES = ['checking', 'ready', 'refused', 'lost'] as const;
export const KeyState = z.enum(KEY_STATES);
export type KeyState = z.infer<typeof KeyState>;
export const KEY_REFUSALS = [
  'key_not_found',
  'key_denied',
  'key_not_enabled',
  'key_not_symmetric',
  'key_unscoped',
  'scanner_denied',
  'scan_failed',
  'check_unfinished',
] as const;
export const KeyRefusal = z.enum(KEY_REFUSALS);
export type KeyRefusal = z.infer<typeof KeyRefusal>;
export const KeyConnectRefusal = KeyRefusal.exclude(['key_not_found']);
export type KeyConnectRefusal = z.infer<typeof KeyConnectRefusal>;
export const KeyLoss = KeyRefusal.extract(['key_not_found', 'key_denied', 'key_not_enabled']);
export type KeyLoss = z.infer<typeof KeyLoss>;
export const EncryptionKeyConnect = z.strictObject({ arn: KmsKeyArn });
export type EncryptionKeyConnect = z.infer<typeof EncryptionKeyConnect>;
export const EncryptionKey = z.object({
  arn: KmsKeyArn,
  state: KeyState,
  refusal: KeyRefusal.nullable(),
  connected_at: Instant,
  checked_at: Instant.nullable(),
  lost_at: Instant.nullable(),
});
export type EncryptionKey = z.infer<typeof EncryptionKey>;
export const REPLACEABLE_STATES: readonly KeyState[] = ['refused', 'lost'];
export function isReplaceable(key: Pick<EncryptionKey, 'state'>): boolean {
  return REPLACEABLE_STATES.includes(key.state);
}
const PolicyCondition = z.record(
  z.string(),
  z.record(z.string(), z.union([z.string(), z.array(z.string())])),
);
export const KeyPolicyStatement = z.object({
  Sid: z.string(),
  Effect: z.literal('Allow'),
  Principal: z.object({ AWS: z.string() }),
  Action: z.array(z.string()),
  Resource: z.literal('*'),
  Condition: PolicyCondition.optional(),
});
export type KeyPolicyStatement = z.infer<typeof KeyPolicyStatement>;
export const EncryptionKeySettings = z.object({
  key: EncryptionKey.nullable(),
  region: z.string(),
  statements: z.array(KeyPolicyStatement),
});
export type EncryptionKeySettings = z.infer<typeof EncryptionKeySettings>;
export const KEY_UNAVAILABLE = 'The team’s key can’t be used.';
