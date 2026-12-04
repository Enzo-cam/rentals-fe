import { useSyncExternalStore } from "react";

import { todayCalendarDate } from "@/lib/format/date-time";

/** Nothing to listen to: the day is read on each render, so a sheet left open past midnight moves on its next one. */
function subscribe() {
  return () => {};
}

/**
 * Today in Argentina (`2030-03-08`), from the clock of the browser, or `null` on the server and while hydrating: a day
 * worked out on the server could be another one (near midnight, or a phone with another clock) and the HTML would not
 * match. With `useSyncExternalStore` there is no effect and no mismatch (INV-FE-06).
 * AC-F1 (rentals-be#31)
 */
export function useToday(): string | null {
  return useSyncExternalStore(subscribe, todayCalendarDate, () => null);
}
