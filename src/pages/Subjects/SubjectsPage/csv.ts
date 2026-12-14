import { subjectSchema } from "./schema";
import { isCodeTaken } from "./store";
import type { Subject } from "./type";

// CSV import for the Subjects Directory (Figma 03.05).

export const CSV_COLUMNS = [
  "code",
  "name_en",
  "name_bn",
  "level",
  "group",
  "type",
  "full_marks",
  "pass_mark",
  "practical_marks",
  "curriculum",
] as const;

export const CSV_TEMPLATE = [
  CSV_COLUMNS.join(","),
  "147,Physical Education & Health,শারীরিক শিক্ষা ও স্বাস্থ্য,secondary,common,compulsory,100,33,0,nctb",
].join("\n");

/** Minimal RFC 4180 parser: commas, quoted fields, "" escapes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((value) => value.trim()));
}

export type ImportRow =
  | { status: "new"; subject: Subject }
  | {
      status: "exists" | "invalid";
      code: string;
      name: string;
      level: string;
      reason: string;
    };

/** Validate each data row; codes that already exist (or repeat) are skipped. */
export function previewImport(text: string): ImportRow[] {
  const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/, ""));
  if (!header) return [];
  const index = Object.fromEntries(
    header.map((name, i) => [name.trim().toLowerCase(), i])
  );
  const seen = new Set<string>();

  return rows.map((cells) => {
    const get = (column: (typeof CSV_COLUMNS)[number], fallback = "") =>
      (cells[index[column]] ?? fallback).trim();
    const code = get("code");
    const name = get("name_en");
    const level = get("level", "secondary");

    if (isCodeTaken(code) || seen.has(code.toLowerCase())) {
      return {
        status: "exists",
        code,
        name,
        level,
        reason: "Skipped · exists",
      };
    }
    const parsed = subjectSchema.safeParse({
      code,
      name,
      nameBn: get("name_bn"),
      level,
      group: get("group", "common"),
      type: get("type", "compulsory"),
      curriculum: get("curriculum", "nctb"),
      fullMarks: get("full_marks", "100"),
      passMark: get("pass_mark", "33"),
      practicalMarks: get("practical_marks", "0"),
    });
    if (!parsed.success) {
      return {
        status: "invalid",
        code,
        name,
        level,
        reason: "Skipped · invalid",
      };
    }
    seen.add(code.toLowerCase());
    const values = parsed.data;
    return {
      status: "new",
      subject: {
        code: values.code.toUpperCase(),
        name: values.name,
        nameBn: values.nameBn,
        level: values.level,
        group: values.group,
        type: values.type,
        curriculum: values.curriculum,
        fullMarks: Number(values.fullMarks),
        passMark: Number(values.passMark),
        practicalMarks: Number(values.practicalMarks),
        usedBy: 0,
      },
    };
  });
}
