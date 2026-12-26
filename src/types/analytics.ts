/**
 * Market and internal-club analytics dashboards. Restricted to admin /
 * club-owner roles server-side (`403` otherwise).
 *
 * Params and responses follow the server's OpenAPI description. `from` / `to`
 * are required by the server on most endpoints but optional here, so existing
 * calls keep compiling. Empty-string, `null` and `undefined` values are
 * dropped before sending.
 */
import type { DateString, OpenUnion } from "./common.ts";

/** Loose filter params, kept for backwards compatibility. Prefer the per-endpoint types. */
export type AnalyticsParams = Record<
  string,
  string | number | boolean | null | undefined
>;

/** Loose response record, kept for backwards compatibility. */
export type AnalyticsData = Record<string, unknown>;

export type AnalyticsDayType = OpenUnion<"all" | "weekdays" | "weekends">;
export type AnalyticsTimeOfDay = OpenUnion<"all" | "night" | "morning" | "day" | "evening">;
export type AnalyticsCourtType = OpenUnion<"all" | "indoor" | "outdoor" | "covered">;

/** Filters shared by the market analytics endpoints. */
export interface MarketAnalyticsFilters {
  /** Booking source, e.g. a parser name. */
  source?: string;
  countryId?: number;
  cityId?: number;
  courtType?: AnalyticsCourtType;
}

/** `GET /analytics/market-summary`. */
export interface MarketSummaryParams extends MarketAnalyticsFilters {
  /** Required by the server. */
  from?: DateString;
  /** Required by the server. */
  to?: DateString;
}

/** `GET /analytics/club-occupancy` and `/club-occupancy/daily`. */
export interface ClubOccupancyParams extends MarketAnalyticsFilters {
  /** Required by the server. */
  from?: DateString;
  /** Required by the server. */
  to?: DateString;
  dayType?: AnalyticsDayType;
  timeOfDay?: AnalyticsTimeOfDay;
  page?: number;
  limit?: number;
}

/** `GET /analytics/club-occupancy/weekly` and `/club-occupancy/comparison`. */
export interface ClubOccupancyWeeksParams extends MarketAnalyticsFilters {
  /** Weekly: up to 10, all clubs when omitted. Comparison: up to 4, top clubs when omitted. Comma-joined. */
  clubIds?: number[];
  /** Full past weeks (1–4), default 4. Ignored with `from` / `to`. */
  weeks?: number;
  /** Requires `to`; overrides `weeks`. */
  from?: DateString;
  /** Requires `from`; overrides `weeks`. */
  to?: DateString;
  dayType?: AnalyticsDayType;
  timeOfDay?: AnalyticsTimeOfDay;
}

/** `GET /analytics/time-of-day`. */
export interface TimeOfDayParams extends MarketAnalyticsFilters {
  /** Required by the server. */
  from?: DateString;
  /** Required by the server. */
  to?: DateString;
  clubId?: number;
  dayType?: AnalyticsDayType;
}

/** `GET /analytics/date-range`. */
export interface AnalyticsDateRangeParams {
  /** Sent comma-joined. */
  sources?: string[];
}

/** `GET /analytics/internal-clubs/*` filters. */
export interface InternalAnalyticsParams {
  /** Required by the server. */
  from?: DateString;
  /** Required by the server. */
  to?: DateString;
  countryId?: number;
  cityId?: number;
}

/** `GET /analytics/internal-clubs/growth`. */
export interface GrowthParams extends InternalAnalyticsParams {
  granularity?: OpenUnion<"daily" | "weekly" | "monthly">;
}

/** `GET /analytics/internal-clubs/top-clubs` and `/top-communities`. */
export interface TopEntitiesParams extends InternalAnalyticsParams {
  search?: string;
  page?: number;
  limit?: number;
}

/** `GET /analytics/market-summary` (`MarketSummaryResponseDto`). Rates are 0–100. */
export interface MarketSummary {
  totalClubs: number;
  totalCourts: number;
  avgMarketOccupancy: number;
  /** Highest rate of the four time-of-day buckets. */
  peakTimeOccupancy: number;
  weekendOccupancy: number;
  /** Change vs the previous period; `null` outside the 90-day window. */
  marketDemandTrend?: number | null;
}

/** Page envelope of analytics lists. */
export interface AnalyticsPage<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ClubOccupancyItem {
  clubId: number;
  clubName: string;
  clubType: OpenUnion<"internal" | "external">;
  bookedMinutes: number;
  freeMinutes: number;
  totalMinutes: number;
  /** 0–100. */
  occupancyRate: number;
  /** `null` outside the 90-day window. */
  changeVsPreviousPeriod?: number | null;
}

/** `GET /analytics/club-occupancy` (`ClubOccupancyResponseDto`). */
export type ClubOccupancy = AnalyticsPage<ClubOccupancyItem>;

export interface ClubOccupancyDailyItem {
  clubId: number;
  clubName: string;
  clubType: OpenUnion<"internal" | "external">;
  /** One cell per day of the range. */
  days: {
    date: DateString;
    bookedMinutes: number;
    freeMinutes: number;
    totalMinutes: number;
    occupancyRate: number;
  }[];
  avgOccupancyRate: number;
  changeVsPreviousPeriod?: number | null;
}

/** `GET /analytics/club-occupancy/daily` (`ClubOccupancyDailyResponseDto`). */
export type ClubOccupancyDaily = AnalyticsPage<ClubOccupancyDailyItem>;

/** `GET /analytics/club-occupancy/weekly` — occupancy rate (0–100) per weekday name, e.g. `{ Monday: 50 }`. */
export type ClubOccupancyWeekly = Record<string, number>;

/** `GET /analytics/time-of-day` (`TimeOfDayResponseDto`). */
export interface TimeOfDayOccupancy {
  data: {
    /** Two-hour window, e.g. `06-08`. */
    bucket: string;
    label: string;
    bookedMinutes: number;
    freeMinutes: number;
    totalMinutes: number;
    occupancyRate: number;
  }[];
}

/** Item of `GET /analytics/locations` and `/internal-clubs/locations` — a country. */
export interface AnalyticsLocation {
  id: number;
  name: string;
  cities: { id: number; name: string }[];
  /** Booking sources of the country, for `dateRange`. */
  sources?: string[];
}

/** `GET /analytics/date-range` and `/internal-clubs/date-range`. */
export interface AnalyticsDateRange {
  minDate: DateString;
  maxDate: DateString;
}

/** Amount in UAH and converted to USD. */
export interface MoneyValue {
  uah: number;
  usd: number;
}

/** `GET /analytics/internal-clubs/platform-size` (`FounderPlatformSizeResponseDto`). */
export interface PlatformSize {
  totalUsers: number;
  usersWithActivityPercent: number;
  totalCommunities: number;
  communitiesWithPaymentsPercent: number;
  totalClubs: number;
  internalClubsCount: number;
  internalClubsPercent: number;
  totalCoaches: number;
  coachesLinkedToClubPercent: number;
}

/** Item of `GET /analytics/internal-clubs/snapshot` (`FounderSnapshotKpiDto`). */
export interface SnapshotKpi {
  /** e.g. `totalUsers`, `bookings`, `revenue`. */
  key: string;
  /** `MoneyValue` for `revenue` and `padoCleanIncome`, a count otherwise. */
  value: number | MoneyValue;
  /** Signed % change vs the previous period. */
  changePercent: number;
  /** 14 daily points, oldest first. */
  sparkline: number[] | MoneyValue[];
  /** `openMatchesHeld` only. */
  completedPercent?: number;
}

export interface GrowthPoint {
  date: DateString;
  value: number | MoneyValue;
}

/** Item of `GET /analytics/internal-clubs/growth` (`FounderGrowthSeriesDto`). */
export interface GrowthSeries {
  key: string;
  points: GrowthPoint[];
}

/** `GET /analytics/internal-clubs/payments` (`FounderPaymentsResponseDto`). */
export interface PaymentsAnalytics {
  totalTransactions: number;
  /** Online transactions minus refunds. */
  totalAmount: MoneyValue;
  trend: GrowthPoint[];
  byProvider: { provider: string; transactionCount: number; percent: number }[];
}

/** Item of `GET /analytics/internal-clubs/top-clubs`. */
export interface TopClubItem {
  id: number;
  name: string;
  logoLink: string | null;
  bookings: number;
  tournaments: number;
  trainings: number;
  revenue: MoneyValue;
  /** Part of `revenue` from bookings made in the PADO app or web. */
  padoRevenue: MoneyValue;
}

/** Item of `GET /analytics/internal-clubs/top-communities`. */
export interface TopCommunityItem {
  id: number;
  name: string;
  logoLink: string | null;
  members: number;
  tournaments: number;
  trainings: number;
  registrations: number;
  /** Registrations paid through the PADO gateway. */
  paidInPado: number;
}

/**
 * `GET /analytics/internal-clubs/top-clubs`. May be either a plain array or
 * the `{ data, total, page, limit }` envelope the server describes; the
 * client passes the raw response through.
 */
export type TopClubsResponse<T = TopClubItem> = T[] | AnalyticsPage<T>;

/** `GET /analytics/internal-clubs/top-communities` (`FounderTopCommunitiesResponseDto`). */
export type TopCommunities = AnalyticsPage<TopCommunityItem>;
