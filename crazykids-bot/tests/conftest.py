"""Fixtures y setup para la suite de pytest.

Las variables de entorno se fijan aquí (antes de importar `app.*`) para
que `pydantic-settings` pueda instanciar `Settings` sin necesitar un
.env real en CI.
"""
import os

os.environ.setdefault("WHATSAPP_TOKEN", "test-token")
os.environ.setdefault("WHATSAPP_PHONE_ID", "test-phone-id")
os.environ.setdefault("WHATSAPP_VERIFY_TOKEN", "verify-me")
os.environ.setdefault("WHATSAPP_APP_SECRET", "test-app-secret")
os.environ.setdefault("VENDOR_PHONE", "573000000000")
os.environ.setdefault("CATALOG_URL", "https://publuu.com/flip-book/997882/2214939")
os.environ.setdefault("STORE_ADDRESS", "Cra 10 #20-30, Medellín")
os.environ.setdefault("STORE_MAPS_URL", "https://maps.google.com/?q=test")
os.environ.setdefault("SILENCE_WINDOW_MINUTES", "30")
os.environ.setdefault("REACTIVATION_DAYS", "7")
os.environ.setdefault("DATABASE_URL", "sqlite:///./test_leads.db")
os.environ.setdefault("LOG_LEVEL", "WARNING")

import pytest  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import Session, sessionmaker  # noqa: E402

from app.models import Base  # noqa: E402


@pytest.fixture
def session() -> Session:
    """Sesión SQLite en memoria, aislada por test."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        future=True,
    )
    Base.metadata.create_all(engine)
    maker = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
    s = maker()
    try:
        yield s
    finally:
        s.close()
        engine.dispose()
