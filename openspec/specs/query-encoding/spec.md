# query-encoding Specification

## Purpose

Defines how array-valued query parameters are put on the wire, so each endpoint can use the array format the Pado backend expects from it.

## Requirements

### Requirement: Repeated-key array parameters
When a request selects the repeated-key array format, every element of an array query value SHALL be sent as its own `key=value` pair, in order, under the same key. An empty array SHALL send no pair for that key. `undefined` and `null` values SHALL still be dropped.

#### Scenario: Two club ids
- **WHEN** a request with query `{ clubIds: [1, 2] }` uses the repeated-key format
- **THEN** the query string is `clubIds=1&clubIds=2`

#### Scenario: Single element
- **WHEN** a request with query `{ clubIds: [7] }` uses the repeated-key format
- **THEN** the query string is `clubIds=7`

#### Scenario: Empty array
- **WHEN** a request with query `{ clubIds: [], page: 1 }` uses the repeated-key format
- **THEN** the query string is `page=1`

### Requirement: Comma format stays the default
Requests that do not select an array format SHALL keep joining array values with commas, so every endpoint that existed before this change sends exactly the same query string as before.

#### Scenario: Default format
- **WHEN** a request with query `{ entityTypes: ["COMMUNITY", "INTERNAL_CLUB"] }` selects no array format
- **THEN** the query string is `entityTypes=COMMUNITY%2CINTERNAL_CLUB`

### Requirement: Array format on the generic request
The public `request()` escape hatch SHALL accept an array-format option with the values `comma` and `repeat`, and apply it to that request's query.

#### Scenario: Escape hatch with repeat
- **WHEN** `request("GET", "/x", { query: { ids: [1, 2] }, arrayFormat: "repeat" })` is called
- **THEN** a `GET /x?ids=1&ids=2` is sent
