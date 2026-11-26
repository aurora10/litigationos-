"use client";

import { useEffect, useRef, useState } from "react";
import { api, type AgentTask } from "@/lib/api";
import { useToast } from "@/components/toast";
import { Button, Card, CardHead } from "@/components/ui";
import { Copy, Send, Sparkles } from "@/components/icons";

type Message = { id: number; role: "me" | "agent" | "error"; text: string };

const QUICK_PROMPTS = [
  "What are my strongest arguments?",
  "Which facts are still missing?",
  "What deadlines must I not miss?",
  "Draft a letter to the other party",
];

let messageId = 1;

export default function AgentPanel({ caseId }: { caseId: string }) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [analysisRunning, setAnalysisRunning] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  async function ask(instruction: string) {
    const text = instruction.trim();
    if (!text || pending) return;
    setInput("");
    setMessages((m) => [...m, { id: messageId++, role: "me", text }]);
    setPending(true);
    try {
      const task = await api<AgentTask>("/api/agent/tasks", {
        json: { case_id: caseId, instruction: text },
      });
      const full = await api<AgentTask>(`/api/agent/tasks/${task.id}`);
      const output = full.output ?? "(The agent finished without output.)";
      const failed = full.status === "FAILED" || output.startsWith("LLM call failed");
      setMessages((m) => [...m, { id: messageId++, role: failed ? "error" : "agent", text: output }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { id: messageId++, role: "error", text: err instanceof Error ? err.message : "The agent failed." },
      ]);
    } finally {
      setPending(false);
    }
  }

  async function runAnalysis() {
    if (analysisRunning) return;
    setAnalysisRunning(true);
    try {
      const task = await api<AgentTask>("/api/agent/tasks", {
        json: { case_id: caseId, instruction: "prepare lawyer meeting" },
      });
      const full = await api<AgentTask>(`/api/agent/tasks/${task.id}`);
      setAnalysis(full.output ?? "(The agent finished without output.)");
      toast("Meeting brief generated.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not generate the brief.", "error");
    } finally {
      setAnalysisRunning(false);
    }
  }

  async function copyBrief() {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(analysis);
      toast("Brief copied to clipboard.", "success");
    } catch {
      toast("Could not access the clipboard.", "error");
    }
  }

  return (
    <div className="split">
      <Card className="chat" flush>
        <CardHead
          icon={
            <span className="stat__icon" style={{ width: 30, height: 30 }}>
              <Sparkles size={16} />
            </span>
          }
          title="Ask the agent"
          sub="It reads this case's documents, issues and deadlines before answering."
        />
        <div className="chat__scroll" ref={scrollRef} role="log" aria-live="polite">
          {messages.length === 0 && !pending ? (
            <div style={{ margin: "auto 0", textAlign: "center", padding: "30px 10px" }}>
              <div
                className="empty__icon"
                style={{ margin: "0 auto 10px" }}
                aria-hidden="true"
              >
                <Sparkles size={20} />
              </div>
              <div className="empty__title">Describe what you need</div>
              <p className="empty__text" style={{ margin: "6px auto 0" }}>
                Ask a question, request a letter, or run a lawyer-meeting brief on the right.
              </p>
            </div>
          ) : (
            <>
              {messages.map((m) => (
                <div key={m.id} className={`msg msg--${m.role === "me" ? "me" : m.role === "error" ? "error" : "agent"}`}>
                  <span className="msg__role">
                    {m.role === "me" ? "You" : m.role === "error" ? "Error" : "Agent"}
                  </span>
                  <div className="msg__text">{m.text}</div>
                </div>
              ))}
              {pending && (
                <div className="msg msg--agent">
                  <span className="msg__role">Agent</span>
                  <div className="msg__text row" style={{ gap: 8 }}>
                    <span className="typing" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="muted small">Reading the case and evidence…</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="chat__composer">
          <div className="prompts">
            {QUICK_PROMPTS.map((p) => (
              <button key={p} type="button" className="prompt-chip" onClick={() => ask(p)} disabled={pending}>
                {p}
              </button>
            ))}
          </div>
          <label htmlFor="agent-input" className="field__label">
            Message
          </label>
          <textarea
            id="agent-input"
            className="textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") ask(input);
            }}
            placeholder="Mijn verhuurder weigert de waarborg terug te betalen…"
            disabled={pending}
          />
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="small muted">
              <kbd className="mono">⌘/Ctrl</kbd> + <kbd className="mono">Enter</kbd> to send
            </span>
            <Button variant="primary" onClick={() => ask(input)} disabled={!input.trim()} loading={pending}>
              <Send size={15} /> Ask
            </Button>
          </div>
        </div>
      </Card>

      <div className="paper">
        <div className="paper__head">
          <div className="row">
            <span className="card__title">Lawyer-meeting brief</span>
          </div>
          <div className="row">
            <Button size="sm" variant="ghost" onClick={copyBrief} disabled={!analysis}>
              <Copy size={14} /> Copy
            </Button>
            <Button size="sm" onClick={runAnalysis} loading={analysisRunning}>
              {analysis ? "Regenerate" : "Generate"}
            </Button>
          </div>
        </div>
        {analysisRunning ? (
          <div className="paper__placeholder">
            <span className="spinner" style={{ marginRight: 8 }} />
            Building the brief from this case…
          </div>
        ) : analysis ? (
          <div className="paper__body">{analysis}</div>
        ) : (
          <div className="paper__placeholder">
            Produce a structured brief: facts, strong and weak points, missing evidence, next steps — every claim
            tied to a document.
          </div>
        )}
      </div>
    </div>
  );
}
