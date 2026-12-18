import { z } from 'zod';
import { CommandOp } from './commands.js';
import { Item } from './items.js';
import { Creator, Instant, Ulid } from './primitives.js';
import { Version } from './versions.js';
export const JournalOp = z.enum([...CommandOp.options, 'scan']);
export type JournalOp = z.infer<typeof JournalOp>;
export const JournalEntry = z.object({
  space_id: Ulid,
  seq: z.number().int().positive(),
  change_id: Ulid,
  op: JournalOp,
  at: Instant,
  actor: Creator,
  items: z.array(Item),
  versions: z.array(Version),
  departed_ids: z.array(Ulid),
});
export type JournalEntry = z.infer<typeof JournalEntry>;
export const JournalRead = z.object({
  space_id: Ulid,
  after: z.number().int().nonnegative(),
  limit: z.number().int().positive().max(1000),
});
export type JournalRead = z.infer<typeof JournalRead>;
export const JournalPage = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('entries'),
    entries: z.array(JournalEntry),
    cursor: z.number().int().nonnegative(),
    more: z.boolean(),
  }),
  z.object({
    kind: z.literal('resync'),
    cursor: z.number().int().nonnegative(),
  }),
]);
export type JournalPage = z.infer<typeof JournalPage>;
