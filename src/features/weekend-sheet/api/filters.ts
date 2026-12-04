import { addCalendarDays, parseCalendarDate } from "@/lib/format/date-time";
import { ROUTES } from "@/lib/routes";

import type {
  SheetFilters,
  SheetKind,
  SheetRange,
  SheetStatus,
} from "../types";

/** The values of the API, in the order the selects offer them. */
export const SHEET_KINDS: readonly SheetKind[] = [
  "delivery",
  "pickup",
  "overdue",
];
export const SHEET_STATUSES: readonly SheetStatus[] = [
  "hold",
  "confirmed",
  "delivered",
  "returned",
];

const MAX_Q = 100;
const MAX_DAYS = 7;
/** Today and the next 3 days: the owner's default (rentals-be#31). */
const DEFAULT_DAYS = 4;

function textOf(value: string | string[] | undefined): string | null {
  const text = (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  return text === "" ? null : text;
}

/**
 * The filters come from the URL, which anybody can type: a `kind` or a `status` that is not one of the API's, or a `q`
 * that is only spaces or over its limit, would be answered with a 400, so it never goes through. The days stay as they
 * came: `resolveSheetRange` says whether they are a range.
 * AC-F7, AC-F9 (rentals-be#31)
 */
export function parseSheetFilters(
  params: Record<string, string | string[] | undefined>,
): SheetFilters {
  const kind = textOf(params.kind);
  const status = textOf(params.status);
  const q = textOf(params.q);
  return {
    from: textOf(params.from),
    to: textOf(params.to),
    kind: SHEET_KINDS.find((known) => known === kind) ?? null,
    status: SHEET_STATUSES.find((known) => known === status) ?? null,
    q: q !== null && Array.from(q).length <= MAX_Q ? q : null,
  };
}

/** The URL of the sheet for some filters, without the ones that are empty. */
export function sheetHref(filters: SheetFilters): string {
  const params = new URLSearchParams();
  if (filters.from !== null) params.set("from", filters.from);
  if (filters.to !== null) params.set("to", filters.to);
  if (filters.kind !== null) params.set("kind", filters.kind);
  if (filters.status !== null) params.set("status", filters.status);
  if (filters.q !== null) params.set("q", filters.q);
  const query = params.toString();
  return query === "" ? ROUTES.weekendSheet : `${ROUTES.weekendSheet}?${query}`;
}

/** From 1 to 7 days, `to` included: what the API takes. It checks the shape only, and the API checks again. */
function isSheetRange({ from, to }: SheetRange): boolean {
  return from <= to && to <= addCalendarDays(from, MAX_DAYS - 1);
}

/**
 * Without days in the URL, today and the next 3 in Argentina; the URL keeps no days, so it stays `/hoja`. A URL with
 * only one of them, a day that does not exist or a range that is not 1 to 7 days is `"invalid"` and is never asked.
 * AC-F1, AC-F9 (rentals-be#31)
 */
export function resolveSheetRange(
  filters: SheetFilters,
  today: string,
): SheetRange | "invalid" {
  if (filters.from === null && filters.to === null) {
    return { from: today, to: addCalendarDays(today, DEFAULT_DAYS - 1) };
  }
  const from = parseCalendarDate(filters.from ?? "");
  const to = parseCalendarDate(filters.to ?? "");
  if (from === null || to === null) return "invalid";
  return isSheetRange({ from, to }) ? { from, to } : "invalid";
}
