/**
 * A file uploaded and pinned through the public API: the upload opened, each part's
 * bytes sent by its signed URL, and the upload completed, which makes the file and asks its
 * publication. Every request to the API is the SDK client's, so the key's checks, limits and
 * refusals are the routes' own; only the parts' bytes go elsewhere, by the URLs the API signed.
 *
 * The parts go in batches whose URLs one request signs, but a URL works for minutes and a batch of
 * large parts takes longer on a slow line: a URL within a minute of its end when its part's turn
 * comes is signed again, alone, before the part goes, as the web app does.
 */
import {
  PART_URL_FRESH_SECONDS,
  SIGNED_PARTS_MAX,
  type ApiPublication,
  type UploadPartUrl,
} from '../contracts/index.js';
import type { Client } from '@xiphub/xipdrive-sdk';
import type { OpenedFile } from './files.js';
import { Refusal } from './refusal.js';

export interface UploadOptions {
  /** The file's name in the key's folder or space: the file's own name unless given. */
  readonly name?: string | undefined;
  /** The file's media type; the API's default without it. */
  readonly mediaType?: string | undefined;
  /** The `fetch` the parts are sent by: the global one unless given. */
  readonly fetch?: typeof globalThis.fetch | undefined;
  /** The clock a URL's end is read against, in milliseconds: `Date.now` unless given. */
  readonly now?: (() => number) | undefined;
}

/** The numbers from `first` to `last`, both included. */
function numbersFrom(first: number, last: number): number[] {
  return Array.from({ length: last - first + 1 }, (_each, index) => first + index);
}

/** `length` bytes of `file` from `position`: all of them, or a refusal where the file ended sooner. */
async function bytesOf(
  file: OpenedFile,
  position: number,
  length: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const bytes = new Uint8Array(length);
  let filled = 0;
  while (filled < length) {
    const { bytesRead } = await file.handle.read(bytes, filled, length - filled, position + filled);
    if (bytesRead === 0) throw new Refusal('file_changed');
    filled += bytesRead;
  }
  return bytes;
}

/** The URLs of `numbers`, signed by the API and held in `urls`. */
async function sign(
  client: Client,
  uploadId: string,
  urls: Map<number, UploadPartUrl>,
  numbers: readonly number[],
): Promise<void> {
  const signed = await client.signUploadParts({ upload_id: uploadId, part_numbers: [...numbers] });
  for (const part of signed.parts) urls.set(part.part_number, part);
}

/** The part's URL: the one held while it has more than the margin to run, else one signed for it alone. */
async function urlOf(
  client: Client,
  uploadId: string,
  urls: Map<number, UploadPartUrl>,
  partNumber: number,
  now: () => number,
): Promise<string> {
  const held = urls.get(partNumber);
  if (held !== undefined && Date.parse(held.expires_at) - now() > PART_URL_FRESH_SECONDS * 1000) {
    return held.url;
  }
  await sign(client, uploadId, urls, [partNumber]);
  const signed = urls.get(partNumber);
  if (signed === undefined) throw new Refusal('part_url_missing');
  return signed.url;
}

/** A part sent to its URL: the `ETag` the answer gives, which the completion names. */
async function sent(
  fetching: typeof globalThis.fetch,
  url: string,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<string> {
  const response = await fetching(url, { method: 'PUT', body: bytes });
  await response.body?.cancel();
  if (!response.ok) throw new Refusal('part_refused');
  const etag = response.headers.get('etag');
  if (etag === null) throw new Refusal('part_etag_missing');
  return etag;
}

/** The file uploaded into the key's folder or space, and its publication asked. */
export async function uploadFile(
  client: Client,
  file: OpenedFile,
  options: UploadOptions = {},
): Promise<ApiPublication> {
  const fetching = options.fetch ?? globalThis.fetch;
  const now = options.now ?? Date.now;
  const upload = await client.createUpload({
    size_bytes: file.size,
    media_type: options.mediaType,
  });
  const urls = new Map(upload.parts.map((part) => [part.part_number, part]));
  const parts: { part_number: number; etag: string }[] = [];
  // The parts go in batches of the most the API signs at once, each batch signed just before it goes.
  for (let first = 1; first <= upload.part_count; first += SIGNED_PARTS_MAX) {
    const numbers = numbersFrom(first, Math.min(first + SIGNED_PARTS_MAX - 1, upload.part_count));
    const unsigned = numbers.filter((number) => !urls.has(number));
    if (unsigned.length > 0) await sign(client, upload.id, urls, unsigned);
    for (const number of numbers) {
      const url = await urlOf(client, upload.id, urls, number, now);
      const position = (number - 1) * upload.part_size_bytes;
      const length = number === upload.part_count ? file.size - position : upload.part_size_bytes;
      const etag = await sent(fetching, url, await bytesOf(file, position, length));
      parts.push({ part_number: number, etag });
    }
  }
  return client.completeUpload({
    upload_id: upload.id,
    name: options.name ?? file.name,
    parts,
  });
}
