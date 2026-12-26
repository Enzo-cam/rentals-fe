const WA_ME_PREFIX = "https://wa.me/549";
const KEY_LENGTH = 10;
const SHAPE = /^\+?[0-9 ()\-.]+$/;
/** Country, mobile and long distance, taken off in this order and only while there are digits left over. */
const PREFIXES = ["54", "9", "0"] as const;

/** The 10 digits of an Argentine number as written, or `null`: a number is never guessed (a `15` leaves 12). */
function whatsappKeyOf(whatsapp: string): string | null {
  const text = whatsapp.trim();
  if (!SHAPE.test(text)) return null;
  let digits = text.replace(/\D/g, "");
  for (const prefix of PREFIXES) {
    if (digits.length > KEY_LENGTH && digits.startsWith(prefix)) {
      digits = digits.slice(prefix.length);
    }
  }
  return digits.length === KEY_LENGTH ? digits : null;
}

/**
 * The `wa.me` link of a customer's WhatsApp, as written (`3794 555000`, `+54 9 3794 555000`, `03794 555000`): `549` and
 * the 10 digits of the key the back stores it by, with `message` loaded in the chat if given. `null` when the number has
 * no such key: no link is better than a link to another number. Argentina only, the market of today.
 * @see rentals-be src/domain/customer.ts (`whatsappKey`)
 */
export function waMeHref(whatsapp: string, message?: string): string | null {
  const key = whatsappKeyOf(whatsapp);
  if (key === null) return null;
  const text =
    message === undefined ? "" : `?text=${encodeURIComponent(message)}`;
  return `${WA_ME_PREFIX}${key}${text}`;
}
