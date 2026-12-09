# club-reviews Specification

## Purpose

Lets clients read and manage the user's reviews of unified clubs. Clubs are addressed by composite id (`int-<id>` or `ext-<id>`) and reviews by numeric id.

## Requirements

### Requirement: List club reviews
`reviews.list(compositeId, params)` SHALL send `GET /unified-clubs/<compositeId>/reviews` with the given parameters as the query. `compositeId` SHALL be URL-encoded in the path.

#### Scenario: Reviews of an internal club
- **WHEN** `reviews.list("int-12", { page: 1 })` is called
- **THEN** a `GET /unified-clubs/int-12/reviews?page=1` is sent

### Requirement: Create club review
`reviews.create(compositeId, body)` SHALL send `POST /unified-clubs/<compositeId>/reviews` with `body` as JSON, and resolve to the response body.

#### Scenario: Create review
- **WHEN** `reviews.create("ext-3", { rating: 5, text: "Nice" })` is called
- **THEN** a `POST /unified-clubs/ext-3/reviews` is sent with that JSON body

### Requirement: Update club review
`reviews.update(reviewId, body)` SHALL send `PUT /unified-clubs/reviews/<reviewId>` with `body` as JSON, and resolve to the response body.

#### Scenario: Update review
- **WHEN** `reviews.update(77, { rating: 4 })` is called
- **THEN** a `PUT /unified-clubs/reviews/77` is sent with the body `{ "rating": 4 }`

### Requirement: Delete club review
`reviews.delete(reviewId)` SHALL send `DELETE /unified-clubs/reviews/<reviewId>` with no body, and resolve to `void`.

#### Scenario: Delete review
- **WHEN** `reviews.delete(77)` is called
- **THEN** a `DELETE /unified-clubs/reviews/77` is sent with no body
