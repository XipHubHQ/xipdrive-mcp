/**
 * The public API's uploads as the server's specs fake them: the four routes of a
 * `pins` key, and the signed URL each part's bytes are sent to, answered as the API and its storage
 * answer, the parts' `ETag` among them. No request leaves the process.
 */
import {
  PART_URL_SECONDS,
  SignApiUploadParts,
  type ApiPublication,
  type ApiUpload,
  type UploadPartUrl,
} from '../contracts/index.js';
import { jsonAnswer, refusalAnswer, type Sent } from './fetch.js';

/** The team's key, as the specs hand it to the SDK's client. */
export const API_KEY = 'xd_key_live_spec';

export const UPLOAD_ID = '01JCB6T1A2B3C4D5E6F7G8H9J0';
export const PUBLICATION_ID = '01JCB6V2W3X4Y5Z6A7B8C9D0E1';
const FILE_ID = '01JCB6S8E9F0G1H2J3K4M5N6P7';
const VERSION_ID = '01JCB6T9K8M7N6P5Q4R3S2T1V0';

/** The host the parts' signed URLs are on. */
export const PART_HOST = 'https://uploads.example.com';

/** A publication just asked. */
export const PUBLICATION: ApiPublication = {
  id: PUBLICATION_ID,
  file_id: FILE_ID,
  version_id: VERSION_ID,
  state: 'asked',
  scan: 'unscanned',
  ipfs_url: null,
  https_url: null,
  created_at: '2026-11-02T14:05:09.123Z',
  ended_at: null,
  ended_reason: null,
};

/** What an opening is told: the file's size, its parts' size, and how many parts' URLs it carries. */
export interface Opening {
  readonly size: number;
  readonly partSize: number;
  readonly carried: number;
}

/** The instant the specs' clock stands at, in milliseconds: each URL the API signs works from it. */
export const NOW = Date.parse('2026-11-02T14:05:09.123Z');

/** The specs' fixed clock. */
export const clock = (): number => NOW;

const partUrlOf = (partNumber: number, signing: number | null = null): UploadPartUrl => ({
  part_number: partNumber,
  url: `${PART_HOST}/part-${String(partNumber)}${signing === null ? '' : `?signing=${String(signing)}`}`,
  expires_at: new Date(NOW + PART_URL_SECONDS * 1000).toISOString(),
});

const numbersTo = (last: number): number[] => Array.from({ length: last }, (_each, i) => i + 1);

/** The upload `opening` tells, as the API answers a request to open one. */
function uploadOf(opening: Opening): ApiUpload {
  const count = Math.max(1, Math.ceil(opening.size / opening.partSize));
  return {
    id: UPLOAD_ID,
    size_bytes: opening.size,
    part_size_bytes: opening.partSize,
    part_count: count,
    expires_at: '2026-11-03T14:05:09.123Z',
    parts: numbersTo(Math.min(opening.carried, count)).map((number) => partUrlOf(number)),
  };
}

/** The answer of the API and its storage to each request an upload makes, by `opening`. */
export function uploadsApi(opening: Opening): (sent: Sent) => Response {
  let signings = 0;
  return (sent) => {
    const url = new URL(sent.url);
    const route = `${sent.method} ${url.pathname}`;
    if (sent.method === 'PUT' && url.origin === PART_HOST) {
      const partNumber = url.pathname.replace('/part-', '');
      return new Response(null, { status: 200, headers: { etag: `"etag-${partNumber}"` } });
    }
    switch (route) {
      case 'POST /uploads':
        return jsonAnswer(uploadOf(opening), 201);
      case `POST /uploads/${UPLOAD_ID}/parts`:
        signings += 1;
        return jsonAnswer({
          parts: SignApiUploadParts.parse(JSON.parse(sent.body)).part_numbers.map((number) =>
            partUrlOf(number, signings),
          ),
        });
      case `POST /uploads/${UPLOAD_ID}/complete`:
        return jsonAnswer(PUBLICATION, 201);
      case `GET /publications/${PUBLICATION_ID}`:
        return jsonAnswer(PUBLICATION);
      default:
        return refusalAnswer(404, 'resource_not_found');
    }
  };
}

/** The requests sent, each as its method and path, in order. */
export const routesOf = (sent: readonly Sent[]): string[] =>
  sent.map((one) => `${one.method} ${new URL(one.url).pathname}`);
