# LLM-based Resume ATS Checker

An AI-powered Resume ATS (Applicant Tracking System) checker built with a **FastAPI Python backend** and a **Next.js frontend**, using the [Groq API](https://console.groq.com) for LLM analysis.

## Features

- Upload a resume in PDF or DOCX format (max 5 MB)
- Paste a job description and run an ATS compatibility check
- Get an ATS score (0–100) with a visual gauge
- See matched skills (green), missing skills (red), and actionable suggestions
- Choose from available free-tier Groq models
- Light / dark theme toggle

## Project Structure

```
ResumeParser/
├── backend/                    # Python FastAPI backend
│   ├── main.py                 # FastAPI app with CORS and route handlers
│   ├── requirements.txt        # Python dependencies
│   └── resumeparser/
│       ├── groq_client.py      # Groq API key validation and ATS analysis
│       └── parser.py           # PDF and DOCX text extraction
├── frontend/                   # Next.js frontend
│   ├── app/
│   │   ├── layout.jsx
│   │   ├── page.jsx
│   │   └── globals.css
│   ├── components/
│   │   ├── LeftPanel.jsx       # API key, model selection, resume upload
│   │   ├── RightPanel.jsx      # Job description input and ATS results
│   │   └── ThemeToggle.jsx
│   └── package.json
└── pyproject.toml
```

## Prerequisites

- Python 3.11+
- Node.js 18+
- A free [Groq API key](https://console.groq.com)

## Local Development

### 1. Backend

```bash
# From the project root
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:3000`.

> The frontend reads `NEXT_PUBLIC_BACKEND_URL` for the backend URL. It defaults to `http://localhost:8000` during local development.

## Environment Variables

| Variable | Where | Description |
|---|---|---|
| `NEXT_PUBLIC_BACKEND_URL` | `frontend/.env.local` | URL of the Python backend (default: `http://localhost:8000`) |

Create `frontend/.env.local` for local overrides:
```
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

## Deployment

### Frontend — Vercel

1. Connect the repository to [Vercel](https://vercel.com)
2. Set the **Root Directory** to `frontend`
3. Add the environment variable `NEXT_PUBLIC_BACKEND_URL` pointing to your deployed backend

### Backend — Python hosting (Railway / Render / Fly.io)

```bash
# Start command
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Update the CORS `allow_origins` in `backend/main.py` to your Vercel frontend URL before deploying.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React 19, Tailwind CSS, next-themes |
| Backend | FastAPI, Uvicorn, httpx |
| File Parsing | pypdf, python-docx |
| LLM | Groq API (Llama, Mixtral, Gemma models) |
