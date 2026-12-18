/**
 * A `fetch` for the server's specs: each request it is sent kept to read, with its
 * body as text, and answered by the spec's own answer. No request leaves the process. And the
 * answers the public API gives, as the specs shape them.
 */
import { docUrlOf } from '../contracts/index.js';

/** The request's id every refusal names. */
export const REQUEST_ID = '01JCB7A1B2C3D4E5F6G7H8J9K0';

/** A request as it was sent. */
export interface Sent {
  readonly method: string;
  readonly url: string;
  readonly body: string;
}

export interface StubFetch {
  readonly fetch: typeof globalThis.fetch;
  /** Each request sent, in order. */
  readonly sent: readonly Sent[];
}

/** A `fetch` that answers each request with `answer`'s response. */
export function stubFetch(answer: (sent: Sent) => Response | Promise<Response>): StubFetch {
  const sent: Sent[] = [];
  const fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    const one = { method: request.method, url: request.url, body: await request.text() };
    sent.push(one);
    return answer(one);
  };
  return { fetch, sent };
}

/** A `200` with `body` as its JSON. */
export function jsonAnswer(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** A refusal as the public API tells it: `code`, the request's id and where the portal tells the code. */
export function refusalAnswer(status: number, code: string): Response {
  const error = { code, details: [], request_id: REQUEST_ID, doc_url: docUrlOf(code) };
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'content-type': 'application/json', 'x-request-id': REQUEST_ID },
  });
}
