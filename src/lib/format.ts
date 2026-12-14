export function formatJod(amount: number | string): string {
  const numeric = typeof amount === "string" ? Number.parseFloat(amount) : amount;
  if (!Number.isFinite(numeric)) return "0.00 JOD";
  return `${numeric.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} JOD`;
}

export function formatEventDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Amman",
  }).format(date);
}

export function formatEventTime(isoStart: string, isoEnd?: string | null): string {
  const start = new Date(isoStart);
  if (Number.isNaN(start.getTime())) return "";
  const fmt = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Amman",
  });
  const startStr = fmt.format(start);
  if (!isoEnd) return `${startStr} (Amman)`;
  const end = new Date(isoEnd);
  if (Number.isNaN(end.getTime())) return `${startStr} (Amman)`;
  return `${startStr} – ${fmt.format(end)} (Amman)`;
}

export function formatRelativeDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Amman",
  }).format(date);
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 72);
}

export function normalizeEventRow<T extends Record<string, unknown>>(row: T) {
  return {
    ...row,
    price_jod: Number(row.price_jod ?? 0),
    capacity: Number(row.capacity ?? 0),
    confirmed_tickets: Number(row.confirmed_tickets ?? 0),
    pending_tickets: Number(row.pending_tickets ?? 0),
    highlights: Array.isArray(row.highlights)
      ? row.highlights.map((item) => String(item))
      : [],
  };
}
