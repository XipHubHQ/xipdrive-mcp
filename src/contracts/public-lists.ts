import { z } from 'zod';
export const PAGE_LIMIT_MAX = 100;
export const PAGE_LIMIT_DEFAULT = 20;
export const ListQuery = z
  .strictObject({
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(PAGE_LIMIT_MAX)
      .default(PAGE_LIMIT_DEFAULT)
      .describe(`Items per page, 1 to ${PAGE_LIMIT_MAX}; ${PAGE_LIMIT_DEFAULT} unless given.`),
    starting_after: z
      .string()
      .min(1)
      .max(256)
      .optional()
      .describe("The page after this cursor: a page's `next_cursor`."),
    ending_before: z
      .string()
      .min(1)
      .max(256)
      .optional()
      .describe("The page before this cursor: a page's `previous_cursor`."),
  })
  .refine((query) => query.starting_after === undefined || query.ending_before === undefined, {
    message: 'Give starting_after or ending_before, not both.',
    path: ['ending_before'],
  });
export type ListQuery = z.infer<typeof ListQuery>;
export function listPage<T extends z.ZodType>(item: T) {
  return z.object({
    data: z.array(item),
    has_more: z.boolean(),
    next_cursor: z.string().nullable(),
    previous_cursor: z.string().nullable(),
  });
}
