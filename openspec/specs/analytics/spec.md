# analytics Specification

## Purpose

Exposes the analytics dashboards behind the web app: market-wide analytics (summary, occupancy, time of day) and the internal-club platform analytics. The server decides who may access them, probably admin and club-owner roles.

## Requirements

### Requirement: Analytics parameter cleaning
Every analytics method that takes filter parameters SHALL leave out of the query any parameter whose value is `undefined`, `null` or the empty string.

#### Scenario: Blank filter dropped
- **WHEN** `analytics.marketSummary({ country: "", city: "Lviv" })` is called
- **THEN** the query is exactly `city=Lviv`

### Requirement: Market analytics endpoints
`analytics.marketSummary`, `clubOccupancy`, `clubOccupancyWeekly`, `clubOccupancyDaily`, `clubOccupancyComparison` and `timeOfDay` SHALL send a `GET` to `/analytics/market-summary`, `/analytics/club-occupancy`, `/analytics/club-occupancy/weekly`, `/analytics/club-occupancy/daily`, `/analytics/club-occupancy/comparison` and `/analytics/time-of-day` respectively, with the cleaned parameters.

#### Scenario: Weekly occupancy without filters
- **WHEN** `analytics.clubOccupancyWeekly()` is called
- **THEN** a `GET /analytics/club-occupancy/weekly` is sent with no query string

#### Scenario: Daily occupancy
- **WHEN** `analytics.clubOccupancyDaily({ dateFrom: "2026-01-01", dateTo: "2026-01-31" })` is called
- **THEN** a `GET /analytics/club-occupancy/daily` is sent with exactly those two query keys

### Requirement: Market analytics metadata
`analytics.locations()` SHALL send `GET /analytics/locations`. `analytics.dateRange({ sources })` SHALL send `GET /analytics/date-range`, with a non-empty `sources` array sent comma-joined.

#### Scenario: Date range for sources
- **WHEN** `analytics.dateRange({ sources: ["playtomic", "pado"] })` is called
- **THEN** the query is exactly `sources=playtomic%2Cpado`

### Requirement: Internal-club analytics endpoints
`internalAnalytics.platformSize`, `snapshot`, `growth`, `payments`, `topClubs` and `topCommunities` SHALL send a `GET` to `/analytics/internal-clubs/` plus `platform-size`, `snapshot`, `growth`, `payments`, `top-clubs` and `top-communities` respectively, with the cleaned parameters. `locations()` and `dateRange()` SHALL send `GET /analytics/internal-clubs/locations` and `/date-range`.

#### Scenario: Top clubs page
- **WHEN** `internalAnalytics.topClubs({ page: 2, limit: 10 })` is called
- **THEN** a `GET /analytics/internal-clubs/top-clubs` is sent with `page=2` and `limit=10`

#### Scenario: Internal date range
- **WHEN** `internalAnalytics.dateRange()` is called
- **THEN** a `GET /analytics/internal-clubs/date-range` is sent

### Requirement: Top clubs response shape
`internalAnalytics.topClubs` SHALL resolve to the server's raw response. Its type SHALL allow both a plain array and a `{ data, total, page, limit }` envelope, because the web app handles both.

#### Scenario: Array response passes through
- **WHEN** the server answers `topClubs` with `[{ "id": 1 }]`
- **THEN** the call resolves to `[{ id: 1 }]` unchanged
