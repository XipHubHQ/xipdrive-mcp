import { z } from 'zod';
export const RetentionUnit = z.enum(['days', 'months', 'years']);
export type RetentionUnit = z.infer<typeof RetentionUnit>;
export const RetentionEnd = z.enum(['delete', 'keep', 'review']);
export type RetentionEnd = z.infer<typeof RetentionEnd>;
export const LONGEST_PERIOD: Readonly<Record<RetentionUnit, number>> = {
  days: 36525,
  months: 1200,
  years: 100,
};
export const RetentionRule = z.object({
  period: z.number().int(),
  unit: RetentionUnit,
  end: RetentionEnd,
});
export type RetentionRule = z.infer<typeof RetentionRule>;
export const EndingCount = z.number().int().min(0);
