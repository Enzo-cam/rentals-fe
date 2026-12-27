"use client";

import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useMe } from "@/features/session";
import { waMeHref } from "@/lib/whatsapp";

import { quoteMessageOf, quoteOf } from "../api/quote";
import { copyMessage, sendFile } from "../api/quote-send";
import { useQuotePdf } from "../hooks/use-quote-pdf";
import type { PricedBooking } from "../types";
import { BOOKINGS_TEXTS, QUOTE_TEXTS } from "./texts";

/**
 * Two taps on purpose: one that shares the PDF and also opens the chat is not reliable on the iPhone. It only mounts
 * with the panel open, so the PDF and its library wait until then.
 */
function QuotePanel({
  booking,
  businessName,
}: {
  booking: PricedBooking;
  businessName: string;
}) {
  const [showPrices, setShowPrices] = useState(true);
  const [downloaded, setDownloaded] = useState(false);
  const pdf = useQuotePdf(quoteOf(booking, businessName, showPrices));
  const message = quoteMessageOf(booking, businessName);
  const chat = waMeHref(booking.customer.whatsapp, message);
  const texts = QUOTE_TEXTS;

  async function send(file: File) {
    copyMessage(message);
    setDownloaded((await sendFile(file, message)) === "downloaded");
  }

  return (
    <div className="flex flex-col gap-3 px-4 pb-6">
      <label className="flex min-h-11 items-center gap-3 text-base">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          checked={showPrices}
          onChange={(event) => setShowPrices(event.target.checked)}
        />
        {texts.showPrices}
      </label>
      <Button
        size="lg"
        disabled={!pdf.data}
        onClick={() => pdf.data && send(pdf.data)}
      >
        {texts.send}
      </Button>
      {pdf.isError && (
        <div className="flex flex-col gap-2">
          <p role="alert">{texts.failed}</p>
          <Button variant="outline" onClick={() => pdf.refetch()}>
            {BOOKINGS_TEXTS.retry}
          </Button>
        </div>
      )}
      {downloaded && <p role="status">{texts.downloaded}</p>}
      {chat === null ? (
        <p>{texts.noChat(booking.customer.name, booking.customer.whatsapp)}</p>
      ) : (
        <a
          href={chat}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => copyMessage(message)}
          className={buttonVariants({
            variant: "outline",
            className: "h-auto min-h-11 py-2 text-center whitespace-normal",
          })}
        >
          {texts.openChat(booking.customer.name)}
        </a>
      )}
      <p className="text-muted-foreground">{texts.copied}</p>
    </div>
  );
}

/**
 * Sends the quote of a booking to its customer. The name of the business is the one of `GET /me`; without it there is
 * nothing to send yet.
 * rentals-be#36
 */
export function QuoteSend({ booking }: { booking: PricedBooking }) {
  const [open, setOpen] = useState(false);
  const me = useMe(true);
  if (!me.data) return null;
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {QUOTE_TEXTS.control}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-2xl"
        >
          <SheetHeader>
            <SheetTitle>{QUOTE_TEXTS.control}</SheetTitle>
          </SheetHeader>
          <QuotePanel booking={booking} businessName={me.data.business.name} />
        </SheetContent>
      </Sheet>
    </>
  );
}
