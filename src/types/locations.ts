/**
 * Locations reference data: countries, cities, states.
 *
 * Item shapes reuse the location objects embedded in user profiles; not
 * confirmed.
 */
import type {
  LocationCity,
  LocationCountry,
  LocationState,
  OpenUnion,
} from "./common.ts";

/** Value of the `available` filter. The only known value is `available`. */
export type LocationAvailability = OpenUnion<"available">;

/** Item of `GET /locations/countries` (not confirmed). */
export type LocationCountryItem = Partial<LocationCountry> &
  Record<string, unknown>;

/** Item of `GET /locations/cities` (not confirmed). */
export type LocationCityItem = Partial<LocationCity> & Record<string, unknown>;

/** Item of `GET /locations/states` (not confirmed). */
export type LocationStateItem = Partial<LocationState> &
  Record<string, unknown>;

/** `GET /locations/countries/:id/stats`. TODO: response shape not confirmed. */
export type CountryStats = Record<string, unknown>;

export interface CitiesParams {
  countryId: number;
  available?: LocationAvailability;
}
