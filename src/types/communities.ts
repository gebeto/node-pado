import type {
  Currency,
  EntityType,
  ISODateString,
  MembershipStatus,
  OpenUnion,
  PaginationParams,
  TimeString,
} from "./common.ts";
import type { UserSummary } from "./users.ts";
import type { TournamentBase } from "./tournaments.ts";

/** `type` values accepted by `GET /communities/typed`. */
export type CommunityTypedType = OpenUnion<"all" | "my" | "admin" | "trending">;

export interface CommunityTypedParams {
  type: CommunityTypedType;
  entityTypes?: EntityType[];
  countryIds?: number[];
  cityIds?: number[];
  limit?: number;
}

export interface CommunityRules {
  currencyId: number;
  currency: Currency;
  calendarFrom: TimeString | null;
  calendarTo: TimeString | null;
  isChatEnabled: boolean;
  isInvoiceAvailable: boolean;
  isSplitPaymentAvailable: boolean;
  isWalletEnabled: boolean;
  isWalletRefundEnabled: boolean;
  fiscalReceiptEnabled: boolean;
  mandatoryPhoneNumberVerification: boolean;
  manualPhoneVerificationEnabled: boolean;
  paymentTransactionDescription: string;
  termsConditionsLink: string | null;
  vatRate: number;
}

export interface CommunityAdmin {
  id: number;
  role: OpenUnion<"owner" | "admin">;
  user: UserSummary;
}

/** Community membership record — `GET /communities/:id/players`. */
export interface CommunityPlayer {
  id: number;
  user: UserSummary;
  rank: number;
  racePoints: number;
  tournamentsPlayed?: number;
  tournamentWins: number;
  lastTournamentDate?: ISODateString;
  balance: number;
  canEditRating: boolean;
  age: number | null;
  status: string | null;
  notes: string | null;
  racket: string | null;
  instagramCommunity: string | null;
  telegramCommunity: string | null;
  joinedAt: ISODateString;
}

export interface CommunityChat {
  id: number;
  entityId: number;
  entityName: string;
  entityType: EntityType;
  unreadCount: number;
}

export interface CommunityPaymentAccount {
  id: number;
  label: string | null;
  submerchantCode: string;
  isActive: boolean;
}

/** Community list item — `GET /communities/typed`. */
export interface Community {
  id: number;
  name: string;
  description: string | null;
  entityType: EntityType;
  city: string;
  cityId: number;
  country: string;
  countryId: number;
  photo_link: string | null;
  logo_link: string | null;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
  website: string | null;
  socialMedia: unknown | null;
  club_info: unknown | null;

  isPrivate: boolean;
  isFeatured: boolean;
  featuredUntil: ISODateString | null;
  isOfficialCoachCommunity: boolean;
  isCurrentUserPlayer: boolean;
  membershipStatus: MembershipStatus;

  isPaymentAvailable: boolean;
  isSplitPaymentAvailable: boolean;
  paymentProvider: OpenUnion<"monobank"> | null;
  submerchantCode: string | null;
  agentFeePercent: number | null;
  rules: CommunityRules | null;

  administrators: CommunityAdmin[];
  adminsCount: number;
  players: CommunityPlayer[];
  playersCount: number;
  bannedPlayers: unknown[];
  coachesCount: number;
  tournaments: TournamentBase[];
  tournamentsCount: number;
  trainingsCount: number;
  averageRating: number;
  averageAlternativeRating: number;
  totalRating: number;
  chat?: CommunityChat | null;
  createdAt: ISODateString;
}

/** Community details — `GET /v2/communities/:id`. */
export interface CommunityDetails extends Community {
  chat: CommunityChat | null;
  paymentAccounts: CommunityPaymentAccount[];
}

export interface CommunityPlayersParams extends PaginationParams {
  ratingType?: OpenUnion<"race">;
}

export interface CommunityNotificationSettings {
  enabled: boolean;
}

/** TODO: response shape not confirmed (only empty results seen). */
export type CommunityRace = Record<string, unknown>;
