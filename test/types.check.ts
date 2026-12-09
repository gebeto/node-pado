/**
 * Type-level checks for the `api-typings` spec. Never executed; verified by
 * `bun run typecheck` (tsc). Each `@ts-expect-error` must stay an error, so a
 * type that loosens or renames a field breaks the build.
 */
import type {
  AppNews,
  Club,
  NotificationsPage,
  OpenMatch,
  PadoClient,
  Paginated,
  Tournament,
  User,
} from "../index.ts";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const assertType = <T extends true>(_: T) => {};

declare const client: PadoClient;

// Typed response: endpoint results are typed without casts.
export async function typedResponse() {
  const user = await client.users.getById(1);
  assertType<Equal<typeof user, User>>(true);

  const news = await client.app.getNews();
  assertType<Equal<typeof news, Paginated<AppNews>>>(true);
}

// Raw API field names are kept as the server sends them.
export function rawFieldNames(t: Tournament, u: User) {
  t.user_status;
  // @ts-expect-error — never camelCased
  t.userStatus;
  u.photo_link;
  // @ts-expect-error — never camelCased
  u.photoLink;
}

// Open unions: unknown enum values compile, known ones autocomplete.
export async function openUnions() {
  await client.tournaments.typed({ type: "some_future_type" });
  await client.openMatches.typed({ type: "some_future_type" });
  await client.communities.typed({ type: "some_future_type" });
  await client.communities.getById(1, { entityType: "SOMETHING_NEW" });
}

// Pagination envelope.
export function pagination(news: Paginated<AppNews>, inbox: NotificationsPage) {
  const pages: number = news.meta.totalPages;
  const items: AppNews[] = news.items;
  const unread: number = inbox.unreadCount;
  return [pages, items, unread];
}

// Club discriminated union: narrowing on `type`.
export function clubNarrowing(club: Club) {
  if (club.type === "internal") {
    const name: string = club.clubName;
    club.rules;
    club.priceSlots;
    // @ts-expect-error — external-only field
    club.bookingUrl;
    return name;
  }
  const name: string = club.name;
  club.address;
  club.bookingUrl;
  // @ts-expect-error — internal-only field
  club.clubName;
  return name;
}

// The discriminator itself is closed.
export function closedDiscriminator(club: Club) {
  // @ts-expect-error — `type` is a closed union, not an open one
  if (club.type === "other") return;
}

// Placeholder types accept any object.
export function placeholders() {
  const match: OpenMatch = { anything: 1, nested: { ok: true } };
  return match;
}
