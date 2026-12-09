## ADDED Requirements

### Requirement: Nullable response fields
A response field that the server has returned as `null` SHALL be typed as its expected value type plus `| null`, never as plain `null`. A field the server has omitted from some responses SHALL be optional (`?`).

#### Scenario: Field seen as null
- **WHEN** the server returns a user whose `description` is `null`
- **THEN** `User["description"]` is `string | null`, so both `null` and a string type-check

### Requirement: Weekday name casing
Club working hours SHALL type the day as a lowercase weekday name (for example `monday`). Price slot days SHALL be typed as capitalized weekday names (for example `Monday`). The client SHALL pass both through unchanged.

#### Scenario: Mixed casing preserved
- **WHEN** the server returns an internal club with working hours for `monday` and a price slot for `Monday`
- **THEN** the resolved club exposes `day: "monday"` and `days: ["Monday"]` exactly as sent

### Requirement: Tournament type hierarchy
The tournament summary embedded in community details SHALL be typed as `TournamentBase`. The tournament returned by the `typed()` tournament feed SHALL be typed as `Tournament`, which extends `TournamentBase` with fields such as `community`, `currency`, `paymentObj`, `players`, `recurrence`, `user_status` and `isRegistrationOpen`.

#### Scenario: Feed tournament usable as base
- **WHEN** a consumer passes a `Tournament` from `tournaments.typed()` to a function that takes `TournamentBase`
- **THEN** the code compiles

#### Scenario: Embedded tournament lacks feed fields
- **WHEN** a consumer reads `players` from a tournament in `CommunityDetails.tournaments`
- **THEN** it is a type error
