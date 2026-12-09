# Tasks

Every test uses the mock `fetch` from `test/helpers.ts` with placeholder data only. No live calls go to write endpoints. Each group adds its rows to the API tables in `README.md` and `AGENTS.md`.

## 1. Transport foundations

- [x] 1.1 Add `arrayFormat?: "comma" | "repeat"` to `RequestOptions`, and a `{ arrayFormat }` argument to `buildQuery` in `src/http.ts` (repeat mode appends each element; an empty array emits nothing). Thread it through `send()` and `request()`. Verify with new `http-transport` tests covering every `query-encoding` scenario, plus the existing comma tests still passing under `bun test`.
- [x] 1.2 Add private `put`/`patch`/`del` helpers, an optional array-format argument on private `get`, a module-local `clean()` that drops `""`/`null`/`undefined`, and private `storeTokensFrom(res, body): boolean` and `clearTokens()`. Refactor `auth.updateTokens` onto `storeTokensFrom` without changing its behavior. Verify that all existing `session-auth` tests pass unchanged with `bun test`.
- [x] 1.3 Add a `PagedResult<T>` type and new empty type files `src/types/{booking,leagues,locations,analytics}.ts`, registered in the `src/types/index.ts` barrel. Verify with `bun run typecheck`.
- [x] 1.4 In `AGENTS.md`, document the per-endpoint array format (repeat vs comma) under "API quirks and gotchas" and add the web bundle as a second endpoint source in the project overview. Verify by reading the updated sections.

## 2. Account & auth (`account-auth`, `player-search`)

- [x] 2.1 Add the types `LoginBody`, `RegistrationBody`, `AuthSessionResponse` (a documented guess), `RatingScale`, `UpdateProfileBody`, `UserSearchParams`, `UserSearchItem` and `UserSearchResponse`. Extend `ListUsersParams` with `country`, `city` and `search`. Verify with `bun run typecheck`.
- [x] 2.2 Implement `auth.login`, `auth.register` (skipAuth plus token storage), `auth.logout` (clears tokens only on success), `auth.me` and `auth.oauthUrl`. Verify with tests for every `account-auth` login, registration, session-token, logout, me and OAuth scenario under `bun test`.
- [x] 2.3 Add the `sms` namespace (`initiateVerification` with trimmed or empty body, `checkVerificationCode`), and `users.updateProfile` and `users.updateRatingScale`. Verify with tests for the SMS, profile and rating-scale scenarios under `bun test`.
- [x] 2.4 Implement `users.search` (defaults `page=1, limit=20`, `tournamentId` sent as `tournament_id`). Make `users.list` send `country`, `city` and `search` only when they are non-empty. Verify with tests for every `player-search` scenario, plus the baseline leaderboard test still passing.
- [x] 2.5 Add the auth, SMS and user rows to the API tables in `README.md` and `AGENTS.md`. Note the guessed login response under the auth quirks, and the new `users.search` default in the defaults table. Verify the tables list every method added in this group.

## 3. Clubs & reviews (`club-catalog`, `club-reviews`)

- [x] 3.1 Add the club types: `UnifiedClubsParams`, `ClubMapItem`, `PriceGridItem`, `ClubFacility`, `ExternalClubDetails`, `InternalClubDetails`, `InternalClubSport`, `MarketingConsent`, `ClubReview`, `ReviewListParams` and `ReviewBody` (placeholders with TODO comments where the bundle shows no fields). Verify with `bun run typecheck`.
- [x] 3.2 Implement `clubs.listPaged`, `clubs.priceGrid` (defaults `page=1, limit=12`, repeated-key arrays), `clubs.map`, `clubs.getFacilities`, `clubs.listExternal` and `clubs.getExternalById`. Verify with tests for every corresponding `club-catalog` scenario under `bun test`.
- [x] 3.3 Add the `internalClubs` namespace, including `setMarketingConsent` sending `PATCH { granted }`. Verify with tests for the internal-club and marketing-consent scenarios.
- [x] 3.4 Add the `reviews` namespace (`list`/`create` with a URL-encoded composite id, `update` via PUT, `delete` via DELETE). Verify with tests for every `club-reviews` scenario.
- [x] 3.5 Add the club, internal-club and review rows to the `README.md` and `AGENTS.md` tables, and the `listPaged`/`priceGrid` defaults to the defaults table. Verify the tables are complete for this group.

## 4. Booking (`court-booking`)

- [x] 4.1 Add the booking types in `src/types/booking.ts`: `AvailableSlotsParams`, `AvailableSlotsV2Params`, `AvailableSlot`, `ClubBookingsParams`, `ClubBookingsResponse`, `CreateBookingBody`, `PricePreviewBody`, `EquipmentSelection`, `PricePreview`, `InitiatePaymentBody`, `PaymentInitiation`, `EquipmentParams` and `Equipment`. Verify with `bun run typecheck`.
- [x] 4.2 Add the `slots` namespace (`available`, `availableV2`, with repeated-key `clubIds`). Verify with tests for both slot scenarios.
- [x] 4.3 Implement `bookings.listForClub`, `create`, `cancel` (PATCH, no body), `pricePreview`, `initiatePayment` and `listEquipment` (`courtId` takes precedence; `sports` comma-joined). Verify with tests for every remaining `court-booking` scenario.
- [x] 4.4 Add the slot and booking rows to the `README.md` and `AGENTS.md` tables, and the `courtId`-over-`sports` rule to the quirks. Verify the tables are complete for this group.

## 5. Tournaments & leagues (`tournament-play`, `league-standings`)

- [x] 5.1 Add the types: `TournamentStatus`, `TournamentListParams` (exact snake_case keys), `TournamentDetails`, `TournamentStats`, `TournamentMatch`, `JoinTournamentBody`, and league types in `src/types/leagues.ts` (standings, matches, placements, schedule, squads, encounters). Verify with `bun run typecheck`.
- [x] 5.2 Implement `tournaments.list` (comma `communityIds` pre-joined, repeated `format`), `getById`, `getStats`, `getMatches`, `join`, `initiatePayment`, and `communities.getTournaments`. Verify with tests for every `tournament-play` scenario.
- [x] 5.3 Add the `championsLeague` and `teamLeague` namespaces (repeated-key `tournamentIds` on `getSchedule`). Verify with tests for every `league-standings` scenario.
- [x] 5.4 Add the tournament and league rows to the `README.md` and `AGENTS.md` tables. Extend the `communityIds` quirk to note that `/v2/tournament` is comma-joined. Verify the tables are complete for this group.

## 6. Coaches & locations (`coaching`, `geo-locations`)

- [x] 6.1 Add the types `ListAllCoachesParams`, `CoachDetails`, `CoachAvailabilityParams`, `CoachAvailability` and `CoachServicePricing`. Extend `ListCoachesParams` with `clubIds`, `internalClubIds`, `levels`, `languages` and `page`. Add the location types in `src/types/locations.ts`. Verify with `bun run typecheck`.
- [x] 6.2 Implement `coaches.listAll`, the extended `coaches.list` (repeated arrays, `rating` still `toFixed(1)`), `getById`, `getAvailability` and `getServicePricing`. Verify with tests for every `coaching` scenario, plus the baseline coaches test still passing.
- [x] 6.3 Add the `locations` namespace (`countries`, `countryStats`, `cities`, `states`). Verify with tests for every `geo-locations` scenario.
- [x] 6.4 Add the coach and location rows to the `README.md` and `AGENTS.md` tables. Verify the tables are complete for this group.

## 7. Analytics (`analytics`)

- [x] 7.1 Add placeholder analytics param and response types in `src/types/analytics.ts`, including `TopClubsResponse<T>` (an array or a `{ data, total, page, limit }` envelope). Verify with `bun run typecheck`.
- [x] 7.2 Add the `analytics` and `internalAnalytics` namespaces, using `clean()` on filter params and comma-joined `sources`. Verify with tests for every `analytics` scenario, including the raw pass-through of an array from `topClubs`.
- [x] 7.3 Add the analytics rows to the `README.md` and `AGENTS.md` tables, with a note that they probably need an admin or club-owner role. Verify the tables are complete for this group.

## 8. Integration

- [x] 8.1 Extend `test/types.check.ts`: `clubs.listPaged` items narrow on `type`; `users.search` exposes `search_result` and rejects `searchResult` (`@ts-expect-error`); `TournamentStatus` accepts an unknown string; `TopClubsResponse` accepts both shapes. Verify with `bun run typecheck`.
- [x] 8.2 Check that every new type and namespace is reachable from the package entry (`import { PadoClient, type PagedResult, … } from "./index.ts"`), and update the endpoint count and the "Known gaps" list in `README.md` and `AGENTS.md`. Verify with `bun run typecheck && bun test`, both passing with no failures.

## Workflow follow-up

- Archive `baseline-current-state` before archiving this change, so its capabilities exist in `openspec/specs/`.
- Archive this change once it is implemented and reviewed.
