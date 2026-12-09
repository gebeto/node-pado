## ADDED Requirements

### Requirement: Namespaced endpoint methods
The client SHALL group endpoint methods in read-only namespace objects named after the API area (for example `auth`, `users`, `clubs`, `bookings`, `tournaments`, `communities`). Methods SHALL be bound functions, so a method taken off its namespace keeps working.

#### Scenario: Detached method
- **WHEN** a consumer runs `const { getById } = client.users` and then calls `getById(1)`
- **THEN** a `GET /v2/users/1` is sent using that client's base URL and tokens

#### Scenario: Namespace cannot be reassigned
- **WHEN** a consumer writes `client.users = {}`
- **THEN** it is a type error

### Requirement: Endpoint method argument order
Every endpoint method SHALL take its required arguments first, then an optional params object, then optional call options (`{ signal?: AbortSignal }`) as the last argument. Omitting the params object SHALL apply the method's default params.

#### Scenario: Call options after defaulted params
- **WHEN** a consumer calls `app.getNews(undefined, { signal })`
- **THEN** the request uses the default `page=1&limit=10` and is cancelled when `signal` aborts
