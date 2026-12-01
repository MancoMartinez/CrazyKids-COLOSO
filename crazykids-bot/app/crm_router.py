"""CRM web para CrazyKids: kanban, analytics, roles admin/vendor."""
import asyncio
import hashlib
import hmac
import json
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Cookie, Depends, Form, HTTPException, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse, StreamingResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
import structlog

from app.config import Settings, get_settings
from app.database import get_session
from app import catalog_service as cs
from app.models import (
    EstadoPedido,
    EstadoStock,
    EtapaCRM,
    Lead,
    MovimientoLead,
    Pedido,
    Producto,
    TipoMovimiento,
)

log = structlog.get_logger(__name__)
router = APIRouter(prefix="/crm")
templates = Jinja2Templates(directory=str(Path(__file__).parent / "templates"))

ETAPAS_ORDER = [
    EtapaCRM.NUEVO, EtapaCRM.CONTACTADO, EtapaCRM.INTERESADO,
    EtapaCRM.COTIZACION, EtapaCRM.PENDIENTE_PAGO,
    EtapaCRM.VENTA_EXITOSA, EtapaCRM.CLIENTE_RECURRENTE,
    EtapaCRM.FRIO, EtapaCRM.PERDIDO,
]
ETAPA_LABELS = {
    EtapaCRM.NUEVO: "Nuevo lead",
    EtapaCRM.CONTACTADO: "Contactado",
    EtapaCRM.INTERESADO: "Interesado",
    EtapaCRM.COTIZACION: "Cotización enviada",
    EtapaCRM.PENDIENTE_PAGO: "Pendiente de pago",
    EtapaCRM.VENTA_EXITOSA: "Venta exitosa",
    EtapaCRM.CLIENTE_RECURRENTE: "Cliente recurrente",
    EtapaCRM.FRIO: "Frío / En pausa",
    EtapaCRM.PERDIDO: "Perdido",
}
ETAPA_ICONS = {
    EtapaCRM.NUEVO: "🆕", EtapaCRM.CONTACTADO: "📞", EtapaCRM.INTERESADO: "🔥",
    EtapaCRM.COTIZACION: "📄", EtapaCRM.PENDIENTE_PAGO: "⏳",
    EtapaCRM.VENTA_EXITOSA: "✅", EtapaCRM.CLIENTE_RECURRENTE: "🔄",
    EtapaCRM.FRIO: "❄️", EtapaCRM.PERDIDO: "🚫",
}
# Las etapas que forman la progresión comercial. `frio` y `perdido` quedan
# fuera a propósito: son salidas del embudo, no un paso más adelante, y el
# medidor de avance de las tarjetas debe reflejar eso.
ETAPAS_PIPELINE = [
    EtapaCRM.NUEVO, EtapaCRM.CONTACTADO, EtapaCRM.INTERESADO,
    EtapaCRM.COTIZACION, EtapaCRM.PENDIENTE_PAGO,
    EtapaCRM.VENTA_EXITOSA, EtapaCRM.CLIENTE_RECURRENTE,
]

ETAPA_COLORS = {
    EtapaCRM.NUEVO: "#3939FF",
    EtapaCRM.CONTACTADO: "#5A45F4",
    EtapaCRM.INTERESADO: "#7B51E9",
    EtapaCRM.COTIZACION: "#A85FDD",
    EtapaCRM.PENDIENTE_PAGO: "#E070C8",
    EtapaCRM.EN_PREPARACION: "#F074C4",
    EtapaCRM.ENVIADO: "#FB7ABE",
    EtapaCRM.VENTA_EXITOSA: "#16A34A",
    EtapaCRM.CLIENTE_RECURRENTE: "#059669",
    EtapaCRM.FRIO: "#94A3B8",
    EtapaCRM.PERDIDO: "#EF4444",
}

# ── SSE broadcaster ──────────────────────────────────────────────────────────
_subscribers: set[asyncio.Queue] = set()

def _broadcast(data: dict) -> None:
    dead = set()
    for q in _subscribers:
        try:
            q.put_nowait(data)
        except asyncio.QueueFull:
            dead.add(q)
    # difference_update y no `-=`: el operador reasigna el nombre y lo
    # convertiría en variable local de la función.
    _subscribers.difference_update(dead)


# ── Auth ─────────────────────────────────────────────────────────────────────

def _make_token(role: str, password: str) -> str:
    h = hashlib.sha256(f"{role}:{password}".encode()).hexdigest()
    return f"{role}:{h}"


def _verify_token(token: str | None, settings: Settings) -> str | None:
    """Devuelve el rol ('admin' | 'vendor') o None si el token es inválido."""
    if not token or ":" not in token:
        return None
    role, _ = token.split(":", 1)
    for r, pwd in [("admin", settings.crm_admin_password), ("vendor", settings.crm_vendor_password)]:
        if r == role and hmac.compare_digest(token, _make_token(r, pwd)):
            return r
    return None


def _require_auth(
    crm_session: str | None = Cookie(default=None),
    settings: Settings = Depends(get_settings),
) -> str:
    role = _verify_token(crm_session, settings)
    if not role:
        raise HTTPException(status_code=307, headers={"Location": "/crm/login"})
    return role


def _require_admin(role: str = Depends(_require_auth)) -> str:
    if role != "admin":
        raise HTTPException(status_code=403, detail="Acceso restringido a administradores")
    return role


# ── Helpers ───────────────────────────────────────────────────────────────────

TIPO_UNIDAD = "🛍️ Compra por unidad"

def _parse_pedidos(pedidos_json: str | None) -> list:
    if not pedidos_json:
        return []
    try:
        return json.loads(pedidos_json)
    except Exception:
        return []

def _mayoristas_filter():
    """Condición SQLAlchemy: excluye leads que compraron por unidad."""
    return or_(Lead.tipo_negocio.is_(None), Lead.tipo_negocio != TIPO_UNIDAD)


# ── Responsable / bitácora de movimientos ─────────────────────────────────────

MAX_RESPONSABLE = 120
MAX_DETALLE = 500
TIPOS_MOVIMIENTO = {t.value for t in TipoMovimiento}
TIPO_LABELS = {
    TipoMovimiento.ETAPA.value: "Cambio de etapa",
    TipoMovimiento.ASIGNACION.value: "Asignación de responsable",
    TipoMovimiento.VENTA.value: "Venta / pedido",
    TipoMovimiento.NOTA.value: "Nota de seguimiento",
}


def _clean_responsable(raw, *, required: bool = False) -> str | None:
    """Normaliza el nombre que el asesor escribe a mano.

    Devuelve None si viene vacío (salvo que sea obligatorio, en cuyo caso
    responde 400). Recorta a `MAX_RESPONSABLE` para respetar la columna.
    """
    nombre = " ".join(str(raw or "").split())[:MAX_RESPONSABLE]
    if not nombre:
        if required:
            raise HTTPException(400, "El nombre del responsable es obligatorio")
        return None
    return nombre


def _clean_detalle(raw) -> str | None:
    detalle = str(raw or "").strip()[:MAX_DETALLE]
    return detalle or None


def _registrar_movimiento(
    session: Session,
    lead: Lead,
    *,
    tipo: str,
    responsable: str | None,
    detalle: str | None = None,
    etapa_desde: str | None = None,
    etapa_hasta: str | None = None,
) -> MovimientoLead | None:
    """Anota un movimiento en la bitácora.

    Sin responsable no hay registro: la bitácora existe para supervisar
    quién hizo cada cosa, una fila anónima no aporta nada.
    """
    if not responsable:
        return None
    if tipo not in TIPOS_MOVIMIENTO:
        raise HTTPException(400, "Tipo de movimiento inválido")
    mov = MovimientoLead(
        lead_id=lead.id,
        tipo=tipo,
        responsable=responsable,
        detalle=detalle,
        etapa_desde=etapa_desde,
        etapa_hasta=etapa_hasta,
    )
    session.add(mov)
    return mov


def _movimiento_to_dict(mov: MovimientoLead) -> dict:
    return {
        "id": mov.id,
        "lead_id": mov.lead_id,
        "tipo": mov.tipo,
        "tipo_label": TIPO_LABELS.get(mov.tipo, mov.tipo),
        "responsable": mov.responsable,
        "etapa_desde": mov.etapa_desde,
        "etapa_desde_label": _etapa_label(mov.etapa_desde),
        "etapa_hasta": mov.etapa_hasta,
        "etapa_hasta_label": _etapa_label(mov.etapa_hasta),
        "detalle": mov.detalle,
        "created_at": mov.created_at.isoformat() if mov.created_at else None,
    }


def _etapa_label(valor: str | None) -> str | None:
    if not valor:
        return None
    try:
        return ETAPA_LABELS.get(EtapaCRM(valor), valor)
    except ValueError:
        return valor


def _nombres_responsables(session: Session) -> list[str]:
    """Nombres ya usados, para autocompletar el campo en la UI."""
    de_leads = session.execute(
        select(Lead.responsable).where(Lead.responsable.is_not(None)).distinct()
    ).scalars().all()
    de_movs = session.execute(
        select(MovimientoLead.responsable).distinct()
    ).scalars().all()
    return sorted({n for n in [*de_leads, *de_movs] if n})


def _movimientos_de(session: Session, lead_id: int, limit: int = 50) -> list[dict]:
    rows = session.execute(
        select(MovimientoLead)
        .where(MovimientoLead.lead_id == lead_id)
        .order_by(MovimientoLead.created_at.desc(), MovimientoLead.id.desc())
        .limit(limit)
    ).scalars().all()
    return [_movimiento_to_dict(m) for m in rows]


# ── Lead serializer ───────────────────────────────────────────────────────────

def _lead_to_dict(lead: Lead) -> dict:
    pedidos = _parse_pedidos(lead.pedidos_json)
    return {
        "id": lead.id,
        "telefono": lead.telefono,
        "nombre": lead.nombre,
        "email": lead.email,
        "notas": lead.notas,
        "tipo_negocio": lead.tipo_negocio,
        "tipo_tienda": lead.tipo_tienda,
        "presupuesto": lead.presupuesto,
        "ciudad": lead.ciudad,
        "estado": lead.estado,
        "etapa_crm": lead.etapa_crm,
        "responsable": lead.responsable,
        "paso_actual": lead.paso_actual,
        "created_at": lead.created_at.isoformat() if lead.created_at else None,
        "updated_at": lead.updated_at.isoformat() if lead.updated_at else None,
        "wa_link": f"https://wa.me/{lead.telefono}",
        "pedidos": pedidos,
        "num_pedidos": len(pedidos),
        "es_recurrente": "✅" in (lead.tipo_tienda or "") or "ya compré" in (lead.tipo_tienda or "").lower(),
    }


# ── Auth routes ──────────────────────────────────────────────────────────────

@router.get("/login", response_class=HTMLResponse)
def login_page(request: Request, error: str = ""):
    return templates.TemplateResponse("crm_login.html", {"request": request, "error": error})


@router.post("/login")
def login(password: str = Form(...), settings: Settings = Depends(get_settings)):
    for role, pwd in [("admin", settings.crm_admin_password), ("vendor", settings.crm_vendor_password)]:
        if password == pwd:
            token = _make_token(role, pwd)
            resp = RedirectResponse("/crm", status_code=303)
            resp.set_cookie("crm_session", token, httponly=True, samesite="lax")
            return resp
    return RedirectResponse("/crm/login?error=1", status_code=303)


@router.get("/logout")
def logout():
    resp = RedirectResponse("/crm/login", status_code=303)
    resp.delete_cookie("crm_session")
    return resp


# ── SSE ──────────────────────────────────────────────────────────────────────

@router.get("/events")
async def sse_events(request: Request, _auth: str = Depends(_require_auth)):
    q: asyncio.Queue = asyncio.Queue(maxsize=100)
    _subscribers.add(q)

    async def generate():
        try:
            while True:
                if await request.is_disconnected():
                    break
                try:
                    data = await asyncio.wait_for(q.get(), timeout=20)
                    yield f"data: {json.dumps(data)}\n\n"
                except asyncio.TimeoutError:
                    yield ": ping\n\n"
        finally:
            _subscribers.discard(q)

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ── Kanban ───────────────────────────────────────────────────────────────────

@router.get("", response_class=HTMLResponse)
def kanban(
    request: Request,
    session: Session = Depends(get_session),
    role: str = Depends(_require_auth),
):
    leads = session.execute(
        select(Lead).where(_mayoristas_filter()).order_by(Lead.created_at.desc())
    ).scalars().all()
    today = datetime.now(timezone.utc).date()
    stats = {
        "total": len(leads),
        "hoy": sum(1 for l in leads if l.created_at and l.created_at.date() == today),
        "activos": sum(1 for l in leads if l.etapa_crm in {
            EtapaCRM.CONTACTADO, EtapaCRM.INTERESADO, EtapaCRM.COTIZACION,
            EtapaCRM.PENDIENTE_PAGO,
        }),
        "cerrados": sum(1 for l in leads if l.etapa_crm in {
            EtapaCRM.VENTA_EXITOSA, EtapaCRM.CLIENTE_RECURRENTE,
        }),
    }
    board: dict[str, list[dict]] = {e.value: [] for e in ETAPAS_ORDER}
    for lead in leads:
        key = lead.etapa_crm if lead.etapa_crm in board else EtapaCRM.NUEVO.value
        board[key].append(_lead_to_dict(lead))

    return templates.TemplateResponse("crm_kanban.html", {
        "request": request,
        "board": board,
        "etapas": [
            {
                "key": e.value,
                "label": ETAPA_LABELS[e],
                "icon": ETAPA_ICONS[e],
                "color": ETAPA_COLORS[e],
                # `paso` alimenta el medidor de rayos de cada tarjeta: cuánto
                # ha avanzado el lead. 0 = fuera del embudo (frío/perdido).
                "paso": ETAPAS_PIPELINE.index(e) + 1 if e in ETAPAS_PIPELINE else 0,
                "pasos": len(ETAPAS_PIPELINE),
            }
            for e in ETAPAS_ORDER
        ],
        # Mapa etapa → paso, para que el JS repinte el medidor de rayos de una
        # tarjeta cuando cambia de columna, sin recargar la vista.
        "etapa_pasos": {
            e.value: (ETAPAS_PIPELINE.index(e) + 1 if e in ETAPAS_PIPELINE else 0)
            for e in ETAPAS_ORDER
        },
        "total_pasos": len(ETAPAS_PIPELINE),
        "stats": stats,
        "role": role,
        "responsables": _nombres_responsables(session),
    })


# ── Lista de leads ────────────────────────────────────────────────────────────

@router.get("/lista", response_class=HTMLResponse)
def leads_lista(
    request: Request,
    session: Session = Depends(get_session),
    role: str = Depends(_require_auth),
):
    leads = session.execute(
        select(Lead).where(_mayoristas_filter()).order_by(Lead.created_at.desc())
    ).scalars().all()
    leads_data = [_lead_to_dict(l) for l in leads]
    return templates.TemplateResponse("crm_lista.html", {
        "request": request,
        "leads": leads_data,
        "etapas": [
            {
                "key": e.value,
                "label": ETAPA_LABELS[e],
                "icon": ETAPA_ICONS[e],
                "color": ETAPA_COLORS[e],
                # `paso` alimenta el medidor de rayos de cada tarjeta: cuánto
                # ha avanzado el lead. 0 = fuera del embudo (frío/perdido).
                "paso": ETAPAS_PIPELINE.index(e) + 1 if e in ETAPAS_PIPELINE else 0,
                "pasos": len(ETAPAS_PIPELINE),
            }
            for e in ETAPAS_ORDER
        ],
        "etapa_colors": {e.value: c for e, c in ETAPA_COLORS.items()},
        "role": role,
        "responsables": _nombres_responsables(session),
    })


# ── Analytics (admin only) ───────────────────────────────────────────────────

@router.get("/analytics", response_class=HTMLResponse)
def analytics(
    request: Request,
    session: Session = Depends(get_session),
    role: str = Depends(_require_admin),
):
    leads = session.execute(select(Lead).where(_mayoristas_filter())).scalars().all()
    total = len(leads)

    # Pipeline funnel
    etapa_data = {ETAPA_LABELS[e]: 0 for e in ETAPAS_ORDER}
    for l in leads:
        try:
            label = ETAPA_LABELS.get(EtapaCRM(l.etapa_crm)) if l.etapa_crm else None
        except ValueError:
            label = ETAPA_LABELS[EtapaCRM.NUEVO]
        if label:
            etapa_data[label] = etapa_data.get(label, 0) + 1

    # City distribution (top 7 + otros)
    city_raw = Counter(l.ciudad for l in leads if l.ciudad)
    top7 = dict(city_raw.most_common(7))
    otros = sum(v for k, v in city_raw.items() if k not in top7)
    if otros:
        top7["Otras"] = otros
    city_data = top7

    # Urgencia del pedido (stored in presupuesto field)
    urgencia_order = ["🔥 Esta semana", "📅 Este mes", "👀 Estoy explorando"]
    urgencia_raw = Counter(l.presupuesto for l in leads if l.presupuesto)
    budget_data = {k: urgencia_raw.get(k, 0) for k in urgencia_order}
    # Include any legacy budget values
    for k, v in urgencia_raw.items():
        if k not in budget_data:
            budget_data[k] = v

    # Tipo de cliente (stored in tipo_negocio field)
    tipo_raw = Counter(l.tipo_negocio for l in leads if l.tipo_negocio)
    tipo_data = {}
    for k, v in tipo_raw.items():
        parts = k.split(" ", 1)
        label = parts[1].strip() if len(parts) > 1 else k
        tipo_data[label] = tipo_data.get(label, 0) + v

    # Monthly trend (last 6 months)
    now = datetime.now(timezone.utc)
    months = []
    monthly_counts = []
    for i in range(5, -1, -1):
        ref = now - timedelta(days=30 * i)
        key = ref.strftime("%b %Y")
        months.append(key)
        count = sum(
            1 for l in leads
            if l.created_at and l.created_at.strftime("%b %Y") == key
        )
        monthly_counts.append(count)

    # KPIs
    ganados = (
        etapa_data.get("Venta exitosa", 0) + etapa_data.get("Cliente recurrente", 0)
    )
    perdidos = etapa_data.get("Perdido", 0)
    contactados_plus = sum(
        etapa_data.get(ETAPA_LABELS[e], 0)
        for e in ETAPAS_ORDER
        if e not in (EtapaCRM.NUEVO, EtapaCRM.FRIO)
    )
    tasa_conversion = round(ganados / contactados_plus * 100, 1) if contactados_plus else 0
    tasa_perdida = round(perdidos / contactados_plus * 100, 1) if contactados_plus else 0

    # Desempeño por responsable (supervisión)
    ganadas = {EtapaCRM.VENTA_EXITOSA.value, EtapaCRM.CLIENTE_RECURRENTE.value}
    movs_por_responsable = Counter(
        dict(session.execute(
            select(MovimientoLead.responsable, func.count(MovimientoLead.id))
            .group_by(MovimientoLead.responsable)
        ).all())
    )
    por_responsable: dict[str, dict] = {}
    for l in leads:
        nombre = l.responsable or "Sin asignar"
        fila = por_responsable.setdefault(
            nombre, {"nombre": nombre, "leads": 0, "ganados": 0, "perdidos": 0, "movimientos": 0}
        )
        fila["leads"] += 1
        if l.etapa_crm in ganadas:
            fila["ganados"] += 1
        elif l.etapa_crm == EtapaCRM.PERDIDO.value:
            fila["perdidos"] += 1
    for nombre, fila in por_responsable.items():
        fila["movimientos"] = movs_por_responsable.get(nombre, 0)
        fila["tasa"] = round(fila["ganados"] / fila["leads"] * 100, 1) if fila["leads"] else 0
    responsables_stats = sorted(
        por_responsable.values(), key=lambda f: (-f["leads"], f["nombre"])
    )

    return templates.TemplateResponse("crm_analytics.html", {
        "request": request,
        "role": role,
        "kpis": {
            "total": total,
            "ganados": ganados,
            "perdidos": perdidos,
            "en_pipeline": total - ganados - perdidos,
            "tasa_conversion": tasa_conversion,
            "tasa_perdida": tasa_perdida,
            "calificados": contactados_plus,
        },
        "etapa_data": json.dumps(etapa_data),
        "etapa_colors": json.dumps([ETAPA_COLORS[e] for e in ETAPAS_ORDER]),
        "city_data": json.dumps(city_data),
        "budget_data": json.dumps(budget_data),
        "tipo_data": json.dumps(tipo_data),
        "monthly_labels": json.dumps(months),
        "monthly_counts": json.dumps(monthly_counts),
        "responsables_stats": responsables_stats,
    })


# ── Admin: seed demo data ─────────────────────────────────────────────────────

@router.post("/admin/seed-demo")
def seed_demo_endpoint(
    session: Session = Depends(get_session),
    _role: str = Depends(_require_admin),
):
    from app.crm_seed import seed_demo
    created = seed_demo(session)
    if created == 0:
        return {"status": "skip", "message": "Ya hay suficientes leads, no se sobreescribió."}
    return {"status": "ok", "created": created}


@router.post("/admin/seed-30")
def seed_30_endpoint(
    session: Session = Depends(get_session),
    _role: str = Depends(_require_admin),
):
    """Limpia la BD y carga los 30 leads de prueba del flujo completo."""
    from app.models import ProcessedMessage
    from scripts.seed_test_30 import LEADS
    from app.models import EtapaCRM as E, LeadStatus as LS

    session.query(MovimientoLead).delete()
    deleted_leads = session.query(Lead).delete()
    deleted_msgs = session.query(ProcessedMessage).delete()
    session.commit()

    for data in LEADS:
        d = dict(data)
        created = d.pop("created_at")
        notas = d.pop("notas", None)
        email = d.pop("email", None)
        pedidos_json = d.pop("pedidos_json", None)
        etapa_raw = d.pop("etapa_crm")
        estado_raw = d.pop("estado")
        etapa = etapa_raw.value if isinstance(etapa_raw, E) else etapa_raw
        estado = estado_raw.value if isinstance(estado_raw, LS) else estado_raw
        lead = Lead(**d, etapa_crm=etapa, estado=estado, notas=notas, email=email,
                    pedidos_json=pedidos_json, created_at=created, updated_at=created)
        session.add(lead)

    session.commit()
    total = session.query(Lead).count()
    return {"status": "ok", "deleted": deleted_leads, "created": total}


# ── Admin: limpiar base de datos ──────────────────────────────────────────────

@router.post("/admin/wipe")
def wipe_endpoint(
    confirm: str = "",
    session: Session = Depends(get_session),
    _role: str = Depends(_require_admin),
):
    """Borra TODOS los leads, movimientos y wamids procesados.

    Se usa para dejar la base limpia antes de operar en real: mientras
    convivan leads de demo con leads verdaderos no hay forma de saber
    cuáles son clientes que de verdad escribieron.

    Requiere `?confirm=BORRAR_TODO` como segunda barrera además del rol
    admin, para que una llamada accidental no vacíe producción.
    """
    from app.models import ProcessedMessage

    if confirm != "BORRAR_TODO":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Falta confirm=BORRAR_TODO",
        )

    movimientos = session.query(MovimientoLead).delete()
    leads = session.query(Lead).delete()
    procesados = session.query(ProcessedMessage).delete()
    session.commit()

    log.warning(
        "crm_base_limpiada",
        leads=leads,
        movimientos=movimientos,
        procesados=procesados,
    )
    return {
        "status": "ok",
        "leads_borrados": leads,
        "movimientos_borrados": movimientos,
        "procesados_borrados": procesados,
    }


# ── API ───────────────────────────────────────────────────────────────────────

@router.get("/api/leads")
def list_leads(
    responsable: str = "",
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    """Lista de leads. `?responsable=` filtra por dueño; `sin_asignar` los libres."""
    stmt = select(Lead).where(_mayoristas_filter())
    filtro = _clean_responsable(responsable)
    if filtro == "sin_asignar":
        stmt = stmt.where(Lead.responsable.is_(None))
    elif filtro:
        stmt = stmt.where(Lead.responsable == filtro)
    leads = session.execute(stmt.order_by(Lead.created_at.desc())).scalars().all()
    return [_lead_to_dict(l) for l in leads]


@router.get("/api/leads/{lead_id}")
def get_lead(lead_id: int, session: Session = Depends(get_session), _auth: str = Depends(_require_auth)):
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")
    return _lead_to_dict(lead)


@router.patch("/api/leads/{lead_id}/etapa")
async def update_etapa(
    lead_id: int,
    body: dict,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")
    nueva_etapa = body.get("etapa_crm")
    if nueva_etapa not in {e.value for e in EtapaCRM}:
        raise HTTPException(400, "Etapa inválida")

    etapa_previa = lead.etapa_crm
    responsable = _clean_responsable(body.get("responsable"))
    lead.etapa_crm = nueva_etapa
    if responsable:
        lead.responsable = responsable

    _registrar_movimiento(
        session, lead,
        tipo=TipoMovimiento.ETAPA.value,
        responsable=responsable or lead.responsable,
        detalle=_clean_detalle(body.get("nota")),
        etapa_desde=etapa_previa,
        etapa_hasta=nueva_etapa,
    )
    session.commit()
    _broadcast({
        "type": "etapa", "id": lead_id, "etapa_crm": nueva_etapa,
        "nombre": lead.nombre or "", "responsable": lead.responsable or "",
    })
    return _lead_to_dict(lead)


@router.patch("/api/leads/{lead_id}")
async def update_lead(
    lead_id: int,
    body: dict,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")
    identity_changed = False

    if "nombre" in body:
        raw = (body["nombre"] or "").strip()
        lead.nombre = raw[:200] or None
        identity_changed = True

    if "telefono" in body:
        raw_phone = str(body["telefono"] or "").strip()
        phone = "".join(ch for ch in raw_phone if ch.isdigit())
        if not phone:
            raise HTTPException(400, "Teléfono inválido")
        if len(phone) > 32:
            raise HTTPException(400, "Teléfono demasiado largo")
        # Unicidad: evita colisiones del unique index
        existing = session.execute(
            select(Lead).where(Lead.telefono == phone, Lead.id != lead_id)
        ).scalar_one_or_none()
        if existing:
            raise HTTPException(409, "Ese teléfono ya existe en otro lead")
        lead.telefono = phone
        identity_changed = True

    if "email" in body:
        lead.email = (body["email"] or "")[:200] or None
    if "notas" in body:
        lead.notas = (body["notas"] or "")[:2000] or None

    etapa_previa = lead.etapa_crm
    etapa_cambio = False
    if "etapa_crm" in body and body["etapa_crm"] in {e.value for e in EtapaCRM}:
        etapa_cambio = body["etapa_crm"] != lead.etapa_crm
        lead.etapa_crm = body["etapa_crm"]

    # `responsable` en el PATCH general: string vacío = desasignar.
    responsable_previo = lead.responsable
    responsable_cambio = False
    if "responsable" in body:
        nuevo = _clean_responsable(body["responsable"])
        responsable_cambio = nuevo != lead.responsable
        lead.responsable = nuevo

    # Al desasignar, quien firma es el responsable saliente si no hay `autor`.
    autor = _clean_responsable(body.get("autor")) or lead.responsable or responsable_previo
    if responsable_cambio:
        _registrar_movimiento(
            session, lead,
            tipo=TipoMovimiento.ASIGNACION.value,
            responsable=autor,
            detalle=(
                f"Responsable asignado: {lead.responsable}"
                if lead.responsable else "Lead sin responsable"
            ),
        )
    if etapa_cambio:
        _registrar_movimiento(
            session, lead,
            tipo=TipoMovimiento.ETAPA.value,
            responsable=autor,
            etapa_desde=etapa_previa,
            etapa_hasta=lead.etapa_crm,
        )
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(409, "Conflicto al guardar (teléfono duplicado)")

    _broadcast({
        "type": "etapa", "id": lead_id, "etapa_crm": lead.etapa_crm,
        "nombre": lead.nombre or "", "responsable": lead.responsable or "",
    })
    if responsable_cambio:
        _broadcast({
            "type": "responsable", "id": lead_id, "responsable": lead.responsable or "",
        })
    if identity_changed:
        _broadcast({
            "type": "identity",
            "id": lead_id,
            "nombre": lead.nombre or "",
            "telefono": lead.telefono,
        })
    return _lead_to_dict(lead)


@router.delete("/api/leads/{lead_id}")
async def delete_lead(
    lead_id: int,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")
    session.delete(lead)
    session.commit()
    _broadcast({"type": "delete", "id": lead_id})
    return {"status": "ok"}


# ── Responsable (asignación manual) ───────────────────────────────────────────

@router.put("/api/leads/{lead_id}/responsable")
async def asignar_responsable(
    lead_id: int,
    body: dict,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    """Asigna manualmente el responsable de un lead y lo deja en la bitácora."""
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")

    nuevo = _clean_responsable(body.get("responsable"), required=True)
    anterior = lead.responsable
    lead.responsable = nuevo
    # `autor` permite que un supervisor reasigne a nombre propio.
    autor = _clean_responsable(body.get("autor")) or nuevo
    detalle = _clean_detalle(body.get("nota")) or (
        f"Reasignado de {anterior} a {nuevo}" if anterior and anterior != nuevo
        else f"Responsable asignado: {nuevo}"
    )
    _registrar_movimiento(
        session, lead,
        tipo=TipoMovimiento.ASIGNACION.value,
        responsable=autor,
        detalle=detalle,
    )
    session.commit()
    _broadcast({"type": "responsable", "id": lead_id, "responsable": nuevo})
    return _lead_to_dict(lead)


@router.delete("/api/leads/{lead_id}/responsable")
async def quitar_responsable(
    lead_id: int,
    autor: str = "",
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    """Deja el lead sin responsable (queda registrado quién lo liberó)."""
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")

    anterior = lead.responsable
    lead.responsable = None
    _registrar_movimiento(
        session, lead,
        tipo=TipoMovimiento.ASIGNACION.value,
        responsable=_clean_responsable(autor) or anterior,
        detalle=f"Responsable retirado: {anterior}" if anterior else "Lead sin responsable",
    )
    session.commit()
    _broadcast({"type": "responsable", "id": lead_id, "responsable": ""})
    return _lead_to_dict(lead)


@router.get("/api/responsables")
def listar_responsables(
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    """Responsables conocidos + cuántos leads lleva cada uno (para supervisión)."""
    rows = session.execute(
        select(Lead.responsable, func.count(Lead.id))
        .where(Lead.responsable.is_not(None), _mayoristas_filter())
        .group_by(Lead.responsable)
        .order_by(func.count(Lead.id).desc())
    ).all()
    conocidos = {nombre for nombre, _ in rows}
    historicos = session.execute(
        select(MovimientoLead.responsable).distinct()
    ).scalars().all()
    extra = sorted(n for n in historicos if n and n not in conocidos)
    return {
        "responsables": [{"nombre": n, "leads": c} for n, c in rows]
                        + [{"nombre": n, "leads": 0} for n in extra],
        "sin_asignar": session.execute(
            select(func.count(Lead.id)).where(
                Lead.responsable.is_(None), _mayoristas_filter()
            )
        ).scalar_one(),
    }


# ── Bitácora de movimientos ───────────────────────────────────────────────────

@router.get("/api/leads/{lead_id}/movimientos")
def historial_lead(
    lead_id: int,
    limit: int = 50,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")
    return _movimientos_de(session, lead_id, limit=max(1, min(limit, 200)))


@router.post("/api/leads/{lead_id}/movimientos", status_code=status.HTTP_201_CREATED)
async def crear_movimiento(
    lead_id: int,
    body: dict,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    """Anotación manual de supervisión sobre el lead."""
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")

    tipo = body.get("tipo") or TipoMovimiento.NOTA.value
    if tipo not in TIPOS_MOVIMIENTO:
        raise HTTPException(400, "Tipo de movimiento inválido")
    responsable = _clean_responsable(body.get("responsable"), required=True)
    detalle = _clean_detalle(body.get("detalle"))
    if not detalle:
        raise HTTPException(400, "El detalle del movimiento es obligatorio")

    mov = _registrar_movimiento(
        session, lead, tipo=tipo, responsable=responsable, detalle=detalle,
    )
    assert mov is not None  # responsable es obligatorio arriba
    session.commit()
    session.refresh(mov)
    return _movimiento_to_dict(mov)


@router.get("/api/movimientos")
def historial_global(
    responsable: str = "",
    tipo: str = "",
    limit: int = 100,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    """Bitácora global, filtrable por responsable y tipo."""
    stmt = select(MovimientoLead)
    filtro = _clean_responsable(responsable)
    if filtro:
        stmt = stmt.where(MovimientoLead.responsable == filtro)
    if tipo:
        if tipo not in TIPOS_MOVIMIENTO:
            raise HTTPException(400, "Tipo de movimiento inválido")
        stmt = stmt.where(MovimientoLead.tipo == tipo)
    stmt = stmt.order_by(
        MovimientoLead.created_at.desc(), MovimientoLead.id.desc()
    ).limit(max(1, min(limit, 500)))
    return [_movimiento_to_dict(m) for m in session.execute(stmt).scalars().all()]


# ── Pedidos ───────────────────────────────────────────────────────────────────

@router.post("/api/leads/{lead_id}/pedidos")
async def add_pedido(
    lead_id: int,
    body: dict,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")
    pedidos = _parse_pedidos(lead.pedidos_json)
    nuevo = {
        "numero": len(pedidos) + 1,
        "descripcion": (body.get("descripcion") or "")[:500],
        "precio": (body.get("precio") or "")[:100],
        "unidades": (body.get("unidades") or "")[:100],
        "fecha": body.get("fecha") or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    }
    pedidos.append(nuevo)
    lead.pedidos_json = json.dumps(pedidos, ensure_ascii=False)

    responsable = _clean_responsable(body.get("responsable"))
    if responsable:
        lead.responsable = responsable
    resumen = " · ".join(
        p for p in [nuevo["descripcion"], nuevo["precio"], nuevo["unidades"]] if p
    )
    _registrar_movimiento(
        session, lead,
        tipo=TipoMovimiento.VENTA.value,
        responsable=responsable or lead.responsable,
        detalle=f"Pedido #{nuevo['numero']} registrado" + (f": {resumen}" if resumen else ""),
    )
    session.commit()
    return _lead_to_dict(lead)


@router.delete("/api/leads/{lead_id}/pedidos/{index}")
async def delete_pedido(
    lead_id: int,
    index: int,
    responsable: str = "",
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")
    pedidos = _parse_pedidos(lead.pedidos_json)
    if index < 0 or index >= len(pedidos):
        raise HTTPException(400, "Índice de pedido inválido")
    eliminado = pedidos.pop(index)
    _registrar_movimiento(
        session, lead,
        tipo=TipoMovimiento.VENTA.value,
        responsable=_clean_responsable(responsable) or lead.responsable,
        detalle=f"Pedido #{eliminado.get('numero', index + 1)} eliminado",
    )
    for i, p in enumerate(pedidos):
        p["numero"] = i + 1
    lead.pedidos_json = json.dumps(pedidos, ensure_ascii=False) if pedidos else None
    session.commit()
    return _lead_to_dict(lead)


# ── Catálogo (administración) ────────────────────────────────────────────────
#
# El catálogo tiene dos superficies: este lado, donde Crazy Kids mantiene las
# referencias, y el portal público (`catalog_router`) donde el mayorista pide.
# La lógica compartida vive en `catalog_service` para que no se desincronicen.

@router.get("/catalogo", response_class=HTMLResponse)
def catalogo_admin(
    request: Request,
    session: Session = Depends(get_session),
    role: str = Depends(_require_auth),
):
    productos = cs.listar_productos(session, solo_activos=False)
    pedidos = session.execute(
        select(Pedido).order_by(Pedido.created_at.desc()).limit(50)
    ).scalars().all()

    activos = [p for p in productos if p.activo]
    return templates.TemplateResponse(
        request,
        "crm_catalogo.html",
        {
            "role": role,
            "productos": [cs.producto_to_dict(p) for p in productos],
            "pedidos": [cs.pedido_to_dict(p) for p in pedidos],
            "facetas": cs.facetas(session),
            "categoria_labels": cs.CATEGORIA_LABELS,
            "genero_labels": cs.GENERO_LABELS,
            "kpis": {
                "referencias": len(activos),
                "colecciones": len({p.coleccion for p in activos if p.coleccion}),
                "agotados": sum(
                    1 for p in activos
                    if p.stock_estado in (EstadoStock.AGOTADO.value, EstadoStock.BAJO.value)
                ),
                "pedidos_abiertos": sum(
                    1 for p in pedidos
                    if p.estado in (EstadoPedido.ENVIADO.value, EstadoPedido.COTIZADO.value)
                ),
                "unidades_pedidas": sum(
                    p.total_unidades for p in pedidos
                    if p.estado != EstadoPedido.CANCELADO.value
                ),
            },
        },
    )


@router.get("/api/productos")
def api_listar_productos(
    incluir_inactivos: bool = True,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    productos = cs.listar_productos(session, solo_activos=not incluir_inactivos)
    return [cs.producto_to_dict(p) for p in productos]


def _aplicar_campos_producto(producto: Producto, body: dict) -> None:
    """Copia los campos editables del body al producto.

    Las listas (tallas, colores) llegan como array y se guardan como JSON;
    aceptamos también string separado por comas porque el formulario del CRM
    permite escribirlas de corrido, que es como las dicta el area de compras.
    """
    def _lista(valor):
        if isinstance(valor, list):
            return [str(v).strip() for v in valor if str(v).strip()]
        return [v.strip() for v in str(valor or "").split(",") if v.strip()]

    if "referencia" in body:
        ref = str(body["referencia"]).strip().upper()[:40]
        if not ref:
            raise HTTPException(400, "La referencia es obligatoria")
        producto.referencia = ref
    if "nombre" in body:
        nombre = str(body["nombre"]).strip()[:200]
        if not nombre:
            raise HTTPException(400, "El nombre es obligatorio")
        producto.nombre = nombre
    if "categoria" in body:
        producto.categoria = str(body["categoria"]).strip().lower()[:40] or "camiseta"
    if "genero" in body:
        producto.genero = str(body["genero"]).strip().lower()[:20] or "unisex"
    if "coleccion" in body:
        producto.coleccion = str(body["coleccion"]).strip()[:80] or None
    if "descripcion" in body:
        producto.descripcion = str(body["descripcion"]).strip()[:600] or None
    if "material" in body:
        producto.material = str(body["material"]).strip()[:120] or None
    if "tallas" in body:
        producto.tallas_json = json.dumps(_lista(body["tallas"]), ensure_ascii=False)
    if "colores" in body:
        producto.colores_json = json.dumps(_lista(body["colores"]), ensure_ascii=False)
    for campo in ("precio_mayorista", "precio_sugerido", "curva_minima", "orden"):
        if campo in body:
            try:
                setattr(producto, campo, max(0, int(body[campo] or 0)))
            except (TypeError, ValueError):
                raise HTTPException(400, f"{campo} debe ser un número") from None
    if "empaque" in body:
        producto.empaque = str(body["empaque"]).strip()[:80] or None
    if "stock_estado" in body:
        valor = str(body["stock_estado"]).strip().lower()
        if valor not in {e.value for e in EstadoStock}:
            raise HTTPException(400, f"Estado de stock inválido: {valor}")
        producto.stock_estado = valor
    if "imagen_url" in body:
        producto.imagen_url = str(body["imagen_url"]).strip()[:500] or None
    if "activo" in body:
        producto.activo = bool(body["activo"])
    if "destacado" in body:
        producto.destacado = bool(body["destacado"])


@router.post("/api/productos", status_code=status.HTTP_201_CREATED)
def api_crear_producto(
    body: dict,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_admin),
):
    producto = Producto(referencia="", nombre="")
    _aplicar_campos_producto(producto, body)
    session.add(producto)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(409, f"Ya existe la referencia {body.get('referencia')}") from None
    return cs.producto_to_dict(producto)


@router.patch("/api/productos/{producto_id}")
def api_editar_producto(
    producto_id: int,
    body: dict,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_admin),
):
    producto = session.get(Producto, producto_id)
    if not producto:
        raise HTTPException(404, "Producto no encontrado")
    _aplicar_campos_producto(producto, body)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(409, "Esa referencia ya existe en otro producto") from None
    return cs.producto_to_dict(producto)


@router.delete("/api/productos/{producto_id}")
def api_borrar_producto(
    producto_id: int,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_admin),
):
    """Baja lógica, no física.

    Los pedidos históricos guardan snapshot de referencia y precio, así que
    borrar de verdad no los rompería, pero sí perdería la trazabilidad de qué
    se vendió alguna vez. Desactivar lo saca del portal y lo deja auditable.
    """
    producto = session.get(Producto, producto_id)
    if not producto:
        raise HTTPException(404, "Producto no encontrado")
    producto.activo = False
    session.commit()
    return {"ok": True, "desactivado": producto.referencia}


@router.post("/api/productos/seed")
def api_seed_catalogo(
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_admin),
):
    """Carga las referencias de muestra. Idempotente: no duplica."""
    from app.catalog_seed import seed_catalogo

    creados = seed_catalogo(session)
    return {"ok": True, "creados": creados}


# ── Pedidos del catálogo ─────────────────────────────────────────────────────

@router.get("/api/pedidos")
def api_listar_pedidos(
    estado: str = "",
    lead_id: int | None = None,
    limite: int = 100,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    stmt = select(Pedido).order_by(Pedido.created_at.desc())
    if estado:
        stmt = stmt.where(Pedido.estado == estado)
    if lead_id is not None:
        stmt = stmt.where(Pedido.lead_id == lead_id)
    pedidos = session.execute(stmt.limit(max(1, min(limite, 500)))).scalars().all()
    return [cs.pedido_to_dict(p) for p in pedidos]


@router.get("/api/leads/{lead_id}/pedidos-catalogo")
def api_pedidos_de_lead(
    lead_id: int,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    return [cs.pedido_to_dict(p) for p in cs.pedidos_de_lead(session, lead_id)]


@router.patch("/api/pedidos/{pedido_id}")
async def api_actualizar_pedido(
    pedido_id: int,
    body: dict,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    """Cambia el estado del pedido y refleja el avance en el pipeline del lead.

    Es el enganche que evita el doble trabajo: el vendedor marca "cotizado"
    una vez, y la etapa del lead se mueve sola. Solo avanza: nunca devuelve
    un lead que ya estaba más adelante.
    """
    pedido = session.get(Pedido, pedido_id)
    if not pedido:
        raise HTTPException(404, "Pedido no encontrado")

    if "estado" in body:
        nuevo = str(body["estado"]).strip().lower()
        if nuevo not in {e.value for e in EstadoPedido}:
            raise HTTPException(400, f"Estado inválido: {nuevo}")
        anterior = pedido.estado
        pedido.estado = nuevo

        etapa_objetivo = {
            EstadoPedido.COTIZADO.value: EtapaCRM.COTIZACION.value,
            EstadoPedido.CONFIRMADO.value: EtapaCRM.PENDIENTE_PAGO.value,
        }.get(nuevo)

        if etapa_objetivo and pedido.lead is not None:
            lead = pedido.lead
            orden = [e.value for e in ETAPAS_ORDER]
            actual_idx = orden.index(lead.etapa_crm) if lead.etapa_crm in orden else -1
            objetivo_idx = orden.index(etapa_objetivo)
            if objetivo_idx > actual_idx:
                etapa_desde = lead.etapa_crm
                lead.etapa_crm = etapa_objetivo
                _registrar_movimiento(
                    session, lead,
                    tipo=TipoMovimiento.ETAPA.value,
                    responsable=_clean_responsable(body.get("responsable")) or lead.responsable,
                    etapa_desde=etapa_desde,
                    etapa_hasta=etapa_objetivo,
                    detalle=f"Pedido {pedido.codigo}: {anterior} → {nuevo}",
                )

    if "nota" in body:
        pedido.nota = str(body["nota"]).strip()[:1000] or None
    responsable = _clean_responsable(body.get("responsable"))
    if responsable:
        pedido.responsable = responsable

    session.commit()
    session.refresh(pedido)
    _broadcast({"tipo": "pedido_actualizado", "id": pedido.id, "estado": pedido.estado})
    return cs.pedido_to_dict(pedido)


@router.post("/api/leads/{lead_id}/portal-link")
def api_portal_link(
    lead_id: int,
    request: Request,
    session: Session = Depends(get_session),
    _auth: str = Depends(_require_auth),
):
    """Genera (o devuelve) el enlace personalizado de catálogo del lead.

    Es lo que el vendedor pega en WhatsApp. Al abrirlo, el cliente ve el
    catálogo con su nombre y cualquier pedido que envíe queda amarrado a su
    ficha sin que nadie transcriba nada.
    """
    lead = session.get(Lead, lead_id)
    if not lead:
        raise HTTPException(404, "Lead no encontrado")
    token = cs.asegurar_portal_token(session, lead)
    session.commit()
    base = str(request.base_url).rstrip("/")
    return {
        "token": token,
        "url": f"{base}/c/{token}",
        "mensaje": (
            f"¡Hola {lead.nombre or ''}! 👋 Este es tu catálogo actualizado de "
            f"Crazy Kids. Puedes armar tu pedido ahí mismo y nos llega directo:\n"
            f"{base}/c/{token}"
        ).strip(),
    }
