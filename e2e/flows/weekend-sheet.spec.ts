import {
  expect,
  test,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";

import type { components } from "../../src/api/schema";
import { BOOKING_IDS, confirmed, hold } from "../support/bookings";
import { overrideNext, resetFakeApi } from "../support/fake-api-control";
import { openItemsScreen } from "../support/items";
import { expectPrivatePage } from "../support/private-page";
import { signInThroughProxy, USERS } from "../support/session";
import {
  APRIL_FROM,
  APRIL_TO,
  ASOCIACION_NAME,
  BAR_NAME,
  FROM,
  LUCIA_NAME,
  MARCOS_NAME,
  sheetCalls,
  TO,
} from "../support/weekend-sheet";

type Movement = components["schemas"]["WeekendSheetMovementWithPrices"];

const UNAVAILABLE =
  "El sistema no está respondiendo. Probá de nuevo en unos minutos.";
const GENERIC = "Algo salió mal. Probá de nuevo.";
const NETWORK = "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.";
const INVALID_RANGE =
  "Revisá el período: «Hasta» no puede ser antes de «Desde», y son como mucho 7 días.";
const LOADING = "Cargando la hoja…";
const EMPTY_DAY = "No hay entregas ni retiros.";
const PATH = `/hoja?from=${FROM}&to=${TO}`;
const APRIL_PATH = `/hoja?from=${APRIL_FROM}&to=${APRIL_TO}`;
/**
 * Thursday 7 March 2030 at noon in Argentina. With the clock in 2030 the days of the fixtures are of the current year,
 * so they show without it: `vie 8 mar`.
 */
const THURSDAY = new Date("2030-03-07T15:00:00Z");
/** Friday 5 April 2030 at noon in Argentina: the overdue pickups of March are before the April range. */
const APRIL_FRIDAY = new Date("2030-04-05T15:00:00Z");

/** AC-F1: the clock and the range the sheet asks for by default, today and the next 3 days in Argentina. */
const DEFAULT_RANGES = [
  { now: "2030-03-07T15:00:00Z", from: "2030-03-07", to: "2030-03-10" },
  { now: "2030-03-09T02:00:00Z", from: "2030-03-08", to: "2030-03-11" },
  { now: "2030-02-26T15:00:00Z", from: "2030-02-26", to: "2030-03-01" },
  { now: "2030-12-30T15:00:00Z", from: "2030-12-30", to: "2031-01-02" },
];

const luciaDelivery: Movement = {
  kind: "delivery",
  at: confirmed.deliveryAt,
  date: "2030-03-08",
  booking: confirmed,
};
const barPickup: Movement = {
  kind: "pickup",
  at: hold.pickupAt,
  date: "2030-03-09",
  booking: hold,
};
const luciaPickup: Movement = {
  kind: "pickup",
  at: confirmed.pickupAt,
  date: "2030-03-10",
  booking: confirmed,
};

function pageOf(items: Movement[], nextCursor: string | null) {
  return { items, nextCursor };
}

test.beforeEach(async ({ request }) => {
  await resetFakeApi(request);
});

const main = (page: Page) => page.getByRole("main");
const headings = (page: Page) => main(page).getByRole("heading", { level: 2 });
const section = (page: Page, name: string) =>
  main(page).getByRole("region", { name, exact: true });
const rowsOf = (page: Page, name: string) =>
  section(page, name).getByRole("listitem");
const more = (page: Page) =>
  main(page).getByRole("button", { name: "Ver más" });
const retry = (page: Page) =>
  main(page).getByRole("button", { name: "Reintentar" });
const kindOption = (page: Page, name: string) =>
  page.getByRole("radiogroup", { name: "Tipo" }).getByRole("radio", { name });

const KIND_OPTIONS = ["Todo", "Entregas", "Retiros", "Atrasados"];

/** Shift+Tab from the field after the group, as a keyboard user does, and then to the option, checked or not. */
async function focusByKeyboard(page: Page, option: Locator) {
  await page.getByLabel("Estado").focus();
  await page.keyboard.press("Shift+Tab");
  await option.focus();
}

/** How many pixels differ between two screenshots of the same box with at least that WCAG contrast. */
async function contrastingPixels(
  page: Page,
  before: Buffer,
  after: Buffer,
  contrast: number,
) {
  return page.evaluate(
    async ({ shots, contrast }) => {
      const [first, second] = await Promise.all(
        shots.map(async (shot) => {
          const bytes = Uint8Array.from(atob(shot), (c) => c.charCodeAt(0));
          const image = await createImageBitmap(new Blob([bytes]));
          const canvas = new OffscreenCanvas(image.width, image.height);
          const context = canvas.getContext("2d")!;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      const luminance = (data: Uint8ClampedArray, at: number) =>
        [0.2126, 0.7152, 0.0722].reduce((sum, weight, channel) => {
          const c = data[at + channel] / 255;
          const linear =
            c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          return sum + weight * linear;
        }, 0);
      let count = 0;
      for (let at = 0; at < first.length; at += 4) {
        const [low, high] = [luminance(first, at), luminance(second, at)].sort(
          (a, b) => a - b,
        );
        if ((high + 0.05) / (low + 0.05) >= contrast) count++;
      }
      return count;
    },
    {
      shots: [before.toString("base64"), after.toString("base64")],
      contrast,
    },
  );
}

async function signInAs(page: Page, user: keyof typeof USERS) {
  await signInThroughProxy(page, USERS[user].email, USERS[user].password);
}

/** Opens the sheet with the clock fixed, so "today" and the year of the days do not depend on the day the test runs. */
async function openSheet(page: Page, path: string, now: Date = THURSDAY) {
  await page.clock.setFixedTime(now);
  await openItemsScreen(page, path);
}

/** The calls to `GET /weekend-sheet` once the page made exactly `count` of them, so an extra one fails the test. */
async function calls(request: APIRequestContext, count: number) {
  await expect.poll(async () => (await sheetCalls(request)).length).toBe(count);
  return sheetCalls(request);
}

function urlOf(page: Page) {
  const url = new URL(page.url());
  return `${url.pathname}${url.search}`;
}

for (const { now, from, to } of DEFAULT_RANGES) {
  /** AC-F1 */
  test(`at ${now} the sheet asks from ${from} to ${to}, shows them in Desde and Hasta, and the URL stays /hoja`, async ({
    page,
    request,
  }) => {
    await signInAs(page, "ana");
    await openSheet(page, "/hoja", new Date(now));
    await expect(page.getByLabel("Desde")).toHaveValue(from);
    await expect(page.getByLabel("Hasta")).toHaveValue(to);
    const [call] = await calls(request, 1);
    expect([...call.keys()].sort()).toEqual(["from", "to"]);
    expect(call.get("from")).toBe(from);
    expect(call.get("to")).toBe(to);
    expect(urlOf(page)).toBe("/hoja");
  });
}

/** AC-F2 */
test("each day shows its movements in the order of the API, and a row has the time, the status, the customer with WhatsApp, the address, the items, the note and the balance, without line prices", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Hoja del fin de semana" }),
  ).toBeVisible();
  await expect(headings(page)).toHaveText(["vie 8 mar", "sáb 9 mar"]);

  const lucia = rowsOf(page, "vie 8 mar");
  await expect(lucia).toHaveCount(1);
  for (const text of [
    "Entrega 08:00",
    "Confirmada",
    LUCIA_NAME,
    "Av. Costanera 1200, Corrientes",
    "Silla Tiffany blanca × 8 · Copa de vino × 12",
    "Llevar mantel de repuesto",
    "A cobrar $ 12.000",
  ]) {
    await expect(lucia).toContainText(text);
  }
  await expect(lucia.getByText("$ 12.000")).toHaveCSS("font-weight", "800");
  await expect(
    lucia.getByRole("link", { name: "3794 555000" }),
  ).toHaveAttribute("href", "https://wa.me/5493794555000");
  await expect(lucia.getByRole("link", { name: LUCIA_NAME })).toHaveAttribute(
    "href",
    `/reservas/${BOOKING_IDS.lucia}`,
  );
  await expect(lucia.locator("a a")).toHaveCount(0);

  const bar = rowsOf(page, "sáb 9 mar");
  await expect(bar).toHaveCount(2);
  await expect(bar.nth(0)).toHaveText(
    `Entrega 11:30 Bloqueo ${BAR_NAME} 3624 987654 Copa de vino × 20 A cobrar $ 8.000`,
    { useInnerText: true },
  );
  await expect(bar.nth(1)).toHaveText(
    `Retiro 19:00 Bloqueo ${BAR_NAME} 3624 987654 Copa de vino × 20 A cobrar $ 8.000`,
    { useInnerText: true },
  );

  await expect(main(page)).not.toContainText("c/u");
  await expect(main(page)).not.toContainText("$ 1.500");
  await expect(more(page)).toBeVisible();
  const [call] = await calls(request, 1);
  expect(call.has("cursor")).toBe(false);
  expect(call.has("limit")).toBe(false);
  expect(call.get("from")).toBe(FROM);
  expect(call.get("to")).toBe(TO);
});

/**
 * AC-F2, INV-FE-01: a pickup, a delivery and a pickup of three bookings on one day, which is neither blocks of
 * deliveries and pickups nor the order of the kinds, so only keeping the order of the API shows them like this.
 */
test("a day keeps the order of the API, mixing deliveries and pickups of different bookings", async ({
  page,
  request,
}) => {
  const marcos = {
    ...confirmed,
    id: BOOKING_IDS.marcos,
    customer: {
      id: "dddddddd-0000-4000-8000-000000000005",
      name: MARCOS_NAME,
      whatsapp: "3624 111222",
    },
  };
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    status: 200,
    body: pageOf(
      [
        {
          kind: "pickup",
          at: "2030-03-08T12:00:00Z",
          date: "2030-03-08",
          booking: confirmed,
        },
        {
          kind: "delivery",
          at: "2030-03-08T17:00:00Z",
          date: "2030-03-08",
          booking: hold,
        },
        {
          kind: "pickup",
          at: "2030-03-08T21:00:00Z",
          date: "2030-03-08",
          booking: marcos,
        },
      ],
      null,
    ),
  });
  await openSheet(page, PATH);
  await expect(rowsOf(page, "vie 8 mar")).toHaveText([
    new RegExp(`^Retiro 09:00.*${LUCIA_NAME}`),
    new RegExp(`^Entrega 14:00.*${BAR_NAME}`),
    new RegExp(`^Retiro 18:00.*${MARCOS_NAME}`),
  ]);
});

/** AC-F3 */
test("Ver más asks for the next cursor and brings the rest of the days, an empty one included, and then disappears", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, PATH);
  await expect(headings(page)).toHaveCount(2);
  await more(page).click();
  await expect(headings(page)).toHaveText([
    "vie 8 mar",
    "sáb 9 mar",
    "dom 10 mar",
    "lun 11 mar",
  ]);
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
  await expect(rowsOf(page, "sáb 9 mar")).toHaveCount(2);
  const sunday = rowsOf(page, "dom 10 mar");
  await expect(sunday).toHaveCount(1);
  await expect(sunday).toContainText("Retiro 17:00");
  await expect(sunday).toContainText(LUCIA_NAME);
  await expect(section(page, "lun 11 mar")).toContainText(EMPTY_DAY);
  await expect(rowsOf(page, "lun 11 mar")).toHaveCount(0);
  await expect(more(page)).toHaveCount(0);

  const [first, second] = await calls(request, 2);
  expect(first.has("cursor")).toBe(false);
  expect(second.get("cursor")).toBe("w-3");
  expect(second.get("from")).toBe(FROM);
  expect(second.get("to")).toBe(TO);
});

/** AC-F3 */
test("a movement that the next page repeats shows once", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    query: { cursor: "w-2" },
    status: 200,
    body: pageOf([barPickup, luciaPickup], null),
  });
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    status: 200,
    body: pageOf([luciaDelivery, barPickup], "w-2"),
  });
  await openSheet(page, PATH);
  await more(page).click();
  await expect(rowsOf(page, "dom 10 mar")).toHaveCount(1);
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
  await expect(rowsOf(page, "vie 8 mar")).toContainText("Entrega 08:00");
  await expect(rowsOf(page, "sáb 9 mar")).toHaveCount(1);
  await expect(main(page).getByText(BAR_NAME)).toHaveCount(1);
});

/** AC-F4 */
test("a Ver más that fails keeps the rows, and Reintentar asks for the same cursor", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    query: { cursor: "w-3" },
    times: 2,
    status: 502,
    body: { error: "upstream_unavailable" },
  });
  await openSheet(page, PATH);
  await more(page).click();
  await expect(main(page).getByRole("alert")).toHaveText(UNAVAILABLE);
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
  await expect(rowsOf(page, "sáb 9 mar")).toHaveCount(2);
  await expect(more(page)).toHaveCount(0);

  await retry(page).click();
  await expect(rowsOf(page, "dom 10 mar")).toHaveCount(1);
  await expect(main(page).getByRole("alert")).toHaveCount(0);
  const all = await calls(request, 4);
  expect(all.map((call) => call.get("cursor"))).toEqual([
    null,
    "w-3",
    "w-3",
    "w-3",
  ]);
});

/** AC-F5 */
test("the type filter travels to the API and an empty day says what is missing", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, `${PATH}&kind=pickup`);
  await expect(headings(page)).toHaveText([
    "vie 8 mar",
    "sáb 9 mar",
    "dom 10 mar",
    "lun 11 mar",
  ]);
  await expect(section(page, "vie 8 mar")).toContainText("No hay retiros.");
  await expect(section(page, "lun 11 mar")).toContainText("No hay retiros.");
  await expect(rowsOf(page, "sáb 9 mar")).toHaveCount(1);
  await expect(rowsOf(page, "sáb 9 mar")).toContainText("Retiro 19:00");
  await expect(rowsOf(page, "dom 10 mar")).toContainText("Retiro 17:00");

  await openSheet(page, `${PATH}&kind=delivery`);
  await expect(rowsOf(page, "vie 8 mar")).toContainText("Entrega 08:00");
  await expect(rowsOf(page, "sáb 9 mar")).toContainText("Entrega 11:30");
  await expect(section(page, "dom 10 mar")).toContainText("No hay entregas.");
  await expect(section(page, "lun 11 mar")).toContainText("No hay entregas.");
  const all = await calls(request, 2);
  expect(all.map((call) => call.get("kind"))).toEqual(["pickup", "delivery"]);
});

/** AC-F6 */
test("the overdue pickups go first, with their day and time, and then the days of the range", async ({
  page,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, APRIL_PATH, APRIL_FRIDAY);
  await expect(headings(page)).toHaveText(["Retiros atrasados", "vie 5 abr"]);
  const overdue = rowsOf(page, "Retiros atrasados");
  await expect(overdue).toHaveCount(2);
  await expect(overdue.nth(0)).toContainText(LUCIA_NAME);
  await expect(overdue.nth(0)).toContainText("Retiro dom 10 mar, 17:00");
  await expect(overdue.nth(0)).toContainText("Confirmada");
  await expect(overdue.nth(1)).toContainText(MARCOS_NAME);
  await expect(overdue.nth(1)).toContainText("Retiro dom 24 mar, 19:00");
  await expect(overdue.nth(1)).toContainText("Entregada");
  await expect(overdue.nth(1)).toContainText("Calle 9 de Julio 450");
  await expect(overdue.nth(1)).toContainText("A cobrar $ 2.500");

  const friday = rowsOf(page, "vie 5 abr");
  await expect(friday).toHaveCount(1);
  await expect(friday).toContainText(ASOCIACION_NAME);
  await expect(friday).toContainText("Entrega 09:00");
  await expect(friday).toContainText("Devuelta");
  await expect(friday).toContainText("Saldado");
  await expect(friday).not.toContainText("$ 0");
});

/** AC-F6 */
test("on Monday the default sheet has the overdue pickup of the weekend and four empty days", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, "/hoja", new Date("2030-03-11T15:00:00Z"));
  await expect(headings(page)).toHaveText([
    "Retiros atrasados",
    "lun 11 mar",
    "mar 12 mar",
    "mié 13 mar",
    "jue 14 mar",
  ]);
  await expect(rowsOf(page, "Retiros atrasados")).toHaveCount(1);
  await expect(rowsOf(page, "Retiros atrasados")).toContainText(LUCIA_NAME);
  for (const day of ["lun 11 mar", "mar 12 mar", "mié 13 mar", "jue 14 mar"]) {
    await expect(section(page, day)).toContainText(EMPTY_DAY);
  }
  const [call] = await calls(request, 1);
  expect(call.get("from")).toBe("2030-03-11");
  expect(call.get("to")).toBe("2030-03-14");
});

/** AC-F7 */
test("Consultar puts the type, the status and the search in the URL and in the request, a reload keeps them, and Todos takes them out", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, "/hoja");
  await calls(request, 1);
  await kindOption(page, "Retiros").check();
  await page.getByLabel("Estado").selectOption({ label: "Confirmada" });
  await page.getByLabel("Buscar cliente").fill("lucía");
  await page.getByRole("button", { name: "Consultar" }).click();
  await page.waitForURL("**/hoja?*");
  const expected = {
    from: "2030-03-07",
    to: "2030-03-10",
    kind: "pickup",
    status: "confirmed",
    q: "lucía",
  };
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual(
    expected,
  );
  await expect(rowsOf(page, "dom 10 mar")).toHaveCount(1);
  await expect(rowsOf(page, "dom 10 mar")).toContainText(LUCIA_NAME);

  await page.reload();
  await expect(page.getByLabel("Desde")).toHaveValue("2030-03-07");
  await expect(page.getByLabel("Hasta")).toHaveValue("2030-03-10");
  await expect(kindOption(page, "Retiros")).toBeChecked();
  await expect(page.getByLabel("Estado")).toHaveValue("confirmed");
  await expect(page.getByLabel("Buscar cliente")).toHaveValue("lucía");
  await expect(rowsOf(page, "dom 10 mar")).toHaveCount(1);

  await kindOption(page, "Todo").check();
  await page.getByLabel("Estado").selectOption({ label: "Todos" });
  await page.getByRole("button", { name: "Consultar" }).click();
  await page.waitForURL((url) => !url.searchParams.has("kind"));
  const url = new URL(page.url()).searchParams;
  expect(url.has("status")).toBe(false);
  expect(url.get("q")).toBe("lucía");

  const all = await calls(request, 4);
  for (const call of [all[1], all[2]]) {
    expect(Object.fromEntries(call)).toEqual(expected);
  }
  expect(all[3].has("kind")).toBe(false);
  expect(all[3].has("status")).toBe(false);
});

/** AC-F8 */
test("only the overdue ones show only their section, or say there are none", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, `${APRIL_PATH}&kind=overdue`, APRIL_FRIDAY);
  await expect(headings(page)).toHaveText(["Retiros atrasados"]);
  await expect(rowsOf(page, "Retiros atrasados")).toHaveCount(2);

  await openSheet(page, `${PATH}&kind=overdue`);
  await expect(headings(page)).toHaveText(["Retiros atrasados"]);
  await expect(section(page, "Retiros atrasados")).toContainText(
    "No hay retiros atrasados.",
  );
  const all = await calls(request, 2);
  expect(all.map((call) => call.get("kind"))).toEqual(["overdue", "overdue"]);
});

/** AC-F9 */
test("garbage in the URL never reaches the API, a wrong range is stopped with an alert and 7 days are asked", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, `${PATH}&kind=todo&status=cancelled&q=%20%20`);
  await expect(headings(page)).toHaveCount(2);
  const [call] = await calls(request, 1);
  expect([...call.keys()].sort()).toEqual(["from", "to"]);

  await openSheet(page, `${PATH}&q=${"a".repeat(101)}`);
  await expect(headings(page)).toHaveCount(2);
  const [, long] = await calls(request, 2);
  expect([...long.keys()].sort()).toEqual(["from", "to"]);

  for (const path of [
    "/hoja?from=2030-03-04&to=2030-03-11",
    "/hoja?from=2030-03-11&to=2030-03-08",
    "/hoja?from=2030-02-30&to=2030-03-02",
    "/hoja?from=2030-03-08",
  ]) {
    await openSheet(page, path);
    await expect(main(page).getByRole("alert")).toHaveText(INVALID_RANGE);
    await expect(headings(page)).toHaveCount(0);
    await expect(retry(page)).toHaveCount(0);
  }

  await openSheet(page, "/hoja?from=2030-03-05&to=2030-03-11");
  await expect(main(page).getByRole("alert")).toHaveCount(0);
  const all = await calls(request, 3);
  expect(all[2].get("from")).toBe("2030-03-05");
  expect(all[2].get("to")).toBe("2030-03-11");
});

/** AC-F10 */
test("a 400 says something went wrong, without Reintentar", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    status: 400,
    body: { error: "invalid_request" },
  });
  await openSheet(page, PATH);
  await expect(main(page).getByRole("alert")).toHaveText(GENERIC);
  await expect(retry(page)).toHaveCount(0);
  await expect(headings(page)).toHaveCount(0);
});

/** AC-F10 */
test("a 502 offers Reintentar, which brings the sheet", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    times: 2,
    status: 502,
    body: { error: "upstream_unavailable" },
  });
  await openSheet(page, PATH);
  await expect(main(page).getByRole("alert")).toHaveText(UNAVAILABLE);
  await retry(page).click();
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
  await expect(main(page).getByRole("alert")).toHaveCount(0);
});

/** AC-F10 */
test("a cut network says to check the connection and offers Reintentar", async ({
  page,
}) => {
  await signInAs(page, "ana");
  const sheetRequest = (url: URL) => url.pathname === "/api/weekend-sheet";
  await page.route(sheetRequest, (route) =>
    route.abort("internetdisconnected"),
  );
  await openSheet(page, PATH);
  await expect(main(page).getByRole("alert")).toHaveText(NETWORK);
  await page.unroute(sheetRequest);
  await retry(page).click();
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
});

/** AC-F10 */
test("a 401 sends to /ingresar", async ({ page, request }) => {
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    status: 401,
    body: { error: "unauthenticated" },
  });
  await page.clock.setFixedTime(THURSDAY);
  await page.goto(PATH);
  await page.waitForURL("**/ingresar");
});

/** AC-F10 */
test("an invalid_cursor on the second page says something went wrong and keeps the rows, without Reintentar or Ver más", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    query: { cursor: "w-3" },
    status: 400,
    body: { error: "invalid_cursor" },
  });
  await openSheet(page, PATH);
  await more(page).click();
  await expect(main(page).getByRole("alert")).toHaveText(GENERIC);
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
  await expect(rowsOf(page, "sáb 9 mar")).toHaveCount(2);
  await expect(retry(page)).toHaveCount(0);
  await expect(more(page)).toHaveCount(0);
});

/** AC-F11 */
test("while the sheet is asked it says so, and Ver más is disabled while it loads", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    delayMs: 1500,
  });
  await openSheet(page, PATH);
  await expect(main(page).getByRole("status")).toHaveText(LOADING);
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
  await expect(main(page).getByRole("status")).toHaveCount(0);

  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    query: { cursor: "w-3" },
    delayMs: 1500,
  });
  await more(page).click();
  await expect(more(page)).toBeDisabled();
  await expect(rowsOf(page, "dom 10 mar")).toHaveCount(1);
});

/** AC-F12 */
test("the crew opens a delivery, delivers it, comes back and the sheet is asked again with the new status", async ({
  page,
  request,
}) => {
  await signInAs(page, "beto");
  await openSheet(page, PATH);
  const lucia = rowsOf(page, "vie 8 mar");
  await expect(lucia).toContainText("Confirmada");
  await lucia.getByRole("link", { name: LUCIA_NAME }).click();
  await page.waitForURL(`**/reservas/${BOOKING_IDS.lucia}`);
  await main(page)
    .getByRole("button", { name: "Entregar", exact: true })
    .click();
  await expect(main(page).locator("[data-slot=badge]")).toHaveText("Entregada");

  await page.goBack();
  await page.waitForURL((url) => `${url.pathname}${url.search}` === PATH);
  await expect(lucia).toContainText("Entregada");
  await calls(request, 2);
});

/** AC-F13 */
test("a deposit over the total says how much is in favor of the customer", async ({
  page,
  request,
}) => {
  await signInAs(page, "ana");
  await overrideNext(request, {
    method: "GET",
    path: "/weekend-sheet",
    status: 200,
    body: pageOf(
      [
        {
          ...luciaDelivery,
          booking: { ...confirmed, balanceDueCents: -150000 },
        },
      ],
      null,
    ),
  });
  await openSheet(page, PATH);
  const lucia = rowsOf(page, "vie 8 mar");
  await expect(lucia).toContainText("A favor del cliente $ 1.500");
  await expect(lucia.getByText("$ 1.500")).toHaveCSS("font-weight", "800");
  await expect(lucia).not.toContainText("A cobrar");
  await expect(lucia).not.toContainText("Saldado");
  await expect(lucia).not.toContainText("-$");
});

/** AC-F14 */
test("the crew sees the same rows, with the balance and without any price", async ({
  page,
}) => {
  await signInAs(page, "beto");
  await openSheet(page, PATH);
  const lucia = rowsOf(page, "vie 8 mar");
  await expect(lucia).toContainText("A cobrar $ 12.000");
  await expect(lucia).toContainText(
    "Silla Tiffany blanca × 8 · Copa de vino × 12",
  );
  await expect(lucia).toContainText("Llevar mantel de repuesto");
  await expect(rowsOf(page, "sáb 9 mar")).toHaveCount(2);
  for (const text of ["c/u", "Total", "Flete", "Seña"]) {
    await expect(main(page)).not.toContainText(text);
  }
});

/** AC-F14 */
test("the manager sees what the owner sees", async ({ page }) => {
  await signInAs(page, "marta");
  await openSheet(page, PATH);
  await expect(headings(page)).toHaveText(["vie 8 mar", "sáb 9 mar"]);
  const lucia = rowsOf(page, "vie 8 mar");
  await expect(lucia).toContainText("Entrega 08:00");
  await expect(lucia).toContainText("A cobrar $ 12.000");
  await expect(rowsOf(page, "sáb 9 mar")).toHaveCount(2);
});

/** AC-F14 */
test("Olga, whose business is read only, sees the sheet of her business and only Consultar", async ({
  page,
}) => {
  await signInAs(page, "olga");
  await openSheet(page, PATH);
  await expect(rowsOf(page, "vie 8 mar")).toContainText("Cliente de Olga");
  await expect(rowsOf(page, "vie 8 mar")).toContainText("A cobrar $ 1.000");
  await expect(rowsOf(page, "dom 10 mar")).toContainText("Cliente de Olga");
  expect(await main(page).getByRole("button").allInnerTexts()).toEqual([
    "Consultar",
  ]);
});

/** AC-F17 */
test("/hoja is Spanish, not indexable and fits in 360 px, with the longest name", async ({
  page,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, APRIL_PATH, APRIL_FRIDAY);
  await expect(page).toHaveTitle("Hoja del fin de semana | Rentals");
  await expect(rowsOf(page, "vie 5 abr")).toContainText(ASOCIACION_NAME);
  await expectPrivatePage(page);
  const box = await page.getByLabel("Desde").boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

/** The pill of each status has its own color, and the stripe of a card says whether it goes out or comes back. */
test("each status has its color, and a delivery and a pickup have a different stripe", async ({
  page,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, APRIL_PATH, APRIL_FRIDAY);
  const badge = (name: string) =>
    main(page).locator("[data-slot=badge]").filter({ hasText: name }).first();
  for (const [name, color] of [
    ["Confirmada", "rgb(30, 90, 58)"],
    ["Entregada", "rgb(34, 85, 122)"],
    ["Devuelta", "rgb(85, 97, 91)"],
  ]) {
    await expect(badge(name)).toHaveCSS("color", color);
  }
  const friday = rowsOf(page, "vie 5 abr");
  await expect(friday).toHaveCSS("border-left-width", "4px");
  await expect(friday).toHaveCSS("border-left-color", "rgb(16, 41, 31)");
  await expect(rowsOf(page, "Retiros atrasados").first()).toHaveCSS(
    "border-left-color",
    "rgb(242, 179, 61)",
  );
  await expect(friday.getByText("Saldado")).toHaveCSS(
    "color",
    "rgb(30, 90, 58)",
  );

  await openSheet(page, PATH);
  await expect(badge("Bloqueo")).toHaveCSS("color", "rgb(138, 90, 0)");
});

/** The filters are one row in the computer. */
test("at 1440 px the filters of the sheet are one row", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAs(page, "ana");
  await openSheet(page, PATH);
  const from = (await page.getByLabel("Desde").boundingBox())!;
  const search = (await page.getByLabel("Buscar cliente").boundingBox())!;
  const submit = (await page
    .getByRole("button", { name: "Consultar" })
    .boundingBox())!;
  expect(Math.abs(from.y - search.y)).toBeLessThan(2);
  expect(Math.abs(from.y - submit.y)).toBeLessThan(2);
  const labelTop = async (text: string) =>
    (await main(page).getByText(text, { exact: true }).boundingBox())!.y;
  expect(await labelTop("Tipo")).toBe(await labelTop("Desde"));
});

/**
 * The focus indicator of Tipo, measured on the pixels: what changes with 3:1 or more has to be at least as much as a
 * 1 px ring around the option.
 */
for (const theme of ["light", "dark"]) {
  test(`in the ${theme} theme the keyboard focus shows on every option of Tipo, checked or not`, async ({
    page,
  }) => {
    test.slow();
    await signInAs(page, "ana");
    await openSheet(page, PATH);
    await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
    await page.evaluate(
      (dark) => document.documentElement.classList.toggle("dark", dark),
      theme === "dark",
    );
    for (const name of KIND_OPTIONS) {
      for (const checked of [true, false]) {
        const option = kindOption(page, name);
        const other = KIND_OPTIONS.find((value) => value !== name)!;
        await kindOption(page, checked ? name : other).check();
        await option.blur();
        await page.getByLabel("Estado").blur();
        const segment = option.locator("..");
        const rest = await segment.screenshot({ animations: "disabled" });
        await focusByKeyboard(page, option);
        await expect(option).toBeFocused();
        await expect(option).toBeChecked({ checked });
        const focused = await segment.screenshot({ animations: "disabled" });
        const box = (await segment.boundingBox())!;
        expect
          .soft(
            await contrastingPixels(page, rest, focused, 3),
            `${name}, ${checked ? "checked" : "not checked"}`,
          )
          .toBeGreaterThanOrEqual(2 * (box.width + box.height));
        await option.blur();
      }
    }
  });
}

/** Not byte for byte: the text is rasterized with invisible differences from one screenshot to the next. */
test("a click or a tap on an option of Tipo draws no focus indicator", async ({
  page,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, PATH);
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
  const option = kindOption(page, "Retiros");
  const group = page.getByRole("radiogroup", { name: "Tipo" });
  for (const press of ["click", "tap"] as const) {
    await option.check();
    await option.blur();
    const rest = await group.screenshot({ animations: "disabled" });
    await option[press]();
    await expect(option).toBeFocused();
    const pressed = await group.screenshot({ animations: "disabled" });
    expect(await contrastingPixels(page, rest, pressed, 1.2), press).toBe(0);
    await option.blur();
  }
});

test("at 360 px the four options of Tipo fit whole in their control", async ({
  page,
}) => {
  await signInAs(page, "ana");
  await openSheet(page, PATH);
  await expect(rowsOf(page, "vie 8 mar")).toHaveCount(1);
  const measure = await page
    .getByRole("radiogroup", { name: "Tipo" })
    .evaluate((group) => {
      const control = group.lastElementChild!;
      return {
        page: document.documentElement.scrollWidth,
        control: control.clientWidth,
        content: control.scrollWidth,
        right: control.getBoundingClientRect().right,
        options: [...control.children].map((option) => ({
          text: option.textContent,
          width: option.clientWidth,
          content: option.scrollWidth,
          right: option.getBoundingClientRect().right,
        })),
      };
    });
  expect(measure.page).toBe(360);
  expect(measure.content).toBeLessThanOrEqual(measure.control);
  expect(measure.options).toHaveLength(4);
  for (const option of measure.options) {
    expect(option.content, option.text!).toBeLessThanOrEqual(option.width);
    expect(option.right, option.text!).toBeLessThanOrEqual(measure.right);
  }
});
