from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from resumeparser.groq_client import validate_api_key, run_ats_check
from resumeparser.parser import extract_text

app = FastAPI(title="Resume ATS Checker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST"],
    allow_headers=["*"],
)


class ValidateRequest(BaseModel):
    apiKey: str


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
    if not all([resume, jobDescription, apiKey, model]):
        raise HTTPException(status_code=400, detail="Missing required fields.")

    file_bytes = await resume.read()
    filename = (resume.filename or "").lower()

    if filename.endswith(".pdf"):
        resume_text = extract_text(file_bytes, "pdf")
    elif filename.endswith(".docx"):
        resume_text = extract_text(file_bytes, "docx")
    else:
        raise HTTPException(status_code=400, detail="Unsupported file type. Only PDF and DOCX are allowed.")

    if not resume_text.strip():
        raise HTTPException(status_code=422, detail="Could not extract text from the uploaded file. The file may be image-based or corrupted.")

    try:
        return await run_ats_check(resume_text, jobDescription, apiKey, model)
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
