"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, type DocumentItem } from "@/lib/api";
import { formatDate, toneFor } from "@/lib/format";
import { useToast } from "@/components/toast";
import { Button, Card, CardHead, EmptyState } from "@/components/ui";
import { FileText, Refresh, Upload } from "@/components/icons";

function mimeLabel(mime: string): string {
  if (!mime) return "file";
  if (mime.includes("pdf")) return "PDF";
  if (mime.startsWith("image/")) return mime.replace("image/", "").toUpperCase();
  if (mime.includes("word")) return "DOCX";
  if (mime.includes("text")) return "TXT";
  return mime.split("/").pop()?.toUpperCase() ?? "file";
}

export default function DocumentsPanel({
  caseId,
  docs,
  onReload,
}: {
  caseId: string;
  docs: DocumentItem[];
  onReload: () => Promise<void> | void;
}) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [uploading, setUploading] = useState(false);

  const processing = docs.some((d) => d.processing_status === "PROCESSING" || d.processing_status === "UPLOADED");

  // While the OCR worker is busy, refresh the list until every document settles.
  useEffect(() => {
    if (!processing) return;
    const id = window.setInterval(() => {
      void onReload();
    }, 3000);
    return () => window.clearInterval(id);
  }, [processing, onReload]);

  const upload = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setUploading(true);
      let ok = 0;
      for (const file of Array.from(files)) {
        const body = new FormData();
        body.append("file", file);
        try {
          await api<DocumentItem>(`/api/cases/${caseId}/documents`, { body });
          ok += 1;
        } catch (err) {
          toast(`${file.name}: ${err instanceof Error ? err.message : "upload failed"}`, "error");
        }
      }
      if (ok > 0) {
        toast(`${ok === 1 ? "Document" : `${ok} documents`} uploaded. OCR starts in the background.`, "success");
        await onReload();
      }
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    },
    [caseId, onReload, toast]
  );

  return (
    <div className="stack">
      <Card flush>
        <CardHead
          title="Add evidence"
          icon={
            <span className="stat__icon" style={{ width: 30, height: 30 }}>
              <Upload size={16} />
            </span>
          }
          sub="PDFs, scans or photos. Originals are stored untouched; OCR runs in the background."
          actions={
            <Button size="sm" variant="ghost" onClick={() => onReload()} disabled={uploading}>
              <Refresh size={14} /> Refresh
            </Button>
          }
        />
        <div className="card__body">
          <div
            className={`dropzone ${over ? "dropzone--over" : ""}`}
            role="button"
            tabIndex={0}
            aria-label="Upload documents"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              upload(e.dataTransfer.files);
            }}
          >
            {uploading ? <span className="spinner spinner--lg" /> : <Upload size={22} />}
            <span className="dropzone__title">{uploading ? "Uploading…" : "Drop files here, or click to choose"}</span>
            <span className="small">Multiple files allowed</span>
            <input
              ref={inputRef}
              type="file"
              multiple
              hidden
              onChange={(e) => upload(e.target.files)}
              accept=".pdf,.png,.jpg,.jpeg,.webp,.tif,.tiff,.txt"
            />
          </div>
        </div>
      </Card>

      <Card flush>
        <CardHead
          title="Documents"
          sub={`${docs.length} file${docs.length === 1 ? "" : "s"} in this case`}
        />
        {docs.length === 0 ? (
          <div className="card__body">
            <EmptyState
              icon={<FileText size={20} />}
              title="No documents yet"
              text="Upload the lease, the inspection report, photos and any correspondence. Everything you add becomes searchable evidence."
            />
          </div>
        ) : (
          <div className="doclist">
            {docs.map((d) => (
              <div className="docrow" key={d.id}>
                <span className="docrow__icon">
                  <FileText size={17} />
                </span>
                <div className="grow">
                  <div className="docrow__name">{d.filename}</div>
                  <div className="docrow__meta">
                    {mimeLabel(d.mime_type)} · uploaded {formatDate(d.upload_date)}
                  </div>
                </div>
                {d.processing_status === "PROCESSING" && (
                  <span className="row small muted">
                    <span className="spinner" aria-hidden="true" />
                    OCR…
                  </span>
                )}
                <span className={`badge badge--${toneFor(d.processing_status)}`}>
                  {d.processing_status.replaceAll("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
