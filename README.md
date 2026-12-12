# LLM-based Resume ATS Checker

| Light Mode | Dark Mode |
|---|---|
| ![Light Mode](images/Resume%20ATS%20Checker%20-%20Light%20Mode.png) | ![Dark Mode](images/Resume%20ATS%20Checker%20-%20Dark%20Mode.png) |

An AI-powered Resume ATS (Applicant Tracking System) checker built with a **FastAPI Python backend** and a **Next.js frontend**, using the [Groq API](https://console.groq.com) for LLM analysis.

## Features

- **ATS Score** — overall compatibility score (0–100) with a visual gauge
- **Section Breakdown** — individual scores for Skills, Experience, Education, and Summary
- **Matched & Missing Skills** — color-coded skill badges from the job description
- **Actionable Suggestions** — 3–5 specific improvements to increase your ATS score
- **Streaming Analysis** — live token-by-token response in a terminal-style display
- **LaTeX Resume Rewriter** — rewrites your resume in LaTeX format optimized for the job, ready to compile on [Overleaf](https://overleaf.com)
- **Multi-JD Compare Mode** — compare one resume against up to 3 job descriptions side-by-side
- **Model Selection** — choose from available free-tier Groq models (Llama, Mixtral, Gemma)
- **Light / Dark theme** toggle

## Project Structure

```
ResumeParser/
├── backend/                        # Python FastAPI backend
│   ├── main.py                     # FastAPI app — routes and CORS
│   ├── requirements.txt            # Python dependencies
│   └── resumeparser/
│       ├── groq_client.py          # Groq API: validation, ATS check (stream + non-stream), LaTeX rewriter
│       └── parser.py               # PDF and DOCX text extraction (pypdf, python-docx)
├── frontend/                       # Next.js frontend
│   ├── app/
│   │   ├── layout.jsx
│   │   ├── page.jsx
│   │   └── globals.css
│   ├── components/
│   │   ├── LeftPanel.jsx           # API key input, model selection, resume upload
│   │   ├── RightPanel.jsx          # Analyze mode (streaming + LaTeX) and Compare mode
│   │   └── ThemeToggle.jsx
│   └── package.json
└── pyproject.toml
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `POST` | `/validate-groq` | Validate Groq API key, return available models |
| `POST` | `/ats-check` | Non-streaming ATS analysis (used in compare mode) |
| `POST` | `/ats-check/stream` | Streaming ATS analysis via SSE |
| `POST` | `/rewrite-resume` | Rewrite resume as ATS-optimized LaTeX |

## Prerequisites

- Python 3.11+
- Node.js 18+
- A free [Groq API key](https://console.groq.com)

## Local Development

### 1. Backend

```bash
# From the project root
uv venv
source .venv/bin/activate
uv pip install -r backend/requirements.txt

# Start backend
PYTHONPATH=backend uvicorn backend.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:3000`.

> Both servers must be running simultaneously. The frontend reads `NEXT_PUBLIC_BACKEND_URL` for the backend address (defaults to `http://localhost:8000`).

## Environment Variables

Create `frontend/.env.local` for local overrides:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

| Variable | Where | Description |
|---|---|---|
| `NEXT_PUBLIC_BACKEND_URL` | `frontend/.env.local` | URL of the Python backend |

## Deployment

### Frontend — Vercel

1. Connect the repository to [Vercel](https://vercel.com)
2. Set **Root Directory** to `frontend`
3. Add environment variable `NEXT_PUBLIC_BACKEND_URL` → your backend URL
4. Deploy

### Backend — Render (free tier)

1. Connect the repository to [Render](https://render.com)
2. Create a **Web Service**, set **Root Directory** to `backend`
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Copy the generated URL and set it as `NEXT_PUBLIC_BACKEND_URL` in Vercel

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React 19, Tailwind CSS, next-themes |
| Backend | FastAPI, Uvicorn, httpx |
| File Parsing | pypdf, python-docx |
| LLM | Groq API (Llama 3.3, Mixtral, Gemma models) |
| Streaming | Server-Sent Events (SSE) |
