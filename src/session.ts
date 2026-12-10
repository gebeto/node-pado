import type { PadoTokens } from "./types/index.ts";

/**
 * Where a `PadoClient` reads its tokens from, writes refreshed tokens to,
 * and clears them on logout. Any object of this shape works, so you can
 * back it with your own storage.
 *
 * `getTokens()` runs on every request, so keep it synchronous and cheap.
 */
export interface PadoSession {
  /** Current tokens. Called for every request. */
  getTokens(): PadoTokens;
  /** Partial update: an `undefined` token keeps its current value. */
  setTokens(tokens: PadoTokens): void;
  /** Forget both tokens (called after a successful logout). */
  clear(): void;
  /** On 401, refresh once and retry. `undefined` means `true`. */
  readonly autoRefresh?: boolean;
  /** Called by the client after a successful token refresh, with the full current pair. */
  onTokensRefreshed?(tokens: PadoTokens): void;
}

export interface TokenSessionOptions extends PadoTokens {
  /** On 401, call `/auth/update-tokens` once and retry. Default `true`. */
  autoRefresh?: boolean;
  /** Called whenever tokens change after a refresh — persist them here. */
  onTokensRefreshed?: (tokens: PadoTokens) => void;
}

/** Session for a signed-in user: holds an access token and a refresh token. */
export class TokenSession implements PadoSession {
  readonly autoRefresh: boolean;
  private accessToken?: string;
  private refreshToken?: string;
  private readonly callback?: (tokens: PadoTokens) => void;

  constructor(options: TokenSessionOptions = {}) {
    this.accessToken = options.accessToken;
    this.refreshToken = options.refreshToken;
    this.autoRefresh = options.autoRefresh ?? true;
    this.callback = options.onTokensRefreshed;
  }

  getTokens(): PadoTokens {
    return { accessToken: this.accessToken, refreshToken: this.refreshToken };
  }

  setTokens(tokens: PadoTokens): void {
    if (tokens.accessToken !== undefined) this.accessToken = tokens.accessToken;
    if (tokens.refreshToken !== undefined)
      this.refreshToken = tokens.refreshToken;
  }

  clear(): void {
    this.accessToken = undefined;
    this.refreshToken = undefined;
  }

  onTokensRefreshed(tokens: PadoTokens): void {
    this.callback?.(tokens);
  }
}

/**
 * Session with no tokens: requests carry no `Authorization` header and no
 * refresh cookie, and are never auto-refreshed. Writes are ignored.
 * Use it for public endpoints such as login and registration.
 */
export class AnonymousSession implements PadoSession {
  readonly autoRefresh = false;

  getTokens(): PadoTokens {
    return {};
  }

  setTokens(_tokens: PadoTokens): void {}

  clear(): void {}
}
