# events Specification

## Purpose

Covers the "typed" listing endpoints for playable events: tournaments, open matches, trainings and camps. A `type` value selects which feed the app shows.

## Requirements

### Requirement: Tournament feeds
`tournaments.typed({ type, userId?, communityIds? })` SHALL send `GET /v3/tournament/typed` with `type`, `userId`, and `communityIds` joined with commas. Known `type` values are `home_screen`, `home_all`, `communities_upcoming` and `communities_past`. Other strings are accepted too. It resolves to an array of tournaments.

#### Scenario: Community tournaments
- **WHEN** `tournaments.typed({ type: "communities_upcoming", communityIds: [171, 172] })` is called
- **THEN** the query contains `type=communities_upcoming` and `communityIds` decodes to `171,172`

### Requirement: Open match feeds
`openMatches.typed(params)` SHALL send `GET /open-match/typed` with `type` and any given `userId`, `limit`, `dateFrom`, `dateTo`, `city`, `country`, `cityId` and `countryId`. `communityIds` SHALL be sent as a JSON array of strings. A non-empty `compositeClubId` array SHALL use repeated keys. Known `type` values are `home_screen`, `invited`, `communities_upcoming` and `communities_past`. It resolves to an array of open matches.

#### Scenario: Community ids as JSON array
- **WHEN** `openMatches.typed({ type: "communities_upcoming", communityIds: [171] })` is called
- **THEN** `communityIds` decodes to `["171"]`

#### Scenario: Without community ids
- **WHEN** `openMatches.typed({ type: "home_screen" })` is called
- **THEN** the query has no `communityIds` parameter

#### Scenario: Open matches at two clubs
- **WHEN** `openMatches.typed({ type: "home_screen", compositeClubId: ["int-1", "ext-2"], dateFrom: "2026-01-10" })` is called
- **THEN** the query is exactly `compositeClubId=int-1&compositeClubId=ext-2&dateFrom=2026-01-10&type=home_screen`

### Requirement: Training feeds
`trainings.typed(params)` SHALL send `GET /training/typed` with the required `type` and `userId` and the given `page`, `limit`, `dateFrom`, `dateTo`, `coachId`, `communityId`, `cityId`, `countryId`, `entityType`, `format`, `level`, `onlyAvailable` and `isFeatured`, with no defaults. Non-empty `compositeClubId` and `languages` arrays SHALL use repeated keys. It resolves to a paginated list of trainings. The known `type` is `home`.

#### Scenario: Home trainings
- **WHEN** `trainings.typed({ type: "home", userId: 7 })` is called
- **THEN** the query is `type=home&userId=7`

#### Scenario: Trainings of a coach in two languages
- **WHEN** `trainings.typed({ type: "home", userId: 7, coachId: 8, languages: ["en", "uk"] })` is called
- **THEN** the query is exactly `coachId=8&languages=en&languages=uk&type=home&userId=7`

### Requirement: Camp feeds
`camps.typed(params)` SHALL send `GET /camps/typed` with the given `type`, `page`, `limit`, `countryId`, `cityId`, `isFeatured`, `communityId`, `coachId`, `dateFrom`, `dateTo` and `search`. A non-empty `compositeClubIds` array SHALL use repeated keys. Called with no arguments, it SHALL send `type=all`. It resolves to a paginated list of camps.

#### Scenario: Default camp feed
- **WHEN** `camps.typed()` is called
- **THEN** the query is `type=all`

#### Scenario: Featured camps
- **WHEN** `camps.typed({ type: "all", isFeatured: true })` is called
- **THEN** the query contains `isFeatured=true`

#### Scenario: Camps of a coach
- **WHEN** `camps.typed({ type: "all", coachId: 8, compositeClubIds: ["int-1"] })` is called
- **THEN** the query is exactly `coachId=8&compositeClubIds=int-1&type=all`

### Requirement: Tournament feed filters
`tournaments.typed(params)` SHALL also send any given `dateFrom`, `dateTo`, `ratingFrom`, `ratingTo`, `alternativeRatingFrom`, `alternativeRatingTo`, `enrollment`, `countryId`, `cityId`, `entityType`, `source`, `isFeatured`, `includeNotYetVisible` and `limit`. Non-empty `format` and `compositeClubId` arrays SHALL use repeated keys.

#### Scenario: Filtered home feed
- **WHEN** `tournaments.typed({ type: "home_all", cityId: 2, format: ["americano", "mexicano"], limit: 5 })` is called
- **THEN** the query is exactly `cityId=2&format=americano&format=mexicano&limit=5&type=home_all`
