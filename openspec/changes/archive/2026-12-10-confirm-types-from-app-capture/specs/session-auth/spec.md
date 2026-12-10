# Spec Delta

## ADDED Requirements

### Requirement: Access token field name
When the token refresh call takes the new access token from the response body, it SHALL read the `access_token` string first, and `accessToken` only when `access_token` is absent. The server uses `access_token` for login and registration, and the success body of `update-tokens` has not been observed.

#### Scenario: Snake-case access token
- **WHEN** `auth.updateTokens()` gets the answer `{"access_token":"A2"}` with `Set-Cookie: refreshToken=R2; Path=/; HttpOnly`
- **THEN** `getTokens()` returns `{ accessToken: "A2", refreshToken: "R2" }` and `onTokensRefreshed` receives that pair

#### Scenario: Snake-case preferred
- **WHEN** `auth.updateTokens()` gets the answer `{"access_token":"A1","accessToken":"A2"}`
- **THEN** the stored access token is `A1`
