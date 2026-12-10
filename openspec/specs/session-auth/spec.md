# session-auth Specification

## Purpose

Defines how the client gets the user's Pado session tokens from a pluggable session (anonymous or token-based), authenticates requests, refreshes expired tokens, and exposes information derived from them. Login and registration are covered by account-auth.

## Requirements

### Requirement: Token storage
The library SHALL provide `TokenSession`, which holds an access token and a refresh token. Both can be given to its constructor (`{ accessToken, refreshToken, autoRefresh, onTokensRefreshed }`) or set later with `setTokens`. `setTokens` SHALL update only the tokens that are passed (`undefined` keeps the current value). `getTokens` SHALL return the current pair, and `clear` SHALL remove both tokens. `autoRefresh` SHALL default to `true`.

#### Scenario: Partial update
- **WHEN** a `TokenSession` holding access `A1` and refresh `R1` calls `setTokens({ accessToken: "A2" })`
- **THEN** `getTokens()` returns `{ accessToken: "A2", refreshToken: "R1" }`

#### Scenario: Clear
- **WHEN** a `TokenSession` holding access `A1` and refresh `R1` calls `clear()`
- **THEN** `getTokens()` returns no access token and no refresh token

### Requirement: Bearer authentication
When the active session holds an access token, the client SHALL send `Authorization: Bearer <accessToken>` on every request, except requests marked `skipAuth`. When the session holds no access token, the client SHALL send no `Authorization` header.

#### Scenario: Authenticated request
- **WHEN** a client whose session holds access token `A` calls any endpoint
- **THEN** the request carries `Authorization: Bearer A`

#### Scenario: No token
- **WHEN** a client whose session holds no access token calls an endpoint
- **THEN** no `Authorization` header is sent

### Requirement: Token refresh call
`auth.updateTokens()` SHALL send `POST /auth/update-tokens` with no body, `Content-Type: application/json`, no `Authorization` header, and the session's refresh token sent per client-configuration. It SHALL take the new access token from the response body. It SHALL take the new refresh token from the body, or from a `refreshToken` `Set-Cookie` when the body has none. It SHALL store them in the session, call the session's `onTokensRefreshed` with its full pair, and resolve to the body.

#### Scenario: Tokens in body
- **WHEN** the server answers `{"accessToken":"A2","refreshToken":"R2"}`
- **THEN** the session's `getTokens()` returns `A2`/`R2` and its `onTokensRefreshed` receives `{ accessToken: "A2", refreshToken: "R2" }`

#### Scenario: Refresh token in cookie
- **WHEN** the server answers `{"accessToken":"A2"}` with `Set-Cookie: refreshToken=R2; Path=/; HttpOnly`
- **THEN** the session's refresh token becomes `R2`

#### Scenario: Refresh rejected
- **WHEN** the server answers `403`
- **THEN** `updateTokens()` rejects with a `PadoApiError` and the session's tokens are unchanged

### Requirement: Automatic refresh on 401
When a request gets `401`, the client SHALL refresh the tokens and retry that request exactly once with the new token. This applies only when the active session's `autoRefresh` is not `false`, the session holds a refresh token, and the request is not `skipAuth`. Concurrent requests that get `401` under the same session SHALL share one in-flight refresh call.

#### Scenario: Refresh and retry
- **WHEN** a request gets `401` and the refresh succeeds with access token `A2`
- **THEN** the request is resent once with `Authorization: Bearer A2` and its result is returned

#### Scenario: Concurrent 401s
- **WHEN** two requests get `401` at the same time
- **THEN** `POST /auth/update-tokens` is called exactly once and both requests are retried

#### Scenario: Retry also unauthorized
- **WHEN** the retried request gets `401` again
- **THEN** the call rejects with a `PadoApiError` with status `401` and no second refresh is attempted

#### Scenario: Auto refresh disabled or impossible
- **WHEN** a request gets `401` and the session was created with `autoRefresh: false` or holds no refresh token
- **THEN** the call rejects with a `PadoApiError` with status `401` and no refresh is attempted

#### Scenario: Refresh failure propagates
- **WHEN** a request gets `401` and the refresh call fails
- **THEN** the original call rejects with the refresh error

### Requirement: Token-derived identity
The client SHALL expose `tokenPayload`, the decoded payload of the active session's access token (`sub`, `email`, `role`, `iat`, `exp`), without checking its signature. It SHALL expose `currentUserId`, equal to the payload's `sub`. Both SHALL be `undefined` when the session holds no token or the token cannot be decoded.

#### Scenario: Valid token
- **WHEN** the session's access token is a JWT whose payload is `{"sub":42,...}`
- **THEN** `currentUserId` is `42`

#### Scenario: Malformed token
- **WHEN** the session's access token is `not-a-jwt`
- **THEN** `tokenPayload` and `currentUserId` are `undefined`

#### Scenario: Anonymous identity
- **WHEN** the client uses an anonymous session
- **THEN** `tokenPayload` and `currentUserId` are `undefined`

### Requirement: Websocket URL
`socketUrl()` SHALL return the base URL with its scheme changed from `http(s)` to `ws(s)`, followed by `/socket.io/?transport=websocket`. When the active session holds an access token, it SHALL append `&token=<url-encoded access token>`.

#### Scenario: Default socket URL
- **WHEN** a client with the default base URL and a session holding access token `A` calls `socketUrl()`
- **THEN** it returns `wss://api.pado.app/socket.io/?transport=websocket&token=A`

#### Scenario: Anonymous socket URL
- **WHEN** a client with the default base URL and an anonymous session calls `socketUrl()`
- **THEN** it returns `wss://api.pado.app/socket.io/?transport=websocket`

### Requirement: Access token field name
When the token refresh call takes the new access token from the response body, it SHALL read the `access_token` string first, and `accessToken` only when `access_token` is absent. The server uses `access_token` for login and registration, and the success body of `update-tokens` has not been observed.

#### Scenario: Snake-case access token
- **WHEN** `auth.updateTokens()` gets the answer `{"access_token":"A2"}` with `Set-Cookie: refreshToken=R2; Path=/; HttpOnly`
- **THEN** the session's `getTokens()` returns `{ accessToken: "A2", refreshToken: "R2" }` and its `onTokensRefreshed` receives that pair

#### Scenario: Snake-case preferred
- **WHEN** `auth.updateTokens()` gets the answer `{"access_token":"A1","accessToken":"A2"}`
- **THEN** the session's stored access token is `A1`

### Requirement: Pluggable session
The client SHALL take its tokens from a session object passed as the `session` option. A session exposes `getTokens()`, `setTokens(tokens)` and `clear()`. It can also have an `autoRefresh` flag and an `onTokensRefreshed(tokens)` callback. Any object with this shape SHALL be accepted. The client SHALL keep no token state of its own.

#### Scenario: Custom session object
- **WHEN** a client is created with a plain object session whose `getTokens()` returns `{ accessToken: "A" }`
- **THEN** requests carry `Authorization: Bearer A`

#### Scenario: Token options removed
- **WHEN** a consumer passes `accessToken` to the `PadoClient` constructor
- **THEN** it is a type error

### Requirement: Anonymous session
The library SHALL provide `AnonymousSession`. Its `getTokens()` SHALL always return `{}`, and its `setTokens` and `clear` SHALL do nothing. A client with an anonymous session SHALL send no `Authorization` header and no refresh-token `Cookie` header, and it SHALL never refresh automatically.

#### Scenario: Anonymous request
- **WHEN** a client with `new AnonymousSession()` calls `app.getCurrencies()`
- **THEN** the request carries no `Authorization` and no `Cookie` header

#### Scenario: Anonymous 401
- **WHEN** a client with an anonymous session gets `401`
- **THEN** the call rejects with a `PadoApiError` with status `401` and no `POST /auth/update-tokens` is sent

#### Scenario: Writes ignored
- **WHEN** `setTokens({ accessToken: "A" })` is called on an `AnonymousSession`
- **THEN** its `getTokens()` still returns `{}`

### Requirement: Default session
A client created without a `session` option SHALL use a new `AnonymousSession`.

#### Scenario: No options
- **WHEN** a client is created with `new PadoClient()`
- **THEN** `client.session` is an `AnonymousSession` and requests carry no `Authorization` header

### Requirement: Switching sessions
The client SHALL expose its active session as `client.session` and SHALL replace it with `client.setSession(session)`. Requests started after the switch SHALL use the new session. A refresh SHALL store its tokens in the session that was active when the refresh started.

#### Scenario: Anonymous to authorized
- **WHEN** an anonymous client calls `setSession(new TokenSession({ accessToken: "A" }))` and then calls an endpoint
- **THEN** the request carries `Authorization: Bearer A`

#### Scenario: Authorized to anonymous
- **WHEN** a client holding access token `A` calls `setSession(new AnonymousSession())` and then calls an endpoint
- **THEN** the request carries no `Authorization` header

#### Scenario: Switch during refresh
- **WHEN** session `S1` starts a refresh, `setSession(S2)` is called before the refresh answers, and the refresh then answers access token `A2`
- **THEN** `S1` holds `A2` and `S2`'s tokens are unchanged
