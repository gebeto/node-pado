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
`openMatches.typed({ type, userId?, communityIds?, limit? })` SHALL send `GET /open-match/typed`. `communityIds` SHALL be sent as a JSON array of strings. Known `type` values are `home_screen`, `invited`, `communities_upcoming` and `communities_past`.

#### Scenario: Community ids as JSON array
- **WHEN** `openMatches.typed({ type: "communities_upcoming", communityIds: [171] })` is called
- **THEN** `communityIds` decodes to `["171"]`

#### Scenario: Without community ids
- **WHEN** `openMatches.typed({ type: "home_screen" })` is called
- **THEN** the query has no `communityIds` parameter

### Requirement: Training feeds
`trainings.typed({ type, userId?, page?, limit? })` SHALL send `GET /training/typed` with the given parameters and no defaults. It resolves to a paginated list. The known `type` is `home`.

#### Scenario: Home trainings
- **WHEN** `trainings.typed({ type: "home", userId: 7 })` is called
- **THEN** the query is `type=home&userId=7`

### Requirement: Camp feeds
`camps.typed(params)` SHALL send `GET /camps/typed` with the given `type`, `page`, `limit`, `countryId`, `cityId` and `isFeatured`. Called with no arguments, it SHALL send `type=all`. It resolves to a paginated list of camps.

#### Scenario: Default camp feed
- **WHEN** `camps.typed()` is called
- **THEN** the query is `type=all`

#### Scenario: Featured camps
- **WHEN** `camps.typed({ type: "all", isFeatured: true })` is called
- **THEN** the query contains `isFeatured=true`
