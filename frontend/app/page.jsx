"use client";

import { useState } from "react";
import LeftPanel from "@/components/LeftPanel";
import RightPanel from "@/components/RightPanel";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  const [apiKey, setApiKey]           = useState("");
  const [selectedModel, setModel]     = useState("");
  const [resumeFile, setResumeFile]   = useState(null);

  function handleConnect(key, model) {
    setApiKey(key);
    setModel(model);
  }

  function handleDisconnect() {
    setApiKey("");
    setModel("");
    setResumeFile(null);
  }

  const isReady = !!apiKey && !!selectedModel && !!resumeFile;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-200">

      {/* ── Header ── */}
      <header className="sticky top-0 z-50 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-sm">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="9" y1="13" x2="15" y2="13" />
                <line x1="9" y1="17" x2="11" y2="17" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-none">
                Resume ATS Checker
              </h1>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 leading-none hidden sm:block">
                Powered by Groq LLM
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row gap-5 h-full min-h-[calc(100vh-7rem)]">

          {/* Left panel */}
          <aside className="w-full sm:w-80 lg:w-96 flex-shrink-0">
            <LeftPanel
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
              onModelChange={setModel}
              onResumeChange={setResumeFile}
            />
          </aside>

          {/* Right panel */}
          <section className="flex-1 min-h-[500px] sm:min-h-0">
            <RightPanel
              isReady={isReady}
              apiKey={apiKey}
              selectedModel={selectedModel}
              resumeFile={resumeFile}
            />
          </section>

        </div>
      </main>
    </div>
  );
}
