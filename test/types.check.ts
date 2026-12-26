/**
 * Type-level checks for the `api-typings` spec. Never executed; verified by
 * `bun run typecheck` (tsc). Each `@ts-expect-error` must stay an error, so a
 * type that loosens or renames a field breaks the build.
 */
import type {
  AppNews,
  Booking,
  ClubSummary,
  CommunityRace,
  TournamentPartner,
  UserTournamentStatistic,
  ClubFacilityType,
  ExternalClub,
  LocationCityItem,
  LocationCountryItem,
  PaymentObj,
  RatingGrade,
  RatingObj,
  AuthSessionResponse,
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
  UserProfile,
  UserRecord,
  UserSearchResponse,
  WorkingHours,
  AuthSessionResult,
  PadoSession,
  PadoTokens,
} from "../index.ts";
import {
  AnonymousSession,
  PadoClient as Client,
  TokenSession,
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
  const booking: Booking = { anything: 1, nested: { ok: true } };
  return booking;
}

// Former placeholders follow the OpenAPI description: optional DTO fields stay optional.
export function openMatchFromDescription(m: OpenMatch) {
  assertType<Equal<OpenMatch["club"], ClubSummary | undefined>>(true);
  const slots: number = m.maxParticipants;
  // @ts-expect-error — `club` is optional
  const name: string = m.club.name;
  return [slots, name];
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
  const arr: TopClubsResponse<{ id: number }> = [{ id: 1 }];
  const env: TopClubsResponse<{ id: number }> = { data: [{ id: 1 }], total: 1, page: 1, limit: 10 };
  // @ts-expect-error — envelope requires `data`
  const bad: TopClubsResponse = { total: 1, page: 1, limit: 10 };
  return [arr, env, bad];
}

// Analytics responses and params are typed per endpoint.
export async function analyticsTypes() {
  const summary = await client.analytics.marketSummary({ from: "2026-01-01", to: "2026-01-31" });
  assertType<Equal<typeof summary.totalClubs, number>>(true);
  // @ts-expect-error — unknown filter key
  await client.analytics.marketSummary({ dateFrom: "2026-01-01" });
  const weekly = await client.analytics.clubOccupancyWeekly({ weeks: 2 });
  const monday: number | undefined = weekly.Monday;
  return monday;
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

// ---- User profile variants -------------------------------------------------

// Full profile is usable where the follower-less profile is expected.
export function userProfileVariants(u: User, session: AuthSessionResponse, row: UserRecord) {
  const takesProfile = (_: UserProfile) => {};
  takesProfile(u);
  takesProfile(session.user);
  const token: string = session.access_token;
  // @ts-expect-error — login user has no follower fields
  session.user.followersCount;
  // @ts-expect-error — never camelCased
  session.accessToken;
  const city: string | null = row.city;
  // @ts-expect-error — the flat row has no nested location
  row.location;
  return [token, city];
}

// Account write responses are typed.
export async function accountResponses() {
  const sms = await client.sms.checkVerificationCode("1234");
  const phone: string = sms.phoneNumber;
  const scale = await client.users.updateRatingScale("ELO");
  const s: string = scale.ratingScale;
  const profile = await client.users.updateProfile({ countryId: 1, cityId: 2 });
  assertType<Equal<typeof profile, UserProfile>>(true);
  return [phone, s];
}

// ---- Confirmed location items ----------------------------------------------

export function locationItems(country: LocationCountryItem, city: LocationCityItem) {
  assertType<Equal<LocationCountryItem["dialCode"], string>>(true);
  assertType<Equal<LocationCityItem["stateId"], number | null>>(true);
  const iso: string = country.isoCode;
  const tz: string = city.timezone;
  return [iso, tz];
}

// ---- Observed enum values --------------------------------------------------

// Known grade is a listed member, and the field uses the union.
export function knownGrade(r: RatingObj) {
  assertType<Equal<RatingObj["grade"], RatingGrade>>(true);
  const known: Extract<RatingGrade, "C-"> = "C-";
  return r.grade === known;
}

// Unknown facility values still type-check.
export function futureFacility(club: ExternalClub) {
  const facilities: ClubFacilityType[] = ["parking", "sauna"];
  const next: ExternalClub = { ...club, facilities };
  return next;
}

// Service fee can be null.
export function nullServiceFee(p: PaymentObj) {
  const next: PaymentObj = { ...p, serviceFee: null };
  return next;
}

// Partner items accept extra fields; statistic keeps numeric strings.
export function playerStats(stat: UserTournamentStatistic) {
  const partner: TournamentPartner = {
    userId: 1,
    firstName: "Jane",
    lastName: "Doe",
    photoLink: null,
    rating: 1000,
    alternativeRating: null,
    matchesCount: 3,
    isDeleted: false,
    anything: 1,
    nested: { ok: true },
  };
  const played: string = stat.tournaments.tournamentsPlayed;
  const won: number | null = stat.matches.matchesWon;
  return [partner, played, won];
}

// ---- Sessions ----------------------------------------------------------------

export function sessionTypes(result: AuthSessionResult) {
  // @ts-expect-error — tokens are no longer client options; use a session
  new Client({ accessToken: "A" });

  const plain: PadoSession = {
    getTokens: () => ({}),
    setTokens: () => {},
    clear: () => {},
  };
  const client = new Client({ session: plain });
  // @ts-expect-error — the active session is read-only; use setSession
  client.session = new AnonymousSession();
  client.setSession(new TokenSession(result.tokens));

  const t: PadoTokens = result.tokens;
  const raw: string = result.access_token;
  // @ts-expect-error — the server field stays snake_case
  result.accessToken;
  return [t, raw];
}

// ---- OpenAPI-aligned shapes --------------------------------------------------

// README example: review page and review body.
export async function reviewExample() {
  const page = await client.reviews.list("int-12", { page: 1 });
  const avg: number = page.averageRating;
  const courts: number = page.averageRatings.courts;
  const mine = page.myReview?.text;
  await client.reviews.create("int-12", {
    text: "Great courts",
    ratings: { courts: 5, staff: 4, lockerRooms: 4, value: 4, access: 5 },
  });
  // @ts-expect-error — the guessed `rating` field is gone; use `ratings`
  await client.reviews.create("int-12", { text: "x", rating: 5 });
  const { sports } = await client.internalClubs.getSports(5);
  const consent = await client.internalClubs.getMarketingConsent(5);
  const ask: boolean = consent.shouldAsk;
  return [avg, courts, mine, sports, ask];
}

// Exact request bodies: required DTO fields, no unknown keys.
export async function exactBodies() {
  await client.bookings.create({ courtId: 1, startTime: "s", endTime: "e", totalAmount: 10 });
  // @ts-expect-error — unknown key rejected
  await client.bookings.create({ courtId: 1, startTime: "s", endTime: "e", totalAmount: 10, foo: 1 });
  // @ts-expect-error — `totalAmount` is required
  await client.bookings.create({ courtId: 1, startTime: "s", endTime: "e" });
  await client.bookings.pricePreview({ courtId: 1, passId: 4 });
  // @ts-expect-error — unknown key rejected
  await client.bookings.pricePreview({ courtId: 1, foo: 1 });
  const pay = await client.bookings.initiatePayment({ courtId: 1, startTime: "s", endTime: "e" });
  const ref: string = pay.data.payment_intent_id;
  await client.tournaments.initiatePayment({ tournamentId: 1, paymentPlayerIds: [7], redirectUrl: "u" });
  // @ts-expect-error — `paymentPlayerIds` and `redirectUrl` are required
  await client.tournaments.initiatePayment({ tournamentId: 1 });
  // @ts-expect-error — `redirectUrl` is required
  await client.tournaments.initiatePayment({ tournamentId: 1, paymentPlayerIds: [7] });
  await client.tournaments.join({ tournamentId: 1, player1Id: 7, role: "player" });
  // @ts-expect-error — `player1Id` and `role` are required
  await client.tournaments.join({ tournamentId: 1, position: 1 });
  const preview = await client.bookings.pricePreview({});
  const charge: number = preview.chargeTotal;
  // @ts-expect-error — equipment needs a time window
  await client.bookings.listEquipment({ courtId: 9 });
  return [ref, charge];
}

// Partner items are typed from the description.
export async function partnerItems() {
  const [partner] = await client.tournaments.getUserPartners(7, { filter: "won" });
  if (partner) {
    assertType<Equal<typeof partner.matchesCount, number>>(true);
    const count: number = partner.matchesCount;
    return count;
  }
  // @ts-expect-error — community tournaments need a status
  await client.communities.getTournaments(171);
  // @ts-expect-error — trainings need a userId
  await client.trainings.typed({ type: "home" });
}

// Unknown enum values stay assignable to typed DTOs.
export function openRaceStatus(race: CommunityRace) {
  const future: CommunityRace = { ...race, status: "paused" };
  return future;
}

// Assistant conversation list items follow the list DTO.
export async function assistantConversations() {
  const page = await client.assistant.listConversations({ channel: "CRM", internalClubId: 26 });
  const first = page.items[0];
  const turns: number | undefined = first?.turnCount;
  // @ts-expect-error — messages belong to a single conversation, not the list item
  first?.messages;
  return turns;
}
