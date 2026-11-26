"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Shell from "@/components/Shell";
import AgentPanel from "@/components/panels/AgentPanel";
import CaseFilePanel from "@/components/panels/CaseFilePanel";
import DocumentsPanel from "@/components/panels/DocumentsPanel";
import LettersPanel from "@/components/panels/LettersPanel";
import {
  api,
  type Deadline,
  type DocumentItem,
  type DraftItem,
  type Issue,
  type LegalCase,
  type Party,
  type TimelineEvent,
} from "@/lib/api";
import { dueLabel, formatDate } from "@/lib/format";
import { Button, EmptyState, ErrorLine, MetaItem, StatusBadge, Tabs } from "@/components/ui";
import {
  ArrowLeft,
  Calendar,
  Clock,
  FileText,
  Folders,
  Mail,
  Scale,
  Sparkles,
  Users,
} from "@/components/icons";

type TabId = "workspace" | "documents" | "letters" | "file";

function settle<T>(result: PromiseSettledResult<T>, set: (v: T) => void) {
  if (result.status === "fulfilled") set(result.value);
}

export default function CaseWorkspace({ params }: { params: { id: string } }) {
  const caseId = params.id;

  const [caseData, setCaseData] = useState<LegalCase | null>(null);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);

  const [tab, setTab] = useState<TabId>("workspace");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const fetchAll = useCallback(async () => {
    const results = await Promise.allSettled([
      api<LegalCase>(`/api/cases/${caseId}`),
      api<DocumentItem[]>(`/api/cases/${caseId}/documents`),
      api<DraftItem[]>(`/api/cases/${caseId}/drafts`),
      api<Party[]>(`/api/cases/${caseId}/parties`),
      api<TimelineEvent[]>(`/api/cases/${caseId}/timeline`),
      api<Deadline[]>(`/api/cases/${caseId}/deadlines`),
      api<Issue[]>(`/api/cases/${caseId}/issues`),
    ]);
    const [c, d, dr, p, t, dl, i] = results;
    if (c.status === "rejected") {
      const err = c.reason as { status?: number; message?: string };
      if (err?.status === 404) setNotFound(true);
      else setError(err?.message ?? "Could not load this case.");
      return;
    }
    setCaseData(c.value);
    settle(d, setDocs);
    settle(dr, setDrafts);
    settle(p, setParties);
    settle(t, setTimeline);
    settle(dl, setDeadlines);
    settle(i, setIssues);
  }, [caseId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const work = fetchAll();
      await work;
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [fetchAll]);

  const reload = useCallback(
    async (part?: "docs" | "drafts" | "parties" | "timeline" | "deadlines" | "issues") => {
      if (!part) {
        await fetchAll();
        return;
      }
      try {
        switch (part) {
          case "docs":
            setDocs(await api<DocumentItem[]>(`/api/cases/${caseId}/documents`));
            break;
          case "drafts":
            setDrafts(await api<DraftItem[]>(`/api/cases/${caseId}/drafts`));
            break;
          case "parties":
            setParties(await api<Party[]>(`/api/cases/${caseId}/parties`));
            break;
          case "timeline":
            setTimeline(await api<TimelineEvent[]>(`/api/cases/${caseId}/timeline`));
            break;
          case "deadlines":
            setDeadlines(await api<Deadline[]>(`/api/cases/${caseId}/deadlines`));
            break;
          case "issues":
            setIssues(await api<Issue[]>(`/api/cases/${caseId}/issues`));
            break;
        }
      } catch {
        /* the caller surfaces errors from the action that triggered the reload */
      }
    },
    [caseId, fetchAll]
  );

  if (loading) {
    return (
      <Shell>
        <div className="stack">
          <div className="skeleton" style={{ width: 220, height: 14 }} />
          <div className="skeleton" style={{ width: 380, height: 30 }} />
          <div className="skeleton" style={{ width: 300, height: 14 }} />
          <div className="skeleton" style={{ width: 340, height: 36, marginTop: 10 }} />
          <div className="skeleton" style={{ height: 380, marginTop: 6, borderRadius: 16 }} />
        </div>
      </Shell>
    );
  }

  if (notFound) {
    return (
      <Shell>
        <EmptyState
          icon={<Folders size={20} />}
          title="Case not found"
          text="It may have been removed, or the link is wrong."
          action={
            <Link href="/">
              <Button>
                <ArrowLeft size={15} /> Back to cases
              </Button>
            </Link>
          }
        />
      </Shell>
    );
  }

  if (!caseData) {
    return (
      <Shell>
        <ErrorLine text={error || "Could not load this case."} />
      </Shell>
    );
  }

  const draftCount = drafts.filter((d) => d.status === "DRAFT" || d.status === "REVIEW").length;
  const openDeadlines = deadlines.filter((d) => d.status === "PROPOSED" || d.status === "APPROVED").length;
  const nextDeadline = deadlines.find((d) => d.status === "PROPOSED" || d.status === "APPROVED");
  const pendingDocs = docs.filter((d) => d.processing_status !== "READY" && d.processing_status !== "FAILED").length;

  return (
    <Shell>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">
          <ArrowLeft size={14} /> Cases
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate" style={{ maxWidth: 320 }}>{caseData.title}</span>
      </nav>

      <header className="page-head">
        <div className="page-head__main">
          <h1 className="case-title">{caseData.title}</h1>
          <div className="meta">
            <MetaItem icon={<StatusBadge status={caseData.status} />}>{null}</MetaItem>
            {caseData.court && (
              <MetaItem icon={<Scale size={14} />}>{caseData.court}</MetaItem>
            )}
            {caseData.case_number && <MetaItem icon={<FileText size={14} />}>No. {caseData.case_number}</MetaItem>}
            {caseData.jurisdiction && <MetaItem icon={<Folders size={14} />}>{caseData.jurisdiction}</MetaItem>}
            <MetaItem icon={<Calendar size={14} />}>Opened {formatDate(caseData.created_at)}</MetaItem>
            {nextDeadline && (
              <MetaItem icon={<Clock size={14} />}>
                Next deadline {dueLabel(nextDeadline.due_date).text.toLowerCase()}
              </MetaItem>
            )}
          </div>
        </div>
        <div className="page-actions">
          <Button onClick={() => setTab("documents")}>
            <FileText size={15} /> Documents
            {docs.length > 0 && <span className="badge badge--outline">{docs.length}</span>}
          </Button>
          <Button variant="primary" onClick={() => setTab("workspace")}>
            <Sparkles size={15} /> Ask the agent
          </Button>
        </div>
      </header>

      {error && (
        <div style={{ marginBottom: 16 }}>
          <ErrorLine text={error} />
        </div>
      )}

      <div className="workspace-tabs">
        <Tabs<TabId>
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "workspace", label: "Workspace" },
            { id: "documents", label: "Documents", count: pendingDocs > 0 ? pendingDocs : undefined },
            { id: "letters", label: "Letters", count: draftCount || undefined },
            { id: "file", label: "Case file", count: openDeadlines || undefined },
          ]}
        />
      </div>

      {tab === "workspace" && <AgentPanel caseId={caseId} />}

      {tab === "documents" && (
        <DocumentsPanel caseId={caseId} docs={docs} onReload={() => reload("docs")} />
      )}

      {tab === "letters" && (
        <LettersPanel caseId={caseId} drafts={drafts} onReload={() => reload("drafts")} />
      )}

      {tab === "file" && (
        <CaseFilePanel
          caseId={caseId}
          parties={parties}
          timeline={timeline}
          deadlines={deadlines}
          issues={issues}
          reload={reload}
        />
      )}

      <footer className="small muted row" style={{ marginTop: 28, gap: 14, flexWrap: "wrap" }}>
        <span className="row" style={{ gap: 6 }}>
          <Users size={14} /> {parties.length} part{parties.length === 1 ? "y" : "ies"}
        </span>
        <span className="row" style={{ gap: 6 }}>
          <FileText size={14} /> {docs.length} document{docs.length === 1 ? "" : "s"}
        </span>
        <span className="row" style={{ gap: 6 }}>
          <Mail size={14} /> {drafts.length} draft{drafts.length === 1 ? "" : "s"}
        </span>
      </footer>
    </Shell>
  );
}
