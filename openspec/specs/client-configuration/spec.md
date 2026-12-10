# client-configuration Specification

## Purpose

Defines how a consumer configures the Pado API client and which defaults it applies so requests look like they come from the Pado iOS app (v2.0.6), in any JavaScript runtime.

## Requirements

### Requirement: Configurable base URL
The client SHALL send requests to `https://api.pado.app` by default. When a consumer passes `baseUrl`, the client SHALL use it instead, with any trailing slashes removed.

#### Scenario: Default base URL
- **WHEN** a client is created without `baseUrl` and calls `GET /settings/currencies`
- **THEN** the request URL is `https://api.pado.app/settings/currencies`

#### Scenario: Custom base URL with trailing slash
- **WHEN** a client is created with `baseUrl: "https://example.test//"`
- **THEN** requests go to `https://example.test/<path>` with no doubled slash

### Requirement: App-identity headers
Every request SHALL include `Accept: application/json`, `app-version`, `app-locale` and `user-type`. Their defaults are `2.0.6`, `en` and `ios`, and the `appVersion`, `locale` and `userType` options override them.

#### Scenario: Default identity headers
- **WHEN** a client created with no options sends a request
- **THEN** the request carries `app-version: 2.0.6`, `app-locale: en`, `user-type: ios` and `Accept: application/json`

#### Scenario: Overridden identity headers
- **WHEN** a client is created with `appVersion: "9.9.9"`, `locale: "uk"` and `userType: "android"`
- **THEN** each request carries those values instead of the defaults

### Requirement: Custom headers
Headers passed in the `headers` client option SHALL be sent on every request and override the default identity headers. Headers passed on a single low-level request SHALL override all other headers for that request only.

#### Scenario: Client-wide extra header
- **WHEN** a client is created with `headers: { "x-test": "1" }`
- **THEN** every request carries `x-test: 1`

#### Scenario: Per-request header wins
- **WHEN** a low-level request passes a header that the client also sets
- **THEN** the per-request value is sent

### Requirement: Pluggable fetch
The client SHALL send every request through the `fetch` option when one is given, and through the global `fetch` otherwise. The global is looked up when each request is made, not when the client is created.

#### Scenario: Injected fetch
- **WHEN** a client is created with a custom `fetch` function
- **THEN** every request goes through that function and the global `fetch` is never called

### Requirement: Refresh-token transport per runtime
Outside browsers, the client SHALL send the active session's refresh token as `Cookie: refreshToken=<token>`. In browsers it SHALL omit the `Cookie` header and send requests with `credentials: "include"`. The `sendCookieHeader` client option overrides the header behavior. When the session holds no refresh token, no `Cookie` header SHALL be sent.

#### Scenario: Non-browser runtime
- **WHEN** a client whose session holds a refresh token runs where no global `document` exists
- **THEN** requests carry `Cookie: refreshToken=<token>`

#### Scenario: Browser runtime
- **WHEN** a client whose session holds a refresh token runs where a global `document` exists and `sendCookieHeader` is not set
- **THEN** requests carry no `Cookie` header and use `credentials: "include"`

#### Scenario: Explicit opt-out
- **WHEN** a client is created with `sendCookieHeader: false` outside a browser
- **THEN** no `Cookie` header is sent

#### Scenario: No refresh token
- **WHEN** a client with an anonymous session runs outside a browser
- **THEN** no `Cookie` header is sent

### Requirement: Runtime-agnostic, dependency-free distribution
The library SHALL have no runtime dependencies and SHALL use only web-standard APIs, so it runs on Bun, Node 18+, browsers and React Native. It SHALL be published as TypeScript source with a single entry point that re-exports the client, the session classes, the error class, helpers and all types.

#### Scenario: Package entry point
- **WHEN** a consumer imports from the package root
- **THEN** `PadoClient`, `TokenSession`, `AnonymousSession`, `PadoApiError`, `buildQuery`, `decodeJwt`, the `PadoSession` type and all API types are available

#### Scenario: No runtime-specific imports
- **WHEN** the library source is inspected
- **THEN** it contains no `node:*` imports and no `Bun.*` API usage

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
