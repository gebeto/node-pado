# player-stats Specification

## Purpose

Exposes a player's tournament history as the app's profile screen shows it: win and loss streaks, placement and match totals, rating history, and frequent partners and opponents.

## Requirements

### Requirement: Win and loss streaks
`tournaments.getStreaks(userUuid)` SHALL send `GET /v2/tournament/streaks?userUuid=<userUuid>`. The user is identified by the profile's `uuid`, not its numeric id. It resolves to `{ maxWinStreak, maxLostStreak }`. Each streak has `count`, `days`, and nullable `dateFrom` and `dateTo`.

#### Scenario: Streaks by UUID
- **WHEN** `tournaments.getStreaks("00000000-0000-0000-0000-000000000000")` is called
- **THEN** a `GET /v2/tournament/streaks` is sent with the query exactly `userUuid=00000000-0000-0000-0000-000000000000`

### Requirement: Tournament statistic
`tournaments.getUserStatistic(userId, { lastMatches })` SHALL send `GET /v2/tournament/user/<userId>/tournament-statistic`. `lastMatches` SHALL default to `10`. It resolves to `{ ratingHistory, tournaments, matches }`. The counters in `tournaments` are numeric strings, as sent by the server. The counters in `matches` are numbers, or `null` when the player has no matches.

#### Scenario: Default match window
- **WHEN** `tournaments.getUserStatistic(7)` is called
- **THEN** a `GET /v2/tournament/user/7/tournament-statistic?lastMatches=10` is sent

#### Scenario: Custom match window
- **WHEN** `tournaments.getUserStatistic(7, { lastMatches: 20 })` is called
- **THEN** the query is exactly `lastMatches=20`

### Requirement: Frequent partners and opponents
`tournaments.getUserPartners(userId, { filter? })` SHALL send `GET /tournament/user/<userId>/partners`, and `tournaments.getUserOpponents(userId, { filter? })` SHALL send `GET /tournament/user/<userId>/opponents`. Each sends `filter` (known values `won`, `lost`, `draw`) only when it is given. Both resolve to a list of items with `userId`, `firstName`, `lastName`, `photoLink`, `rating`, `alternativeRating`, `matchesCount` and `isDeleted`.

#### Scenario: Partners
- **WHEN** `tournaments.getUserPartners(7)` is called
- **THEN** a `GET /tournament/user/7/partners` is sent with no query string

#### Scenario: Opponents
- **WHEN** `tournaments.getUserOpponents(7)` is called
- **THEN** a `GET /tournament/user/7/opponents` is sent with no query string

#### Scenario: Partners in won matches
- **WHEN** `tournaments.getUserPartners(7, { filter: "won" })` is called
- **THEN** the query is exactly `filter=won`
