# SkillGraph AI

Resume-to-job gap analyzer powered by FastAPI, Next.js, and the Google Gemini API. Upload a PDF resume and paste a job description to extract matching skills, identify missing skills, compute a readiness score, and generate a learning roadmap.

## Repository Structure

```text
skillgraph-ai/
├── backend/          # FastAPI service (PDF parsing + Gemini API)
├── frontend/         # Next.js + Tailwind CSS web application
└── docs/             # Project documentation
```

## Prerequisites

- Python 3.10+
- Node.js 20+
- A [Google Gemini API key](https://ai.google.dev/)

## Getting Started

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and set GEMINI_API_KEY
uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000` by default.

#### Environment Variables (`backend/.env`)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Google Gemini API key (required) | — |
| `CORS_ORIGINS` | Comma-separated allowed CORS origins | `http://localhost:3000,http://127.0.0.1:3000` |

#### Endpoints

- `GET /health` — Health check (`{"status": "ok"}`)
- `POST /analyze` — Accepts `multipart/form-data` with `resume` (PDF file) and `job_description` (text), returning `{ skills, missing_skills, readiness_score, roadmap }`.

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
