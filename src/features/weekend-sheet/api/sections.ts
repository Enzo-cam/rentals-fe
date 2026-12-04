import { addCalendarDays } from "@/lib/format/date-time";

import type {
  SheetKind,
  SheetMovement,
  SheetRange,
  SheetSection,
} from "../types";

/**
 * The movements go in the order of the API, never sorted again (INV-FE-01): the overdue pickups in their own section,
 * first, and each day of the range with the movements of its `date`. While there is a next page only the days up to the
 * last one loaded show, because the rest of a later day may still come; on the last page every day shows, the empty
 * ones too. With `kind=overdue` there are no days, and the overdue section shows even when it is empty.
 * AC-F2, AC-F3, AC-F6, AC-F8 (rentals-be#31)
 */
export function sheetSectionsOf(
  range: SheetRange,
  movements: SheetMovement[],
  hasNext: boolean,
  kind: SheetKind | null,
): SheetSection[] {
  const overdue = movements.filter((movement) => movement.kind === "overdue");
  if (kind === "overdue") return [{ type: "overdue", movements: overdue }];
  const sections: SheetSection[] =
    overdue.length > 0 ? [{ type: "overdue", movements: overdue }] : [];
  const onDays = movements.filter((movement) => movement.kind !== "overdue");
  const last = hasNext ? (onDays.at(-1)?.date ?? null) : range.to;
  if (last === null) return sections;
  for (
    let date = range.from;
    date <= last && date <= range.to;
    date = addCalendarDays(date, 1)
  ) {
    sections.push({
      type: "day",
      date,
      movements: onDays.filter((movement) => movement.date === date),
    });
  }
  return sections;
}
