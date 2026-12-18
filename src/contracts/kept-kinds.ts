import { z } from 'zod';
import { AnnotationSubtype } from './annotations.js';
export const KeptKind = z.enum([
  ...AnnotationSubtype.options,
  'Polygon',
  'PolyLine',
  'Underline',
  'StrikeOut',
  'Squiggly',
  'Caret',
  'FileAttachment',
  'Sound',
  'Link',
  'other',
] as const);
export type KeptKind = z.infer<typeof KeptKind>;
export const KeptCount = z.object({ kind: KeptKind, count: z.number().int().positive() });
export type KeptCount = z.infer<typeof KeptCount>;
export const KeptKinds = z.array(KeptCount).max(KeptKind.options.length);
export type KeptKinds = z.infer<typeof KeptKinds>;
