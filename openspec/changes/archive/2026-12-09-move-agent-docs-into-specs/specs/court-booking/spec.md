## MODIFIED Requirements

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
