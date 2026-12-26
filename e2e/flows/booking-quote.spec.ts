import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import {
  BOOKING_IDS,
  confirmed,
  hold,
  withoutPrices,
} from "../support/bookings";
import { overrideNext, resetFakeApi } from "../support/fake-api-control";
import { openItemsScreen } from "../support/items";
import {
  pdfTextOf,
  shares,
  copiedTexts,
  stubSharing,
} from "../support/sharing";
import { N1, signInThroughProxy, USERS } from "../support/session";

const CONTROL = "Enviar por WhatsApp";
const SEND = "Mandar el PDF";
const PRICES = "Mostrar precio de cada cosa";
const MESSAGE = `Hola Lucía Benítez! Te paso el presupuesto de ${N1} para el sáb 9 mar 2030. Total: $ 18.000.`;

const party = {
  ...confirmed,
  eventDate: "2030-03-09",
  occasion: "Casamiento de Ñandú",
};

test.beforeEach(async ({ request }) => {
  await resetFakeApi(request);
});

async function openBooking(page: Page, booking: { id: string }) {
  await signInThroughProxy(page, USERS.ana.email, USERS.ana.password);
  await overrideNext(page.request, {
    method: "GET",
    path: `/bookings/${booking.id}`,
    status: 200,
    body: booking,
  });
  await openItemsScreen(page, `/reservas/${booking.id}`);
}

async function openPanel(page: Page) {
  await page.getByRole("button", { name: CONTROL }).click();
  await expect(page.getByRole("button", { name: SEND })).toBeEnabled();
}

test("Mandar el PDF shares the quote with the message, within the tap, and copies the message", async ({
  page,
}) => {
  await stubSharing(page, "files");
  await openBooking(page, party);
  await openPanel(page);
  await expect(page.getByRole("checkbox", { name: PRICES })).toBeChecked();
  await page.getByRole("button", { name: SEND }).click();

  await expect.poll(async () => (await shares(page)).length).toBe(1);
  const [shared] = await shares(page);
  expect(shared.withinTap).toBe(true);
  expect(shared.text).toBe(MESSAGE);
  expect(shared.name).toBe("presupuesto-lucia-benitez.pdf");
  expect(shared.type).toBe("application/pdf");
  expect(await copiedTexts(page)).toEqual([MESSAGE]);

  const text = pdfTextOf(shared.bytes);
  for (const expected of [
    N1,
    "Presupuesto para Lucía Benítez",
    "sáb 9 mar 2030 · Casamiento de Ñandú",
    "Silla Tiffany blanca × 8",
    "$ 1.500 c/u",
    "Copa de vino × 12",
    "$ 350 c/u",
    "Flete",
    "$ 1.800",
    "vie 8 mar 2030, 08:00",
    "dom 10 mar 2030, 17:00",
    "$ 6.000 el vie 1 mar 2030",
    "Total",
    "$ 18.000",
  ]) {
    expect(text).toContain(expected);
  }
  for (const secret of [
    "Costanera",
    "mantel",
    "3794",
    "Confirmada",
    "cccccccc",
    "Saldo",
    "$ 12.000",
  ]) {
    expect(text).not.toContain(secret);
  }
});

test("without the price of each thing the PDF keeps the total and the deposit, with no line prices or freight", async ({
  page,
}) => {
  await stubSharing(page, "files");
  await openBooking(page, party);
  await openPanel(page);
  await page.getByRole("checkbox", { name: PRICES }).uncheck();
  await expect(page.getByRole("button", { name: SEND })).toBeEnabled();
  await page.getByRole("button", { name: SEND }).click();

  await expect.poll(async () => (await shares(page)).length).toBe(1);
  const text = pdfTextOf((await shares(page))[0].bytes);
  expect(text).toContain("Silla Tiffany blanca × 8");
  expect(text).toContain("$ 18.000");
  expect(text).toContain("$ 6.000 el vie 1 mar 2030");
  for (const hidden of ["c/u", "$ 1.500", "$ 350", "Flete", "$ 1.800"]) {
    expect(text).not.toContain(hidden);
  }
});

test("Abrir el chat links to the customer's number with the message loaded, and copies it", async ({
  page,
  context,
}) => {
  await stubSharing(page, "files");
  await context.route("https://wa.me/**", (route) =>
    route.fulfill({ body: "wa.me" }),
  );
  await openBooking(page, {
    ...party,
    customer: { ...party.customer, whatsapp: "+54 9 (3794) 555-000" },
  } as typeof party);
  await openPanel(page);

  const chat = page.getByRole("link", {
    name: "Abrir el chat de Lucía Benítez",
  });
  const href = await chat.getAttribute("href");
  const url = new URL(href ?? "");
  expect(url.origin + url.pathname).toBe("https://wa.me/5493794555000");
  expect(url.searchParams.get("text")?.replace(/\u00a0/g, " ")).toBe(MESSAGE);

  const opened = context.waitForEvent("page");
  await chat.click();
  expect((await opened).url()).toBe(href);
  expect(await copiedTexts(page)).toEqual([MESSAGE]);
});

test("a number that does not come down to 10 digits gets a notice and no chat link", async ({
  page,
}) => {
  await stubSharing(page, "files");
  await openBooking(page, {
    ...party,
    customer: { ...party.customer, whatsapp: "3794 15 555000" },
  } as typeof party);
  await openPanel(page);
  await expect(page.getByRole("link", { name: /Abrir el chat/ })).toHaveCount(
    0,
  );
  await expect(
    page.getByText(
      "No se puede abrir el chat: el WhatsApp de Lucía Benítez (3794 15 555000) no tiene 10 dígitos.",
    ),
  ).toBeVisible();
});

test("without sharing of files the PDF is downloaded, and a long booking takes more than one page", async ({
  page,
}) => {
  await stubSharing(page, "none");
  await openBooking(page, {
    ...hold,
    lines: Array.from({ length: 100 }, (_, index) => ({
      ...hold.lines[0],
      id: `eeeeeeee-0000-4000-8000-${String(index).padStart(12, "0")}`,
      itemName: `Mantel número ${index + 1} de lino color añil`,
    })),
  } as typeof hold);
  await openPanel(page);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: SEND }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("presupuesto-bar-el-molino.pdf");
  const bytes = await readFile(await file.path());
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect(
    bytes.toString("latin1").match(/\/Type \/Page\b/g)?.length,
  ).toBeGreaterThan(1);
  expect(pdfTextOf(bytes)).toContain("Mantel número 100 de lino color añil");
  await expect(page.getByText("Se descargó el PDF")).toBeVisible();
});

test("closing the share menu is not an error", async ({ page }) => {
  await stubSharing(page, "abort");
  await openBooking(page, party);
  await openPanel(page);
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.getByRole("button", { name: SEND }).click();
  await expect.poll(async () => (await shares(page)).length).toBe(1);
  await expect(page.getByRole("alert").filter({ hasText: /./ })).toHaveCount(0);
  await expect(page.getByText("Se descargó el PDF")).toHaveCount(0);
  expect(downloads).toBe(0);
});

test("there is no button for a role without prices or for a cancelled booking", async ({
  page,
}) => {
  await openBooking(page, {
    ...withoutPrices(confirmed),
    id: BOOKING_IDS.lucia,
  });
  await expect(page.getByText("Silla Tiffany blanca × 8")).toBeVisible();
  await expect(page.getByRole("button", { name: CONTROL })).toHaveCount(0);

  await overrideNext(page.request, {
    method: "GET",
    path: `/bookings/${BOOKING_IDS.bar}`,
    status: 200,
    body: { ...hold, status: "cancelled", cancelledAt: "2030-03-01T12:00:00Z" },
  });
  await openItemsScreen(page, `/reservas/${BOOKING_IDS.bar}`);
  await expect(page.getByText("Bar El Molino")).toBeVisible();
  await expect(page.getByRole("button", { name: CONTROL })).toHaveCount(0);
});
