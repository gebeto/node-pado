# Spec Delta

## MODIFIED Requirements

### Requirement: Email login
`auth.login(body)` SHALL send `POST /v2/auth/login` with `body` as JSON and no `Authorization` header, and resolve to the response body extended with `tokens`. The body is `{ email, password }`. The response body is `{ access_token, user }`, where `user` is the signed-in profile without follower fields. `tokens` SHALL be built as described in "Session tokens from login and registration". Login works the same with any session, including an anonymous one.

#### Scenario: Login request
- **WHEN** `auth.login({ email: "user@example.com", password: "secret" })` is called
- **THEN** a `POST /v2/auth/login` is sent with that JSON body and without an `Authorization` header

#### Scenario: Login result
- **WHEN** login answers `200 { "access_token": "A", "user": { "id": 1 } }`
- **THEN** the call resolves to an object with `access_token` and `user` exactly as sent, plus `tokens: { accessToken: "A" }`

#### Scenario: Login on anonymous client
- **WHEN** a client created with `new PadoClient()` calls `auth.login(...)` and the server answers `200`
- **THEN** the call resolves normally and the client's session is still an anonymous session holding no tokens

### Requirement: Registration
`auth.register(body)` SHALL send `POST /v2/auth/registration` with `body` as JSON and no `Authorization` header, and resolve to the response body extended with `tokens`. The body is `{ email, password }`, and the response has the same shape as login. `tokens` SHALL be built as described in "Session tokens from login and registration".

#### Scenario: Registration request
- **WHEN** `auth.register({ email: "user@example.com", password: "secret" })` is called
- **THEN** a `POST /v2/auth/registration` is sent with that JSON body and without an `Authorization` header

### Requirement: Session tokens from login and registration
After a successful login or registration, the client SHALL return the session tokens in the result's `tokens` field and SHALL NOT store them in the active session or call any `onTokensRefreshed`. `tokens.accessToken` comes from the body's `access_token` string, or from `accessToken` when `access_token` is absent. `tokens.refreshToken` comes from the body's `refreshToken`, or else from the `refreshToken` `Set-Cookie`. A token that is not found SHALL be left `undefined`.

#### Scenario: Server token format
- **WHEN** login answers `200 { "access_token": "A", "user": {} }` with `Set-Cookie: refreshToken=R; Path=/; HttpOnly; Secure; SameSite=Strict`
- **THEN** the result's `tokens` is `{ accessToken: "A", refreshToken: "R" }`

#### Scenario: Tokens in body
- **WHEN** login answers `200 { "accessToken": "A", "refreshToken": "R" }`
- **THEN** the result's `tokens` is `{ accessToken: "A", refreshToken: "R" }`

#### Scenario: Snake-case token wins
- **WHEN** login answers `200 { "access_token": "A1", "accessToken": "A2" }`
- **THEN** `tokens.accessToken` is `A1`

#### Scenario: Refresh token in cookie
- **WHEN** login answers `200 { "accessToken": "A" }` with `Set-Cookie: refreshToken=R; Path=/`
- **THEN** `tokens.refreshToken` is `R`

#### Scenario: No tokens in response
- **WHEN** login answers `200 {}`
- **THEN** `tokens` has no access token and no refresh token

#### Scenario: Active session untouched
- **WHEN** a client whose `TokenSession` holds `A0`/`R0` and has an `onTokensRefreshed` callback logs in, and the server answers `200 { "access_token": "A" }`
- **THEN** the session still holds `A0`/`R0` and its callback is not called

#### Scenario: Session built from result
- **WHEN** a login result has `tokens` `{ accessToken: "A", refreshToken: "R" }` and the consumer calls `client.setSession(new TokenSession(result.tokens))`
- **THEN** the next request carries `Authorization: Bearer A` and, outside browsers, `Cookie: refreshToken=R`

#### Scenario: Failed login
- **WHEN** login answers `401`
- **THEN** a `PadoApiError` with status 401 is thrown, no token refresh is attempted, and the session's tokens are unchanged

### Requirement: Logout
`auth.logout()` SHALL send `POST /auth/logout` and, after a successful response, call `clear()` on the active session. It SHALL NOT replace the session.

#### Scenario: Successful logout
- **WHEN** a client whose `TokenSession` holds tokens calls `auth.logout()` and the server answers `201` with an empty body
- **THEN** a `POST /auth/logout` was sent with the Bearer token, the session's `getTokens()` afterwards returns no access or refresh token, and `client.session` is the same object

#### Scenario: Failed logout
- **WHEN** the server answers `500` to logout
- **THEN** a `PadoApiError` is thrown and the session's tokens are unchanged
