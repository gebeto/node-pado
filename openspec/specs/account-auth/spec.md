# account-auth Specification

## Purpose

Lets a client start and end a Pado session itself: login and registration, logout, OAuth start URLs, SMS phone verification, and updates to the signed-in user's account. Before this, a session could only be reused from tokens taken out of the app.

## Requirements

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

### Requirement: Authenticated user
`auth.me()` SHALL send `GET /v2/auth/me` and resolve to the signed-in user's profile.

#### Scenario: Fetch authenticated user
- **WHEN** `auth.me()` is called
- **THEN** a `GET /v2/auth/me` is sent with the Bearer token

### Requirement: OAuth start URL
`auth.oauthUrl(provider, { state })` SHALL return, without sending a request, the absolute URL `<baseUrl>/auth/<provider>?state=<state>` for provider `google` or `apple`. `state` SHALL default to `web`.

#### Scenario: Google default state
- **WHEN** a client with the default base URL calls `auth.oauthUrl("google")`
- **THEN** it returns `https://api.pado.app/auth/google?state=web` and no request is sent

#### Scenario: Custom base URL
- **WHEN** a client with `baseUrl: "https://api-stage.pado.app/"` calls `auth.oauthUrl("apple")`
- **THEN** it returns `https://api-stage.pado.app/auth/apple?state=web`

### Requirement: SMS verification start
`sms.initiateVerification({ phone })` SHALL send `POST /sms/initiate-verification`. Its JSON body SHALL be `{ "phone": <trimmed phone> }` when a non-blank phone is given, and `{}` otherwise.

#### Scenario: With phone
- **WHEN** `sms.initiateVerification({ phone: " +100000000 " })` is called
- **THEN** the body is `{ "phone": "+100000000" }`

#### Scenario: Without phone
- **WHEN** `sms.initiateVerification()` is called
- **THEN** the body is `{}`

### Requirement: SMS verification check
`sms.checkVerificationCode(code)` SHALL send `POST /sms/check-verification-code` with the JSON body `{ "code": <code> }`. It SHALL resolve to the response body `{ message, phoneNumber }`.

#### Scenario: Check code
- **WHEN** `sms.checkVerificationCode("1234")` is called
- **THEN** a `POST /sms/check-verification-code` is sent with the body `{ "code": "1234" }`

#### Scenario: Verified phone result
- **WHEN** the server answers `201 { "message": "ok", "phoneNumber": "+100000000" }`
- **THEN** the call resolves to `{ message: "ok", phoneNumber: "+100000000" }`

### Requirement: Profile update
`users.updateProfile(body, { userId? })` SHALL send `PUT /v2/users` with `body` as JSON, and with the query `user_id=<userId>` only when `userId` is given. It resolves to the updated profile without follower fields. The body accepts any subset of the server's `UpdateProfileDto` fields, including `phone`, `rating`, `countryId`, `cityId`, `stateId`, `email`, `playerLevel` and `fcmToken`.

#### Scenario: Update name
- **WHEN** `users.updateProfile({ firstName: "Test" })` is called
- **THEN** a `PUT /v2/users` is sent with the body `{ "firstName": "Test" }`

#### Scenario: Onboarding profile
- **WHEN** `users.updateProfile({ countryId: 1, cityId: 2, rating: 1000, phone: "+100000000" })` is called
- **THEN** a `PUT /v2/users` is sent with exactly that JSON body

#### Scenario: Admin updates another user
- **WHEN** `users.updateProfile({ playerLevel: "PRO" }, { userId: 9 })` is called
- **THEN** a `PUT /v2/users?user_id=9` is sent with the body `{ "playerLevel": "PRO" }`

### Requirement: Rating scale preference
`users.updateRatingScale(scale)` SHALL send `PUT /users/rating-scale` with the JSON body `{ "ratingScale": <scale> }`, and resolve to `{ ratingScale }`. Known scale values include `ELO`, and other strings SHALL be accepted.

#### Scenario: Set ELO
- **WHEN** `users.updateRatingScale("ELO")` is called
- **THEN** a `PUT /users/rating-scale` is sent with the body `{ "ratingScale": "ELO" }`
