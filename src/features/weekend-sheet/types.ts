import type { components, paths } from "@/api/schema";

/** What the API sends for the role: with line prices, freight and deposit or without them. The sheet shows neither. */
export type SheetMovement =
  | components["schemas"]["WeekendSheetMovementWithPrices"]
  | components["schemas"]["WeekendSheetMovement"];

type SheetQueryParams = paths["/weekend-sheet"]["get"]["parameters"]["query"];

export type SheetKind = NonNullable<SheetQueryParams["kind"]>;
export type SheetStatus = NonNullable<SheetQueryParams["status"]>;

/** Two calendar days in Argentina (`2030-03-08`), `to` included, already checked to be 1 to 7 days. */
export type SheetRange = { from: string; to: string };

/**
 * What the URL says. `from` and `to` are the text as it came (`null` when missing), so a day that does not exist is told
 * apart from no day at all; `kind`, `status` and `q` are `null` when missing or not something the API takes.
 */
export type SheetFilters = {
  from: string | null;
  to: string | null;
  kind: SheetKind | null;
  status: SheetStatus | null;
  q: string | null;
};

/** What the sheet asks the API for: a resolved range and the filters of the URL. */
export type SheetQuery = SheetRange & {
  kind: SheetKind | null;
  status: SheetStatus | null;
  q: string | null;
};

/** The overdue pickups, or one day of the range with its movements, in the order of the API. */
export type SheetSection =
  | { type: "overdue"; movements: SheetMovement[] }
  | { type: "day"; date: string; movements: SheetMovement[] };
