"""Lógica de catálogo y pedidos, compartida por el portal del cliente y el CRM.

Vive aparte de los routers porque las dos superficies hacen lo mismo desde
lados opuestos del mostrador: el mayorista arma un pedido en el portal, el
vendedor arma el mismo pedido en el CRM. Si la regla de curva mínima o el
cálculo de totales viviera en un router, la otra vista se desincronizaría.
"""
from __future__ import annotations

import json
import secrets
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    EstadoPedido,
    EstadoStock,
    Lead,
    Pedido,
    PedidoItem,
    Producto,
)

# Etiquetas legibles. El portal las muestra al cliente, así que el tono es
# comercial, no técnico: "Últimas unidades" vende mejor que "stock bajo".
STOCK_LABELS = {
    EstadoStock.DISPONIBLE: "Disponible",
    EstadoStock.BAJO: "Últimas unidades",
    EstadoStock.AGOTADO: "Agotado",
    EstadoStock.PREVENTA: "Preventa",
}
STOCK_TONO = {
    EstadoStock.DISPONIBLE: "ok",
    EstadoStock.BAJO: "warn",
    EstadoStock.AGOTADO: "err",
    EstadoStock.PREVENTA: "accent",
}

ESTADO_PEDIDO_LABELS = {
    EstadoPedido.BORRADOR: "Borrador",
    EstadoPedido.ENVIADO: "Enviado",
    EstadoPedido.COTIZADO: "Cotizado",
    EstadoPedido.CONFIRMADO: "Confirmado",
    EstadoPedido.CANCELADO: "Cancelado",
}

CATEGORIA_LABELS = {
    "camiseta": "Camisetas",
    "camisa": "Camisas",
    "pantalon": "Pantalones",
    "jean": "Jeans",
    "vestido": "Vestidos",
    "falda": "Faldas",
    "body": "Bodies",
    "enterizo": "Enterizos",
    "conjunto": "Conjuntos",
    "chaqueta": "Chaquetas",
    "buzo": "Buzos",
    "short": "Shorts",
    "pijama": "Pijamas",
    "accesorio": "Accesorios",
}

GENERO_LABELS = {"nino": "Niño", "nina": "Niña", "bebe": "Bebé", "unisex": "Unisex"}


# ── Serialización ────────────────────────────────────────────────────────────

def _loads(raw: str | None) -> list:
    if not raw:
        return []
    try:
        data = json.loads(raw)
    except (json.JSONDecodeError, TypeError):
        return []
    return data if isinstance(data, list) else []


def producto_to_dict(p: Producto) -> dict:
    estado = p.stock_estado
    return {
        "id": p.id,
        "referencia": p.referencia,
        "nombre": p.nombre,
        "categoria": p.categoria,
        "categoria_label": CATEGORIA_LABELS.get(p.categoria, p.categoria.title()),
        "genero": p.genero,
        "genero_label": GENERO_LABELS.get(p.genero, p.genero.title()),
        "coleccion": p.coleccion,
        "descripcion": p.descripcion,
        "material": p.material,
        "tallas": _loads(p.tallas_json),
        "colores": _loads(p.colores_json),
        "precio_mayorista": p.precio_mayorista,
        "precio_sugerido": p.precio_sugerido,
        "margen_pct": (
            round((p.precio_sugerido - p.precio_mayorista) / p.precio_mayorista * 100)
            if p.precio_mayorista and p.precio_sugerido else None
        ),
        "curva_minima": p.curva_minima,
        "empaque": p.empaque,
        "stock_estado": estado,
        "stock_label": STOCK_LABELS.get(estado, estado),
        "stock_tono": STOCK_TONO.get(estado, "cold"),
        "imagen_url": p.imagen_url,
        "activo": p.activo,
        "destacado": p.destacado,
        "orden": p.orden,
    }


def pedido_item_to_dict(i: PedidoItem) -> dict:
    return {
        "id": i.id,
        "producto_id": i.producto_id,
        "referencia": i.referencia,
        "nombre": i.nombre,
        "color": i.color,
        "talla": i.talla,
        "cantidad": i.cantidad,
        "precio_unitario": i.precio_unitario,
        "subtotal": i.subtotal,
    }


def pedido_to_dict(p: Pedido, *, con_items: bool = True) -> dict:
    data = {
        "id": p.id,
        "codigo": p.codigo,
        "lead_id": p.lead_id,
        "lead_nombre": p.lead.nombre if p.lead else None,
        "lead_telefono": p.lead.telefono if p.lead else None,
        "estado": p.estado,
        "estado_label": ESTADO_PEDIDO_LABELS.get(p.estado, p.estado),
        "canal": p.canal,
        "nota": p.nota,
        "responsable": p.responsable,
        "total_unidades": p.total_unidades,
        "total_valor": p.total_valor,
        "referencias": len({i.referencia for i in p.items}),
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "enviado_at": p.enviado_at.isoformat() if p.enviado_at else None,
    }
    if con_items:
        data["items"] = [pedido_item_to_dict(i) for i in p.items]
    return data


# ── Enlace personalizado al catálogo ─────────────────────────────────────────

def asegurar_portal_token(session: Session, lead: Lead) -> str:
    """Devuelve el token del portal del lead, generándolo la primera vez.

    Es un secreto de 16 bytes en base64-url: no adivinable, pero tampoco una
    sesión. Quien tenga el enlace ve el catálogo con el nombre del cliente ya
    puesto, que es exactamente el punto: el enlace viaja por WhatsApp
    al teléfono del mayorista. No expone datos del CRM ni permite editarlos.
    """
    if not lead.portal_token:
        lead.portal_token = secrets.token_urlsafe(16)
        session.flush()
    return lead.portal_token


# ── Consulta de catálogo ─────────────────────────────────────────────────────

def listar_productos(
    session: Session,
    *,
    solo_activos: bool = True,
    categoria: str = "",
    genero: str = "",
    coleccion: str = "",
    buscar: str = "",
) -> list[Producto]:
    stmt = select(Producto)
    if solo_activos:
        stmt = stmt.where(Producto.activo.is_(True))
    if categoria:
        stmt = stmt.where(Producto.categoria == categoria)
    if genero:
        stmt = stmt.where(Producto.genero == genero)
    if coleccion:
        stmt = stmt.where(Producto.coleccion == coleccion)
    if buscar:
        like = f"%{buscar.strip()}%"
        stmt = stmt.where(
            Producto.nombre.ilike(like) | Producto.referencia.ilike(like)
        )
    stmt = stmt.order_by(
        Producto.destacado.desc(), Producto.orden, Producto.referencia
    )
    return list(session.execute(stmt).scalars().all())


def facetas(session: Session) -> dict:
    """Valores disponibles para los filtros, con su conteo.

    Se calcula en SQL en vez de en Python porque el portal lo pide en cada
    carga y el catálogo crece por temporada.
    """
    def _contar(col):
        stmt = (
            select(col, func.count(Producto.id))
            .where(Producto.activo.is_(True))
            .group_by(col)
            .order_by(func.count(Producto.id).desc())
        )
        return [
            {"valor": v, "n": n}
            for v, n in session.execute(stmt).all()
            if v
        ]

    cats = _contar(Producto.categoria)
    for c in cats:
        c["label"] = CATEGORIA_LABELS.get(c["valor"], c["valor"].title())
    gens = _contar(Producto.genero)
    for g in gens:
        g["label"] = GENERO_LABELS.get(g["valor"], g["valor"].title())
    cols = _contar(Producto.coleccion)
    for c in cols:
        c["label"] = c["valor"]

    return {"categorias": cats, "generos": gens, "colecciones": cols}


# ── Creación de pedidos ──────────────────────────────────────────────────────

class CurvaInsuficiente(ValueError):
    """El pedido no alcanza la curva mínima de alguna referencia."""

    def __init__(self, faltantes: list[dict]) -> None:
        self.faltantes = faltantes
        detalle = ", ".join(
            f"{f['referencia']} (pediste {f['pedido']}, mínimo {f['minimo']})"
            for f in faltantes
        )
        super().__init__(f"Curva mínima no alcanzada: {detalle}")


def _siguiente_codigo(session: Session) -> str:
    """Código legible tipo CK-P-0042 para que se pueda dictar por teléfono."""
    n = session.execute(select(func.count(Pedido.id))).scalar_one() + 1
    # Colisión posible si dos pedidos se crean a la vez; el UNIQUE de la
    # columna lo atrapa y el reintento del caller resuelve.
    return f"CK-P-{n:04d}"


def crear_pedido(
    session: Session,
    *,
    lead: Lead | None,
    lineas: list[dict],
    canal: str = "portal",
    nota: str | None = None,
    responsable: str | None = None,
    estado: str = EstadoPedido.ENVIADO.value,
) -> Pedido:
    """Construye un pedido a partir de líneas `{referencia, talla, color, cantidad}`.

    Valida la curva mínima por referencia sumando todas las tallas de esa
    referencia, que es como se pide en mayoreo: la curva es "6 unidades de la
    referencia repartidas entre tallas", no 6 de cada talla.

    Precio y nombre se congelan aquí desde el producto vivo.
    """
    refs = {str(l.get("referencia", "")).strip() for l in lineas}
    refs.discard("")
    if not refs:
        raise ValueError("El pedido no tiene líneas")

    productos = {
        p.referencia: p
        for p in session.execute(
            select(Producto).where(Producto.referencia.in_(refs))
        ).scalars().all()
    }

    items: list[PedidoItem] = []
    por_referencia: dict[str, int] = {}

    for linea in lineas:
        ref = str(linea.get("referencia", "")).strip()
        prod = productos.get(ref)
        if prod is None:
            continue
        try:
            cantidad = int(linea.get("cantidad") or 0)
        except (TypeError, ValueError):
            continue
        if cantidad <= 0:
            continue

        precio = prod.precio_mayorista
        items.append(PedidoItem(
            producto_id=prod.id,
            referencia=prod.referencia,
            nombre=prod.nombre,
            color=(str(linea.get("color") or "").strip() or None),
            talla=(str(linea.get("talla") or "").strip() or None),
            cantidad=cantidad,
            precio_unitario=precio,
            subtotal=precio * cantidad,
        ))
        por_referencia[ref] = por_referencia.get(ref, 0) + cantidad

    if not items:
        raise ValueError("El pedido no tiene líneas con cantidad")

    faltantes = [
        {
            "referencia": ref,
            "pedido": total,
            "minimo": productos[ref].curva_minima,
        }
        for ref, total in por_referencia.items()
        if total < productos[ref].curva_minima
    ]
    if faltantes:
        raise CurvaInsuficiente(faltantes)

    pedido = Pedido(
        codigo=_siguiente_codigo(session),
        lead_id=lead.id if lead else None,
        estado=estado,
        canal=canal,
        nota=(nota or "").strip()[:1000] or None,
        responsable=responsable,
        enviado_at=(
            datetime.now(timezone.utc)
            if estado != EstadoPedido.BORRADOR.value else None
        ),
    )
    pedido.items = items
    pedido.recalcular()
    session.add(pedido)
    return pedido


def pedidos_de_lead(session: Session, lead_id: int) -> list[Pedido]:
    stmt = (
        select(Pedido)
        .where(Pedido.lead_id == lead_id)
        .order_by(Pedido.created_at.desc())
    )
    return list(session.execute(stmt).scalars().all())


def resumen_whatsapp(pedido: Pedido, lead: Lead | None) -> str:
    """Texto del aviso al vendedor. Cabe en un mensaje de WhatsApp y trae
    lo único que el vendedor necesita para actuar: quién, cuánto y qué."""
    quien = (lead.nombre or "Cliente sin nombre") if lead else "Cliente sin registrar"
    tel = lead.telefono if lead else "Sin teléfono"
    refs = len({i.referencia for i in pedido.items})
    total = f"${pedido.total_valor:,.0f}".replace(",", ".")
    lineas = [
        f"🛒 *{quien} acaba de armar un pedido*",
        "",
        f"Pedido {pedido.codigo}",
        f"📱 {tel}",
        f"📦 {pedido.total_unidades} unidades en {refs} referencia"
        + ("s" if refs != 1 else ""),
        f"💰 {total}",
        "",
        "*Lo que pidió:*",
    ]
    for item in pedido.items[:14]:
        detalle = " · ".join(x for x in [item.talla, item.color] if x)
        lineas.append(
            f"• {item.cantidad} de {item.referencia}"
            + (f" ({detalle})" if detalle else "")
        )
    if len(pedido.items) > 14:
        lineas.append(f"… y {len(pedido.items) - 14} líneas más")
    if pedido.nota:
        lineas += ["", f"📝 _{pedido.nota}_"]
    return "\n".join(lineas)
