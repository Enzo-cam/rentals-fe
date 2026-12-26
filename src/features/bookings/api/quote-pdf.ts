import { jsPDF } from "jspdf";

import type { Quote } from "../types";

/** A4, in millimeters. */
const PAGE = { width: 210, height: 297, margin: 18 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const RIGHT = PAGE.width - PAGE.margin;
const PADDING = 4;
const PRICE_WIDTH = 42;
const MM_PER_POINT = 25.4 / 72;

/** The colors of docs/brand.md: a PDF has no CSS variables to take them from. */
const COLORS = {
  forest: "#10291F",
  bone2: "#E3D8C2",
  muted: "#3E5248",
  mustard: "#F2B33D",
  rule: "#F1E9D8",
};

/**
 * The standard fonts of a PDF write only WinAnsi: it has the accents and the ñ, and anything outside it (an emoji)
 * would come out as garbage, so it is left out.
 */
const UNPRINTABLE = /[^\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g;

function printable(text: string): string {
  return text
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .replace(UNPRINTABLE, "")
    .trim();
}

type Style = { size: number; bold?: boolean; color?: string };

/** A writer that goes down the page and starts another one when the next block does not fit. */
function createWriter(doc: jsPDF) {
  let y = PAGE.margin;

  function setStyle({ size, bold = false, color = COLORS.forest }: Style) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color);
  }

  const lineHeightOf = (size: number) =>
    size * MM_PER_POINT * doc.getLineHeightFactor();

  function wrap(text: string, width: number, style: Style): string[] {
    setStyle(style);
    return doc.splitTextToSize(printable(text), width);
  }

  /** Makes room for `height` and gives the top of it. */
  function take(height: number): number {
    if (y + height > PAGE.height - PAGE.margin) {
      doc.addPage();
      y = PAGE.margin;
    }
    const top = y;
    y += height;
    return top;
  }

  function write(text: string[], x: number, top: number, style: Style) {
    setStyle(style);
    doc.text(text, x, top, { baseline: "top" });
  }

  function paragraph(text: string, style: Style, gap = 0) {
    const lines = wrap(text, CONTENT_WIDTH, style);
    const top = take(lines.length * lineHeightOf(style.size) + gap);
    write(lines, PAGE.margin, top, style);
  }

  /** A row of the card: what on the left, wrapped, and its price on the right. */
  function row(text: string, price: string | null) {
    const style = { size: 12 };
    const width =
      CONTENT_WIDTH - PADDING * 2 - (price === null ? 0 : PRICE_WIDTH);
    const lines = wrap(text, width, style);
    const height = lines.length * lineHeightOf(style.size) + PADDING;
    const top = take(height);
    doc.setFillColor(COLORS.bone2);
    doc.rect(PAGE.margin, top, CONTENT_WIDTH, height, "F");
    doc.setDrawColor(COLORS.rule);
    doc.setLineWidth(0.3);
    doc.line(PAGE.margin, top, RIGHT, top);
    write(lines, PAGE.margin + PADDING, top + PADDING / 2, style);
    if (price === null) return;
    setStyle(style);
    doc.text(printable(price), RIGHT - PADDING, top + PADDING / 2, {
      align: "right",
      baseline: "top",
    });
  }

  function gap(height: number) {
    y += height;
  }

  return { paragraph, row, gap, take, wrap, write, lineHeightOf };
}

/**
 * The boomerang and its mustard dot, the same shape as `BrandMark`, turned -15° around the center of its drawing and
 * scaled to `size` millimeters wide.
 */
function drawMark(doc: jsPDF, x: number, y: number, size: number) {
  const scale = size / 570;
  const angle = (-15 * Math.PI) / 180;
  const at = (px: number, py: number): [number, number] => {
    const dx = px - 512;
    const dy = py - 512;
    return [
      x + (512 + dx * Math.cos(angle) - dy * Math.sin(angle) - 240) * scale,
      y + (512 + dx * Math.sin(angle) + dy * Math.cos(angle) - 210) * scale,
    ];
  };
  doc.setDrawColor(COLORS.forest);
  doc.setLineWidth(150 * scale);
  doc.setLineCap("round");
  doc.setLineJoin("round");
  doc.moveTo(...at(610, 318));
  doc.curveTo(...at(477, 354), ...at(379, 418.67), ...at(318, 512));
  doc.curveTo(...at(379, 605.33), ...at(477, 670), ...at(610, 706));
  doc.stroke();
  doc.setLineCap("butt");
  doc.setFillColor(COLORS.mustard);
  doc.circle(...at(752, 512), 50 * scale, "F");
}

/** The PDF of a quote, as the file the share menu takes. Loaded on demand: it brings jsPDF with it. */
export function quotePdfOf(quote: Quote): File {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setProperties({ title: printable(quote.title) });
  const page = createWriter(doc);
  const muted = { size: 11, color: COLORS.muted };
  const value = { size: 13 };

  const name = { size: 16, bold: true };
  const mark = 14;
  const nameLines = page.wrap(quote.businessName, CONTENT_WIDTH - 20, name);
  const headerHeight = Math.max(
    mark,
    nameLines.length * page.lineHeightOf(name.size),
  );
  const headerTop = page.take(headerHeight + 10);
  drawMark(doc, PAGE.margin, headerTop, mark);
  page.write(nameLines, PAGE.margin + 20, headerTop + 3, name);

  page.paragraph(quote.title, { size: 22, bold: true }, 2);
  if (quote.event !== null) page.paragraph(quote.event, muted);
  page.gap(6);

  for (const line of quote.lines) page.row(line.text, line.price);
  if (quote.freight !== null) page.row("Flete", quote.freight);
  page.gap(8);

  const fields = [
    ["Entrega", quote.delivery],
    ["Retiro", quote.pickup],
    ["Seña", quote.deposit],
  ] as const;
  for (const [label, text] of fields) {
    if (text === null) continue;
    page.paragraph(label, muted);
    page.paragraph(text, value, 3);
  }

  const total = { size: 28, bold: true };
  const totalTop = page.take(
    page.lineHeightOf(muted.size) + page.lineHeightOf(total.size) + 4,
  );
  page.write(["Total"], PAGE.margin, totalTop + 4, muted);
  page.write(
    [printable(quote.total)],
    PAGE.margin,
    totalTop + 4 + page.lineHeightOf(muted.size),
    total,
  );

  return new File([doc.output("blob")], quote.fileName, {
    type: "application/pdf",
  });
}
