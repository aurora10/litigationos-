"use client";

import { useState } from "react";
import { api, type Deadline, type Issue, type Party, type TimelineEvent } from "@/lib/api";
import { dueLabel, formatDate, initials, prettyLabel } from "@/lib/format";
import { useToast } from "@/components/toast";
import { Button, Card, CardHead, StatusBadge } from "@/components/ui";
import { AlertTriangle, Plus } from "@/components/icons";

type Reload = (part: "parties" | "timeline" | "deadlines" | "issues") => Promise<void> | void;

// Must match the CHECK constraint on parties.role in the database.
const ROLE_OPTIONS = ["PLAINTIFF", "DEFENDANT", "LANDLORD", "TENANT", "LAWYER", "COURT", "WITNESS", "OTHER"] as const;

function EmptyHint({ text }: { text: string }) {
  return <p className="small muted" style={{ margin: "0 20px 16px" }}>{text}</p>;
}

export default function CaseFilePanel({
  caseId,
  parties,
  timeline,
  deadlines,
  issues,
  reload,
}: {
  caseId: string;
  parties: Party[];
  timeline: TimelineEvent[];
  deadlines: Deadline[];
  issues: Issue[];
  reload: Reload;
}) {
  const { toast } = useToast();

  const [partyForm, setPartyForm] = useState({ name: "", role: "OTHER", email: "" });
  const [addingParty, setAddingParty] = useState(false);

  const [deadlineForm, setDeadlineForm] = useState({ due_date: "", description: "" });
  const [addingDeadline, setAddingDeadline] = useState(false);
  const [busyDeadline, setBusyDeadline] = useState<string | null>(null);

  const [eventForm, setEventForm] = useState({ event_date: "", title: "", description: "" });
  const [addingEvent, setAddingEvent] = useState(false);

  async function addParty(e: React.FormEvent) {
    e.preventDefault();
    if (!partyForm.name.trim()) {
      toast("A party needs a name.", "error");
      return;
    }
    setAddingParty(true);
    try {
      await api(`/api/cases/${caseId}/parties`, {
        json: {
          name: partyForm.name.trim(),
          role: partyForm.role,
          email: partyForm.email.trim() || null,
        },
      });
      setPartyForm({ name: "", role: "OTHER", email: "" });
      toast("Party added.", "success");
      await reload("parties");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not add the party.", "error");
    } finally {
      setAddingParty(false);
    }
  }

  async function addDeadline(e: React.FormEvent) {
    e.preventDefault();
    if (!deadlineForm.due_date) {
      toast("Pick a due date.", "error");
      return;
    }
    setAddingDeadline(true);
    try {
      await api(`/api/cases/${caseId}/deadlines`, {
        json: { due_date: deadlineForm.due_date, description: deadlineForm.description.trim() },
      });
      setDeadlineForm({ due_date: "", description: "" });
      toast("Deadline added.", "success");
      await reload("deadlines");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not add the deadline.", "error");
    } finally {
      setAddingDeadline(false);
    }
  }

  async function setDeadlineStatus(id: string, status: string) {
    setBusyDeadline(id);
    try {
      await api(`/api/deadlines/${id}`, { method: "PATCH", json: { status } });
      toast(status === "APPROVED" ? "Deadline approved." : "Deadline completed.", "success");
      await reload("deadlines");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update the deadline.", "error");
    } finally {
      setBusyDeadline(null);
    }
  }

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventForm.event_date || !eventForm.title.trim()) {
      toast("A timeline entry needs a date and a title.", "error");
      return;
    }
    setAddingEvent(true);
    try {
      await api(`/api/cases/${caseId}/timeline`, {
        json: {
          event_date: eventForm.event_date,
          title: eventForm.title.trim(),
          description: eventForm.description.trim() || null,
        },
      });
      setEventForm({ event_date: "", title: "", description: "" });
      toast("Timeline entry added.", "success");
      await reload("timeline");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not add the event.", "error");
    } finally {
      setAddingEvent(false);
    }
  }

  return (
    <div className="split">
      <div className="stack">
        <Card flush>
          <CardHead title="Parties" sub={`${parties.length} involved`} />
          {parties.length === 0 ? (
            <EmptyHint text="No parties yet. Add the client, the opponent and their counsel." />
          ) : (
            <div className="list">
              {parties.map((p) => (
                <div className="list-row" key={p.id}>
                  <span className="user__avatar" style={{ color: "var(--accent-text)", background: "var(--accent-soft)", borderColor: "transparent" }}>
                    {initials(p.name)}
                  </span>
                  <div className="list-row__main">
                    <div className="list-row__title">{p.name}</div>
                    <div className="list-row__meta">{[p.email, p.phone].filter(Boolean).join(" · ") || "no contact details"}</div>
                  </div>
                  <span className="badge badge--outline">{prettyLabel(p.role)}</span>
                </div>
              ))}
            </div>
          )}
          <form className="card__body row" style={{ gap: 8, alignItems: "flex-end", flexWrap: "wrap" }} onSubmit={addParty}>
            <div className="grow" style={{ minWidth: 150 }}>
              <label className="field__label" htmlFor="party-name">Name</label>
              <input
                id="party-name"
                className="input"
                value={partyForm.name}
                onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })}
                placeholder="Els De Vries"
              />
            </div>
            <div style={{ width: 170 }}>
              <label className="field__label" htmlFor="party-role">Role</label>
              <select
                id="party-role"
                className="select"
                value={partyForm.role}
                onChange={(e) => setPartyForm({ ...partyForm, role: e.target.value })}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>{prettyLabel(r)}</option>
                ))}
              </select>
            </div>
            <div className="grow" style={{ minWidth: 160 }}>
              <label className="field__label" htmlFor="party-email">Email (optional)</label>
              <input
                id="party-email"
                className="input"
                type="email"
                value={partyForm.email}
                onChange={(e) => setPartyForm({ ...partyForm, email: e.target.value })}
                placeholder="name@example.be"
              />
            </div>
            <Button type="submit" size="sm" loading={addingParty}>
              <Plus size={14} /> Add
            </Button>
          </form>
        </Card>

        <Card flush>
          <CardHead title="Timeline" sub={`${timeline.length} event${timeline.length === 1 ? "" : "s"}`} />
          <div className="card__body">
            {timeline.length === 0 ? (
              <p className="small muted">Nothing on the timeline yet. Add the first event below.</p>
            ) : (
              <div className="timeline">
                {timeline.map((ev) => (
                  <div className="tl-item" key={ev.id}>
                    <span
                      className={`tl-dot ${
                        ev.verification_status === "VERIFIED" ? "tl-dot--verified" : "tl-dot--proposed"
                      }`}
                    />
                    <div className="tl-date">{formatDate(ev.event_date)}</div>
                    <div className="tl-title">{ev.title}</div>
                    {ev.description && <div className="tl-desc">{ev.description}</div>}
                    <div className="row" style={{ marginTop: 4, gap: 6 }}>
                      <StatusBadge status={ev.verification_status} />
                      {ev.sources.length > 0 && (
                        <span className="small muted">
                          {ev.sources.length} source{ev.sources.length === 1 ? "" : "s"} linked
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <form className="stack" style={{ gap: 8, marginTop: 16 }} onSubmit={addEvent}>
              <div className="row" style={{ gap: 8, alignItems: "flex-end" }}>
                <div style={{ width: 170 }}>
                  <label className="field__label" htmlFor="event-date">Date</label>
                  <input
                    id="event-date"
                    className="input"
                    type="date"
                    value={eventForm.event_date}
                    onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                  />
                </div>
                <div className="grow">
                  <label className="field__label" htmlFor="event-title">What happened</label>
                  <input
                    id="event-title"
                    className="input"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                    placeholder="Exit inspection carried out"
                  />
                </div>
                <Button type="submit" size="sm" loading={addingEvent}>
                  <Plus size={14} /> Add
                </Button>
              </div>
            </form>
          </div>
        </Card>
      </div>

      <div className="stack">
        <Card flush>
          <CardHead title="Deadlines" sub={`${deadlines.length} tracked`} />
          {deadlines.length === 0 ? (
            <EmptyHint text="No deadlines. Add the court date or the response period." />
          ) : (
            <div className="list">
              {deadlines.map((d) => {
                const due = dueLabel(d.due_date);
                return (
                  <div className="list-row" key={d.id}>
                    <div className="list-row__main">
                      <div className="list-row__title">{d.description || "Deadline"}</div>
                      <div className="row" style={{ gap: 6, marginTop: 3 }}>
                        <span className={`badge badge--${due.tone === "danger" ? "danger" : due.tone === "warn" ? "warn" : "ok"}`}>
                          {due.text}
                        </span>
                        <StatusBadge status={d.status} />
                      </div>
                    </div>
                    {d.status === "PROPOSED" && (
                      <Button size="sm" loading={busyDeadline === d.id} onClick={() => setDeadlineStatus(d.id, "APPROVED")}>
                        Approve
                      </Button>
                    )}
                    {d.status === "APPROVED" && (
                      <Button size="sm" loading={busyDeadline === d.id} onClick={() => setDeadlineStatus(d.id, "COMPLETED")}>
                        Complete
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <form className="card__body row" style={{ gap: 8, alignItems: "flex-end", flexWrap: "wrap" }} onSubmit={addDeadline}>
            <div style={{ width: 160 }}>
              <label className="field__label" htmlFor="deadline-date">Due date</label>
              <input
                id="deadline-date"
                className="input"
                type="date"
                value={deadlineForm.due_date}
                onChange={(e) => setDeadlineForm({ ...deadlineForm, due_date: e.target.value })}
              />
            </div>
            <div className="grow" style={{ minWidth: 140 }}>
              <label className="field__label" htmlFor="deadline-desc">Description</label>
              <input
                id="deadline-desc"
                className="input"
                value={deadlineForm.description}
                onChange={(e) => setDeadlineForm({ ...deadlineForm, description: e.target.value })}
                placeholder="Respond to the summons"
              />
            </div>
            <Button type="submit" size="sm" loading={addingDeadline}>
              <Plus size={14} /> Add
            </Button>
          </form>
        </Card>

        <Card flush>
          <CardHead title="Issues" sub={`${issues.length} open question${issues.length === 1 ? "" : "s"}`} />
          {issues.length === 0 ? (
            <EmptyHint text="No issues recorded yet. The agent creates them while it analyzes the case." />
          ) : (
            <div className="list">
              {issues.map((issue) => (
                <div className="list-row" key={issue.id} style={{ alignItems: "flex-start" }}>
                  <div className="list-row__main">
                    <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                      <span className="list-row__title">{issue.title}</span>
                      <StatusBadge status={issue.status} />
                    </div>
                    <div className="small muted" style={{ marginTop: 2 }}>{issue.question}</div>
                    {issue.missing.length > 0 && (
                      <ul className="small" style={{ margin: "8px 0 0", paddingLeft: 18, color: "var(--warn)" }}>
                        {issue.missing.slice(0, 3).map((m) => (
                          <li key={m}>
                            <span className="row" style={{ gap: 6, alignItems: "flex-start" }}>
                              <AlertTriangle size={13} style={{ marginTop: 3, flex: "0 0 auto" }} />
                              {m}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
