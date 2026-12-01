"""Engine y factory de sesiones SQLAlchemy.

La creación se hace de forma perezosa para permitir que los tests
sobreescriban la configuración antes del primer uso.
"""
from collections.abc import Iterator

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import get_settings
from app.models import Base


_engine: Engine | None = None
_SessionLocal: sessionmaker[Session] | None = None


def _ensure_engine() -> None:
    global _engine, _SessionLocal
    if _engine is not None:
        return
    url = get_settings().database_url
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    _engine = create_engine(url, connect_args=connect_args, future=True)
    _SessionLocal = sessionmaker(bind=_engine, autoflush=False, autocommit=False, future=True)
def init_db() -> None:
    """Crea las tablas si no existen. Se invoca al arrancar la app."""
    _ensure_engine()
    assert _engine is not None
    Base.metadata.create_all(bind=_engine)
    _migrate_crm_columns()


def _migrate_crm_columns() -> None:
    """Agrega columnas CRM a leads existentes si no están presentes."""
    assert _engine is not None
    with _engine.connect() as conn:
        rows = conn.execute(text("PRAGMA table_info(leads)")).fetchall()
        existing = {row[1] for row in rows}
        if "email" not in existing:
            conn.execute(text("ALTER TABLE leads ADD COLUMN email VARCHAR(200)"))
        if "notas" not in existing:
            conn.execute(text("ALTER TABLE leads ADD COLUMN notas VARCHAR(2000)"))
        if "etapa_crm" not in existing:
            conn.execute(text("ALTER TABLE leads ADD COLUMN etapa_crm VARCHAR(32) DEFAULT 'nuevo' NOT NULL"))
        if "pedidos_json" not in existing:
            conn.execute(text("ALTER TABLE leads ADD COLUMN pedidos_json TEXT"))
        if "responsable" not in existing:
            conn.execute(text("ALTER TABLE leads ADD COLUMN responsable VARCHAR(120)"))
            conn.execute(text(
                "CREATE INDEX IF NOT EXISTS ix_leads_responsable ON leads (responsable)"
            ))
        if "portal_token" not in existing:
            # Token del enlace personalizado al catálogo. Se agrega sin UNIQUE
            # en el ALTER porque SQLite no lo permite ahí; la unicidad la
            # impone el índice de abajo, que es lo que realmente protege.
            conn.execute(text("ALTER TABLE leads ADD COLUMN portal_token VARCHAR(48)"))
            conn.execute(text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ix_leads_portal_token "
                "ON leads (portal_token)"
            ))
        conn.commit()


def get_session() -> Iterator[Session]:
    """Dependencia FastAPI: una sesión por request, cerrada al final."""
    _ensure_engine()
    assert _SessionLocal is not None
    session = _SessionLocal()
    try:
        yield session
    finally:
        session.close()
