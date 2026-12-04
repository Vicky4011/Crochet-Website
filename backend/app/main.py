from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, products, categories, settings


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