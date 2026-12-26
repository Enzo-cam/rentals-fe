import type { BookingFilters, Quote } from "../types";

export const bookingKeys = {
  all: ["bookings"] as const,
  lists: () => [...bookingKeys.all, "list"] as const,
  list: (filters: BookingFilters) => [...bookingKeys.lists(), filters] as const,
  detail: (id: string) => [...bookingKeys.all, "detail", id] as const,
  create: () => [...bookingKeys.all, "create"] as const,
  update: (id: string) => [...bookingKeys.all, "update", id] as const,
  activeItems: (q: string | null) =>
    [...bookingKeys.all, "active-items", q] as const,
  quotePdf: (quote: Quote) => [...bookingKeys.all, "quote-pdf", quote] as const,
};
