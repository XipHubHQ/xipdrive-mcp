import { z } from 'zod';
import { Instant, PrincipalRef, Ulid } from './primitives.js';
import { PageQuery } from './service.js';
export const IPFS_SCHEME = 'ipfs://';
export function ipfsUrlOf(cid: string): string {
  return `${IPFS_SCHEME}${cid}`;
}
export function addressPathOf(cid: string): string {
  return `/ipfs/${cid}`;
}
const ADDRESS_MARK_PARAM = 'm';
const ADDRESS_MARK = /^[A-Za-z0-9_-]{43}$/;
export function markedAddressOf(origin: string, cid: string, mark: string): string {
  if (!ADDRESS_MARK.test(mark))
    throw new Error('xipdrive: an address mark is 43 base64url characters.');
  const address = new URL(addressPathOf(cid), origin);
  address.searchParams.set(ADDRESS_MARK_PARAM, mark);
  return address.href;
}
export function addressMarkIn(query: string): string | null {
  const [name, mark, ...rest] = query.split('=');
  return rest.length === 0 &&
    name === ADDRESS_MARK_PARAM &&
    mark !== undefined &&
    ADDRESS_MARK.test(mark)
    ? mark
    : null;
}
export const PUBLICATION_STATES = [
  'asked',
  'pinning',
  'live',
  'failed',
  'unpinning',
  'unpublished',
] as const;
export const PublicationState = z.enum(PUBLICATION_STATES);
export type PublicationState = z.infer<typeof PublicationState>;
export const PUBLICATION_END_REASONS = [
  'member',
  'deleted',
  'purged',
  'taken_down',
  'going',
  'sharing_off',
  'failed',
  'refused',
] as const;
export const PublicationEndReason = z.enum(PUBLICATION_END_REASONS);
export type PublicationEndReason = z.infer<typeof PublicationEndReason>;
export const Publication = z.object({
  id: Ulid,
  file_id: Ulid,
  file_name: z.string(),
  version_id: Ulid,
  version_seq: z.number().int().positive(),
  state: PublicationState,
  ipfs_url: z
    .string()
    .regex(new RegExp(`^${IPFS_SCHEME}[A-Za-z0-9]+$`))
    .nullable(),
  https_url: z.url().nullable(),
  created_by: PrincipalRef,
  created_at: Instant,
  ended_at: Instant.nullable(),
});
export type Publication = z.infer<typeof Publication>;
export const PublishVersion = z.strictObject({ version_id: Ulid });
export type PublishVersion = z.infer<typeof PublishVersion>;
export const PublicationsQuery = PageQuery.extend({ file_id: Ulid.optional() });
export type PublicationsQuery = z.infer<typeof PublicationsQuery>;
export const Publications = z.object({
  publications: z.array(Publication),
  next_cursor: z.string().nullable(),
  publishing: z.boolean(),
  may_publish: z.boolean(),
});
export type Publications = z.infer<typeof Publications>;
