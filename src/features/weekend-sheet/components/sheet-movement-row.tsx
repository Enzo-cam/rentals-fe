import Link from "next/link";

import { BookingStatusBadge } from "@/features/bookings";
import { formatDateTime, formatTime } from "@/lib/format/date-time";
import { formatCents } from "@/lib/format/money";
import { formatWholeNumber } from "@/lib/format/whole-number";
import { ROUTES } from "@/lib/routes";
import { waMeHref } from "@/lib/whatsapp";

import type { SheetMovement } from "../types";
import { ROW_TEXTS } from "./texts";

/** An overdue pickup is from another day, so it shows the day too. */
function whenOf(movement: SheetMovement): string {
  return movement.kind === "overdue"
    ? formatDateTime(movement.at)
    : formatTime(movement.at);
}

/**
 * The balance is the one of the API (INV-FE-01): its sign only picks the text. A negative one is money to give back,
 * shown positive so whoever delivers does not try to charge it (owner, 2026-12-04).
 * AC-F2, AC-F13 (rentals-be#31)
 */
function Balance({ cents }: { cents: number }) {
  if (cents === 0) return <span>{ROW_TEXTS.settled}</span>;
  return (
    <span>
      {cents > 0 ? ROW_TEXTS.toCollect : ROW_TEXTS.inFavor}{" "}
      <span className="font-extrabold">
        {formatCents(cents > 0 ? cents : -cents)}
      </span>
    </span>
  );
}

/**
 * Read only, the same for every role and without line prices. The whole row opens the detail, where the crew delivers
 * and records the return: the link stretches over the row (`after:inset-0`), and the WhatsApp one is its sibling, raised
 * above it, because a link inside a link is not valid HTML.
 * AC-F2, AC-F12, AC-F14 (rentals-be#31)
 */
export function SheetMovementRow({ movement }: { movement: SheetMovement }) {
  const { booking } = movement;
  const whatsapp = waMeHref(booking.customer.whatsapp);
  const lines = booking.lines
    .map((line) => `${line.itemName} × ${formatWholeNumber(line.quantity)}`)
    .join(" · ");
  return (
    <li className="relative flex flex-col gap-1 rounded-lg border p-3">
      <div className="flex items-start justify-between gap-3">
        <span className="font-semibold">
          {movement.kind === "delivery" ? ROW_TEXTS.delivery : ROW_TEXTS.pickup}{" "}
          {whenOf(movement)}
        </span>
        <BookingStatusBadge
          status={booking.status}
          holdExpired={booking.holdExpired}
        />
      </div>
      <Link
        href={ROUTES.booking(booking.id)}
        className="min-w-0 break-words font-medium after:absolute after:inset-0 after:rounded-lg"
      >
        {booking.customer.name}
      </Link>
      {whatsapp === null ? (
        <span>{booking.customer.whatsapp}</span>
      ) : (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="relative inline-flex min-h-11 w-fit items-center underline underline-offset-4"
        >
          {booking.customer.whatsapp}
        </a>
      )}
      {booking.address !== null && (
        <span className="min-w-0 break-words text-muted-foreground">
          {booking.address}
        </span>
      )}
      {lines !== "" && <span className="min-w-0 break-words">{lines}</span>}
      {booking.note !== null && (
        <span className="min-w-0 break-words text-muted-foreground">
          {booking.note}
        </span>
      )}
      <Balance cents={booking.balanceDueCents} />
    </li>
  );
}
