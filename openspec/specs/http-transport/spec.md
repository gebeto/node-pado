# http-transport Specification

## Purpose

Defines how the client serializes requests and interprets responses: query encoding, JSON bodies, response parsing, error reporting, and cancellation.

## Requirements

### Requirement: Query string serialization
The client SHALL drop query parameters whose value is `undefined` or `null`. It SHALL join array values with commas and URL-encode all values. When no parameters remain, it SHALL add no `?` to the URL.

#### Scenario: Nullish values dropped
- **WHEN** a request has query `{ a: 1, b: undefined, c: null }`
- **THEN** the URL ends with `?a=1`

#### Scenario: Array joined with commas
- **WHEN** a request has query `{ entityTypes: ["COMMUNITY", "INTERNAL_CLUB"] }`
- **THEN** the query string decodes to `entityTypes=COMMUNITY,INTERNAL_CLUB`

#### Scenario: Empty query
- **WHEN** a request has no query values left after dropping nullish ones
- **THEN** the URL has no `?`

### Requirement: JSON request bodies
When a request has a body, the client SHALL send it as JSON with `Content-Type: application/json`. A request without a body SHALL be sent with no body. Its `Content-Type` SHALL be omitted, except on the token-refresh call (see session-auth).

#### Scenario: POST with body
- **WHEN** `users.registerDevice({ token: "t" })` is called
- **THEN** the request body is `{"token":"t"}` and `Content-Type` is `application/json`

#### Scenario: GET without body
- **WHEN** any `GET` endpoint is called
- **THEN** no body and no `Content-Type` header are sent

### Requirement: Response body parsing
The client SHALL return the parsed JSON when a successful response body is valid JSON. It SHALL return `undefined` when the body is empty and the raw text when the body is not JSON.

#### Scenario: JSON response
- **WHEN** the server answers `200` with `{"total":3}`
- **THEN** the call resolves to `{ total: 3 }`

#### Scenario: Empty response
- **WHEN** the server answers `201` with an empty body
- **THEN** the call resolves to `undefined`

#### Scenario: Non-JSON response
- **WHEN** the server answers `200` with `OK`
- **THEN** the call resolves to the string `"OK"`

### Requirement: Typed API errors
A non-2xx response that is not handled by token refresh SHALL reject with a `PadoApiError`. The error carries `status`, the parsed `body`, the raw `response`, `method` and `url`. Its message SHALL include the method, URL, status and the server `message`. An array `message` is joined with `, `. When the body has no message, the HTTP status text is used.

#### Scenario: Server error with message
- **WHEN** the server answers `403` with `{"statusCode":403,"message":"Non-real user cannot authenticate","error":"Forbidden"}`
- **THEN** the call rejects with a `PadoApiError` whose `status` is `403`, whose `body.message` is the server message, and whose `message` contains `403` and `Non-real user cannot authenticate`

#### Scenario: Validation error with message array
- **WHEN** the server answers `400` with `message: ["a must be set", "b must be a number"]`
- **THEN** the error message contains `a must be set, b must be a number`

### Requirement: Request cancellation
Every endpoint method SHALL accept an optional final argument `{ signal?: AbortSignal }` and pass the signal to the underlying fetch.

#### Scenario: Abort signal forwarded
- **WHEN** an endpoint is called with `{ signal }` as its last argument
- **THEN** the fetch call receives that same signal

### Requirement: Generic request escape hatch
The client SHALL expose a public `request(method, path, options)` for endpoints it does not wrap. It accepts `GET`, `POST`, `PUT`, `PATCH` and `DELETE`, plus `query`, `body`, `headers`, `signal` and `skipAuth`. It SHALL use the same headers, auth, refresh and error handling as the wrapped endpoints.

#### Scenario: Unwrapped endpoint
- **WHEN** `request("GET", "/some/path", { query: { x: 1 } })` is called
- **THEN** a `GET` is sent to `<baseUrl>/some/path?x=1` with the standard headers and the parsed body is returned
