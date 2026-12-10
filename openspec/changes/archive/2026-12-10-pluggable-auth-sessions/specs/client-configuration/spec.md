# Spec Delta

## MODIFIED Requirements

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
