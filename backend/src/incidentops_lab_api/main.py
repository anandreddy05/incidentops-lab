import asyncio
import logging
import sys
import time
from contextlib import asynccontextmanager
from uuid import uuid4

from fastapi import FastAPI, Request
from prometheus_client import make_asgi_app

from incidentops_lab_api.api.routes import cart, orders
from incidentops_lab_api.api.routes.auth import router as auth_router
from incidentops_lab_api.api.routes.health import router as health_router
from incidentops_lab_api.api.routes.incidents import router as incidents_router
from incidentops_lab_api.api.routes.products import router as products_router
from incidentops_lab_api.core.config import get_settings
from incidentops_lab_api.core.context import request_id_ctx
from incidentops_lab_api.core.logging import configure_logging
from incidentops_lab_api.core.metrics import (
    HTTP_REQUEST_DURATION,
    HTTP_REQUESTS,
    HTTP_REQUESTS_IN_PROGRESS,
)
from incidentops_lab_api.core.tracing import configure_tracing

if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
settings = get_settings()
configure_logging(settings.log_level)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Application starting")

    yield

    logger.info("Application shutting down")
    tracer_provider.force_flush()
    tracer_provider.shutdown()


app = FastAPI(
    title=settings.app_name,
    description="Fault-injectable e-commerce application for IncidentOps.",
    version="0.1.0",
    lifespan=lifespan,
)
tracer_provider = configure_tracing(app)

app.include_router(incidents_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(products_router, prefix="/api/v1")
app.include_router(cart.router, prefix="/api/v1")
app.include_router(orders.router, prefix="/api/v1")

app.mount("/metrics", make_asgi_app())


@app.middleware("http")
async def request_context_middleware(
    request: Request,
    call_next,
):
    request_id = request.headers.get("X-Request-ID") or str(uuid4())
    token = request_id_ctx.set(request_id)

    start_time = time.perf_counter()
    track_metrics = not request.url.path.startswith("/metrics")

    status_code = 500

    if track_metrics:
        HTTP_REQUESTS_IN_PROGRESS.inc()

    try:
        logger.info(
            "Request received: %s %s",
            request.method,
            request.url.path,
        )

        response = await call_next(request)
        status_code = response.status_code
        response.headers["X-Request-ID"] = request_id

        return response

    except Exception:
        logger.exception("Request failed")
        raise

    finally:
        duration_seconds = time.perf_counter() - start_time
        duration_ms = duration_seconds * 1000

        route_object = request.scope.get("route")
        route = getattr(
            route_object,
            "path",
            request.url.path,
        )

        if track_metrics:
            HTTP_REQUESTS.labels(
                method=request.method,
                route=route,
                status_code=str(status_code),
            ).inc()

            HTTP_REQUEST_DURATION.labels(
                method=request.method,
                route=route,
            ).observe(duration_seconds)

            HTTP_REQUESTS_IN_PROGRESS.dec()

        logger.info(
            "Request completed: %s",
            status_code,
            extra={"duration_ms": round(duration_ms, 2)},
        )

        request_id_ctx.reset(token)


app.include_router(health_router)
