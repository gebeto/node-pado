import type {
  Gender,
  ISODateString,
  DateString,
  Location,
  LocationCountry,
  OpenUnion,
  PaginationParams,
  PlayerLevel,
  RatingObj,
  UserSearchType,
} from "./common.ts";
import type { PadoTokens } from "./misc.ts";

/** `real` (registered), `temporary` (created by a community admin) or `placeholder` (tournament slot filler). */
export type UserType = OpenUnion<"real" | "temporary" | "placeholder">;
export type UserRole = OpenUnion<"user" | "coach" | "employee" | "admin" | "admin_operator">;
export type PlayingHand = OpenUnion<"Right" | "Left">;
export type CourtPosition = OpenUnion<"Left" | "Right" | "Both">;

/**
 * User profile without follower fields — the `user` of login / registration
 * and the response of `PUT /v2/users`. Name and phone are `null` on a freshly
 * registered account.
 */
export interface UserProfile {
  id: number;
  uuid: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  role: UserRole;
  type: UserType;
  gender: Gender | null;
  age: number | null;
  dateOfBirth: DateString | null;
  height: number | null;
  description: string | null;
  photo_link: string | null;
  plays: PlayingHand | null;
  courtPosition: CourtPosition | null;
  playerLevel: string | null;

  rating: number;
  ratingPzp: number;
  alternativeRating: number;
  ratingObj: RatingObj;
  ratingScale: RatingScale | null;
  isRatingUpdated: boolean;
  worldPosition: number;
  countryPosition: number;

  location: Location;
  nationalityCountry: LocationCountry | null;
  clubId: number | null;
  license: string | null;

  telegram: string | null;
  instagram: string | null;
  whatsapp: string | null;
  klubyLink: string | null;
  rankedinLink: string | null;

  isPro: boolean;
  isMobilePhoneVerified: boolean;
  isTelegramConnected: boolean;
  emailNotificationsEnabled: boolean;
  notificationLanguage: string | null;

  isDeleted: boolean;
  deletedAt: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Full user profile — `GET /v2/users/:id`. */
export interface User extends UserProfile {
  isFollow: boolean;
  followersCount: number;
  followingCount: number;
}

/**
 * Flat user row — response of `PUT /users/rating`. Location is given as
 * `country` / `city` names and ids instead of a nested `location`.
 */
export interface UserRecord {
  id: number;
  uuid: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  role: UserRole;
  type: UserType;
  gender: Gender | null;
  age: number | null;
  dateOfBirth: DateString | null;
  height: number | null;
  description: string | null;
  photo_link: string | null;
  plays: PlayingHand | null;
  courtPosition: CourtPosition | null;
  playerLevel: string | null;

  rating: number;
  ratingPzp: number;
  alternativeRating: number;
  ratingObj: RatingObj;
  ratingScale: RatingScale | null;
  isRatingUpdated: boolean;
  worldPosition: number;
  countryPosition: number;

  country: string | null;
  countryId: number | null;
  city: string | null;
  cityId: number | null;
  nationalityCountryId: number | null;
  nationalityCountry: LocationCountry | null;
  clubId: number | null;
  license: string | null;

  telegram: string | null;
  telegramChatId: string | null;
  instagram: string | null;
  whatsapp: string | null;
  klubyLink: string | null;
  rankedinLink: string | null;

  isPro: boolean;
  isMobilePhoneVerified: boolean;
  emailNotificationsEnabled: boolean;
  notificationLanguage: string | null;

  isDeleted: boolean;
  deletedAt: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Item of the players leaderboard — `GET /v2/users`. */
export interface UserListItem {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  photo_link: string | null;
  rank: number;
  rating: number;
  alternativeRating: number;
  ratingObj: RatingObj;
  isRatingUpdated: boolean;
  isDeleted: boolean;
  isMobilePhoneVerified: boolean;
  isTelegramConnected: boolean;
  location: Location;
  nationalityCountry: LocationCountry | null;
  nationalityCountryId: number | null;
}

/** Compact user embedded into community admins/players. */
export interface UserSummary {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  photoLink: string | null;
  gender: Gender | null;
  age: number | null;
  height: number | null;
  rating: number;
  alternativeRating: number;
  type: UserType;
  isDeleted: boolean;
  telegram: string | null;
  instagram: string | null;
  whatsapp: string | null;
}

export interface ListUsersParams extends PaginationParams {
  countryId?: number;
  cityId?: number;
  /** Country name; sent only when non-empty. */
  country?: string;
  /** City name; sent only when non-empty. */
  city?: string;
  /** Free-text search; sent only when non-empty. */
  search?: string;
}

// ---- Account -----------------------------------------------------------------------------------------------

export type RatingScale = OpenUnion<"ELO">;

/** Body of `POST /v2/auth/login`. */
export interface LoginBody {
  email: string;
  password: string;
}

/** Body of `POST /v2/auth/registration`. */
export interface RegistrationBody {
  email: string;
  password: string;
}

/**
 * Response of login / registration. The refresh token is not in the body: it
 * is set as an HttpOnly `refreshToken` cookie.
 */
export interface AuthSessionResponse {
  access_token: string;
  user: UserProfile;
}

/**
 * What `auth.login()` / `auth.register()` resolve to: the raw response body
 * plus `tokens`, a client-derived field (not sent by the API) holding the
 * access token and the refresh token (body or `Set-Cookie`). Pass it to
 * `new TokenSession(result.tokens)`.
 */
export type AuthSessionResult = AuthSessionResponse & { tokens: PadoTokens };

/** Response of `POST /sms/check-verification-code`. */
export interface SmsVerificationResult {
  message: string;
  phoneNumber: string;
}

/** Response of `PUT /users/rating-scale`. */
export interface RatingScaleResponse {
  ratingScale: RatingScale;
}

/** Body of `PUT /v2/users` (`UpdateProfileDto`) — any subset of profile fields. */
export interface UpdateProfileBody {
  firstName?: string;
  lastName?: string;
  phone?: string;
  rating?: number;
  /** Polish Padel Federation rating. */
  ratingPzp?: number;
  klubyLink?: string | null;
  rankedinLink?: string | null;
  email?: string;
  country?: string;
  /** `null` clears it. */
  nationalityCountryId?: number | null;
  countryId?: number;
  city?: string;
  stateId?: number;
  cityId?: number;
  plays?: PlayingHand;
  playerLevel?: PlayerLevel | null;
  license?: string | null;
  courtPosition?: CourtPosition;
  age?: number;
  /** Centimeters. */
  height?: number;
  telegram?: string;
  instagram?: string;
  whatsapp?: string;
  dateOfBirth?: DateString;
  gender?: Gender;
  /** Firebase Cloud Messaging token. */
  fcmToken?: string;
  description?: string | null;
}

/** Query of `PUT /v2/users`. */
export interface UpdateProfileParams {
  /** Sent as `user_id`. Another user's id needs an admin role. */
  userId?: number;
}

export interface UserSearchParams {
  /** Sent as `tournament_id`; waitlist players are prepended to `suggested_users`. */
  tournamentId?: number;
  /** Sent as `community_id`; suggestions become community members and followed users. */
  communityId?: number;
  /** What the search is for; the server applies per-context "who can be added" rules. */
  type?: UserSearchType;
  /** Open match or tournament id, with `type` `open_match` or `tournament`. */
  id?: number;
  /** Restrict to a gender, e.g. for a mixed tournament. */
  gender?: Gender;
  page?: number;
  limit?: number;
}

/** TODO: response shape not confirmed. */
export type UserSearchItem = Record<string, unknown>;

/** `GET /v2/users/search`. */
export interface UserSearchResponse {
  search_result: UserSearchItem[];
  suggested_users?: UserSearchItem[];
}

export interface SmsVerificationParams {
  phone?: string;
}

export type OAuthProvider = "google" | "apple";

export interface RegisterDeviceBody {
  /** FCM push token. */
  token: string;
}

/** Role of a club employee. */
export type EmployeeRole = OpenUnion<
  "manager" | "staff" | "coach" | "tournaments_administrator"
>;

/** A role the user holds at an internal club. */
export interface RoleGrant {
  entityType: string;
  entityId: number;
  entityName: string;
  role: EmployeeRole;
  /** Every permission the role grants at the club. */
  permissions: string[];
}

/**
 * Response of `GET /v2/auth/me` (`MeResponseDto`). Not confirmed live; typed
 * after the server's OpenAPI description.
 */
export interface MeResponse {
  id: number;
  uuid: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  phone?: string | null;
  rating: number;
  /** Thousandths (`3230` = 3.23). */
  alternativeRating: number | null;
  ratingPzp: number;
  klubyLink: string;
  rankedinLink?: string | null;
  ratingObj?: RatingObj | null;
  isMobilePhoneVerified: boolean;
  /** Onboarding rating step done. */
  isRatingUpdated: boolean;
  photo_link?: string | null;
  role: UserRole;
  employee_role?: EmployeeRole | null;
  nationalityCountryId?: number | null;
  nationalityCountry?: LocationCountry | null;
  stateId?: number | null;
  plays?: PlayingHand | null;
  playerLevel?: PlayerLevel | null;
  license?: string | null;
  courtPosition?: CourtPosition | null;
  age?: number | null;
  height?: number | null;
  gender?: Gender | null;
  telegram?: string | null;
  instagram?: string | null;
  whatsapp?: string | null;
  countryPosition: number;
  worldPosition: number;
  notes: string;
  status?: string | null;
  instagramCommunity?: string | null;
  telegramCommunity?: string | null;
  racket?: boolean | null;
  description?: string | null;
  isPro: boolean;
  type: UserType;
  /** `null`: derived from the user's country. */
  notificationLanguage?: OpenUnion<"en" | "uk" | "pl" | "ru"> | null;
  /** `null` until the user chooses. */
  ratingScale: RatingScale | null;
  isDeleted?: boolean;
  coachId?: number | null;
  internalClubId?: number | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  location?: Partial<Location> | null;
  followersCount?: number;
  followingCount?: number;
  isFollow?: boolean;
  isTelegramConnected: boolean;
  recapYear?: number | null;
  rank?: number;
  rolesObj: { roles: RoleGrant[] };
  platformPermissions: OpenUnion<"INTERNAL_ANALYTICS_VIEW">[];
}

/** Decoded payload of the access/refresh JWT. */
export interface JwtPayload {
  /** User id. */
  sub: number;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}
