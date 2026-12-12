from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from resumeparser.groq_client import (
    validate_api_key,
    run_ats_check,
    stream_ats_check,
    rewrite_resume_latex,
)
from resumeparser.parser import extract_text

app = FastAPI(title="Resume ATS Checker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def health():
    return {"status": "ok", "service": "Resume ATS Checker API"}


class ValidateRequest(BaseModel):
    apiKey: str


def _parse_resume(file_bytes: bytes, filename: str) -> str:
    if filename.endswith(".pdf"):
        return extract_text(file_bytes, "pdf")
    elif filename.endswith(".docx"):
        return extract_text(file_bytes, "docx")
    raise HTTPException(status_code=400, detail="Unsupported file type. Only PDF and DOCX are allowed.")


@app.post("/validate-groq")
async def validate_groq(body: ValidateRequest):
    if not body.apiKey.strip():
        raise HTTPException(status_code=400, detail="API key is required.")
    return await validate_api_key(body.apiKey.strip())


@app.post("/ats-check")
async def ats_check(
    resume: UploadFile = File(...),
    jobDescription: str = Form(...),
    apiKey: str = Form(...),
    model: str = Form(...),
):
    file_bytes = await resume.read()
    resume_text = _parse_resume(file_bytes, (resume.filename or "").lower())
    if not resume_text.strip():
        raise HTTPException(status_code=422, detail="Could not extract text from the uploaded file.")
    try:
        return await run_ats_check(resume_text, jobDescription, apiKey, model)
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/ats-check/stream")
async def ats_check_stream(
    resume: UploadFile = File(...),
    jobDescription: str = Form(...),
    apiKey: str = Form(...),
    model: str = Form(...),
):
    file_bytes = await resume.read()
    resume_text = _parse_resume(file_bytes, (resume.filename or "").lower())
    if not resume_text.strip():
        raise HTTPException(status_code=422, detail="Could not extract text from the uploaded file.")

    return StreamingResponse(
        stream_ats_check(resume_text, jobDescription, apiKey, model),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.post("/rewrite-resume")
async def rewrite_resume(
    resume: UploadFile = File(...),
    jobDescription: str = Form(...),
    apiKey: str = Form(...),
    model: str = Form(...),
):
    file_bytes = await resume.read()
    resume_text = _parse_resume(file_bytes, (resume.filename or "").lower())
    if not resume_text.strip():
        raise HTTPException(status_code=422, detail="Could not extract text from the uploaded file.")
    try:
        return await rewrite_resume_latex(resume_text, jobDescription, apiKey, model)
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
