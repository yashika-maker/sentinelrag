import { useRef, useState } from "react";
import { Stroke } from "../lib/icons";

const DEPT_OPTIONS = ["Engineering", "Finance", "People", "Legal", "Sales", "General"];

// Access role controls who can retrieve the document. Values must match the
// user's Keycloak roles; "All Staff" is the special role visible to everyone.
const ROLE_OPTIONS: { label: string; value: string }[] = [
  { label: "All Staff (everyone)", value: "All Staff" },
  { label: "HR", value: "hr" },
  { label: "Admin", value: "admin" },
  { label: "Finance", value: "finance" },
  { label: "Sales", value: "sales" },
  { label: "Engineering", value: "engineering" },
  { label: "Legal", value: "legal" },
];

const selectStyle: React.CSSProperties = {
  width: "100%",
  fontFamily: "var(--font-sans)",
  fontSize: "14.5px",
  color: "var(--text)",
  background: "var(--surface-2)",
  border: "1px solid var(--border-strong)",
  borderRadius: "11px",
  padding: "11px 13px",
  outline: "none",
  cursor: "pointer",
};

export function UploadModal({
  filename,
  dept,
  role,
  onDept,
  onRole,
  onPickFile,
  error,
  uploading,
  onClose,
  onSubmit,
}: {
  filename: string;
  dept: string;
  role: string;
  onDept: (v: string) => void;
  onRole: (v: string) => void;
  onPickFile: (file: File) => void;
  error: string;
  uploading: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const f = files?.[0];
    if (f) onPickFile(f);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(20,18,16,0.5)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        animation: "sr-fade .18s both",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "460px",
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "20px",
          boxShadow: "var(--shadow-lg)",
          padding: "24px",
          animation: "sr-pop .22s both",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
          <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "22px", letterSpacing: "-0.01em", margin: 0 }}>
            Upload document
          </h3>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              display: "flex",
              width: "32px",
              height: "32px",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "9px",
              border: "1px solid var(--border)",
              background: "var(--surface-2)",
              color: "var(--text-2)",
              cursor: "pointer",
            }}
          >
            <Stroke d={["M18 6 6 18", "M6 6l12 12"]} size={16} sw={2} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          style={{ display: "none" }}
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
          }}
          style={{
            border: "1.5px dashed " + (dragOver ? "var(--accent)" : "var(--border-strong)"),
            borderRadius: "14px",
            padding: "26px",
            textAlign: "center",
            cursor: "pointer",
            background: dragOver ? "var(--accent-soft)" : "var(--surface-2)",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: "var(--accent-soft)",
              color: "var(--accent)",
              marginBottom: "12px",
            }}
          >
            <Stroke d={["M12 15V3m0 0-4 4m4-4 4 4", "M20 17v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2"]} size={22} />
          </div>
          <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)" }}>{filename || "No file selected"}</div>
          <div style={{ fontSize: "12.5px", color: "var(--text-3)", marginTop: "3px" }}>PDF, DOCX or TXT · drag & drop or click to browse</div>
        </div>

        <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "var(--text-2)", marginBottom: "7px" }}>
          Department
        </label>
        <select value={dept} onChange={(e) => onDept(e.target.value)} style={{ ...selectStyle, marginBottom: "16px" }}>
          {DEPT_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>

        <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "var(--text-2)", marginBottom: "7px" }}>
          Access role
        </label>
        <select value={role} onChange={(e) => onRole(e.target.value)} style={{ ...selectStyle, marginBottom: "20px" }}>
          {ROLE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        {error && (
          <div
            style={{
              fontSize: "13px",
              color: "var(--danger-ink)",
              background: "var(--danger-soft)",
              borderRadius: "10px",
              padding: "9px 12px",
              marginBottom: "14px",
            }}
          >
            {error}
          </div>
        )}

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--text-2)",
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              borderRadius: "11px",
              padding: "12px",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={uploading}
            style={{
              flex: 1.4,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--accent-ink)",
              background: "var(--accent)",
              border: "none",
              borderRadius: "11px",
              padding: "12px",
              cursor: uploading ? "default" : "pointer",
            }}
          >
            {uploading ? "Uploading…" : "Upload & embed"}
          </button>
        </div>
      </div>
    </div>
  );
}
