"use client";

import { useState, useRef } from "react";

// ── Helpers ────────────────────────────────────────────────────────────────

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const VALID_EXTS = [".pdf", ".docx"];

function formatSize(bytes) {
  if (bytes < 1024)             return bytes + " B";
  if (bytes < 1024 * 1024)     return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// ── Icons ──────────────────────────────────────────────────────────────────

function EyeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function XCircleIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function PlugIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18M9 3v4M15 3v4M3 9h4M3 15h4" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function FileIcon({ ext }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ── Component ──────────────────────────────────────────────────────────────

export default function LeftPanel({ onConnect, onDisconnect, onModelChange, onResumeChange }) {
  // API connection state
  const [apiKey, setApiKey]       = useState("");
  const [showKey, setShowKey]     = useState(false);
  const [status, setStatus]       = useState("idle"); // idle | loading | success | error
  const [models, setModels]       = useState([]);
  const [selectedModel, setSelected] = useState("");
  const [errorMsg, setErrorMsg]   = useState("");

  // File upload state
  const [resumeFile, setResumeFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError]   = useState("");
  const fileInputRef = useRef(null);

  const isConnected = status === "success";

  // ── API connection ────────────────────────────────────────────────────────

  async function handleCreateClient() {
    if (status === "loading") return;
    if (!apiKey.trim()) {
      setErrorMsg("Please enter your Groq API key first.");
      setStatus("error");
      return;
    }
    setStatus("loading");
    setErrorMsg("");
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
      const res  = await fetch(`${backendUrl}/validate-groq`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKey.trim() }),
      });
      const data = await res.json();

      function extractMsg(d) {
        if (d.error) return d.error;
        if (typeof d.detail === "string") return d.detail;
        if (Array.isArray(d.detail)) return d.detail.map(e => e.msg).join(", ");
        return "Invalid API key. Please check and try again.";
      }

      if (res.ok && data.success) {
        const firstModel = data.models[0]?.id ?? "";
        setModels(data.models);
        setSelected(firstModel);
        setStatus("success");
        onConnect?.(apiKey.trim(), firstModel);
      } else {
        setErrorMsg(extractMsg(data));
        setStatus("error");
      }
    } catch {
      setErrorMsg("Network error. Please check your connection.");
      setStatus("error");
    }
  }

  function handleDisconnect() {
    setStatus("idle");
    setModels([]);
    setSelected("");
    setErrorMsg("");
    setResumeFile(null);
    setFileError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    onDisconnect?.();
    onResumeChange?.(null);
  }

  function handleRetry() {
    setStatus("idle");
    setErrorMsg("");
  }

  function handleModelChange(e) {
    const m = e.target.value;
    setSelected(m);
    onModelChange?.(m);
  }

  // ── File upload ───────────────────────────────────────────────────────────

  function validateAndSetFile(file) {
    if (!file) return;
    setFileError("");
    const ext = "." + file.name.split(".").pop().toLowerCase();
    if (!VALID_EXTS.includes(ext)) {
      setFileError("Only PDF and DOCX files are supported.");
      return;
    }
    if (file.size > MAX_SIZE) {
      setFileError(`File too large — max 5 MB (yours is ${formatSize(file.size)}).`);
      return;
    }
    setResumeFile(file);
    onResumeChange?.(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    validateAndSetFile(e.dataTransfer.files[0]);
  }

  function handleRemoveFile() {
    setResumeFile(null);
    setFileError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    onResumeChange?.(null);
  }

  const selectedInfo = models.find((m) => m.id === selectedModel);
  const inputBorderClass = isConnected
    ? "border-emerald-300 dark:border-emerald-700 bg-emerald-50/30 dark:bg-emerald-900/10"
    : status === "error"
    ? "border-red-300 dark:border-red-800"
    : "border-slate-200 dark:border-slate-700";

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden">

      {/* ── Panel header ── */}
      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shadow-sm flex-shrink-0">
            <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Configuration
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className={[
            "w-2 h-2 rounded-full transition-colors duration-500",
            isConnected
              ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)]"
              : status === "error"
              ? "bg-red-400"
              : "bg-slate-300 dark:bg-slate-600",
          ].join(" ")} />
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {isConnected ? "Connected" : status === "error" ? "Error" : "Offline"}
          </span>
        </div>
      </div>

      {/* ── Scrollable body ── */}
      <div className="p-5 space-y-5 flex-1 overflow-y-auto scrollbar-thin">

        {/* ── API Key section ── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              Groq API Key
            </label>
            {isConnected && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <CheckIcon /> Verified
              </span>
            )}
          </div>

          <div className="relative">
            <input
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateClient()}
              disabled={isConnected || status === "loading"}
              placeholder="Paste your API key here…"
              className={[
                "w-full px-3.5 py-2.5 pr-10 rounded-xl border text-sm transition-all duration-150",
                "placeholder:text-slate-300 dark:placeholder:text-slate-600",
                "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100",
                "focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 dark:focus:border-indigo-500",
                "disabled:opacity-60 disabled:cursor-not-allowed",
                inputBorderClass,
              ].join(" ")}
            />
            <button
              type="button"
              onClick={() => setShowKey((p) => !p)}
              disabled={isConnected || status === "loading"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label={showKey ? "Hide key" : "Show key"}
            >
              {showKey ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>

          <p className="text-xs text-slate-400 dark:text-slate-500">
            Free key at{" "}
            <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer"
              className="text-indigo-500 dark:text-indigo-400 hover:underline font-medium">
              console.groq.com
            </a>
          </p>
        </div>

        {/* ── Create Client button ── */}
        {!isConnected && (
          <button
            onClick={handleCreateClient}
            disabled={status === "loading"}
            className={[
              "w-full py-2.5 px-4 rounded-xl font-medium text-sm transition-all duration-200",
              "flex items-center justify-center gap-2",
              "focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:ring-offset-1 dark:focus:ring-offset-slate-900",
              status === "loading"
                ? "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-md hover:shadow-indigo-200/60 dark:hover:shadow-indigo-900/40 cursor-pointer",
            ].join(" ")}
          >
            {status === "loading"
              ? <><SpinnerIcon /><span>Connecting…</span></>
              : <><PlugIcon /><span>Create Client</span></>}
          </button>
        )}

        {/* ── Error state ── */}
        {status === "error" && (
          <div className="animate-fade-slide-in rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3.5">
            <div className="flex items-start gap-2.5">
              <span className="text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0"><XCircleIcon /></span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-red-700 dark:text-red-400">Connection Failed</p>
                <p className="text-xs text-red-600 dark:text-red-500 mt-0.5 leading-relaxed">{errorMsg}</p>
              </div>
              <button onClick={handleRetry}
                className="text-xs text-red-500 dark:text-red-400 hover:text-red-700 font-semibold flex-shrink-0 hover:underline">
                Retry
              </button>
            </div>
          </div>
        )}

        {/* ── Success: model selector ── */}
        {isConnected && (
          <div className="space-y-5 animate-fade-slide-in">

            {/* Success banner */}
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0 text-white shadow-sm">
                    <CheckIcon />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Connected to Groq</p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-0.5">{models.length} models available</p>
                  </div>
                </div>
                <button onClick={handleDisconnect}
                  className="text-xs text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-200 font-medium hover:underline flex-shrink-0">
                  Disconnect
                </button>
              </div>
            </div>

            {/* Model dropdown */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                Select Model
              </label>
              <div className="relative">
                <select
                  value={selectedModel}
                  onChange={handleModelChange}
                  className="w-full px-3.5 py-2.5 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 appearance-none cursor-pointer transition-colors"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-500">
                  <ChevronDownIcon />
                </div>
              </div>

              {selectedInfo && (
                <div className="px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
                      {selectedInfo.description}
                    </p>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 flex-shrink-0">
                      {selectedInfo.context} ctx
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 font-mono truncate">
                    {selectedInfo.id}
                  </p>
                </div>
              )}
            </div>

            {/* ── Divider ── */}
            <div className="border-t border-slate-100 dark:border-slate-800" />

            {/* ── Resume upload ── */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                Upload Resume
              </label>

              {!resumeFile ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={[
                    "rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all duration-150 select-none",
                    isDragging
                      ? "border-indigo-400 bg-indigo-50/60 dark:bg-indigo-900/20 scale-[1.01]"
                      : "border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-slate-50 dark:hover:bg-slate-800/60",
                  ].join(" ")}
                >
                  <div className={[
                    "flex justify-center mb-2 transition-colors",
                    isDragging ? "text-indigo-500" : "text-slate-400 dark:text-slate-500",
                  ].join(" ")}>
                    <UploadIcon />
                  </div>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {isDragging ? "Drop to upload" : "Drop file here or click to browse"}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    PDF or DOCX · Max 5 MB
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 animate-fade-slide-in">
                  <div className="text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                    <FileIcon />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                      {resumeFile.name}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                      {formatSize(resumeFile.size)}
                    </p>
                  </div>
                  <button
                    onClick={handleRemoveFile}
                    className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors flex-shrink-0"
                    aria-label="Remove file"
                  >
                    <XIcon />
                  </button>
                </div>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => validateAndSetFile(e.target.files?.[0])}
              />

              {/* File error */}
              {fileError && (
                <p className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1">
                  <span>⚠</span> {fileError}
                </p>
              )}
            </div>

          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/20 flex items-center gap-1.5 flex-shrink-0">
        <svg className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          Keys are never stored — only used in memory
        </span>
      </div>
    </div>
  );
}
