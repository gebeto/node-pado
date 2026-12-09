# tournament-play Specification

## Purpose

Covers tournament discovery and participation on the v2 web API: filtered search, detail, community tournaments, stats and matches, joining, and paying the entry fee. It sits alongside the feed-style `typed` endpoints from the baseline `events` capability.

## Requirements

### Requirement: Tournament search
`tournaments.list(params)` SHALL send `GET /v2/tournament` with only the given filters: `dateFrom`, `dateTo`, `ratingFrom`, `ratingTo`, `enrollment`, `privacy`, `is_created_by_me`, `is_show_filled_out`, `city`, `country`, `compositeClubId`, `status` and `limit`. Field names SHALL be sent as written here.

#### Scenario: Upcoming public tournaments
- **WHEN** `tournaments.list({ privacy: "all", is_show_filled_out: true, dateFrom: "2026-01-10", status: "created,in_progress,draw", limit: 12 })` is called
- **THEN** the query holds exactly those five keys and values, with `is_show_filled_out=true`

#### Scenario: No filters
- **WHEN** `tournaments.list()` is called
- **THEN** a `GET /v2/tournament` is sent with no query string

### Requirement: Tournament search array filters
In `tournaments.list`, a non-empty `format` array SHALL use the repeated-key array format, and a non-empty `communityIds` array SHALL be sent comma-joined.

#### Scenario: Communities and formats
- **WHEN** `tournaments.list({ communityIds: [171, 172], format: ["americano", "mexicano"] })` is called
- **THEN** the query contains `communityIds=171%2C172` and `format=americano&format=mexicano`

### Requirement: Tournament detail
`tournaments.getById(id)` SHALL send `GET /v2/tournament/<id>`.

#### Scenario: Detail
- **WHEN** `tournaments.getById(500)` is called
- **THEN** a `GET /v2/tournament/500` is sent

### Requirement: Community tournaments
`communities.getTournaments(communityId, { status })` SHALL send `GET /v2/communities/<communityId>/tournaments`, with `status` in the query only when it is given.

#### Scenario: Finished tournaments of a community
- **WHEN** `communities.getTournaments(171, { status: "finished" })` is called
- **THEN** a `GET /v2/communities/171/tournaments?status=finished` is sent

### Requirement: Tournament stats and matches
`tournaments.getStats(id, { gender })` SHALL send `GET /tournament/<id>/stats`, with `gender` in the query only when it is given. `tournaments.getMatches(id)` SHALL send `GET /tournament/<id>/matches`.

#### Scenario: Stats filtered by gender
- **WHEN** `tournaments.getStats(500, { gender: "female" })` is called
- **THEN** a `GET /tournament/500/stats?gender=female` is sent

#### Scenario: Matches
- **WHEN** `tournaments.getMatches(500)` is called
- **THEN** a `GET /tournament/500/matches` is sent

### Requirement: Join tournament
`tournaments.join(body)` SHALL send `POST /tournament/add-player-with-position` with `body` as JSON, and resolve to the response body.

#### Scenario: Join
- **WHEN** `tournaments.join({ tournamentId: 500, position: 1 })` is called
- **THEN** a `POST /tournament/add-player-with-position` is sent with that JSON body

### Requirement: Tournament payment
`tournaments.initiatePayment(body)` SHALL send `POST /tournament/initiate-payment` with `body` as JSON, and resolve to the response body.

#### Scenario: Pay entry fee
- **WHEN** `tournaments.initiatePayment({ tournamentId: 500 })` is called
- **THEN** a `POST /tournament/initiate-payment` is sent with the body `{ "tournamentId": 500 }`
