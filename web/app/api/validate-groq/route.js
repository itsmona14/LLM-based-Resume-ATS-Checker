import { NextResponse } from "next/server";

const MODEL_INFO = {
  "llama-3.3-70b-versatile":  { name: "Llama 3.3 70B Versatile",  context: "128K", description: "Most capable free-tier model, best for complex analysis" },
  "llama-3.1-8b-instant":     { name: "Llama 3.1 8B Instant",     context: "128K", description: "Ultra-fast responses with large context window" },
  "llama3-70b-8192":          { name: "Llama 3 70B",               context: "8K",   description: "High accuracy reasoning and instruction following" },
  "llama3-8b-8192":           { name: "Llama 3 8B",                context: "8K",   description: "Lightweight and efficient for quick checks" },
  "mixtral-8x7b-32768":       { name: "Mixtral 8x7B",              context: "32K",  description: "Mixture-of-experts, strong multilingual support" },
  "gemma2-9b-it":             { name: "Gemma 2 9B",                context: "8K",   description: "Google's compact instruction-tuned model" },
  "gemma-7b-it":              { name: "Gemma 7B",                  context: "8K",   description: "Google's efficient open model" },
  "llama-3.1-70b-versatile":  { name: "Llama 3.1 70B Versatile",  context: "128K", description: "Powerful reasoning with extended context window" },
};

const SKIP_PATTERNS = ["whisper", "tts", "clip", "guard", "vision"];

const MODEL_ORDER = [
  "llama-3.3-70b-versatile",
  "llama-3.1-70b-versatile",
  "llama3-70b-8192",
  "mixtral-8x7b-32768",
  "llama-3.1-8b-instant",
  "llama3-8b-8192",
  "gemma2-9b-it",
  "gemma-7b-it",
];

function isTextModel(id) {
  const lower = id.toLowerCase();
  return !SKIP_PATTERNS.some((p) => lower.includes(p));
}

function formatModel(id) {
  const info = MODEL_INFO[id];
  if (info) return { id, ...info };

  // Auto-format unknown model IDs into a readable name
  const name = id
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return { id, name, context: "8K", description: "Available on your Groq account" };
}

export async function POST(request) {
  try {
    const { apiKey } = await request.json();

    if (!apiKey?.trim()) {
      return NextResponse.json({ error: "API key is required." }, { status: 400 });
    }

    const groqRes = await fetch("https://api.groq.com/openai/v1/models", {
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        "Content-Type": "application/json",
      },
    });

    if (!groqRes.ok) {
      let errorMsg = "Invalid API key. Please check and try again.";
      try {
        const errData = await groqRes.json();
        if (errData?.error?.message) errorMsg = errData.error.message;
      } catch {}
      return NextResponse.json({ error: errorMsg }, { status: 401 });
    }

    const data     = await groqRes.json();
    const allModels = (data.data ?? []).filter((m) => isTextModel(m.id));

    // Sort by preferred order, alphabetically for anything else
    allModels.sort((a, b) => {
      const ai = MODEL_ORDER.indexOf(a.id);
      const bi = MODEL_ORDER.indexOf(b.id);
      if (ai !== -1 && bi !== -1) return ai - bi;
      if (ai !== -1) return -1;
      if (bi !== -1) return 1;
      return a.id.localeCompare(b.id);
    });

    const models = allModels.map((m) => formatModel(m.id));

    return NextResponse.json({ success: true, models });
  } catch (err) {
    console.error("validate-groq error:", err);
    return NextResponse.json(
      { error: "Failed to reach Groq API. Please try again." },
      { status: 500 }
    );
  }
}
