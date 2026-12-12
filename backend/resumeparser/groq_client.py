import re
import json
import httpx

MODEL_INFO = {
    "llama-3.3-70b-versatile": {"name": "Llama 3.3 70B Versatile",  "context": "128K", "description": "Most capable free-tier model, best for complex analysis"},
    "llama-3.1-8b-instant":    {"name": "Llama 3.1 8B Instant",     "context": "128K", "description": "Ultra-fast responses with large context window"},
    "llama3-70b-8192":         {"name": "Llama 3 70B",               "context": "8K",   "description": "High accuracy reasoning and instruction following"},
    "llama3-8b-8192":          {"name": "Llama 3 8B",                "context": "8K",   "description": "Lightweight and efficient for quick checks"},
    "mixtral-8x7b-32768":      {"name": "Mixtral 8x7B",              "context": "32K",  "description": "Mixture-of-experts, strong multilingual support"},
    "gemma2-9b-it":            {"name": "Gemma 2 9B",                "context": "8K",   "description": "Google's compact instruction-tuned model"},
    "gemma-7b-it":             {"name": "Gemma 7B",                  "context": "8K",   "description": "Google's efficient open model"},
    "llama-3.1-70b-versatile": {"name": "Llama 3.1 70B Versatile",  "context": "128K", "description": "Powerful reasoning with extended context window"},
}

MODEL_ORDER = [
    "llama-3.3-70b-versatile",
    "llama-3.1-70b-versatile",
    "llama3-70b-8192",
    "mixtral-8x7b-32768",
    "llama-3.1-8b-instant",
    "llama3-8b-8192",
    "gemma2-9b-it",
    "gemma-7b-it",
]

SKIP_PATTERNS = ["whisper", "tts", "clip", "guard", "vision"]
MAX_RESUME_CHARS = 12000
MAX_JD_CHARS = 8000


def _is_text_model(model_id: str) -> bool:
    lower = model_id.lower()
    return not any(p in lower for p in SKIP_PATTERNS)


def _format_model(model_id: str) -> dict:
    info = MODEL_INFO.get(model_id)
    if info:
        return {"id": model_id, **info}
    name = " ".join(w.capitalize() for w in model_id.replace("-", " ").split())
    return {"id": model_id, "name": name, "context": "8K", "description": "Available on your Groq account"}


def _truncate(text: str, max_chars: int) -> str:
    return text[:max_chars] + "\n[truncated]" if len(text) > max_chars else text


def _parse_json(raw: str) -> dict:
    stripped = re.sub(r"```json\s*|```\s*", "", raw, flags=re.IGNORECASE).strip()
    try:
        return json.loads(stripped)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", stripped)
        if match:
            return json.loads(match.group(0))
        raise ValueError(f"Could not parse JSON from model response: {raw[:200]}")


def _normalize_results(results: dict) -> dict:
    results["score"] = max(0, min(100, int(results.get("score", 0))))

    section = results.get("sectionScores", {})
    results["sectionScores"] = {
        "skills":     max(0, min(100, int(section.get("skills",     results["score"])))),
        "experience": max(0, min(100, int(section.get("experience", results["score"])))),
        "education":  max(0, min(100, int(section.get("education",  results["score"])))),
        "summary":    max(0, min(100, int(section.get("summary",    results["score"])))),
    }

    results["matchedSkills"] = results.get("matchedSkills", []) if isinstance(results.get("matchedSkills"), list) else []
    results["missingSkills"] = results.get("missingSkills", []) if isinstance(results.get("missingSkills"), list) else []
    results["suggestions"]   = results.get("suggestions",   []) if isinstance(results.get("suggestions"),   list) else []
    return results


def _build_ats_prompt(resume_text: str, job_description: str) -> str:
    return f"""You are an expert ATS (Applicant Tracking System) analyst and career coach.

Analyze the resume against the job description and return a JSON compatibility report.

ANALYSIS RULES:
- score (0-100): overall ATS compatibility — keyword match, skills, experience relevance. Be realistic — 70+ means genuinely competitive.
- sectionScores.skills (0-100): how well listed skills match JD requirements
- sectionScores.experience (0-100): how relevant work history and achievements are
- sectionScores.education (0-100): how well education background meets JD requirements
- sectionScores.summary (0-100): how well the resume summary/objective aligns with the role
- matchedSkills: specific technical skills, tools, and certifications found in BOTH documents
- missingSkills: important skills and requirements from the JD absent from the resume
- suggestions: 3–5 specific, actionable improvements to increase ATS score

RESUME:
---
{_truncate(resume_text, MAX_RESUME_CHARS)}
---

JOB DESCRIPTION:
---
{_truncate(job_description, MAX_JD_CHARS)}
---

Return ONLY the raw JSON object — no markdown, no code fences, no explanation:
{{
  "score": <integer 0-100>,
  "sectionScores": {{
    "skills": <integer 0-100>,
    "experience": <integer 0-100>,
    "education": <integer 0-100>,
    "summary": <integer 0-100>
  }},
  "matchedSkills": ["skill1", "skill2"],
  "missingSkills": ["skill1", "skill2"],
  "suggestions": ["suggestion1", "suggestion2"]
}}"""


# ── API key validation ─────────────────────────────────────────────────────────

async def validate_api_key(api_key: str) -> dict:
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(
            "https://api.groq.com/openai/v1/models",
            headers={"Authorization": f"Bearer {api_key}"},
        )

    if not resp.is_success:
        error_msg = "Invalid API key. Please check and try again."
        try:
            err = resp.json()
            if err.get("error", {}).get("message"):
                error_msg = err["error"]["message"]
        except Exception:
            pass
        return {"success": False, "error": error_msg}

    all_models = [m for m in resp.json().get("data", []) if _is_text_model(m["id"])]
    all_models.sort(key=lambda m: (
        MODEL_ORDER.index(m["id"]) if m["id"] in MODEL_ORDER else len(MODEL_ORDER),
        m["id"],
    ))
    return {"success": True, "models": [_format_model(m["id"]) for m in all_models]}


# ── Non-streaming ATS check (used for compare mode) ───────────────────────────

async def run_ats_check(resume_text: str, job_description: str, api_key: str, model: str) -> dict:
    prompt = _build_ats_prompt(resume_text, job_description)

    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": "You are an ATS analysis engine. Always respond with raw JSON only — no markdown, no code fences."},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0,
                "max_tokens": 1500,
            },
        )

    if not resp.is_success:
        error_msg = "Groq API error."
        try:
            err = resp.json()
            if err.get("error", {}).get("message"):
                error_msg = err["error"]["message"]
        except Exception:
            pass
        raise ValueError(error_msg)

    content = resp.json()["choices"][0]["message"]["content"]
    results = _parse_json(content)
    return {"success": True, "results": _normalize_results(results)}


# ── Streaming ATS check (used for single analyze mode) ────────────────────────

async def stream_ats_check(resume_text: str, job_description: str, api_key: str, model: str):
    prompt = _build_ats_prompt(resume_text, job_description)

    try:
        async with httpx.AsyncClient(timeout=60) as client:
            async with client.stream(
                "POST",
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": "You are an ATS analysis engine. Always respond with raw JSON only — no markdown, no code fences."},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 1500,
                    "stream": True,
                },
            ) as resp:
                if not resp.is_success:
                    body = await resp.aread()
                    try:
                        err = json.loads(body)
                        msg = err.get("error", {}).get("message", "Groq API error")
                    except Exception:
                        msg = "Groq API error"
                    yield f"data: {json.dumps({'type': 'error', 'message': msg})}\n\n"
                    return

                async for line in resp.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    data = line[6:].strip()
                    if data == "[DONE]":
                        yield f"data: {json.dumps({'type': 'done'})}\n\n"
                        return
                    try:
                        chunk = json.loads(data)
                        content = chunk["choices"][0]["delta"].get("content", "")
                        if content:
                            yield f"data: {json.dumps({'type': 'chunk', 'content': content})}\n\n"
                    except Exception:
                        pass
    except Exception as exc:
        yield f"data: {json.dumps({'type': 'error', 'message': str(exc)})}\n\n"


# ── LaTeX resume rewriter ──────────────────────────────────────────────────────

async def rewrite_resume_latex(resume_text: str, job_description: str, api_key: str, model: str) -> dict:
    prompt = f"""You are an expert resume writer and LaTeX typesetter.

Rewrite the resume in LaTeX format, optimized for the job description.

STRICT ANTI-HALLUCINATION RULES — these override everything else:
1. ONLY include information explicitly present in the resume text below. Do NOT invent, infer, or add any experience, skills, projects, certificates, or achievements.
2. If the resume has no Projects section → omit the Projects section entirely.
3. If the resume has no Certifications section → omit the Certifications section entirely.
4. Never add a project or certificate that is not word-for-word in the resume.
5. Rewrite bullet points to naturally include JD keywords — but only by rephrasing what already exists, never by adding new facts.
6. You may quantify existing achievements using approximate ranges ONLY if numbers are already implied (e.g. "reduced load time" → "reduced load time by ~40%%"). Never invent metrics from scratch.
7. Return ONLY valid LaTeX code starting with \\documentclass — no explanation, no markdown.

LATEX TEMPLATE TO USE:
\\documentclass[11pt,a4paper]{{article}}
\\usepackage[top=0.6in,bottom=0.6in,left=0.75in,right=0.75in]{{geometry}}
\\usepackage{{enumitem}}
\\usepackage{{titlesec}}
\\usepackage{{hyperref}}
\\usepackage{{parskip}}
\\hypersetup{{colorlinks=true,urlcolor=blue}}
\\titleformat{{\\section}}{{\\large\\bfseries\\uppercase}}{{}}{{0em}}{{}}[\\titlerule]
\\titlespacing{{\\section}}{{0pt}}{{8pt}}{{4pt}}
\\setlist[itemize]{{leftmargin=*,topsep=2pt,itemsep=1pt}}
\\pagestyle{{empty}}

\\begin{{document}}
% ---- HEADER ----
\\begin{{center}}
  {{\\LARGE\\bfseries <Full Name from resume>}} \\\\[4pt]
  <email> $\\bullet$ <phone> $\\bullet$ <location> $\\bullet$ \\href{{<linkedin url>}}{{LinkedIn}}
\\end{{center}}

% ---- SUMMARY (only if present in resume) ----
\\section{{Summary}}
<rewritten 2–3 sentence summary using JD keywords — based strictly on resume content>

% ---- EXPERIENCE ----
\\section{{Experience}}
\\textbf{{<Job Title>}} \\hfill <Start>--<End> \\\\
\\textit{{<Company, Location>}}
\\begin{{itemize}}
  \\item <rewritten bullet — JD keywords added, no new facts>
\\end{{itemize}}

% ---- PROJECTS (include ONLY if resume contains projects) ----
\\section{{Projects}}
\\textbf{{<Project Name from resume>}} $\\mid$ \\textit{{<tech stack from resume>}} \\hfill <date if present> \\\\
\\begin{{itemize}}
  \\item <rewritten bullet — JD keywords added, no new facts>
\\end{{itemize}}

% ---- CERTIFICATIONS (include ONLY if resume contains certifications) ----
\\section{{Certifications}}
\\textbf{{<Certification Name from resume>}} $\\mid$ \\textit{{<Issuer from resume>}} \\hfill <Year if present>

% ---- SKILLS ----
\\section{{Skills}}
\\textbf{{Languages:}} <from resume only> \\\\
\\textbf{{Frameworks:}} <from resume only> \\\\
\\textbf{{Tools:}} <from resume only>

% ---- EDUCATION ----
\\section{{Education}}
\\textbf{{<Degree from resume>}} \\hfill <Year> \\\\
\\textit{{<University, Location from resume>}}

\\end{{document}}

RESUME (source of truth — use ONLY what is here):
---
{_truncate(resume_text, MAX_RESUME_CHARS)}
---

JOB DESCRIPTION (use keywords to rephrase, not to invent):
---
{_truncate(job_description, MAX_JD_CHARS)}
---"""

    async with httpx.AsyncClient(timeout=90) as client:
        resp = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": "You are a LaTeX resume writer. Return only valid LaTeX code. NEVER invent facts, projects, or certifications not present in the provided resume text."},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.3,
                "max_tokens": 4000,
            },
        )

    if not resp.is_success:
        error_msg = "Groq API error."
        try:
            err = resp.json()
            if err.get("error", {}).get("message"):
                error_msg = err["error"]["message"]
        except Exception:
            pass
        raise ValueError(error_msg)

    latex = resp.json()["choices"][0]["message"]["content"].strip()
    # Strip any accidental markdown code fences
    latex = re.sub(r"^```(?:latex)?\s*", "", latex, flags=re.IGNORECASE)
    latex = re.sub(r"\s*```$", "", latex.strip())
    return {"success": True, "latex": latex}
