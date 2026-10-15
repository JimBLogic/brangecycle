// Adapted unchanged from ABCM MIT source.
import {strFromU8,unzipSync} from "fflate";
import {finiteObservation} from "../../vendor/abcm/series-quality.mjs";
import type {Point} from "./types";
function decodeSpreadsheetText(value: string) {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function spreadsheetText(fragment: string) {
  return [...fragment.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)]
    .map((match) => decodeSpreadsheetText(match[1]))
    .join("");
}

export function parseWorldBankGoldWorkbook(buffer: ArrayBuffer): Point[] {
  const files = unzipSync(new Uint8Array(buffer));
  const worksheetFile = files["xl/worksheets/sheet2.xml"];
  if (!worksheetFile) return [];
  const sharedStringsFile = files["xl/sharedStrings.xml"];
  const sharedStrings = sharedStringsFile
    ? [...strFromU8(sharedStringsFile).matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((match) => spreadsheetText(match[1]))
    : [];
  const worksheet = strFromU8(worksheetFile);
  const rows = [...worksheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)];
  let goldColumn = "";
  const parsedRows = rows.map((row) => {
    const cells = new Map<string, string>();
    for (const cell of row[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
      const column = cell[1].match(/\br="([A-Z]+)\d+"/)?.[1];
      if (!column) continue;
      const type = cell[1].match(/\bt="([^"]+)"/)?.[1];
      const raw = cell[2].match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? "";
      const value = type === "s"
        ? sharedStrings[Number(raw)] ?? ""
        : type === "inlineStr"
          ? spreadsheetText(cell[2])
          : raw;
      cells.set(column, value.trim());
      if (value.trim() === "Gold") goldColumn = column;
    }
    return cells;
  });
  if (!goldColumn) return [];
  return parsedRows.flatMap((cells) => {
    const period = cells.get("A") ?? "";
    const value = finiteObservation(cells.get(goldColumn));
    if (value == null || value <= 0) return [];
    const monthlyPeriod = period.match(/^(\d{4})M(0[1-9]|1[0-2])$/);
    const serial = Number(period);
    const date = monthlyPeriod
      ? `${monthlyPeriod[1]}-${monthlyPeriod[2]}-01`
      : Number.isFinite(serial)
        ? new Date(Math.round((serial - 25_569) * 86_400_000)).toISOString().slice(0, 10)
        : "";
    return date >= "2015-01-01" ? [{ date, value }] : [];
  });
}

