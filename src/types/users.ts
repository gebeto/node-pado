import type {
  Gender,
  ISODateString,
  DateString,
  Location,
  LocationCountry,
  OpenUnion,
  PaginationParams,
  RatingObj,
} from "./common.ts";

export type UserType = OpenUnion<"real">;
export type UserRole = OpenUnion<"user" | "admin">;
export type PlayingHand = OpenUnion<"Right" | "Left">;
export type CourtPosition = OpenUnion<"Left" | "Right" | "Both">;

/** Full user profile — `GET /v2/users/:id`. */
export interface User {
  id: number;
  uuid: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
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
  isFollow: boolean;
  followersCount: number;
  followingCount: number;
  isMobilePhoneVerified: boolean;
  isTelegramConnected: boolean;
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

// ---- Account (web bundle) -------------------------------------------------

export type RatingScale = OpenUnion<"ELO">;

/** Body of `POST /v2/auth/login`. Field names are a guess (built in another web chunk). */
export type LoginBody = { email?: string; password?: string } & Record<
  string,
  unknown
>;

/** Body of `POST /v2/auth/registration`. Field names are a guess. */
export type RegistrationBody = {
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
} & Record<string, unknown>;

/**
 * Response of login / registration.
 * **Guess**: the web app stores a user plus an access token, but no response was captured.
 */
export interface AuthSessionResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: User;
  [key: string]: unknown;
}

/** Body of `PUT /v2/users` — any subset of profile fields. */
export type UpdateProfileBody = Partial<
  Pick<
    User,
    | "firstName"
    | "lastName"
    | "gender"
    | "dateOfBirth"
    | "height"
    | "description"
    | "plays"
    | "courtPosition"
    | "telegram"
    | "instagram"
    | "whatsapp"
  >
> &
  Record<string, unknown>;

export interface UserSearchParams {
  /** Sent as `tournament_id`. */
  tournamentId?: number;
  page?: number;
  limit?: number;
}

/** TODO: shape unknown — seen only in web bundle, no capture. */
export type UserSearchItem = Record<string, unknown>;

/** `GET /v2/users/search`. */
export interface UserSearchResponse {
  search_result: UserSearchItem[];
}

export interface SmsVerificationParams {
  phone?: string;
}

export type OAuthProvider = "google" | "apple";

export interface RegisterDeviceBody {
  /** FCM push token. */
  token: string;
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
