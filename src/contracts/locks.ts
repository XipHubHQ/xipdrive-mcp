import { z } from 'zod';
import { Instant, PrincipalRef } from './primitives.js';
export const MAX_LOCK_MS = 24 * 60 * 60 * 1000;
export const Lock = z.object({
  holder: PrincipalRef,
  acquired_at: Instant,
  expires_at: Instant,
});
export type Lock = z.infer<typeof Lock>;
