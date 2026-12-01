"""Tests de integración del webhook HTTP + FlowService + Fake sender."""
import hashlib
import hmac
import json
import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import get_session
from app.main import create_app
from app.models import Base
from app.schemas import OutgoingMessage
from app.webhook import get_sender


APP_SECRET = os.environ["WHATSAPP_APP_SECRET"]


def _signed_post(client: TestClient, payload: dict, *, secret: str = APP_SECRET):
    """Emula a Meta: firma el body crudo con HMAC-SHA256 y lo envía al webhook."""
    body = json.dumps(payload).encode("utf-8")
    signature = "sha256=" + hmac.new(
        secret.encode("utf-8"), body, hashlib.sha256
    ).hexdigest()
    return client.post(
        "/webhook",
        content=body,
        headers={
            "X-Hub-Signature-256": signature,
            "Content-Type": "application/json",
        },
    )


class FakeSender:
    """Sustituye a WhatsAppClient en tests: acumula mensajes en memoria."""

    def __init__(self) -> None:
        self.sent: list[OutgoingMessage] = []

    def send(self, message: OutgoingMessage) -> None:
        self.sent.append(message)


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    Base.metadata.create_all(engine)
    maker = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)

    def override_session():
        s = maker()
        try:
            yield s
        finally:
            s.close()

    fake = FakeSender()

    app = create_app()
    app.dependency_overrides[get_session] = override_session
    app.dependency_overrides[get_sender] = lambda: fake

    with TestClient(app) as c:
        c.fake_sender = fake  # type: ignore[attr-defined]
        yield c

    engine.dispose()


def test_verify_webhook_ok(client):
    resp = client.get("/webhook", params={
        "hub.mode": "subscribe",
        "hub.verify_token": "verify-me",
        "hub.challenge": "1234",
    })
    assert resp.status_code == 200
    assert resp.text == "1234"


def test_verify_webhook_token_invalido(client):
    resp = client.get("/webhook", params={
        "hub.mode": "subscribe",
        "hub.verify_token": "incorrecto",
        "hub.challenge": "1234",
    })
    assert resp.status_code == 403


def test_recepcion_de_mensaje_dispara_bienvenida(client):
    payload = {
        "entry": [{
            "changes": [{
                "value": {"messages": [{
                    "from": "573009999999",
                    "id": "wamid.first",
                    "type": "text",
                    "text": {"body": "hola"},
                }]}
            }]
        }]
    }
    resp = _signed_post(client, payload)

    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "sent": 1}

    fake: FakeSender = client.fake_sender  # type: ignore[attr-defined]
    assert len(fake.sent) == 1
    assert fake.sent[0].to == "573009999999"
    body = fake.sent[0].payload["text"]["body"]
    assert "CrazyKids" in body
    assert "gusto de hablar" in body


def test_evento_de_status_se_ignora(client):
    payload = {
        "entry": [{
            "changes": [{
                "value": {"statuses": [{"id": "wamid.x", "status": "delivered"}]}
            }]
        }]
    }
    resp = _signed_post(client, payload)

    assert resp.status_code == 200
    assert resp.json() == {"status": "ignored"}
    fake: FakeSender = client.fake_sender  # type: ignore[attr-defined]
    assert fake.sent == []


def test_webhook_rechaza_sin_firma(client):
    resp = client.post("/webhook", json={"entry": []})
    assert resp.status_code == 401
    fake: FakeSender = client.fake_sender  # type: ignore[attr-defined]
    assert fake.sent == []


def test_webhook_rechaza_firma_incorrecta(client):
    resp = _signed_post(client, {"entry": []}, secret="otro-secreto")
    assert resp.status_code == 401
    fake: FakeSender = client.fake_sender  # type: ignore[attr-defined]
    assert fake.sent == []


def test_webhook_rechaza_firma_sin_prefijo_sha256(client):
    body = json.dumps({"entry": []}).encode("utf-8")
    mac = hmac.new(APP_SECRET.encode("utf-8"), body, hashlib.sha256).hexdigest()
    resp = client.post(
        "/webhook",
        content=body,
        headers={
            "X-Hub-Signature-256": mac,  # falta el prefijo "sha256="
            "Content-Type": "application/json",
        },
    )
    assert resp.status_code == 401


def test_health(client):
    assert client.get("/health").status_code == 200
