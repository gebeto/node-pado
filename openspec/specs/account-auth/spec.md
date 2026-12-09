# account-auth Specification

## Purpose

Lets a client start and end a Pado session itself: login and registration, logout, OAuth start URLs, SMS phone verification, and updates to the signed-in user's account. Before this, a session could only be reused from tokens taken out of the app.

## Requirements

### Requirement: Email login
`auth.login(body)` SHALL send `POST /v2/auth/login` with `body` as JSON and no `Authorization` header, and resolve to the response body. Response tokens SHALL be stored as described in "Session tokens from login and registration".

#### Scenario: Login request
- **WHEN** `auth.login({ email: "user@example.com", password: "secret" })` is called
- **THEN** a `POST /v2/auth/login` is sent with that JSON body and without an `Authorization` header

### Requirement: Registration
`auth.register(body)` SHALL send `POST /v2/auth/registration` with `body` as JSON and no `Authorization` header, and resolve to the response body. Response tokens SHALL be stored as described in "Session tokens from login and registration".

#### Scenario: Registration request
- **WHEN** `auth.register({ email: "user@example.com", password: "secret", firstName: "Test" })` is called
- **THEN** a `POST /v2/auth/registration` is sent with that JSON body and without an `Authorization` header

### Requirement: Session tokens from login and registration
After a successful login or registration, the client SHALL store an `accessToken` string from the response body and a `refreshToken` from the body or the `refreshToken` `Set-Cookie`. If at least one token was stored, it SHALL call `onTokensRefreshed` with the current tokens.

#### Scenario: Tokens in body
- **WHEN** login answers `200 { "accessToken": "A", "refreshToken": "R" }`
- **THEN** `getTokens()` returns `{ accessToken: "A", refreshToken: "R" }` and `onTokensRefreshed` is called once

#### Scenario: Refresh token in cookie
- **WHEN** login answers `200 { "accessToken": "A" }` with `Set-Cookie: refreshToken=R; Path=/`
- **THEN** the stored refresh token is `R`

#### Scenario: No tokens in response
- **WHEN** login answers `200 {}`
- **THEN** the stored tokens are unchanged and `onTokensRefreshed` is not called

#### Scenario: Failed login
- **WHEN** login answers `401`
- **THEN** a `PadoApiError` with status 401 is thrown, no token refresh is attempted, and stored tokens are unchanged

### Requirement: Logout
`auth.logout()` SHALL send `POST /auth/logout` and, after a successful response, clear both stored tokens.

#### Scenario: Successful logout
- **WHEN** a client holding tokens calls `auth.logout()` and the server answers `201` with an empty body
- **THEN** a `POST /auth/logout` was sent with the Bearer token, and `getTokens()` afterwards returns no access or refresh token

#### Scenario: Failed logout
- **WHEN** the server answers `500` to logout
- **THEN** a `PadoApiError` is thrown and the stored tokens are unchanged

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
`sms.checkVerificationCode(code)` SHALL send `POST /sms/check-verification-code` with the JSON body `{ "code": <code> }`.

#### Scenario: Check code
- **WHEN** `sms.checkVerificationCode("1234")` is called
- **THEN** a `POST /sms/check-verification-code` is sent with the body `{ "code": "1234" }`

### Requirement: Profile update
`users.updateProfile(body)` SHALL send `PUT /v2/users` with `body` as JSON, and resolve to the response body.

#### Scenario: Update name
- **WHEN** `users.updateProfile({ firstName: "Test" })` is called
- **THEN** a `PUT /v2/users` is sent with the body `{ "firstName": "Test" }`

### Requirement: Rating scale preference
`users.updateRatingScale(scale)` SHALL send `PUT /users/rating-scale` with the JSON body `{ "ratingScale": <scale> }`. Known scale values include `ELO`, and other strings SHALL be accepted.

#### Scenario: Set ELO
- **WHEN** `users.updateRatingScale("ELO")` is called
- **THEN** a `PUT /users/rating-scale` is sent with the body `{ "ratingScale": "ELO" }`
