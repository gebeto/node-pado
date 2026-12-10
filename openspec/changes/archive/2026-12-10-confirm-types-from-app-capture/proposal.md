# Proposal

## Why

A Charles capture of the iOS app (v2.0.6) covers a full session: registration, phone verification, onboarding, the home screen, profile stats, logout and login. It confirms response shapes the client has only guessed so far, and it shows that email login is broken. The server returns the token as `access_token`, but the client only reads `accessToken`, so `auth.login()` and `auth.register()` never store the access token. The capture also shows 9 endpoints the client doesn't wrap yet, and several server strings that are currently typed as plain `string` but have a small, known set of values.

## What Changes

- **Session tokens (bug fix)**: login, registration and `update-tokens` read the access token from `access_token`, and fall back to `accessToken`. The refresh token still comes from the body or the `refreshToken` `Set-Cookie`. The capture shows that login and registration send the refresh token only as an HttpOnly cookie.
- **Confirmed account shapes** (replacing guesses):
  - `LoginBody` and `RegistrationBody` become `{ email, password }`.
  - **BREAKING (types)**: `AuthSessionResponse` becomes `{ access_token: string; user: UserProfile }`, and its guessed `accessToken`, `refreshToken` and index-signature fields go away.
  - `sms.checkVerificationCode` resolves to `{ message, phoneNumber }` instead of `void`.
  - `users.updateRatingScale` resolves to `{ ratingScale }` instead of `unknown`.
  - `users.updateProfile` resolves to `UserProfile`. `UpdateProfileBody` gains `phone`, `rating`, `countryId` and `cityId`.
- **User type split**: a new `UserProfile` holds the profile fields without `followersCount`, `followingCount` and `isFollow`. Login, registration and profile-update responses omit those three fields. `User` (`GET /v2/users/:id`) extends `UserProfile` and adds them. A new `UserRecord` types the flat user row returned by `PUT /users/rating`, which has `country`, `countryId`, `city`, `cityId`, `nationalityCountryId` and `telegramChatId` instead of `location`.
- **Confirmed location items**: `LocationCountryItem` becomes `{ id, name, isoCode, dialCode }` and `LocationCityItem` becomes `{ id, name, timezone, stateId }`. Both stop being partial open records. States stay unconfirmed.
- **New open unions** used in place of raw `string`:
  - `RatingGrade`: `A+` … `D-`, 12 grades. Used in `RatingObj.grade`, rating grades and questionnaire results.
  - `ClubFacilityType`: `cafe`, `coaches`, `dressing_rooms`, `equipment_rental`, `parking`, `relax_zone`, `restrooms`, `showers`, `sports_shop`, `tournaments`. Used in club `facilities`.
  - `CoachLevel`: `Beginner`, `Intermediate`, `Advanced`, `Kids`. Used in `Coach.levels` and coach filters.
  - `CoachFormat`: `individual`, `group`, `matchplay`. Used in `Coach.format`.
  - `TournamentRatingType` (`silver`) and `TournamentRatingGroup` (`intermediate`), for the tournament rating fields.
  - `TournamentFormat` gains `super_winners_court`.
  - `AppNews.meta.entityType` uses `EntityType`.
  - `PaymentObj.serviceFee` becomes nullable, because the server sent `null`.
- **New endpoints (9)**, which bring coverage from 108 to 117:
  - `GET /questionnaire` and `POST /questionnaire/submit`: the onboarding level questionnaire and its scored result.
  - `GET /users/rating-grades`: the table of grade bands.
  - `PUT /users/rating`: set a user's rating.
  - `GET /v2/tournament/streaks`: the longest win and loss streaks, looked up by user UUID.
  - `GET /v2/tournament/user/:id/tournament-statistic`: placements, match totals and rating history.
  - `GET /tournament/user/:id/partners` and `GET /tournament/user/:id/opponents`: placeholder item types, because only empty lists were seen.
  - `DELETE /users/device`: unregister an FCM token.
  - `DELETE /live-activities/push-to-start-token`: unregister a Live Activity token.

Out of scope: bookings, open matches, trainings, notifications and assistant conversations. The capture only shows these as empty lists, so their placeholders stay. The capture's raw data stays local and is not committed.

## Capabilities

### New Capabilities
- `player-rating`: self-assessment of a player's level, covering the level questionnaire and its submission, the grade-band table, and setting the rating.
- `player-stats`: per-player tournament history, covering win and loss streaks, the tournament statistic, and frequent partners and opponents.

### Modified Capabilities
- `account-auth`: login and registration take the access token from `access_token`. Confirmed request bodies and response shapes for login, registration, SMS check, rating scale and profile update.
- `session-auth`: a new requirement that the token refresh call reads `access_token` first and falls back to `accessToken`.
- `notifications`: unregistering FCM device tokens and Live Activity push-to-start tokens.
- `geo-locations`: confirmed country items (with `dialCode`) and city items (with `stateId`).
- `api-typings`: the new open unions, the `UserProfile` / `User` / `UserRecord` split, nullable `serviceFee`, and partners/opponents added to the list of placeholder types.

## Impact

- `src/PadoClient.ts`:
  - token parsing in `storeTokensFrom`
  - the private `del` helper, which gains an optional JSON body
  - new methods: `users.getRatingGrades` / `updateRating` / `unregisterDevice`, a new `questionnaire` namespace, `tournaments.getStreaks` / `getUserStatistic` / `getUserPartners` / `getUserOpponents`, and `liveActivities.unregisterPushToStartToken`
  - changed return types for the SMS check, rating scale and profile update
- `src/types/{common,users,misc,clubs,tournaments,locations}.ts`, plus a new `src/types/rating.ts`, with exports added to the barrel.
- Tests: `test/extended-endpoints.test.ts`, `test/endpoints.test.ts`, `test/PadoClient.test.ts` and `test/types.check.ts`.
- Docs: README (endpoint list, count, the login caveat) and AGENTS.md (count, known gaps).
- Consumers who read `accessToken` / `refreshToken` from the `auth.login()` / `auth.register()` result have to switch to `access_token` or `getTokens()`.
