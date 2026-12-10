# Spec Delta

## MODIFIED Requirements

### Requirement: Countries
`locations.countries({ available })` SHALL send `GET /locations/countries`, with `available` in the query only when it is given. Known values include `available`, and other strings SHALL be accepted. It resolves to a list of countries, each with `id`, `name`, `isoCode` and `dialCode` (for example `+1`).

#### Scenario: Countries with clubs
- **WHEN** `locations.countries({ available: "available" })` is called
- **THEN** a `GET /locations/countries?available=available` is sent

#### Scenario: All countries
- **WHEN** `locations.countries()` is called
- **THEN** a `GET /locations/countries` is sent with no query string

### Requirement: Cities
`locations.cities({ countryId, available })` SHALL send `GET /locations/cities` with the required `countryId`, and with `available` only when it is given. It resolves to a list of cities, each with `id`, `name`, `timezone` and a nullable `stateId`.

#### Scenario: Cities of a country
- **WHEN** `locations.cities({ countryId: 1 })` is called
- **THEN** the query is exactly `countryId=1`
