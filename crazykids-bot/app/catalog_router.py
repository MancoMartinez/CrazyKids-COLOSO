"""Portal de catálogo para el mayorista.

Es la cara pública del sistema: el enlace que viaja por WhatsApp al teléfono
del cliente. Reemplaza el PDF de Publuu por un catálogo vivo donde el cliente
arma el pedido con referencias, tallas y cantidades reales, y al enviarlo
aterriza directo en la ficha de su lead en el CRM.

Deliberadamente sin login. El token del enlace es la credencial, y lo único
que desbloquea es ver el catálogo con el nombre puesto y poder mandar un
pedido: no expone ningún dato del CRM ni permite leer otros leads.
"""
from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy import select
from sqlalchemy.orm import Session
import structlog

from app.catalog_service import (
    CurvaInsuficiente,
    crear_pedido,
    facetas,
    listar_productos,
    pedido_to_dict,
    producto_to_dict,
    resumen_whatsapp,
)
from app.config import Settings, get_settings
from app.database import get_session
from app.models import EtapaCRM, Lead, MovimientoLead, TipoMovimiento

log = structlog.get_logger(__name__)
router = APIRouter()
templates = Jinja2Templates(directory=str(Path(__file__).parent / "templates"))

# Etapas desde las que un pedido entrante hace avanzar el pipeline. Un lead
# que ya está en "pendiente de pago" no debe retroceder a "interesado" solo
# porque el cliente mandó otra selección.
ETAPAS_QUE_AVANZAN = {
    EtapaCRM.NUEVO.value,
    EtapaCRM.CONTACTADO.value,
    EtapaCRM.FRIO.value,
}


def _lead_por_token(session: Session, token: str | None) -> Lead | None:
    if not token:
        return None
    return session.execute(
        select(Lead).where(Lead.portal_token == token)
    ).scalar_one_or_none()


# ── Vistas ───────────────────────────────────────────────────────────────────

@router.get("/catalogo", response_class=HTMLResponse)
def catalogo_publico(request: Request, settings: Settings = Depends(get_settings)):
    """Catálogo sin cliente identificado. Sirve para compartir en redes o
    para que el vendedor lo consulte desde el celular en una feria."""
    return templates.TemplateResponse(
        request,
        "catalogo_portal.html",
        {"lead": None, "token": "", "vendor_phone": settings.vendor_phones[0] if settings.vendor_phones else ""},
    )


@router.get("/c/{token}", response_class=HTMLResponse)
def catalogo_cliente(
    token: str,
    request: Request,
    session: Session = Depends(get_session),
    settings: Settings = Depends(get_settings),
):
    """Catálogo personalizado. Si el token no existe se degrada al catálogo
    público en vez de dar 404: un enlace viejo reenviado por WhatsApp debe
    seguir vendiendo, no mostrar un error."""
    lead = _lead_por_token(session, token)
    return templates.TemplateResponse(
        request,
        "catalogo_portal.html",
        {
            "lead": lead,
            "token": token if lead else "",
            "vendor_phone": settings.vendor_phones[0] if settings.vendor_phones else "",
        },
    )


# ── API ──────────────────────────────────────────────────────────────────────

@router.get("/api/catalogo/productos")
def api_productos(
    categoria: str = "",
    genero: str = "",
    coleccion: str = "",
    buscar: str = "",
    session: Session = Depends(get_session),
):
    productos = listar_productos(
        session,
        categoria=categoria,
        genero=genero,
        coleccion=coleccion,
        buscar=buscar,
    )
    return [producto_to_dict(p) for p in productos]


@router.get("/api/catalogo/facetas")
def api_facetas(session: Session = Depends(get_session)):
    return facetas(session)


@router.post("/api/catalogo/pedido", status_code=201)
def api_crear_pedido(
    body: dict,
    background: BackgroundTasks,
    session: Session = Depends(get_session),
    settings: Settings = Depends(get_settings),
):
    """Recibe el carrito del portal y lo convierte en un pedido del CRM.

    Un solo POST hace las cuatro cosas que hoy son cuatro mensajes de
    WhatsApp y una transcripción a mano: registra el pedido con sus líneas,
    mueve la etapa del lead, deja rastro en la bitácora y avisa al vendedor.
    """
    lineas = body.get("lineas") or []
    if not isinstance(lineas, list) or not lineas:
        raise HTTPException(400, "El pedido está vacío")

    lead = _lead_por_token(session, body.get("token"))

    try:
        pedido = crear_pedido(
            session,
            lead=lead,
            lineas=lineas,
            canal="portal",
            nota=body.get("nota"),
        )
    except CurvaInsuficiente as exc:
        # 422 y no 400: la petición está bien formada, es la regla comercial
        # la que no se cumple. El portal usa `faltantes` para señalar en rojo
        # exactamente qué referencia le falta curva.
        raise HTTPException(
            422,
            detail={"error": "curva_minima", "faltantes": exc.faltantes},
        ) from exc
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc

    etapa_previa = None
    if lead is not None:
        etapa_previa = lead.etapa_crm
        if lead.etapa_crm in ETAPAS_QUE_AVANZAN:
            lead.etapa_crm = EtapaCRM.INTERESADO.value
        session.add(MovimientoLead(
            lead_id=lead.id,
            tipo=TipoMovimiento.VENTA.value,
            responsable="Portal de catálogo",
            etapa_desde=etapa_previa,
            etapa_hasta=lead.etapa_crm,
            detalle=(
                f"Pedido {pedido.codigo} enviado desde el catálogo: "
                f"{pedido.total_unidades} unidades en "
                f"{len({i.referencia for i in pedido.items})} referencias"
            )[:500],
        ))

    session.commit()
    session.refresh(pedido)

    # El aviso sale fuera del request: si Meta está lento o el token venció,
    # el cliente ya tiene su pedido guardado y ve la confirmación igual.
    background.add_task(
        _notificar_vendedor,
        resumen=resumen_whatsapp(pedido, lead),
        settings=settings,
    )
    _broadcast_pedido(pedido, lead)

    return pedido_to_dict(pedido)


def _notificar_vendedor(*, resumen: str, settings: Settings) -> None:
    """Manda el resumen del pedido a los números de venta. Nunca lanza:
    un fallo de WhatsApp no puede tumbar un pedido ya guardado."""
    try:
        from app.message_builder import text_message
        from app.whatsapp_client import WhatsAppClient
        from app.schemas import OutgoingMessage

        client = WhatsAppClient(
            token=settings.whatsapp_token,
            phone_id=settings.whatsapp_phone_id,
            api_version=settings.whatsapp_api_version,
            base_url=settings.whatsapp_api_base_url,
        )
        for numero in settings.vendor_phones:
            client.send(OutgoingMessage(
                to=numero,
                payload=text_message(numero, resumen, preview_url=False),
            ))
    except Exception as exc:  # noqa: BLE001 (nunca debe propagar)
        log.error("aviso_pedido_fallido", error=str(exc))


def _broadcast_pedido(pedido, lead) -> None:
    """Empuja el pedido al CRM abierto por SSE para que aparezca sin refrescar.

    Import diferido: `crm_router` importa este módulo indirectamente por las
    rutas de administración del catálogo, y a nivel de módulo sería un ciclo.
    """
    try:
        from app.crm_router import _broadcast

        _broadcast({
            "tipo": "pedido_nuevo",
            "codigo": pedido.codigo,
            "lead_id": pedido.lead_id,
            "lead_nombre": lead.nombre if lead else None,
            "total_unidades": pedido.total_unidades,
            "total_valor": pedido.total_valor,
        })
    except Exception as exc:  # noqa: BLE001
        log.warning("broadcast_pedido_fallido", error=str(exc))
