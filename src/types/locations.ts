/**
 * Locations reference data: countries, cities, states.
 *
 * Source: the pado.app web bundle (no capture yet). Item shapes reuse the
 * location objects embedded in captured user profiles, which is a guess.
 */
import type {
  LocationCity,
  LocationCountry,
  LocationState,
  OpenUnion,
} from "./common.ts";

/** Value of the `available` filter. The web app only passes the literal `available`. */
export type LocationAvailability = OpenUnion<"available">;

/** Item of `GET /locations/countries` (guess). */
export type LocationCountryItem = Partial<LocationCountry> &
  Record<string, unknown>;

/** Item of `GET /locations/cities` (guess). */
export type LocationCityItem = Partial<LocationCity> & Record<string, unknown>;

/** Item of `GET /locations/states` (guess). */
export type LocationStateItem = Partial<LocationState> &
  Record<string, unknown>;

/** `GET /locations/countries/:id/stats`. TODO: shape unknown — seen only in web bundle, no capture. */
export type CountryStats = Record<string, unknown>;

export interface CitiesParams {
  countryId: number;
  available?: LocationAvailability;
}
