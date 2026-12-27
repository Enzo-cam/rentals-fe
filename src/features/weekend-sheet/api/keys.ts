import type { SheetQuery } from "../types";

export const weekendSheetKeys = {
  all: ["weekend-sheet"] as const,
  list: (query: SheetQuery | null) =>
    [...weekendSheetKeys.all, "list", query] as const,
};
