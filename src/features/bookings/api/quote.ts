import {
  formatCalendarDate,
  formatDateTime,
  formatDay,
} from "@/lib/format/date-time";
import { formatCents } from "@/lib/format/money";
import { formatWholeNumber } from "@/lib/format/whole-number";

import { BOOKING_DETAIL_TEXTS, QUOTE_TEXTS } from "../components/texts";
import type { Booking, PricedBooking, Quote } from "../types";

/**
 * The day of the party and its occasion, in one text and with whichever of the two the booking has. Every role gets
 * both, the crew included.
 * AC-14 (rentals-be#29)
 */
export function eventTextOf(booking: Booking): string | null {
  const parts = [
    booking.eventDate === null ? null : formatCalendarDate(booking.eventDate),
    booking.occasion,
  ].filter((part) => part !== null);
  return parts.length === 0 ? null : parts.join(" · ");
}

function fileNameOf(customerName: string): string {
  const slug = customerName
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug === "" ? "presupuesto.pdf" : `presupuesto-${slug}.pdf`;
}

/**
 * The total is the stored one, never added up here (INV-FE-01). Without `showPrices` the lines keep only what and how
 * many, and the freight goes too: with it and the total the prices could be worked back. A freight of zero is not shown.
 * rentals-be#36
 */
export function quoteOf(
  booking: PricedBooking,
  businessName: string,
  showPrices: boolean,
): Quote {
  return {
    fileName: fileNameOf(booking.customer.name),
    businessName,
    title: QUOTE_TEXTS.title(booking.customer.name),
    event: eventTextOf(booking),
    lines: booking.lines.map((line) => ({
      text: `${line.itemName} × ${formatWholeNumber(line.quantity)}`,
      price: showPrices
        ? `${formatCents(line.priceCents)} ${BOOKING_DETAIL_TEXTS.each}`
        : null,
    })),
    freight:
      showPrices && booking.freightCents > 0
        ? formatCents(booking.freightCents)
        : null,
    delivery: formatDateTime(booking.deliveryAt),
    pickup: formatDateTime(booking.pickupAt),
    deposit:
      booking.deposit === null
        ? null
        : BOOKING_DETAIL_TEXTS.depositOn(
            formatCents(booking.deposit.amountCents),
            formatCalendarDate(booking.deposit.date),
          ),
    total: formatCents(booking.totalCents),
  };
}

/** The message that goes with the PDF: dated by the day of the party, or by the delivery if it has none. */
export function quoteMessageOf(
  booking: PricedBooking,
  businessName: string,
): string {
  return QUOTE_TEXTS.message(
    booking.customer.name,
    businessName,
    booking.eventDate === null
      ? formatDay(booking.deliveryAt)
      : formatCalendarDate(booking.eventDate),
    formatCents(booking.totalCents),
  );
}
