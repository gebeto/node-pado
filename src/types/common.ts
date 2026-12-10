/**
 * Shared primitives used across the Pado API.
 *
 * Enum-like unions use `| (string & {})` so unknown future values still
 * type-check while known values keep autocomplete.
 */

/** Open string union helper: keeps autocomplete for known values, accepts any string. */
export type OpenUnion<T extends string> = T | (string & {});

/** ISO-8601 date-time string, e.g. `2026-08-31T09:55:24.290Z`. */
export type ISODateString = string;
/** Wall-clock time string, e.g. `19:00:00`. */
export type TimeString = string;
/** Calendar date string, e.g. `2026-12-12`. */
export type DateString = string;

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

/**
 * Page envelope used by some v2 endpoints, e.g. `GET /v2/unified-clubs`.
 * Differs from {@link Paginated}: totals are flat, not under `meta`.
 */
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

/** Error body returned by the (NestJS/Express) backend. */
export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
}

export interface Currency {
  id: number;
  /** ISO currency code, e.g. `UAH`. */
  name: string;
  displayName: string;
}

export interface Coordinates {
  lat: number | null;
  lng: number | null;
}

export interface LocationCity {
  id: number;
  name: string;
  timezone: string;
}

export interface LocationCountry {
  id: number;
  name: string;
  isoCode: string;
}

export interface LocationState {
  id: number;
  name: string;
}

export interface Location {
  city: LocationCity | null;
  country: LocationCountry;
  state: LocationState | null;
}

export type WeekDay = OpenUnion<
  "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"
>;

export interface WorkingHours {
  day: WeekDay;
  isOpen: boolean;
  openTime: TimeString | null;
  closeTime: TimeString | null;
}

export interface RatingObj {
  rating: number;
  ratingPzp: number;
  alternativeRating: number;
  nationalRating: number | null;
  /** Grade label, e.g. `A+`, `B+`, `C-`. */
  grade: RatingGrade;
  /** Hex color for the grade badge. */
  color: string;
}

export interface SocialLink {
  type: OpenUnion<"telegram" | "instagram">;
  url: string;
}

// ---- Enums ----------------------------------------------------------------

export type Gender = OpenUnion<"male" | "female">;
export type Sport = OpenUnion<"padel" | "tennis" | "squash" | "pickleball" | "badminton" | "table_tennis">;
export type CourtType = OpenUnion<"indoor" | "outdoor" | "covered">;
export type Enrollment = OpenUnion<"single" | "double">;
export type Deuce = OpenUnion<"advantage" | "golden_point" | "3_balls">;
export type EntityType = OpenUnion<"COMMUNITY" | "INTERNAL_CLUB" | "CLUB">;
export type MembershipStatus = OpenUnion<"member" | "none">;
export type Visibility = OpenUnion<"public" | "community" | "private">;
export type EntityStatus = OpenUnion<"active" | "inactive" | "created" | "finished">;
export type PlayerLevel = OpenUnion<"beginner" | "intermediate" | "advanced">;
export type AppChannel = OpenUnion<"PLAYER_APP">;
/** Rating grade label, from `A+` (strongest) down to `D-`. */
export type RatingGrade = OpenUnion<
  "A+" | "A" | "A-" | "B+" | "B" | "B-" | "C+" | "C" | "C-" | "D+" | "D" | "D-"
>;
