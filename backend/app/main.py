import logging
import time
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.api import auth, categories, products, settings as settings_api
from app.core.config import settings
from app.database.session import Base, SessionLocal, engine
from app.models import models  # noqa: F401 - registers SQLAlchemy models
from app.utils.seed import seed

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    if len(settings.JWT_SECRET) < 32:
        raise RuntimeError(
            "Set JWT_SECRET to a random string of at least 32 characters"
        )

    # SQLite is used for local development. The production PostgreSQL database
    # is already provisioned, so do not run CREATE TABLE / seed checks on every
    # Vercel serverless cold start.
    if settings.DATABASE_URL.startswith("sqlite"):
        Base.metadata.create_all(engine)
        with SessionLocal() as db:
            seed(db)

    yield


app = FastAPI(
    title="Crochet By Balki API",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_request_duration(request: Request, call_next):
    started = time.perf_counter()
    response = await call_next(request)
    elapsed = time.perf_counter() - started

    if elapsed >= 0.5:
        logger.warning(
            "Slow API request %s %s completed in %.3fs (status %s)",
            request.method,
            request.url.path,
            elapsed,
            response.status_code,
        )

    return response


api = APIRouter(prefix="/api")
for route in (auth.router, products.router, categories.router, settings_api.router):
    api.include_router(route)


@api.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}


app.include_router(api)
