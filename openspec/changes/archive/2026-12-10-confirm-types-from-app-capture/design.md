# Design

## Context

The source is a local Charles session export at `pado-login.chlz/`, which is gitignored by `*.chlz`. It holds `<n>-meta.json` files plus request and response bodies for 96 calls from iOS app 2.0.6. Two bodies are gzip-encoded (`*-res-enc.dat`). The export holds real JWTs, an email, a phone number, and real names of other players. It is input for the shapes only. None of it may appear in code, tests, docs or these artifacts. Tests use synthetic values.

The type changes follow the `api-typings` rules: raw field names, open unions for server strings, `| null` for fields seen as `null`, and `?` for fields seen missing. See the proposal for the full list of gaps.

## Goals / Non-Goals

**Goals:**
- Login and registration actually store the access token.
- Every shape the capture confirms replaces its guessed or placeholder type.
- Every endpoint in the capture is wrapped, following the existing namespace and signature conventions.

**Non-Goals:**
- No change to refresh-token handling in browsers. The refresh cookie is HttpOnly, so scripts can't read it, and the browser keeps it through `credentials: "include"`.
- No new types for responses seen only as empty lists.
- No live calls to the write endpoints (`PUT /users/rating`, `POST /questionnaire/submit`, the `DELETE`s). They are verified with mock fetch only.

## Decisions

### Token field: prefer `access_token`, keep `accessToken` as fallback
`storeTokensFrom` (used by `startSession` and `auth.updateTokens`) reads `body.access_token` first, then `body.accessToken`. Login and registration were both seen returning `access_token`. The `update-tokens` success body has never been seen, so the camelCase fallback stays to avoid breaking a shape that might still be in use. Alternative: switch to `access_token` only. Rejected, because it could break refresh with no evidence about that shape.

### `UserProfile` base type instead of making the follower fields optional on `User`
Login, registration and `PUT /v2/users` return the profile without `followersCount`, `followingCount` and `isFollow`. Making those fields optional on `User` would weaken `users.getById`, which always returns them. So the profile fields move to `UserProfile`, and `User extends UserProfile` adds the follower fields. Existing `User` consumers see no change.

The row returned by `PUT /users/rating` is a different, flat entity: it has `country`/`countryId`/`city`/`cityId`, `nationalityCountryId` and `telegramChatId`, and no `location`. It gets its own `UserRecord` interface. Deriving it with `Omit` from `UserProfile` would be harder to read than writing the fields out.

`firstName`, `lastName` and `phone` came back as `null` right after registration, but `User` types them as non-null `string`. Per the nullable rule, `UserProfile` types these three as `string | null`. `User` inherits that. This loosens `User` a little, but a freshly registered account really does return them as `null` from `GET /v2/users/:id`, so the type matches reality.

### Where the new endpoints live
| Endpoint | Method | Why there |
|---|---|---|
| `GET /questionnaire`, `POST /questionnaire/submit` | new `questionnaire.get` / `submit` namespace | Its own resource. `get({ lang })` defaults `lang` like `app.getSoftUpdate` does. |
| `GET /users/rating-grades`, `PUT /users/rating` | `users.getRatingGrades`, `users.updateRating(userId, rating)` | Under `/users`, next to `updateRatingScale`. Required args first, per the conventions. |
| `GET /v2/tournament/streaks`, `…/tournament-statistic`, `…/partners`, `…/opponents` | `tournaments.getStreaks(userUuid)`, `getUserStatistic(userId, { lastMatches })`, `getUserPartners(userId)`, `getUserOpponents(userId)` | The paths sit under `/tournament`. The `User` prefix keeps them apart from the per-tournament `getStats` / `getMatches`. |
| `DELETE /users/device` | `users.unregisterDevice({ token })` | Mirrors `registerDevice`. |
| `DELETE /live-activities/push-to-start-token` | `liveActivities.unregisterPushToStartToken({ deviceId, attributesType })` | Mirrors `registerPushToStartToken`. |

`getUserStatistic` defaults `lastMatches` to `10`, as the app sends it. This matches how other methods mirror the app's defaults (`page=1`, `limit=10`).

### DELETE with a JSON body
The private `del(path, call?)` sends no body. It becomes `del(path, body?, call?)`, and the single existing caller (reviews delete) is updated. The request pipeline already sets `Content-Type: application/json` whenever a body is present, so this needs no transport change. The `http-transport` "JSON request bodies" requirement already covers it.

### Types layout
- New `src/types/rating.ts`: `RatingGrade` (open union), `RatingGradeBand`, `Questionnaire`, `QuestionnaireBlock`, `QuestionnaireQuestion`, `QuestionnaireOption`, `QuestionnaireAnswer`, `QuestionnaireResult`.
- `src/types/tournaments.ts`: `TournamentStreak`, `TournamentStreaks`, `UserTournamentStatistic`, `UserTournamentStatisticParams`, and the placeholders `TournamentPartner`, `TournamentOpponent` and `RatingHistoryEntry`.
- Unions sit next to their domain: `ClubFacilityType` in `clubs.ts`, `CoachLevel` / `CoachFormat` in `misc.ts`, `TournamentRatingType` / `TournamentRatingGroup` in `tournaments.ts`.
- `RatingGrade` itself lives in `common.ts` next to `RatingObj`, and `rating.ts` imports it from there, so there is no import cycle.
- The `tournaments` counters (`tournamentsPlayed` and the other placement counters) stay `string`, because the server sends numeric strings. The client does not transform responses.

### Response bodies of `void` endpoints
`DELETE /users/device` answers `200` with an empty body, and the Live Activity `DELETE` answers `204`. `parseBody` already returns `undefined` for both, so the methods are typed `Promise<void>`.

## Risks / Trade-offs

- [`AuthSessionResponse` loses `accessToken`/`refreshToken`/the index signature, so consumer code reading them stops compiling] → This is intentional. The fields were never returned. The README migration note points to `getTokens()`.
- [`User.firstName`/`lastName`/`phone` become nullable, so strict consumers get new null checks] → This matches real data for new accounts. The change is called out in the README.
- [Enum lists come from one city's data, so other values exist] → All the unions are open (`OpenUnion`), so unseen values still type-check.
- [The `update-tokens` shape is still unverified] → The camelCase fallback stays, and the spec keeps calling it best-guess.
- [Browser login can't read the HttpOnly refresh cookie, so `refreshToken` stays unset and auto-refresh on 401 is skipped in browsers] → Existing behavior, out of scope. Document it in the README caveat.

## Migration Plan

This is a type-level breaking change in a `0.0.x` package, with no runtime migration. Bump the patch or minor version when publishing. The README "Login" caveat is replaced with the confirmed behavior and a short note on `access_token`.
