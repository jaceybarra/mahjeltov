/**
 * CSV for Excel / Google Sheets / Numbers. Cells that start with = + - @
 * are prefixed with ' so a malicious sign-up can't run spreadsheet formulas.
 */
export function toCsv(rows: (string | number | boolean | null | undefined)[][]) {
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
