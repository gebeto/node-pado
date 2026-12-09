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
  ratingScale: string | null;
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
}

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
