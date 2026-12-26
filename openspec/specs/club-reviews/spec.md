# club-reviews Specification

## Purpose

Lets clients read and manage the user's reviews of unified clubs. Clubs are addressed by composite id (`int-<id>` or `ext-<id>`) and reviews by numeric id.

## Requirements

### Requirement: List club reviews
`reviews.list(compositeId, params)` SHALL send `GET /unified-clubs/<compositeId>/reviews` with the given `page` and `limit` as the query. `compositeId` SHALL be URL-encoded in the path. It SHALL resolve to the review page `{ items, averageRating, reviewsCount, averageRatings, myReview?, meta }`. Each item has `id`, `compositeId`, `text`, `rating`, `ratings`, `createdAt`, `updatedAt`, `isOwn` and `user`.

#### Scenario: Reviews of an internal club
- **WHEN** `reviews.list("int-12", { page: 1 })` is called
- **THEN** a `GET /unified-clubs/int-12/reviews?page=1` is sent

#### Scenario: Review page passes through
- **WHEN** the server answers with `{ "items": [], "averageRating": 4.5, "reviewsCount": 0, "averageRatings": {}, "meta": {} }`
- **THEN** the call resolves to that object unchanged

### Requirement: Create club review
`reviews.create(compositeId, body)` SHALL send `POST /unified-clubs/<compositeId>/reviews` with `body` as JSON, and resolve to the created review. The body SHALL be `{ text, ratings }`, where `ratings` holds the per-criterion scores `courts`, `staff`, `lockerRooms`, `value` and `access`.

#### Scenario: Create review
- **WHEN** `reviews.create("ext-3", { text: "Nice", ratings: { courts: 5, staff: 4, lockerRooms: 3, value: 4, access: 5 } })` is called
- **THEN** a `POST /unified-clubs/ext-3/reviews` is sent with that JSON body

### Requirement: Update club review
`reviews.update(reviewId, body)` SHALL send `PUT /unified-clubs/reviews/<reviewId>` with `body` as JSON, and resolve to the updated review. The body has the same `{ text, ratings }` shape as review creation.

#### Scenario: Update review
- **WHEN** `reviews.update(77, { text: "Better", ratings: { courts: 4, staff: 4, lockerRooms: 4, value: 4, access: 4 } })` is called
- **THEN** a `PUT /unified-clubs/reviews/77` is sent with that JSON body

### Requirement: Delete club review
`reviews.delete(reviewId)` SHALL send `DELETE /unified-clubs/reviews/<reviewId>` with no body, and resolve to `void`.

#### Scenario: Delete review
- **WHEN** `reviews.delete(77)` is called
- **THEN** a `DELETE /unified-clubs/reviews/77` is sent with no body
