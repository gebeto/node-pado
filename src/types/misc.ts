import type {
  AppChannel,
  CampPlayerLevel,
  Currency,
  DateString,
  EntityType,
  ISODateString,
  Location,
  OpenUnion,
  Paginated,
  PaginationParams,
  SortOrder,
  TimeString,
  Visibility,
} from "./common.ts";
import type { TrainingLevel, TrainingVisibility } from "./booking.ts";
import type {
  PaymentObj,
  TournamentAdministrator,
  TournamentParticipant,
  TournamentStatus,
} from "./tournaments.ts";
import type { UserType } from "./users.ts";

// ---- App / settings --------------------------------------------------------

/** `GET /soft-update`. */
export interface SoftUpdate {
  updateAvailable: boolean;
  title: string | null;
  message: string | null;
  showBelowVersion: string;
}

/** `GET /app-config/:key`. */
export interface AppConfigValue<T = number> {
  value: T;
}

export type NewsCtaType = OpenUnion<"IN_APP" | "WEB">;

/** Item of `GET /app-news`. */
export interface AppNews {
  id: number;
  title: string;
  description: string | null;
  photoLink: string;
  ctaType: NewsCtaType;
  meta: {
    /** For `WEB` CTA. */
    link?: string;
    /** For `IN_APP` CTA. */
    entityType?: EntityType;
    entityId?: number;
  };
  countryIds: number[];
  cityIds: number[];
  isActive: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface AppNewsParams extends PaginationParams {
  countryId?: number;
  cityId?: number;
}

// ---- Coaches ---------------------------------------------------------------

/** Value of `Coach.levels` (capitalized, unlike `CampPlayerLevel`). */
export type CoachLevel = OpenUnion<"Beginner" | "Intermediate" | "Advanced" | "Kids">;
/** Value of `Coach.format`. */
export type CoachFormat = OpenUnion<"individual" | "group" | "matchplay">;

export interface CoachServicePricing {
  id: number;
  serviceName: string;
  type: OpenUnion<"default" | "split">;
  price: number;
  fee: number | null;
  feeType: OpenUnion<"FIXED" | "PERCENTAGE"> | null;
  isVisible: boolean;
}

/** Item of `GET /v2/coaches`. */
export interface Coach {
  id: number;
  name: string;
  about: string;
  photo_link: string;
  city: string;
  cityId: number;
  country: string;
  countryId: number;
  location: Location;
  price: number;
  servicePricing: CoachServicePricing[];
  format: CoachFormat[] | null;
  levels: CoachLevel[];
  languages: string[];
  hand: string | null;
  averageRating: number;
  commentsCount: number;
  commentSummary: string | null;
  isAmbassador: boolean;
  isFeatured: boolean;
  /** Present when an availability window (`availableFrom` / `availableTo`) was requested. */
  isAvailable?: boolean;
  workingHours: unknown | null;
  phone: string | null;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
}

/** Sort order of coach lists: `rating` puts top-rated first, unrated last. */
export type CoachSorting = OpenUnion<"default" | "rating">;

export interface ListCoachesParams {
  countryId?: number;
  cityId?: number;
  country?: string;
  city?: string;
  /** Minimum average rating, sent with one decimal. */
  rating?: number;
  limit?: number;
  sorting?: CoachSorting;
  /** ISO date-time: only coaches available from then. */
  availableFrom?: string;
  /** ISO date-time: only coaches available until then. */
  availableTo?: string;
  /** Repeated keys. */
  clubIds?: number[];
  /** Repeated keys. */
  internalClubIds?: number[];
  /** Repeated keys, e.g. `Beginner` (as in `Coach.levels`). */
  levels?: CoachLevel[];
  /** Repeated keys. */
  languages?: string[];
  page?: number;
}

/** `GET /coaches` filters. Arrays use repeated keys; `rating` is sent as given. */
export interface ListAllCoachesParams extends PaginationParams {
  country?: string;
  city?: string;
  countryId?: number;
  cityId?: number;
  rating?: number;
  sorting?: CoachSorting;
  /** ISO date-time. */
  availableFrom?: string;
  /** ISO date-time. */
  availableTo?: string;
  clubIds?: number[];
  internalClubIds?: number[];
  /** e.g. `Beginner` (as in `Coach.levels`). */
  levels?: CoachLevel[];
  languages?: string[];
}

/** `GET /coaches/:id`. TODO: response shape not confirmed. */
export type CoachDetails = Record<string, unknown>;

/** `GET /coaches/availability`. */
export interface CoachAvailabilityParams {
  from: string;
  to: string;
  internalClubId?: number;
  coachId?: number;
  /** Internal court: only coaches teaching its sport. */
  courtId?: number;
  onlyAvailable?: boolean;
}

/** Item of `GET /coaches/availability` (`CoachAvailabilityResponseDto`). */
export interface CoachAvailability {
  coachId: number;
  coachName: string;
  price?: number | null;
  photoLink?: string | null;
  servicePricing?: CoachServicePricing[] | null;
  isAvailable: boolean;
  /** Booking is allowed, but the user must be warned first. */
  canBookWithWarning: boolean;
  availabilityMeta: {
    hasWorkingHoursConfigured: boolean;
    /** The requested range fits inside the working hours. */
    isWithinWorkingHours: boolean;
    hasBookingConflict: boolean;
    hasScheduleConflict: boolean;
    /** The start violates the club's advance-notice rule. */
    isBlockedByAdvanceNotice: boolean;
  };
}

// ---- Camps -----------------------------------------------------------------

/** Item of `GET /camps/typed`. */
export interface Camp {
  id: number;
  title: string;
  description: string;
  coverUrl: string;
  gallery: string[];
  startDateTimeUTC: ISODateString;
  endDateTimeUTC: ISODateString;
  durationDays: number;
  price: number | null;
  currency: Currency;
  groupSize: number | null;
  playerLevels: CampPlayerLevel[] | null;
  languages: string[] | null;
  location: Location;
  coordinates: { lat: number; lng: number } | null;
  customLocation: string | null;
  displayCountries: unknown[];
  displayCountryIds: number[];
  club: unknown | null;
  clubId: number | null;
  intClubId: number | null;
  community: { id: number | null; name: string; photo_link: string | null };
  communityId: number | null;
  coaches: unknown[];
  isFeatured: boolean;
  phone: string | null;
  email: string | null;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
}

/** `GET /camps/typed`. `compositeClubIds` uses repeated keys. */
export interface CampsTypedParams extends PaginationParams {
  type: OpenUnion<"all" | "featured">;
  countryId?: number;
  cityId?: number;
  isFeatured?: boolean;
  communityId?: number;
  coachId?: number;
  dateFrom?: DateString;
  dateTo?: DateString;
  /** Case-insensitive search in the title. */
  search?: string;
  /** `int-<id>` or `ext-<id>`. */
  compositeClubIds?: string[];
}

// ---- Notifications ---------------------------------------------------------

export type NotificationEventType = OpenUnion<
  | "before_tournament_twenty_four_hours"
  | "before_tournament_two_hours"
  | "payment_successful"
  | "tournament_cancellation_deadline"
  | "tournament_player_added"
  | "tournament_registration_opened"
  | "tournament_rescheduled"
  | "tournament_waitlist_promoted"
>;

export interface NotificationData {
  id: number;
  targetId: number;
  targetType: OpenUnion<"tournament" | "open-match">;
  eventType?: NotificationEventType;
  tournamentId?: number;
  openMatchId?: number;
  paymentId?: number;
  durationMinutes?: number;
  previousStartTime?: string;
  previousEndTime?: string;
  nextStartTime?: string;
  nextEndTime?: string;
  [key: string]: unknown;
}

/** Item of `GET /notifications`. */
export interface Notification {
  id: number;
  userId: number;
  type: OpenUnion<"tournament" | "open-match" | "payment">;
  title: string;
  body: string;
  data: NotificationData;
  isRead: boolean;
  readAt: ISODateString | null;
  clubId: number | null;
  internalClubId: number | null;
  date: string | null;
  time: string | null;
  durationMinutes: number | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface NotificationsPage extends Paginated<Notification> {
  unreadCount: number;
}

/** `GET /notifications` params. */
export interface NotificationsParams extends PaginationParams {
  internalClubId?: number;
  /** By creation date: `DESC` newest first. */
  sortOrder?: SortOrder;
  /** Matches title, body or type. */
  search?: string;
}

// ---- Wallets ---------------------------------------------------------------

/** `GET /wallets` (`WalletResponseDto`). */
export interface Wallet {
  id: number;
  userId: number;
  communityId: number | null;
  internalClubId: number | null;
  currencyId: number;
  /** `null` per the server description; seen set live. */
  currency: Currency | null;
  balance: number;
  paymentMethod: OpenUnion<"card"> | null;
  notes: string | null;
  createdAt: ISODateString;
}

export interface GetWalletParams {
  userId: number;
  communityId?: number;
  internalClubId?: number;
}

// ---- Chats -----------------------------------------------------------------

export type ChatType = OpenUnion<"PERSONAL">;

/** `GET /chats/count-unread`. */
export interface UnreadCount {
  total: number;
  /** Unread messages of the chat given by `chat_id` (server description; not seen live). */
  chat_total?: number;
}

/** `GET /chats/count-unread` params. */
export interface UnreadCountParams {
  /** Defaults to `PERSONAL`. */
  type?: ChatType;
  chat_id?: number;
}

// ---- Assistant -------------------------------------------------------------

export interface AssistantStatus {
  enabled: boolean;
  reason: string | null;
  messagesLeftToday: number;
  voiceSecondsLeftToday: number;
}

export interface AssistantSuggestion {
  id: number;
  text: string;
}

/** Item of `GET /assistant/conversations` (`AssistantConversationItemDto`). */
export interface AssistantConversation {
  id: number;
  /** The first question of the conversation. */
  title: string | null;
  /** Questions asked so far. */
  turnCount: number;
  lastMessageAt: ISODateString;
}

export interface AssistantParams {
  /** Defaults to `PLAYER_APP`. */
  channel?: AppChannel;
  /** Internal club selected in the CRM; required on the `CRM` channel. */
  internalClubId?: number;
}

// ---- Live activities / devices --------------------------------------------

/** Body of `POST /live-activities/push-to-start-token` (iOS Live Activities). */
export interface PushToStartTokenBody {
  /** APNs push-to-start token (hex). */
  token: string;
  deviceId: string;
  attributesType: OpenUnion<"PadoMatchAttributes">;
  bundleEnv: OpenUnion<"production" | "development">;
  frequentPushesEnabled: boolean;
}

/** Body of `DELETE /live-activities/push-to-start-token`. */
export type PushToStartTokenDeleteBody = Pick<
  PushToStartTokenBody,
  "deviceId" | "attributesType"
>;

// ---- Not-yet-observed entities --------------------------------------------

/**
 * TODO: response shape not confirmed. Only empty lists were seen live, and the
 * server's `BookingEntity` description has no properties.
 */
export type Booking = Record<string, unknown>;

/** Venue of an open match (`ClubSummaryDto`). */
export interface ClubSummary {
  id: number;
  /** `int-<id>` or `ext-<id>`. */
  compositeId?: string | null;
  name: string;
  photo_link?: string | null;
  isPaymentAvailable: boolean;
  address?: string | null;
  timezone?: string | null;
}

/** Item of `GET /open-match/typed` (`OpenMatchResponseDto`). */
export interface OpenMatch {
  id: number;
  startDate: DateString;
  timeFrom: TimeString;
  timeTo: TimeString;
  /** IANA timezone of `timeFrom` / `timeTo`. */
  timezone: string;
  visibility: Visibility;
  status: TournamentStatus;
  /** Absent when the match has no club. */
  club?: ClubSummary;
  customLocation?: string;
  city?: string;
  cityId?: number | null;
  country?: string;
  countryId?: number | null;
  description?: string;
  court?: string;
  isRatingEvent: boolean;
  minRating?: number | null;
  maxRating?: number | null;
  /** Thousandths (`3230` = 3.23); `0` means no bound. */
  minAlternativeRating?: number | null;
  /** Thousandths (`3230` = 3.23); `0` means no bound. */
  maxAlternativeRating?: number | null;
  /** Player slots. */
  maxParticipants: number;
  participants?: TournamentParticipant[];
  admins?: TournamentAdministrator[];
  /** Action available to the current user. */
  userActionStatus?: OpenUnion<"CANCEL" | "ACCEPT" | "LEAVE" | "JOIN"> | null;
  communityId?: number | null;
  communityName?: string | null;
  chat?: Record<string, unknown> | null;
}

export type TrainingFormat = OpenUnion<"group" | "single">;

/** A participant of a training. */
export interface TrainingParticipant {
  id: number;
  userId: number;
  role: OpenUnion<"participant" | "waitlist">;
  firstName?: string | null;
  lastName?: string | null;
  photoLink?: string | null;
  type?: UserType | null;
  isPaid: boolean;
  paymentMethod: OpenUnion<
    "card" | "cash" | "wallet" | "transfer" | "crypto" | "pado" | "mixed" | "other"
  > | null;
  notes?: string | null;
}

/** Item of `GET /training/typed` (`TrainingListItemDto`). */
export interface Training {
  id: number;
  /** `null` when created without a name. */
  name: string | null;
  photo?: string;
  startDate: DateString;
  timeFrom: TimeString;
  durationMinutes: number;
  visibility: TrainingVisibility;
  coach?: { id: number; name: string; photo_link?: string } | null;
  clubName?: string;
  location?: Partial<Location> | null;
  timezone?: string;
  community?: {
    id: number;
    name: string;
    isPaymentAvailable: boolean;
    playersCount: number;
  } | null;
  mandatoryPhoneNumberVerification: boolean;
  places: number;
  bookedPlaces: number;
  waitlistCount: number;
  cost: number;
  costPerParticipant: number;
  isPaymentRequired: boolean;
  isFeatured: boolean;
  requirePadoPayment: boolean;
  status: OpenUnion<"created" | "cancelled">;
  format: TrainingFormat;
  level: TrainingLevel;
  recurringTemplateId?: number | null;
  isRecurrenceException?: boolean;
  visibleBeforeStartHours?: number | null;
  registrationOpensBeforeHours?: number | null;
  isVisible?: boolean;
  isRegistrationOpen?: boolean;
  /** Empty without a token. */
  participants: TrainingParticipant[];
  userActionStatus?: OpenUnion<"join" | "leave" | "join_waitlist" | "leave_waitlist"> | null;
  user_status?: OpenUnion<"participant" | "waitlist"> | null;
  admin_status?: OpenUnion<"main" | "secondary"> | null;
  paymentObj?: PaymentObj | null;
}

export type OpenMatchTypedType = OpenUnion<
  "home_screen" | "invited" | "communities_upcoming" | "communities_past"
>;

/**
 * `GET /open-match/typed`. `communityIds` is sent as a JSON array of strings;
 * `compositeClubId` uses repeated keys.
 */
export interface OpenMatchTypedParams {
  type: OpenMatchTypedType;
  userId?: number;
  communityIds?: number[];
  limit?: number;
  dateFrom?: DateString;
  dateTo?: DateString;
  city?: string;
  country?: string;
  cityId?: number;
  countryId?: number;
  /** `int-<id>` or `ext-<id>`. */
  compositeClubId?: string[];
}

/** `GET /training/typed`. `compositeClubId` and `languages` use repeated keys. */
export interface TrainingTypedParams extends PaginationParams {
  type: OpenUnion<"home">;
  /** User whose profile is viewed. */
  userId: number;
  dateFrom?: DateString;
  dateTo?: DateString;
  coachId?: number;
  /** Required when `type` is `community`. */
  communityId?: number;
  cityId?: number;
  countryId?: number;
  /** `int-<id>` or `ext-<id>`. */
  compositeClubId?: string[];
  /** What `communityId` refers to. */
  entityType?: OpenUnion<"COMMUNITY" | "INTERNAL_CLUB">;
  format?: TrainingFormat;
  level?: TrainingLevel;
  /** Language codes; matches trainings with any of them. */
  languages?: string[];
  /** Only trainings with free places. */
  onlyAvailable?: boolean;
  isFeatured?: boolean;
}

// ---- Auth ------------------------------------------------------------------

export interface PadoTokens {
  accessToken?: string;
  refreshToken?: string;
}

/**
 * Response of `POST /auth/update-tokens`.
 * TODO: response shape not confirmed.
 */
export interface UpdateTokensResponse {
  accessToken?: string;
  refreshToken?: string;
  [key: string]: unknown;
}
