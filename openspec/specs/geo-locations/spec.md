# geo-locations Specification

## Purpose

Exposes the reference data for countries, states and cities that the web app uses to build location filters, plus per-country statistics.

## Requirements

### Requirement: Countries
`locations.countries({ available })` SHALL send `GET /locations/countries`, with `available` in the query only when it is given. Known values include `available`, and other strings SHALL be accepted. It resolves to a list of countries, each with `id`, `name`, `isoCode` and `dialCode` (for example `+1`).

#### Scenario: Countries with clubs
- **WHEN** `locations.countries({ available: "available" })` is called
- **THEN** a `GET /locations/countries?available=available` is sent

#### Scenario: All countries
- **WHEN** `locations.countries()` is called
- **THEN** a `GET /locations/countries` is sent with no query string

### Requirement: Country stats
`locations.countryStats(countryId)` SHALL send `GET /locations/countries/<countryId>/stats`.

#### Scenario: Stats
- **WHEN** `locations.countryStats(1)` is called
- **THEN** a `GET /locations/countries/1/stats` is sent

### Requirement: Cities
`locations.cities({ countryId, available })` SHALL send `GET /locations/cities` with the required `countryId`, and with `available` only when it is given. It resolves to a list of cities, each with `id`, `name`, `timezone` and a nullable `stateId`.

#### Scenario: Cities of a country
- **WHEN** `locations.cities({ countryId: 1 })` is called
- **THEN** the query is exactly `countryId=1`

### Requirement: States
`locations.states(params)` SHALL send `GET /locations/states` with any given parameters as the query.

#### Scenario: States
- **WHEN** `locations.states()` is called
- **THEN** a `GET /locations/states` is sent with no query string
