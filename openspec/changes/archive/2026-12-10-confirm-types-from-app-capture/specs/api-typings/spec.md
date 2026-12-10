# Spec Delta

## MODIFIED Requirements

### Requirement: Placeholder types for unobserved shapes
Response shapes seen only as empty collections SHALL be typed as open records (`Record<string, unknown>`) marked TODO. This applies to bookings, open matches, trainings, community races, assistant conversations, tournament partners and opponents, and rating-history entries. The `update-tokens` response SHALL stay a best-guess type, because only an error response was observed.

#### Scenario: Placeholder accepts any object
- **WHEN** the server returns an open match with any fields
- **THEN** the value is assignable to `OpenMatch` without a type error

#### Scenario: Partner placeholder
- **WHEN** the server returns a partner item with any fields
- **THEN** the value is assignable to the partner item type without a type error

## ADDED Requirements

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
