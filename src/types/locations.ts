/**
 * Locations reference data: countries, cities, states.
 *
 * Country and city items are confirmed; state items are not.
 */
import type {
  LocationCity,
  LocationCountry,
  LocationState,
  OpenUnion,
} from "./common.ts";

/** Value of the `available` filter. The only known value is `available`. */
export type LocationAvailability = OpenUnion<"available">;

/** Item of `GET /locations/countries`. */
export interface LocationCountryItem extends LocationCountry {
  /** International dialing prefix, e.g. `+1`. */
  dialCode: string;
}

/** Item of `GET /locations/cities`. */
export interface LocationCityItem extends LocationCity {
  stateId: number | null;
}

/** Item of `GET /locations/states` (not confirmed). */
export type LocationStateItem = Partial<LocationState> &
  Record<string, unknown>;

/** `GET /locations/countries/:id/stats`. TODO: response shape not confirmed. */
export type CountryStats = Record<string, unknown>;

export interface CitiesParams {
  countryId: number;
  available?: LocationAvailability;
}
