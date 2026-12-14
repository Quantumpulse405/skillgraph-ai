# SkillGraph AI — Project Report

## Overview

SkillGraph AI compares a candidate's PDF resume against a target job description to highlight matched skills, surface missing skills, estimate a readiness score (0–100), and recommend a prioritized learning roadmap.

## Architecture

- **Frontend (`frontend/`)**: Next.js App Router application styled with Tailwind CSS. Collects a PDF resume and job description via a form and renders the analysis results.
- **Backend (`backend/`)**: FastAPI service that extracts text from uploaded PDFs with `PyPDF2` and calls the Gemini Interactions API (`google-genai`, model `gemini-3.8-flash`) with a Pydantic JSON schema (`AnalyzeResponse`) for structured output.

## API Contract

`POST /analyze` (`multipart/form-data`)

- **Request fields**:
  - `resume`: PDF file
  - `job_description`: non-empty string
- **Response JSON**:
  - `skills`: `string[]`
  - `missing_skills`: `string[]`
  - `readiness_score`: `number` (0–100)
  - `roadmap`: `string[]`
