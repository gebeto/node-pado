import type {
  Currency,
  DateString,
  Deuce,
  Enrollment,
  Gender,
  ISODateString,
  OpenUnion,
  MatchResultFilter,
  RatingObj,
  TimeString,
  UserTournamentRole,
  Visibility,
} from "./common.ts";
import type { TournamentClub } from "./clubs.ts";
import type { UserRole, UserType } from "./users.ts";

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

/** Enrollment of a tournament: singles, pairs or team league squads. */
export type TournamentEnrollment = OpenUnion<"single" | "double" | "team">;

/**
 * `GET /v3/tournament/typed`. `communityIds` is comma-joined; `format` and
 * `compositeClubId` use repeated keys.
 */
export interface TournamentTypedParams {
  type: TournamentTypedType;
  /** Defaults to the signed-in user server-side. */
  userId?: number;
  communityIds?: number[];
  dateFrom?: DateString;
  dateTo?: DateString;
  ratingFrom?: number;
  ratingTo?: number;
  /** Alternative scale in thousandths (`3230` = 3.23). */
  alternativeRatingFrom?: number;
  /** Alternative scale in thousandths (`3230` = 3.23). */
  alternativeRatingTo?: number;
  format?: TournamentFormat[];
  enrollment?: TournamentEnrollment;
  countryId?: number;
  cityId?: number;
  /** `int-<id>` or `ext-<id>`. */
  compositeClubId?: string[];
  /** What `communityIds` refers to on the community tabs. */
  entityType?: OpenUnion<"COMMUNITY" | "INTERNAL_CLUB">;
  source?: OpenUnion<"internal" | "external">;
  isFeatured?: boolean;
  /** Ignore the visibility window. */
  includeNotYetVisible?: boolean;
  /** Applies to `home_screen`. */
  limit?: number;
}

/** User of a tournament or open match registration (`UserInfoDto`). */
export interface ActivityUser {
  id: number;
  gender?: Gender | null;
  firstName?: string;
  lastName?: string;
  /** `null` for an invited player who has not answered yet. */
  email: string | null;
  phone?: string | null;
  telegram?: string | null;
  instagram?: string | null;
  whatsapp?: string | null;
  rating: number;
  /** Alternative scale in thousandths (`3230` = 3.23). */
  alternativeRating?: number | null;
  countryId?: number | null;
  ratingObj?: Partial<RatingObj> | null;
  isMobilePhoneVerified: boolean;
  photo_link?: string | null;
  role: UserRole;
  type: UserType;
  isDeleted: boolean;
  isPaid: boolean;
  paymentHoldExpiresAt?: ISODateString | null;
  isPaymentInProgress: boolean;
  paymentMethod?: string | null;
  notes?: string | null;
}

/** A registration in a tournament or open match (`TournamentParticipantDto`). */
export interface TournamentParticipant {
  id: number;
  userId: number;
  tournamentId: number;
  pairId?: number;
  teamLeagueSquadId?: number | null;
  role: UserTournamentRole;
  /** `pending` only for invited open match players. */
  invitationStatus: OpenUnion<"pending" | "confirmed">;
  paymentHoldExpiresAt?: ISODateString | null;
  isPaymentInProgress: boolean;
  /** Open matches: 1–2 is the first team, 3–4 the second. */
  position: number;
  gender?: Gender | null;
  user: ActivityUser;
}

/** An administrator of a tournament or open match (`TournamentAdministratorDto`). */
export interface TournamentAdministrator {
  id: number;
  adminId: number;
  tournamentId: number;
  role: OpenUnion<"main" | "secondary">;
  admin: ActivityUser;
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
  /** Alternative scale in thousandths (`3230` = 3.23). */
  alternativeRatingFrom?: number;
  /** Alternative scale in thousandths (`3230` = 3.23). */
  alternativeRatingTo?: number;
  format?: TournamentFormat[];
  enrollment?: Enrollment;
  /** Commonly `all`. */
  privacy?: OpenUnion<"all">;
  is_created_by_me?: boolean;
  is_show_filled_out?: boolean;
  city?: string;
  country?: string;
  cityId?: number;
  countryId?: number;
  /** `int-<id>` or `ext-<id>`; an array uses repeated keys. */
  compositeClubId?: string | string[];
  communityIds?: number[];
  /** Comma-separated statuses, e.g. `created,in_progress,draw`. */
  status?: string;
  isFeatured?: boolean;
  limit?: number;
}

/** `status` of `GET /v2/communities/:id/tournaments`. */
export type CommunityTournamentFilter = OpenUnion<
  "active" | "finished" | "all" | "upcoming" | "past"
>;

/** `GET /v2/tournament/:id`. TODO: response shape not confirmed. */
export type TournamentDetails = Record<string, unknown>;

/** `GET /tournament/:id/stats` (`TournamentParticipantsStatsDto`). */
export interface TournamentStats {
  tournamentName: string;
  enrollmentType: TournamentEnrollment;
  /** Mixed-format half the standings cover; `null` for the whole table. */
  gender: Gender | null;
  /** Participant statistics. Item shape not described by the server. */
  participants: unknown[];
}

/** TODO: response shape not confirmed. */
export type TournamentMatch = Record<string, unknown>;

/** Company billing details for a B2B e-invoice (`InvoiceCompanyDataDto`). */
export interface InvoiceCompanyData {
  /** Polish NIP. */
  taxId: string;
  companyName: string;
  address: string;
  postalCode: string;
  cityName: string;
  /** Defaults to the account email. */
  email?: string;
  /** Save these details to the profile for later payments. */
  saveForNextTime?: boolean;
}

/** Body of `POST /tournament/add-player-with-position` (`AddPlayerOrPairWithPositionDto`). */
export interface JoinTournamentBody {
  tournamentId: number;
  /** The player registering. */
  player1Id: number;
  role: UserTournamentRole;
  player2Id?: number;
  /** Placeholder partner name when no second player is known yet. */
  placeholderName?: string;
  /** Existing pair to join. */
  pairId?: number;
  /** Required for team league tournaments, not allowed otherwise. */
  squadId?: number;
  player1Gender?: Gender;
  player2Gender?: Gender;
  /** Auto-calculated when omitted. */
  position?: number;
  /** Payment reference returned by `initiatePayment`. */
  payment_intent_id?: string;
  /** Deprecated: use `payment_intent_id`. */
  invoice_id?: string;
  /** Request a B2B e-invoice instead of a receipt. */
  needsInvoice?: boolean;
  /** Required when `needsInvoice` is `true`. */
  invoiceCompany?: InvoiceCompanyData;
}

/** Body of `POST /tournament/initiate-payment` (`CreateTournamentPaymentIntentDto`). */
export interface TournamentPaymentBody {
  tournamentId: number;
  /** Players paid by this payment (sent as given; the server documents strings). */
  paymentPlayerIds: (number | string)[];
  redirectUrl: string;
  source?: OpenUnion<"pado_web" | "pado_crm" | "pado_app" | "other" | "partner_api">;
  /** Charge the community wallet first. */
  isWalletPayment?: boolean;
  /** Existing pair the single paid player joins (double tournaments). */
  pairId?: number;
}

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

/** A point of a player's rating history (`RatingHistoryItemV2Dto`). */
export interface RatingHistoryEntry {
  /** Match date. */
  date: ISODateString;
  rating: number;
  /** Alternative scale in thousandths (`3230` = 3.23). */
  alternativeRating: number;
  /** `null` for the current-rating snapshot. */
  matchId: number | null;
  /** `null` for the current-rating snapshot. */
  matchResult: MatchResultFilter | null;
}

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

/**
 * A frequent partner or opponent (`UserMatchStatsDto`). Only empty lists have
 * been seen live, so extra fields are allowed.
 */
export interface UserMatchStats {
  userId: number;
  firstName: string;
  lastName: string;
  photoLink: string | null;
  rating: number;
  /** Alternative scale in thousandths (`3230` = 3.23). */
  alternativeRating: number | null;
  /** Matches played together (partners) or against each other (opponents). */
  matchesCount: number;
  isDeleted: boolean;
  [key: string]: unknown;
}

/** Item of `GET /tournament/user/:id/partners`. */
export type TournamentPartner = UserMatchStats;

/** Item of `GET /tournament/user/:id/opponents`. */
export type TournamentOpponent = UserMatchStats;

/** `filter` of partner / opponent stats. */
export interface UserMatchStatsParams {
  filter?: MatchResultFilter;
}
