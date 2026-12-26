# clubs Specification

## Purpose

Covers venue data: the unified list of internal and external clubs, the locations that have clubs, a user's court bookings, and a user's wallet in a community or club.

## Requirements

### Requirement: Unified clubs list
`clubs.list({ countryIds?, cityIds?, countries?, cities?, courtType?, lang? })` SHALL send `GET /unified-clubs` with the given arrays joined with commas and the given `courtType` and `lang`. It resolves to an array that mixes internal and external clubs. Without filters the response is about 5 MB, so consumers are expected to pass filters.

#### Scenario: Filter by city
- **WHEN** `clubs.list({ cityIds: [1, 2] })` is called
- **THEN** a `GET /unified-clubs` is sent with query `cityIds=1,2` (URL-encoded)

#### Scenario: Filter by country name and court type
- **WHEN** `clubs.list({ countries: ["Poland"], courtType: "indoor" })` is called
- **THEN** the query is exactly `countries=Poland&courtType=indoor`

### Requirement: Club locations
`clubs.getLocations()` SHALL send `GET /v2/unified-clubs/locations` and resolve to the countries and cities that have clubs.

#### Scenario: List locations
- **WHEN** `clubs.getLocations()` is called
- **THEN** a `GET /v2/unified-clubs/locations` with no query is sent

### Requirement: User bookings
`bookings.listForUser(userId)` SHALL send `GET /bookings/<userId>/bookings` and resolve to an array of bookings. The booking shape is not yet known.

#### Scenario: List bookings
- **WHEN** `bookings.listForUser(7)` is called
- **THEN** a `GET /bookings/7/bookings` is sent

### Requirement: Wallet lookup
`wallets.get({ userId, communityId?, internalClubId? })` SHALL send `GET /wallets` with the given parameters and resolve to the wallet.

#### Scenario: Wallet in a community
- **WHEN** `wallets.get({ userId: 7, communityId: 171 })` is called
- **THEN** a `GET /wallets` is sent with query `userId=7&communityId=171`
