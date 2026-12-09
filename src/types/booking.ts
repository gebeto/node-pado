/**
 * Court booking: slots, bookings, payments, equipment.
 *
 * Source: the pado.app web bundle (no capture yet), so most response shapes
 * are placeholders marked TODO.
 */
import type { CourtType, Enrollment, OpenUnion, Sport } from "./common.ts";
import type { Booking } from "./misc.ts";

/** `GET /slots/available`. `clubIds` uses repeated keys. */
export interface AvailableSlotsParams {
  clubIds?: number[];
  /** `YYYY-MM-DD`. */
  date?: string;
  /** Minutes; the web app sends only 30–180. */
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

/** TODO: shape unknown — seen only in web bundle, no capture. */
export type AvailableSlot = Record<string, unknown>;

/** `GET /v2/bookings`. */
export interface ClubBookingsParams {
  clubId: number;
  from: string;
  to: string;
}

/** `GET /v2/bookings`. The web app filters out `status: "cancelled"` client-side. */
export interface ClubBookingsResponse {
  bookings: Booking[];
}

export type BookingStatus = OpenUnion<"cancelled">;

/** Body of `POST /bookings`. Field names beyond the price-preview ones are a guess. */
export type CreateBookingBody = Partial<PricePreviewBody> &
  Record<string, unknown>;

export interface EquipmentSelection {
  equipmentId: number;
  quantity: number;
}

/** Body of `POST /bookings/price-preview` (fields evidenced by the web bundle). */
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

/** TODO: shape unknown — seen only in web bundle, no capture. */
export type PricePreview = Record<string, unknown>;

/** Body of `POST /bookings/initiate-payment` / `/tournament/initiate-payment`. Field names are a guess. */
export type InitiatePaymentBody = Record<string, unknown>;

/** TODO: shape unknown — seen only in web bundle, no capture. */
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

/** Rentable equipment item. Fields evidenced by the web bundle; the rest unknown. */
export interface Equipment {
  id: number;
  /** The web app hides items with `isVisible: false`. */
  isVisible?: boolean;
  isRent?: boolean;
  maxAvailable?: number | null;
  [key: string]: unknown;
}
