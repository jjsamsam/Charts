"""Market Watch API — FastAPI entry point."""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import assets, search, series

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

app = FastAPI(
    title="Market Watch API",
    description="모바일 우선 시장 데이터 대시보드 API",
    version="0.1.0",
)

# CORS middleware for Tailscale + local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(assets.router)
app.include_router(search.router)
app.include_router(series.router)


@app.get("/")
async def root():
    return {"status": "ok", "app": "Market Watch API", "version": "0.1.0"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
