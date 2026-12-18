import { z } from 'zod';
import { ByteSize, Instant, Ulid } from './primitives.js';
export const OrgKind = z.enum(['personal', 'team']);
export type OrgKind = z.infer<typeof OrgKind>;
export const ORG_ROLES = [
  'owner',
  'admin',
  'user_admin',
  'billing_admin',
  'compliance_admin',
  'member',
] as const;
export const OrgRole = z.enum(ORG_ROLES);
export type OrgRole = z.infer<typeof OrgRole>;
export const ORG_RIGHTS = [
  'settings',
  'spaces',
  'records',
  'holds',
  'erasures',
  'audit',
  'events',
  'members',
  'billing',
] as const;
export type OrgRight = (typeof ORG_RIGHTS)[number];
export const RIGHTS_OF_ROLE: Readonly<Record<OrgRole, readonly OrgRight[]>> = {
  owner: ORG_RIGHTS,
  admin: ORG_RIGHTS,
  user_admin: ['members'],
  billing_admin: ['billing'],
  compliance_admin: ['records', 'holds', 'erasures', 'audit'],
  member: [],
};
export const Org = z.object({
  id: Ulid,
  kind: OrgKind,
  name: z.string().trim().min(1).max(256),
  max_upload_bytes: ByteSize.nullable(),
  created_at: Instant,
});
export type Org = z.infer<typeof Org>;
