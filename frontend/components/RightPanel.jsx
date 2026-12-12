"use client";

import { useState, useRef, useEffect } from "react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
const MIN_JD_CHARS = 50;

// ── Utilities ─────────────────────────────────────────────────────────────────

function parseJsonFromText(text) {
  const stripped = text.replace(/```json\s*|```\s*/gi, "").trim();
  try { return JSON.parse(stripped); } catch {}
  const match = stripped.match(/\{[\s\S]*\}/);
  if (match) return JSON.parse(match[0]);
  throw new Error("Could not parse response");
}

function extractMsg(data) {
  if (data.error) return data.error;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) return data.detail.map(e => e.msg).join(", ");
  return "An unexpected error occurred.";
}

function clamp(val) { return Math.max(0, Math.min(100, Number(val) || 0)); }

// ── Icons ─────────────────────────────────────────────────────────────────────

function SpinnerIcon({ size = 16 }) {
  return (
    <svg style={{ width: size, height: size }} className="animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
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

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckSmallIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function WandIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 4V2m0 2v2m0-2h-2m2 0h2M3 10l9 9 9-9-9-9-9 9zm9-5v2m0 6v2m-5-5h2m6 0h2" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ── Score Gauge ───────────────────────────────────────────────────────────────

function ScoreGauge({ score }) {
  const r = 46, circ = 2 * Math.PI * r, arc = (270 / 360) * circ;
  const fill = (score / 100) * arc;
  const color = score >= 70 ? "#10b981" : score >= 50 ? "#f59e0b" : "#ef4444";
  const label = score >= 70 ? "Strong Match" : score >= 50 ? "Moderate Match" : "Weak Match";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <svg width="140" height="140" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10"
            strokeDasharray={`${arc} ${circ}`} strokeLinecap="round"
            transform="rotate(135 60 60)" className="stroke-slate-200 dark:stroke-slate-700" />
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10"
            stroke={color} strokeDasharray={`${fill} ${circ}`} strokeLinecap="round"
            transform="rotate(135 60 60)"
            style={{ transition: "stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)" }} />
          <text x="60" y="58" textAnchor="middle" dominantBaseline="middle"
            fill={color} fontSize="22" fontWeight="700">{score}</text>
          <text x="60" y="76" textAnchor="middle" dominantBaseline="middle"
            className="fill-slate-400" fontSize="9" fill="#94a3b8">/100</text>
        </svg>
      </div>
      <span className="text-sm font-semibold" style={{ color }}>{label}</span>
    </div>
  );
}

// ── Section Score Bar ─────────────────────────────────────────────────────────

function SectionBar({ label, score }) {
  const color = score >= 70 ? "bg-emerald-500" : score >= 50 ? "bg-amber-400" : "bg-red-400";
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{score}</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

// ── Skill Badge ───────────────────────────────────────────────────────────────

function SkillBadge({ label, type }) {
  return type === "matched"
    ? <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800">{label}</span>
    : <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-100 dark:border-red-800">{label}</span>;
}

// ── LaTeX Modal ───────────────────────────────────────────────────────────────

function LaTeXModal({ latex, onClose }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(latex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col animate-fade-slide-in"
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">LaTeX Resume</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 uppercase tracking-wide">ATS Optimized</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors">
              {copied ? <><CheckSmallIcon /><span>Copied!</span></> : <><CopyIcon /><span>Copy LaTeX</span></>}
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <XIcon />
            </button>
          </div>
        </div>

        {/* Code */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          <pre className="p-5 text-xs font-mono text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
            {latex}
          </pre>
        </div>

        {/* Footer hint */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex-shrink-0">
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Paste into <a href="https://overleaf.com" target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:underline">Overleaf</a> to compile and download as PDF.
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Analyze Results ───────────────────────────────────────────────────────────

function AnalyzeResults({ results, resumeFile, jobDescription, apiKey, selectedModel }) {
  const [showLatex, setShowLatex] = useState(false);
  const [latex, setLatex] = useState("");
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewriteError, setRewriteError] = useState("");

  async function handleRewrite() {
    setIsRewriting(true);
    setRewriteError("");
    try {
      const form = new FormData();
      form.append("resume", resumeFile);
      form.append("jobDescription", jobDescription);
      form.append("apiKey", apiKey);
      form.append("model", selectedModel);
      const res = await fetch(`${BACKEND_URL}/rewrite-resume`, { method: "POST", body: form });
      const data = await res.json();
      if (res.ok && data.success) {
        setLatex(data.latex);
        setShowLatex(true);
      } else {
        setRewriteError(extractMsg(data));
      }
    } catch {
      setRewriteError("Network error. Please try again.");
    } finally {
      setIsRewriting(false);
    }
  }

  const { score, sectionScores, matchedSkills, missingSkills, suggestions } = results;

  return (
    <div className="space-y-5 animate-fade-slide-in">
      {/* Score row */}
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        <ScoreGauge score={clamp(score)} />
        <div className="flex-1 space-y-3 w-full">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Section Breakdown</p>
          <SectionBar label="Skills"     score={clamp(sectionScores?.skills)} />
          <SectionBar label="Experience" score={clamp(sectionScores?.experience)} />
          <SectionBar label="Education"  score={clamp(sectionScores?.education)} />
          <SectionBar label="Summary"    score={clamp(sectionScores?.summary)} />
        </div>
      </div>

      {/* Skills */}
      {matchedSkills.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Matched Skills</p>
          <div className="flex flex-wrap gap-1.5">{matchedSkills.map(s => <SkillBadge key={s} label={s} type="matched" />)}</div>
        </div>
      )}
      {missingSkills.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Missing Skills</p>
          <div className="flex flex-wrap gap-1.5">{missingSkills.map(s => <SkillBadge key={s} label={s} type="missing" />)}</div>
        </div>
      )}

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Suggestions</p>
          <ul className="space-y-2">
            {suggestions.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center font-semibold flex-shrink-0 text-[10px]">{i + 1}</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* LaTeX rewrite button */}
      <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
        <button onClick={handleRewrite} disabled={isRewriting}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium bg-violet-600 hover:bg-violet-700 active:bg-violet-800 text-white shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed">
          {isRewriting ? <><SpinnerIcon /><span>Rewriting…</span></> : <><WandIcon /><span>Rewrite Resume as LaTeX</span></>}
        </button>
        {rewriteError && <p className="text-xs text-red-500 dark:text-red-400 mt-2 text-center">{rewriteError}</p>}
      </div>

      {showLatex && latex && <LaTeXModal latex={latex} onClose={() => setShowLatex(false)} />}
    </div>
  );
}

// ── Compare Table ─────────────────────────────────────────────────────────────

function CompareTable({ results, labels }) {
  const filled = results.filter(Boolean);
  if (filled.length === 0) return null;

  const scores = results.map(r => r ? clamp(r.score) : -1);
  const maxScore = Math.max(...scores);
  const bestIdx = scores.indexOf(maxScore);
  // Only mark "Best" if it's at least 5 points clear of all others
  const isClear = scores.every((s, i) => i === bestIdx || s < 0 || maxScore - s >= 5);
  const best = isClear ? bestIdx : -1;

  return (
    <div className="animate-fade-slide-in space-y-4">
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
              <th className="text-left px-4 py-3 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Metric</th>
              {results.map((r, i) => (
                <th key={i} className="px-4 py-3 text-center">
                  <span className={`inline-flex items-center gap-1 font-semibold ${best !== -1 && i === best ? "text-indigo-600 dark:text-indigo-400" : "text-slate-600 dark:text-slate-300"}`}>
                    {labels[i]}
                    {best !== -1 && i === best && r && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300">Best</span>}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            <tr>
              <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-medium">ATS Score</td>
              {results.map((r, i) => (
                <td key={i} className="px-4 py-3 text-center">
                  {r ? <span className={`text-sm font-bold ${clamp(r.score) >= 70 ? "text-emerald-600" : clamp(r.score) >= 50 ? "text-amber-500" : "text-red-500"}`}>{clamp(r.score)}</span> : <span className="text-slate-300">—</span>}
                </td>
              ))}
            </tr>
            {["skills", "experience", "education", "summary"].map(key => (
              <tr key={key} className="bg-slate-50/40 dark:bg-slate-800/20">
                <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 capitalize">{key}</td>
                {results.map((r, i) => (
                  <td key={i} className="px-4 py-2.5 text-center">
                    {r ? <span className="text-slate-600 dark:text-slate-300">{clamp(r.sectionScores?.[key])}</span> : <span className="text-slate-300">—</span>}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-medium">Matched Skills</td>
              {results.map((r, i) => (
                <td key={i} className="px-4 py-3 text-center text-emerald-600 dark:text-emerald-400 font-semibold">
                  {r ? r.matchedSkills?.length ?? 0 : <span className="text-slate-300">—</span>}
                </td>
              ))}
            </tr>
            <tr className="bg-slate-50/40 dark:bg-slate-800/20">
              <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 font-medium">Missing Skills</td>
              {results.map((r, i) => (
                <td key={i} className="px-4 py-2.5 text-center text-red-500 dark:text-red-400 font-semibold">
                  {r ? r.missingSkills?.length ?? 0 : <span className="text-slate-300">—</span>}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Per-job missing skills */}
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${results.filter(Boolean).length}, 1fr)` }}>
        {results.map((r, i) => r && (
          <div key={i} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{labels[i]} — missing</p>
            <div className="flex flex-wrap gap-1">{(r.missingSkills ?? []).slice(0, 5).map(s => <SkillBadge key={s} label={s} type="missing" />)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function RightPanel({ isReady, apiKey, selectedModel, resumeFile }) {
  const [mode, setMode] = useState("analyze");

  // Analyze mode
  const [jobDescription, setJobDescription]   = useState("");
  const [results, setResults]                 = useState(null);
  const [streamingText, setStreamingText]     = useState("");
  const [isStreaming, setIsStreaming]          = useState(false);
  const [checkError, setCheckError]           = useState("");
  const streamRef = useRef(null);
  const streamBoxRef = useRef(null);

  // Compare mode
  const [jds, setJds]                       = useState(["", ""]);
  const [activeJd, setActiveJd]             = useState(0);
  const [compareResults, setCompareResults] = useState([]);
  const [compareLabels, setCompareLabels]   = useState([]);
  const [isComparing, setIsComparing]       = useState(false);
  const [compareError, setCompareError]     = useState("");

  // Auto-scroll streaming box
  useEffect(() => {
    if (streamBoxRef.current) streamBoxRef.current.scrollTop = streamBoxRef.current.scrollHeight;
  }, [streamingText]);

  // Reset results when mode changes
  useEffect(() => {
    setResults(null);
    setStreamingText("");
    setCheckError("");
    setCompareResults([]);
    setCompareError("");
  }, [mode]);

  const jdValid = jobDescription.trim().length >= MIN_JD_CHARS;
  const canAnalyze = isReady && jdValid && !isStreaming;
  const canCompare = isReady && jds.filter(j => j.trim().length >= MIN_JD_CHARS).length >= 2 && !isComparing;

  // ── Streaming analyze ──

  async function handleAnalyze() {
    setIsStreaming(true);
    setResults(null);
    setStreamingText("");
    setCheckError("");

    const form = new FormData();
    form.append("resume", resumeFile);
    form.append("jobDescription", jobDescription.trim());
    form.append("apiKey", apiKey);
    form.append("model", selectedModel);

    try {
      const res = await fetch(`${BACKEND_URL}/ats-check/stream`, { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(extractMsg(err));
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          try {
            const event = JSON.parse(payload);
            if (event.type === "chunk") {
              accumulated += event.content;
              setStreamingText(accumulated);
            } else if (event.type === "error") {
              throw new Error(event.message);
            } else if (event.type === "done") {
              break;
            }
          } catch (parseErr) {
            if (parseErr.message !== "Unexpected end of JSON input") throw parseErr;
          }
        }
      }

      const parsed = parseJsonFromText(accumulated);
      parsed.score        = Math.max(0, Math.min(100, Number(parsed.score) || 0));
      parsed.sectionScores = {
        skills:     Math.max(0, Math.min(100, Number(parsed.sectionScores?.skills)     || parsed.score)),
        experience: Math.max(0, Math.min(100, Number(parsed.sectionScores?.experience) || parsed.score)),
        education:  Math.max(0, Math.min(100, Number(parsed.sectionScores?.education)  || parsed.score)),
        summary:    Math.max(0, Math.min(100, Number(parsed.sectionScores?.summary)    || parsed.score)),
      };
      parsed.matchedSkills = Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills : [];
      parsed.missingSkills = Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [];
      parsed.suggestions   = Array.isArray(parsed.suggestions)   ? parsed.suggestions   : [];

      setResults(parsed);
      setStreamingText("");
    } catch (err) {
      setCheckError(err.message || "Analysis failed. Please try again.");
    } finally {
      setIsStreaming(false);
    }
  }

  // ── Compare ──

  async function handleCompare() {
    setIsComparing(true);
    setCompareResults([]);
    setCompareError("");

    const filled = jds.map((j, i) => ({ jd: j.trim(), idx: i })).filter(x => x.jd.length >= MIN_JD_CHARS);

    try {
      const fetches = filled.map(({ jd }) => {
        const form = new FormData();
        form.append("resume", resumeFile);
        form.append("jobDescription", jd);
        form.append("apiKey", apiKey);
        form.append("model", selectedModel);
        return fetch(`${BACKEND_URL}/ats-check`, { method: "POST", body: form })
          .then(r => r.json())
          .then(d => d.results ?? null)
          .catch(() => null);
      });

      const settled = await Promise.all(fetches);
      setCompareResults(settled);
      setCompareLabels(filled.map((_, i) => `Job ${i + 1}`));
    } catch (err) {
      setCompareError(err.message || "Compare failed. Please try again.");
    } finally {
      setIsComparing(false);
    }
  }

  // ── Render ──

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden h-full">

      {/* Header */}
      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-sm">
            <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">ATS Analysis</span>
        </div>

        {/* Mode tabs */}
        <div className="flex gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {["analyze", "compare"].map(m => (
            <button key={m} onClick={() => setMode(m)}
              className={[
                "px-3 py-1 rounded-md text-xs font-medium transition-all capitalize",
                mode === m
                  ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200",
              ].join(" ")}>
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5">

        {/* ── ANALYZE MODE ── */}
        {mode === "analyze" && (
          <>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Job Description</label>
              <textarea
                value={jobDescription}
                onChange={e => { setJobDescription(e.target.value); setResults(null); setStreamingText(""); setCheckError(""); }}
                placeholder="Paste the full job description here…"
                rows={6}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 resize-none transition-colors scrollbar-thin"
              />
              <p className="text-xs text-slate-400 dark:text-slate-500 text-right">{jobDescription.length} chars {!jdValid && jobDescription.length > 0 && <span className="text-amber-500">(min {MIN_JD_CHARS})</span>}</p>
            </div>

            <button onClick={handleAnalyze} disabled={!canAnalyze}
              className={[
                "w-full py-2.5 px-4 rounded-xl font-medium text-sm transition-all flex items-center justify-center gap-2",
                "focus:outline-none focus:ring-2 focus:ring-indigo-500/50",
                canAnalyze
                  ? "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-md cursor-pointer"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed",
              ].join(" ")}>
              {isStreaming ? <><SpinnerIcon /><span>Analyzing…</span></> : <span>Run ATS Check</span>}
            </button>

            {!isReady && (
              <p className="text-xs text-slate-400 dark:text-slate-500 text-center">Connect your Groq API key and upload a resume to get started.</p>
            )}

            {/* Streaming terminal */}
            {isStreaming && streamingText && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 overflow-hidden animate-fade-slide-in">
                <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-800">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
                  <span className="ml-1 text-xs text-slate-500">Analyzing…</span>
                </div>
                <div ref={streamBoxRef} className="p-3 h-32 overflow-y-auto scrollbar-thin">
                  <pre className="text-[11px] text-emerald-400 font-mono leading-relaxed whitespace-pre-wrap break-words">{streamingText}<span className="animate-pulse">▋</span></pre>
                </div>
              </div>
            )}

            {checkError && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3.5 text-xs text-red-600 dark:text-red-400 animate-fade-slide-in">
                {checkError}
              </div>
            )}

            {results && (
              <AnalyzeResults
                results={results}
                resumeFile={resumeFile}
                jobDescription={jobDescription}
                apiKey={apiKey}
                selectedModel={selectedModel}
              />
            )}
          </>
        )}

        {/* ── COMPARE MODE ── */}
        {mode === "compare" && (
          <>
            {/* JD tabs */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Job Descriptions</label>
                {jds.length < 3 && (
                  <button onClick={() => setJds(j => [...j, ""])}
                    className="flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
                    <PlusIcon /> Add Job
                  </button>
                )}
              </div>

              {/* Tab bar */}
              <div className="flex gap-1">
                {jds.map((_, i) => (
                  <div key={i} className="flex items-center gap-0.5">
                    <button onClick={() => setActiveJd(i)}
                      className={[
                        "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                        activeJd === i
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700",
                      ].join(" ")}>
                      Job {i + 1}
                      {jds[i].trim().length >= MIN_JD_CHARS && <span className="ml-1 w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />}
                    </button>
                    {jds.length > 2 && i === jds.length - 1 && (
                      <button onClick={() => { setJds(j => j.filter((_, idx) => idx !== i)); setActiveJd(Math.max(0, i - 1)); }}
                        className="p-1 text-slate-400 hover:text-red-500 transition-colors">
                        <XIcon />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <textarea
                key={activeJd}
                value={jds[activeJd]}
                onChange={e => setJds(j => j.map((v, i) => i === activeJd ? e.target.value : v))}
                placeholder={`Paste Job ${activeJd + 1} description here…`}
                rows={6}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none scrollbar-thin"
              />
              <p className="text-xs text-slate-400 dark:text-slate-500 text-right">
                {jds.filter(j => j.trim().length >= MIN_JD_CHARS).length} / {jds.length} jobs ready
              </p>
            </div>

            <button onClick={handleCompare} disabled={!canCompare}
              className={[
                "w-full py-2.5 px-4 rounded-xl font-medium text-sm transition-all flex items-center justify-center gap-2",
                canCompare
                  ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md cursor-pointer"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed",
              ].join(" ")}>
              {isComparing ? <><SpinnerIcon /><span>Comparing…</span></> : <span>Compare Jobs</span>}
            </button>

            {compareError && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3.5 text-xs text-red-600 dark:text-red-400">
                {compareError}
              </div>
            )}

            {compareResults.length > 0 && (
              <CompareTable results={compareResults} labels={compareLabels} />
            )}
          </>
        )}
      </div>
    </div>
  );
}
