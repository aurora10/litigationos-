"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import Shell from "@/components/Shell";
import { useToast } from "@/components/toast";
import { api, type Dashboard, type LegalCase } from "@/lib/api";
import { dueLabel, formatDate, relativeDay } from "@/lib/format";
import {
  Button,
  Dialog,
  EmptyState,
  ErrorLine,
  Field,
  StatusBadge,
} from "@/components/ui";
import {
  Calendar,
  ChevronRight,
  Clock,
  Folders,
  Inbox,
  Plus,
  Search,
} from "@/components/icons";

type Filter = "ALL" | "OPEN" | "ARCHIVED";

function Stat({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "accent" | "warn" | "ok";
}) {
  return (
    <div className={`stat ${tone ? `stat--${tone}` : ""}`}>
      <span className="stat__icon">{icon}</span>
      <div style={{ minWidth: 0 }}>
        <div className="stat__label">{label}</div>
        <div className="stat__value">{value}</div>
        {hint && <div className="small muted" style={{ marginTop: 1 }}>{hint}</div>}
      </div>
    </div>
  );
}

const EMPTY_FORM = {
  title: "",
  court: "",
  case_number: "",
  jurisdiction: "",
  description: "",
};

export default function CasesPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [cases, setCases] = useState<LegalCase[] | null>(null);
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    try {
      const [casesRes, dashRes] = await Promise.allSettled([
        api<LegalCase[]>("/api/cases"),
        api<Dashboard>("/api/dashboard"),
      ]);
      if (casesRes.status === "rejected") throw casesRes.reason;
      setCases(casesRes.value);
      setDash(dashRes.status === "fulfilled" ? dashRes.value : null);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load cases.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const list = cases ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((c) => {
      if (filter !== "ALL" && c.status !== filter) return false;
      if (!q) return true;
      return [c.title, c.court, c.case_number, c.jurisdiction, c.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [cases, filter, query]);

  const openCount = (cases ?? []).filter((c) => c.status === "OPEN").length;
  const archivedCount = (cases ?? []).filter((c) => c.status === "ARCHIVED").length;
  const nextDeadline = dash?.upcoming_deadlines?.[0];

  async function createCase(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError("Give the case a title so you can recognise it later.");
      return;
    }
    setCreating(true);
    setFormError("");
    try {
      const created = await api<LegalCase>("/api/cases", {
        json: {
          title: form.title.trim(),
          court: form.court.trim() || null,
          case_number: form.case_number.trim() || null,
          jurisdiction: form.jurisdiction.trim() || null,
          description: form.description.trim() || null,
        },
      });
      toast("Case created.", "success");
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      router.push(`/cases/${created.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create the case.");
      setCreating(false);
    }
  }

  return (
    <Shell>
      <header className="page-head">
        <div className="page-head__main">
          <h1 className="page-title">Cases</h1>
          <p className="page-sub">Every dispute you are working on, with its documents, deadlines and drafts.</p>
        </div>
        <div className="page-actions">
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> New case
          </Button>
        </div>
      </header>

      {error && (
        <div style={{ marginBottom: 18 }}>
          <ErrorLine text={error} />
        </div>
      )}

      <div className="stats">
        <Stat icon={<Folders size={17} />} label="Total cases" value={cases?.length ?? "—"} tone="accent" />
        <Stat icon={<Clock size={17} />} label="Open" value={openCount} hint={archivedCount ? `${archivedCount} archived` : undefined} />
        <Stat
          icon={<Inbox size={17} />}
          label="Awaiting review"
          value={dash ? dash.inbox_review_count : "—"}
          hint="Inbox items"
          tone={dash && dash.inbox_review_count > 0 ? "warn" : undefined}
        />
        <Stat
          icon={<Calendar size={17} />}
          label="Next deadline"
          value={nextDeadline ? dueLabel(nextDeadline.due_date).text : "None"}
          hint={nextDeadline?.description ?? "No deadlines scheduled"}
          tone={nextDeadline && dueLabel(nextDeadline.due_date).tone === "danger" ? "warn" : "ok"}
        />
      </div>

      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input
            className="input input--with-icon"
            type="search"
            placeholder="Search cases, courts, case numbers…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search cases"
          />
        </div>
        <div className="chips" role="group" aria-label="Filter by status">
          {(["ALL", "OPEN", "ARCHIVED"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              className={`chip ${filter === f ? "chip--active" : ""}`}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f === "ALL" ? "All" : f === "OPEN" ? "Open" : "Archived"}
            </button>
          ))}
        </div>
      </div>

      {cases === null && !error ? (
        <div className="cases-grid">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton sk-card" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Folders size={20} />}
          title={(cases?.length ?? 0) === 0 ? "No cases yet" : "No cases match that filter"}
          text={
            (cases?.length ?? 0) === 0
              ? "Start with the dispute in front of you. Everything else — documents, deadlines, drafts — hangs off the case."
              : "Try a different search or status filter."
          }
          action={
            (cases?.length ?? 0) === 0 ? (
              <Button variant="primary" onClick={() => setCreateOpen(true)}>
                <Plus size={16} /> Create the first case
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setQuery("");
                  setFilter("ALL");
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <div className="cases-grid">
          {filtered.map((c) => (
            <Link key={c.id} href={`/cases/${c.id}`} className="case-card">
              <div className="case-card__top">
                <span className="case-card__title">{c.title}</span>
                <StatusBadge status={c.status} />
              </div>
              <div className="case-card__meta">
                {c.court && <span>{c.court}</span>}
                {c.case_number && <span className="mono">No. {c.case_number}</span>}
                {c.jurisdiction && <span>{c.jurisdiction}</span>}
              </div>
              {c.description && <p className="small muted">{c.description}</p>}
              <div className="case-card__foot">
                <span>Created {formatDate(c.created_at)}</span>
                <span className="row" style={{ gap: 4 }}>
                  Updated {relativeDay(c.updated_at)}
                  <span className="case-card__chev">
                    <ChevronRight size={15} />
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Dialog
        open={createOpen}
        onClose={() => {
          if (!creating) {
            setCreateOpen(false);
            setFormError("");
          }
        }}
        title="New case"
        subtitle="Create the file, then attach documents and start working."
        footer={
          <>
            <Button onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button variant="primary" onClick={createCase} loading={creating}>
              Create case
            </Button>
          </>
        }
      >
        <Field label="Title" required htmlFor="case-title" hint="e.g. “Deposit dispute — Vrederechter Antwerpen”">
          <input
            id="case-title"
            className="input"
            autoFocus
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Short name for the dispute"
          />
        </Field>
        <div className="row" style={{ alignItems: "flex-start" }}>
          <div className="grow">
            <Field label="Court" htmlFor="case-court">
              <input
                id="case-court"
                className="input"
                value={form.court}
                onChange={(e) => setForm({ ...form, court: e.target.value })}
                placeholder="Vrederechter Antwerpen"
              />
            </Field>
          </div>
          <div className="grow">
            <Field label="Case number" htmlFor="case-nr">
              <input
                id="case-nr"
                className="input"
                value={form.case_number}
                onChange={(e) => setForm({ ...form, case_number: e.target.value })}
                placeholder="Optional"
              />
            </Field>
          </div>
        </div>
        <Field label="Jurisdiction" htmlFor="case-jur" hint="Optional — e.g. Belgium / Antwerp">
          <input
            id="case-jur"
            className="input"
            value={form.jurisdiction}
            onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
            placeholder="Belgium"
          />
        </Field>
        <Field label="What is the dispute about?" htmlFor="case-desc" hint="Plain words are fine — Dutch, French or English.">
          <textarea
            id="case-desc"
            className="textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="The landlord keeps the deposit after the exit inspection…"
          />
        </Field>
        {formError && <ErrorLine text={formError} />}
      </Dialog>
    </Shell>
  );
}
