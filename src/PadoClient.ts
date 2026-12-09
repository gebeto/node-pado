import {
  buildQuery,
  decodeJwt,
  PadoApiError,
  parseBody,
  readRefreshTokenCookie,
  type CallOptions,
  type HttpMethod,
  type RequestOptions,
} from "./http.ts";

import type {
  AppConfigValue,
  AppNews,
  AppNewsParams,
  AssistantConversation,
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

export interface PadoClientOptions extends PadoTokens {
  /** Defaults to `https://api.pado.app`. */
  baseUrl?: string;
  /** Sent as `app-version`. Defaults to `2.0.6` (the captured iOS build). */
  appVersion?: string;
  /** Sent as `app-locale`. Defaults to `en`. */
  locale?: string;
  /** Sent as `user-type`. Defaults to `ios`. */
  userType?: string;
  /** Extra headers sent with every request. */
  headers?: Record<string, string>;
  /** Custom fetch (React Native polyfills, tests, proxies…). */
  fetch?: FetchLike;
  /** On 401, call `/auth/update-tokens` once and retry. Default `true`. */
  autoRefresh?: boolean;
  /**
   * Send the refresh token as a `Cookie` header. Browsers forbid this header,
   * so the default is `true` outside browsers and `false` inside (where
   * `credentials: "include"` is used instead).
   */
  sendCookieHeader?: boolean;
  /** Called whenever tokens change after a refresh — persist them here. */
  onTokensRefreshed?: (tokens: PadoTokens) => void;
}

/** Minimal fetch signature so any runtime's implementation fits. */
export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

const DEFAULT_BASE_URL = "https://api.pado.app";
const isBrowser =
  typeof (globalThis as { document?: unknown }).document !== "undefined";

/**
 * Typed client for the Pado (padel/tennis) API at `api.pado.app`.
 *
 * ```ts
 * const pado = new PadoClient({ accessToken, refreshToken });
 * const me = await pado.users.getById(pado.currentUserId!);
 * ```
 */
export class PadoClient {
  readonly baseUrl: string;
  private accessToken?: string;
  private refreshToken?: string;
  private readonly opts: PadoClientOptions;
  private readonly fetchImpl: FetchLike;
  private refreshing?: Promise<void>;

  constructor(options: PadoClientOptions = {}) {
    this.opts = options;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.accessToken = options.accessToken;
    this.refreshToken = options.refreshToken;
    this.fetchImpl =
      options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  }

  // ---- Token management ----------------------------------------------------

  setTokens(tokens: PadoTokens): void {
    if (tokens.accessToken !== undefined) this.accessToken = tokens.accessToken;
    if (tokens.refreshToken !== undefined)
      this.refreshToken = tokens.refreshToken;
  }

  getTokens(): PadoTokens {
    return { accessToken: this.accessToken, refreshToken: this.refreshToken };
  }

  /** Decoded (unverified) access-token payload. */
  get tokenPayload(): JwtPayload | undefined {
    return this.accessToken
      ? decodeJwt<JwtPayload>(this.accessToken)
      : undefined;
  }

  /** Current user's id, taken from the access token `sub` claim. */
  get currentUserId(): number | undefined {
    return this.tokenPayload?.sub;
  }

  /** URL for the socket.io websocket connection used by the app (chats, live updates). */
  socketUrl(): string {
    const ws = this.baseUrl.replace(/^http/, "ws");
    return `${ws}/socket.io/?transport=websocket${this.accessToken ? `&token=${encodeURIComponent(this.accessToken)}` : ""}`;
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

  private buildHeaders(options: RequestOptions): Record<string, string> {
    const h: Record<string, string> = {
      Accept: "application/json",
      "app-version": this.opts.appVersion ?? "2.0.6",
      "app-locale": this.opts.locale ?? "en",
      "user-type": this.opts.userType ?? "ios",
      ...this.opts.headers,
    };
    if (options.body !== undefined || options.skipAuth)
      h["Content-Type"] = "application/json";
    if (!options.skipAuth && this.accessToken)
      h.Authorization = `Bearer ${this.accessToken}`;
    if (this.refreshToken && (this.opts.sendCookieHeader ?? !isBrowser)) {
      h.Cookie = `refreshToken=${this.refreshToken}`;
    }
    return { ...h, ...options.headers };
  }

  private async send(
    method: HttpMethod,
    path: string,
    options: RequestOptions,
    retried = false,
  ): Promise<Response> {
    const url = `${this.baseUrl}${path}${buildQuery(options.query)}`;
    const res = await this.fetchImpl(url, {
      method,
      headers: this.buildHeaders(options),
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      credentials: isBrowser ? "include" : undefined,
    });

    if (
      res.status === 401 &&
      !retried &&
      !options.skipAuth &&
      (this.opts.autoRefresh ?? true) &&
      this.refreshToken
    ) {
      await this.refreshTokens();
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

  /** Refresh tokens once, sharing the in-flight promise between concurrent callers. */
  private refreshTokens(): Promise<void> {
    this.refreshing ??= this.auth
      .updateTokens()
      .then(() => undefined)
      .finally(() => {
        this.refreshing = undefined;
      });
    return this.refreshing;
  }

  private get<T>(
    path: string,
    query?: RequestOptions["query"],
    call?: CallOptions,
  ): Promise<T> {
    return this.request<T>("GET", path, { query, signal: call?.signal });
  }

  private post<T>(
    path: string,
    body?: unknown,
    call?: CallOptions,
  ): Promise<T> {
    return this.request<T>("POST", path, { body, signal: call?.signal });
  }

  // ---- Endpoints -----------------------------------------------------------

  readonly auth = {
    /**
     * `POST /auth/update-tokens` — exchange the refresh token (sent as cookie)
     * for new tokens. Stores the new tokens and fires `onTokensRefreshed`.
     */
    updateTokens: async (call?: CallOptions): Promise<UpdateTokensResponse> => {
      const res = await this.send("POST", "/auth/update-tokens", {
        skipAuth: true,
        signal: call?.signal,
      });
      const body = ((await parseBody(res)) ?? {}) as UpdateTokensResponse;
      const tokens: PadoTokens = {
        accessToken:
          typeof body.accessToken === "string" ? body.accessToken : undefined,
        refreshToken:
          (typeof body.refreshToken === "string"
            ? body.refreshToken
            : undefined) ?? readRefreshTokenCookie(res),
      };
      this.setTokens(tokens);
      this.opts.onTokensRefreshed?.(this.getTokens());
      return body;
    },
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

    /** `GET /v2/users` — players leaderboard. */
    list: (params: ListUsersParams = {}, call?: CallOptions) =>
      this.get<UserListItem[]>("/v2/users", { ...params }, call),

    /** `POST /users/device` — register an FCM push token. */
    registerDevice: (body: RegisterDeviceBody, call?: CallOptions) =>
      this.post<void>("/users/device", body, call),
  };

  readonly coaches = {
    /** `GET /v2/coaches`. */
    list: (params: ListCoachesParams = {}, call?: CallOptions) =>
      this.get<Coach[]>(
        "/v2/coaches",
        { ...params, rating: params.rating?.toFixed(1) },
        call,
      ),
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
  };

  readonly bookings = {
    /** `GET /bookings/:userId/bookings`. */
    listForUser: (userId: number, call?: CallOptions) =>
      this.get<Booking[]>(`/bookings/${userId}/bookings`, undefined, call),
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
  };
}
