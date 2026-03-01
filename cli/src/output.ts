export function output(data: unknown): void {
  console.log(JSON.stringify(data, null, 2));
}

export function table(
  rows: Record<string, unknown>[],
  columns: { key: string; label: string; width?: number }[],
): void {
  if (rows.length === 0) {
    console.log("No results.");
    return;
  }

  const header = columns.map((c) => c.label.padEnd(c.width || 20)).join("  ");
  console.log(header);
  console.log("-".repeat(header.length));

  for (const row of rows) {
    const line = columns
      .map((c) => {
        const val = String(row[c.key] ?? "");
        return val.substring(0, c.width || 20).padEnd(c.width || 20);
      })
      .join("  ");
    console.log(line);
  }
}
