import { useCallback, useEffect, useRef, useState } from "react";
import { api, type AuditEntry, type DocumentRow, type Metrics, type User } from "./lib/api";
import type { ChatMessage, Conversation, View } from "./lib/types";
import { useTheme } from "./lib/useTheme";
import { Landing } from "./views/Landing";
import { Login } from "./views/Login";
import { Onboard } from "./views/Onboard";
import { Chat } from "./views/Chat";
import { Admin } from "./views/Admin";
import { UploadModal } from "./components/UploadModal";
import { Toast } from "./components/Toast";

type AdminTab = "documents" | "audit" | "metrics";

function savedName(email: string): string {
  try {
    return localStorage.getItem("sr_name_" + (email || "")) || "";
  } catch (e) {
    return "";
  }
}

export default function App() {
  const [theme, toggleTheme] = useTheme();

  const [view, setView] = useState<View>("landing");
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [nameInput, setNameInput] = useState("");

  // login
  const [loginEmail, setLoginEmail] = useState("hr-user-2");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // chat
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Record<string, "up" | "down">>({});
  const [sourcesOpen, setSourcesOpen] = useState<Record<string, boolean>>({});
  const [suggestions, setSuggestions] = useState<string[]>([]);

  // admin
  const [adminTab, setAdminTab] = useState<AdminTab>("documents");
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState("");
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reembedding, setReembedding] = useState(false);

  // upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [upDept, setUpDept] = useState("Engineering");
  const [upRole, setUpRole] = useState("All Staff");
  const [upFilename, setUpFilename] = useState("");
  const [upFile, setUpFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [toast, setToast] = useState("");

  const msgRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const seeded = useRef(false);
  const streamTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2400);
  }, []);

  // Example questions are generated from the documents the user can access.
  const loadSuggestions = useCallback(() => {
    api.suggestions().then(setSuggestions).catch(() => {});
  }, []);

  // ---------- session restore ----------
  useEffect(() => {
    let token: string | null = null;
    try {
      token = localStorage.getItem("sr_token");
    } catch (e) {
      /* no storage */
    }
    if (!token) return;
    api
      .me()
      .then((u) => {
        const saved = savedName(u.email);
        if (saved) {
          setUser(u);
          setDisplayName(saved);
          seedConversations();
          loadSuggestions();
          setView("chat");
        } else {
          setUser(u);
          setNameInput((u.name || "").split(" ")[0]);
          setView("onboard");
        }
      })
      .catch(() => {
        /* not authenticated — stay on landing */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // scroll chat to bottom on updates
  useEffect(() => {
    if (view === "chat" && msgRef.current) {
      msgRef.current.scrollTop = msgRef.current.scrollHeight;
    }
  }, [view, conversations, activeConvId, sending]);

  // focus name input entering onboarding
  useEffect(() => {
    if (view === "onboard" && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [view]);

  // ---------- navigation ----------
  const goLanding = () => setView("landing");
  const goLogin = () => {
    setLoginError("");
    setView("login");
  };
  const goChat = () => setView("chat");
  const goAdmin = () => {
    if (!user || user.role !== "Admin") {
      showToast("Admin access required");
      return;
    }
    setView("admin");
    setAdminTab("documents");
    loadDocuments();
  };

  // ---------- auth ----------
  const doLogin = async (e?: { preventDefault?: () => void }) => {
    e?.preventDefault?.();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Enter your email and password.");
      return;
    }
    setLoggingIn(true);
    setLoginError("");
    try {
      const { user: u } = await api.login(loginEmail.trim().toLowerCase(), loginPassword);
      const saved = savedName(u.email);
      // Always present the name step on an explicit sign-in (pre-fill any saved/known name).
      setUser(u);
      setNameInput(saved || (u.name || "").split(" ")[0]);
      setLoggingIn(false);
      setView("onboard");
    } catch (err) {
      setLoggingIn(false);
      setLoginError("Sign-in failed. Please try again.");
    }
  };

  const finishOnboarding = (name: string) => {
    const email = user?.email || "";
    if (name) {
      try {
        localStorage.setItem("sr_name_" + email, name);
      } catch (e) {
        /* no storage */
      }
    }
    seedConversations();
    loadSuggestions();
    setDisplayName(name);
    setView("chat");
  };

  const submitName = (e?: { preventDefault?: () => void }) => {
    e?.preventDefault?.();
    const name = nameInput.trim();
    finishOnboarding(name || (user?.name ? user.name.split(" ")[0] : ""));
  };

  const skipName = () => {
    finishOnboarding(user?.name ? user.name.split(" ")[0] : "");
  };

  const signOut = () => {
    try {
      api.logout();
    } catch (e) {
      /* noop */
    }
    setUser(null);
    setDisplayName("");
    setNameInput("");
    setConversations([]);
    setActiveConvId(null);
    setInput("");
    seeded.current = false;
    setView("landing");
  };

  // ---------- conversations ----------
  const seedConversations = () => {
    if (seeded.current) return;
    seeded.current = true;
    const seeds: Conversation[] = [
      {
        id: "c_seed1",
        title: "PTO carryover policy",
        messages: [
          { id: "u1", role: "user", text: "What's our PTO carryover limit for 2026?" },
          {
            id: "a1",
            role: "assistant",
            done: true,
            blocked: false,
            guardrail: "Passed",
            fullText: "Up to 5 unused days may be carried into the following year [chunk 1]. Any balance above that is forfeited on January 31 [chunk 2].",
            text: "Up to 5 unused days may be carried into the following year [chunk 1]. Any balance above that is forfeited on January 31 [chunk 2].",
            sources: [
              { chunk: 1, document: "Employee_Handbook_2026.pdf", page: 31 },
              { chunk: 2, document: "Employee_Handbook_2026.pdf", page: 32 },
            ],
            chunksUsed: 2,
          },
        ],
      },
      {
        id: "c_seed2",
        title: "Q4 revenue highlights",
        messages: [
          { id: "u2", role: "user", text: "Summarize the Q4 revenue highlights." },
          {
            id: "a2",
            role: "assistant",
            done: true,
            blocked: false,
            guardrail: "Passed",
            fullText: "Q4 revenue reached $48.2M, up 14% year over year [chunk 1]. Gross margin expanded to 71% [chunk 2].",
            text: "Q4 revenue reached $48.2M, up 14% year over year [chunk 1]. Gross margin expanded to 71% [chunk 2].",
            sources: [
              { chunk: 1, document: "Q4_Financial_Report.pdf", page: 4 },
              { chunk: 2, document: "Q4_Financial_Report.pdf", page: 9 },
            ],
            chunksUsed: 2,
          },
        ],
      },
      { id: "c_seed3", title: "Sev-1 escalation steps", messages: [] },
    ];
    const fresh: Conversation = { id: "c_" + Date.now(), title: "New chat", messages: [] };
    // Seeded example chats are illustrative mock data — only for the demo user.
    // Real accounts start with a single empty conversation.
    setConversations(api.isDemo() ? [fresh, ...seeds] : [fresh]);
    setActiveConvId(fresh.id);
  };

  const newConversation = () => {
    const fresh: Conversation = { id: "c_" + Date.now(), title: "New chat", messages: [] };
    setConversations((prev) => [fresh, ...prev]);
    setActiveConvId(fresh.id);
    setInput("");
  };

  const selectConversation = (id: string) => setActiveConvId(id);

  const updateActive = (mutator: (c: Conversation) => Conversation) => {
    setConversations((prev) => prev.map((c) => (c.id === activeConvIdRef.current ? mutator(c) : c)));
  };
  // keep a ref of active id so async streams target the right conversation
  const activeConvIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeConvIdRef.current = activeConvId;
  }, [activeConvId]);

  const updateMessage = (mid: string, patch: Partial<ChatMessage>) => {
    updateActive((c) => ({ ...c, messages: c.messages.map((m) => (m.id === mid ? { ...m, ...patch } : m)) }));
  };

  // ---------- input ----------
  const onComposerKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendQuery();
    }
  };
  const sendExample = (text: string) => {
    setInput(text);
    // send on next tick so state reflects
    setTimeout(() => sendQueryWith(text), 0);
  };

  const streamText = (aid: string, full: string) => {
    const tokens = full.split(/(\s+)/);
    const step = Math.max(2, Math.ceil(tokens.length / 16));
    let i = 0;
    if (streamTimer.current) clearInterval(streamTimer.current);
    streamTimer.current = setInterval(() => {
      i += step;
      if (i >= tokens.length) {
        if (streamTimer.current) clearInterval(streamTimer.current);
        updateMessage(aid, { text: full, done: true });
        setSending(false);
      } else {
        updateMessage(aid, { text: tokens.slice(0, i).join("") });
      }
    }, 55);
  };

  const sendQueryWith = async (raw: string) => {
    const q = raw.trim();
    if (!q || sending) return;
    const uid = "u_" + Date.now();
    const aid = "a_" + (Date.now() + 1);
    updateActive((c) => {
      const title = c.title === "New chat" ? (q.length > 34 ? q.slice(0, 34) + "…" : q) : c.title;
      return {
        ...c,
        title,
        messages: [
          ...c.messages,
          { id: uid, role: "user", text: q },
          { id: aid, role: "assistant", text: "", thinking: true, done: false },
        ],
      };
    });
    setInput("");
    setSending(true);
    if (inputRef.current) inputRef.current.style.height = "auto";

    setTimeout(() => updateMessage(aid, { thinkingLabel2: true }), 350);

    try {
      const res = await api.query({ query: q, conversationId: activeConvIdRef.current });
      updateMessage(aid, {
        thinking: false,
        blocked: res.blocked,
        guardrail: res.guardrail,
        sources: res.sources,
        chunksUsed: res.chunksUsed,
        messageId: res.messageId,
        query: q,
        fullText: res.answer,
        text: res.blocked ? res.answer : "",
      });
      if (res.blocked) {
        updateMessage(aid, { done: true });
        setSending(false);
      } else {
        streamText(aid, res.answer);
      }
    } catch (err) {
      updateMessage(aid, {
        thinking: false,
        error: true,
        done: true,
        blocked: false,
        guardrail: "Passed",
        sources: [],
        fullText: "Something went wrong reaching SentinelRAG. Please try again.",
        text: "Something went wrong reaching SentinelRAG. Please try again.",
      });
      setSending(false);
    }
  };

  const sendQuery = () => sendQueryWith(input);

  const toggleSources = (mid: string) =>
    setSourcesOpen((prev) => ({ ...prev, [mid]: !prev[mid] }));

  const sendFeedback = async (fbKey: string, rating: "up" | "down") => {
    setFeedback((prev) => ({ ...prev, [fbKey]: rating }));
    // The backend records feedback against the query + answer text, so locate
    // the assistant message this thumbs-up/down belongs to.
    let msg: ChatMessage | undefined;
    for (const c of conversations) {
      msg = c.messages.find((m) => (m.messageId || m.id) === fbKey);
      if (msg) break;
    }
    const answer = msg?.fullText ?? msg?.text;
    if (!msg?.query || !answer) {
      // Seeded/demo messages have no backing query — acknowledge without a call.
      showToast(rating === "up" ? "Thanks for the feedback" : "Feedback noted");
      return;
    }
    try {
      await api.feedback({ query: msg.query, answer, helpful: rating === "up" });
      showToast(rating === "up" ? "Thanks for the feedback" : "Feedback noted");
    } catch (e) {
      /* noop */
    }
  };

  // ---------- admin ----------
  const changeAdminTab = (tab: AdminTab) => {
    setAdminTab(tab);
    if (tab === "documents" && !documents.length) loadDocuments();
    if (tab === "audit") loadAudit();
    if (tab === "metrics") loadMetrics();
  };

  async function loadDocuments() {
    setDocsLoading(true);
    setDocsError("");
    try {
      const r = await api.listDocuments();
      setDocuments(r.documents);
      setDocsLoading(false);
    } catch (e) {
      setDocsLoading(false);
      setDocsError("Couldn't load documents.");
    }
  }

  async function loadAudit() {
    setAuditLoading(true);
    try {
      const r = await api.audit();
      setAudit(r.entries);
      setAuditLoading(false);
    } catch (e) {
      setAuditLoading(false);
    }
  }

  async function loadMetrics() {
    setMetricsLoading(true);
    try {
      const m = await api.metrics();
      setMetrics(m);
      setMetricsLoading(false);
    } catch (e) {
      setMetricsLoading(false);
    }
  }

  const openUpload = () => {
    setUploadOpen(true);
    setUpFilename("");
    setUpFile(null);
    setUploadError("");
    setUpDept("Engineering");
    setUpRole("All Staff");
  };
  const closeUpload = () => setUploadOpen(false);
  const pickFile = (file: File) => {
    setUpFile(file);
    setUpFilename(file.name);
    setUploadError("");
  };

  const submitUpload = async () => {
    if (!upFile) {
      setUploadError("Choose a file to upload.");
      return;
    }
    if (!/\.(pdf|docx|txt|md)$/i.test(upFile.name)) {
      setUploadError("Upload a PDF, DOCX, or TXT file.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      await api.uploadDocument(upFile, upDept, upRole);
      setUploading(false);
      setUploadOpen(false);
      showToast("Document uploaded & embedded");
      loadDocuments();
      loadSuggestions();
    } catch (e) {
      setUploading(false);
      setUploadError("Upload failed. Please try again.");
    }
  };

  const deleteDoc = async (id: string) => {
    setDeletingId(id);
    try {
      await api.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setDeletingId(null);
      showToast("Document deleted");
      loadSuggestions();
    } catch (e) {
      setDeletingId(null);
      showToast("Delete failed");
    }
  };

  const reembed = async () => {
    setReembedding(true);
    try {
      await api.reembed();
      showToast("Knowledge base re-embedded");
    } catch (e) {
      showToast("Re-embed failed");
    }
    setReembedding(false);
  };

  const activeConv = conversations.find((c) => c.id === activeConvId) || conversations[0] || { id: "", title: "", messages: [] };
  const isAdmin = user?.role === "Admin";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)", fontFamily: "var(--font-sans)" }}>
      {view === "landing" && (
        <Landing theme={theme} onToggleTheme={toggleTheme} onSignIn={goLogin} />
      )}

      {view === "login" && (
        <Login
          theme={theme}
          onToggleTheme={toggleTheme}
          onBack={goLanding}
          email={loginEmail}
          password={loginPassword}
          onEmail={setLoginEmail}
          onPassword={setLoginPassword}
          error={loginError}
          loggingIn={loggingIn}
          onSubmit={doLogin}
        />
      )}

      {view === "onboard" && (
        <Onboard
          theme={theme}
          onToggleTheme={toggleTheme}
          nameInput={nameInput}
          onName={setNameInput}
          onSubmit={submitName}
          onSkip={skipName}
          inputRef={nameInputRef}
        />
      )}

      {view === "chat" && (
        <Chat
          theme={theme}
          onToggleTheme={toggleTheme}
          user={user}
          isAdmin={!!isAdmin}
          displayName={displayName}
          conversations={conversations}
          activeConvId={activeConvId}
          activeConv={activeConv}
          onSelectConversation={selectConversation}
          onNewConversation={newConversation}
          onGoLanding={goLanding}
          onGoAdmin={goAdmin}
          onSignOut={signOut}
          input={input}
          onInput={setInput}
          onComposerKey={onComposerKey}
          onSend={sendQuery}
          sending={sending}
          onExample={sendExample}
          suggestions={suggestions}
          feedback={feedback}
          sourcesOpen={sourcesOpen}
          onToggleSources={toggleSources}
          onFeedback={sendFeedback}
          msgRef={msgRef}
          inputRef={inputRef}
        />
      )}

      {view === "admin" && (
        <Admin
          theme={theme}
          onToggleTheme={toggleTheme}
          user={user}
          onGoChat={goChat}
          tab={adminTab}
          onChangeTab={changeAdminTab}
          documents={documents}
          docsLoading={docsLoading}
          docsError={docsError}
          onReloadDocs={loadDocuments}
          onOpenUpload={openUpload}
          deletingId={deletingId}
          onDeleteDoc={deleteDoc}
          audit={audit}
          auditLoading={auditLoading}
          metrics={metrics}
          metricsLoading={metricsLoading}
          reembedding={reembedding}
          onReembed={reembed}
        />
      )}

      {uploadOpen && (
        <UploadModal
          filename={upFilename}
          dept={upDept}
          role={upRole}
          onDept={setUpDept}
          onRole={setUpRole}
          onPickFile={pickFile}
          error={uploadError}
          uploading={uploading}
          onClose={closeUpload}
          onSubmit={submitUpload}
        />
      )}

      {toast && <Toast message={toast} />}
    </div>
  );
}
