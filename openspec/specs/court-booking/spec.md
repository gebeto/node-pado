# court-booking Specification

## Purpose

Covers finding free court slots and running the booking lifecycle: listing a club's bookings, previewing the price, creating, paying for and cancelling a booking, and listing rentable equipment.

## Requirements

### Requirement: Available slots (v1)
`slots.available(params)` SHALL send `GET /slots/available` with the given `date`, `duration`, `timeFrom`, `timeTo`, `courtType`, `enrollment`, `country` and `city`. A non-empty `clubIds` array SHALL use the repeated-key array format.

#### Scenario: Slots for two clubs
- **WHEN** `slots.available({ clubIds: [1, 2], date: "2026-01-10", duration: 90 })` is called
- **THEN** the query is exactly `clubIds=1&clubIds=2&date=2026-01-10&duration=90`

### Requirement: Available slots (v2)
`slots.availableV2(params)` SHALL send `GET /v2/slots/available` with the required `dateFrom` and `dateTo` and the given `duration`, `courtType`, `enrollment`, `sport`, `countryId` and `cityId`. A non-empty `clubIds` array SHALL use the repeated-key array format.

#### Scenario: City-wide search
- **WHEN** `slots.availableV2({ dateFrom: "2026-01-10", dateTo: "2026-01-11", countryId: 1, cityId: 2 })` is called
- **THEN** the query is exactly `cityId=2&countryId=1&dateFrom=2026-01-10&dateTo=2026-01-11`

### Requirement: Club bookings
`bookings.listForClub({ clubId, from, to })` SHALL send `GET /v2/bookings` with `clubId`, `from` and `to`. It resolves to the raw response object, whose `bookings` holds the bookings.

#### Scenario: Club day bookings
- **WHEN** `bookings.listForClub({ clubId: 5, from: "2026-01-10T00:00:00Z", to: "2026-01-11T00:00:00Z" })` is called
- **THEN** a `GET /v2/bookings` is sent with exactly those three query keys

### Requirement: Create booking
`bookings.create(body)` SHALL send `POST /bookings` with `body` as JSON, and resolve to the response body.

#### Scenario: Create booking
- **WHEN** `bookings.create({ courtId: 1, startTime: "2026-01-10T10:00:00Z", endTime: "2026-01-10T11:30:00Z" })` is called
- **THEN** a `POST /bookings` is sent with that JSON body

### Requirement: Cancel booking
`bookings.cancel(bookingId)` SHALL send `PATCH /bookings/<bookingId>/cancel` with no body, and resolve to `void`.

#### Scenario: Cancel booking
- **WHEN** `bookings.cancel(33)` is called
- **THEN** a `PATCH /bookings/33/cancel` is sent with no body

### Requirement: Booking price preview
`bookings.pricePreview(body)` SHALL send `POST /bookings/price-preview` with `body` as JSON. The body may hold `courtId`, `startTime`, `endTime`, `playerIds`, `coachId`, `coachServicePricingId`, `isSplitPayment` and `equipments` (`{ equipmentId, quantity }[]`). It resolves to the response body.

#### Scenario: Preview with equipment
- **WHEN** `bookings.pricePreview({ courtId: 1, startTime: "s", endTime: "e", equipments: [{ equipmentId: 2, quantity: 1 }] })` is called
- **THEN** a `POST /bookings/price-preview` is sent with that JSON body

### Requirement: Booking payment
`bookings.initiatePayment(body)` SHALL send `POST /bookings/initiate-payment` with `body` as JSON, and resolve to the response body.

#### Scenario: Initiate payment
- **WHEN** `bookings.initiatePayment({ bookingId: 33 })` is called
- **THEN** a `POST /bookings/initiate-payment` is sent with the body `{ "bookingId": 33 }`

### Requirement: Rentable equipment
`bookings.listEquipment(params)` SHALL send `GET /bookings/equipments` with `internalClubId` and the given `startTime` and `endTime`. When `courtId` is given it SHALL be sent and `sports` omitted. Otherwise a non-empty `sports` array SHALL be sent comma-joined. The client SHALL return every item the server sends, including items with `isVisible: false`; hiding them is left to the caller.

#### Scenario: Court takes precedence
- **WHEN** `bookings.listEquipment({ internalClubId: 5, courtId: 9, sports: ["padel"] })` is called
- **THEN** the query is exactly `courtId=9&internalClubId=5`

#### Scenario: Sports filter
- **WHEN** `bookings.listEquipment({ internalClubId: 5, sports: ["padel", "tennis"] })` is called
- **THEN** the query is exactly `internalClubId=5&sports=padel%2Ctennis`

#### Scenario: Hidden items returned
- **WHEN** the server answers with two items, one with `isVisible: false`
- **THEN** the call resolves to both items
