import { unwrap } from "@/api/api-failure";
import { browserApi } from "@/api/browser-client";
import type { paths } from "@/api/schema";

import type { SheetQuery } from "../types";

/**
 * The days go as calendar days, which the API reads in Argentina time. The cursor belongs to the range and the filters
 * it came with; `limit` is never sent, so the API picks the page size.
 * AC-F2, AC-F3 (rentals-be#31)
 */
export function listWeekendSheet(filters: SheetQuery, cursor: string | null) {
  const query: NonNullable<
    paths["/weekend-sheet"]["get"]["parameters"]["query"]
  > = { from: filters.from, to: filters.to };
  if (filters.kind !== null) query.kind = filters.kind;
  if (filters.status !== null) query.status = filters.status;
  if (filters.q !== null) query.q = filters.q;
  if (cursor !== null) query.cursor = cursor;
  return unwrap(browserApi.GET("/weekend-sheet", { params: { query } }));
}
