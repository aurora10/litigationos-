"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Shell from "@/components/Shell";
import { useToast } from "@/components/toast";
import { api, type LogEntry } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { Button, EmptyState, ErrorLine } from "@/components/ui";
import { Activity, Refresh, Search } from "@/components/icons";

const LEVELS = [
  { id: "", label: "All" },
  { id: "error", label: "Errors" },
  { id: "warn", label: "Warnings" },
  { id: "info", label: "Info" },
];

function detail(entry: LogEntry): string {
  const parts: string[] = [];
  if (typeof entry.path === "string") parts.push(entry.path);
  if (entry.status !== undefined) parts.push(String(entry.status));
  if (typeof entry.client === "string") parts.push(entry.client);
  if (typeof entry.user === "string") parts.push(`user ${entry.user}`);
  if (parts.length === 0) {
    const rest = Object.entries(entry).filter(
      ([k]) => !["ts", "level", "scope", "event"].includes(k)
    );
    return rest.map(([k, v]) => `${k}=${String(v)}`).join(" ");
  }
  return parts.join(" · ");
}

export default function LogsPage() {
  const { toast } = useToast();
  const [entries, setEntries] = useState<LogEntry[] | null>(null);
  const [level, setLevel] = useState("");
  const [limit, setLimit] = useState(200);
  const [auto, setAuto] = useState(true);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ limit: String(limit) });
      if (level) qs.set("level", level);
      const res = await api<{ entries: LogEntry[] }>(`/api/logs?${qs.toString()}`);
      setEntries(res.entries ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the log.");
    }
  }, [level, limit]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(load, 5000);
    return () => window.clearInterval(id);
  }, [auto, load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries ?? [];
    if (!q) return list;
    return list.filter((e) =>
      [e.event, e.scope, e.level, String(e.path ?? ""), detail(e)].some((v) =>
        String(v).toLowerCase().includes(q)
      )
    );
  }, [entries, query]);

  return (
    <Shell>
      <header className="page-head">
        <div className="page-head__main">
          <h1 className="page-title">Activity log</h1>
          <p className="page-sub">Structured events from the API — errors and warnings first when something breaks.</p>
        </div>
        <div className="page-actions">
          <label className="small muted row" style={{ gap: 7, cursor: "pointer" }}>
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
            Auto-refresh
          </label>
          <Button onClick={load}>
            <Refresh size={15} /> Refresh
          </Button>
        </div>
      </header>

      {error && (
        <div style={{ marginBottom: 16 }}>
          <ErrorLine text={error} />
        </div>
      )}

      <div className="log-head">
        <div className="chips" role="group" aria-label="Filter by level">
          {LEVELS.map((l) => (
            <button
              key={l.id || "all"}
              type="button"
              className={`chip ${level === l.id ? "chip--active" : ""}`}
              aria-pressed={level === l.id}
              onClick={() => setLevel(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="search" style={{ flex: "1 1 220px" }}>
          <Search size={16} />
          <input
            className="input input--with-icon"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by event, path or scope…"
            aria-label="Filter log entries"
          />
        </div>

        <div style={{ width: 120 }}>
          <select
            className="select"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            aria-label="Number of entries"
          >
            <option value={50}>50 entries</option>
            <option value={200}>200 entries</option>
            <option value={500}>500 entries</option>
            <option value={1000}>1000 entries</option>
          </select>
        </div>

        <span className="small muted nowrap">
          {filtered.length} entr{filtered.length === 1 ? "y" : "ies"}
        </span>
      </div>

      {entries === null && !error ? (
        <div className="stack">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 38, borderRadius: 10 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Activity size={20} />}
          title={entries?.length === 0 ? "Nothing logged yet" : "No entries match this filter"}
          text={
            entries?.length === 0
              ? "Events appear here as soon as the API handles requests — sign in, open a case, upload a document."
              : "Clear the search or pick another level."
          }
          action={
            entries?.length !== 0 ? (
              <Button
                onClick={() => {
                  setQuery("");
                  setLevel("");
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="log-wrap">
          <table className="log-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Level</th>
                <th>Scope</th>
                <th>Event</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e, i) => (
                <tr key={`${e.ts}-${i}`}>
                  <td className="nowrap">{formatDateTime(e.ts)}</td>
                  <td>
                    <span className={`log-level log-level--${e.level}`}>{e.level}</span>
                  </td>
                  <td>{e.scope}</td>
                  <td>{e.event}</td>
                  <td className="log-detail">{detail(e)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="small muted" style={{ marginTop: 14 }}>
        Stored as JSONL at <code className="mono">/app/logs/app.jsonl</code> inside the backend container (the{" "}
        <code className="mono">logdata</code> volume).
      </p>
    </Shell>
  );
}
