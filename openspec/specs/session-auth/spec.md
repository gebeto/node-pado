# session-auth Specification

## Purpose

Defines how the client holds the user's Pado session tokens, authenticates requests, refreshes expired tokens, and exposes information derived from them. No login flow exists; tokens come from an existing app session.

## Requirements

### Requirement: Token storage
The client SHALL hold an access token and a refresh token. Both can be given to the constructor or later through `setTokens`. `setTokens` SHALL update only the tokens that are passed (`undefined` keeps the current value). `getTokens` SHALL return the current pair.

#### Scenario: Partial update
- **WHEN** a client holding access `A1` and refresh `R1` calls `setTokens({ accessToken: "A2" })`
- **THEN** `getTokens()` returns `{ accessToken: "A2", refreshToken: "R1" }`

### Requirement: Bearer authentication
When the client holds an access token, it SHALL send `Authorization: Bearer <accessToken>` on every request, except requests marked `skipAuth`. With no access token, it SHALL send no `Authorization` header.

#### Scenario: Authenticated request
- **WHEN** a client holding access token `A` calls any endpoint
- **THEN** the request carries `Authorization: Bearer A`

#### Scenario: No token
- **WHEN** a client with no access token calls an endpoint
- **THEN** no `Authorization` header is sent

### Requirement: Token refresh call
`auth.updateTokens()` SHALL send `POST /auth/update-tokens` with no body, `Content-Type: application/json`, no `Authorization` header, and the refresh token sent as described in client-configuration. It SHALL take the new access token from the response body. It SHALL take the new refresh token from the body, or from a `refreshToken` `Set-Cookie` when the body has none. It SHALL store the new tokens, call `onTokensRefreshed` with the full current pair, and resolve to the response body.

#### Scenario: Tokens in body
- **WHEN** the server answers `{"accessToken":"A2","refreshToken":"R2"}`
- **THEN** `getTokens()` returns `A2`/`R2` and `onTokensRefreshed` receives `{ accessToken: "A2", refreshToken: "R2" }`

#### Scenario: Refresh token in cookie
- **WHEN** the server answers `{"accessToken":"A2"}` with `Set-Cookie: refreshToken=R2; Path=/; HttpOnly`
- **THEN** the stored refresh token becomes `R2`

#### Scenario: Refresh rejected
- **WHEN** the server answers `403`
- **THEN** `updateTokens()` rejects with a `PadoApiError` and the stored tokens are unchanged

### Requirement: Automatic refresh on 401
When a request gets `401`, the client SHALL refresh the tokens and retry that request exactly once with the new token. This applies only when `autoRefresh` is not `false`, a refresh token is held, and the request is not `skipAuth`. Concurrent requests that get `401` SHALL share one in-flight refresh call.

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
- **WHEN** a request gets `401` and `autoRefresh` is `false` or no refresh token is held
- **THEN** the call rejects with a `PadoApiError` with status `401` and no refresh is attempted

#### Scenario: Refresh failure propagates
- **WHEN** a request gets `401` and the refresh call fails
- **THEN** the original call rejects with the refresh error

### Requirement: Token-derived identity
The client SHALL expose `tokenPayload`, the decoded payload of the access token (`sub`, `email`, `role`, `iat`, `exp`), without checking its signature. It SHALL expose `currentUserId`, equal to the payload's `sub`. Both SHALL be `undefined` when there is no token or the token cannot be decoded.

#### Scenario: Valid token
- **WHEN** the access token is a JWT whose payload is `{"sub":42,...}`
- **THEN** `currentUserId` is `42`

#### Scenario: Malformed token
- **WHEN** the access token is `not-a-jwt`
- **THEN** `tokenPayload` and `currentUserId` are `undefined`

### Requirement: Websocket URL
`socketUrl()` SHALL return the base URL with its scheme changed from `http(s)` to `ws(s)`, followed by `/socket.io/?transport=websocket`. When an access token is held, it SHALL append `&token=<url-encoded access token>`.

#### Scenario: Default socket URL
- **WHEN** a client with the default base URL and access token `A` calls `socketUrl()`
- **THEN** it returns `wss://api.pado.app/socket.io/?transport=websocket&token=A`

### Requirement: Access token field name
When the token refresh call takes the new access token from the response body, it SHALL read the `access_token` string first, and `accessToken` only when `access_token` is absent. The server uses `access_token` for login and registration, and the success body of `update-tokens` has not been observed.

#### Scenario: Snake-case access token
- **WHEN** `auth.updateTokens()` gets the answer `{"access_token":"A2"}` with `Set-Cookie: refreshToken=R2; Path=/; HttpOnly`
- **THEN** `getTokens()` returns `{ accessToken: "A2", refreshToken: "R2" }` and `onTokensRefreshed` receives that pair

#### Scenario: Snake-case preferred
- **WHEN** `auth.updateTokens()` gets the answer `{"access_token":"A1","accessToken":"A2"}`
- **THEN** the stored access token is `A1`
