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
export type Sport = OpenUnion<
  | "padel"
  | "tennis"
  | "squash"
  | "pickleball"
  | "badminton"
  | "table_tennis"
  | "gym"
  | "football"
  | "massage"
>;
export type CourtType = OpenUnion<"indoor" | "outdoor" | "covered">;
export type Enrollment = OpenUnion<"single" | "double">;
export type Deuce = OpenUnion<"advantage" | "golden_point" | "3_balls">;
export type EntityType = OpenUnion<"COMMUNITY" | "INTERNAL_CLUB" | "CLUB">;
export type MembershipStatus = OpenUnion<"member" | "none">;
export type Visibility = OpenUnion<"public" | "community" | "private">;
export type EntityStatus = OpenUnion<"active" | "inactive" | "created" | "finished">;
/** Profile level of a player (`UpdateProfileDto.playerLevel`). */
export type PlayerLevel = OpenUnion<"AMATEUR" | "PRO">;
/** Level of a camp (`Camp.playerLevels`). */
export type CampPlayerLevel = OpenUnion<
  "beginner" | "amateur" | "intermediate" | "advanced" | "pro"
>;
/** App surface a request comes from: the player app or the club CRM. */
export type AppChannel = OpenUnion<"PLAYER_APP" | "CRM">;
/** How a cancelled booking is refunded. */
export type RefundStatus = OpenUnion<"NONE" | "REFUND" | "REFUND_WALLET">;
/** Role of a player in a tournament: on the roster or on the waitlist. */
export type UserTournamentRole = OpenUnion<"player" | "waitlist">;
/** Result filter of partner / opponent stats. */
export type MatchResultFilter = OpenUnion<"won" | "lost" | "draw">;
/** Blocks of `GET /champions-league/:id/matches` (`include`). */
export type ClMatchesInclude = OpenUnion<
  "group_stage" | "champions" | "consolation" | "grand_final" | "placement"
>;
/** Knockout stage of a league bracket. `group` selects the group stage where a filter allows it. */
export type ClBracketStage = OpenUnion<
  "R128" | "R64" | "R32" | "R16" | "QF" | "SF" | "FINAL" | "THIRD_PLACE" | "group"
>;
/** Phase of a two-phase Champions League. */
export type ClPhaseId = OpenUnion<"upper" | "lower">;
/** Context of a player search (`GET /v2/users/search` `type`). */
export type UserSearchType = OpenUnion<"all" | "open_match" | "tournament">;
export type SortOrder = OpenUnion<"ASC" | "DESC">;
/** Sort key of `GET /communities/:id/players`. */
export type CommunityPlayerSortName = OpenUnion<
  | "player"
  | "age"
  | "elo"
  | "tournamentsPlayed"
  | "lastTournamentDate"
  | "rank"
  | "tournamentWins"
  | "racePoints"
  | "joinedAt"
>;
/** Rating grade label, from `A+` (strongest) down to `D-`. */
export type RatingGrade = OpenUnion<
  "A+" | "A" | "A-" | "B+" | "B" | "B-" | "C+" | "C" | "C-" | "D+" | "D" | "D-"
>;
