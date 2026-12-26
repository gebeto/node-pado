/**
 * Locations reference data: countries, cities, states.
 *
 * Country and city items are confirmed live; states and country stats follow
 * the server's OpenAPI description.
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

/** Item of `GET /locations/states`. */
export type LocationStateItem = LocationState;

/** A top player of a country. */
export interface CountryTopPlayer {
  /** 1 is the highest. */
  rank: number;
  id: number;
  firstName: string | null;
  lastName: string | null;
  photoLink: string | null;
  rating: number;
  /** Thousandths (`3230` = 3.23). */
  alternativeRating: number;
}

/** `GET /locations/countries/:id/stats` (`CountryStatsResponseDto`). */
export interface CountryStats {
  clubsCount: number;
  /** Padel courts of those clubs, active and inactive. */
  courtsCount: number;
  coachesCount: number;
  /** Upcoming public tournaments, open matches excluded. */
  tournamentsCount: number;
  playersCount: number;
  /** Top 5 players by Pado rating. */
  topPlayers: CountryTopPlayer[];
  /** Cities with at least one club. */
  cities: { id: number; name: string; clubsCount: number; courtsCount: number }[];
}

export interface CitiesParams {
  countryId: number;
  stateId?: number;
  available?: LocationAvailability;
}

export interface StatesParams {
  countryId: number;
}
