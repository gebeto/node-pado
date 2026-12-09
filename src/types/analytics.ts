/**
 * Market and internal-club analytics dashboards. Probably restricted to admin /
 * club-owner roles server-side.
 *
 * Source: the pado.app web bundle (no capture yet), so every shape here is a
 * placeholder. Filter keys are not shown in the bundle; empty-string,
 * `null` and `undefined` values are dropped before sending.
 */

/** Filter params of an analytics endpoint. TODO: keys unknown — seen only in web bundle. */
export type AnalyticsParams = Record<
  string,
  string | number | boolean | null | undefined
>;

/** TODO: shape unknown — seen only in web bundle, no capture. */
export type AnalyticsData = Record<string, unknown>;

/** `GET /analytics/date-range`. */
export interface AnalyticsDateRangeParams {
  /** Sent comma-joined. */
  sources?: string[];
}

/**
 * `GET /analytics/internal-clubs/top-clubs`. The web app accepts either a plain
 * array or a `{ data, total, page, limit }` envelope; the client passes the raw
 * response through.
 */
export type TopClubsResponse<T = AnalyticsData> =
  | T[]
  | { data: T[]; total: number; page: number; limit: number };
