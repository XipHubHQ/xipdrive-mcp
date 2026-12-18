import { z } from 'zod';
import { namedOnce } from './commands.js';
import { ListedDocType } from './doc-types.js';
import {
  CurrencyCode,
  eachOnce,
  FILE_KEYWORDS_MAX,
  Keyword,
  KEYWORD_VALUE_CHARACTERS_MAX,
  KeywordKind,
  KeywordName,
  MaskedText,
} from './keywords.js';
import { Ulid } from './primitives.js';
import type { PublicOperation } from './public-api.js';
import { listPage, ListQuery } from './public-lists.js';
export const ApiMoney = z.object({
  amount_minor: z.number().int().describe("The amount, an integer in its currency's minor unit."),
  currency: CurrencyCode.describe("The money keyword's currency, an ISO 4217 code."),
});
export type ApiMoney = z.infer<typeof ApiMoney>;
export const ApiKeywordValue = z.union([
  z.string().max(KEYWORD_VALUE_CHARACTERS_MAX),
  z.number().finite(),
  ApiMoney,
]);
export type ApiKeywordValue = z.infer<typeof ApiKeywordValue>;
export const ApiFileKeyword = z.union([
  z.object({
    keyword_id: Ulid,
    name: KeywordName,
    kind: KeywordKind,
    value: ApiKeywordValue,
  }),
  z.object({
    keyword_id: Ulid,
    name: KeywordName,
    kind: KeywordKind,
    masked: MaskedText.describe(
      "The value's last characters, as many as its keyword's mask shows.",
    ),
  }),
]);
export type ApiFileKeyword = z.infer<typeof ApiFileKeyword>;
export const ApiFileKeywords = z.object({
  values: z.array(ApiFileKeyword).max(FILE_KEYWORDS_MAX),
});
export type ApiFileKeywords = z.infer<typeof ApiFileKeywords>;
export const ApiKeywordToSet = z.strictObject({ keyword_id: Ulid, value: ApiKeywordValue });
export type ApiKeywordToSet = z.infer<typeof ApiKeywordToSet>;
export const ApiValuesToSet = z
  .array(ApiKeywordToSet)
  .max(FILE_KEYWORDS_MAX)
  .superRefine(
    eachOnce((each) => each.keyword_id, ['keyword_id'], 'a keyword the change already sets'),
  );
export const ApiSetKeywords = z
  .strictObject({
    set: ApiValuesToSet.optional().describe('The values to set, each ending the one it replaces.'),
    clear: z
      .array(Ulid)
      .max(FILE_KEYWORDS_MAX)
      .optional()
      .describe('The keywords whose values to clear.'),
  })
  .superRefine((body, context) => {
    namedOnce(body.set ?? [], body.clear ?? [], 'clear', context);
  });
export type ApiSetKeywords = z.infer<typeof ApiSetKeywords>;
export const ApiSetType = z.strictObject({
  doc_type_id: Ulid.nullable().describe("The team's document type, or null for none."),
  values: ApiValuesToSet.optional().describe('Values to set in the same change.'),
  confirm_ends_now: z
    .boolean()
    .optional()
    .describe(
      "`true` to go on where the new type's rule has ended the file's time: the file moves to the team's trash, unless a hold covers it, when it keeps its new type and its end acts after the hold's release. It needs `delete` beside `edit`.",
    ),
});
export type ApiSetType = z.infer<typeof ApiSetType>;
export const ApiKeywords = listPage(Keyword);
export type ApiKeywords = z.infer<typeof ApiKeywords>;
export const ApiDocTypes = listPage(ListedDocType);
export type ApiDocTypes = z.infer<typeof ApiDocTypes>;
const KEYWORD_ID = '01JCB8A1B2C3D4E5F6G7H8J9K0';
const MASKED_KEYWORD_ID = '01JCB8B2C3D4E5F6G7H8J9K0M1';
const MONEY_KEYWORD_ID = '01JCB8C3D4E5F6G7H8J9K0M1N2';
const EXAMPLE_KEYWORDS: ApiFileKeywords = {
  values: [
    { keyword_id: KEYWORD_ID, name: 'Loan number', kind: 'text', value: 'LN20431' },
    { keyword_id: MASKED_KEYWORD_ID, name: 'Account', kind: 'text', masked: '4471' },
    {
      keyword_id: MONEY_KEYWORD_ID,
      name: 'Principal',
      kind: 'money',
      value: { amount_minor: 25000000, currency: 'USD' },
    },
  ],
};
const TYPE_ID = '01JCB6T9F0G1H2J3K4M5N6P7Q8';
const KEYWORDS_CURSOR = 'WyJrZXl3b3JkcyIsIjAxSkNCOEExQjJDM0Q0RTVGNkc3SDhKOUswIl0';
const DOC_TYPES_CURSOR = 'WyJkb2MtdHlwZXMiLCIwMUpDQjZUOUYwRzFIMkozSzRNNU42UDdROCJd';
export const KEYWORD_OPERATIONS = [
  {
    id: 'getFileKeywords',
    method: 'get',
    path: '/files/{file_id}/keywords',
    scope: 'files',
    summary: "Read a file's keyword values",
    description:
      "Every value a file the key reaches holds, each with its keyword's name and kind, in the order of the names. Money is `{amount_minor, currency}`, a list's value its option's id. A keyword its team masks is read by a key as its last characters alone, `masked`.",
    answer: { kind: 'json', schema: ApiFileKeywords, example: EXAMPLE_KEYWORDS },
  },
  {
    id: 'listKeywords',
    method: 'get',
    path: '/keywords',
    scope: 'files',
    summary: "List the team's keywords",
    description:
      "The team's live keywords, the oldest first, a page at a time: each with its id, name and kind, a money keyword's currency and a list's options, which a value is set by. For a key made as an editor.",
    query: ListQuery,
    answer: {
      kind: 'json',
      schema: ApiKeywords,
      example: {
        data: [
          { id: KEYWORD_ID, name: 'Loan number', kind: 'text' },
          { id: MONEY_KEYWORD_ID, name: 'Principal', kind: 'money', currency: 'USD' },
        ],
        has_more: false,
        next_cursor: null,
        previous_cursor: KEYWORDS_CURSOR,
      },
    },
  },
  {
    id: 'listDocTypes',
    method: 'get',
    path: '/doc-types',
    scope: 'files',
    summary: "List the team's document types",
    description:
      "The team's document types, the oldest first, a page at a time: each with its id and name, and the keywords it lists, which of them its files must hold. For a key made as an editor.",
    query: ListQuery,
    answer: {
      kind: 'json',
      schema: ApiDocTypes,
      example: {
        data: [
          {
            id: TYPE_ID,
            name: 'Loan file',
            keywords: [{ keyword_id: KEYWORD_ID, required: true }],
          },
        ],
        has_more: false,
        next_cursor: null,
        previous_cursor: DOC_TYPES_CURSOR,
      },
    },
  },
  {
    id: 'setFileKeywords',
    method: 'post',
    path: '/files/{file_id}/set-keywords',
    scope: 'files',
    summary: "Set and clear a file's keyword values",
    description:
      "Values set, each ending the one it replaces, and keywords cleared, in one change, answered with every value the file then holds. Each value is held to its keyword's kind, money in its keyword's own currency. A file that is a declared record still locked is refused, as it is to a person. For a key made as an editor.",
    body: {
      schema: ApiSetKeywords,
      example: {
        set: [{ keyword_id: KEYWORD_ID, value: 'LN20431' }],
        clear: [MASKED_KEYWORD_ID],
      },
    },
    answer: { kind: 'json', schema: ApiFileKeywords, example: EXAMPLE_KEYWORDS },
    refusals: [
      'declared_record',
      'invalid_keyword_value',
      'keyword_required',
      'subscription_required',
      'too_many_file_keywords',
    ],
    answerAt: { '422': 'ValueRefused' },
  },
  {
    id: 'setFileType',
    method: 'post',
    path: '/files/{file_id}/set-type',
    scope: 'files',
    summary: "Set a file's document type",
    description:
      "A file's type set, or taken off with a null `doc_type_id`, with values set in the same change, answered with every value the file then holds. The change is refused where a required keyword of the new type would hold no value, where the new type's rule has ended the file's time and the change does not confirm it with `confirm_ends_now`, and where the file is a declared record still locked. For a key made as an editor.",
    body: {
      schema: ApiSetType,
      example: { doc_type_id: TYPE_ID, values: [{ keyword_id: KEYWORD_ID, value: 'LN20431' }] },
    },
    answer: { kind: 'json', schema: ApiFileKeywords, example: EXAMPLE_KEYWORDS },
    refusals: [
      'declared_record',
      'ends_now',
      'invalid_keyword_value',
      'keyword_required',
      'keywords_required',
      'subscription_required',
      'too_many_file_keywords',
    ],
    answerAt: { '422': 'ValueRefused' },
  },
] as const satisfies readonly PublicOperation[];
