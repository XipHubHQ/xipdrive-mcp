import { z } from 'zod';
import { Instant, PrincipalRef, Ulid } from './primitives.js';
export const NameRule = z.enum([
  'empty',
  'too_long',
  'separator',
  'control_character',
  'reserved_character',
  'trailing_space_or_dot',
  'reserved_name',
  'dot_name',
]);
export type NameRule = z.infer<typeof NameRule>;
export const PlainRefusalCode = z.enum([
  'not_found',
  'wrong_type',
  'cross_org',
  'name_conflict',
  'cycle',
  'in_trash',
  'not_in_trash',
  'same_space',
  'other_space',
  'target_unavailable',
  'pin_not_on_file',
  'handle_conflict',
  'not_locked',
  'lock_expiry_invalid',
  'property_type_mismatch',
  'too_many_properties',
  'too_many_tags',
]);
export type PlainRefusalCode = z.infer<typeof PlainRefusalCode>;
export const Refusal = z.discriminatedUnion('code', [
  z.object({ code: z.literal('name_invalid'), message: z.string(), rule: NameRule }),
  z.object({
    code: z.literal('version_conflict'),
    message: z.string(),
    current_version_id: Ulid,
  }),
  z.object({
    code: z.literal('locked'),
    message: z.string(),
    holder: PrincipalRef,
    expires_at: Instant,
  }),
  z.object({ code: PlainRefusalCode, message: z.string() }),
]);
export type Refusal = z.infer<typeof Refusal>;
export type RefusalCode = Refusal['code'];
