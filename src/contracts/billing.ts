import { z } from 'zod';
import { Instant } from './primitives.js';
export const BILLING_PAGE_PATH = '/admin/billing';
export const CONSOLE_BILLING_PATH = '/console/billing';
export const CARD_RETURN = { param: 'card', value: 'done' } as const;
export const Plan = z.enum(['free', 'teams', 'enterprise']);
export type Plan = z.infer<typeof Plan>;
export const BillingInterval = z.enum(['month', 'year']);
export type BillingInterval = z.infer<typeof BillingInterval>;
export const SubscriptionState = z.enum(['trialing', 'active', 'past_due', 'ended', 'incomplete']);
export type SubscriptionState = z.infer<typeof SubscriptionState>;
export const BillingSubscription = z.object({
  state: SubscriptionState,
  interval: BillingInterval,
  seats: z.number().int().positive(),
  period_end: Instant,
  is_ending: z.boolean(),
});
export type BillingSubscription = z.infer<typeof BillingSubscription>;
export const OrgUse = z.enum(['full', 'read_only']);
export type OrgUse = z.infer<typeof OrgUse>;
export const Billing = z.object({
  plan: Plan,
  use: OrgUse,
  links_limited: z.boolean(),
  trial_end: Instant.nullable(),
  members: z.number().int().nonnegative(),
  subscription: BillingSubscription.nullable(),
  has_card: z.boolean(),
});
export type Billing = z.infer<typeof Billing>;
export const BillingRedirect = z.object({ url: z.string().url() });
export type BillingRedirect = z.infer<typeof BillingRedirect>;
export const BillingCheckout = z.object({ interval: BillingInterval });
export type BillingCheckout = z.infer<typeof BillingCheckout>;
