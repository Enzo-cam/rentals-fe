import {
  skipToken,
  useInfiniteQuery,
  type InfiniteData,
} from "@tanstack/react-query";

import { entriesOfPages } from "@/lib/pages";

import { weekendSheetKeys } from "../api/keys";
import { listWeekendSheet } from "../api/requests";
import type { SheetQuery } from "../types";

type SheetPage = Awaited<ReturnType<typeof listWeekendSheet>>;

/** A booking is a movement per kind (its delivery and its pickup are two), and one that two pages repeat shows once. */
function movementsOf(data: InfiniteData<SheetPage, string | null>) {
  return entriesOfPages(
    data.pages,
    (movement) => `${movement.kind}:${movement.booking.id}`,
  );
}

/**
 * It asks only with a resolved range (`skipToken` leaves the query disabled otherwise), and the key has that range, not
 * the URL, so `/hoja` without days is cached by the days it asked for. The status of a booking is always asked again and
 * never updated by hand: `staleTime: 0` (docs/architecture.md §4.3), so coming back from the detail shows what changed
 * there. The cursors live in the page params and not in the URL: after a reload the sheet starts again at the first page.
 * AC-F3, AC-F12 (rentals-be#31)
 */
export function useWeekendSheet(query: SheetQuery | null) {
  return useInfiniteQuery({
    queryKey: weekendSheetKeys.list(query),
    queryFn:
      query === null
        ? skipToken
        : ({ pageParam }) => listWeekendSheet(query, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    select: movementsOf,
    staleTime: 0,
  });
}
