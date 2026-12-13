"""Standardized API response and common schema models."""

from datetime import datetime
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ErrorDetail(BaseModel):
    """Structured error payload for consistent API error responses."""

    code: str
    message: str
    details: Any = None
    request_id: str | None = None


class ErrorResponse(BaseModel):
    """Top-level envelope returned for all handled error responses."""

    success: bool = False
    error: ErrorDetail


class APIResponse(BaseModel, Generic[T]):
    """Top-level envelope for successful API responses."""

    success: bool = True
    data: T
    message: str | None = None


class HealthData(BaseModel):
    """Health-check payload returned by liveness endpoint."""

    status: str = Field(examples=["ok"])
    service: str
    version: str
    environment: str
    timestamp: datetime
