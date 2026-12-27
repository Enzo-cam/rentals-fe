import type { APIRequestContext } from "@playwright/test";

import { apiRequests } from "./fake-api-control";

/** Same data as `bookings-fixtures.json`. */
export const LUCIA_NAME = "Lucía Benítez";
export const BAR_NAME = "Bar El Molino";
export const MARCOS_NAME = "Marcos Ríos";
export const ASOCIACION_NAME =
  "Asociación de Eventos y Fiestas Infantiles del Noreste Argentino";

/**
 * The days of the sheet (`YYYY-MM-DD`, Argentina), all in 2030 so the year always shows. March, Friday 8 to Monday 11,
 * holds the delivery of Lucía (fri 8, 08:00) and her pickup (sun 10, 17:00), and the delivery (sat 9, 11:30) and the
 * pickup (sat 9, 19:00) of the Bar. April, Friday 5 to Monday 8, holds the delivery (fri 5, 09:00) and the pickup
 * (sat 6, 17:00) of the Asociación, and has two overdue pickups before it: Lucía (sun 10 mar, 17:00, confirmed) and
 * Marcos (sun 24 mar, 19:00, delivered).
 */
export const FROM = "2030-03-08";
export const TO = "2030-03-11";
export const APRIL_FROM = "2030-04-05";
export const APRIL_TO = "2030-04-08";

/** The query strings of the calls to `GET /weekend-sheet` the page made, in order. */
export async function sheetCalls(request: APIRequestContext) {
  const calls = (await apiRequests(request)).filter(
    (call) => call.method === "GET" && call.path === "/weekend-sheet",
  );
  return calls.map((call) => new URLSearchParams(call.query));
}
