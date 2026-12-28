import { Badge } from "@/components/ui/badge";

import type { BookingStatus } from "../types";
import { BOOKING_STATUS_LABELS, HOLD_EXPIRED_LABEL } from "./texts";

/**
 * Always a pill with text, never only color (docs/brand.md): one color per status, with a dot. An expired hold is not a
 * status and takes the grey of what is over, like a returned one.
 */
const STYLES: Record<BookingStatus, string> = {
  hold: "border-status-hold-border bg-status-hold-bg text-status-hold",
  confirmed:
    "border-status-confirmed-border bg-status-confirmed-bg text-status-confirmed",
  delivered:
    "border-status-delivered-border bg-status-delivered-bg text-status-delivered",
  returned:
    "border-status-returned-border bg-status-returned-bg text-status-returned",
  cancelled:
    "border-status-cancelled-border bg-status-cancelled-bg text-status-cancelled",
};

/** `holdExpired` is the API's word, never worked out here (INV-FE-01); it only applies to a hold. */
export function BookingStatusBadge({
  status,
  holdExpired = false,
}: {
  status: BookingStatus;
  holdExpired?: boolean;
}) {
  const expired = status === "hold" && holdExpired;
  return (
    <Badge
      variant="outline"
      className={expired ? STYLES.returned : STYLES[status]}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {expired ? HOLD_EXPIRED_LABEL : BOOKING_STATUS_LABELS[status]}
    </Badge>
  );
}
