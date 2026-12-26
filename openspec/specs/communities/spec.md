# communities Specification

## Purpose

Covers community data: typed community listings, community details, races, player rankings, and the user's notification preference for a community.

## Requirements

### Requirement: Community listings
`communities.typed({ type, userId?, entityTypes?, countries?, cities?, countryIds?, cityIds?, limit?, isFeatured? })` SHALL send `GET /communities/typed`. Array parameters SHALL be joined with commas. Known `type` values are `all`, `my`, `admin` and `trending`. It resolves to an array of communities.

#### Scenario: Communities and internal clubs
- **WHEN** `communities.typed({ type: "my", entityTypes: ["COMMUNITY", "INTERNAL_CLUB"] })` is called
- **THEN** the query contains `type=my` and `entityTypes` decodes to `COMMUNITY,INTERNAL_CLUB`

#### Scenario: Featured communities by country name
- **WHEN** `communities.typed({ type: "all", countries: ["Poland", "Ukraine"], isFeatured: true })` is called
- **THEN** the query contains `isFeatured=true`, and `countries` decodes to `Poland,Ukraine`

### Requirement: Community details
`communities.getById(id, { entityType? })` SHALL send `GET /v2/communities/<id>?entityType=<entityType>`. `entityType` defaults to `COMMUNITY`. It resolves to the community details, including chat, payment accounts and embedded tournaments.

#### Scenario: Default entity type
- **WHEN** `communities.getById(171)` is called
- **THEN** a `GET /v2/communities/171?entityType=COMMUNITY` is sent

#### Scenario: Internal club entity
- **WHEN** `communities.getById(5, { entityType: "INTERNAL_CLUB" })` is called
- **THEN** the query is `entityType=INTERNAL_CLUB`

### Requirement: Community races
`communities.getRaces(id, { entityType? })` SHALL send `GET /communities/<id>/races`, with `entityType` only when it is given. It resolves to an array of races, each with `id`, `communityId`, `internalClubId`, `name`, `startDate`, `endDate` and `status`.

#### Scenario: List races
- **WHEN** `communities.getRaces(171)` is called
- **THEN** a `GET /communities/171/races` is sent

#### Scenario: Races of an internal club entity
- **WHEN** `communities.getRaces(5, { entityType: "INTERNAL_CLUB" })` is called
- **THEN** the query is exactly `entityType=INTERNAL_CLUB`

### Requirement: Community players
`communities.getPlayers(id, params)` SHALL send `GET /communities/<id>/players` with `page=1` and `limit=30` by default. Given `page`, `limit`, `ratingType`, `query`, `entityType`, `gender`, `raceId`, `sortName` and `sort` values override or extend these.

#### Scenario: Default pagination
- **WHEN** `communities.getPlayers(171)` is called
- **THEN** the query is `page=1&limit=30`

#### Scenario: Race ranking
- **WHEN** `communities.getPlayers(171, { ratingType: "race" })` is called
- **THEN** the query contains `ratingType=race`, `page=1` and `limit=30`

#### Scenario: Search players of a race
- **WHEN** `communities.getPlayers(171, { query: "anna", raceId: 3 })` is called
- **THEN** the query is exactly `limit=30&page=1&query=anna&raceId=3`

### Requirement: Community notification setting
`communities.getNotificationSettings(id, { entityType? })` SHALL send `GET /communities/<id>/notifications`, with `entityType` only when it is given, and resolve to `{ enabled: boolean }`.

#### Scenario: Read setting
- **WHEN** `communities.getNotificationSettings(171)` is called
- **THEN** a `GET /communities/171/notifications` is sent

#### Scenario: Setting for an internal club entity
- **WHEN** `communities.getNotificationSettings(5, { entityType: "INTERNAL_CLUB" })` is called
- **THEN** the query is exactly `entityType=INTERNAL_CLUB`
