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
});
