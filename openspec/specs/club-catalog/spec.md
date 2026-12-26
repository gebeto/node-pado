# club-catalog Specification

## Purpose

Exposes the club directory endpoints the web app uses: paginated unified clubs, the clubs map, the price grid, facilities, external club details, internal clubs, and a user's marketing consent per internal club.

## Requirements

### Requirement: Paginated unified clubs
`clubs.listPaged(params)` SHALL send `GET /v2/unified-clubs` with `page` (default `1`), `limit` (default `12`) and the given `courtType` and `lang`. Non-empty `countries`, `cities`, `countryIds` and `cityIds` arrays SHALL use the repeated-key array format. It resolves to `{ items, total, page, limit }`, where each item is a `Club`.

#### Scenario: Defaults
- **WHEN** `clubs.listPaged()` is called
- **THEN** the query is exactly `limit=12&page=1`

#### Scenario: City filter
- **WHEN** `clubs.listPaged({ cityIds: [3, 4], limit: 100 })` is called
- **THEN** the query contains `cityIds=3&cityIds=4` and `limit=100`

#### Scenario: Empty filter arrays omitted
- **WHEN** `clubs.listPaged({ countryIds: [] })` is called
- **THEN** the query has no `countryIds` key

### Requirement: Club price grid
`clubs.priceGrid(params)` SHALL send `GET /unified-clubs/price-grid` with the same parameters, defaults and array format as `clubs.listPaged`. It resolves to `{ items, total, page, limit }`.

#### Scenario: Price grid page 2
- **WHEN** `clubs.priceGrid({ page: 2, countries: ["Poland"] })` is called
- **THEN** a `GET /unified-clubs/price-grid` is sent with `page=2`, `limit=12` and `countries=Poland`

### Requirement: Clubs map
`clubs.map(params)` SHALL send `GET /unified-clubs/map` with the same filter parameters and array format as `clubs.listPaged`, but no default `page` or `limit`. It resolves to an array of map entries.

#### Scenario: Unpaged map
- **WHEN** `clubs.map({ countryIds: [1] })` is called
- **THEN** the query is exactly `countryIds=1`

### Requirement: Club facilities
`clubs.getFacilities()` SHALL send `GET /unified-clubs/facilities` with no query, and resolve to the response body.

#### Scenario: Facilities
- **WHEN** `clubs.getFacilities()` is called
- **THEN** a `GET /unified-clubs/facilities` is sent

### Requirement: External clubs list and detail
`clubs.listExternal({ lang, countries, cities, countryIds, cityIds })` SHALL send `GET /clubs`, and `clubs.getExternalById(id, { lang })` SHALL send `GET /clubs/<id>`. Each SHALL add `lang` to the query only when it is given. In `clubs.listExternal`, non-empty `countries`, `cities`, `countryIds` and `cityIds` arrays SHALL use the repeated-key array format.

#### Scenario: Detail with language
- **WHEN** `clubs.getExternalById(10, { lang: "uk" })` is called
- **THEN** a `GET /clubs/10?lang=uk` is sent

#### Scenario: List without language
- **WHEN** `clubs.listExternal()` is called
- **THEN** a `GET /clubs` is sent with no query string

#### Scenario: External clubs of two cities
- **WHEN** `clubs.listExternal({ cityIds: [3, 4] })` is called
- **THEN** the query is exactly `cityIds=3&cityIds=4`

### Requirement: Internal clubs
`internalClubs.list(params)` SHALL send `GET /internal-clubs` with the given `courtType`, and non-empty `countries`, `cities`, `countryIds` and `cityIds` arrays in the repeated-key array format. `internalClubs.getById(id)` SHALL send `GET /internal-clubs/<id>`. `internalClubs.getSports(id)` SHALL send `GET /internal-clubs/<id>/sports` and resolve to `{ sports }`, a list of sports.

#### Scenario: Internal club sports
- **WHEN** `internalClubs.getSports(5)` is called and the server answers `{ "sports": ["padel"] }`
- **THEN** a `GET /internal-clubs/5/sports` is sent and the call resolves to `{ sports: ["padel"] }`

#### Scenario: Internal club by id
- **WHEN** `internalClubs.getById(5)` is called
- **THEN** a `GET /internal-clubs/5` is sent

#### Scenario: Internal clubs filtered
- **WHEN** `internalClubs.list({ countryIds: [1], courtType: "indoor" })` is called
- **THEN** the query is exactly `countryIds=1&courtType=indoor`

### Requirement: Marketing consent
`internalClubs.getMarketingConsent(id)` SHALL send `GET /internal-clubs/<id>/marketing-consent` and resolve to `{ granted, shouldAsk }`. `internalClubs.setMarketingConsent(id, granted)` SHALL send `PATCH /internal-clubs/<id>/marketing-consent` with the JSON body `{ "granted": <granted> }` and resolve to `void`.

#### Scenario: Grant consent
- **WHEN** `internalClubs.setMarketingConsent(5, true)` is called
- **THEN** a `PATCH /internal-clubs/5/marketing-consent` is sent with the body `{ "granted": true }`

#### Scenario: Read consent
- **WHEN** `internalClubs.getMarketingConsent(5)` is called and the server answers `{ "granted": false, "shouldAsk": true }`
- **THEN** the call resolves to `{ granted: false, shouldAsk: true }`
