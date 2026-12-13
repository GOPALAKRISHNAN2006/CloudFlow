"""Health-check endpoints for service liveness verification."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.common import APIResponse, HealthData

router = APIRouter(prefix="/health", tags=["Health"])


@router.get(
    "/live",
    response_model=APIResponse[HealthData],
    summary="Liveness probe",
    description="Confirms the FastAPI service process is running and accepting requests.",
)
async def liveness_check(
    settings: Settings = Depends(get_settings),
) -> APIResponse[HealthData]:
    """Return service liveness metadata."""
    return APIResponse(
        data=HealthData(
            status="ok",
            service=settings.app_name,
            version=settings.app_version,
            environment=settings.environment,
            timestamp=datetime.now(timezone.utc),
        ),
        message="Service is healthy",
    )
