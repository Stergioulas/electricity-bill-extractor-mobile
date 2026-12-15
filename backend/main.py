import os
import tempfile
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from extractor import extract_bill

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

app = FastAPI(
    title="Electricity Bill Extractor API",
    version="1.0.0",
    description="Backend API for the mobile electricity bill extractor.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Development only; restrict in production.
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOWED_TYPES = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
}


@app.get("/")
def root():
    return {"message": "Electricity Bill Extractor API is running!"}


@app.get("/health")
def health():
    return {"status": "healthy", "service": "electricity-bill-extractor-api"}


@app.post("/api/v1/extract")
async def extract_document(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Υποστηρίζονται μόνο PDF, JPG και PNG.",
        )

    file_bytes = await file.read()

    if not file_bytes:
        raise HTTPException(status_code=400, detail="Το αρχείο είναι κενό.")

    if len(file_bytes) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Μέγιστο μέγεθος αρχείου: 15 MB.")

    suffix = ALLOWED_TYPES[file.content_type]

    try:
        result = extract_bill(
            file_bytes=file_bytes,
            filename=file.filename or f"bill{suffix}",
        )
        return result

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Η εξαγωγή απέτυχε: {str(exc)}",
        ) from exc