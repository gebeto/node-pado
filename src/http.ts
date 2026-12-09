import type { ApiErrorBody } from "./types/common.ts";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type QueryValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ReadonlyArray<string | number>;
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  query?: Query;
  /** JSON-serializable body. */
  body?: unknown;
  /** Extra headers for this request only. */
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Skip auth header + auto-refresh (used internally for refresh itself). */
  skipAuth?: boolean;
}

/** Per-call options accepted by every PadoClient method. */
export interface CallOptions {
  signal?: AbortSignal;
}

export class PadoApiError extends Error {
  override readonly name = "PadoApiError";
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody | unknown,
    readonly response: Response,
    readonly method: string,
    readonly url: string,
  ) {
    const raw =
      body && typeof body === "object"
        ? (body as Partial<ApiErrorBody>).message
        : undefined;
    const msg = Array.isArray(raw)
      ? raw.join(", ")
      : (raw ?? response.statusText);
    super(`${method} ${url} failed with ${status}: ${msg}`);
  }
}

/**
 * Serialize query params: drops `undefined`/`null`, joins arrays with commas
 * (the format the Pado app uses, e.g. `entityTypes=COMMUNITY,INTERNAL_CLUB`).
 */
export function buildQuery(query: Query | undefined): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.append(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

/** Parse a response body: JSON when possible, `undefined` when empty, text otherwise. */
export async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Extract `refreshToken` from Set-Cookie headers, if present. */
export function readRefreshTokenCookie(res: Response): string | undefined {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  const cookies = headers.getSetCookie?.() ?? [
    res.headers.get("set-cookie") ?? "",
  ];
  for (const c of cookies) {
    const m = /(?:^|[;,]\s*)refreshToken=([^;,\s]+)/.exec(c);
    if (m?.[1]) return decodeURIComponent(m[1]);
  }
  return undefined;
}

/** Decode a JWT payload without verifying it. */
export function decodeJwt<T = Record<string, unknown>>(
  token: string,
): T | undefined {
  const part = token.split(".")[1];
  if (!part) return undefined;
  try {
    const b64 = part
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(part.length / 4) * 4, "=");
    const json = new TextDecoder().decode(
      Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)),
    );
    return JSON.parse(json) as T;
  } catch {
    return undefined;
  }
}
