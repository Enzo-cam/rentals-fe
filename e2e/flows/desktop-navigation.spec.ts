import { expect, test, type Page } from "@playwright/test";

import { resetFakeApi } from "../support/fake-api-control";
import { openItemsScreen } from "../support/items";
import { N1, signInThroughProxy, USERS } from "../support/session";

/** The computer: the sections are a menu on the left and not a bar at the bottom (rentals-be#33). */
test.use({
  viewport: { width: 1440, height: 900 },
  isMobile: false,
  hasTouch: false,
});

test.beforeEach(async ({ request }) => {
  await resetFakeApi(request);
});

const menu = (page: Page) =>
  page.getByRole("navigation", { name: "Secciones" });
const link = (page: Page, name: string) =>
  menu(page).getByRole("link", { name, exact: true });
const group = (page: Page, name: string) =>
  menu(page).getByRole("list", { name, exact: true }).getByRole("link");

async function openAs(page: Page, user: keyof typeof USERS, path: string) {
  await signInThroughProxy(page, USERS[user].email, USERS[user].password);
  await openItemsScreen(page, path);
}

test("the menu is on the left, grouped, with the user at the foot, and there is no bar at the bottom", async ({
  page,
}) => {
  await openAs(page, "ana", "/hoja");
  await expect(menu(page)).toHaveCount(1);
  const box = (await menu(page).boundingBox())!;
  expect(box.x).toBe(0);
  expect(box.y).toBe(0);
  expect(box.height).toBe(900);
  expect(box.width).toBeLessThan(300);
  await expect(menu(page)).toContainText(N1);
  await expect(group(page, "Operación")).toHaveText([
    "Hoja",
    "Reservas",
    "Disponibilidad",
  ]);
  await expect(group(page, "Catálogo")).toHaveText(["Artículos", "Clientes"]);
  const foot = menu(page).locator('a[href="/cuenta"]');
  await expect(foot).toHaveText("Ana");
  expect((await foot.boundingBox())!.y).toBeGreaterThan(800);
  const main = (await page.getByRole("main").boundingBox())!;
  expect(main.x).toBeGreaterThanOrEqual(box.width);
  expect(main.width).toBeGreaterThan(700);
});

test("the current section has a mustard line on the right, a fading background up to the edge and a mustard icon", async ({
  page,
}) => {
  await openAs(page, "ana", "/disponibilidad");
  const current = link(page, "Disponibilidad");
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(link(page, "Reservas")).not.toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(current).toHaveCSS("border-right-width", "3px");
  await expect(current).toHaveCSS("border-right-color", "rgb(242, 179, 61)");
  await expect(current).toHaveCSS("background-image", /linear-gradient/);
  await expect(current).toHaveCSS("font-weight", "700");
  await expect(current.locator("svg")).toHaveCSS("color", "rgb(242, 179, 61)");
  const nav = (await menu(page).boundingBox())!;
  const item = (await current.boundingBox())!;
  expect(item.x + item.width).toBe(nav.width);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
});

test("the crew has in the menu the same sections as today, without Clientes", async ({
  page,
}) => {
  await openAs(page, "beto", "/hoja");
  await expect(group(page, "Operación")).toHaveText([
    "Hoja",
    "Reservas",
    "Disponibilidad",
  ]);
  await expect(group(page, "Catálogo")).toHaveText(["Artículos"]);
});

test("the manager has every section", async ({ page }) => {
  await openAs(page, "marta", "/hoja");
  await expect(group(page, "Catálogo")).toHaveText(["Artículos", "Clientes"]);
});
