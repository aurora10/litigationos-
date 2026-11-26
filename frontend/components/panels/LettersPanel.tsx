"use client";

import { useState } from "react";
import { api, type DraftItem } from "@/lib/api";
import { formatDateTime, prettyLabel } from "@/lib/format";
import { useToast } from "@/components/toast";
import { Button, Card, CardHead, Dialog, EmptyState, Field, StatusBadge } from "@/components/ui";
import { Mail, Send, Sparkles } from "@/components/icons";

const KINDS = ["LETTER", "EMAIL", "BRIEFING", "HEARING_PREP"];

const approvalKey = (draftId: string) => `litos_approval:${draftId}`;

function approvalIdFor(draftId: string): string | null {
  try {
    return window.localStorage.getItem(approvalKey(draftId));
  } catch {
    return null;
  }
}

function rememberApproval(draftId: string, approvalId: string) {
  try {
    window.localStorage.setItem(approvalKey(draftId), approvalId);
  } catch {
    /* storage unavailable — approval still works for this session */
  }
}

export default function LettersPanel({
  caseId,
  drafts,
  onReload,
}: {
  caseId: string;
  drafts: DraftItem[];
  onReload: () => Promise<void> | void;
}) {
  const { toast } = useToast();

  const [instruction, setInstruction] = useState("");
  const [kind, setKind] = useState("LETTER");
  const [generating, setGenerating] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const [requestFor, setRequestFor] = useState<DraftItem | null>(null);
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sendFor, setSendFor] = useState<DraftItem | null>(null);
  const [sending, setSending] = useState(false);

  async function generate() {
    if (!instruction.trim() || generating) return;
    setGenerating(true);
    try {
      await api<DraftItem>(`/api/cases/${caseId}/drafts`, {
        json: { kind, instruction: instruction.trim() },
      });
      setInstruction("");
      toast("Draft generated. Review it before anything is sent.", "success");
      await onReload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not generate the draft.", "error");
    } finally {
      setGenerating(false);
    }
  }

  async function requestApproval() {
    if (!requestFor) return;
    if (!to.trim()) {
      toast("Add the recipient's email address.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api<{ approval_id: string; status: string }>(
        `/api/drafts/${requestFor.id}/submit?to=${encodeURIComponent(to.trim())}&subject=${encodeURIComponent(
          subject.trim()
        )}`,
        { method: "POST" }
      );
      rememberApproval(requestFor.id, res.approval_id);
      setRequestFor(null);
      setTo("");
      setSubject("");
      toast("Submitted for approval. Nothing leaves until you approve it.", "success");
      await onReload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not submit the draft.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function decide(draft: DraftItem, approve: boolean) {
    const approvalId = approvalIdFor(draft.id);
    if (!approvalId) {
      toast("This approval was created in an earlier session — decide it in the API reference (/docs).", "error");
      return;
    }
    setBusy(draft.id);
    try {
      await api(`/api/approvals/${approvalId}/${approve ? "approve" : "reject"}`, { method: "POST" });
      toast(approve ? "Approved. It is ready to send." : "Rejected. Nothing will be sent.", "success");
      await onReload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not record the decision.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function executeSend() {
    if (!sendFor) return;
    const approvalId = approvalIdFor(sendFor.id);
    if (!approvalId) {
      setSendFor(null);
      return;
    }
    setSending(true);
    try {
      await api(`/api/approvals/${approvalId}/execute`, { method: "POST" });
      toast("Recorded as outgoing communication.", "success");
      setSendFor(null);
      await onReload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not execute the approval.", "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="stack">
      <Card>
        <CardHead
          title="Generate a draft"
          icon={
            <span className="stat__icon" style={{ width: 30, height: 30 }}>
              <Sparkles size={16} />
            </span>
          }
          sub="The agent writes from this case's documents and issues. You review before anything moves."
        />
        <div className="card__body stack">
          <div className="row" style={{ alignItems: "flex-start" }}>
            <Field label="Instruction" htmlFor="draft-instruction">
              <textarea
                id="draft-instruction"
                className="textarea"
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="Write to the landlord asking for the deposit back, citing the exit inspection…"
              />
            </Field>
          </div>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ width: 190 }}>
              <Field label="Kind" htmlFor="draft-kind">
                <select id="draft-kind" className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {prettyLabel(k)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Button variant="primary" onClick={generate} loading={generating} disabled={!instruction.trim()}>
              <Sparkles size={15} /> Generate draft
            </Button>
          </div>
        </div>
      </Card>

      <Card flush>
        <CardHead title="Drafts" sub={`${drafts.length} draft${drafts.length === 1 ? "" : "s"} · approval is required before sending`} />
        {drafts.length === 0 ? (
          <div className="card__body">
            <EmptyState
              icon={<Mail size={20} />}
              title="No drafts yet"
              text="Generate a letter or email above. Drafts stay here until you approve or reject them."
            />
          </div>
        ) : (
          drafts.map((d) => {
            const open = expanded[d.id];
            const canDecide = d.status === "REVIEW" && approvalIdFor(d.id);
            return (
              <article className="draft" key={d.id}>
                <div className="draft__head">
                  <span className="badge badge--outline">{prettyLabel(d.kind)}</span>
                  <StatusBadge status={d.status} />
                  <span className="small muted grow">{formatDateTime(d.created_at)}</span>
                  <Button size="sm" variant="ghost" onClick={() => setExpanded({ ...expanded, [d.id]: !open })}>
                    {open ? "Hide" : "View"}
                  </Button>
                </div>

                {open && <div className="draft__body">{d.body}</div>}

                <div className="draft-actions">
                  {d.status === "DRAFT" && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setRequestFor(d);
                        setTo("");
                        setSubject("");
                      }}
                    >
                      <Send size={14} /> Request approval
                    </Button>
                  )}
                  {d.status === "REVIEW" && canDecide && (
                    <>
                      <Button size="sm" variant="primary" loading={busy === d.id} onClick={() => decide(d, true)}>
                        Approve
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => decide(d, false)}>
                        Reject
                      </Button>
                      <span className="small muted">Approving moves it to “ready to send”.</span>
                    </>
                  )}
                  {d.status === "REVIEW" && !canDecide && (
                    <span className="small muted">
                      Awaiting decision — this approval was requested in an earlier session.
                    </span>
                  )}
                  {d.status === "APPROVED" && (
                    <>
                      {approvalIdFor(d.id) ? (
                        <Button size="sm" onClick={() => setSendFor(d)}>
                          <Send size={14} /> Send now
                        </Button>
                      ) : (
                        <span className="small muted">Approved earlier — execute it via the API reference (/docs).</span>
                      )}
                    </>
                  )}
                  {d.status === "REJECTED" && <span className="small muted">Rejected — kept for the audit trail.</span>}
                </div>
              </article>
            );
          })
        )}
      </Card>

      <Dialog
        open={requestFor !== null}
        onClose={() => (!submitting ? setRequestFor(null) : undefined)}
        title="Request approval"
        subtitle="Confirm the recipient. Nothing is sent by this step — it only asks you to decide."
        footer={
          <>
            <Button onClick={() => setRequestFor(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={requestApproval} loading={submitting}>
              Submit for approval
            </Button>
          </>
        }
      >
        <Field label="Recipient email" required htmlFor="approval-to">
          <input
            id="approval-to"
            className="input"
            type="email"
            autoFocus
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="advocaat@example.be"
          />
        </Field>
        <Field label="Subject" htmlFor="approval-subject">
          <input
            id="approval-subject"
            className="input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Update dossier"
          />
        </Field>
      </Dialog>

      <Dialog
        open={sendFor !== null}
        onClose={() => (!sending ? setSendFor(null) : undefined)}
        title="Send this draft?"
        subtitle="This executes the approval and records an outgoing communication in the case file."
        footer={
          <>
            <Button onClick={() => setSendFor(null)} disabled={sending}>
              Cancel
            </Button>
            <Button variant="primary" onClick={executeSend} loading={sending} autoFocus>
              <Send size={14} /> Execute send
            </Button>
          </>
        }
      >
        <p className="small muted">
          v1 records the send in the audit trail; hooking up real SMTP runs through n8n. The hard gate — human
          approval — is what this step enforces.
        </p>
      </Dialog>
    </div>
  );
}
