# app-metadata Specification

## Purpose

Covers the app-level reference endpoints that the Pado app reads at startup: soft-update hints, home-screen news, remote config values, and supported currencies.

## Requirements

### Requirement: Soft update check
`app.getSoftUpdate({ lang? })` SHALL send `GET /soft-update?lang=<lang>`. When `lang` is not given, it SHALL use the client locale, which defaults to `en`.

#### Scenario: Default language
- **WHEN** `app.getSoftUpdate()` is called on a client with default options
- **THEN** a `GET /soft-update?lang=en` is sent

### Requirement: News feed
`app.getNews(params)` SHALL send `GET /app-news` with `page=1` and `limit=10` by default. Values passed for `page`, `limit`, `countryId` and `cityId` override or extend the defaults. It SHALL resolve to a paginated list of news items.

#### Scenario: Default pagination
- **WHEN** `app.getNews()` is called
- **THEN** the query is `page=1&limit=10`

#### Scenario: Location filter
- **WHEN** `app.getNews({ countryId: 1, page: 2 })` is called
- **THEN** the query contains `page=2`, `limit=10` and `countryId=1`

### Requirement: Remote config values
`app.getConfig(key)` SHALL send `GET /app-config/<url-encoded key>`. `app.getPublicVisibilityMinCommunitySize()` SHALL send `GET /app-config/public-visibility-min-community-size`. Both resolve to the config value object.

#### Scenario: Arbitrary config key
- **WHEN** `app.getConfig("a b")` is called
- **THEN** a `GET /app-config/a%20b` is sent

### Requirement: Currencies
`app.getCurrencies()` SHALL send `GET /settings/currencies` and resolve to an array of currencies (`id`, `name`, `displayName`).

#### Scenario: List currencies
- **WHEN** `app.getCurrencies()` is called
- **THEN** a `GET /settings/currencies` with no query is sent
