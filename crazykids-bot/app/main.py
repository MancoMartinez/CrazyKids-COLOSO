"""Punto de entrada: `uvicorn app.main:app --reload --port 8000`."""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.catalog_router import router as catalog_router
from app.crm_router import router as crm_router
from app.database import init_db
from app.logging_setup import configure_logging
from app.webhook import router

import structlog

log = structlog.get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    configure_logging(level=settings.log_level, json_logs=settings.log_json)
    init_db()
    _sembrar_catalogo_si_vacio()
    yield


def _sembrar_catalogo_si_vacio() -> None:
    """Carga las referencias de muestra en el primer arranque.

    El catálogo real todavía no está cargado; sin esto el portal que se le
    manda al cliente saldría vacío. `seed_catalogo` es idempotente por
    referencia, así que en arranques posteriores no toca nada, y en cuanto
    entre el maestro real este bloque deja de tener efecto.
    """
    from sqlalchemy import func, select

    from app.catalog_seed import seed_catalogo
    from app.database import get_session
    from app.models import Producto

    session = next(get_session())
    try:
        if session.execute(select(func.count(Producto.id))).scalar_one() == 0:
            creados = seed_catalogo(session)
            log.info("catalogo_sembrado", referencias=creados)
    except Exception as exc:  # noqa: BLE001 (nunca debe impedir el arranque)
        log.error("catalogo_seed_fallido", error=str(exc))
    finally:
        session.close()


def create_app() -> FastAPI:
    app = FastAPI(
        title="CrazyKids WhatsApp Bot",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.mount(
        "/static",
        StaticFiles(directory=Path(__file__).parent / "static"),
        name="static",
    )
    app.include_router(router)
    app.include_router(crm_router)
    app.include_router(catalog_router)
    return app


app = create_app()
