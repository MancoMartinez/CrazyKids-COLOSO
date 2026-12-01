"""Endpoints del webhook de Meta y cableado de dependencias."""
import hashlib
import hmac
import json

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import PlainTextResponse
from sqlalchemy import text
from sqlalchemy.orm import Session
import structlog

from app.config import Settings, get_settings
from app.database import get_session
from app.flow import FlowService
from app.repositories import LeadRepository, ProcessedMessageRepository
from app.schemas import OutgoingMessage
from app.webhook_parser import parse_webhook
from app.whatsapp_client import MessageSender, WhatsAppClient


log = structlog.get_logger(__name__)
router = APIRouter()


SIGNATURE_HEADER = "x-hub-signature-256"


def _verify_signature(app_secret: str, raw_body: bytes, header_value: str | None) -> bool:
    """Compara `X-Hub-Signature-256` contra HMAC-SHA256(body, app_secret).

    Meta firma el body crudo con el App Secret; cualquier tampering o
    llamada sin la credencial produce un mismatch y se rechaza.
    """
    if not header_value or not header_value.startswith("sha256="):
        return False
    received = header_value.removeprefix("sha256=")
    expected = hmac.new(app_secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(received, expected)


# -------- dependencias --------

def get_sender(settings: Settings = Depends(get_settings)) -> MessageSender:
    return WhatsAppClient(
        token=settings.whatsapp_token,
        phone_id=settings.whatsapp_phone_id,
        api_version=settings.whatsapp_api_version,
        base_url=settings.whatsapp_api_base_url,
    )


def get_flow(
    session: Session = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> FlowService:
    return FlowService(
        leads=LeadRepository(session),
        processed=ProcessedMessageRepository(session),
        vendor_phones=settings.vendor_phones,
        catalog_url=settings.catalog_url,
        store_address=settings.store_address,
        store_maps_url=settings.store_maps_url,
        silence_window_minutes=settings.silence_window_minutes,
        reactivation_days=settings.reactivation_days,
    )


# -------- endpoints --------

@router.get("/webhook", response_class=PlainTextResponse)
def verify(
    hub_mode: str = Query(..., alias="hub.mode"),
    hub_verify_token: str = Query(..., alias="hub.verify_token"),
    hub_challenge: str = Query(..., alias="hub.challenge"),
    settings: Settings = Depends(get_settings),
) -> str:
    """Verificación del webhook: Meta envía estos 3 params y espera
    recibir de vuelta el challenge como texto plano."""
    if hub_mode == "subscribe" and hub_verify_token == settings.whatsapp_verify_token:
        return hub_challenge
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="verify token inválido",
    )


@router.post("/webhook", status_code=status.HTTP_200_OK)
async def receive(
    request: Request,
    session: Session = Depends(get_session),
    flow: FlowService = Depends(get_flow),
    sender: MessageSender = Depends(get_sender),
    settings: Settings = Depends(get_settings),
) -> dict:
    raw_body = await request.body()

    if settings.whatsapp_app_secret:
        header_value = request.headers.get(SIGNATURE_HEADER)
        if not _verify_signature(settings.whatsapp_app_secret, raw_body, header_value):
            log.warning(
                "firma_webhook_invalida",
                header_presente=bool(header_value),
                content_length=len(raw_body),
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="firma inválida",
            )
    else:
        log.warning("webhook_sin_validacion_de_firma_app_secret_vacio")

    try:
        payload = json.loads(raw_body or b"{}")
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="body no es JSON válido",
        )

    messages = parse_webhook(payload)

    if not messages:
        return {"status": "ignored"}

    outgoing: list[OutgoingMessage] = []
    for incoming in messages:
        log.info(
            "mensaje_recibido",
            wamid=incoming.message_id,
            from_=incoming.from_phone,
            type=incoming.type.value,
        )
        outgoing.extend(flow.handle(incoming))

    # Commit ANTES de enviar: persistimos la transición de estado y las
    # marcas de wamid antes de cualquier I/O externo. Si `sender.send`
    # falla tras sus reintentos, Meta reintentará el webhook pero como
    # los wamid ya están committeados respondemos vacío → no duplicamos
    # mensajes al cliente. Trade-off aceptado: ante falla permanente de
    # Meta, podríamos perder algún mensaje (el WhatsAppClient hace retries
    # con backoff exponencial para minimizar este caso).
    session.commit()

    for out in outgoing:
        sender.send(out)

    return {"status": "ok", "sent": len(outgoing)}


@router.api_route("/health", methods=["GET", "HEAD"])
def health(session: Session = Depends(get_session)) -> dict:
    try:
        session.execute(text("SELECT 1"))
    except Exception as exc:
        log.error("health_check_db_failed", error=str(exc))
        raise HTTPException(status_code=503, detail="database unavailable")
    return {"status": "ok"}
