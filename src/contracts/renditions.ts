import { z } from 'zod';
import { ByteSize, MediaType, PAGE_MAX, Ulid } from './primitives.js';
export const RenditionName = z.enum(['thumbnail', 'preview', 'poster', 'stream', 'playlist']);
export type RenditionName = z.infer<typeof RenditionName>;
export const RenderedName = RenditionName.extract(['thumbnail', 'preview', 'poster']);
export type RenderedName = z.infer<typeof RenderedName>;
export const RenditionType = z.enum([
  'image/webp',
  'application/pdf',
  'video/mp4',
  'audio/mp4',
  'application/vnd.apple.mpegurl',
]);
export type RenditionType = z.infer<typeof RenditionType>;
export const PresignedUrl = z.url({ protocol: /^https$/ });
export const PresignedPut = z.object({
  url: PresignedUrl,
  headers: z.record(z.string(), z.string()),
});
export type PresignedPut = z.infer<typeof PresignedPut>;
export const RenderRequest = z.object({
  org_id: Ulid,
  content_id: Ulid,
  media_type: MediaType,
  size_bytes: ByteSize,
  source_url: PresignedUrl,
  targets: z.object({ thumbnail: PresignedPut, preview: PresignedPut, poster: PresignedPut }),
});
export type RenderRequest = z.infer<typeof RenderRequest>;
export const Rendition = z.object({
  name: RenditionName,
  media_type: RenditionType,
  size_bytes: ByteSize,
});
export type Rendition = z.infer<typeof Rendition>;
export const RenderedRendition = Rendition.extend({ name: RenderedName });
export type RenderedRendition = z.infer<typeof RenderedRendition>;
export const PAGE_TEXT_MAX = 20000;
export const PAGES_MAX = 10000;
export const TEXT_MAX = 1500000;
export const TEXT_PAGE_MIN = 20;
export const PagesText = z
  .array(z.string().max(PAGE_TEXT_MAX))
  .max(PAGES_MAX)
  .refine((pages) => pages.reduce((total, page) => total + page.length, 0) <= TEXT_MAX, {
    message: `at most ${TEXT_MAX} characters of text`,
  });
export type PagesText = z.infer<typeof PagesText>;
export const PageNumber = z.number().int().positive();
export type PageNumber = z.infer<typeof PageNumber>;
const EDGE_SLACK = 1e-9;
export const PageFraction = z.number().min(0).max(1);
export const PageBox = z
  .object({
    left: PageFraction,
    top: PageFraction,
    width: PageFraction.positive(),
    height: PageFraction.positive(),
  })
  .refine((box) => box.left + box.width <= 1 + EDGE_SLACK, {
    message: "A box ends at the page's right edge.",
    path: ['width'],
  })
  .refine((box) => box.top + box.height <= 1 + EDGE_SLACK, {
    message: "A box ends at the page's bottom edge.",
    path: ['height'],
  });
export type PageBox = z.infer<typeof PageBox>;
export const PagePoint = z.strictObject({ left: PageFraction, top: PageFraction });
export type PagePoint = z.infer<typeof PagePoint>;
export const RenderResult = z.object({
  renditions: z.array(RenderedRendition),
  pages: PagesText,
  page_count: PageNumber.nullable(),
  format: MediaType.nullable(),
  failure: z.string().nullable(),
});
export type RenderResult = z.infer<typeof RenderResult>;
const OFFICE_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-word.document.macroenabled.12',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel.sheet.macroenabled.12',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-powerpoint.presentation.macroenabled.12',
  'application/vnd.oasis.opendocument.text',
  'application/vnd.oasis.opendocument.spreadsheet',
  'application/vnd.oasis.opendocument.presentation',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'application/rtf',
] as const;
export type OfficeType = (typeof OFFICE_TYPES)[number];
const PREVIEWED_IMAGE_TYPES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
  'image/apng',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/tiff',
  'image/heic',
  'image/heic-sequence',
  'image/heif',
  'image/heif-sequence',
]);
const OFFICE: ReadonlySet<string> = new Set(OFFICE_TYPES);
export function isOfficeType(mediaType: string): mediaType is OfficeType {
  return OFFICE.has(mediaType);
}
export function isPagedType(mediaType: string): boolean {
  return mediaType === 'application/pdf' || isOfficeType(mediaType);
}
export const HEAD_BYTES = 64 * 1024;
const TIFF_SIGNATURES = [
  [0x49, 0x49, 0x2a, 0x00],
  [0x4d, 0x4d, 0x00, 0x2a],
];
export function opensAsTiff(head: Uint8Array): boolean {
  return TIFF_SIGNATURES.some((signature) => signature.every((byte, at) => head[at] === byte));
}
export const PDF_HEADER_START_MAX = 1024;
const PDF_HEADER = [...'%PDF'].map((character) => character.charCodeAt(0));
export function pdfHeaderStartOf(head: Uint8Array): number | null {
  const last = Math.min(PDF_HEADER_START_MAX, head.length - PDF_HEADER.length);
  for (let at = 0; at <= last; at += 1)
    if (PDF_HEADER.every((byte, index) => head[at + index] === byte)) return at;
  return null;
}
export function opensAsPdf(head: Uint8Array): boolean {
  return pdfHeaderStartOf(head) !== null;
}
export function isPreviewedImageType(mediaType: string): boolean {
  return PREVIEWED_IMAGE_TYPES.has(mediaType);
}
const UNWRITTEN_IMAGE_TYPES: ReadonlySet<string> = new Set([
  'image/heic',
  'image/heic-sequence',
  'image/heif',
  'image/heif-sequence',
]);
export function isRedactableType(mediaType: string): boolean {
  return (
    mediaType === 'application/pdf' ||
    (isPreviewedImageType(mediaType) && !UNWRITTEN_IMAGE_TYPES.has(mediaType))
  );
}
export const VIEWS_PER_REQUEST = 50;
export function firstOfRun(page: number): number {
  return page - ((page - 1) % VIEWS_PER_REQUEST);
}
export const ViewTarget = z.object({ page: PageNumber, put: PresignedPut });
export type ViewTarget = z.infer<typeof ViewTarget>;
export const ViewsRequest = z.object({
  kind: z.literal('views'),
  org_id: Ulid,
  content_id: Ulid,
  source_url: PresignedUrl,
  media_type: MediaType,
  size_bytes: ByteSize,
  pages: z.array(ViewTarget).min(1).max(VIEWS_PER_REQUEST),
});
export type ViewsRequest = z.infer<typeof ViewsRequest>;
export const WrittenView = z.object({ page: PageNumber, size_bytes: ByteSize });
export type WrittenView = z.infer<typeof WrittenView>;
export const ViewsResult = z.object({
  views: z.array(WrittenView),
  failure: z.string().nullable(),
});
export type ViewsResult = z.infer<typeof ViewsResult>;
export const MARKS_PER_REQUEST = PAGE_MAX;
export const MARK_TEXT_MAX = 300;
export const MarkTarget = z.object({
  source_url: PresignedUrl,
  put: PresignedPut,
  text: z.string().min(1).max(MARK_TEXT_MAX),
});
export type MarkTarget = z.infer<typeof MarkTarget>;
export const MarksRequest = z.object({
  kind: z.literal('marks'),
  org_id: Ulid,
  pictures: z.array(MarkTarget).min(1).max(MARKS_PER_REQUEST),
});
export type MarksRequest = z.infer<typeof MarksRequest>;
export const MarksResult = z.object({
  marked: z.array(z.number().int().nonnegative()),
  failure: z.string().nullable(),
});
export type MarksResult = z.infer<typeof MarksResult>;
export const MARK_PAGE = { width: 612, height: 792 } as const;
const MARK_SIZE = 13;
const MARK_ROW = 66;
const MARK_GAP = 56;
const MARK_CHARACTER = 0.56;
export const MARK_STYLE = {
  family: 'sans-serif',
  weight: 600,
  ink: '#09142f',
  opacity: 0.16,
  turn: -32,
  edgeInk: '#ffffff',
  edgeShare: 0.18,
} as const;
export interface MarkPoint {
  readonly x: number;
  readonly y: number;
}
export interface MarkLayout {
  readonly size: number;
  readonly centre: MarkPoint;
  readonly copies: readonly MarkPoint[];
}
export function markLayoutOf(width: number, height: number, text: string): MarkLayout {
  const scale = Math.max(width, height) / MARK_PAGE.height;
  const row = MARK_ROW * scale;
  const step = (Math.ceil(text.length * MARK_SIZE * MARK_CHARACTER) + MARK_GAP) * scale;
  const reach = Math.hypot(width, height) / 2;
  const rows = Math.ceil(reach / row) + 1;
  const columns = Math.ceil(reach / step) + 1;
  const centre = { x: width / 2, y: height / 2 };
  const copies: MarkPoint[] = [];
  for (let line = -rows; line <= rows; line++)
    for (let column = -columns; column <= columns; column++) {
      const along = column * step + (Math.abs(line) % 2 === 1 ? step / 2 : 0);
      copies.push({ x: centre.x + along, y: centre.y + line * row });
    }
  return { size: MARK_SIZE * scale, centre, copies };
}
const MARK_TIME = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
export function markTimeOf(at: string): string {
  return `${MARK_TIME.format(new Date(at)).replace(/\s/gu, ' ')} UTC`;
}
