# communities Specification

## Purpose

Covers community data: typed community listings, community details, races, player rankings, and the user's notification preference for a community.

## Requirements

### Requirement: Community listings
`communities.typed({ type, entityTypes?, countryIds?, cityIds?, limit? })` SHALL send `GET /communities/typed`. Array parameters SHALL be joined with commas. Known `type` values are `all`, `my`, `admin` and `trending`. It resolves to an array of communities.

#### Scenario: Communities and internal clubs
- **WHEN** `communities.typed({ type: "my", entityTypes: ["COMMUNITY", "INTERNAL_CLUB"] })` is called
- **THEN** the query contains `type=my` and `entityTypes` decodes to `COMMUNITY,INTERNAL_CLUB`

### Requirement: Community details
`communities.getById(id, { entityType? })` SHALL send `GET /v2/communities/<id>?entityType=<entityType>`. `entityType` defaults to `COMMUNITY`. It resolves to the community details, including chat, payment accounts and embedded tournaments.

#### Scenario: Default entity type
- **WHEN** `communities.getById(171)` is called
- **THEN** a `GET /v2/communities/171?entityType=COMMUNITY` is sent

#### Scenario: Internal club entity
- **WHEN** `communities.getById(5, { entityType: "INTERNAL_CLUB" })` is called
- **THEN** the query is `entityType=INTERNAL_CLUB`

### Requirement: Community races
`communities.getRaces(id)` SHALL send `GET /communities/<id>/races` and resolve to an array of races. The race shape is not yet known.

#### Scenario: List races
- **WHEN** `communities.getRaces(171)` is called
- **THEN** a `GET /communities/171/races` is sent

### Requirement: Community players
`communities.getPlayers(id, params)` SHALL send `GET /communities/<id>/players` with `page=1` and `limit=30` by default. Given `page`, `limit` and `ratingType` values override or extend these.

#### Scenario: Default pagination
- **WHEN** `communities.getPlayers(171)` is called
- **THEN** the query is `page=1&limit=30`

#### Scenario: Race ranking
- **WHEN** `communities.getPlayers(171, { ratingType: "race" })` is called
- **THEN** the query contains `ratingType=race`, `page=1` and `limit=30`

### Requirement: Community notification setting
`communities.getNotificationSettings(id)` SHALL send `GET /communities/<id>/notifications` and resolve to `{ enabled: boolean }`.

#### Scenario: Read setting
- **WHEN** `communities.getNotificationSettings(171)` is called
- **THEN** a `GET /communities/171/notifications` is sent
