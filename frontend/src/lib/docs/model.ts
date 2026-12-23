/** A format-neutral document model (S6 §2.1) — the SAME model feeds the .docx and the PDF so they match. */
export type DocBlock =
  | { type: "heading"; level: 1 | 2 | 3; num?: string; text: string }
  | { type: "para"; text: string; muted?: boolean }
  | { type: "bullets"; items: string[] }
  | { type: "table"; header: string[]; rows: string[][] };

export interface DocModel {
  /** File name without extension, e.g. "Rihlat_Implementation_BRD_v1". */
  fileBase: string;
  title: string;      // document name on the cover
  client: string;     // client name
  version?: string;   // e.g. "v1" / "v4"
  date: string;       // ISO date
  blocks: DocBlock[];
}

export const BRAND = { purple: "7C3AED", ink: "0F172A", header: "EDE9FE" };
