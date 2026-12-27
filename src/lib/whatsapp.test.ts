import { describe, expect, it } from "vitest";

import { waMeHref } from "./whatsapp";

describe("waMeHref", () => {
  it("builds the link from the last 10 digits, however the number was typed", () => {
    expect(waMeHref("3794 555000")).toBe("https://wa.me/5493794555000");
    expect(waMeHref("+54 9 3794 555000")).toBe("https://wa.me/5493794555000");
    expect(waMeHref("03794 555000")).toBe("https://wa.me/5493794555000");
    expect(waMeHref("379 4-123456")).toBe("https://wa.me/5493794123456");
  });

  it("is null with fewer than 10 digits, so there is no link to a wrong number", () => {
    expect(waMeHref("555000")).toBeNull();
    expect(waMeHref("3794 55500")).toBeNull();
    expect(waMeHref("sin número")).toBeNull();
    expect(waMeHref("")).toBeNull();
  });

  /** The same rule as the key of rentals-be (`whatsappKey`): no number is guessed. */
  it("is null when it does not come down to exactly 10 digits", () => {
    expect(waMeHref("3794 15 555000")).toBeNull();
    expect(waMeHref("3794 555000 interno 2")).toBeNull();
    expect(waMeHref("+1 415 555 01234")).toBeNull();
  });

  it("takes off the country, mobile and long distance prefixes only when digits are left over", () => {
    expect(waMeHref("+54 (9) 3794-555000")).toBe("https://wa.me/5493794555000");
    expect(waMeHref("9011 555000")).toBe("https://wa.me/5499011555000");
    expect(waMeHref("54 3794.555000")).toBe("https://wa.me/5493794555000");
  });

  it("loads the message, encoded", () => {
    expect(waMeHref("3794 555000", "Hola Lucía & Cía\n$ 1")).toBe(
      "https://wa.me/5493794555000?text=Hola%20Luc%C3%ADa%20%26%20C%C3%ADa%0A%24%201",
    );
  });
});
