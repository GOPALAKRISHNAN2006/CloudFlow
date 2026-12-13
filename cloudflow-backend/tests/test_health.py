"""Tests for Task 1 project setup: health-check, CORS, request ID, and error format."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_live_returns_ok() -> None:
    response = client.get("/api/v1/health/live")

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["message"] == "Service is healthy"
    assert body["data"]["status"] == "ok"
    assert body["data"]["service"] == "CloudFlow API"
    assert "timestamp" in body["data"]
    assert "X-Request-ID" in response.headers


def test_request_id_is_propagated() -> None:
    custom_id = "test-correlation-id-123"
    response = client.get("/api/v1/health/live", headers={"X-Request-ID": custom_id})

    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == custom_id


def test_cors_allows_configured_origin() -> None:
    origin = "http://localhost:5173"
    response = client.options(
        "/api/v1/health/live",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin
    assert response.headers.get("access-control-allow-credentials") == "true"


def test_not_found_uses_standard_error_envelope() -> None:
    response = client.get("/api/v1/does-not-exist")

    assert response.status_code == 404
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "HTTP_404"
    assert "request_id" in body["error"]
