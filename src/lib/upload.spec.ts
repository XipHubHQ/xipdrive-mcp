import { mkdtemp, realpath, rm, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CompleteApiUpload, PART_URL_FRESH_SECONDS, PART_URL_SECONDS } from '../contracts/index.js';
import { XipDriveError, createClient } from '@xiphub/xipdrive-sdk';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openUnder, type OpenedFile } from './files.js';
import { uploadFile } from './upload.js';
import { refusalAnswer, stubFetch, type Sent } from '../testing/fetch.js';
import {
  API_KEY,
  NOW,
  PART_HOST,
  PUBLICATION,
  UPLOAD_ID,
  clock,
  routesOf,
  uploadsApi,
  type Opening,
} from '../testing/uploads.js';

/** The parts' size of an API that opens a small file as one part. */
const ONE_PART = 16_777_216;

let folder = '';

/** `content` written as a file of the folder, opened as the server opens one. */
async function opened(name: string, content: string): Promise<OpenedFile> {
  await writeFile(path.join(folder, name), content);
  return openUnder(folder, name);
}

/**
 * The SDK's client and the requests it and the upload make, against an API that answers as `opening`
 * tells, and the clock the upload reads: the specs' fixed one unless given.
 */
function apiFor(
  opening: Opening,
  override: (sent: Sent) => Response | null = () => null,
  now: () => number = clock,
) {
  const api = uploadsApi(opening);
  const stub = stubFetch((sent) => override(sent) ?? api(sent));
  return {
    client: createClient({ apiKey: API_KEY, fetch: stub.fetch }),
    fetch: stub.fetch,
    now,
    sent: stub.sent,
  };
}

/** A request's body, read as JSON. */
const jsonOf = (one: Sent | undefined): unknown => JSON.parse(one?.body ?? '');

beforeEach(async () => {
  folder = await realpath(await mkdtemp(path.join(tmpdir(), 'xipdrive-mcp-upload-')));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

describe('a file uploaded', () => {
  it('in one part is opened, sent and completed under its own name, and its publication answered', async () => {
    const file = await opened('note.txt', 'hello');
    const api = apiFor({ size: file.size, partSize: ONE_PART, carried: 1 });
    const publication = await uploadFile(api.client, file, {
      mediaType: 'text/plain',
      fetch: api.fetch,
      now: api.now,
    });
    expect(publication).toEqual(PUBLICATION);
    expect(routesOf(api.sent)).toEqual([
      'POST /uploads',
      'PUT /part-1',
      `POST /uploads/${UPLOAD_ID}/complete`,
    ]);
    expect(jsonOf(api.sent[0])).toEqual({ size_bytes: 5, media_type: 'text/plain' });
    expect(api.sent[1]?.body).toBe('hello');
    expect(CompleteApiUpload.parse(jsonOf(api.sent[2]))).toEqual({
      name: 'note.txt',
      parts: [{ part_number: 1, etag: '"etag-1"' }],
    });
    await file.handle.close();
  });

  it('in several parts sends each its own bytes, the last taking the rest, and has the parts the opening did not carry signed', async () => {
    const file = await opened('letters.txt', 'abcdefghij');
    const api = apiFor({ size: file.size, partSize: 4, carried: 2 });
    await uploadFile(api.client, file, { name: 'cover.png', fetch: api.fetch, now: api.now });
    expect(routesOf(api.sent)).toEqual([
      'POST /uploads',
      `POST /uploads/${UPLOAD_ID}/parts`,
      'PUT /part-1',
      'PUT /part-2',
      'PUT /part-3',
      `POST /uploads/${UPLOAD_ID}/complete`,
    ]);
    expect(jsonOf(api.sent[1])).toEqual({ part_numbers: [3] });
    expect(api.sent.filter((one) => one.method === 'PUT').map((one) => one.body)).toEqual([
      'abcd',
      'efgh',
      'ij',
    ]);
    const completed = CompleteApiUpload.parse(jsonOf(api.sent.at(-1)));
    expect(completed.name).toBe('cover.png');
    expect(completed.parts.map((part) => part.part_number)).toEqual([1, 2, 3]);
    await file.handle.close();
  });

  it('in more parts than the API signs at once has the next batch signed after the one before it is sent', async () => {
    const file = await opened('long.txt', 'x'.repeat(150));
    const api = apiFor({ size: file.size, partSize: 1, carried: 100 });
    await uploadFile(api.client, file, { fetch: api.fetch, now: api.now });
    const routes = routesOf(api.sent);
    expect(routes.slice(1, 101).every((route) => route.startsWith('PUT /part-'))).toBe(true);
    expect(routes[101]).toBe(`POST /uploads/${UPLOAD_ID}/parts`);
    expect(jsonOf(api.sent[101])).toHaveProperty('part_numbers.length', 50);
    expect(CompleteApiUpload.parse(jsonOf(api.sent.at(-1))).parts).toHaveLength(150);
    await file.handle.close();
  });
});

describe('a part whose URL runs short', () => {
  it("is signed again, alone, when its turn comes within the margin of its URL's end, and is sent to the new URL", async () => {
    const file = await opened('letters.txt', 'abcdefgh');
    let time = NOW;
    const api = apiFor(
      { size: file.size, partSize: 4, carried: 2 },
      (sent) => {
        if (sent.method === 'PUT')
          time = NOW + (PART_URL_SECONDS - PART_URL_FRESH_SECONDS / 2) * 1000;
        return null;
      },
      () => time,
    );
    await uploadFile(api.client, file, { fetch: api.fetch, now: api.now });
    expect(routesOf(api.sent)).toEqual([
      'POST /uploads',
      'PUT /part-1',
      `POST /uploads/${UPLOAD_ID}/parts`,
      'PUT /part-2',
      `POST /uploads/${UPLOAD_ID}/complete`,
    ]);
    expect(jsonOf(api.sent[2])).toEqual({ part_numbers: [2] });
    expect(api.sent.filter((one) => one.method === 'PUT').map((one) => one.url)).toEqual([
      `${PART_HOST}/part-1`,
      `${PART_HOST}/part-2?signing=1`,
    ]);
    await file.handle.close();
  });
});

describe('a file whose upload stops', () => {
  it('stops at a part the storage refuses, and completes nothing', async () => {
    const file = await opened('note.txt', 'hello');
    const api = apiFor({ size: file.size, partSize: ONE_PART, carried: 1 }, (sent) =>
      sent.method === 'PUT' ? new Response(null, { status: 403 }) : null,
    );
    await expect(
      uploadFile(api.client, file, { fetch: api.fetch, now: api.now }),
    ).rejects.toMatchObject({
      code: 'part_refused',
    });
    expect(routesOf(api.sent)).toEqual(['POST /uploads', 'PUT /part-1']);
    await file.handle.close();
  });

  it('stops at a part whose answer gives no ETag', async () => {
    const file = await opened('note.txt', 'hello');
    const api = apiFor({ size: file.size, partSize: ONE_PART, carried: 1 }, (sent) =>
      sent.method === 'PUT' ? new Response(null, { status: 200 }) : null,
    );
    await expect(
      uploadFile(api.client, file, { fetch: api.fetch, now: api.now }),
    ).rejects.toMatchObject({
      code: 'part_etag_missing',
    });
    await file.handle.close();
  });

  it("stops at the API's refusal of the opening, with its status and code, and sends no part", async () => {
    const file = await opened('note.txt', 'hello');
    const api = apiFor({ size: file.size, partSize: ONE_PART, carried: 1 }, () =>
      refusalAnswer(402, 'pinning_card_needed'),
    );
    const failure = await uploadFile(api.client, file, { fetch: api.fetch, now: api.now }).catch(
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(XipDriveError);
    expect(failure).toHaveProperty('message', '402 pinning_card_needed');
    expect(routesOf(api.sent)).toEqual(['POST /uploads']);
    await file.handle.close();
  });

  it('stops when the file is shorter than it was when opened', async () => {
    const file = await opened('note.txt', 'hello world');
    const api = apiFor({ size: file.size, partSize: ONE_PART, carried: 1 });
    await truncate(path.join(folder, 'note.txt'), 3);
    await expect(
      uploadFile(api.client, file, { fetch: api.fetch, now: api.now }),
    ).rejects.toMatchObject({
      code: 'file_changed',
    });
    await file.handle.close();
  });
});
