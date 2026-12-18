import { z } from 'zod';
import { OrgUse } from './billing.js';
import { Creator, Instant, PrincipalRef, OrgToken, Ulid } from './primitives.js';
import { Count, PageQuery } from './service.js';
import { OrgKind, OrgRole } from './orgs.js';
import { ActOpening } from './act-opening.js';
export const TEAM_PAGE_MAX = 100;
export const TeamPageQuery = PageQuery.extend({
  limit: z.coerce.number().int().min(1).max(TEAM_PAGE_MAX).default(TEAM_PAGE_MAX),
});
export type TeamPageQuery = z.infer<typeof TeamPageQuery>;
export const INVITED_ROLES = ['admin', 'member'] as const satisfies readonly OrgRole[];
export const InvitedRole = z.enum(INVITED_ROLES);
export type InvitedRole = z.infer<typeof InvitedRole>;
export const TeamName = z.string().trim().min(1).max(256);
export const CreateTeam = z.object({ name: TeamName });
export type CreateTeam = z.infer<typeof CreateTeam>;
export const Team = z.object({ id: Ulid, name: TeamName, created_at: Instant });
export type Team = z.infer<typeof Team>;
export const DomainJoin = z.object({ open: z.boolean() });
export type DomainJoin = z.infer<typeof DomainJoin>;
export const TwoStepRule = z.strictObject({ required: z.boolean() });
export type TwoStepRule = z.infer<typeof TwoStepRule>;
export const TeamTwoStep = z.object({
  required: z.boolean(),
  members: Count,
  set_up: Count,
  not_set_up: z.array(z.string()),
});
export type TeamTwoStep = z.infer<typeof TeamTwoStep>;
export const TeamMember = z.object({
  id: Ulid,
  principal: PrincipalRef,
  role: OrgRole,
  joined_at: Instant,
  suspended_at: Instant.nullable(),
});
export type TeamMember = z.infer<typeof TeamMember>;
export const ListedPerson = z.object({ name: z.string(), email: z.string() }).nullable();
export type ListedPerson = z.infer<typeof ListedPerson>;
export const ListedMember = TeamMember.extend({ person: ListedPerson });
export type ListedMember = z.infer<typeof ListedMember>;
export const TeamMembers = z.object({
  members: z.array(ListedMember),
  next_cursor: z.string().nullable(),
});
export type TeamMembers = z.infer<typeof TeamMembers>;
export const HandedTeam = z.object({ id: Ulid, name: TeamName, members: z.array(ListedMember) });
export type HandedTeam = z.infer<typeof HandedTeam>;
export const NextOwners = z.object({ teams: z.array(HandedTeam) });
export type NextOwners = z.infer<typeof NextOwners>;
export const NextOwner = z.strictObject({ team_id: Ulid, member_id: Ulid });
export type NextOwner = z.infer<typeof NextOwner>;
export const TEAMS_HANDED_MAX = 100;
export const DeleteAccountBody = z.strictObject({
  next_owners: z
    .array(NextOwner)
    .max(TEAMS_HANDED_MAX)
    .refine((owners) => new Set(owners.map((owner) => owner.team_id)).size === owners.length, {
      message: 'Name each team once.',
    }),
  opening: ActOpening,
  person: Ulid,
});
export type DeleteAccountBody = z.infer<typeof DeleteAccountBody>;
export const MemberRole = z.object({ role: OrgRole });
export type MemberRole = z.infer<typeof MemberRole>;
export const NEXT_OWNERS_MAX = 100;
export const NextFolderOwner = z.object({ folder_id: Ulid, member_id: Ulid });
export type NextFolderOwner = z.infer<typeof NextFolderOwner>;
export const MemberRemoval = z
  .object({
    successor_id: Ulid.optional(),
    next_owners: z.array(NextFolderOwner).max(NEXT_OWNERS_MAX).optional(),
  })
  .default({});
export type MemberRemoval = z.infer<typeof MemberRemoval>;
export const HandedFolder = z.object({
  id: Ulid,
  name: z.string().min(1).max(256),
  given_to: z.array(Ulid),
});
export type HandedFolder = z.infer<typeof HandedFolder>;
export const HandedCounts = z.object({ files: Count, shares: Count, links: Count });
export type HandedCounts = z.infer<typeof HandedCounts>;
export const MemberHandOn = z.object({
  folders: z.array(HandedFolder),
  can_take_over: z.boolean(),
  counts: HandedCounts,
});
export type MemberHandOn = z.infer<typeof MemberHandOn>;
export const GROUP_NAME_MAX_LENGTH = 128;
export const GroupName = z.string().trim().min(1).max(GROUP_NAME_MAX_LENGTH);
export const TeamGroup = z.object({
  id: Ulid,
  name: GroupName,
  from_directory: z.boolean(),
  created_at: Instant,
});
export type TeamGroup = z.infer<typeof TeamGroup>;
export const TeamGroups = z.object({
  groups: z.array(TeamGroup),
  next_cursor: z.string().nullable(),
});
export type TeamGroups = z.infer<typeof TeamGroups>;
export const NameGroup = z.object({ name: GroupName });
export type NameGroup = z.infer<typeof NameGroup>;
export const AddGroupMember = z.object({ member_id: Ulid });
export type AddGroupMember = z.infer<typeof AddGroupMember>;
export const GroupMember = TeamMember.extend({ added_at: Instant });
export type GroupMember = z.infer<typeof GroupMember>;
export const ListedGroupMember = GroupMember.extend({ person: ListedPerson });
export type ListedGroupMember = z.infer<typeof ListedGroupMember>;
export const GroupMembers = z.object({
  members: z.array(ListedGroupMember),
  next_cursor: z.string().nullable(),
});
export type GroupMembers = z.infer<typeof GroupMembers>;
export const InvitedEmail = z
  .email()
  .max(254)
  .transform((email) => email.toLowerCase());
export const InviteMember = z.object({ email: InvitedEmail, role: InvitedRole.default('member') });
export type InviteMember = z.infer<typeof InviteMember>;
export const InvitationStatus = z.enum(['pending', 'accepted', 'revoked', 'expired']);
export type InvitationStatus = z.infer<typeof InvitationStatus>;
export const TeamInvitation = z.object({
  id: Ulid,
  email: z.string(),
  role: InvitedRole,
  status: InvitationStatus,
  invited_by: Creator,
  expires_at: Instant,
  created_at: Instant,
});
export type TeamInvitation = z.infer<typeof TeamInvitation>;
export const TeamInvitations = z.object({
  invitations: z.array(TeamInvitation),
  next_cursor: z.string().nullable(),
});
export type TeamInvitations = z.infer<typeof TeamInvitations>;
export const AcceptInvitation = z.object({ token: OrgToken });
export type AcceptInvitation = z.infer<typeof AcceptInvitation>;
export const PreviewInvitation = z.object({ token: OrgToken });
export type PreviewInvitation = z.infer<typeof PreviewInvitation>;
export const InvitationPreview = z.object({
  team_name: z.string(),
  invited_by: z.string().nullable(),
  role: InvitedRole,
  email: z.string(),
  status: InvitationStatus,
  expires_at: Instant,
});
export type InvitationPreview = z.infer<typeof InvitationPreview>;
const TYPED_DOMAIN = /^[^\s/@:?#[\]\\]+$/;
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const DOMAIN_CHARS = 253;
function domainOf(typed: string): string | undefined {
  let host: string;
  try {
    host = new URL(`http://${typed.replace(/\.$/, '')}`).hostname;
  } catch {
    return undefined;
  }
  const labels = host.split('.');
  const last = labels.at(-1) ?? '';
  const isDomain =
    host.length <= DOMAIN_CHARS &&
    labels.length >= 2 &&
    labels.every((label) => LABEL.test(label)) &&
    !/^\d+$/.test(last);
  return isDomain ? host : undefined;
}
export const DomainName = z
  .string()
  .trim()
  .min(1)
  .max(DOMAIN_CHARS + 1)
  .regex(TYPED_DOMAIN, 'a domain, with no scheme, port or path')
  .transform((typed, context) => {
    const domain = domainOf(typed);
    if (domain === undefined) {
      context.addIssue({ code: 'custom', message: 'a domain of two labels or more' });
      return z.NEVER;
    }
    return domain;
  });
export const ClaimDomain = z.object({ domain: DomainName });
export type ClaimDomain = z.infer<typeof ClaimDomain>;
export function domainRecord(
  domain: string,
  token: string,
): {
  name: string;
  value: string;
} {
  return { name: domain, value: `xipdrive-verification=${token}` };
}
export const DomainStatus = z.enum(['pending', 'verified']);
export type DomainStatus = z.infer<typeof DomainStatus>;
export const TeamDomain = z.object({
  id: Ulid,
  domain: z.string(),
  status: DomainStatus,
  record: z.object({ name: z.string(), value: z.string() }),
  verified_at: Instant.nullable(),
  created_at: Instant,
});
export type TeamDomain = z.infer<typeof TeamDomain>;
export const TeamDomains = z.object({
  domains: z.array(TeamDomain),
  next_cursor: z.string().nullable(),
});
export type TeamDomains = z.infer<typeof TeamDomains>;
const MembershipOf = z.object({
  org_id: Ulid,
  kind: OrgKind,
  name: z.string(),
  role: OrgRole,
});
export const OrgMembership = z.discriminatedUnion('use', [
  MembershipOf.extend({ use: OrgUse.extract(['full']) }),
  MembershipOf.extend({
    use: OrgUse.extract(['read_only']),
    trial_end: Instant,
  }),
]);
export type OrgMembership = z.infer<typeof OrgMembership>;
export type PausedMembership = Extract<
  OrgMembership,
  {
    readonly use: 'read_only';
  }
>;
export const OrgMemberships = z.object({ memberships: z.array(OrgMembership) });
export type OrgMemberships = z.infer<typeof OrgMemberships>;
export const SwitchOrg = z.object({ org_id: Ulid });
export type SwitchOrg = z.infer<typeof SwitchOrg>;
export const ActiveOrg = z.object({ active_org_id: Ulid });
export type ActiveOrg = z.infer<typeof ActiveOrg>;
export const TeamOffer = z.object({
  offer: z.object({ org_id: Ulid, name: TeamName }).nullable(),
});
export type TeamOffer = z.infer<typeof TeamOffer>;
export const JoinOffered = z.object({ org_id: Ulid });
export type JoinOffered = z.infer<typeof JoinOffered>;
