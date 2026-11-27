"""运维一体化平台 · 本地联调 API 入口。

与 ops-platform Spring Cloud 工程的 REST 契约一致：
  /api/auth/*         ops-auth
  /api/system/*       ops-system
  /api/incident/*     ops-incident
  /api/obs/*          ops-observability
  /api/agent/*        ops-agent（扩展智能体服务）
"""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .database import init_db
from .response import HTTP_TO_RESULT_CODE, fail, ok
from .routers import agent, auth, incident, observability, system


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="运维一体化平台 API",
    version="1.0.0",
    description="本地联调版本：FastAPI + SQLite，契约对齐 Spring Cloud 微服务",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException):
    return fail(HTTP_TO_RESULT_CODE.get(exc.status_code, 50001), str(exc.detail), exc.status_code)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError):
    return fail(40001, "参数校验失败：" + str(exc.errors()[:2]), 400)


app.include_router(auth.router)
app.include_router(system.router)
app.include_router(incident.router)
app.include_router(observability.router)
app.include_router(agent.router)


@app.get("/api/health")
def health():
    return ok({"status": "UP", "service": "ops-local-api", "storage": "sqlite"})


# 构建后的前端可直接由同一端口提供（开发时前端走 Vite 5173，已开启 CORS）
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/", StaticFiles(directory=str(DIST), html=True), name="frontend")
