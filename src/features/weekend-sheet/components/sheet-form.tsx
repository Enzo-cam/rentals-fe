"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  parseSheetFilters,
  SHEET_KINDS,
  SHEET_STATUSES,
  sheetHref,
} from "../api/filters";
import type { SheetFilters, SheetRange } from "../types";
import { KIND_LABELS, SHEET_TEXTS, STATUS_LABELS } from "./texts";

const SELECT_CLASS =
  "h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-base";

/**
 * The range and the filters live in the URL: submitting is a navigation, and the sheet asks the API again because its
 * query key has them. The fields are uncontrolled and keyed by what they show, so they follow the URL after a reload or
 * a back, and Desde and Hasta fill in with the default range once the day of the browser is known (`period`).
 * AC-F1, AC-F7 (rentals-be#31)
 */
export function SheetForm({
  filters,
  period,
}: {
  filters: SheetFilters;
  period: SheetRange;
}) {
  const router = useRouter();

  function consult(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => {
      const field = data.get(name);
      return typeof field === "string" ? field : undefined;
    };
    router.push(
      sheetHref(
        parseSheetFilters({
          from: value("from"),
          to: value("to"),
          kind: value("kind"),
          status: value("status"),
          q: value("q"),
        }),
      ),
    );
  }

  return (
    <form onSubmit={consult} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="sheet-from">{SHEET_TEXTS.from}</Label>
          <Input
            key={period.from}
            id="sheet-from"
            name="from"
            type="date"
            defaultValue={period.from}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="sheet-to">{SHEET_TEXTS.to}</Label>
          <Input
            key={period.to}
            id="sheet-to"
            name="to"
            type="date"
            defaultValue={period.to}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="sheet-kind">{SHEET_TEXTS.kind}</Label>
          <select
            key={filters.kind ?? ""}
            id="sheet-kind"
            name="kind"
            className={SELECT_CLASS}
            defaultValue={filters.kind ?? ""}
          >
            <option value="">{SHEET_TEXTS.all}</option>
            {SHEET_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="sheet-status">{SHEET_TEXTS.status}</Label>
          <select
            key={filters.status ?? ""}
            id="sheet-status"
            name="status"
            className={SELECT_CLASS}
            defaultValue={filters.status ?? ""}
          >
            <option value="">{SHEET_TEXTS.all}</option>
            {SHEET_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sheet-search">{SHEET_TEXTS.search}</Label>
        <Input
          key={filters.q ?? ""}
          id="sheet-search"
          name="q"
          autoComplete="off"
          defaultValue={filters.q ?? ""}
        />
      </div>
      <Button type="submit" size="lg">
        {SHEET_TEXTS.submit}
      </Button>
    </form>
  );
}
