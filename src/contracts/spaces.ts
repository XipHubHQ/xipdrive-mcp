import { z } from 'zod';
import { Instant, PrincipalRef, Ulid } from './primitives.js';
export const SpaceKind = z.enum(['personal', 'shared', 'host']);
export type SpaceKind = z.infer<typeof SpaceKind>;
export const HostRef = z.object({
  kind: z.string().min(1).max(64),
  id: z.string().min(1).max(256),
});
export type HostRef = z.infer<typeof HostRef>;
export const SpaceTitle = z.string().trim().min(1).max(256);
export const Space = z
  .object({
    id: Ulid,
    org_id: Ulid,
    kind: SpaceKind,
    title: SpaceTitle,
    owner: PrincipalRef.nullable(),
    host_ref: HostRef.nullable(),
    created_at: Instant,
  })
  .superRefine((space, context) => {
    if ((space.kind === 'personal') !== (space.owner !== null)) {
      context.addIssue({
        code: 'custom',
        path: ['owner'],
        message: 'a personal space has an owner, and no other kind has one',
      });
    }
    if (space.kind === 'host' && space.host_ref === null) {
      context.addIssue({
        code: 'custom',
        path: ['host_ref'],
        message: 'a host space names the container it stands for',
      });
    }
  });
export type Space = z.infer<typeof Space>;
