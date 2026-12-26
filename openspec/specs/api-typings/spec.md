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
Response shapes that neither the live API nor the server's OpenAPI description defines SHALL be typed as open records (`Record<string, unknown>`) marked TODO. This applies to bookings, because the OpenAPI `BookingEntity` has no properties. The `update-tokens` response SHALL stay a best-guess type, because only an error response was observed and the OpenAPI description defines no body.

#### Scenario: Placeholder accepts any object
- **WHEN** the server returns a booking with any fields
- **THEN** the value is assignable to `Booking` without a type error

#### Scenario: Partner placeholder
- **WHEN** the server returns a partner item with fields beyond the documented ones
- **THEN** the value is still assignable to the partner item type without a type error

#### Scenario: Former placeholder is now typed
- **WHEN** a consumer reads `matchesCount` from an item returned by `tournaments.getUserPartners()`
- **THEN** it is typed as `number` without a cast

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

### Requirement: Observed enum values
Open unions SHALL list every value observed from the live API. These include:
- rating grades `A+` through `D-`
- club facilities, coach levels and coach formats
- the tournament format `super_winners_court`
- tournament rating types and groups

`RatingObj.grade`, club `facilities`, `Coach.levels`, `Coach.format`, `TournamentBase.tournamentRatingType` / `tournamentRatingGroup` and `AppNews.meta.entityType` SHALL use these unions instead of plain `string`.

#### Scenario: Known grade autocompletes
- **WHEN** a consumer compares `user.ratingObj.grade === "C-"`
- **THEN** the code compiles, and `"C-"` is one of the union's listed members

#### Scenario: Future facility still accepted
- **WHEN** the server returns a club whose `facilities` includes `"sauna"`
- **THEN** the value is assignable to the club type without a type error

### Requirement: User profile variants
The full profile from `GET /v2/users/:id` SHALL be typed as `User`. The profile in login and registration responses, and the response of the profile update, SHALL be typed as `UserProfile`: the same fields without `followersCount`, `followingCount` and `isFollow`. `User` SHALL extend `UserProfile`. The flat user row returned by `PUT /users/rating` SHALL be typed as `UserRecord`. It has `country`, `countryId`, `city`, `cityId`, `nationalityCountryId` and `telegramChatId`, and no `location`.

#### Scenario: Full profile usable as profile
- **WHEN** a consumer passes a `User` to a function that takes `UserProfile`
- **THEN** the code compiles

#### Scenario: Login user lacks follower fields
- **WHEN** a consumer reads `followersCount` from the `user` of an `auth.login()` result
- **THEN** it is a type error

### Requirement: Nullable tournament service fee
`PaymentObj.serviceFee` SHALL be typed as nullable, because the tournament feed has returned it as `null`.

#### Scenario: Service fee null
- **WHEN** the server returns a tournament whose `paymentObj.serviceFee` is `null`
- **THEN** the value is assignable to `Tournament` without a type error

### Requirement: Types from the server OpenAPI description
When the live API has not shown a shape but the server's OpenAPI description defines it, the type SHALL follow that description. Field names and requiredness SHALL match it, `nullable` fields SHALL add `| null`, and enums SHALL become open unions. This covers open matches, trainings, community races, assistant conversations, partner/opponent items, rating-history items, club reviews, price preview, payment initiation, league views, analytics responses and `auth.me`.

#### Scenario: Optional DTO field
- **WHEN** the description marks `OpenMatchResponseDto.club` as not required
- **THEN** `OpenMatch["club"]` is optional

#### Scenario: Enum stays open
- **WHEN** the server returns a community race whose `status` is a value the description does not list
- **THEN** the value is assignable to `CommunityRace` without a type error

### Requirement: Typed request bodies from the OpenAPI description
The request bodies for booking creation, booking payment, booking price preview, tournament payment and tournament join SHALL be typed after the matching DTOs in the server's OpenAPI description. Required DTO fields SHALL be required properties, and unknown extra keys SHALL be rejected at compile time.

#### Scenario: Tournament payment body
- **WHEN** a consumer calls `tournaments.initiatePayment({ tournamentId: 1 })` without `paymentPlayerIds` and `redirectUrl`
- **THEN** it is a type error

#### Scenario: Unknown key rejected
- **WHEN** a consumer passes `{ courtId: 1, startTime: "s", endTime: "e", totalAmount: 10, foo: 1 }` to `bookings.create`
- **THEN** it is a type error

### Requirement: Typed analytics parameters and responses
Each analytics method SHALL accept a parameter type that lists the query keys the OpenAPI description gives for its endpoint, and SHALL resolve to that endpoint's response DTO type. `internalAnalytics.topClubs` SHALL keep accepting both the array and the envelope response.

#### Scenario: Market summary typed
- **WHEN** a consumer awaits `analytics.marketSummary({ from: "2026-01-01", to: "2026-01-31" })`
- **THEN** `totalClubs` on the result is typed as `number`
