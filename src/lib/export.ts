export function downloadCsv(filename: string, items: Record<string, any>[]) {
  if (!items || items.length === 0) return;
  const keys = Array.from(
    items.reduce((s, it) => {
      Object.keys(it).forEach((k) => s.add(k));
      return s;
    }, new Set<string>()),
  );

  const header = keys.join(",") + "\n";
  const rows = items
    .map((it) =>
      keys
        .map((k) => {
          const v = it[k];
          if (v == null) return "";
          const s = typeof v === "object" ? JSON.stringify(v) : String(v);
          return `"${s.replace(/"/g, '""')}"`;
        })
        .join(","),
    )
    .join("\n");

  const csv = header + rows;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
