/**
 * RFC 4180 compliant CSV value escaping.
 * Handles commas, double quotes, carriage returns, and newlines safely.
 */
export function escapeCsvValue(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  const needsQuotes =
    str.includes(",") ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r");

  if (!needsQuotes) {
    return str;
  }

  return `"${str.replace(/"/g, '""')}"`;
}

export function buildCsvContent(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const headerLine = headers.map((h) => escapeCsvValue(h)).join(",");
  const dataLines = rows.map((row) =>
    row.map((cell) => escapeCsvValue(cell)).join(",")
  );
  return [headerLine, ...dataLines].join("\r\n");
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const safeName = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });

  if (typeof URL.createObjectURL !== "function") {
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", safeName);
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
