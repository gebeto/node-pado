# players Specification

## Purpose

Covers player-facing people data: individual user profiles (including the current user), the players leaderboard, and the coaches directory.

## Requirements

### Requirement: User profile by id
`users.getById(userId)` SHALL send `GET /v2/users/<userId>` and resolve to the full user profile.

#### Scenario: Fetch a profile
- **WHEN** `users.getById(123)` is called
- **THEN** a `GET /v2/users/123` is sent

### Requirement: Current user profile
`users.me()` SHALL fetch the profile of the user identified by the access token's `sub` claim, using `GET /v2/users/<sub>`. When no user id can be resolved from the access token, it SHALL throw an error synchronously and send no request.

#### Scenario: Resolved current user
- **WHEN** the access token's `sub` is `42` and `users.me()` is called
- **THEN** a `GET /v2/users/42` is sent

#### Scenario: No access token
- **WHEN** a client without an access token calls `users.me()`
- **THEN** an error is thrown and no request is sent

### Requirement: Players leaderboard
`users.list(params)` SHALL send `GET /v2/users` with only the `countryId`, `cityId`, `page` and `limit` values that were given, and no defaults. It resolves to an array of leaderboard entries.

#### Scenario: Filtered leaderboard
- **WHEN** `users.list({ cityId: 5, limit: 20 })` is called
- **THEN** the query is exactly `cityId=5&limit=20`

### Requirement: Coaches directory
`coaches.list(params)` SHALL send `GET /v2/coaches` with the given `countryId`, `cityId`, `limit` and `sorting`. A given `rating` SHALL be formatted with exactly one decimal place.

#### Scenario: Rating formatting
- **WHEN** `coaches.list({ rating: 0, sorting: "rating" })` is called
- **THEN** the query contains `rating=0.0` and `sorting=rating`

#### Scenario: Rating omitted
- **WHEN** `coaches.list({})` is called
- **THEN** the query has no `rating` parameter
