import { z } from 'zod';
export const MAX_TAG_LENGTH = 64;
export const Tag = z.string().trim().min(1).max(MAX_TAG_LENGTH);
export type Tag = z.infer<typeof Tag>;
export const PropertyKey = z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/, 'a property key');
export type PropertyKey = z.infer<typeof PropertyKey>;
export const CalendarDate = z.iso.date();
export const PropertyValue = z.discriminatedUnion('type', [
  z.object({ type: z.literal('string'), value: z.string().max(1024) }),
  z.object({ type: z.literal('number'), value: z.number().finite() }),
  z.object({ type: z.literal('date'), value: CalendarDate }),
  z.object({ type: z.literal('boolean'), value: z.boolean() }),
]);
export type PropertyValue = z.infer<typeof PropertyValue>;
export const MAX_PROPERTIES = 100;
export const MAX_TAGS = 100;
export const Properties = z
  .record(PropertyKey, PropertyValue)
  .refine((properties) => Object.keys(properties).length <= MAX_PROPERTIES, {
    message: `at most ${MAX_PROPERTIES} properties`,
  });
export type Properties = z.infer<typeof Properties>;
export const Tags = z.array(Tag).max(MAX_TAGS);
export type Tags = z.infer<typeof Tags>;
