# Tasks

All test data is synthetic. Copy nothing from `pado-login.chlz/`: no tokens, emails, phone numbers, names, IDs or UUIDs.

## 1. Session tokens from `access_token`

- [x] 1.1 In `src/PadoClient.ts` `storeTokensFrom`, read the access token from `body.access_token`, falling back to `body.accessToken`. Update the JSDoc on `auth.login` / `auth.updateTokens` to drop "response shape is not confirmed" for login. Verify with `bun test`.
- [x] 1.2 Add tests in `test/PadoClient.test.ts` / `test/extended-endpoints.test.ts` for each new or changed scenario: "Server token format" (body `access_token` + HttpOnly `Set-Cookie`), "Snake-case token wins" (account-auth), and "Snake-case access token" and "Snake-case preferred" (session-auth). Keep the existing camelCase tests passing. Verify with `bun test`.

## 2. Account and user types

- [x] 2.1 In `src/types/users.ts`, move the profile fields of `User` into a new `UserProfile`, with `firstName`, `lastName` and `phone` typed as `string | null`. Make `User extends UserProfile` add `followersCount`, `followingCount` and `isFollow`. Add `UserRecord`, the flat row from `PUT /users/rating`: `country`, `countryId`, `city`, `cityId`, `nationalityCountryId`, `telegramChatId`, and no `location`. Verify with `bun run typecheck`.
- [x] 2.2 Replace `LoginBody` / `RegistrationBody` with `{ email: string; password: string }`, and `AuthSessionResponse` with `{ access_token: string; user: UserProfile }`. Add `phone`, `rating`, `countryId` and `cityId` to `UpdateProfileBody`. Add `SmsVerificationResult { message; phoneNumber }` and `RatingScaleResponse { ratingScale: RatingScale }`. Verify with `bun run typecheck`.
- [x] 2.3 In `PadoClient.ts`: `sms.checkVerificationCode` returns `SmsVerificationResult`, `users.updateRatingScale` returns `RatingScaleResponse`, and `users.updateProfile` returns `UserProfile`. Fix any existing tests or `test/types.check.ts` lines that relied on the old types. Verify with `bun run typecheck && bun test`.
- [x] 2.4 Add tests for the account-auth scenarios "Login result", "Verified phone result" and "Onboarding profile". In `test/types.check.ts`, add: `User` is assignable to `UserProfile`, and `@ts-expect-error` on reading `followersCount` from `AuthSessionResponse["user"]`. Verify with `bun run typecheck && bun test`.
- [x] 2.5 In the README, replace the "Login is unverified" gotcha with the confirmed behavior (`{ access_token, user }`, refresh token via HttpOnly cookie, unreadable in browsers). Add a migration note for `AuthSessionResponse` and the nullable `firstName`/`lastName`/`phone`. Update the account section of the API reference. Verify by reading the rendered README section.

## 3. Locations

- [x] 3.1 In `src/types/locations.ts`, replace `LocationCountryItem` with `LocationCountry & { dialCode: string }`, and `LocationCityItem` with `LocationCity & { stateId: number | null }`. Leave `LocationStateItem` as is. Update the file header comment. Verify with `bun run typecheck`.
- [x] 3.2 Add a type check in `test/types.check.ts` that `LocationCountryItem["dialCode"]` is `string`. Update the README locations reference if it mentions "not confirmed". Verify with `bun run typecheck`.

## 4. Open unions and shape fixes

- [x] 4.1 Add `RatingGrade = OpenUnion<"A+"|"A"|"A-"|"B+"|"B"|"B-"|"C+"|"C"|"C-"|"D+"|"D"|"D-">` to `common.ts` and use it for `RatingObj.grade`. Create `src/types/rating.ts` (it imports `RatingGrade`) and export it from `src/types/index.ts`. Verify with `bun run typecheck`.
- [x] 4.2 Add `ClubFacilityType` (`cafe`, `coaches`, `dressing_rooms`, `equipment_rental`, `parking`, `relax_zone`, `restrooms`, `showers`, `sports_shop`, `tournaments`) to `clubs.ts`. Use it for `facilities` in `ClubBase` and `TournamentClub`. Verify with `bun run typecheck`.
- [x] 4.3 Add `CoachLevel` (`Beginner`, `Intermediate`, `Advanced`, `Kids`) and `CoachFormat` (`individual`, `group`, `matchplay`) to `misc.ts`. Use them in `Coach.levels`, `Coach.format`, and in `ListCoachesParams.levels` / `ListAllCoachesParams.levels`. Verify with `bun run typecheck`.
- [x] 4.4 In `tournaments.ts`: add `super_winners_court` to `TournamentFormat`. Add `TournamentRatingType` (`silver`) and `TournamentRatingGroup` (`intermediate`) and use them, nullable, for `tournamentRatingType` / `tournamentRatingGroup`. Make `PaymentObj.serviceFee` `ServiceFee | null`. Verify with `bun run typecheck`.
- [x] 4.5 In `misc.ts`, type `AppNews.meta.entityType` as `EntityType`. Verify with `bun run typecheck`.
- [x] 4.6 In `test/types.check.ts`, cover the api-typings scenarios: "Known grade autocompletes", "Future facility still accepted" (`"sauna"` assignable) and "Service fee null". Update the README Types section with the new unions. Verify with `bun run typecheck`.

## 5. Transport: DELETE with body

- [x] 5.1 Change the private `del(path, call?)` to `del(path, body?, call?)` and update the reviews `remove` caller. Verify with `bun test`: the existing review-delete test still passes, and it sends no body.

## 6. Player rating endpoints (new capability `player-rating`)

- [x] 6.1 Add `Questionnaire`, `QuestionnaireBlock`, `QuestionnaireQuestion`, `QuestionnaireOption`, `QuestionnaireAnswer`, `QuestionnaireResult` (`grade: RatingGrade`) and `RatingGradeBand` to `src/types/rating.ts`, and export them. Verify with `bun run typecheck`.
- [x] 6.2 Add a `readonly questionnaire` namespace with `get({ lang } = {}, call?)` (`lang` defaults to `opts.locale ?? "en"`) and `submit(answers, call?)`. Add `users.getRatingGrades(call?)` and `users.updateRating(userId, rating, call?)` (returns `UserRecord`). Each method gets a JSDoc line naming its endpoint. Verify with `bun run typecheck`.
- [x] 6.3 Add tests in `test/extended-endpoints.test.ts` for every player-rating scenario: "Default language", "Explicit language", "Submit answers", "Fetch grade bands" and "Save questionnaire result". Verify with `bun test`.
- [x] 6.4 Document the four methods in the README API reference. Verify by reading the section.

## 7. Player stats endpoints (new capability `player-stats`)

- [x] 7.1 Add `TournamentStreak`, `TournamentStreaks`, `UserTournamentStatistic` (string counters in `tournaments`, `number | null` in `matches`, `ratingHistory: RatingHistoryEntry[]`) and `UserTournamentStatisticParams` to `tournaments.ts`. Add the placeholders `TournamentPartner`, `TournamentOpponent` and `RatingHistoryEntry`, marked `TODO: response shape not confirmed`. Export them all. Verify with `bun run typecheck`.
- [x] 7.2 Add `tournaments.getStreaks(userUuid)`, `getUserStatistic(userId, { lastMatches = 10 })`, `getUserPartners(userId)` and `getUserOpponents(userId)`, each with a JSDoc endpoint line. Verify with `bun run typecheck`.
- [x] 7.3 Add tests for every player-stats scenario: "Streaks by UUID", "Default match window", "Custom match window", "Partners" and "Opponents". In `test/types.check.ts`, add the api-typings "Partner placeholder" scenario. Verify with `bun run typecheck && bun test`.
- [x] 7.4 Document the four methods in the README. Verify by reading the section.

## 8. Device unregistration (notifications)

- [x] 8.1 Add `users.unregisterDevice(body: RegisterDeviceBody, call?)` → `DELETE /users/device`. Add `liveActivities.unregisterPushToStartToken(body: PushToStartTokenDeleteBody, call?)` → `DELETE /live-activities/push-to-start-token`, with a new `PushToStartTokenDeleteBody = Pick<PushToStartTokenBody, "deviceId" | "attributesType">` in `misc.ts`. Both return `Promise<void>`. Verify with `bun run typecheck`.
- [x] 8.2 Add tests for "Unregister FCM token" (method, path, body, `content-type: application/json`) and "Unregister push-to-start token" (a `204` resolves to `undefined`). Document both in the README. Verify with `bun test`.

## 9. Integration and docs

- [x] 9.1 Update the endpoint count from 108 to 117 in `README.md` and `AGENTS.md`. Add `player-rating` and `player-stats` to the AGENTS.md spec table. Update AGENTS.md "Known gaps": login, registration and `update-tokens` notes, and add partners/opponents/rating history to the placeholders. Verify with `grep -n "117 endpoints" README.md AGENTS.md`.
- [x] 9.2 Run `bun run typecheck && bun test` and `openspec validate confirm-types-from-app-capture --strict`. All must pass.
- [x] 9.3 Run `git status` and confirm that `pado-login.chlz/`, `.env` and `pado.ts` are untracked or ignored. Search the diff for JWT prefixes (`eyJ`), email addresses and phone numbers from the capture, and find none.

## Workflow follow-up

- Archive the change after review so the deltas sync into `openspec/specs/`.
