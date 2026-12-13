# CloudFlow Backend

Backend API service for **CloudFlow**, a multi-tenant cloud-native workflow and incident management platform built with Python FastAPI, SQLAlchemy 2.0, MySQL, and AWS services.

## Current Status: Task 1 – Project Setup

- Python virtual environment (`.venv`) configured
- FastAPI application factory (`app/main.py`) with lifespan, CORS, request correlation ID middleware, and centralized exception handling
- Environment-driven configuration (`app/core/config.py`)
- API v1 health-check endpoint (`GET /api/v1/health/live`)

## Local Setup (Task 1)

```powershell
cd d:\CloudFlow\cloudflow-backend
.\.venv\Scripts\Activate.ps1
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

## Running Tests

```powershell
cd d:\CloudFlow\cloudflow-backend
.\.venv\Scripts\python.exe -m pytest -v
```
