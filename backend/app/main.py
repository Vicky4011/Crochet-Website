from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.api import auth, products, categories, settings
from app.database.session import engine


# Safely add intro_image_ids column on existing databases without manual migration
def _ensure_intro_column():
    try:
        inspector = inspect(engine)
        if "site_settings" not in inspector.get_table_names():
            return
        cols = {c["name"] for c in inspector.get_columns("site_settings")}
        if "intro_image_ids" not in cols:
            with engine.begin() as conn:
                conn.execute(
                    text("ALTER TABLE site_settings ADD COLUMN intro_image_ids JSON DEFAULT '[]'")
                )
    except Exception:
        pass


_ensure_intro_column()


# Create FastAPI application
app = FastAPI(
    title="Crochet By Balki API",
    version="1.0.0"
)


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://crochet-website-chi.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health Check
@app.get("/api/health")
def health_check():
    return {"status": "ok"}


# API Routes
app.include_router(auth.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(categories.router, prefix="/api")
app.include_router(settings.router, prefix="/api")


# Root Endpoint
@app.get("/")
def root():
    return {
        "message": "Crochet By Balki API is running"
    }