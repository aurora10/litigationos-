/** Date and text formatting helpers used across screens. */

const DAY = 24 * 60 * 60 * 1000;

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function relativeDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const diff = Math.round((d.getTime() - Date.now()) / DAY);
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff === -1) return "yesterday";
  if (diff > 1 && diff < 30) return `in ${diff} days`;
  if (diff < -1 && diff > -30) return `${Math.abs(diff)} days ago`;
  return formatDate(iso);
}

export function dueLabel(iso: string | null | undefined): { text: string; tone: "ok" | "warn" | "danger" } {
  if (!iso) return { text: "No date", tone: "ok" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { text: "Invalid date", tone: "warn" };
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - start.getTime()) / DAY);
  if (diff < 0) return { text: `Overdue by ${Math.abs(diff)}d`, tone: "danger" };
  if (diff === 0) return { text: "Due today", tone: "danger" };
  if (diff <= 7) return { text: `Due in ${diff}d`, tone: "warn" };
  return { text: `Due ${formatDate(iso)}`, tone: "ok" };
}

export function initials(name: string | null | undefined): string {
  const s = (name ?? "").trim();
  if (!s) return "?";
  const parts = s.split(/[\s@.]+/).filter(Boolean);
  return (parts[0]?.[0] ?? "?").toUpperCase() + (parts[1]?.[0] ?? "").toUpperCase();
}

export function pageCount(collected: number): string {
  return collected > 0 ? `${collected} page${collected === 1 ? "" : "s"}` : "no pages yet";
}

export function shorten(text: string | null | undefined, max = 140): string {
  const s = (text ?? "").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export const statusTone: Record<string, "ok" | "warn" | "danger" | "info" | "neutral" | "accent"> = {
  // cases
  OPEN: "ok",
  ARCHIVED: "neutral",
  // documents
  READY: "ok",
  PROCESSING: "info",
  UPLOADED: "neutral",
  FAILED: "danger",
  // drafts
  DRAFT: "neutral",
  REVIEW: "warn",
  APPROVED: "ok",
  REJECTED: "danger",
  // deadlines
  PROPOSED: "warn",
  COMPLETED: "ok",
  MISSED: "danger",
  // timeline / claims
  VERIFIED: "ok",
  UNVERIFIABLE: "warn",
  // agent
  RUNNING: "info",
  COMPLETED_AGENT: "ok",
};

export function toneFor(status: string | null | undefined): "ok" | "warn" | "danger" | "info" | "neutral" | "accent" {
  if (!status) return "neutral";
  return statusTone[status.toUpperCase()] ?? "neutral";
}

export function prettyLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
