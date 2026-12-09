/**
 * Market and internal-club analytics dashboards. Probably restricted to admin /
 * club-owner roles server-side.
 *
 * Every shape here is a placeholder (TODO: response shape not confirmed).
 * Filter keys are not confirmed; empty-string,
 * `null` and `undefined` values are dropped before sending.
 */

/** Filter params of an analytics endpoint. TODO: keys not confirmed. */
export type AnalyticsParams = Record<
  string,
  string | number | boolean | null | undefined
>;

/** TODO: response shape not confirmed. */
export type AnalyticsData = Record<string, unknown>;

/** `GET /analytics/date-range`. */
export interface AnalyticsDateRangeParams {
  /** Sent comma-joined. */
  sources?: string[];
}

/**
 * `GET /analytics/internal-clubs/top-clubs`. May be either a plain
 * array or a `{ data, total, page, limit }` envelope; the client passes the raw
 * response through.
 */
export type TopClubsResponse<T = AnalyticsData> =
  | T[]
  | { data: T[]; total: number; page: number; limit: number };
