"""FastAPI entry point — Gestão de Tarefas + Pomodoro."""
import logging
from contextlib import asynccontextmanager

from alembic import command as alembic_command
from alembic.config import Config as AlembicConfig
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api import auth, boards, pomodoro, tags, tasks
from app.core.config import settings
from app.db.session import Base, engine

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("app")

limiter = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        alembic_cfg = AlembicConfig("alembic.ini")
        alembic_command.upgrade(alembic_cfg, "head")
        logger.info("Database migrations applied")
    except Exception as exc:
        logger.warning("Alembic migration skipped (%s), falling back to create_all", exc)
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables ensured via create_all")
    yield
    logger.info("Application stopped")


app = FastAPI(
    title="Gestão de Tarefas + Pomodoro",
    description="Aplicação full-stack de gestão de tarefas com timer Pomodoro integrado.",
    version="1.0.0",
    lifespan=lifespan,
    swagger_ui_parameters={"persistAuthorization": True},
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(boards.router)
app.include_router(tasks.router)
app.include_router(pomodoro.router)
app.include_router(tags.router)


@app.get("/", tags=["meta"])
def root():
    return {"app": "Gestão de Tarefas + Pomodoro", "version": "1.0.0", "status": "ok"}


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
