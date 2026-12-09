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
