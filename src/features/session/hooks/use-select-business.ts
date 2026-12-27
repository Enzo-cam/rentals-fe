import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { failureOf } from "@/api/api-failure";

import { sessionKeys } from "../api/keys";
import { landingPathOf, type BusinessRole } from "../api/next-path";
import { selectBusiness } from "../api/requests";

/**
 * The role is only for the destination (`landingPathOf`): the request sends just the id, and the API decides the role.
 * `clear()` before navigating: nothing of the previous business stays in memory (INV-FE-04).
 * A 404 means the membership is gone, so the list is asked again.
 */
export function useSelectBusiness() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ businessId }: { businessId: string; role: BusinessRole }) =>
      selectBusiness(businessId),
    onSuccess: (_result, { role }) => {
      queryClient.clear();
      router.replace(landingPathOf(role));
    },
    onError: (error) => {
      const failure = failureOf(error);
      if (failure?.kind === "rejected" && failure.status === 404) {
        void queryClient.invalidateQueries({
          queryKey: sessionKeys.businesses(),
        });
      }
    },
  });
}
