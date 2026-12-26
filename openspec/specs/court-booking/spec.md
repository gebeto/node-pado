# court-booking Specification

## Purpose

Covers finding free court slots and running the booking lifecycle: listing a club's bookings, previewing the price, creating, paying for and cancelling a booking, and listing rentable equipment.

## Requirements

### Requirement: Available slots (v1)
`slots.available(params)` SHALL send `GET /slots/available` with the given `date`, `duration`, `timeFrom`, `timeTo`, `courtType`, `enrollment`, `country`, `city`, `countryId`, `cityId`, `numberOfCourts` and `sport`. A non-empty `clubIds` array SHALL use the repeated-key array format.

#### Scenario: Slots for two clubs
- **WHEN** `slots.available({ clubIds: [1, 2], date: "2026-01-10", duration: 90 })` is called
- **THEN** the query is exactly `clubIds=1&clubIds=2&date=2026-01-10&duration=90`

#### Scenario: City-wide padel slots
- **WHEN** `slots.available({ date: "2026-01-10", cityId: 2, sport: "padel", numberOfCourts: 2 })` is called
- **THEN** the query is exactly `cityId=2&date=2026-01-10&numberOfCourts=2&sport=padel`

### Requirement: Available slots (v2)
`slots.availableV2(params)` SHALL send `GET /v2/slots/available` with the required `dateFrom` and `dateTo` and the given `duration`, `courtType`, `enrollment`, `sport`, `countryId`, `cityId`, `country`, `city` and `numberOfCourts`. A non-empty `clubIds` array SHALL use the repeated-key array format.

#### Scenario: City-wide search
- **WHEN** `slots.availableV2({ dateFrom: "2026-01-10", dateTo: "2026-01-11", countryId: 1, cityId: 2 })` is called
- **THEN** the query is exactly `cityId=2&countryId=1&dateFrom=2026-01-10&dateTo=2026-01-11`

#### Scenario: Several courts
- **WHEN** `slots.availableV2({ dateFrom: "2026-01-10", dateTo: "2026-01-11", numberOfCourts: 2 })` is called
- **THEN** the query contains `numberOfCourts=2`

### Requirement: Club bookings
`bookings.listForClub({ clubId, from, to, page?, limit?, status?, coachId? })` SHALL send `GET /v2/bookings` with `clubId`, `from` and `to`, plus each of `page`, `limit`, `status` and `coachId` only when given. It resolves to the raw response object: `bookings` holds the bookings and `courtOccupancySummary` the per-court occupancy.

#### Scenario: Club day bookings
- **WHEN** `bookings.listForClub({ clubId: 5, from: "2026-01-10T00:00:00Z", to: "2026-01-11T00:00:00Z" })` is called
- **THEN** a `GET /v2/bookings` is sent with exactly those three query keys

#### Scenario: Bookings of one coach
- **WHEN** `bookings.listForClub({ clubId: 5, from: "f", to: "t", coachId: 8, page: 2 })` is called
- **THEN** the query is exactly `clubId=5&coachId=8&from=f&page=2&to=t`

### Requirement: Create booking
`bookings.create(body)` SHALL send `POST /bookings` with `body` as JSON, and resolve to the response body. The body requires `courtId`, `startTime`, `endTime` and `totalAmount`. The optional fields are those of the server's `CreateBookingDto`.

#### Scenario: Create booking
- **WHEN** `bookings.create({ courtId: 1, startTime: "2026-01-10T10:00:00Z", endTime: "2026-01-10T11:30:00Z", totalAmount: 40 })` is called
- **THEN** a `POST /bookings` is sent with that JSON body

### Requirement: Cancel booking
`bookings.cancel(bookingId, { cancelThisAndFollowing?, refundStatus? })` SHALL send `PATCH /bookings/<bookingId>/cancel` with the query `cancelThisAndFollowing=<value>`, which defaults to `false`. When `refundStatus` is given, the JSON body SHALL be `{ "refundStatus": <refundStatus> }`; otherwise no body is sent. It resolves to `void`.

#### Scenario: Cancel booking
- **WHEN** `bookings.cancel(33)` is called
- **THEN** a `PATCH /bookings/33/cancel?cancelThisAndFollowing=false` is sent with no body

#### Scenario: Cancel a recurring series with refund
- **WHEN** `bookings.cancel(33, { cancelThisAndFollowing: true, refundStatus: "REFUND_WALLET" })` is called
- **THEN** a `PATCH /bookings/33/cancel?cancelThisAndFollowing=true` is sent with the body `{ "refundStatus": "REFUND_WALLET" }`

### Requirement: Booking price preview
`bookings.pricePreview(body)` SHALL send `POST /bookings/price-preview` with `body` as JSON. All body fields are optional: `courtId`, `startTime`, `endTime`, `playerIds`, `coachId`, `coachServicePricingId`, `isSplitPayment`, `passId` and `equipments` (`{ equipmentId, quantity }[]`). It resolves to the price breakdown, including `total`, `chargeTotal` and `equipments`.

#### Scenario: Preview with equipment
- **WHEN** `bookings.pricePreview({ courtId: 1, startTime: "s", endTime: "e", equipments: [{ equipmentId: 2, quantity: 1 }] })` is called
- **THEN** a `POST /bookings/price-preview` is sent with that JSON body

#### Scenario: Preview with a pass
- **WHEN** `bookings.pricePreview({ courtId: 1, passId: 4 })` is called
- **THEN** the JSON body is `{ "courtId": 1, "passId": 4 }`

### Requirement: Booking payment
`bookings.initiatePayment(body)` SHALL send `POST /bookings/initiate-payment` with `body` as JSON, and resolve to `{ payment_type, data }`. The body requires `courtId`, `startTime` and `endTime`. The optional fields are those of the server's `InitiateBookingPaymentDto`.

#### Scenario: Initiate payment
- **WHEN** `bookings.initiatePayment({ courtId: 1, startTime: "s", endTime: "e" })` is called
- **THEN** a `POST /bookings/initiate-payment` is sent with that JSON body

### Requirement: Rentable equipment
`bookings.listEquipment(params)` SHALL send `GET /bookings/equipments` with the required `startTime` and `endTime` and the given `internalClubId`. When `courtId` is given it SHALL be sent and `sports` omitted. Otherwise a non-empty `sports` array SHALL be sent comma-joined. The client SHALL return every item the server sends, including items with `isVisible: false`; hiding them is left to the caller.

#### Scenario: Court takes precedence
- **WHEN** `bookings.listEquipment({ internalClubId: 5, courtId: 9, sports: ["padel"], startTime: "s", endTime: "e" })` is called
- **THEN** the query is exactly `courtId=9&endTime=e&internalClubId=5&startTime=s`

#### Scenario: Sports filter
- **WHEN** `bookings.listEquipment({ internalClubId: 5, sports: ["padel", "tennis"], startTime: "s", endTime: "e" })` is called
- **THEN** the query is exactly `endTime=e&internalClubId=5&sports=padel%2Ctennis&startTime=s`

#### Scenario: Court without club id
- **WHEN** `bookings.listEquipment({ courtId: 9, startTime: "s", endTime: "e" })` is called
- **THEN** the query is exactly `courtId=9&endTime=e&startTime=s`

#### Scenario: Hidden items returned
- **WHEN** the server answers with two items, one with `isVisible: false`
- **THEN** the call resolves to both items
