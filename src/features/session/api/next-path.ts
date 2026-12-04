import type { components } from "@/api/schema";
import { ROUTES } from "@/lib/routes";

type BusinessSignIn = components["schemas"]["BusinessSignIn"];
export type BusinessRole = BusinessSignIn["businesses"][number]["role"];

/**
 * The first screen of a business: the crew, who deliver and pick up, land on the weekend sheet, and everybody else on
 * the items. It is safe to decide it here because the result is only the destination of a `router.replace`: the API
 * authorizes every request, and the role comes from its answer, so a wrong guess could only show a different first
 * screen, never open data (INV-FE-01).
 */
export function landingPathOf(role: BusinessRole): string {
  return role === "crew" ? ROUTES.weekendSheet : ROUTES.items;
}

/**
 * The API says whether a business is already selected; the front does not guess it from the list (INV-FE-01). With
 * one selected, the user lands by the role of that business, and if it is not in the list, on the items.
 */
export function nextPathAfterSignIn(result: BusinessSignIn): string {
  if (result.selectedBusinessId === null) {
    return ROUTES.selectBusiness;
  }
  const selected = result.businesses.find(
    (business) => business.id === result.selectedBusinessId,
  );
  return selected ? landingPathOf(selected.role) : ROUTES.items;
}
