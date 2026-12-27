import { useQuery } from "@tanstack/react-query";

import { bookingKeys } from "../api/keys";
import type { Quote } from "../types";

/**
 * The PDF, made as soon as the panel shows it and again when what it says changes: it has to be ready before the tap
 * that shares it. jsPDF is loaded here, on demand. It is made in the browser, so it does not wait for the network
 * (`networkMode`) once the code is there, and nothing of it is kept after the panel closes (`gcTime`).
 */
export function useQuotePdf(quote: Quote) {
  return useQuery({
    queryKey: bookingKeys.quotePdf(quote),
    queryFn: async () => (await import("../api/quote-pdf")).quotePdfOf(quote),
    staleTime: Infinity,
    gcTime: 0,
    networkMode: "always",
  });
}
