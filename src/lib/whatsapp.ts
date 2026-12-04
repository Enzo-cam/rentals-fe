const WA_ME_PREFIX = "https://wa.me/549";
const KEY_LENGTH = 10;

/**
 * The `wa.me` link of a customer's WhatsApp, as written (`3794 555000`, `+54 9 3794 555000`, `03794 555000`): `549` and
 * the last 10 digits. The back stores the number by a key of 10 digits, the suffix of its digits, without the 54 of the
 * country, the 9 of mobiles or the 0 of long distance, and rejects a number that has no such key, so the suffix is the
 * same number for any way of writing it. `null` with fewer than 10 digits: no link is better than a link to another
 * number. Argentina only, the market of today.
 * @see rentals-be src/domain/customer.ts (`whatsappKey`)
 */
export function waMeHref(whatsapp: string): string | null {
  const digits = whatsapp.replace(/\D/g, "");
  if (digits.length < KEY_LENGTH) return null;
  return `${WA_ME_PREFIX}${digits.slice(-KEY_LENGTH)}`;
}
