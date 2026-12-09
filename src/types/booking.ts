/**
 * Court booking: slots, bookings, payments, equipment.
 *
 * Most response shapes are placeholders marked TODO.
 */
import type { CourtType, Enrollment, OpenUnion, Sport } from "./common.ts";
import type { Booking } from "./misc.ts";

/** `GET /slots/available`. `clubIds` uses repeated keys. */
export interface AvailableSlotsParams {
  clubIds?: number[];
  /** `YYYY-MM-DD`. */
  date?: string;
  /** Minutes, typically 30–180. */
  duration?: number;
  timeFrom?: string;
  timeTo?: string;
  courtType?: CourtType;
  enrollment?: Enrollment;
  country?: string;
  city?: string;
}

/** `GET /v2/slots/available`. Pass `clubIds`, or `countryId` + `cityId`. */
export interface AvailableSlotsV2Params {
  dateFrom: string;
  dateTo: string;
  clubIds?: number[];
  duration?: number;
  courtType?: CourtType;
  enrollment?: Enrollment;
  sport?: Sport;
  countryId?: number;
  cityId?: number;
}

/** TODO: response shape not confirmed. */
export type AvailableSlot = Record<string, unknown>;

/** `GET /v2/bookings`. */
export interface ClubBookingsParams {
  clubId: number;
  from: string;
  to: string;
}

/** `GET /v2/bookings`. May include `status: "cancelled"` bookings. */
export interface ClubBookingsResponse {
  bookings: Booking[];
}

export type BookingStatus = OpenUnion<"cancelled">;

/** Body of `POST /bookings`. Field names beyond the price-preview ones are not confirmed. */
export type CreateBookingBody = Partial<PricePreviewBody> &
  Record<string, unknown>;

export interface EquipmentSelection {
  equipmentId: number;
  quantity: number;
}

/** Body of `POST /bookings/price-preview`. */
export interface PricePreviewBody {
  courtId: number;
  startTime: string;
  endTime: string;
  playerIds?: number[];
  coachId?: number;
  coachServicePricingId?: number;
  isSplitPayment?: boolean;
  equipments?: EquipmentSelection[];
  [key: string]: unknown;
}

/** TODO: response shape not confirmed. */
export type PricePreview = Record<string, unknown>;

/** Body of `POST /bookings/initiate-payment` / `/tournament/initiate-payment`. Field names not confirmed. */
export type InitiatePaymentBody = Record<string, unknown>;

/** TODO: response shape not confirmed. */
export type PaymentInitiation = Record<string, unknown>;

/** `GET /bookings/equipments`. `courtId` takes precedence over `sports`. */
export interface EquipmentParams {
  internalClubId: number;
  courtId?: number;
  /** Sent comma-joined; ignored when `courtId` is given. */
  sports?: Sport[];
  startTime?: string;
  endTime?: string;
}

/** Rentable equipment item. Known fields only; the rest are not confirmed. */
export interface Equipment {
  id: number;
  /** Items with `isVisible: false` are meant to be hidden; the client returns them all. */
  isVisible?: boolean;
  isRent?: boolean;
  maxAvailable?: number | null;
  [key: string]: unknown;
}
