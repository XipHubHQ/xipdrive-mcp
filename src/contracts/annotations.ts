import { z } from 'zod';
import { ItemName } from './items.js';
import { eachOnce } from './keywords.js';
import { ByteSize, Instant, PersonShown, TransferUrl, Ulid } from './primitives.js';
import { PageBox, PageFraction, PageNumber, PagePoint } from './renditions.js';
import { CompleteTransferUpload } from './transfers.js';
export const ANNOTATION_CONTENTS_MAX = 2000;
export const ANNOTATIONS_PAGE_MAX = 500;
export const ANNOTATION_QUADS_MAX = 200;
export const ANNOTATION_STROKES_MAX = 50;
export const ANNOTATION_INK_NUMBERS_MAX = 4000;
export const ANNOTATION_FRACTION_DECIMALS = 6;
export const ANNOTATION_BORDER_WIDTH_MAX = 12;
export const ANNOTATION_DASHES_MAX = 4;
export const ANNOTATION_FONT_SIZE_MIN = 6;
export const ANNOTATION_FONT_SIZE_MAX = 72;
export const ANNOTATION_AUTHOR_NAME_MAX = 256;
export const ANNOTATION_TYPE_NAME_MAX = 64;
export const ANNOTATION_TYPES_MAX = 200;
export const ANNOTATION_RIGHT_GROUPS_MAX = 50;
export const ANNOTATION_PICTURE_BYTES_MAX = 1048576;
export const AnnotationSubtype = z.enum([
  'Text',
  'FreeText',
  'Line',
  'Square',
  'Circle',
  'Highlight',
  'Ink',
  'Stamp',
]);
export type AnnotationSubtype = z.infer<typeof AnnotationSubtype>;
export const NoteIcon = z.enum([
  'Comment',
  'Key',
  'Note',
  'Help',
  'NewParagraph',
  'Paragraph',
  'Insert',
]);
export type NoteIcon = z.infer<typeof NoteIcon>;
export const LineEnding = z.enum([
  'Square',
  'Circle',
  'Diamond',
  'OpenArrow',
  'ClosedArrow',
  'None',
  'Butt',
  'ROpenArrow',
  'RClosedArrow',
  'Slash',
]);
export type LineEnding = z.infer<typeof LineEnding>;
export const LineTypeEnding = LineEnding.extract(['OpenArrow', 'None']);
export type LineTypeEnding = z.infer<typeof LineTypeEnding>;
export const FreeTextAlign = z.enum(['left', 'centred', 'right']);
export type FreeTextAlign = z.infer<typeof FreeTextAlign>;
export const RgbColor = z
  .string()
  .toUpperCase()
  .regex(/^#[0-9A-F]{6}$/, 'a colour as #RRGGBB');
export type RgbColor = z.infer<typeof RgbColor>;
export const AnnotationOpacity = z.number().min(0).max(1);
export type AnnotationOpacity = z.infer<typeof AnnotationOpacity>;
export const AnnotationBorder = z.strictObject({
  width: z.number().min(0).max(ANNOTATION_BORDER_WIDTH_MAX),
  dashes: z.array(z.number().positive()).min(1).max(ANNOTATION_DASHES_MAX).nullable(),
});
export type AnnotationBorder = z.infer<typeof AnnotationBorder>;
export const AnnotationFontSize = z
  .number()
  .min(ANNOTATION_FONT_SIZE_MIN)
  .max(ANNOTATION_FONT_SIZE_MAX);
export type AnnotationFontSize = z.infer<typeof AnnotationFontSize>;
export const AnnotationFont = z.enum(['Helvetica', 'Times', 'Courier']);
export type AnnotationFont = z.infer<typeof AnnotationFont>;
export const AnnotationLookPart = z.enum(['color', 'border', 'font', 'font_size']);
export type AnnotationLookPart = z.infer<typeof AnnotationLookPart>;
const LOOK_PARTS: Readonly<Record<AnnotationSubtype, readonly AnnotationLookPart[]>> = {
  Text: ['color'],
  FreeText: ['color', 'font', 'font_size'],
  Line: ['color', 'border'],
  Square: ['color', 'border'],
  Circle: ['color', 'border'],
  Highlight: ['color'],
  Ink: ['color', 'border'],
  Stamp: ['color', 'border', 'font'],
};
export function lookPartsOf(
  type: {
    readonly subtype: AnnotationSubtype;
    readonly built_in: string | null;
  },
  isPictured: boolean,
): readonly AnnotationLookPart[] {
  const isStapleEnd = type.built_in === 'staple' || type.built_in === 'back_staple';
  return isStapleEnd || isPictured ? [] : LOOK_PARTS[type.subtype];
}
export const QuadPoints = z
  .array(PageFraction)
  .min(8)
  .max(8 * ANNOTATION_QUADS_MAX)
  .refine((numbers) => numbers.length % 8 === 0, 'four points, x then y, for each quadrilateral');
export type QuadPoints = z.infer<typeof QuadPoints>;
const InkStroke = z
  .array(PageFraction)
  .min(2)
  .max(ANNOTATION_INK_NUMBERS_MAX)
  .refine((numbers) => numbers.length % 2 === 0, 'x then y for each point');
export const InkList = z
  .array(InkStroke)
  .min(1)
  .max(ANNOTATION_STROKES_MAX)
  .refine(
    (strokes) =>
      strokes.reduce((numbers, stroke) => numbers + stroke.length, 0) <= ANNOTATION_INK_NUMBERS_MAX,
    `at most ${ANNOTATION_INK_NUMBERS_MAX} numbers in all`,
  );
export type InkList = z.infer<typeof InkList>;
export const AnnotationStaple = z.strictObject({ file_id: Ulid, page: PageNumber });
export type AnnotationStaple = z.infer<typeof AnnotationStaple>;
export const AnnotationShape = z.discriminatedUnion('subtype', [
  z.strictObject({
    subtype: z.literal('Text'),
    at: PagePoint,
    icon: NoteIcon,
    staple: AnnotationStaple.nullable(),
  }),
  z.strictObject({ subtype: z.literal('FreeText'), box: PageBox, align: FreeTextAlign }),
  z.strictObject({
    subtype: z.literal('Line'),
    from: PagePoint,
    to: PagePoint,
    from_ending: LineEnding,
    to_ending: LineEnding,
  }),
  z.strictObject({ subtype: z.literal('Square'), box: PageBox }),
  z.strictObject({ subtype: z.literal('Circle'), box: PageBox }),
  z.strictObject({ subtype: z.literal('Highlight'), quad_points: QuadPoints }),
  z.strictObject({ subtype: z.literal('Ink'), ink_list: InkList }),
  z.strictObject({ subtype: z.literal('Stamp'), box: PageBox }),
]);
export type AnnotationShape = z.infer<typeof AnnotationShape>;
const HELD_STEPS = 10 ** ANNOTATION_FRACTION_DECIMALS;
function held(fraction: number): number {
  return Math.round(fraction * HELD_STEPS) / HELD_STEPS;
}
function heldBox(box: PageBox): PageBox {
  const width = Math.max(held(box.width), 1 / HELD_STEPS);
  const height = Math.max(held(box.height), 1 / HELD_STEPS);
  return {
    left: Math.min(held(box.left), held(1 - width)),
    top: Math.min(held(box.top), held(1 - height)),
    width,
    height,
  };
}
function heldPoint(point: PagePoint): PagePoint {
  return { left: held(point.left), top: held(point.top) };
}
type Point = readonly [number, number];
type Quad = [number, number, number, number, number, number, number, number];
function side(from: Point, to: Point, point: Point): number {
  return Math.sign(
    (to[0] - from[0]) * (point[1] - from[1]) - (to[1] - from[1]) * (point[0] - from[0]),
  );
}
function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
function uncrossed([x1, y1, x2, y2, x3, y3, x4, y4]: Quad): Quad {
  return crosses([x2, y2], [x3, y3], [x4, y4], [x1, y1])
    ? [x1, y1, x2, y2, x4, y4, x3, y3]
    : [x1, y1, x2, y2, x3, y3, x4, y4];
}
function isQuad(numbers: number[]): numbers is Quad {
  return numbers.length === 8;
}
function heldQuads(numbers: readonly number[]): number[] {
  const quads: number[][] = [];
  for (let at = 0; at < numbers.length; at += 8) quads.push(numbers.slice(at, at + 8).map(held));
  return quads.flatMap((quad) => (isQuad(quad) ? uncrossed(quad) : quad));
}
export function heldShape(shape: AnnotationShape): AnnotationShape {
  switch (shape.subtype) {
    case 'Text':
      return { ...shape, at: heldPoint(shape.at) };
    case 'Line':
      return { ...shape, from: heldPoint(shape.from), to: heldPoint(shape.to) };
    case 'FreeText':
    case 'Square':
    case 'Circle':
    case 'Stamp':
      return { ...shape, box: heldBox(shape.box) };
    case 'Highlight':
      return { ...shape, quad_points: heldQuads(shape.quad_points) };
    case 'Ink':
      return { ...shape, ink_list: shape.ink_list.map((stroke) => stroke.map(held)) };
  }
}
export const AnnotationContents = z.string().trim().min(1).max(ANNOTATION_CONTENTS_MAX);
export type AnnotationContents = z.infer<typeof AnnotationContents>;
export const AnnotationPrivacy = z.strictObject({
  only_author_views: z.boolean(),
  only_author_changes: z.boolean(),
  only_author_removes: z.boolean(),
});
export type AnnotationPrivacy = z.infer<typeof AnnotationPrivacy>;
export const AnnotationAuthorName = z.string().trim().min(1).max(ANNOTATION_AUTHOR_NAME_MAX);
export type AnnotationAuthorName = z.infer<typeof AnnotationAuthorName>;
export const Annotation = z.object({
  id: Ulid,
  version_id: Ulid,
  page: PageNumber,
  type_id: Ulid,
  shape: AnnotationShape,
  contents: AnnotationContents.nullable(),
  color: RgbColor.nullable(),
  interior_color: RgbColor.nullable(),
  opacity: AnnotationOpacity.nullable(),
  border: AnnotationBorder.nullable(),
  font: AnnotationFont.nullable(),
  font_size: AnnotationFontSize.nullable(),
  privacy: AnnotationPrivacy,
  author: PersonShown,
  author_name: AnnotationAuthorName.nullable(),
  created_at: Instant,
  changed_at: Instant,
  changeable: z.boolean(),
  removable: z.boolean(),
});
export type Annotation = z.infer<typeof Annotation>;
export const NewAnnotation = z.strictObject({
  version_id: Ulid,
  page: PageNumber,
  type_id: Ulid,
  shape: AnnotationShape,
  contents: AnnotationContents.optional(),
  privacy: AnnotationPrivacy.optional(),
});
export type NewAnnotation = z.infer<typeof NewAnnotation>;
export const AnnotationChange = z
  .strictObject({
    shape: AnnotationShape.optional(),
    contents: AnnotationContents.nullable().optional(),
    privacy: AnnotationPrivacy.optional(),
    type_id: Ulid.optional(),
    color: RgbColor.optional(),
    border: AnnotationBorder.optional(),
    font: AnnotationFont.optional(),
    font_size: AnnotationFontSize.optional(),
  })
  .refine((change) => Object.values(change).some((value) => value !== undefined), {
    message: 'a change names its shape, its words, its privacy, its type or its look',
  });
export type AnnotationChange = z.infer<typeof AnnotationChange>;
export const AnnotationsQuery = z.strictObject({
  version_id: Ulid,
  page: z.coerce.number().int().positive(),
  cursor: z.string().min(1).max(512).optional(),
});
export type AnnotationsQuery = z.infer<typeof AnnotationsQuery>;
export const AnnotationsPage = z.object({
  annotations: z.array(Annotation).max(ANNOTATIONS_PAGE_MAX),
  next_cursor: z.string().nullable(),
});
export type AnnotationsPage = z.infer<typeof AnnotationsPage>;
export const AnnotationsCountQuery = z.strictObject({ version_id: Ulid });
export type AnnotationsCountQuery = z.infer<typeof AnnotationsCountQuery>;
export const AnnotationsCount = z.object({ count: z.number().int().nonnegative() });
export type AnnotationsCount = z.infer<typeof AnnotationsCount>;
export const BuiltInAnnotationType = z.enum([
  'note',
  'highlight',
  'arrow',
  'line',
  'circle',
  'box',
  'text',
  'pen',
  'staple',
  'back_staple',
  'approved',
  'rejected',
  'received',
  'reviewed',
  'paid',
  'void',
]);
export type BuiltInAnnotationType = z.infer<typeof BuiltInAnnotationType>;
export const AnnotationTypeName = z.string().trim().min(1).max(ANNOTATION_TYPE_NAME_MAX);
export type AnnotationTypeName = z.infer<typeof AnnotationTypeName>;
export const AnnotationEventDetail = z
  .object({
    page: PageNumber,
    subtype: AnnotationSubtype,
    type_name: AnnotationTypeName.optional(),
    type_id: Ulid.optional(),
    built_in: BuiltInAnnotationType.nullable(),
    line_ending: LineTypeEnding.nullable(),
    moved: z.literal(1).optional(),
    changed_shape: z.literal(1).optional(),
    changed_contents: z.literal(1).optional(),
    changed_privacy: z.literal(1).optional(),
    changed_type: z.literal(1).optional(),
    changed_look: z.literal(1).optional(),
  })
  .refine(
    (detail) => (detail.type_name === undefined) !== (detail.type_id === undefined),
    'Name the type by its name or by its id.',
  );
export type AnnotationEventDetail = z.infer<typeof AnnotationEventDetail>;
export const AnnotationPrint = z.enum(['with_file', 'never', 'icon_only']);
export type AnnotationPrint = z.infer<typeof AnnotationPrint>;
export const AnnotationRight = z.union([
  z.literal('everyone'),
  z
    .array(Ulid)
    .max(ANNOTATION_RIGHT_GROUPS_MAX)
    .superRefine(eachOnce((id) => id, [], 'a group the right already names')),
]);
export type AnnotationRight = z.infer<typeof AnnotationRight>;
export const AnnotationRights = z.strictObject({
  add: AnnotationRight,
  view: AnnotationRight,
  change: AnnotationRight,
  remove: AnnotationRight,
});
export type AnnotationRights = z.infer<typeof AnnotationRights>;
const typeFields = {
  name: AnnotationTypeName,
  subtype: AnnotationSubtype,
  icon: NoteIcon.nullable(),
  line_ending: LineTypeEnding.nullable(),
  font_size: AnnotationFontSize.nullable(),
  color: RgbColor,
  interior_color: RgbColor.nullable(),
  opacity: AnnotationOpacity,
  border: AnnotationBorder,
  privacy: AnnotationPrivacy,
  privacy_fixed: z.boolean(),
  print: AnnotationPrint,
};
const OWN_FIELDS = [
  ['icon', 'Text'],
  ['line_ending', 'Line'],
  ['font_size', 'FreeText'],
] as const;
function fitsSubtype(
  type: {
    subtype: AnnotationSubtype;
    icon: NoteIcon | null;
    line_ending: LineTypeEnding | null;
    font_size: number | null;
  },
  context: z.RefinementCtx,
): void {
  for (const [field, subtype] of OWN_FIELDS) {
    if ((type[field] !== null) !== (type.subtype === subtype)) {
      context.addIssue({
        code: 'custom',
        path: [field],
        message: `${subtype} types alone have one, and each has one.`,
      });
    }
  }
}
const typeRead = {
  id: Ulid,
  ...typeFields,
  picture: TransferUrl.nullable(),
  built_in: BuiltInAnnotationType.nullable(),
};
export const AnnotationType = z.object({ ...typeRead, can_add: z.boolean() });
export type AnnotationType = z.infer<typeof AnnotationType>;
export const AnnotationTypes = z.object({
  types: z.array(AnnotationType).max(ANNOTATION_TYPES_MAX),
});
export type AnnotationTypes = z.infer<typeof AnnotationTypes>;
export const AdminAnnotationType = z.object({
  ...typeRead,
  picture_name: ItemName.nullable(),
  rights: AnnotationRights,
});
export type AdminAnnotationType = z.infer<typeof AdminAnnotationType>;
export const AdminAnnotationTypes = z.object({
  types: z.array(AdminAnnotationType).max(ANNOTATION_TYPES_MAX),
});
export type AdminAnnotationTypes = z.infer<typeof AdminAnnotationTypes>;
export const SetAnnotationType = z
  .strictObject({ ...typeFields, rights: AnnotationRights })
  .superRefine(fitsSubtype);
export type SetAnnotationType = z.infer<typeof SetAnnotationType>;
export const AnnotationPictureType = z.enum(['image/png', 'image/jpeg']);
export type AnnotationPictureType = z.infer<typeof AnnotationPictureType>;
export const AnnotationPictureUpload = z.strictObject({
  length_bytes: ByteSize.min(1).max(ANNOTATION_PICTURE_BYTES_MAX),
  media_type: AnnotationPictureType,
});
export type AnnotationPictureUpload = z.infer<typeof AnnotationPictureUpload>;
export const CompleteAnnotationPicture = CompleteTransferUpload.extend({ name: ItemName });
export type CompleteAnnotationPicture = z.infer<typeof CompleteAnnotationPicture>;
