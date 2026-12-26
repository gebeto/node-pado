# player-rating Specification

## Purpose

Lets a player work out and set their playing level the way the app's onboarding does: by answering the level questionnaire, reading the grade bands, and saving the resulting rating.

## Requirements

### Requirement: Level questionnaire
`questionnaire.get({ lang, block })` SHALL send `GET /questionnaire?lang=<lang>`, with `block` (1-based) only when it is given. `lang` SHALL default to the client's `locale` option, then to `en`. It resolves to `{ totalBlocks, blocks }`. Each block holds questions, and each question holds options with `id`, `key`, `label`, `points` and `iconUrl`.

#### Scenario: Default language
- **WHEN** a client without a `locale` option calls `questionnaire.get()`
- **THEN** a `GET /questionnaire?lang=en` is sent

#### Scenario: Explicit language
- **WHEN** `questionnaire.get({ lang: "uk" })` is called
- **THEN** the query is exactly `lang=uk`

#### Scenario: Single block
- **WHEN** `questionnaire.get({ lang: "en", block: 2 })` is called
- **THEN** the query is exactly `block=2&lang=en`

### Requirement: Questionnaire submission
`questionnaire.submit(answers)` SHALL send `POST /questionnaire/submit` with the JSON body `{ "answers": answers }`, where each answer is `{ questionId, optionId }`. It resolves to the scored result `{ totalScore, elo, alternativeRating, grade }`. Submitting does not change the user's rating by itself.

#### Scenario: Submit answers
- **WHEN** `questionnaire.submit([{ questionId: 1, optionId: 3 }])` is called
- **THEN** a `POST /questionnaire/submit` is sent with the body `{ "answers": [{ "questionId": 1, "optionId": 3 }] }`

### Requirement: Rating grade bands
`users.getRatingGrades()` SHALL send `GET /users/rating-grades` and resolve to a list of grade bands. Each band has `grade`, `color`, `minElo`, `maxElo`, `minAlternativeRating` and `maxAlternativeRating`.

#### Scenario: Fetch grade bands
- **WHEN** `users.getRatingGrades()` is called
- **THEN** a `GET /users/rating-grades` is sent with no query string

### Requirement: Set rating
`users.updateRating(userId, rating)` SHALL send `PUT /users/rating` with the JSON body `{ "rating": <rating>, "userId": <userId> }`. It resolves to the updated user row. This row is flat: it carries `country`, `countryId`, `city` and `cityId` instead of a nested `location`.

#### Scenario: Save questionnaire result
- **WHEN** `users.updateRating(7, 1300)` is called
- **THEN** a `PUT /users/rating` is sent with the body `{ "rating": 1300, "userId": 7 }`
