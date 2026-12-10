import type {
  Currency,
  DateString,
  Deuce,
  Enrollment,
  Gender,
  ISODateString,
  OpenUnion,
  TimeString,
  Visibility,
} from "./common.ts";
import type { TournamentClub } from "./clubs.ts";

export type TournamentFormat = OpenUnion<
  "americano" | "mexicano" | "king_of_court" | "super_winners_court"
>;
export type TournamentStatus = OpenUnion<
  "created" | "active" | "in_progress" | "draw" | "finished"
>;
export type ScoringMode = OpenUnion<"points" | "games">;
export type StandingsRanking = OpenUnion<"MATCH_POINTS" | "TOTAL_SCORE">;
export type Seeding = OpenUnion<"RANDOM" | "STRONG_FIRST">;
export type TournamentPlayerRole = OpenUnion<"player" | "waitlist">;
export type UserActionStatus = OpenUnion<"join" | "join_waitlist" | "leave">;
/** Tier of a rating tournament, e.g. `silver`. */
export type TournamentRatingType = OpenUnion<"silver">;
/** Player group of a rating tournament, e.g. `intermediate`. */
export type TournamentRatingGroup = OpenUnion<"intermediate">;

/** `type` values accepted by `GET /v3/tournament/typed`. */
export type TournamentTypedType = OpenUnion<
  "home_screen" | "home_all" | "communities_upcoming" | "communities_past"
>;

export interface TournamentTypedParams {
  type: TournamentTypedType;
  userId?: number;
  communityIds?: number[];
}

export interface CourtListItem {
  id: number | null;
  name: string;
}

export interface Recurrence {
  frequency: OpenUnion<"weekly">;
  /** 0 = Sunday … 6 = Saturday. */
  daysOfWeek: number[];
  endDate: DateString;
}

export interface RecurringTemplate {
  id: number;
  frequency: OpenUnion<"weekly">;
  daysOfWeek: number[];
  firstStartDate: DateString;
  recurrenceEndDate: DateString;
  registrationOpensBeforeHours: number;
  visibleBeforeStartHours: number;
  createdById: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface TournamentPlayer {
  id: number;
  pairId: number | null;
  role: TournamentPlayerRole;
  gender: Gender | null;
  photo_link: string | null;
  placeholder: unknown | null;
}

export interface ServiceFee {
  amount: number;
  percent: number;
  total: number;
  payer: OpenUnion<"CLUB" | "USER">;
}

export interface PersonalDiscount {
  amount: number | null;
  percent: number | null;
  chargeTotal: number;
  serviceFeeAmount: number;
  totalAfterDiscount: number | null;
  lines: unknown[];
}

export interface PaymentObj {
  isWalletEnabled: boolean;
  wallets: unknown[];
  serviceFee: ServiceFee | null;
  personalDiscount: PersonalDiscount;
  termsConditionsLink: string | null;
}

export interface TournamentCommunity {
  id: number;
  name: string;
  photo_link: string | null;
  isPaymentAvailable: boolean;
  countryEntity: { isoCode: string };
  rules: {
    mandatoryPhoneNumberVerification: boolean;
    termsConditionsLink: string | null;
  };
}

/** Tournament record as embedded inside a community (`GET /v2/communities/:id`). */
export interface TournamentBase {
  id: number;
  name: string;
  description: string | null;
  format: TournamentFormat;
  status: TournamentStatus;
  visibility: Visibility;
  enrollment: Enrollment;
  deuce: Deuce | null;
  scoringMode: ScoringMode;
  numberOfSets: number | null;
  totalPointsCap: number | null;
  seeding: Seeding | null;
  standingsRanking: StandingsRanking;
  standingsTiebreakerConfig: { headToHeadFirst: boolean };
  headToHeadRequiresAllMet: boolean;
  showStandings: boolean;
  visibleRounds: number | null;
  sortPosition: OpenUnion<"custom">;
  scoreEntryAccess: OpenUnion<"all">;
  pzpRatingCategory: OpenUnion<"OPEN">;

  startDate: DateString;
  timeFrom: TimeString;
  timeTo: TimeString;
  timezone: string;

  clubId: number;
  club: TournamentClub;
  communityId: number;
  intClubId: number | null;
  organizerIntClubId: number | null;
  city: string;
  cityId: number;
  country: string;
  countryId: number;
  stateId: number | null;
  customLocation: string | null;
  courts: string[];
  courtList: CourtListItem[];

  cost: number;
  currencyId: number;
  isPaymentRequired: boolean;
  requirePadoPayment: boolean;
  isInvoiceAvailable: boolean;

  maxParticipants: number;
  playersCount: number;
  minRating: number | null;
  maxRating: number | null;
  minAlternativeRating: number | null;
  maxAlternativeRating: number | null;
  isRatingEvent: boolean;
  isTournamentRatingEvent: boolean;
  tournamentRatingGroup: TournamentRatingGroup | null;
  tournamentRatingType: TournamentRatingType | null;
  tournamentEventId: number | null;
  playerRemovalCutoffHours: number;
  registrationOpensBeforeHours: number | null;
  visibleBeforeStartHours: number | null;

  isFeatured: boolean;
  isRecurrenceException: boolean;
  recurringTemplateId: number | null;

  photo: string | null;
  link: string | null;
  scheduleColor: string | null;
  championsLeagueConfig: unknown | null;
  teamLeagueConfig: unknown | null;

  autoStartAttemptedAt: ISODateString | null;
  beforeTournamentTwoHoursSentAt: ISODateString | null;
  cancellationDeadlineReminderSentAt: ISODateString | null;
  publicationNotificationSentAt: ISODateString | null;
  registrationOpenedNotificationSentAt: ISODateString | null;
  laStartSyncedAt: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Tournament returned by `GET /v3/tournament/typed`. */
export interface Tournament extends TournamentBase {
  community: TournamentCommunity;
  currency: Currency;
  paymentObj: PaymentObj;
  players: TournamentPlayer[];
  recurrence: Recurrence | null;
  recurringTemplate: RecurringTemplate | null;
  isRecurring: boolean;
  isVisible: boolean;
  isRegistrationOpen: boolean;
  isRegistrationNotificationEnabled: boolean;
  isOrganizedByClub: boolean;
  mandatoryPhoneNumberVerification: boolean;
  genderBuckets: unknown | null;
  squadsCount: number | null;
  /** Current user's status in the tournament. */
  user_status: OpenUnion<TournamentPlayerRole> | null;
  admin_status: string | null;
  /** Action available to the current user. */
  userActionStatus: UserActionStatus;
}

// ---- Tournament search & play ----------------------------------------------

/**
 * `GET /v2/tournament` filters. Keys are sent exactly as named (note the
 * snake_case flags). `format` uses repeated keys, `communityIds` is comma-joined.
 */
export interface TournamentListParams {
  dateFrom?: DateString;
  dateTo?: DateString;
  ratingFrom?: number;
  ratingTo?: number;
  format?: TournamentFormat[];
  enrollment?: Enrollment;
  /** Commonly `all`. */
  privacy?: OpenUnion<"all">;
  is_created_by_me?: boolean;
  is_show_filled_out?: boolean;
  city?: string;
  country?: string;
  /** `int-<id>` or `ext-<id>`. */
  compositeClubId?: string;
  communityIds?: number[];
  /** Comma-separated statuses, e.g. `created,in_progress,draw`. */
  status?: string;
  limit?: number;
}

/** `GET /v2/tournament/:id`. TODO: response shape not confirmed. */
export type TournamentDetails = Record<string, unknown>;

/** `GET /tournament/:id/stats`. TODO: response shape not confirmed. */
export type TournamentStats = Record<string, unknown>;

/** TODO: response shape not confirmed. */
export type TournamentMatch = Record<string, unknown>;

/** Body of `POST /tournament/add-player-with-position`. Field names not confirmed. */
export type JoinTournamentBody = {
  tournamentId?: number;
  position?: number;
} & Record<string, unknown>;

/**
 * Item of `GET /v2/tournament` and `/v2/communities/:id/tournaments`.
 * Only `status`, `startDate` and `timeTo` are known fields; it
 * may well match {@link Tournament}, but that is unconfirmed.
 */
export type TournamentListItem = {
  id?: number;
  status?: TournamentStatus;
  startDate?: DateString;
  timeTo?: TimeString | null;
} & Record<string, unknown>;

// ---- Player tournament history ---------------------------------------------

export interface TournamentStreak {
  count: number;
  days: number;
  dateFrom: ISODateString | null;
  dateTo: ISODateString | null;
}

/** `GET /v2/tournament/streaks`. */
export interface TournamentStreaks {
  maxWinStreak: TournamentStreak;
  maxLostStreak: TournamentStreak;
}

export interface UserTournamentStatisticParams {
  /** Number of recent matches to include. Defaults to `10`. */
  lastMatches?: number;
}

/** TODO: response shape not confirmed (only empty results seen). */
export type RatingHistoryEntry = Record<string, unknown>;

/** `GET /v2/tournament/user/:id/tournament-statistic`. */
export interface UserTournamentStatistic {
  ratingHistory: RatingHistoryEntry[];
  /** Counters are numeric strings, e.g. `"0"`, as sent by the server. */
  tournaments: {
    tournamentsPlayed: string;
    firstPlaces: string;
    secondPlaces: string;
    thirdPlaces: string;
  };
  /** `null` when the player has no matches. */
  matches: {
    matchesPlayed: number | null;
    matchesWon: number | null;
    matchesLost: number | null;
    matchesDraw: number | null;
  };
}

/** Item of `GET /tournament/user/:id/partners`. TODO: response shape not confirmed (only empty results seen). */
export type TournamentPartner = Record<string, unknown>;

/** Item of `GET /tournament/user/:id/opponents`. TODO: response shape not confirmed (only empty results seen). */
export type TournamentOpponent = Record<string, unknown>;
