# api-typings Specification

## Purpose

Defines the public TypeScript type model that consumers code against. The types mirror real Pado API responses exactly and stay forward-compatible with values the server adds later.

## Requirements

### Requirement: Exported types for every endpoint
The package SHALL export a named TypeScript type for every endpoint's parameters, request body and response, along with the shared primitives those types use. Every wrapped endpoint SHALL return a promise of its declared response type.

#### Scenario: Typed response
- **WHEN** a consumer awaits `users.getById(1)`
- **THEN** the result is statically typed as `User` without a cast

### Requirement: Raw API field names
Response types SHALL use field names exactly as the API sends them, including inconsistent casing such as `photo_link`, `user_status`, `logo_link` and `club_info`. The client SHALL NOT rename or transform response fields.

#### Scenario: Snake-case field preserved
- **WHEN** the server returns a tournament with `user_status`
- **THEN** the resolved object and its type expose `user_status`, not `userStatus`

### Requirement: Open enum unions
Server-provided enum-like strings SHALL be typed as open unions. These list the known values for autocomplete and still accept any other string. Closed unions SHALL be used only for discriminators.

#### Scenario: Unknown enum value type-checks
- **WHEN** a consumer passes `type: "some_future_type"` to a `typed()` endpoint
- **THEN** the code compiles

### Requirement: Pagination envelope
Paginated endpoints SHALL resolve to `{ items: T[]; meta: { page, limit, totalItems, totalPages } }`. The notifications page SHALL also include `unreadCount`.

#### Scenario: Paginated news
- **WHEN** `app.getNews()` resolves
- **THEN** the result has `items` and `meta.totalPages`

### Requirement: Club discriminated union
A club SHALL be typed as a union of internal and external clubs, told apart by a closed `type` field (`"internal"` or `"external"`). Narrowing on `type` SHALL expose that variant's fields: `clubName`, `rules` and `priceSlots` for internal clubs; `name`, `address` and `bookingUrl` for external clubs.

#### Scenario: Narrowing on type
- **WHEN** a consumer checks `club.type === "internal"`
- **THEN** `club.clubName` is accessible without a cast, and `club.bookingUrl` is a type error

### Requirement: Placeholder types for unobserved shapes
Response shapes seen only as empty collections SHALL be typed as open records (`Record<string, unknown>`) marked TODO. This applies to bookings, open matches, trainings, community races and assistant conversations. The `update-tokens` response SHALL stay a best-guess type, because only an error response was observed.

#### Scenario: Placeholder accepts any object
- **WHEN** the server returns an open match with any fields
- **THEN** the value is assignable to `OpenMatch` without a type error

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
