import type { Page } from "@playwright/test";

/** `files`: the system menu takes files; `abort`: the person closes it; `none`: a browser that cannot share files. */
export type SharingMode = "files" | "abort" | "none";

type Shared = {
  text: string;
  name: string;
  type: string;
  /** Whether `share` was called while the tap still counted: iOS rejects it otherwise. */
  withinTap: boolean;
  bytes: number[];
};

type Recorder = { shares: Shared[]; copied: string[] };

/** Stands in for the share menu and the clipboard of the phone, and records what they got. */
export async function stubSharing(page: Page, mode: SharingMode) {
  await page.addInitScript((sharing: SharingMode) => {
    const recorder: Recorder = { shares: [], copied: [] };
    Object.assign(window, { recorder });
    const define = (name: string, value: unknown) =>
      Object.defineProperty(navigator, name, { value, configurable: true });
    define("clipboard", {
      writeText: async (text: string) => {
        recorder.copied.push(text);
      },
    });
    define("canShare", sharing === "none" ? undefined : () => true);
    define(
      "share",
      sharing === "none"
        ? undefined
        : async (data: { text: string; files: File[] }) => {
            const withinTap = navigator.userActivation.isActive;
            const [file] = data.files;
            recorder.shares.push({
              text: data.text,
              name: file.name,
              type: file.type,
              withinTap,
              bytes: Array.from(new Uint8Array(await file.arrayBuffer())),
            });
            if (sharing === "abort") {
              throw new DOMException("closed", "AbortError");
            }
          },
    );
  }, mode);
}

/** The formatters write a non-breaking space in the amounts: the assertions read it as a space. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");

async function recorded(page: Page): Promise<Recorder> {
  return page.evaluate(
    () => (window as unknown as { recorder: Recorder }).recorder,
  );
}

export async function shares(page: Page) {
  return (await recorded(page)).shares.map((shared) => ({
    ...shared,
    text: plain(shared.text),
  }));
}

export async function copiedTexts(page: Page) {
  return (await recorded(page)).copied.map(plain);
}

/**
 * The text of a PDF of the app, in the order it was written: it is not compressed and its standard fonts write one byte
 * per character, so the strings of `Tj` are read as latin1.
 */
export function pdfTextOf(bytes: number[] | Uint8Array): string {
  const source = Buffer.from(bytes).toString("latin1");
  const strings = [...source.matchAll(/\(((?:\\.|[^\\()])*)\) Tj/g)].map(
    ([, text]) => text.replace(/\\(.)/g, "$1"),
  );
  return plain(strings.join(" ")).replace(/ +/g, " ");
}
