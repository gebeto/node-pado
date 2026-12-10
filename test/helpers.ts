import {
  PadoClient,
  TokenSession,
  type PadoClientOptions,
  type TokenSessionOptions,
} from "../index.ts";

/** Client options holding a `TokenSession` built from `session` (plus any other options). */
export function tokens(
  session: TokenSessionOptions,
  options: Omit<PadoClientOptions, "session"> = {},
): PadoClientOptions {
  return { ...options, session: new TokenSession(session) };
}

/** One request captured by the mock fetch. */
export interface RecordedCall {
  url: string;
  init: RequestInit;
}

/** A queued reply: a ready Response, or a factory (so bodies are fresh per call). */
export type Reply = Response | ((call: RecordedCall) => Response | Promise<Response>);

export function json(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
  });
}

/** Routes every call to a reply, instead of a queue (useful for concurrency). */
export type Handler = (call: ParsedCall) => Response | Promise<Response>;

/**
 * Create a PadoClient whose `fetch` records every call and answers from a queue
 * (or from a routing handler). When the queue is empty, it answers `200 {}`.
 */
export function mockClient(
  options: PadoClientOptions = {},
  replies: Reply[] | Handler = [],
) {
  const calls: RecordedCall[] = [];
  const handler = typeof replies === "function" ? replies : undefined;
  const queue = Array.isArray(replies) ? [...replies] : [];
  const fetch = async (url: string, init: RequestInit): Promise<Response> => {
    const call = { url, init };
    calls.push(call);
    if (handler) return handler(parseCall(call));
    const next = queue.shift();
    if (!next) return json({});
    return typeof next === "function" ? next(call) : next;
  };
  const client = new PadoClient({ fetch, ...options });
  return {
    client,
    calls,
    reply: (...r: Reply[]) => queue.push(...r),
    /** Parsed view of the n-th call (default: last). */
    call: (n = calls.length - 1) => parseCall(calls[n]),
  };
}

export interface ParsedCall {
  method: string;
  url: URL;
  path: string;
  /** Query entries sorted by key, values decoded. */
  query: [string, string][];
  headers: Record<string, string>;
  body: unknown;
  init: RequestInit;
}

export function parseCall(call: RecordedCall | undefined): ParsedCall {
  if (!call) throw new Error("no recorded call");
  const url = new URL(call.url);
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries((call.init.headers ?? {}) as Record<string, string>))
    headers[k.toLowerCase()] = v;
  return {
    method: call.init.method ?? "GET",
    url,
    path: url.pathname,
    query: [...url.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b)),
    headers,
    body: typeof call.init.body === "string" ? JSON.parse(call.init.body) : call.init.body,
    init: call.init,
  };
}

/** Sorted query entries from a plain object, for comparison with `ParsedCall.query`. */
export function q(obj: Record<string, string | number | boolean>): [string, string][] {
  return Object.entries(obj)
    .map(([k, v]) => [k, String(v)] as [string, string])
    .sort(([a], [b]) => a.localeCompare(b));
}

function b64url(s: string): string {
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Build an unsigned placeholder JWT. Never use real tokens in tests. */
export function fakeJwt(payload: Record<string, unknown> = {}): string {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    sub: 42,
    email: "user@example.com",
    role: "user",
    iat: now,
    exp: now + 3600,
    ...payload,
  };
  return `${b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${b64url(JSON.stringify(claims))}.signature`;
}
