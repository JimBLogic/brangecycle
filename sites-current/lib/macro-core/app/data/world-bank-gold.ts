import { strFromU8, unzipSync } from "fflate";
import { finiteObservation, normalizeSeries } from "../../lib/series-quality.mjs";
import { sourcePolicy } from "./source-registry";
import { fetchUpstream } from "./upstream";

type Point = { date: string; value: number };
type GoldResult = { points: Point[]; error: string | null; source: "worldbank" };
const WORLD_BANK_MONTHLY_PRICES_URL = "https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx";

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

function parseWorldBankGoldWorkbook(buffer: ArrayBuffer, now: number): Point[] {
  const openMonth = new Date(now).toISOString().slice(0, 7) + "-01";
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
    for (const cell of row[1].matchAll(/<c\b([^>]*?)(?<!\/)>([\s\S]*?)<\/c>/g)) {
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
      : /^\d+(?:\.\d+)?$/.test(period) && serial >= 42_005 && serial <= 100_000
        ? new Date(Math.round((serial - 25_569) * 86_400_000)).toISOString().slice(0, 10)
        : "";
    return date >= "2015-01-01" && date < openMonth ? [{ date: date.slice(0, 7) + "-01", value }] : [];
  });
}

export async function readWorldBankGold(request = fetchUpstream, now = Date.now()): Promise<GoldResult> {
  const missing = (error: string): GoldResult => ({ points: [], error, source: "worldbank" });
  let response: Response;
  try {
    response = await request(WORLD_BANK_MONTHLY_PRICES_URL, {
      headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
    }, sourcePolicy("world-bank-pink-sheet"));
  } catch {
    return missing("World Bank monthly gold transport failed");
  }
  if (!response.ok) {
    await response.body?.cancel();
    return missing(`World Bank monthly gold HTTP ${response.status}`);
  }
  try {
    const points = normalizeSeries(parseWorldBankGoldWorkbook(await response.arrayBuffer(), now));
    return points.length ? { points, error: null, source: "worldbank" } : missing("No validated World Bank monthly gold observations");
  } catch {
    return missing("Invalid World Bank monthly gold workbook");
  }
}
