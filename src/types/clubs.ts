import type {
  Coordinates,
  CourtType,
  Currency,
  EntityStatus,
  Enrollment,
  ISODateString,
  OpenUnion,
  Paginated,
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

/** `GET /unified-clubs` filters. Arrays are comma-joined. */
export interface ListClubsParams {
  countryIds?: number[];
  cityIds?: number[];
  /** Country names. */
  countries?: string[];
  /** City names. */
  cities?: string[];
  courtType?: CourtType;
  lang?: string;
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

/** Item of `GET /unified-clubs/map` (`UnifiedClubMapItemDto`). */
export interface ClubMapItem {
  /** Id within the club's own table. */
  id: number;
  /** `int-<id>` or `ext-<id>`. */
  compositeId: string;
  clubName: string;
  /** `null` when the club has no stored coordinates. */
  coordinates: { lat: number; lng: number } | null;
  photoLink: string | null;
  logoLink: string | null;
  website: string | null;
  address: string | null;
  country: string | null;
  city: string | null;
  isUnderConstruction: boolean;
  /** Active courts only, here and in the per-type counts. */
  courtsCount: number;
  indoorCourtsCount: number;
  outdoorCourtsCount: number;
  coveredCourtsCount: number;
  /** `0` when the club has no reviews yet. */
  averageRating: number;
  reviewsCount: number;
}

/** Price slot of an internal club in the price grid (`UnifiedPriceSlotItemDto`). */
export interface InternalPriceGridSlot {
  /** Capitalized day names, e.g. `Monday`. */
  days: string[];
  startTime: TimeString;
  endTime: TimeString;
  sport: Sport;
  doubleIndoor: number | null;
  doubleOutdoor: number | null;
  singleIndoor: number | null;
  singleOutdoor: number | null;
  doubleCovered: number | null;
  singleCovered: number | null;
}

/** Price slot of an external club in the price grid (`UnifiedExternalPriceSlotItemDto`). */
export interface ExternalPriceGridSlot {
  days: string[];
  startTime: TimeString;
  endTime: TimeString;
  sport: Sport;
  /** Price of a court of this `courtType` / `enrollment` in this time window. */
  price: number;
  courtType: CourtType;
  enrollment: Enrollment;
}

/** Item of `GET /unified-clubs/price-grid` (`UnifiedClubPriceGridItemDto`). */
export interface PriceGridItem {
  /** `int-<id>` or `ext-<id>`. */
  compositeId: string;
  clubName: string;
  city: string;
  country: string;
  /** Currency code prices are shown in. */
  currency: string;
  currencyObj?: Currency;
  clubType: OpenUnion<"internal" | "external">;
  /** Internal clubs use the four-column shape, external clubs one price per court type. */
  priceSlots: (InternalPriceGridSlot | ExternalPriceGridSlot)[];
}

/** TODO: response shape not confirmed. */
export type ClubFacility = Record<string, unknown>;

/** `GET /clubs/:id` — external club detail. TODO: response shape not confirmed. */
export type ExternalClubDetails = Record<string, unknown>;

/** TODO: response shape not confirmed. */
export type InternalClubDetails = Record<string, unknown>;

/** `GET /internal-clubs/:id/sports` — sports of the club, derived from its courts. */
export interface InternalClubSports {
  sports: Sport[];
}

/** `GET /internal-clubs` filters. Arrays use repeated keys. */
export interface InternalClubsParams {
  /** Country names. */
  countries?: string[];
  /** City names. */
  cities?: string[];
  countryIds?: number[];
  cityIds?: number[];
  courtType?: CourtType;
}

/** `GET /clubs` filters. Arrays use repeated keys. */
export interface ExternalClubsParams {
  lang?: string;
  /** Country names. */
  countries?: string[];
  /** City names. */
  cities?: string[];
  countryIds?: number[];
  cityIds?: number[];
}

/** `GET /internal-clubs/:id/marketing-consent`. */
export interface MarketingConsent {
  /** Whether the user consents to marketing from this club now. */
  granted: boolean;
  /** Whether the user still has to be asked: the club collects consent and the user never granted it. */
  shouldAsk: boolean;
}

/** Per-criterion scores of a club review, each typically 1–5. */
export interface ClubReviewRatings {
  courts: number;
  staff: number;
  lockerRooms: number;
  /** Price / quality. */
  value: number;
  access: number;
}

/** Author of a club review. */
export interface ClubReviewUser {
  id: number;
  firstName?: string;
  lastName?: string;
  photo_link?: string;
}

/** A club review (`ClubReviewResponseDto`). */
export interface ClubReview {
  id: number;
  /** Composite id of the reviewed club. */
  compositeId: string;
  text: string;
  /** Average of the five criteria. */
  rating: number;
  ratings: ClubReviewRatings;
  createdAt: ISODateString;
  /** Equals `createdAt` unless the review was edited. */
  updatedAt: ISODateString;
  /** `true` when the review belongs to the caller. */
  isOwn: boolean;
  user: ClubReviewUser;
}

/** `GET /unified-clubs/:compositeId/reviews` (`PaginatedClubReviewsResponseDto`). */
export interface ClubReviewsPage extends Paginated<ClubReview> {
  averageRating: number;
  reviewsCount: number;
  /** Average per criterion over every review of the club. */
  averageRatings: ClubReviewRatings;
  /** The caller's own review, on any page. Absent when anonymous or not reviewed yet. */
  myReview?: ClubReview | null;
}

/** `GET /unified-clubs/:compositeId/reviews` params. */
export interface ReviewListParams {
  page?: number;
  limit?: number;
}

/** Body of review create / update (`CreateClubReviewDto` / `UpdateClubReviewDto`). */
export interface ReviewBody {
  text: string;
  /** The overall rating is the average of these. */
  ratings: ClubReviewRatings;
}
