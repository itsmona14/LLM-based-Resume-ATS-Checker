import { NextResponse } from "next/server";

// Truncate resume/JD to stay within model token limits
const MAX_RESUME_CHARS = 12000;
const MAX_JD_CHARS     = 8000;

function truncate(text, max) {
  return text.length > max ? text.slice(0, max) + "\n[truncated]" : text;
}

// Strip markdown code fences and extract the first JSON object
function parseJson(raw) {
  const stripped = raw.replace(/```json\s*|```\s*/gi, "").trim();
  try {
    return JSON.parse(stripped);
  } catch {
    const match = stripped.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("Could not parse JSON from model response");
  }
}

// ── PDF extraction ─────────────────────────────────────────────────────────
// pdf-parse v2 changed its API: PDFParse is now a class, not a function.
// Pass the buffer via { data: buffer } and call getText() to get the text.
async function extractPdf(buffer) {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });
  const result = await parser.getText();
  return result.text ?? "";
}

// ── DOCX extraction ────────────────────────────────────────────────────────
async function extractDocx(buffer) {
  const mammoth = await import("mammoth");
  const result  = await mammoth.default.extractRawText({ buffer });
  return result.value;
}

// ── Route handler ──────────────────────────────────────────────────────────

export async function POST(request) {
  try {
    const form          = await request.formData();
    const resumeFile    = form.get("resume");
    const jobDescription = form.get("jobDescription");
    const apiKey        = form.get("apiKey");
    const model         = form.get("model");

    // Basic validation
    if (!resumeFile || !jobDescription || !apiKey || !model) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    // Parse resume text
    const fileBuffer = Buffer.from(await resumeFile.arrayBuffer());
    const filename   = resumeFile.name.toLowerCase();
    let resumeText   = "";

    if (filename.endsWith(".pdf")) {
      resumeText = await extractPdf(fileBuffer);
    } else if (filename.endsWith(".docx")) {
      resumeText = await extractDocx(fileBuffer);
    } else {
      return NextResponse.json({ error: "Unsupported file type. Only PDF and DOCX are allowed." }, { status: 400 });
    }

    if (!resumeText.trim()) {
      return NextResponse.json({ error: "Could not extract text from the uploaded file. The file may be image-based or corrupted." }, { status: 422 });
    }

    // Build prompt
    const prompt = `You are an expert ATS (Applicant Tracking System) analyst and career coach.

Analyze the resume against the job description and return a JSON compatibility report.

ANALYSIS RULES:
- score (0-100): keyword match, skills alignment, experience relevance. Be realistic — 70+ means genuinely competitive.
- matchedSkills: specific technical skills, tools, technologies, and certifications found in BOTH documents
- missingSkills: important technical skills, tools, and requirements from the JD that are absent from the resume
- suggestions: 3–5 specific, actionable improvements to increase the ATS score (focus on keywords and content, not generic advice)

RESUME:
---
${truncate(resumeText, MAX_RESUME_CHARS)}
---

JOB DESCRIPTION:
---
${truncate(jobDescription, MAX_JD_CHARS)}
---

Return ONLY the raw JSON object below — no markdown, no code fences, no explanation before or after:
{
  "score": <integer 0-100>,
  "matchedSkills": ["skill1", "skill2"],
  "missingSkills": ["skill1", "skill2"],
  "suggestions": ["suggestion1", "suggestion2"]
}`;

    // Call Groq
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: "You are an ATS analysis engine. Always respond with raw JSON only — no markdown, no code fences, no explanation.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.1,
        max_tokens: 1500,
      }),
    });

    if (!groqRes.ok) {
      let msg = "Groq API error. Please check your API key and selected model.";
      try {
        const err = await groqRes.json();
        if (err?.error?.message) msg = err.error.message;
      } catch {}
      return NextResponse.json({ error: msg }, { status: groqRes.status });
    }

    const groqData = await groqRes.json();
    const content  = groqData.choices?.[0]?.message?.content ?? "";

    // Parse and validate the JSON response
    let results;
    try {
      results = parseJson(content);
    } catch {
      console.error("ats-check: failed to parse model response:", content);
      return NextResponse.json(
        { error: `The model returned an unparseable response. Raw: ${content.slice(0, 200)}` },
        { status: 500 }
      );
    }

    // Normalize — ensure arrays exist and score is 0-100
    results.score        = Math.max(0, Math.min(100, Number(results.score) || 0));
    results.matchedSkills = Array.isArray(results.matchedSkills) ? results.matchedSkills : [];
    results.missingSkills = Array.isArray(results.missingSkills) ? results.missingSkills : [];
    results.suggestions   = Array.isArray(results.suggestions)   ? results.suggestions   : [];

    return NextResponse.json({ success: true, results });
  } catch (err) {
    console.error("ats-check error:", err);
    return NextResponse.json(
      { error: err?.message || "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
