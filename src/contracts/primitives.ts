import { z } from 'zod';
export const Ulid = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/, 'a ULID');
export type Ulid = z.infer<typeof Ulid>;
export const Instant = z.iso.datetime({ offset: false, precision: 3 });
export type Instant = z.infer<typeof Instant>;
export const TransferUrl = z.object({ url: z.url(), expires_at: Instant });
export type TransferUrl = z.infer<typeof TransferUrl>;
export const ContentHash = z.string().regex(/^[0-9a-f]{64}$/, 'a SHA-256 digest in hex');
export type ContentHash = z.infer<typeof ContentHash>;
export const ByteSize = z.number().int().nonnegative();
export type ByteSize = z.infer<typeof ByteSize>;
export const PAGE_MAX = 200;
export const MediaType = z
  .string()
  .trim()
  .toLowerCase()
  .max(255)
  .regex(/^[a-z0-9][a-z0-9!#$&^_.+-]{0,126}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,126}$/, 'a media type');
export type MediaType = z.infer<typeof MediaType>;
export const UNKNOWN_MEDIA_TYPE = 'application/octet-stream';
export const PrincipalRef = z.string().min(1).max(256);
export type PrincipalRef = z.infer<typeof PrincipalRef>;
export const Creator = z.object({
  principal: PrincipalRef,
  kind: z.enum(['person', 'agent', 'system']),
});
export type Creator = z.infer<typeof Creator>;
export const NameShown = z.string().min(1).nullable();
export type NameShown = z.infer<typeof NameShown>;
export const PersonShown = z.object({ principal: PrincipalRef, name: NameShown });
export type PersonShown = z.infer<typeof PersonShown>;
export const Assignee = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('person'), principal: PrincipalRef, name: NameShown }),
  z.object({ kind: z.literal('group'), id: Ulid, name: NameShown }),
]);
export type Assignee = z.infer<typeof Assignee>;
export const OrgToken = z
  .string()
  .regex(/^[0-9A-HJKMNP-TV-Z]{26}\.[A-Za-z0-9_-]{43}$/, 'a link token');
export type OrgToken = z.infer<typeof OrgToken>;
