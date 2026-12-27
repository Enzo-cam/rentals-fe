"use client";

import { failureOf, isLeavingSession } from "@/api/api-failure";
import { describeError } from "@/api/failure-message";
import { Button } from "@/components/ui/button";
import { formatCalendarDate } from "@/lib/format/date-time";

import { resolveSheetRange } from "../api/filters";
import { sheetSectionsOf } from "../api/sections";
import { useToday } from "../hooks/use-today";
import { useWeekendSheet } from "../hooks/use-weekend-sheet";
import type { SheetFilters, SheetKind, SheetSection } from "../types";
import { SheetForm } from "./sheet-form";
import { SheetMovementRow } from "./sheet-movement-row";
import { EMPTY_DAY_TEXTS, SHEET_TEXTS } from "./texts";

function idOf(section: SheetSection): string {
  return section.type === "overdue" ? "sheet-overdue" : `sheet-${section.date}`;
}

function titleOf(section: SheetSection): string {
  return section.type === "overdue"
    ? SHEET_TEXTS.overdue
    : formatCalendarDate(section.date);
}

function emptyTextOf(section: SheetSection, kind: SheetKind | null): string {
  if (section.type === "overdue") return SHEET_TEXTS.noOverdue;
  if (kind === "delivery") return EMPTY_DAY_TEXTS.delivery;
  if (kind === "pickup") return EMPTY_DAY_TEXTS.pickup;
  return EMPTY_DAY_TEXTS.all;
}

/**
 * The range is resolved in the browser, once its day is known (`useToday`): a range that is not one is stopped with an
 * alert and never asked. The movements come in the order of the API, with the balance and the pill it sends
 * (INV-FE-01). A rejected request (a 4xx such as `invalid_cursor`) is not offered again: the same request would get the
 * same answer. A dead session is not an error here: the session providers are already leaving the screen.
 * AC-F1 to AC-F11 (rentals-be#31)
 */
export function WeekendSheetScreen({ filters }: { filters: SheetFilters }) {
  const today = useToday();
  const range = today === null ? null : resolveSheetRange(filters, today);
  const valid = range === "invalid" ? null : range;
  const sheet = useWeekendSheet(
    valid === null
      ? null
      : {
          ...valid,
          kind: filters.kind,
          status: filters.status,
          q: filters.q,
        },
  );
  const sections =
    valid !== null && sheet.data
      ? sheetSectionsOf(valid, sheet.data, sheet.hasNextPage, filters.kind)
      : [];
  const failure = failureOf(sheet.error);
  const leaving = isLeavingSession(failure);
  const retryable = failure?.kind !== "rejected";

  return (
    <div className="flex flex-col gap-4">
      <SheetForm
        filters={filters}
        period={valid ?? { from: filters.from ?? "", to: filters.to ?? "" }}
      />
      {range === "invalid" && <p role="alert">{SHEET_TEXTS.invalidRange}</p>}
      {sections.map((section) => (
        <section
          key={idOf(section)}
          aria-labelledby={idOf(section)}
          className="flex flex-col gap-2"
        >
          <h2 id={idOf(section)} className="text-lg">
            {titleOf(section)}
          </h2>
          {section.movements.length === 0 ? (
            <p className="text-muted-foreground">
              {emptyTextOf(section, filters.kind)}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {section.movements.map((movement) => (
                <SheetMovementRow
                  key={`${movement.kind}:${movement.booking.id}`}
                  movement={movement}
                />
              ))}
            </ul>
          )}
        </section>
      ))}
      {sheet.isFetching && sheet.isPending && (
        <p role="status">{SHEET_TEXTS.loading}</p>
      )}
      {sheet.isError && !leaving && (
        <div className="flex flex-col gap-2">
          <p role="alert">{describeError(sheet.error)}</p>
          {retryable && (
            <Button
              variant="outline"
              onClick={() =>
                sheet.isFetchNextPageError
                  ? sheet.fetchNextPage()
                  : sheet.refetch()
              }
            >
              {SHEET_TEXTS.retry}
            </Button>
          )}
        </div>
      )}
      {sheet.hasNextPage && !sheet.isError && (
        <Button
          variant="outline"
          disabled={sheet.isFetching}
          onClick={() => sheet.fetchNextPage()}
        >
          {SHEET_TEXTS.more}
        </Button>
      )}
    </div>
  );
}
