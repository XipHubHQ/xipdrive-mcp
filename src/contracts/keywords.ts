import { z } from 'zod';
import { CalendarDate } from './metadata.js';
import { Ulid } from './primitives.js';
export const KEYWORDS_MAX = 500;
export const KEYWORD_NAME_MAX = 100;
export const KEYWORD_OPTIONS_MAX = 200;
export const TYPE_KEYWORDS_MAX = 50;
export const FEATURED_KEYWORDS_MAX = 3;
export const FILE_KEYWORDS_MAX = 100;
export const KEYWORD_TEXT_MAX = 256;
export const KEYWORD_NUMBER_DIGITS = 15;
export const KEYWORD_MONEY_MAX = 1000000000000000;
export const KEYWORD_VALUE_CHARACTERS_MAX = 1024;
export const KEYWORD_MASK_SHOWN_MAX = 4;
export const KEYWORD_MASK_GROUPS_MAX = 20;
export const DEFAULT_CURRENCY = 'USD';
export const KEYWORD_KINDS = ['text', 'number', 'date', 'money', 'list'] as const;
export const KeywordKind = z.enum(KEYWORD_KINDS);
export type KeywordKind = z.infer<typeof KeywordKind>;
export const KeywordCellRefusal = z.enum([
  'too_long',
  'not_number',
  'not_date',
  'not_amount',
  'not_option',
]);
export type KeywordCellRefusal = z.infer<typeof KeywordCellRefusal>;
export const KeywordName = z.string().trim().min(1).max(KEYWORD_NAME_MAX);
export type KeywordName = z.infer<typeof KeywordName>;
export const CurrencyCode = z.string().regex(/^[A-Z]{3}$/, 'an ISO 4217 currency code');
export type CurrencyCode = z.infer<typeof CurrencyCode>;
export const KeywordOption = z.object({ id: Ulid, name: KeywordName });
export type KeywordOption = z.infer<typeof KeywordOption>;
const Counted = z.number().int().nonnegative();
export function eachOnce<Item>(
  keyOf: (item: Item) => string,
  path: (string | number)[],
  message: string,
): (items: Item[], context: z.RefinementCtx) => void {
  return (items, context) => {
    const named = new Set<string>();
    items.forEach((item, index) => {
      const key = keyOf(item);
      if (named.has(key)) context.addIssue({ code: 'custom', path: [index, ...path], message });
      named.add(key);
    });
  };
}
export function characterCount(text: string): number {
  return [...text].length;
}
export const MaskShown = z.number().int().min(0).max(KEYWORD_MASK_SHOWN_MAX);
export type MaskShown = z.infer<typeof MaskShown>;
export const KeywordMask = z.object({
  shown: MaskShown,
  group_ids: z
    .array(Ulid)
    .max(KEYWORD_MASK_GROUPS_MAX)
    .superRefine(eachOnce((id) => id, [], 'a group the mask already names')),
});
export type KeywordMask = z.infer<typeof KeywordMask>;
export const SetKeywordMask = z.object({ mask: KeywordMask.nullable() });
export type SetKeywordMask = z.infer<typeof SetKeywordMask>;
export const MASKABLE_KINDS = ['text'] as const satisfies readonly KeywordKind[];
export type MaskableKind = (typeof MASKABLE_KINDS)[number];
export function isMaskable(kind: KeywordKind): kind is MaskableKind {
  return MASKABLE_KINDS.some((each) => each === kind);
}
function byKind<Shape extends z.ZodRawShape, Text extends z.ZodRawShape>(
  shared: z.ZodObject<Shape>,
  text: Text,
) {
  return z.discriminatedUnion('kind', [
    shared.extend({ kind: z.literal('text'), ...text }),
    shared.extend({ kind: z.literal('number') }),
    shared.extend({ kind: z.literal('date') }),
    shared.extend({ kind: z.literal('money'), currency: CurrencyCode }),
    shared.extend({
      kind: z.literal('list'),
      options: z.array(KeywordOption).min(1).max(KEYWORD_OPTIONS_MAX),
    }),
  ]);
}
export const Keyword = byKind(z.object({ id: Ulid, name: KeywordName }), {});
export type Keyword = z.infer<typeof Keyword>;
export const KeywordAutofill = z.object({ set_id: Ulid, is_key: z.boolean() });
export type KeywordAutofill = z.infer<typeof KeywordAutofill>;
export const ListedKeyword = byKind(
  z.object({ id: Ulid, name: KeywordName, autofill: KeywordAutofill.nullable() }),
  {},
);
export type ListedKeyword = z.infer<typeof ListedKeyword>;
export const MaskedKeyword = z.object({ keyword_id: Ulid, shown: MaskShown });
export type MaskedKeyword = z.infer<typeof MaskedKeyword>;
export const Keywords = z.object({
  keywords: z.array(ListedKeyword).max(KEYWORDS_MAX),
  featured: z.array(Ulid).max(FEATURED_KEYWORDS_MAX),
  masked: z.array(MaskedKeyword).max(KEYWORDS_MAX),
});
export type Keywords = z.infer<typeof Keywords>;
export const CountedKeyword = byKind(
  z.object({ id: Ulid, name: KeywordName, type_count: Counted, file_count: Counted }),
  { mask: KeywordMask.nullable() },
);
export type CountedKeyword = z.infer<typeof CountedKeyword>;
export const CountedKeywords = z.object({
  keywords: z.array(CountedKeyword).max(KEYWORDS_MAX),
  featured: z.array(Ulid).max(FEATURED_KEYWORDS_MAX),
});
export type CountedKeywords = z.infer<typeof CountedKeywords>;
const NewOptions = z
  .array(KeywordName)
  .min(1)
  .max(KEYWORD_OPTIONS_MAX)
  .superRefine(eachOnce((name) => name.toLowerCase(), [], 'an option the list already names'));
export const AddKeyword = z.discriminatedUnion('kind', [
  z.object({ name: KeywordName, kind: z.literal('text') }),
  z.object({ name: KeywordName, kind: z.literal('number') }),
  z.object({ name: KeywordName, kind: z.literal('date') }),
  z.object({
    name: KeywordName,
    kind: z.literal('money'),
    currency: CurrencyCode.default(DEFAULT_CURRENCY),
  }),
  z.object({ name: KeywordName, kind: z.literal('list'), options: NewOptions }),
]);
export type AddKeyword = z.infer<typeof AddKeyword>;
export const NameKeyword = z.object({ name: KeywordName });
export type NameKeyword = z.infer<typeof NameKeyword>;
export const SetFeaturedKeywords = z.object({
  keyword_ids: z
    .array(Ulid)
    .max(KEYWORDS_MAX)
    .superRefine(eachOnce((id) => id, [], 'a keyword the list already names')),
});
export type SetFeaturedKeywords = z.infer<typeof SetFeaturedKeywords>;
export const TypeKeyword = z.object({ keyword_id: Ulid, required: z.boolean() });
export type TypeKeyword = z.infer<typeof TypeKeyword>;
export const SetTypeKeywords = z.object({
  keywords: z
    .array(TypeKeyword)
    .max(KEYWORDS_MAX)
    .superRefine(
      eachOnce((keyword) => keyword.keyword_id, ['keyword_id'], 'a keyword the type already lists'),
    ),
});
export type SetTypeKeywords = z.infer<typeof SetTypeKeywords>;
export const KeywordValue = z.union([
  z.string().max(KEYWORD_VALUE_CHARACTERS_MAX),
  z.number().finite(),
]);
export type KeywordValue = z.infer<typeof KeywordValue>;
export const FileKeywordValue = z.object({ keyword_id: Ulid, value: KeywordValue });
export type FileKeywordValue = z.infer<typeof FileKeywordValue>;
export const KeywordValuesToSet = z
  .array(FileKeywordValue)
  .max(FILE_KEYWORDS_MAX)
  .superRefine(
    eachOnce((value) => value.keyword_id, ['keyword_id'], 'a keyword the change already sets'),
  );
export const MaskedText = z
  .string()
  .refine(
    (text) => characterCount(text) <= KEYWORD_MASK_SHOWN_MAX,
    `at most ${KEYWORD_MASK_SHOWN_MAX} characters`,
  );
export type MaskedText = z.infer<typeof MaskedText>;
export const ShownKeywordValue = z.union([
  FileKeywordValue,
  z.object({ keyword_id: Ulid, masked: MaskedText }),
]);
export type ShownKeywordValue = z.infer<typeof ShownKeywordValue>;
export const FileKeywords = z.object({
  values: z.array(ShownKeywordValue).max(FILE_KEYWORDS_MAX),
});
export type FileKeywords = z.infer<typeof FileKeywords>;
export const DefaultForNewFiles = z.object({
  doc_type_id: Ulid.nullable(),
  values: z.array(ShownKeywordValue).max(FILE_KEYWORDS_MAX),
});
export type DefaultForNewFiles = z.infer<typeof DefaultForNewFiles>;
export const ItemKeywords = z.object({
  item_id: Ulid,
  values: z.array(ShownKeywordValue).min(1).max(FEATURED_KEYWORDS_MAX),
});
export type ItemKeywords = z.infer<typeof ItemKeywords>;
function signed(value: number): number {
  return value === 0 ? 0 : value;
}
export function kindValue(kind: KeywordKind, value: KeywordValue): KeywordValue | null {
  switch (kind) {
    case 'text': {
      if (typeof value !== 'string') return null;
      const text = value.trim();
      return text.length >= 1 && text.length <= KEYWORD_TEXT_MAX ? text : null;
    }
    case 'number':
      return typeof value === 'number' &&
        Number.isFinite(value) &&
        Number(value.toPrecision(KEYWORD_NUMBER_DIGITS)) === value
        ? signed(value)
        : null;
    case 'date':
      return typeof value === 'string' && CalendarDate.safeParse(value).success ? value : null;
    case 'money':
      return typeof value === 'number' &&
        Number.isSafeInteger(value) &&
        Math.abs(value) <= KEYWORD_MONEY_MAX
        ? signed(value)
        : null;
    case 'list':
      return typeof value === 'string' && Ulid.safeParse(value).success ? value : null;
  }
}
export function keptValue(keyword: Keyword, value: KeywordValue): KeywordValue | null {
  const kept = kindValue(keyword.kind, value);
  if (keyword.kind !== 'list') return kept;
  return keyword.options.some((option) => option.id === kept) ? kept : null;
}
export type RangedKind = Extract<KeywordKind, 'number' | 'date' | 'money'>;
const DAY_MS = 86400000;
function dayFrom(day: string, by: number): string {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + by * DAY_MS).toISOString().slice(0, 10);
}
function numberFrom(value: number, by: 1 | -1): number {
  if (value === 0) return by * Number.MIN_VALUE;
  const last = KEYWORD_NUMBER_DIGITS - 1;
  const [mantissa = 0, exponent = 0] = value.toExponential(last).split('e').map(Number);
  const isTowardNought = Math.abs(mantissa) === 1 && Math.sign(value) !== by;
  const step = 10 ** (exponent - last - (isTowardNought ? 1 : 0));
  return Number((value + by * step).toPrecision(KEYWORD_NUMBER_DIGITS));
}
function valueFrom(kind: RangedKind, value: KeywordValue, by: 1 | -1): KeywordValue | null {
  const held = kindValue(kind, value);
  if (typeof held === 'string') return kindValue(kind, dayFrom(held, by));
  if (typeof held !== 'number') return null;
  return kindValue(kind, kind === 'money' ? held + by : numberFrom(held, by));
}
export function valueAfter(kind: RangedKind, value: KeywordValue): KeywordValue | null {
  return valueFrom(kind, value, 1);
}
export function valueBefore(kind: RangedKind, value: KeywordValue): KeywordValue | null {
  return valueFrom(kind, value, -1);
}
