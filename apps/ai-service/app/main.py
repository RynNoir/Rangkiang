import secrets

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.config import get_settings

app = FastAPI(title="Pasambahan AI Service", version="0.1.0")

_CODES = {401: "UNAUTHORIZED", 403: "FORBIDDEN", 404: "NOT_FOUND", 503: "AI_SERVICE_UNAVAILABLE"}


def _error(status: int, code: str, message: str, details: object = None) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content={"success": False, "error": {"code": code, "message": message, "details": details or {}}},
    )


@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException) -> JSONResponse:
    return _error(exc.status_code, _CODES.get(exc.status_code, "ERROR"), str(exc.detail))


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    return _error(422, "VALIDATION_ERROR", "Invalid request", {"errors": exc.errors()})


def require_service_token(x_service_token: str = Header(default="")) -> None:
    expected = get_settings().ai_service_token.get_secret_value()
    # Fail closed: an unset token must never let requests through.
    if not expected or not secrets.compare_digest(x_service_token, expected):
        raise HTTPException(status_code=401, detail="Invalid service token")


# Unauthenticated so Docker/Laravel health checks work; exposes no secrets.
@app.get("/internal/v1/health")
def health() -> dict:
    s = get_settings()
    return {
        "success": True,
        "data": {
            "status": "ok",
            "gemini_configured": bool(s.gemini_api_key.get_secret_value()),
            "model": s.gemini_model,
        },
    }

