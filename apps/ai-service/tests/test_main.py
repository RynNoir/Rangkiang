from fastapi import Depends
from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app, require_service_token


@app.get("/_test/protected", dependencies=[Depends(require_service_token)])
def _protected() -> dict:
    return {"success": True}


client = TestClient(app)


def teardown_function() -> None:
    get_settings.cache_clear()


def test_health_reports_status_without_secret():
    get_settings.cache_clear()
    r = client.get("/internal/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body["success"] is True and body["data"]["status"] == "ok"
    assert "api_key" not in r.text


def test_protected_rejects_wrong_token(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "secret")
    get_settings.cache_clear()
    r = client.get("/_test/protected", headers={"X-Service-Token": "wrong"})
    assert r.status_code == 401
    assert r.json() == {"success": False, "error": {"code": "UNAUTHORIZED", "message": "Invalid service token", "details": {}}}


def test_protected_fails_closed_when_token_unset(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "")
    get_settings.cache_clear()
    assert client.get("/_test/protected", headers={"X-Service-Token": ""}).status_code == 401


def test_protected_accepts_correct_token(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "secret")
    get_settings.cache_clear()
    assert client.get("/_test/protected", headers={"X-Service-Token": "secret"}).status_code == 200
