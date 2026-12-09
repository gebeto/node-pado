# coaching Specification

## Purpose

Covers the coach endpoints the web app adds: the unscoped coach directory, club and skill filters, coach detail, availability windows, and the priced services a coach offers. This extends the baseline `players` capability's coaches directory.

## Requirements

### Requirement: Unscoped coach directory
`coaches.listAll(params)` SHALL send `GET /coaches` with only the given `page`, `limit`, `country`, `city` and `rating`. `rating` SHALL be sent as given, not reformatted. Non-empty `levels` and `languages` arrays SHALL use the repeated-key array format.

#### Scenario: Directory by city and language
- **WHEN** `coaches.listAll({ city: "Lviv", languages: ["en", "uk"], rating: 4.5 })` is called
- **THEN** the query is exactly `city=Lviv&languages=en&languages=uk&rating=4.5`

### Requirement: Club-scoped coach filters
`coaches.list(params)` SHALL also accept `clubIds`, `internalClubIds`, `levels`, `languages` and `page`. Each non-empty array SHALL use the repeated-key array format, and `page` SHALL be sent when given. The existing `GET /v2/coaches` behavior is unchanged, including one-decimal `rating`.

#### Scenario: Coaches of an internal club
- **WHEN** `coaches.list({ internalClubIds: [5, 6], rating: 0 })` is called
- **THEN** the query contains `internalClubIds=5&internalClubIds=6` and `rating=0.0`

### Requirement: Coach detail
`coaches.getById(id)` SHALL send `GET /coaches/<id>`.

#### Scenario: Detail
- **WHEN** `coaches.getById(8)` is called
- **THEN** a `GET /coaches/8` is sent

### Requirement: Coach availability
`coaches.getAvailability(params)` SHALL send `GET /coaches/availability` with the required `from` and `to` and the given `internalClubId`, `coachId` and `onlyAvailable`.

#### Scenario: Only free windows
- **WHEN** `coaches.getAvailability({ from: "2026-01-10", to: "2026-01-11", coachId: 8, onlyAvailable: true })` is called
- **THEN** the query is exactly `coachId=8&from=2026-01-10&onlyAvailable=true&to=2026-01-11`

### Requirement: Coach service pricing
`coaches.getServicePricing(id)` SHALL send `GET /coaches/<id>/service-pricing`.

#### Scenario: Pricing
- **WHEN** `coaches.getServicePricing(8)` is called
- **THEN** a `GET /coaches/8/service-pricing` is sent
