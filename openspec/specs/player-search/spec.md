# player-search Specification

## Purpose

Lets clients find players by name and narrow the players list by location name or a free-text search. This extends the leaderboard behavior described by the baseline `players` capability.

## Requirements

### Requirement: Player search
`users.search(query, params)` SHALL send `GET /v2/users/search` with `query`, `page` (default `1`) and `limit` (default `20`). It SHALL also send `tournament_id` when `params.tournamentId` is given, `community_id` when `params.communityId` is given, and each of `type`, `id` and `gender` when given. It resolves to the raw response object, whose `search_result` holds the matching players and whose optional `suggested_users` holds suggestions.

#### Scenario: Default paging
- **WHEN** `users.search("anna")` is called
- **THEN** the query is exactly `limit=20&page=1&query=anna`

#### Scenario: Scoped to a tournament
- **WHEN** `users.search("anna", { tournamentId: 9 })` is called
- **THEN** the query contains `tournament_id=9`

#### Scenario: Players to add to an open match
- **WHEN** `users.search("anna", { communityId: 7, type: "open_match", id: 42, gender: "female" })` is called
- **THEN** the query contains `community_id=7`, `type=open_match`, `id=42` and `gender=female`

### Requirement: Players list name and text filters
`users.list(params)` SHALL also accept `country`, `city` and `search` strings. Each one SHALL be sent only when it is a non-empty string. The existing `countryId`, `cityId`, `page` and `limit` behavior is unchanged.

#### Scenario: Text search
- **WHEN** `users.list({ search: "anna", city: "Lviv" })` is called
- **THEN** the query is exactly `city=Lviv&search=anna`

#### Scenario: Empty search ignored
- **WHEN** `users.list({ search: "" })` is called
- **THEN** a `GET /v2/users` is sent with no query string
