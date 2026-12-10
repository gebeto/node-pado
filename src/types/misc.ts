import type {
  AppChannel,
  Currency,
  EntityType,
  ISODateString,
  Location,
  OpenUnion,
  Paginated,
  PaginationParams,
  PlayerLevel,
} from "./common.ts";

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

/** Value of `Coach.levels` (capitalized, unlike `PlayerLevel`). */
export type CoachLevel = OpenUnion<"Beginner" | "Intermediate" | "Advanced" | "Kids">;
/** Value of `Coach.format`. */
export type CoachFormat = OpenUnion<"individual" | "group" | "matchplay">;

export interface CoachServicePricing {
  id: number;
  serviceName: string;
  type: OpenUnion<"default" | "split">;
  price: number;
  fee: number | null;
  feeType: string | null;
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
  workingHours: unknown | null;
  phone: string | null;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
}

export interface ListCoachesParams {
  countryId?: number;
  cityId?: number;
  rating?: number;
  limit?: number;
  sorting?: OpenUnion<"rating">;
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
  rating?: number;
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
  onlyAvailable?: boolean;
}

/** TODO: response shape not confirmed. */
export type CoachAvailability = Record<string, unknown>;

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
  playerLevels: PlayerLevel[] | null;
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

export interface CampsTypedParams extends PaginationParams {
  type: OpenUnion<"all">;
  countryId?: number;
  cityId?: number;
  isFeatured?: boolean;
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

// ---- Wallets ---------------------------------------------------------------

/** `GET /wallets`. */
export interface Wallet {
  id: number;
  userId: number;
  communityId: number | null;
  internalClubId: number | null;
  currencyId: number;
  currency: Currency;
  balance: number;
  paymentMethod: OpenUnion<"card">;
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

export interface UnreadCount {
  total: number;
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

/** TODO: response shape not confirmed (only empty results seen). */
export type AssistantConversation = Record<string, unknown>;

export interface AssistantParams {
  channel?: AppChannel;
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

/** TODO: response shape not confirmed (only empty results seen). */
export type Booking = Record<string, unknown>;
/** TODO: response shape not confirmed (only empty results seen). */
export type OpenMatch = Record<string, unknown>;
/** TODO: response shape not confirmed (only empty results seen). */
export type Training = Record<string, unknown>;

export type OpenMatchTypedType = OpenUnion<
  "home_screen" | "invited" | "communities_upcoming" | "communities_past"
>;

export interface OpenMatchTypedParams {
  type: OpenMatchTypedType;
  userId?: number;
  communityIds?: number[];
  limit?: number;
}

export interface TrainingTypedParams extends PaginationParams {
  type: OpenUnion<"home">;
  userId?: number;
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
