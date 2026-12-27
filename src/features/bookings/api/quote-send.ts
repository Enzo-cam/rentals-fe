/**
 * The two things the phone does with a quote, apart from each other: copying the message and handing over the PDF.
 * Opening the chat is a plain link, so both could be joined in one tap later.
 */

/** A browser that refuses the clipboard does not stop the send: the message also travels with the file or the link. */
export function copyMessage(message: string): void {
  navigator.clipboard?.writeText(message).catch(() => {});
}

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  /** Not at once: Safari may still be reading it. */
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * The share menu of the phone with the PDF and the message, or a download where files cannot be shared. It has to be
 * called inside the tap and with the file already made: iOS rejects a `share` that comes after an `await`. Closing the
 * menu (`AbortError`) is not a failure.
 * @returns `downloaded` when the person still has to attach the file.
 */
export async function sendFile(
  file: File,
  message: string,
): Promise<"shared" | "downloaded"> {
  const data = { files: [file], text: message };
  if (navigator.canShare?.(data)) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "shared";
      }
    }
  }
  download(file);
  return "downloaded";
}
