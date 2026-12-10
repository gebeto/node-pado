import {
  buildQuery,
  decodeJwt,
  PadoApiError,
  parseBody,
  readRefreshTokenCookie,
  type ArrayFormat,
  type CallOptions,
  type HttpMethod,
  type Query,
  type RequestOptions,
} from "./http.ts";

import type {
  AppConfigValue,
  AppNews,
  AppNewsParams,
  AnalyticsData,
  AnalyticsDateRangeParams,
  AnalyticsParams,
  AssistantConversation,
  TopClubsResponse,
  CitiesParams,
  CoachAvailability,
  CoachAvailabilityParams,
  CoachDetails,
  CoachServicePricing,
  CountryStats,
  ListAllCoachesParams,
  LocationAvailability,
  LocationCityItem,
  LocationCountryItem,
  LocationStateItem,
  Gender,
  JoinTournamentBody,
  LeagueMatch,
  LeaguePlacement,
  LeagueScheduleEntry,
  LeagueStanding,
  TeamLeagueEncounter,
  TeamLeagueSquad,
  TournamentDetails,
  TournamentListItem,
  TournamentListParams,
  TournamentMatch,
  TournamentOpponent,
  TournamentPartner,
  TournamentStreaks,
  UserTournamentStatistic,
  UserTournamentStatisticParams,
  TournamentStats,
  TournamentStatus,
  AvailableSlot,
  AvailableSlotsParams,
  AvailableSlotsV2Params,
  ClubBookingsParams,
  ClubBookingsResponse,
  CreateBookingBody,
  Equipment,
  EquipmentParams,
  InitiatePaymentBody,
  PaymentInitiation,
  PricePreview,
  PricePreviewBody,
  ClubFacility,
  ClubMapItem,
  ClubReview,
  ExternalClubDetails,
  InternalClubDetails,
  InternalClubSport,
  InternalClubsParams,
  MarketingConsent,
  PagedResult,
  PriceGridItem,
  ReviewBody,
  ReviewListParams,
  UnifiedClubsParams,
  AuthSessionResponse,
  AuthSessionResult,
  LoginBody,
  OAuthProvider,
  RatingScale,
  RatingScaleResponse,
  RegistrationBody,
  SmsVerificationParams,
  SmsVerificationResult,
  UserProfile,
  UserRecord,
  Questionnaire,
  QuestionnaireAnswer,
  QuestionnaireResult,
  RatingGradeBand,
  UpdateProfileBody,
  UserSearchParams,
  UserSearchResponse,
  AssistantParams,
  AssistantStatus,
  AssistantSuggestion,
  Booking,
  Camp,
  CampsTypedParams,
  ChatType,
  Club,
  ClubLocation,
  Coach,
  Community,
  CommunityDetails,
  CommunityNotificationSettings,
  CommunityPlayer,
  CommunityPlayersParams,
  CommunityRace,
  CommunityTypedParams,
  Currency,
  EntityType,
  GetWalletParams,
  JwtPayload,
  ListClubsParams,
  ListCoachesParams,
  ListUsersParams,
  NotificationsPage,
  OpenMatch,
  OpenMatchTypedParams,
  PadoTokens,
  Paginated,
  PaginationParams,
  PushToStartTokenBody,
  PushToStartTokenDeleteBody,
  RegisterDeviceBody,
  SoftUpdate,
  Tournament,
  TournamentTypedParams,
  Training,
  TrainingTypedParams,
  UnreadCount,
  UpdateTokensResponse,
  User,
  UserListItem,
  Wallet,
} from "./types/index.ts";
import { AnonymousSession, type PadoSession } from "./session.ts";

export interface PadoClientOptions {
  /**
   * Where tokens come from. Defaults to a new `AnonymousSession` (no tokens).
   * Pass a `TokenSession` for a signed-in user; swap later with `setSession`.
   */
  session?: PadoSession;
  /** Defaults to `https://api.pado.app`. */
  baseUrl?: string;
  /** Sent as `app-version`. Defaults to `2.0.6`. */
  appVersion?: string;
  /** Sent as `app-locale`. Defaults to `en`. */
  locale?: string;
  /** Sent as `user-type`. Defaults to `ios`. */
  userType?: string;
  /** Extra headers sent with every request. */
  headers?: Record<string, string>;
  /** Custom fetch (React Native polyfills, tests, proxies…). */
  fetch?: FetchLike;
  /**
   * Send the refresh token as a `Cookie` header. Browsers forbid this header,
   * so the default is `true` outside browsers and `false` inside (where
   * `credentials: "include"` is used instead).
   */
  sendCookieHeader?: boolean;
}

/** Minimal fetch signature so any runtime's implementation fits. */
export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

const DEFAULT_BASE_URL = "https://api.pado.app";

/** Drop `undefined`, `null` and `""` values (analytics filter cleaning). */
function clean(params: Query = {}): Query {
  const out: Query = {};
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== "") out[k] = v;
  return out;
}

/** Query of the unified-clubs family; empty filter arrays are dropped. */
function unifiedClubsQuery(p: UnifiedClubsParams): Query {
  return {
    countries: nonEmptyArr(p.countries),
    cities: nonEmptyArr(p.cities),
    countryIds: nonEmptyArr(p.countryIds),
    cityIds: nonEmptyArr(p.cityIds),
    courtType: p.courtType,
    lang: p.lang,
    page: p.page,
    limit: p.limit,
  };
}

/** `value` when it is a non-empty string, else `undefined`. */
function nonEmpty(value: string | undefined): string | undefined {
  return value ? value : undefined;
}

/** `value` when it is a non-empty array, else `undefined`. */
function nonEmptyArr<T>(value: readonly T[] | undefined): readonly T[] | undefined {
  return value && value.length > 0 ? value : undefined;
}
/**
 * Tokens from an auth response: `access_token`, else `accessToken` (body);
 * `refreshToken` (body), else the `refreshToken` `Set-Cookie`.
 */
function extractTokens(res: Response, body: unknown): PadoTokens {
  const b = (body && typeof body === "object" ? body : {}) as Record<
    string,
    unknown
  >;
  return {
    accessToken:
      typeof b.access_token === "string"
        ? b.access_token
        : typeof b.accessToken === "string"
          ? b.accessToken
          : undefined,
    refreshToken:
      (typeof b.refreshToken === "string" ? b.refreshToken : undefined) ??
      readRefreshTokenCookie(res),
  };
}

const isBrowser =
  typeof (globalThis as { document?: unknown }).document !== "undefined";

/**
 * Typed client for the Pado (padel/tennis) API at `api.pado.app`.
 *
 * ```ts
 * const pado = new PadoClient({
 *   session: new TokenSession({ accessToken, refreshToken }),
 * });
 * const me = await pado.users.getById(pado.currentUserId!);
 * ```
 */
export class PadoClient {
  readonly baseUrl: string;
  private _session: PadoSession;
  private readonly opts: PadoClientOptions;
  private readonly fetchImpl: FetchLike;
  /** In-flight refresh, shared only by requests made under the same session. */
  private refreshing?: { session: PadoSession; promise: Promise<void> };

  constructor(options: PadoClientOptions = {}) {
    this.opts = options;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this._session = options.session ?? new AnonymousSession();
    this.fetchImpl =
      options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  }

  // ---- Session -------------------------------------------------------------

  /** The active session: tokens are read from and refreshed into it. */
  get session(): PadoSession {
    return this._session;
  }

  /** Replace the active session (e.g. after login, or to go anonymous). */
  setSession(session: PadoSession): void {
    this._session = session;
  }

  /** Decoded (unverified) payload of the session's access token. */
  get tokenPayload(): JwtPayload | undefined {
    const { accessToken } = this._session.getTokens();
    return accessToken ? decodeJwt<JwtPayload>(accessToken) : undefined;
  }

  /** Current user's id, taken from the access token `sub` claim. */
  get currentUserId(): number | undefined {
    return this.tokenPayload?.sub;
  }

  /** URL for the socket.io websocket connection used by the app (chats, live updates). */
  socketUrl(): string {
    const ws = this.baseUrl.replace(/^http/, "ws");
    const { accessToken } = this._session.getTokens();
    return `${ws}/socket.io/?transport=websocket${accessToken ? `&token=${encodeURIComponent(accessToken)}` : ""}`;
  }

  // ---- Low-level request ---------------------------------------------------

  /** Escape hatch for endpoints not wrapped by this client. */
  async request<T>(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const res = await this.send(method, path, options);
    return (await parseBody(res)) as T;
  }

  private buildHeaders(
    options: RequestOptions,
    session: PadoSession,
  ): Record<string, string> {
    const { accessToken, refreshToken } = session.getTokens();
    const h: Record<string, string> = {
      Accept: "application/json",
      "app-version": this.opts.appVersion ?? "2.0.6",
      "app-locale": this.opts.locale ?? "en",
      "user-type": this.opts.userType ?? "ios",
      ...this.opts.headers,
    };
    if (options.body !== undefined || options.skipAuth)
      h["Content-Type"] = "application/json";
    if (!options.skipAuth && accessToken)
      h.Authorization = `Bearer ${accessToken}`;
    if (refreshToken && (this.opts.sendCookieHeader ?? !isBrowser)) {
      h.Cookie = `refreshToken=${refreshToken}`;
    }
    return { ...h, ...options.headers };
  }

  private async send(
    method: HttpMethod,
    path: string,
    options: RequestOptions,
    retried = false,
    session: PadoSession = this._session,
  ): Promise<Response> {
    const url = `${this.baseUrl}${path}${buildQuery(options.query, { arrayFormat: options.arrayFormat })}`;
    const res = await this.fetchImpl(url, {
      method,
      headers: this.buildHeaders(options, session),
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      credentials: isBrowser ? "include" : undefined,
    });

    if (
      res.status === 401 &&
      !retried &&
      !options.skipAuth &&
      session.autoRefresh !== false &&
      session.getTokens().refreshToken
    ) {
      await this.refreshTokens(session);
      return this.send(method, path, options, true);
    }
    if (!res.ok)
      throw new PadoApiError(
        res.status,
        await parseBody(res),
        res,
        method,
        url,
      );
    return res;
  }

  /**
   * Refresh `session`'s tokens once, sharing the in-flight promise between
   * concurrent callers of the same session.
   */
  private refreshTokens(session: PadoSession): Promise<void> {
    if (this.refreshing?.session === session) return this.refreshing.promise;
    const entry = {
      session,
      promise: this.updateTokensFor(session)
        .then(() => undefined)
        .finally(() => {
          if (this.refreshing === entry) this.refreshing = undefined;
        }),
    };
    this.refreshing = entry;
    return entry.promise;
  }

  /** `POST /auth/update-tokens` using and updating the given session. */
  private async updateTokensFor(
    session: PadoSession,
    call?: CallOptions,
  ): Promise<UpdateTokensResponse> {
    const res = await this.send(
      "POST",
      "/auth/update-tokens",
      { skipAuth: true, signal: call?.signal },
      false,
      session,
    );
    const body = ((await parseBody(res)) ?? {}) as UpdateTokensResponse;
    session.setTokens(extractTokens(res, body));
    session.onTokensRefreshed?.(session.getTokens());
    return body;
  }

  /** Login / registration: unauthenticated POST; tokens are returned, never stored. */
  private async startSession(
    path: string,
    body: unknown,
    call?: CallOptions,
  ): Promise<AuthSessionResult> {
    const res = await this.send("POST", path, {
      body,
      skipAuth: true,
      signal: call?.signal,
    });
    const parsed = ((await parseBody(res)) ?? {}) as AuthSessionResponse;
    return { ...parsed, tokens: extractTokens(res, parsed) };
  }

  private get<T>(
    path: string,
    query?: RequestOptions["query"],
    call?: CallOptions,
    arrayFormat?: ArrayFormat,
  ): Promise<T> {
    return this.request<T>("GET", path, {
      query,
      signal: call?.signal,
      arrayFormat,
    });
  }

  private post<T>(
    path: string,
    body?: unknown,
    call?: CallOptions,
  ): Promise<T> {
    return this.request<T>("POST", path, { body, signal: call?.signal });
  }

  private put<T>(path: string, body?: unknown, call?: CallOptions): Promise<T> {
    return this.request<T>("PUT", path, { body, signal: call?.signal });
  }

  private patch<T>(
    path: string,
    body?: unknown,
    call?: CallOptions,
  ): Promise<T> {
    return this.request<T>("PATCH", path, { body, signal: call?.signal });
  }

  private del<T>(
    path: string,
    body?: unknown,
    call?: CallOptions,
  ): Promise<T> {
    return this.request<T>("DELETE", path, { body, signal: call?.signal });
  }

  // ---- Endpoints -----------------------------------------------------------

  readonly auth = {
    /**
     * `POST /auth/update-tokens` — exchange the session's refresh token (sent
     * as cookie) for new tokens. Stores them in the active session and fires
     * its `onTokensRefreshed`.
     */
    updateTokens: (call?: CallOptions): Promise<UpdateTokensResponse> =>
      this.updateTokensFor(this._session, call),

    /**
     * `POST /v2/auth/login` — email login. Sent without a Bearer token and
     * never auto-refreshed; works on an anonymous client. Resolves to
     * `{ access_token, user, tokens }`. Nothing is stored: `tokens` holds the
     * access token (body) and refresh token (body or `Set-Cookie`), so call
     * `client.setSession(new TokenSession(res.tokens))` to sign the client in.
     */
    login: (body: LoginBody, call?: CallOptions) =>
      this.startSession("/v2/auth/login", body, call),

    /** `POST /v2/auth/registration` — sign up. Token handling as in {@link login}. */
    register: (body: RegistrationBody, call?: CallOptions) =>
      this.startSession("/v2/auth/registration", body, call),

    /**
     * `POST /auth/logout` — end the session. After a successful response the
     * active session's `clear()` is called (the session itself is kept).
     * `onTokensRefreshed` is not called; clear any persisted tokens yourself.
     */
    logout: async (call?: CallOptions): Promise<void> => {
      const session = this._session;
      await this.send(
        "POST",
        "/auth/logout",
        { signal: call?.signal },
        false,
        session,
      );
      session.clear();
    },

    /** `GET /v2/auth/me` — profile of the signed-in user. */
    me: (call?: CallOptions) => this.get<User>("/v2/auth/me", undefined, call),

    /**
     * URL that starts the OAuth flow (`/auth/google` or `/auth/apple`).
     * No request is sent; redirect the user there. `state` defaults to `web`.
     */
    oauthUrl: (
      provider: OAuthProvider,
      params: { state?: string } = {},
    ): string =>
      `${this.baseUrl}/auth/${provider}${buildQuery({ state: params.state ?? "web" })}`,
  };

  readonly sms = {
    /** `POST /sms/initiate-verification` — send an SMS code (to `phone`, or the profile phone). */
    initiateVerification: (
      params: SmsVerificationParams = {},
      call?: CallOptions,
    ) => {
      const phone = params.phone?.trim();
      return this.post<void>(
        "/sms/initiate-verification",
        phone ? { phone } : {},
        call,
      );
    },

    /** `POST /sms/check-verification-code`. */
    checkVerificationCode: (code: string, call?: CallOptions) =>
      this.post<SmsVerificationResult>(
        "/sms/check-verification-code",
        { code },
        call,
      ),
  };

  readonly app = {
    /** `GET /soft-update` — whether an optional app update should be suggested. */
    getSoftUpdate: (params: { lang?: string } = {}, call?: CallOptions) =>
      this.get<SoftUpdate>(
        "/soft-update",
        { lang: params.lang ?? this.opts.locale ?? "en" },
        call,
      ),

    /** `GET /app-news` — home screen news banners. */
    getNews: (params: AppNewsParams = {}, call?: CallOptions) =>
      this.get<Paginated<AppNews>>(
        "/app-news",
        { page: 1, limit: 10, ...params },
        call,
      ),

    /** `GET /app-config/:key` — generic remote config value. */
    getConfig: <T = number>(key: string, call?: CallOptions) =>
      this.get<AppConfigValue<T>>(
        `/app-config/${encodeURIComponent(key)}`,
        undefined,
        call,
      ),

    /** `GET /app-config/public-visibility-min-community-size`. */
    getPublicVisibilityMinCommunitySize: (call?: CallOptions) =>
      this.get<AppConfigValue<number>>(
        "/app-config/public-visibility-min-community-size",
        undefined,
        call,
      ),

    /** `GET /settings/currencies`. */
    getCurrencies: (call?: CallOptions) =>
      this.get<Currency[]>("/settings/currencies", undefined, call),
  };

  readonly users = {
    /** `GET /v2/users/:id` — full user profile. */
    getById: (userId: number, call?: CallOptions) =>
      this.get<User>(`/v2/users/${userId}`, undefined, call),

    /** Profile of the user the access token belongs to. */
    me: (call?: CallOptions) => {
      const id = this.currentUserId;
      if (id === undefined)
        throw new Error(
          "PadoClient: no access token — cannot resolve current user",
        );
      return this.get<User>(`/v2/users/${id}`, undefined, call);
    },

    /** `GET /v2/users` — players leaderboard. `country`/`city`/`search` are sent only when non-empty. */
    list: (params: ListUsersParams = {}, call?: CallOptions) =>
      this.get<UserListItem[]>(
        "/v2/users",
        {
          ...params,
          country: nonEmpty(params.country),
          city: nonEmpty(params.city),
          search: nonEmpty(params.search),
        },
        call,
      ),

    /** `GET /v2/users/search` — find players by name. Defaults `page=1, limit=20`. */
    search: (query: string, params: UserSearchParams = {}, call?: CallOptions) =>
      this.get<UserSearchResponse>(
        "/v2/users/search",
        {
          query,
          tournament_id: params.tournamentId,
          page: params.page ?? 1,
          limit: params.limit ?? 20,
        },
        call,
      ),

    /** `PUT /v2/users` — update the signed-in user's profile. */
    updateProfile: (body: UpdateProfileBody, call?: CallOptions) =>
      this.put<UserProfile>("/v2/users", body, call),

    /** `PUT /users/rating-scale` — preferred rating scale (e.g. `ELO`). */
    updateRatingScale: (ratingScale: RatingScale, call?: CallOptions) =>
      this.put<RatingScaleResponse>(
        "/users/rating-scale",
        { ratingScale },
        call,
      ),

    /** `GET /users/rating-grades` — rating grade bands (`A+` … `D-`). */
    getRatingGrades: (call?: CallOptions) =>
      this.get<RatingGradeBand[]>("/users/rating-grades", undefined, call),

    /** `PUT /users/rating` — set a user's rating, e.g. after the questionnaire. */
    updateRating: (userId: number, rating: number, call?: CallOptions) =>
      this.put<UserRecord>("/users/rating", { rating, userId }, call),

    /** `POST /users/device` — register an FCM push token. */
    registerDevice: (body: RegisterDeviceBody, call?: CallOptions) =>
      this.post<void>("/users/device", body, call),

    /** `DELETE /users/device` — unregister an FCM push token. */
    unregisterDevice: (body: RegisterDeviceBody, call?: CallOptions) =>
      this.del<void>("/users/device", body, call),
  };

  readonly questionnaire = {
    /** `GET /questionnaire` — onboarding level questionnaire. `lang` defaults to the client locale, then `en`. */
    get: (params: { lang?: string } = {}, call?: CallOptions) =>
      this.get<Questionnaire>(
        "/questionnaire",
        { lang: params.lang ?? this.opts.locale ?? "en" },
        call,
      ),

    /** `POST /questionnaire/submit` — score the answers. Does not change the rating by itself. */
    submit: (answers: QuestionnaireAnswer[], call?: CallOptions) =>
      this.post<QuestionnaireResult>("/questionnaire/submit", { answers }, call),
  };

  readonly coaches = {
    /** `GET /v2/coaches` — `rating` is sent with one decimal; club/level/language arrays use repeated keys. */
    list: (params: ListCoachesParams = {}, call?: CallOptions) =>
      this.get<Coach[]>(
        "/v2/coaches",
        {
          ...params,
          rating: params.rating?.toFixed(1),
          clubIds: nonEmptyArr(params.clubIds),
          internalClubIds: nonEmptyArr(params.internalClubIds),
          levels: nonEmptyArr(params.levels),
          languages: nonEmptyArr(params.languages),
        },
        call,
        "repeat",
      ),

    /** `GET /coaches` — directory without club scoping. `rating` is sent as given. */
    listAll: (params: ListAllCoachesParams = {}, call?: CallOptions) =>
      this.get<Coach[]>(
        "/coaches",
        {
          ...params,
          country: nonEmpty(params.country),
          city: nonEmpty(params.city),
          levels: nonEmptyArr(params.levels),
          languages: nonEmptyArr(params.languages),
        },
        call,
        "repeat",
      ),

    /** `GET /coaches/:id`. */
    getById: (coachId: number, call?: CallOptions) =>
      this.get<CoachDetails>(`/coaches/${coachId}`, undefined, call),

    /** `GET /coaches/availability` — coach time windows between `from` and `to`. */
    getAvailability: (params: CoachAvailabilityParams, call?: CallOptions) =>
      this.get<CoachAvailability[]>(
        "/coaches/availability",
        { ...params },
        call,
      ),

    /** `GET /coaches/:id/service-pricing`. */
    getServicePricing: (coachId: number, call?: CallOptions) =>
      this.get<CoachServicePricing[]>(
        `/coaches/${coachId}/service-pricing`,
        undefined,
        call,
      ),
  };

  readonly locations = {
    /** `GET /locations/countries` — `available` only when given. */
    countries: (
      params: { available?: LocationAvailability } = {},
      call?: CallOptions,
    ) =>
      this.get<LocationCountryItem[]>(
        "/locations/countries",
        { available: params.available },
        call,
      ),

    /** `GET /locations/countries/:id/stats`. */
    countryStats: (countryId: number, call?: CallOptions) =>
      this.get<CountryStats>(
        `/locations/countries/${countryId}/stats`,
        undefined,
        call,
      ),

    /** `GET /locations/cities`. */
    cities: (params: CitiesParams, call?: CallOptions) =>
      this.get<LocationCityItem[]>(
        "/locations/cities",
        { countryId: params.countryId, available: params.available },
        call,
      ),

    /** `GET /locations/states`. Accepted params are not confirmed. */
    states: (params: Query = {}, call?: CallOptions) =>
      this.get<LocationStateItem[]>("/locations/states", params, call),
  };

  readonly clubs = {
    /** `GET /unified-clubs` — internal + external clubs (discriminate on `type`). Unfiltered response is ~5 MB. */
    list: (params: ListClubsParams = {}, call?: CallOptions) =>
      this.get<Club[]>(
        "/unified-clubs",
        { countryIds: params.countryIds, cityIds: params.cityIds },
        call,
      ),

    /** `GET /v2/unified-clubs/locations` — countries/cities that have clubs. */
    getLocations: (call?: CallOptions) =>
      this.get<ClubLocation[]>("/v2/unified-clubs/locations", undefined, call),

    /**
     * `GET /v2/unified-clubs` — paginated internal + external clubs.
     * Defaults `page=1, limit=12`; the server caps `limit` at 100.
     */
    listPaged: (params: UnifiedClubsParams = {}, call?: CallOptions) =>
      this.get<PagedResult<Club>>(
        "/v2/unified-clubs",
        unifiedClubsQuery({ page: 1, limit: 12, ...params }),
        call,
        "repeat",
      ),

    /** `GET /unified-clubs/price-grid` — per-club prices. Same params/defaults as `listPaged`. */
    priceGrid: (params: UnifiedClubsParams = {}, call?: CallOptions) =>
      this.get<PagedResult<PriceGridItem>>(
        "/unified-clubs/price-grid",
        unifiedClubsQuery({ page: 1, limit: 12, ...params }),
        call,
        "repeat",
      ),

    /** `GET /unified-clubs/map` — map markers. No paging defaults. */
    map: (params: UnifiedClubsParams = {}, call?: CallOptions) =>
      this.get<ClubMapItem[]>(
        "/unified-clubs/map",
        unifiedClubsQuery(params),
        call,
        "repeat",
      ),

    /** `GET /unified-clubs/facilities`. */
    getFacilities: (call?: CallOptions) =>
      this.get<ClubFacility[]>("/unified-clubs/facilities", undefined, call),

    /** `GET /clubs` — external clubs list (`lang` only when given). */
    listExternal: (params: { lang?: string } = {}, call?: CallOptions) =>
      this.get<ExternalClubDetails[]>("/clubs", { lang: params.lang }, call),

    /** `GET /clubs/:id` — external club detail (`ext-<id>` composite ids). */
    getExternalById: (
      clubId: number,
      params: { lang?: string } = {},
      call?: CallOptions,
    ) =>
      this.get<ExternalClubDetails>(
        `/clubs/${clubId}`,
        { lang: params.lang },
        call,
      ),
  };

  readonly internalClubs = {
    /** `GET /internal-clubs`. */
    list: (params: InternalClubsParams = {}, call?: CallOptions) =>
      this.get<InternalClubDetails[]>("/internal-clubs", { ...params }, call),

    /** `GET /internal-clubs/:id` — internal club detail (`int-<id>` composite ids). */
    getById: (clubId: number, call?: CallOptions) =>
      this.get<InternalClubDetails>(`/internal-clubs/${clubId}`, undefined, call),

    /** `GET /internal-clubs/:id/sports`. */
    getSports: (clubId: number, call?: CallOptions) =>
      this.get<InternalClubSport[]>(
        `/internal-clubs/${clubId}/sports`,
        undefined,
        call,
      ),

    /** `GET /internal-clubs/:id/marketing-consent` — the user's consent for this club. */
    getMarketingConsent: (clubId: number, call?: CallOptions) =>
      this.get<MarketingConsent>(
        `/internal-clubs/${clubId}/marketing-consent`,
        undefined,
        call,
      ),

    /** `PATCH /internal-clubs/:id/marketing-consent` — grant or revoke consent. */
    setMarketingConsent: (
      clubId: number,
      granted: boolean,
      call?: CallOptions,
    ): Promise<void> =>
      this.patch<unknown>(
        `/internal-clubs/${clubId}/marketing-consent`,
        { granted },
        call,
      ).then(() => undefined),
  };

  readonly reviews = {
    /** `GET /unified-clubs/:compositeId/reviews` — `compositeId` is `int-<id>` or `ext-<id>`. */
    list: (
      compositeId: string,
      params: ReviewListParams = {},
      call?: CallOptions,
    ) =>
      this.get<ClubReview[]>(
        `/unified-clubs/${encodeURIComponent(compositeId)}/reviews`,
        { ...params },
        call,
      ),

    /** `POST /unified-clubs/:compositeId/reviews`. */
    create: (compositeId: string, body: ReviewBody, call?: CallOptions) =>
      this.post<ClubReview>(
        `/unified-clubs/${encodeURIComponent(compositeId)}/reviews`,
        body,
        call,
      ),

    /** `PUT /unified-clubs/reviews/:id`. */
    update: (reviewId: number, body: ReviewBody, call?: CallOptions) =>
      this.put<ClubReview>(`/unified-clubs/reviews/${reviewId}`, body, call),

    /** `DELETE /unified-clubs/reviews/:id`. */
    delete: (reviewId: number, call?: CallOptions): Promise<void> =>
      this.del<unknown>(
        `/unified-clubs/reviews/${reviewId}`,
        undefined,
        call,
      ).then(
        () => undefined,
      ),
  };

  readonly slots = {
    /** `GET /slots/available` — free court slots. `clubIds` uses repeated keys. */
    available: (params: AvailableSlotsParams = {}, call?: CallOptions) =>
      this.get<AvailableSlot[]>(
        "/slots/available",
        { ...params, clubIds: nonEmptyArr(params.clubIds) },
        call,
        "repeat",
      ),

    /** `GET /v2/slots/available` — free slots over a date range, by clubs or by `countryId` + `cityId`. */
    availableV2: (params: AvailableSlotsV2Params, call?: CallOptions) =>
      this.get<AvailableSlot[]>(
        "/v2/slots/available",
        { ...params, clubIds: nonEmptyArr(params.clubIds) },
        call,
        "repeat",
      ),
  };

  readonly bookings = {
    /** `GET /bookings/:userId/bookings`. */
    listForUser: (userId: number, call?: CallOptions) =>
      this.get<Booking[]>(`/bookings/${userId}/bookings`, undefined, call),

    /** `GET /v2/bookings` — a club's bookings in a time window. */
    listForClub: (params: ClubBookingsParams, call?: CallOptions) =>
      this.get<ClubBookingsResponse>(
        "/v2/bookings",
        { clubId: params.clubId, from: params.from, to: params.to },
        call,
      ),

    /** `POST /bookings` — create a booking. Changes real data. */
    create: (body: CreateBookingBody, call?: CallOptions) =>
      this.post<Booking>("/bookings", body, call),

    /** `PATCH /bookings/:id/cancel`. Changes real data. */
    cancel: (bookingId: number, call?: CallOptions): Promise<void> =>
      this.patch<unknown>(`/bookings/${bookingId}/cancel`, undefined, call).then(
        () => undefined,
      ),

    /** `POST /bookings/price-preview` — price for a court/time/players/equipment combination. */
    pricePreview: (body: PricePreviewBody, call?: CallOptions) =>
      this.post<PricePreview>("/bookings/price-preview", body, call),

    /** `POST /bookings/initiate-payment`. Changes real data. */
    initiatePayment: (body: InitiatePaymentBody, call?: CallOptions) =>
      this.post<PaymentInitiation>("/bookings/initiate-payment", body, call),

    /**
     * `GET /bookings/equipments` — rentable equipment of an internal club.
     * `courtId` takes precedence over `sports` (comma-joined).
     */
    listEquipment: (params: EquipmentParams, call?: CallOptions) =>
      this.get<Equipment[]>(
        "/bookings/equipments",
        {
          internalClubId: params.internalClubId,
          courtId: params.courtId,
          sports:
            params.courtId === undefined ? nonEmptyArr(params.sports) : undefined,
          startTime: params.startTime,
          endTime: params.endTime,
        },
        call,
      ),
  };

  readonly tournaments = {
    /** `GET /v3/tournament/typed`. */
    typed: (params: TournamentTypedParams, call?: CallOptions) =>
      this.get<Tournament[]>(
        "/v3/tournament/typed",
        {
          type: params.type,
          communityIds: params.communityIds,
          userId: params.userId,
        },
        call,
      ),

    /**
     * `GET /v2/tournament` — tournament search. Only given filters are sent;
     * `format` uses repeated keys, `communityIds` is comma-joined.
     */
    list: (params: TournamentListParams = {}, call?: CallOptions) =>
      this.get<TournamentListItem[]>(
        "/v2/tournament",
        {
          ...params,
          format: nonEmptyArr(params.format),
          communityIds: nonEmptyArr(params.communityIds)?.join(","),
        },
        call,
        "repeat",
      ),

    /** `GET /v2/tournament/:id`. */
    getById: (tournamentId: number, call?: CallOptions) =>
      this.get<TournamentDetails>(`/v2/tournament/${tournamentId}`, undefined, call),

    /** `GET /tournament/:id/stats` — optionally per `gender`. */
    getStats: (
      tournamentId: number,
      params: { gender?: Gender } = {},
      call?: CallOptions,
    ) =>
      this.get<TournamentStats>(
        `/tournament/${tournamentId}/stats`,
        { gender: params.gender },
        call,
      ),

    /** `GET /tournament/:id/matches`. */
    getMatches: (tournamentId: number, call?: CallOptions) =>
      this.get<TournamentMatch[]>(
        `/tournament/${tournamentId}/matches`,
        undefined,
        call,
      ),

    /** `GET /v2/tournament/streaks` — longest win / loss streaks of a user, by profile `uuid`. */
    getStreaks: (userUuid: string, call?: CallOptions) =>
      this.get<TournamentStreaks>(
        "/v2/tournament/streaks",
        { userUuid },
        call,
      ),

    /** `GET /v2/tournament/user/:id/tournament-statistic` — placements, match totals, rating history. `lastMatches` defaults to `10`. */
    getUserStatistic: (
      userId: number,
      params: UserTournamentStatisticParams = {},
      call?: CallOptions,
    ) =>
      this.get<UserTournamentStatistic>(
        `/v2/tournament/user/${userId}/tournament-statistic`,
        { lastMatches: params.lastMatches ?? 10 },
        call,
      ),

    /** `GET /tournament/user/:id/partners` — frequent partners of a user. */
    getUserPartners: (userId: number, call?: CallOptions) =>
      this.get<TournamentPartner[]>(
        `/tournament/user/${userId}/partners`,
        undefined,
        call,
      ),

    /** `GET /tournament/user/:id/opponents` — frequent opponents of a user. */
    getUserOpponents: (userId: number, call?: CallOptions) =>
      this.get<TournamentOpponent[]>(
        `/tournament/user/${userId}/opponents`,
        undefined,
        call,
      ),

    /** `POST /tournament/add-player-with-position` — join a tournament. Changes real data. */
    join: (body: JoinTournamentBody, call?: CallOptions) =>
      this.post<unknown>("/tournament/add-player-with-position", body, call),

    /** `POST /tournament/initiate-payment` — pay the entry fee. Changes real data. */
    initiatePayment: (body: InitiatePaymentBody, call?: CallOptions) =>
      this.post<PaymentInitiation>("/tournament/initiate-payment", body, call),
  };

  readonly championsLeague = {
    /** `GET /champions-league/:id/standings`. */
    getStandings: (tournamentId: number, call?: CallOptions) =>
      this.get<LeagueStanding[]>(
        `/champions-league/${tournamentId}/standings`,
        undefined,
        call,
      ),

    /** `GET /champions-league/:id/matches`. */
    getMatches: (tournamentId: number, call?: CallOptions) =>
      this.get<LeagueMatch[]>(
        `/champions-league/${tournamentId}/matches`,
        undefined,
        call,
      ),

    /** `GET /champions-league/:id/placements`. */
    getPlacements: (tournamentId: number, call?: CallOptions) =>
      this.get<LeaguePlacement[]>(
        `/champions-league/${tournamentId}/placements`,
        undefined,
        call,
      ),

    /** `GET /champions-league/schedule` — `tournamentIds` uses repeated keys. */
    getSchedule: (tournamentIds: number[], call?: CallOptions) =>
      this.get<LeagueScheduleEntry[]>(
        "/champions-league/schedule",
        { tournamentIds },
        call,
        "repeat",
      ),
  };

  readonly teamLeague = {
    /** `GET /team-league/:id/squads`. */
    getSquads: (tournamentId: number, call?: CallOptions) =>
      this.get<TeamLeagueSquad[]>(
        `/team-league/${tournamentId}/squads`,
        undefined,
        call,
      ),

    /** `GET /team-league/:id/standings`. */
    getStandings: (tournamentId: number, call?: CallOptions) =>
      this.get<LeagueStanding[]>(
        `/team-league/${tournamentId}/standings`,
        undefined,
        call,
      ),

    /** `GET /team-league/:id/encounters`. */
    getEncounters: (tournamentId: number, call?: CallOptions) =>
      this.get<TeamLeagueEncounter[]>(
        `/team-league/${tournamentId}/encounters`,
        undefined,
        call,
      ),

    /** `GET /team-league/:id/placements`. */
    getPlacements: (tournamentId: number, call?: CallOptions) =>
      this.get<LeaguePlacement[]>(
        `/team-league/${tournamentId}/placements`,
        undefined,
        call,
      ),
  };

  readonly openMatches = {
    /** `GET /open-match/typed`. Note: `communityIds` is sent as a JSON array of strings, as the app does. */
    typed: (params: OpenMatchTypedParams, call?: CallOptions) =>
      this.get<OpenMatch[]>(
        "/open-match/typed",
        {
          type: params.type,
          userId: params.userId,
          limit: params.limit,
          communityIds:
            params.communityIds &&
            JSON.stringify(params.communityIds.map(String)),
        },
        call,
      ),
  };

  readonly trainings = {
    /** `GET /training/typed`. */
    typed: (params: TrainingTypedParams, call?: CallOptions) =>
      this.get<Paginated<Training>>("/training/typed", { ...params }, call),
  };

  readonly camps = {
    /** `GET /camps/typed`. */
    typed: (params: CampsTypedParams = { type: "all" }, call?: CallOptions) =>
      this.get<Paginated<Camp>>("/camps/typed", { ...params }, call),
  };

  readonly communities = {
    /** `GET /communities/typed` — `all` / `my` / `admin` / `trending`. */
    typed: (params: CommunityTypedParams, call?: CallOptions) =>
      this.get<Community[]>("/communities/typed", { ...params }, call),

    /** `GET /v2/communities/:id`. */
    getById: (
      communityId: number,
      params: { entityType?: EntityType } = {},
      call?: CallOptions,
    ) =>
      this.get<CommunityDetails>(
        `/v2/communities/${communityId}`,
        { entityType: params.entityType ?? "COMMUNITY" },
        call,
      ),

    /** `GET /v2/communities/:id/tournaments` — optionally filtered by `status`. */
    getTournaments: (
      communityId: number,
      params: { status?: TournamentStatus } = {},
      call?: CallOptions,
    ) =>
      this.get<TournamentListItem[]>(
        `/v2/communities/${communityId}/tournaments`,
        { status: params.status },
        call,
      ),

    /** `GET /communities/:id/races`. */
    getRaces: (communityId: number, call?: CallOptions) =>
      this.get<CommunityRace[]>(
        `/communities/${communityId}/races`,
        undefined,
        call,
      ),

    /** `GET /communities/:id/players`. */
    getPlayers: (
      communityId: number,
      params: CommunityPlayersParams = {},
      call?: CallOptions,
    ) =>
      this.get<CommunityPlayer[]>(
        `/communities/${communityId}/players`,
        { page: 1, limit: 30, ...params },
        call,
      ),

    /** `GET /communities/:id/notifications` — whether the user receives this community's notifications. */
    getNotificationSettings: (communityId: number, call?: CallOptions) =>
      this.get<CommunityNotificationSettings>(
        `/communities/${communityId}/notifications`,
        undefined,
        call,
      ),
  };

  /** Market analytics dashboards (`/analytics/*`). Probably needs an admin / club-owner role. */
  readonly analytics = {
    /** `GET /analytics/market-summary`. */
    marketSummary: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>("/analytics/market-summary", clean(params), call),

    /** `GET /analytics/club-occupancy`. */
    clubOccupancy: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>("/analytics/club-occupancy", clean(params), call),

    /** `GET /analytics/club-occupancy/weekly`. */
    clubOccupancyWeekly: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/club-occupancy/weekly",
        clean(params),
        call,
      ),

    /** `GET /analytics/club-occupancy/daily`. */
    clubOccupancyDaily: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/club-occupancy/daily",
        clean(params),
        call,
      ),

    /** `GET /analytics/club-occupancy/comparison`. */
    clubOccupancyComparison: (
      params: AnalyticsParams = {},
      call?: CallOptions,
    ) =>
      this.get<AnalyticsData>(
        "/analytics/club-occupancy/comparison",
        clean(params),
        call,
      ),

    /** `GET /analytics/time-of-day`. */
    timeOfDay: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>("/analytics/time-of-day", clean(params), call),

    /** `GET /analytics/locations`. */
    locations: (call?: CallOptions) =>
      this.get<AnalyticsData>("/analytics/locations", undefined, call),

    /** `GET /analytics/date-range` — `sources` is comma-joined. */
    dateRange: (params: AnalyticsDateRangeParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/date-range",
        { sources: nonEmptyArr(params.sources) },
        call,
      ),
  };

  /** Internal-club platform analytics (`/analytics/internal-clubs/*`). Probably needs an admin role. */
  readonly internalAnalytics = {
    /** `GET /analytics/internal-clubs/locations`. */
    locations: (call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/internal-clubs/locations",
        undefined,
        call,
      ),

    /** `GET /analytics/internal-clubs/date-range`. */
    dateRange: (call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/internal-clubs/date-range",
        undefined,
        call,
      ),

    /** `GET /analytics/internal-clubs/platform-size`. */
    platformSize: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/internal-clubs/platform-size",
        clean(params),
        call,
      ),

    /** `GET /analytics/internal-clubs/snapshot`. */
    snapshot: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/internal-clubs/snapshot",
        clean(params),
        call,
      ),

    /** `GET /analytics/internal-clubs/growth`. */
    growth: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/internal-clubs/growth",
        clean(params),
        call,
      ),

    /** `GET /analytics/internal-clubs/payments`. */
    payments: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/internal-clubs/payments",
        clean(params),
        call,
      ),

    /** `GET /analytics/internal-clubs/top-clubs` — raw response: array or `{ data, total, page, limit }`. */
    topClubs: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<TopClubsResponse>(
        "/analytics/internal-clubs/top-clubs",
        clean(params),
        call,
      ),

    /** `GET /analytics/internal-clubs/top-communities`. */
    topCommunities: (params: AnalyticsParams = {}, call?: CallOptions) =>
      this.get<AnalyticsData>(
        "/analytics/internal-clubs/top-communities",
        clean(params),
        call,
      ),
  };

  readonly wallets = {
    /** `GET /wallets` — user's wallet in a community/club. */
    get: (params: GetWalletParams, call?: CallOptions) =>
      this.get<Wallet>("/wallets", { ...params }, call),
  };

  readonly notifications = {
    /** `GET /notifications`. */
    list: (params: PaginationParams = {}, call?: CallOptions) =>
      this.get<NotificationsPage>(
        "/notifications",
        { page: 1, limit: 50, ...params },
        call,
      ),
  };

  readonly chats = {
    /** `GET /chats/count-unread`. */
    countUnread: (params: { type?: ChatType } = {}, call?: CallOptions) =>
      this.get<UnreadCount>(
        "/chats/count-unread",
        { type: params.type ?? "PERSONAL" },
        call,
      ),
  };

  readonly assistant = {
    /** `GET /assistant/status` — AI assistant availability and quotas. */
    getStatus: (params: AssistantParams = {}, call?: CallOptions) =>
      this.get<AssistantStatus>(
        "/assistant/status",
        { channel: params.channel ?? "PLAYER_APP" },
        call,
      ),

    /** `GET /assistant/suggestions` — suggested prompts. */
    getSuggestions: (params: AssistantParams = {}, call?: CallOptions) =>
      this.get<{ items: AssistantSuggestion[] }>(
        "/assistant/suggestions",
        { channel: params.channel ?? "PLAYER_APP" },
        call,
      ),

    /** `GET /assistant/conversations`. */
    listConversations: (
      params: AssistantParams & PaginationParams = {},
      call?: CallOptions,
    ) =>
      this.get<Paginated<AssistantConversation>>(
        "/assistant/conversations",
        {
          channel: params.channel ?? "PLAYER_APP",
          page: params.page ?? 1,
          limit: params.limit ?? 10,
        },
        call,
      ),
  };

  readonly liveActivities = {
    /** `POST /live-activities/push-to-start-token` — register an iOS Live Activity push-to-start token. */
    registerPushToStartToken: (
      body: PushToStartTokenBody,
      call?: CallOptions,
    ) => this.post<void>("/live-activities/push-to-start-token", body, call),

    /** `DELETE /live-activities/push-to-start-token` — unregister an iOS Live Activity push-to-start token. */
    unregisterPushToStartToken: (
      body: PushToStartTokenDeleteBody,
      call?: CallOptions,
    ) => this.del<void>("/live-activities/push-to-start-token", body, call),
  };
}
