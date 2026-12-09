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

export type TournamentFormat = OpenUnion<"americano" | "mexicano" | "king_of_court">;
export type TournamentStatus = OpenUnion<"created" | "active" | "finished">;
export type ScoringMode = OpenUnion<"points" | "games">;
export type StandingsRanking = OpenUnion<"MATCH_POINTS" | "TOTAL_SCORE">;
export type Seeding = OpenUnion<"RANDOM" | "STRONG_FIRST">;
export type TournamentPlayerRole = OpenUnion<"player" | "waitlist">;
export type UserActionStatus = OpenUnion<"join" | "join_waitlist" | "leave">;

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
  serviceFee: ServiceFee;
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
  tournamentRatingGroup: string | null;
  tournamentRatingType: string | null;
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
