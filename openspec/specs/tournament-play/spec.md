# tournament-play Specification

## Purpose

Covers tournament discovery and participation on the v2 web API: filtered search, detail, community tournaments, stats and matches, joining, and paying the entry fee. It sits alongside the feed-style `typed` endpoints from the baseline `events` capability.

## Requirements

### Requirement: Tournament search
`tournaments.list(params)` SHALL send `GET /v2/tournament` with only the given filters: `dateFrom`, `dateTo`, `ratingFrom`, `ratingTo`, `alternativeRatingFrom`, `alternativeRatingTo`, `enrollment`, `privacy`, `is_created_by_me`, `is_show_filled_out`, `city`, `country`, `cityId`, `countryId`, `compositeClubId`, `status`, `isFeatured` and `limit`. Field names SHALL be sent as written here.

#### Scenario: Upcoming public tournaments
- **WHEN** `tournaments.list({ privacy: "all", is_show_filled_out: true, dateFrom: "2026-01-10", status: "created,in_progress,draw", limit: 12 })` is called
- **THEN** the query holds exactly those five keys and values, with `is_show_filled_out=true`

#### Scenario: No filters
- **WHEN** `tournaments.list()` is called
- **THEN** a `GET /v2/tournament` is sent with no query string

#### Scenario: Featured tournaments in a city
- **WHEN** `tournaments.list({ cityId: 2, isFeatured: true })` is called
- **THEN** the query is exactly `cityId=2&isFeatured=true`

### Requirement: Tournament search array filters
In `tournaments.list`, a non-empty `format` array SHALL use the repeated-key array format, and a non-empty `communityIds` array SHALL be sent comma-joined. `compositeClubId` SHALL accept a single string or an array of strings. An array SHALL use the repeated-key array format.

#### Scenario: Communities and formats
- **WHEN** `tournaments.list({ communityIds: [171, 172], format: ["americano", "mexicano"] })` is called
- **THEN** the query contains `communityIds=171%2C172` and `format=americano&format=mexicano`

#### Scenario: Several clubs
- **WHEN** `tournaments.list({ compositeClubId: ["int-1", "ext-2"] })` is called
- **THEN** the query is exactly `compositeClubId=int-1&compositeClubId=ext-2`

### Requirement: Tournament detail
`tournaments.getById(id)` SHALL send `GET /v2/tournament/<id>`.

#### Scenario: Detail
- **WHEN** `tournaments.getById(500)` is called
- **THEN** a `GET /v2/tournament/500` is sent

### Requirement: Community tournaments
`communities.getTournaments(communityId, { status })` SHALL send `GET /v2/communities/<communityId>/tournaments?status=<status>`. `status` is required.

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
`tournaments.join(body)` SHALL send `POST /tournament/add-player-with-position` with `body` as JSON, and resolve to the response body. The body requires `tournamentId`, `player1Id` and `role` (`player` or `waitlist`). It may hold `player2Id`, `placeholderName`, `pairId`, `squadId`, `player1Gender`, `player2Gender`, `position`, `payment_intent_id`, `invoice_id`, `needsInvoice` and `invoiceCompany`.

#### Scenario: Join
- **WHEN** `tournaments.join({ tournamentId: 500, player1Id: 7, role: "player", position: 1 })` is called
- **THEN** a `POST /tournament/add-player-with-position` is sent with that JSON body

### Requirement: Tournament payment
`tournaments.initiatePayment(body)` SHALL send `POST /tournament/initiate-payment` with `body` as JSON, and resolve to `{ payment_type, data }`. The body requires `tournamentId`, `paymentPlayerIds` and `redirectUrl`. It may hold `source`, `isWalletPayment` and `pairId`.

#### Scenario: Pay entry fee
- **WHEN** `tournaments.initiatePayment({ tournamentId: 500, paymentPlayerIds: [7], redirectUrl: "https://example.com/done" })` is called
- **THEN** a `POST /tournament/initiate-payment` is sent with that JSON body
