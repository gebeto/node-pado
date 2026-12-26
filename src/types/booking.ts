/**
 * Court booking: slots, bookings, payments, equipment.
 *
 * Shapes follow the server's OpenAPI description (`pado.yaml`). `Booking`
 * stays a placeholder: the description's `BookingEntity` has no properties.
 */
import type {
  CourtType,
  Currency,
  DateString,
  Enrollment,
  EntityStatus,
  ISODateString,
  Location,
  OpenUnion,
  RefundStatus,
  Sport,
  TimeString,
  WorkingHours,
} from "./common.ts";
import type { UserType } from "./users.ts";
import type { TournamentFormat, PaymentObj, PersonalDiscount } from "./tournaments.ts";

/** `GET /slots/available`. `clubIds` uses repeated keys. */
export interface AvailableSlotsParams {
  clubIds?: number[];
  /** `YYYY-MM-DD`. */
  date?: string;
  /** Minutes, typically 30–180. */
  duration?: number;
  /** `HH:MM`. */
  timeFrom?: string;
  /** `HH:MM`; `00:00` means end of day. */
  timeTo?: string;
  courtType?: CourtType;
  enrollment?: Enrollment;
  country?: string;
  city?: string;
  countryId?: number;
  cityId?: number;
  numberOfCourts?: number;
  /** Defaults to `padel` server-side. */
  sport?: Sport;
}

/** `GET /v2/slots/available`. Pass `clubIds`, or a country and city (ids win over names). */
export interface AvailableSlotsV2Params {
  /** Local date-time in the club timezone, `YYYY-MM-DDTHH:MM`. */
  dateFrom: string;
  /** Inclusive, same format as `dateFrom`. */
  dateTo: string;
  clubIds?: number[];
  duration?: number;
  courtType?: CourtType;
  enrollment?: Enrollment;
  /** Defaults to `padel` server-side. */
  sport?: Sport;
  countryId?: number;
  cityId?: number;
  /** Ignored when `countryId` is given. */
  country?: string;
  /** Ignored when `cityId` is given. */
  city?: string;
  numberOfCourts?: number;
}

/** A free slot of a court (`SlotOutputDto`). */
export interface Slot {
  id: number;
  courtId?: number;
  startDate: DateString;
  /** Club-local `HH:MM:SS`. */
  startTime: TimeString;
  startTimeUTC: TimeString;
  startDateTimeUTC: ISODateString;
  /** Minutes. */
  duration: number;
  /** Local currency, club promotion already taken off. */
  price: number;
  /** Price before any club promotion. */
  listPrice: number;
  promotionId: number | null;
  source?: string;
  requestDate?: string;
  isAvailable: boolean;
}

/** A court with its free slots (`CourtWithSlotsOutputDto`). */
export interface CourtWithSlots {
  id: number;
  clubId: number;
  courtNumber: number;
  courtName: string;
  enrollment: Enrollment;
  courtType: CourtType;
  sport: Sport;
  parserName?: string;
  status: EntityStatus;
  surfaceType?: string | null;
  brand?: string | null;
  ceiling?: string | null;
  lighting?: string | null;
  runOff?: string | null;
  photos?: string[];
  slots?: Slot[];
}

/** Fields shared by v1 and v2 slot results. */
interface ClubWithSlotsBase {
  id: number;
  /** External clubs. */
  name?: string;
  /** Internal clubs. */
  clubName?: string;
  description?: string;
  /** e.g. `playtomic`, `kluby`, `unknown`. */
  source?: string;
  /** External clubs. */
  address?: string;
  /** Internal clubs. */
  streetAddress?: string;
  photo_link?: string;
  logo_link?: string;
  currency?: Currency | null;
  compositeId?: string;
  type: OpenUnion<"internal" | "external">;
  courts?: CourtWithSlots[];
  timezone?: string;
  clubCommission?: number | null;
  location?: Partial<Location> | null;
}

/** Item of `GET /slots/available` (`ClubWithSlotsOutputDto`). */
export interface AvailableSlot extends ClubWithSlotsBase {
  city?: string | null;
  cityId?: number | null;
  country?: string | null;
  countryId?: number | null;
  /** Internal clubs only. */
  rules?: Record<string, unknown> | null;
}

/** Item of `GET /v2/slots/available` (`ClubWithSlotsV2OutputDto`). */
export interface AvailableSlotV2 extends ClubWithSlotsBase {
  /** Sports with at least one free slot under the current filters. */
  availableSports: Sport[];
  workingHours?: WorkingHours[] | null;
  /** Internal clubs only. */
  rules?: Record<string, unknown> | null;
}

export type BookingStatus = OpenUnion<"confirmed" | "cancelled">;
export type BookingPaidStatus = OpenUnion<
  "cash" | "card" | "pado" | "wallet" | "bank" | "pass" | "gift_card" | "part_paid" | "unpaid"
>;
export type BookingSource = OpenUnion<
  "pado_web" | "pado_crm" | "pado_app" | "other" | "partner_api"
>;
export type BookingType = OpenUnion<"booking" | "block_time" | "training" | "tournament">;
export type TrainingVisibility = OpenUnion<"public" | "private">;
/** Level of a training (capitalized, as in `Coach.levels`). */
export type TrainingLevel = OpenUnion<"Beginner" | "Intermediate" | "Advanced" | "Kids">;
export type PaymentType = OpenUnion<
  | "monobank"
  | "stripe"
  | "stripe_connect"
  | "saferpay"
  | "saferpay_club"
  | "wallet"
  | "liqpay"
  | "liqpay_club"
  | "raiffeisen"
  | "manual"
>;
export type ServiceFeePayer = OpenUnion<"CLUB" | "PLAYER">;

/** `GET /v2/bookings`. `from` / `to` are inclusive days, in the club timezone. */
export interface ClubBookingsParams {
  clubId: number;
  from: string;
  to: string;
  page?: number;
  limit?: number;
  status?: BookingStatus;
  coachId?: number;
}

/** Club promotion on a booking or price. */
export interface Promotion {
  id: number;
  discountType: OpenUnion<"PERCENT" | "FIXED_AMOUNT">;
  /** `null` for a fixed-amount promotion. */
  percent: number | null;
  amount?: number;
}

export interface BookingCourt {
  id: number;
  courtName: string;
  clubId: number;
  enrollment: Enrollment;
  courtType: CourtType;
  club?: Record<string, unknown>;
}

export interface BookingPlayer {
  id: number;
  firstName: string;
  lastName: string;
  photo_link?: string;
  type: UserType;
}

export interface BookingCoach {
  id: number;
  name: string;
  price?: number;
  photo_link?: string;
}

export interface BookingTraining {
  id: number;
  name: string;
  coachId?: number;
  format: string;
  visibility: TrainingVisibility;
  level: TrainingLevel;
  bookedPlaces: number;
  places: number;
  description: string | null;
  photoLink: string | null;
  currency?: string;
  coach?: BookingCoach;
  isRecurring: boolean;
  recurringTemplateId: number | null;
  isRecurrenceException: boolean;
  recurrence?: Record<string, unknown> | null;
}

export interface BookingTournament {
  id: number;
  name: string;
  format: TournamentFormat;
  playersCount: number;
  /** `null` without a limit and for a team league. */
  maxParticipants: number | null;
  currency: string | null;
  playerPayments: Record<string, unknown>[] | null;
}

/** Pass that paid for part or all of a booking. Identity fields are `null` for other viewers. */
export interface BookingPass {
  minutes: number;
  amount: number;
  id: number | null;
  name: string | null;
  remainingMinutes: number | null;
}

export interface BookingEquipmentItem {
  id: number;
  equipmentId: number;
  quantity: number;
  unitPrice: number;
  isOffline: boolean;
  equipment?: Record<string, unknown>;
}

/** Booking as seen by club staff (`BookingListItemDto`). */
export interface ClubBooking {
  id: number;
  courtId?: number;
  court?: BookingCourt;
  userId?: number;
  startTime: ISODateString;
  endTime: ISODateString;
  status: BookingStatus;
  totalAmount: number;
  /** Price before any discount. */
  listAmount: number;
  discountAmount: number;
  promotionAmount: number;
  promotion?: Promotion | null;
  courtAmount: number;
  coachAmount: number | null;
  paidAmount: number;
  remainingAmount: number;
  currency?: string;
  currencyObj?: Currency | null;
  title?: string;
  notes?: string | null;
  description: string | null;
  photoLink: string | null;
  paidStatus?: BookingPaidStatus;
  pass: BookingPass | null;
  internal: boolean;
  paymentUrl?: string;
  paymentLinkExpiresAt?: ISODateString;
  paymentLinks?: Record<string, unknown>[];
  source: BookingSource;
  type: BookingType;
  coachId?: number;
  coachServicePricingId?: number;
  coachServiceName?: string;
  coachServicePrice?: number;
  coach?: BookingCoach;
  equipments?: BookingEquipmentItem[];
  training?: BookingTraining;
  tournament: BookingTournament | null;
  players: BookingPlayer[];
  unregisteredPlayers?: { id: number; name: string; phone: string }[];
  paymentHistory?: Record<string, unknown>[];
  multisportDiscount?: Record<string, unknown> | null;
  isRecurring: boolean;
  isRecurrenceException: boolean;
  recurringTemplateId?: number;
  recurrence?: Record<string, unknown> | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Booking as seen by anyone else (`PublicBookingListItemDto`). */
export interface PublicClubBooking {
  id: number;
  courtId: number | null;
  startTime: ISODateString;
  endTime: ISODateString;
  status: BookingStatus;
  type: BookingType;
  /** Tournament or public training name; `null` otherwise. */
  title: string | null;
  coach: { id: number; name: string } | null;
  training: {
    name: string;
    visibility: TrainingVisibility;
    level: TrainingLevel;
    places: number;
    bookedPlaces: number;
    description: string | null;
    photoLink: string | null;
  } | null;
}

/** Busy courts in one time window. */
export interface CourtOccupancySummary {
  startTime: ISODateString;
  endTime: ISODateString;
  busyCourtIds: number[];
  totalCourtCount: number;
  busyCourtCount: number;
  allCourtsBusy: boolean;
}

/**
 * `GET /v2/bookings`. Club staff get full bookings, anyone else the public
 * view. May include `status: "cancelled"` bookings.
 */
export type ClubBookingsResponse =
  | { bookings: ClubBooking[]; courtOccupancySummary: CourtOccupancySummary[] }
  | { bookings: PublicClubBooking[]; courtOccupancySummary: CourtOccupancySummary[] };

export interface EquipmentSelection {
  equipmentId: number;
  quantity: number;
}

/** Player without an account, added to a booking by name and phone. */
export interface UnregisteredPlayer {
  name: string;
  phone: string;
}

/** Rule of a recurring booking series (staff only). */
export interface BookingRecurrence {
  /** 0 = Sunday … 6 = Saturday. */
  daysOfWeek: number[];
  frequency: OpenUnion<"weekly" | "biweekly" | "monthly">;
  /** At most a year after the first booking. */
  endDate: DateString;
}

/** Body of `POST /bookings` (`CreateBookingDto`). */
export interface CreateBookingBody {
  courtId: number;
  /** UTC. */
  startTime: string;
  /** UTC. */
  endTime: string;
  totalAmount: number;
  /** Player ids (sent as given; the server documents strings). */
  playerIds?: (number | string)[];
  unregisteredPlayers?: UnregisteredPlayer[];
  coachAmount?: number;
  /** Deprecated: use `currencyId`. */
  currency?: string;
  currencyId?: number;
  title?: string;
  notes?: string;
  description?: string;
  photoLink?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  internal?: boolean;
  paidStatus?: BookingPaidStatus;
  passId?: number;
  giftCardId?: number;
  giftCardAmount?: number;
  redirectUrl?: string;
  payment_intent_id?: string;
  source?: BookingSource;
  type?: BookingType;
  /** Required when `type` is `training`. */
  visibility?: TrainingVisibility;
  /** Required when `type` is `training`. */
  level?: TrainingLevel;
  places?: number;
  coachId?: number;
  coachServicePricingId?: number;
  internalClubId?: number;
  isSplitPayment?: boolean;
  equipments?: EquipmentSelection[];
  recurrence?: BookingRecurrence;
}

/** Body of `PATCH /bookings/:id/cancel`. */
export interface CancelBookingOptions {
  /** Cancel the rest of a recurring series too. Sent as a query param; defaults to `false`. */
  cancelThisAndFollowing?: boolean;
  /** How to refund. The server defaults to `REFUND` (original payment source). */
  refundStatus?: RefundStatus;
}

/** Body of `POST /bookings/price-preview` (`PricePreviewRequestDto`). All fields are optional. */
export interface PricePreviewBody {
  courtId?: number;
  startTime?: string;
  endTime?: string;
  /** Read only for club staff; only the first one matters. */
  playerIds?: number[];
  coachId?: number;
  coachServicePricingId?: number;
  isSplitPayment?: boolean;
  /** Price the booking as paid partly or fully with this pass. */
  passId?: number;
  equipments?: EquipmentSelection[];
}

/** A pass that can pay for (part of) a booking. */
export interface PricePreviewPass {
  id: number;
  name: string;
  availableMinutes: number;
  /** Minutes of this booking the pass pays for. */
  minutes: number;
  /** Part of `total` those minutes cover. */
  amount: number;
  isPartial: boolean;
  validFrom: DateString | null;
  validUntil: DateString | null;
  startsPass: boolean;
}

/** Response of `POST /bookings/price-preview` (`PricePreviewResponseDto`). */
export interface PricePreview {
  court?: {
    courtId: number;
    courtName: string;
    price: number;
    listPrice: number;
    promotion?: Promotion | null;
  };
  coach?: { coachId: number; name: string; price: number };
  equipments: {
    equipmentId: number;
    name: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[];
  /** Court, coach and equipment, with promotion and personal discount applied. */
  total: number;
  currency?: string;
  currencyObj?: Currency | null;
  isSplitPayment: boolean;
  personalDiscount: PersonalDiscount;
  serviceFeePercent?: number | null;
  serviceFeeTotal?: number | null;
  serviceFeePayer: ServiceFeePayer;
  /** What the payer is charged. */
  chargeTotal: number;
  /** What the pass in `passId` pays for; `null` without `passId`. */
  pass: PricePreviewPass | null;
  passes: PricePreviewPass[];
  paymentObj?: PaymentObj | null;
  /** Deprecated alias of `serviceFeePercent`. */
  clubCommission?: number | null;
  /** Deprecated alias of `serviceFeeTotal`. */
  feeTotal?: number | null;
}

/** Body of `POST /bookings/initiate-payment` (`InitiateBookingPaymentDto`). */
export interface BookingPaymentBody {
  courtId: number;
  /** UTC. */
  startTime: string;
  /** UTC. */
  endTime: string;
  /** Ignored by the server, which charges its own price. */
  amount?: number;
  /** Deprecated: use `currencyId`. */
  currency?: string;
  currencyId?: number;
  isSplitPayment?: boolean;
  passId?: number;
  /** Charge the club wallet first. */
  isWalletPayment?: boolean;
  playerIds?: number[];
  unregisteredPlayers?: UnregisteredPlayer[];
  title?: string;
  notes?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  internal?: boolean;
  paidStatus?: BookingPaidStatus;
  type?: BookingType;
  visibility?: TrainingVisibility;
  level?: TrainingLevel;
  places?: number;
  coachId?: number;
  coachServicePricingId?: number;
  internalClubId?: number;
  source?: BookingSource;
  equipments?: EquipmentSelection[];
  redirectUrl?: string;
}

/** Provider-specific payment data (`InitiatePaymentDataDto`). */
export interface PaymentInitiationData {
  /** Stripe. */
  client_secret?: string;
  /** Provider reference for confirmation and status polling. */
  payment_intent_id: string;
  /** `stripe_connect`. */
  stripe_account_id?: string;
  currency?: string;
  currencyObj?: Currency | null;
  country?: string;
  /** Hosted checkout URL (Monobank, LiqPay, Raiffeisen). */
  paymentUrl?: string;
  /** LiqPay SDK payload. */
  data?: string;
  /** LiqPay SDK signature. */
  signature?: string;
  recipientName?: string | null;
}

/** Response of booking / tournament `initiate-payment` (`InitiatePaymentResponseDto`). */
export interface PaymentInitiation {
  /** Provider, or `wallet` when the wallet covers the whole amount. */
  payment_type: PaymentType;
  data: PaymentInitiationData;
}

/** `GET /bookings/equipments`. `courtId` takes precedence over `sports`. */
export interface EquipmentParams {
  /** Optional: `courtId` alone identifies the club. */
  internalClubId?: number;
  courtId?: number;
  /** Sent comma-joined; ignored when `courtId` is given. */
  sports?: Sport[];
  /** UTC. */
  startTime: string;
  /** UTC. */
  endTime: string;
}

/** Rentable equipment item (`BookingEquipmentEquipmentDataRes`). */
export interface Equipment {
  id: number;
  /** Items with `isVisible: false` are meant to be hidden; the client returns them all. */
  isVisible?: boolean;
  isRent?: boolean;
  maxAvailable?: number | null;
  name?: string;
  price?: number;
  count?: number;
  cost?: number;
  averageCost?: number;
  category?: string;
  sku?: string;
  minStock?: number;
  sports?: Sport[];
  [key: string]: unknown;
}
