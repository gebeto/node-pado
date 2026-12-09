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
  PagedResult,
  Paginated,
  PriceSlot,
  TopClubsResponse,
  Tournament,
  TournamentBase,
  TournamentStatus,
  User,
  UserSearchResponse,
  WorkingHours,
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

// ---- Additional endpoints --------------------------------------------------

// Paged unified clubs: flat envelope, items narrow on `type`.
export async function pagedClubs() {
  const page = await client.clubs.listPaged({ cityIds: [1] });
  assertType<Equal<typeof page, PagedResult<Club>>>(true);
  const total: number = page.total;
  // @ts-expect-error — not the `Paginated` envelope
  page.meta;
  for (const club of page.items) {
    if (club.type === "internal") club.clubName;
    else club.bookingUrl;
  }
  return total;
}

// Player search keeps the raw snake_case key.
export async function userSearch() {
  const res = await client.users.search("anna");
  assertType<Equal<typeof res, UserSearchResponse>>(true);
  res.search_result;
  // @ts-expect-error — never camelCased
  res.searchResult;
}

// Tournament status is open; unknown statuses compile.
export function tournamentStatus() {
  const known: TournamentStatus = "in_progress";
  const future: TournamentStatus = "some_future_status";
  return [known, future];
}

// Top clubs accepts both response shapes.
export function topClubsShapes() {
  const arr: TopClubsResponse = [{ id: 1 }];
  const env: TopClubsResponse = { data: [{ id: 1 }], total: 1, page: 1, limit: 10 };
  // @ts-expect-error — envelope requires `data`
  const bad: TopClubsResponse = { total: 1, page: 1, limit: 10 };
  return [arr, env, bad];
}

// Write methods resolve to `void` where the response is ignored.
export async function voidWrites() {
  const r1 = await client.bookings.cancel(1);
  const r2 = await client.reviews.delete(1);
  const r3 = await client.auth.logout();
  assertType<Equal<typeof r1 | typeof r2 | typeof r3, void>>(true);
}

// Namespaces are read-only.
export function readonlyNamespaces() {
  // @ts-expect-error — namespaces cannot be reassigned
  client.users = {} as any;
}

// Fields seen as null are typed as their value type plus null.
export function nullableFields() {
  const none: User["description"] = null;
  const some: User["description"] = "Placeholder bio";
  return [none, some];
}

// Weekday casing: lowercase in working hours, capitalized in price slots.
export function weekdayCasing(slot: PriceSlot) {
  const hours: WorkingHours = { day: "monday", isOpen: true, openTime: null, closeTime: null };
  const days: PriceSlot["days"] = ["Monday"];
  return [hours, days, slot.days];
}

// Feed tournaments extend the embedded TournamentBase.
export function tournamentHierarchy(t: Tournament, base: TournamentBase) {
  const takesBase = (_: TournamentBase) => {};
  takesBase(t);
  t.players;
  // @ts-expect-error — embedded tournaments have no players list
  base.players;
}
