import type { Metadata } from "next";

import {
  WeekendSheetScreen,
  parseSheetFilters,
} from "@/features/weekend-sheet";

export const metadata: Metadata = { title: "Hoja del fin de semana | Rentals" };

export default async function WeekendSheetPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-8 lg:mx-0 lg:max-w-7xl lg:px-8">
      <h1 className="text-2xl font-semibold">Hoja del fin de semana</h1>
      <WeekendSheetScreen filters={parseSheetFilters(await searchParams)} />
    </main>
  );
}
