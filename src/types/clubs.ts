import type {
  Coordinates,
  CourtType,
  Currency,
  EntityStatus,
  Enrollment,
  ISODateString,
  OpenUnion,
  SocialLink,
  Sport,
  TimeString,
  WorkingHours,
} from "./common.ts";

export type ClubSource = OpenUnion<"kluby" | "playtomic" | "unknown">;
export type BookingSystem = OpenUnion<
  "internal" | "external" | "Kluby" | "Playtomic" | "playtomic" | "Other"
>;
export type CourtDesign = OpenUnion<"CLASSIC" | "PANORAMIC">;
export type SurfaceColor = OpenUnion<
  "BLUE" | "GREEN" | "BLACK" | "PINK" | "PURPLE" | "RED"
>;
export type PriceTier = OpenUnion<"tier1" | "tier2">;
export type FeePayer = OpenUnion<"CLUB">;
/** Value of a club's `facilities` list. */
export type ClubFacilityType = OpenUnion<
  | "cafe"
  | "coaches"
  | "dressing_rooms"
  | "equipment_rental"
  | "parking"
  | "relax_zone"
  | "restrooms"
  | "showers"
  | "sports_shop"
  | "tournaments"
>;

export interface CourtPhoto {
  url: string;
  sortOrder: number;
  isGeneralPlan: boolean;
}

export interface Court {
  id: number;
  clubId: number;
  courtNumber: number | null;
  courtName: string;
  courtType: CourtType;
  enrollment: Enrollment | null;
  sport: Sport;
  status: EntityStatus;
  surfaceType: string | null;
  surfaceColor?: SurfaceColor | null;
  courtDesign?: CourtDesign | null;
  brand: string | null;
  ceiling: string | null;
  ceilingHeight?: number | null;
  lighting: string | null;
  runOff: string | null;
  photos: string[];
  photoItems?: CourtPhoto[];
  parserName?: string | null;
  priceTier?: PriceTier;
  shellyDeviceId?: string | null;
  createdAt?: ISODateString;
  updatedAt?: ISODateString;
}

export interface PriceSlot {
  id: number;
  sport: Sport;
  priceTier: PriceTier;
  /** Capitalized day names, e.g. `Monday`. */
  days: string[];
  startTime: TimeString;
  endTime: TimeString;
  singleIndoor: number;
  singleOutdoor: number;
  singleCovered: number;
  doubleIndoor: number;
  doubleOutdoor: number;
  doubleCovered: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface ClubRules {
  id: number;
  isPublic: boolean;
  calendarViewDays: number;
  defaultBookingDuration: number;
  slotDuration: number[];
  enable30minSlots: boolean;
  earliestSlotRule: OpenUnion<"NEXT_HOUR" | "NEXT_HOUR_PLUS_1">;
  freeCancellation: number;
  trainerBookingMinHours: number;
  courtBookingMinGapEnabled: boolean;
  coachAdminBookingEnabled: boolean;
  coachBlockTimeEnabled: boolean;
  isAssistantEnabled: boolean;
  isUserChatAvailable: boolean;
  isInvoiceAvailable: boolean;
  isSplitPaymentAvailable: boolean;
  isWalletEnabled: boolean;
  isWalletOverdraftEnabled: boolean;
  isWalletRefundEnabled: boolean;
  fiscalReceiptEnabled: boolean;
  manualPhoneVerificationEnabled: boolean;
  marketingConsentEnabled: boolean;
  multisportDiscountEnabled: boolean;
  multisportDiscountType: string | null;
  multisportDiscountValue: number | null;
  paymentTransactionDescription: string;
  termsConditionsLink: string | null;
  taxSettings: unknown | null;
  vatRate: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Fields shared by internal and external clubs in `GET /unified-clubs`. */
interface ClubBase {
  id: number;
  /** `int-<id>` or `ext-<id>`. */
  compositeId: string;
  name: string;
  description: string | null;
  city: string;
  cityId: number;
  country: string;
  countryId: number;
  stateId: number | null;
  coordinates: Coordinates;
  timezone: string;
  currency: Currency;
  courts: Court[];
  workingHours: WorkingHours[] | null;
  facilities: ClubFacilityType[] | null;
  gallery: string[];
  photo_link: string | null;
  logo_link: string | null;
  telephone: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
  communityLink: string | null;
  communitySocialLinks: SocialLink[] | null;
  isActive: boolean;
  isUnderConstruction: boolean;
  isPaymentAvailable: boolean;
  agentFeePayer: FeePayer;
  taxId: string | null;
  taxSettings: unknown | null;
  averageRating: number;
  reviewsCount: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Club managed inside Pado (bookable in-app). */
export interface InternalClub extends ClubBase {
  type: "internal";
  clubName: string;
  /** Primary sport of the club. */
  community: Sport;
  streetAddress: string;
  postalCode: string | null;
  isFeatured: boolean;
  createdBy: number | null;
  rules: ClubRules;
  priceSlots: PriceSlot[];
  receptionWorkingHours: WorkingHours[] | null;
}

/** Club imported from an external source / booking system. */
export interface ExternalClub extends ClubBase {
  type: "external";
  name: string;
  address: string | null;
  numberCourts: number;
  source: ClubSource;
  externalId: string | null;
  parserName: string | null;
  bookingSystem: BookingSystem | null;
  bookingUrl: string | null;
  status: EntityStatus;
}

/** Item of `GET /unified-clubs` — discriminate on `type`. */
export type Club = InternalClub | ExternalClub;

export interface ListClubsParams {
  countryIds?: number[];
  cityIds?: number[];
}

/** Club embedded in tournaments (external club record). */
export interface TournamentClub {
  id: number;
  name: string;
  type: OpenUnion<"external" | "internal">;
  compositeId: string;
  description: string | null;
  address: string;
  city: string;
  cityId: number;
  country: string;
  countryId: number;
  stateId: number | null;
  coordinates: Coordinates;
  timezone: string;
  numberCourts: number;
  workingHours: WorkingHours[];
  facilities: ClubFacilityType[];
  gallery: string[];
  photo_link: string | null;
  logo_link: string | null;
  telephone: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
  communityLink: string | null;
  communitySocialLinks: SocialLink[] | null;
  bookingSystem: BookingSystem | null;
  bookingUrl: string | null;
  source: ClubSource;
  externalId: string | null;
  parserName: string | null;
  status: EntityStatus;
  isActive: boolean;
  isUnderConstruction: boolean;
  isPaymentAvailable: boolean;
  agentFeePayer: FeePayer;
  taxId: string | null;
  taxSettings: unknown | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface ClubLocationState {
  id: number;
  name: string;
  cities: { id: number; name: string }[];
}

/** Item of `GET /v2/unified-clubs/locations`. */
export interface ClubLocation {
  country: string;
  cities: string[];
  states?: ClubLocationState[];
}

// ---- Club catalog & reviews ------------------------------------------------
// Response shapes below are placeholders unless noted.

/** Filters of `GET /v2/unified-clubs`, `/unified-clubs/price-grid` and `/unified-clubs/map`. Arrays use repeated keys. */
export interface UnifiedClubsParams {
  /** Country names. */
  countries?: string[];
  /** City names. */
  cities?: string[];
  countryIds?: number[];
  cityIds?: number[];
  courtType?: CourtType;
  lang?: string;
  page?: number;
  /** Server page size caps at 100. */
  limit?: number;
}

/** TODO: response shape not confirmed. */
export type ClubMapItem = Record<string, unknown>;

/** Item of `GET /unified-clubs/price-grid`. Only `compositeId` is known. */
export type PriceGridItem = { compositeId: string } & Record<string, unknown>;

/** TODO: response shape not confirmed. */
export type ClubFacility = Record<string, unknown>;

/** `GET /clubs/:id` — external club detail. TODO: response shape not confirmed. */
export type ExternalClubDetails = Record<string, unknown>;

/** TODO: response shape not confirmed. */
export type InternalClubDetails = Record<string, unknown>;

/** TODO: response shape not confirmed. */
export type InternalClubSport = Record<string, unknown>;

/** `GET /internal-clubs` params. Accepted keys are not confirmed. */
export type InternalClubsParams = Record<
  string,
  string | number | boolean | undefined
>;

/** `GET /internal-clubs/:id/marketing-consent`. Only `granted` is known (same as the PATCH body). */
export type MarketingConsent = { granted?: boolean } & Record<string, unknown>;

/** TODO: response shape not confirmed. */
export type ClubReview = Record<string, unknown>;

/** `GET /unified-clubs/:compositeId/reviews` params. Accepted keys are not confirmed. */
export type ReviewListParams = { page?: number; limit?: number } & Record<
  string,
  string | number | boolean | undefined
>;

/** Body of review create / update. Field names not confirmed. */
export type ReviewBody = { rating?: number; text?: string } & Record<
  string,
  unknown
>;
