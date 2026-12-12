"use client";

import { useState } from "react";

// ── Score Gauge ────────────────────────────────────────────────────────────

function ScoreGauge({ score }) {
  const r    = 46;
  const circ = 2 * Math.PI * r;
  const arc  = (270 / 360) * circ;          // 270° gauge
  const fill = (score / 100) * arc;

  const color = score >= 70 ? "#10b981" : score >= 50 ? "#f59e0b" : "#ef4444";
  const label = score >= 70 ? "Strong Match" : score >= 50 ? "Moderate Match" : "Weak Match";
  const bg    = score >= 70 ? "#d1fae590" : score >= 50 ? "#fef3c790" : "#fee2e290";

  // rotate(135) starts the arc at ~7:30 o'clock, spans to ~4:30 (gap at bottom)
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <svg width="140" height="140" viewBox="0 0 120 120">
          {/* Background track */}
          <circle
            cx="60" cy="60" r={r}
            fill="none" strokeWidth="10"
            strokeDasharray={`${arc} ${circ}`}
            strokeLinecap="round"
            transform="rotate(135 60 60)"
            className="stroke-slate-200 dark:stroke-slate-700"
          />
          {/* Filled arc */}
          <circle
            cx="60" cy="60" r={r}
            fill="none" stroke={color} strokeWidth="10"
            strokeDasharray={`${fill} ${circ}`}
            strokeLinecap="round"
            transform="rotate(135 60 60)"
            style={{ transition: "stroke-dasharray 1s ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pb-3">
          <span className="text-4xl font-extrabold leading-none" style={{ color }}>{score}</span>
          <span className="text-xs text-slate-400 dark:text-slate-500 mt-1">/ 100</span>
        </div>
      </div>
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold" style={{ color, backgroundColor: bg }}>
        {label}
      </span>
    </div>
  );
}

// ── Skill Badge ────────────────────────────────────────────────────────────

function SkillBadge({ skill, variant }) {
  const styles = variant === "matched"
    ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
    : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800";
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${styles}`}>
      {variant === "matched" ? "✓" : "✕"} {skill}
    </span>
  );
}

// ── Results Section ────────────────────────────────────────────────────────

function ResultsSection({ results }) {
  const { score, matchedSkills = [], missingSkills = [], suggestions = [] } = results;

  return (
    <div className="animate-fade-slide-in space-y-6">
      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          ATS Results
        </span>
        <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
      </div>

      {/* Score Gauge */}
      <div className="flex justify-center py-2">
        <ScoreGauge score={score} />
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* Matched skills */}
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
              Matched Skills
            </span>
            <span className="ml-auto text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {matchedSkills.length}
            </span>
          </div>
          {matchedSkills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {matchedSkills.map((s, i) => <SkillBadge key={i} skill={s} variant="matched" />)}
            </div>
          ) : (
            <p className="text-xs text-slate-400 dark:text-slate-500 italic">No matching skills found.</p>
          )}
        </div>

        {/* Missing skills */}
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </div>
            <span className="text-xs font-semibold text-red-700 dark:text-red-400 uppercase tracking-wide">
              Missing Skills
            </span>
            <span className="ml-auto text-xs font-bold text-red-600 dark:text-red-400">
              {missingSkills.length}
            </span>
          </div>
          {missingSkills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {missingSkills.map((s, i) => <SkillBadge key={i} skill={s} variant="missing" />)}
            </div>
          ) : (
            <p className="text-xs text-slate-400 dark:text-slate-500 italic">All key skills are present!</p>
          )}
        </div>
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/50 dark:bg-indigo-950/20 p-4">
          <div className="flex items-center gap-2 mb-3">
            <svg className="w-4 h-4 text-indigo-500 dark:text-indigo-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 uppercase tracking-wide">
              Suggestions
            </span>
          </div>
          <ul className="space-y-2">
            {suggestions.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="text-indigo-400 dark:text-indigo-500 mt-0.5 flex-shrink-0 font-bold">{i + 1}.</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function RightPanel({ isReady, apiKey, selectedModel, resumeFile }) {
  const [jobDescription, setJobDesc] = useState("");
  const [results, setResults]        = useState(null);
  const [isChecking, setIsChecking]  = useState(false);
  const [checkError, setCheckError]  = useState("");

  const MIN_JD_CHARS = 50;
  const canCheck = isReady && jobDescription.trim().length >= MIN_JD_CHARS && !isChecking;

  async function handleAtsCheck() {
    if (!canCheck) return;
    setIsChecking(true);
    setCheckError("");
    setResults(null);

    try {
      const form = new FormData();
      form.append("resume", resumeFile);
      form.append("jobDescription", jobDescription.trim());
      form.append("apiKey", apiKey);
      form.append("model", selectedModel);

      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
      const res  = await fetch(`${backendUrl}/ats-check`, { method: "POST", body: form });
      const data = await res.json();

      if (res.ok && data.success) {
        setResults(data.results);
      } else {
        setCheckError(data.error ?? data.detail ?? "ATS check failed. Please try again.");
      }
    } catch {
      setCheckError("Network error. Please try again.");
    } finally {
      setIsChecking(false);
    }
  }

  // Status helper text for the disabled button
  function getButtonHint() {
    if (!isReady && !resumeFile) return "Upload your resume on the left to continue";
    if (!isReady) return "Connect your Groq API key on the left to continue";
    if (jobDescription.trim().length < MIN_JD_CHARS)
      return `Add at least ${MIN_JD_CHARS} characters to the job description`;
    return "";
  }
  const hint = getButtonHint();

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col h-full overflow-hidden">

      {/* ── Panel header ── */}
      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-sm flex-shrink-0">
            <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Job Description</span>
        </div>

        {results && (
          <button
            onClick={() => { setResults(null); setCheckError(""); }}
            className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium hover:underline"
          >
            Clear results
          </button>
        )}
      </div>

      {/* ── Scrollable body ── */}
      <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5">

        {/* Job description textarea */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              Paste Job Description
            </label>
            <span className={[
              "text-[11px] font-medium",
              jobDescription.trim().length >= MIN_JD_CHARS
                ? "text-emerald-500"
                : "text-slate-400 dark:text-slate-500",
            ].join(" ")}>
              {jobDescription.trim().length} chars
            </span>
          </div>

          <textarea
            value={jobDescription}
            onChange={(e) => setJobDesc(e.target.value)}
            placeholder="Paste the full job description here, including required skills, responsibilities, and qualifications…"
            rows={10}
            className="w-full px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 dark:focus:border-indigo-500 resize-y leading-relaxed transition-colors"
          />
        </div>

        {/* ── ATS Check Button ── */}
        <div className="space-y-2">
          <button
            onClick={handleAtsCheck}
            disabled={!canCheck}
            className={[
              "w-full py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200",
              "flex items-center justify-center gap-2",
              "focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:ring-offset-1 dark:focus:ring-offset-slate-900",
              canCheck
                ? "bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-md hover:shadow-indigo-200/60 dark:hover:shadow-indigo-900/40 cursor-pointer"
                : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed",
            ].join(" ")}
          >
            {isChecking ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>Analyzing Resume…</span>
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <span>Run ATS Check</span>
              </>
            )}
          </button>

          {/* Hint text when button is disabled */}
          {hint && !isChecking && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center leading-relaxed">
              {hint}
            </p>
          )}
        </div>

        {/* ── Error ── */}
        {checkError && (
          <div className="animate-fade-slide-in rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3.5">
            <div className="flex items-start gap-2.5">
              <svg className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
              </svg>
              <div className="flex-1">
                <p className="text-xs font-semibold text-red-700 dark:text-red-400">Analysis Failed</p>
                <p className="text-xs text-red-600 dark:text-red-500 mt-0.5 leading-relaxed">{checkError}</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Results ── */}
        {results && <ResultsSection results={results} />}

      </div>

      {/* ── Footer ── */}
      <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/20 flex items-center gap-1.5 flex-shrink-0">
        <svg className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          Resume and job description are only processed during the analysis — never stored
        </span>
      </div>
    </div>
  );
}
