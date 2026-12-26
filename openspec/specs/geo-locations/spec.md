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
`locations.cities({ countryId, stateId, available })` SHALL send `GET /locations/cities` with the required `countryId`, and with `stateId` and `available` only when given. It resolves to a list of cities, each with `id`, `name`, `timezone` and a nullable `stateId`.

#### Scenario: Cities of a country
- **WHEN** `locations.cities({ countryId: 1 })` is called
- **THEN** the query is exactly `countryId=1`

#### Scenario: Cities of a state
- **WHEN** `locations.cities({ countryId: 1, stateId: 4 })` is called
- **THEN** the query is exactly `countryId=1&stateId=4`

### Requirement: States
`locations.states({ countryId })` SHALL send `GET /locations/states?countryId=<countryId>`. `countryId` is required. It resolves to a list of states, each with `id` and `name`.

#### Scenario: States
- **WHEN** `locations.states({ countryId: 1 })` is called
- **THEN** a `GET /locations/states` is sent with the query exactly `countryId=1`
