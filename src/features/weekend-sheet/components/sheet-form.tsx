"use client";

import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FilterLabel } from "@/components/ui/filter-label";
import { SearchInput } from "@/components/ui/search-input";

import {
  parseSheetFilters,
  SHEET_KINDS,
  SHEET_STATUSES,
  sheetHref,
} from "../api/filters";
import type { SheetFilters, SheetKind, SheetRange } from "../types";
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
    <form
      onSubmit={consult}
      className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end lg:gap-3"
    >
      <div className="grid grid-cols-2 gap-3 lg:flex">
        <div className="flex min-w-0 flex-col gap-2">
          <FilterLabel htmlFor="sheet-from">{SHEET_TEXTS.from}</FilterLabel>
          <Input
            key={period.from}
            id="sheet-from"
            name="from"
            type="date"
            className="lg:w-36 lg:px-3"
            defaultValue={period.from}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <FilterLabel htmlFor="sheet-to">{SHEET_TEXTS.to}</FilterLabel>
          <Input
            key={period.to}
            id="sheet-to"
            name="to"
            type="date"
            className="lg:w-36 lg:px-3"
            defaultValue={period.to}
          />
        </div>
      </div>
      <KindSegments key={filters.kind ?? ""} kind={filters.kind} />
      <div className="flex min-w-0 flex-col gap-2">
        <FilterLabel htmlFor="sheet-status">{SHEET_TEXTS.status}</FilterLabel>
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
      <div className="flex min-w-40 flex-col gap-2 lg:flex-1">
        <FilterLabel htmlFor="sheet-search">{SHEET_TEXTS.search}</FilterLabel>
        <SearchInput
          key={filters.q ?? ""}
          id="sheet-search"
          name="q"
          autoComplete="off"
          defaultValue={filters.q ?? ""}
        />
      </div>
      <Button type="submit" size="lg" className="lg:h-11 lg:text-base">
        {SHEET_TEXTS.submit}
      </Button>
    </form>
  );
}

const KIND_ICONS: Partial<Record<SheetKind, typeof ArrowUpRight>> = {
  delivery: ArrowUpRight,
  pickup: ArrowDownLeft,
};

/**
 * Radios drawn as one segmented control: the form reads them like any other field. The keyboard focus is an outline
 * inside the option in the color of its text: `--ring` is the color of the checked background, and outside the option
 * the control clips it.
 */
function KindSegments({ kind }: { kind: SheetKind | null }) {
  return (
    <div
      role="radiogroup"
      aria-labelledby="sheet-kind"
      className="flex min-w-0 flex-col gap-2"
    >
      <FilterLabel id="sheet-kind">{SHEET_TEXTS.kind}</FilterLabel>
      <div className="flex h-11 divide-x divide-input overflow-hidden rounded-lg border border-input text-sm font-semibold">
        {[null, ...SHEET_KINDS].map((value) => {
          const Icon = value === null ? undefined : KIND_ICONS[value];
          return (
            <label
              key={value ?? ""}
              className="relative flex flex-auto items-center justify-center gap-1 px-2 whitespace-nowrap has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-current lg:px-3 has-focus-visible:first:rounded-l-lg has-focus-visible:last:rounded-r-lg"
            >
              <input
                type="radio"
                name="kind"
                value={value ?? ""}
                defaultChecked={value === kind}
                className="absolute inset-0 cursor-pointer appearance-none outline-none"
              />
              {Icon && <Icon aria-hidden="true" className="size-4" />}
              {value === null ? SHEET_TEXTS.allKinds : KIND_LABELS[value]}
            </label>
          );
        })}
      </div>
    </div>
  );
}
