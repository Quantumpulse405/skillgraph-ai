from io import BytesIO
import os

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from pydantic import BaseModel, Field, ValidationError
import PyPDF2

load_dotenv()

DEFAULT_CORS_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"
ALLOWED_PDF_CONTENT_TYPES = {"application/pdf", "application/x-pdf"}
GEMINI_MODEL = "gemini-3.8-flash"


def _parse_cors_origins(raw_origins: str) -> list[str]:
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    return origins or ["http://localhost:3000", "http://127.0.0.1:3000"]


cors_origins = _parse_cors_origins(os.environ.get("CORS_ORIGINS", DEFAULT_CORS_ORIGINS))

app = FastAPI(title="SkillGraph AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials="*" not in cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeResponse(BaseModel):
    """Structured resume-to-job gap analysis returned by the API."""

    skills: list[str] = Field(description="Relevant skills identified in the resume.")
    missing_skills: list[str] = Field(description="Required skills from the job description missing in the resume.")
    readiness_score: int = Field(ge=0, le=100, description="Job readiness score from 0 to 100.")
    roadmap: list[str] = Field(description="Actionable learning roadmap steps to close skill gaps.")


def _is_pdf_upload(resume: UploadFile) -> bool:
    if resume.content_type in ALLOWED_PDF_CONTENT_TYPES:
        return True
    filename = (resume.filename or "").lower()
    return filename.endswith(".pdf") and resume.content_type in {None, "", "application/octet-stream"}


def _extract_pdf_text(file_content: bytes) -> str:
    try:
        pdf_reader = PyPDF2.PdfReader(BytesIO(file_content))
        pages_text = [page.extract_text() or "" for page in pdf_reader.pages]
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Error reading PDF file: {exc}") from exc

    resume_text = "\n".join(text for text in pages_text if text.strip())
    if not resume_text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from the provided PDF")
    return resume_text


def _get_api_key() -> str:
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY environment variable not set")
    return api_key


@app.get("/health")
async def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_resume(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
) -> AnalyzeResponse:
    """Analyze a PDF resume against a job description and return skill gaps and a roadmap."""
    api_key = _get_api_key()

    if not _is_pdf_upload(resume):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    if not job_description.strip():
        raise HTTPException(status_code=400, detail="Job description cannot be empty")

    file_content = await resume.read()
    if not file_content:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty")

    resume_text = _extract_pdf_text(file_content)

    prompt = (
        "Analyze the following resume against the job description.\n"
        "Identify matching skills, missing skills, a readiness score (0-100), "
        "and a concise step-by-step learning roadmap.\n\n"
        f"Resume:\n{resume_text}\n\n"
        f"Job Description:\n{job_description}"
    )

    try:
        async with genai.Client(api_key=api_key).aio as aclient:
            interaction = await aclient.interactions.create(
                model=GEMINI_MODEL,
                input=prompt,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": AnalyzeResponse.model_json_schema(),
                },
                store=False,
            )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Gemini API error: {exc}") from exc

    if not interaction.output_text:
        raise HTTPException(status_code=502, detail="Empty response from Gemini API")

    try:
        return AnalyzeResponse.model_validate_json(interaction.output_text)
    except ValidationError as exc:
        raise HTTPException(status_code=500, detail="Failed to validate structured output from Gemini API") from exc
