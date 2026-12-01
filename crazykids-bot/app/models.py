"""Modelos SQLAlchemy: persistencia de leads y deduplicación de mensajes."""
from datetime import datetime, timezone
from enum import StrEnum

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class LeadStatus(StrEnum):
    EN_PROGRESO = "en_progreso"
    EN_ESPERA = "en_espera"
    REACTIVACION = "reactivacion"


class EtapaCRM(StrEnum):
    NUEVO = "nuevo"
    CONTACTADO = "contactado"
    INTERESADO = "interesado"
    COTIZACION = "cotizacion"
    PENDIENTE_PAGO = "pendiente_pago"
    EN_PREPARACION = "en_preparacion"
    ENVIADO = "enviado"
    VENTA_EXITOSA = "venta_exitosa"
    CLIENTE_RECURRENTE = "cliente_recurrente"
    FRIO = "frio"
    PERDIDO = "perdido"


class TipoMovimiento(StrEnum):
    """Clase de movimiento registrado manualmente por un asesor en el CRM."""

    ETAPA = "etapa"           # cambio de etapa en el pipeline
    ASIGNACION = "asignacion"  # se asignó / reasignó el responsable del lead
    VENTA = "venta"           # se registró un pedido / venta
    NOTA = "nota"             # anotación libre de seguimiento


class EstadoStock(StrEnum):
    """Disponibilidad de una referencia. El mayorista la ve antes de pedir."""

    DISPONIBLE = "disponible"
    BAJO = "bajo"          # queda poco: se puede pedir pero avisamos
    AGOTADO = "agotado"
    PREVENTA = "preventa"   # todavía en producción, se reserva


class EstadoPedido(StrEnum):
    """Ciclo de vida de un pedido armado desde el catálogo.

    `BORRADOR` es el carrito vivo del cliente en el portal: existe en la
    base para que no pierda la selección si cierra WhatsApp y vuelve
    después. Solo al pasar a `ENVIADO` entra al radar del vendedor.
    """

    BORRADOR = "borrador"
    ENVIADO = "enviado"
    COTIZADO = "cotizado"
    CONFIRMADO = "confirmado"
    CANCELADO = "cancelado"


class Lead(Base):
    """Un lead capturado a través del bot.

    `paso_actual` refleja el estado de la máquina:
        1=nombre, 2=tipo_negocio, 3=tipo_tienda, 4=presupuesto, 5=ciudad, 7=en_espera (post-handoff).

    `last_bot_reply_at` alimenta el cooldown de silencio selectivo y la
    ventana de reactivación tras N días de inactividad.

    `pendiente_confirmacion_reset` marca que el próximo mensaje del cliente
    se interpreta como SÍ/NO para reiniciar el flujo.
    """
    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    telefono: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    nombre: Mapped[str | None] = mapped_column(String(200), nullable=True)
    tipo_negocio: Mapped[str | None] = mapped_column(String(64), nullable=True)
    tipo_tienda: Mapped[str | None] = mapped_column(String(64), nullable=True)
    presupuesto: Mapped[str | None] = mapped_column(String(64), nullable=True)
    ciudad: Mapped[str | None] = mapped_column(String(200), nullable=True)
    estado: Mapped[str] = mapped_column(
        String(16), default=LeadStatus.EN_PROGRESO.value, nullable=False
    )
    paso_actual: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    last_bot_reply_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    pendiente_confirmacion_reset: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )
    email: Mapped[str | None] = mapped_column(String(200), nullable=True)
    notas: Mapped[str | None] = mapped_column(String(2000), nullable=True)
    pedidos_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    etapa_crm: Mapped[str] = mapped_column(
        String(32), default=EtapaCRM.NUEVO.value, nullable=False
    )
    responsable: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    portal_token: Mapped[str | None] = mapped_column(
        String(48), unique=True, index=True, nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    movimientos: Mapped[list["MovimientoLead"]] = relationship(
        back_populates="lead",
        cascade="all, delete-orphan",
        order_by="MovimientoLead.id.desc()",
    )


class MovimientoLead(Base):
    """Bitácora de supervisión: quién movió qué y cuándo.

    Cada fila la genera una acción manual del CRM (cambio de etapa,
    asignación de responsable, registro de venta o nota de seguimiento).
    `responsable` es texto libre porque el asesor escribe su nombre al
    momento de la acción: no hay tabla de usuarios en este CRM.
    """

    __tablename__ = "movimientos_lead"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    lead_id: Mapped[int] = mapped_column(
        ForeignKey("leads.id", ondelete="CASCADE"), index=True, nullable=False
    )
    tipo: Mapped[str] = mapped_column(
        String(32), default=TipoMovimiento.NOTA.value, nullable=False
    )
    responsable: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    etapa_desde: Mapped[str | None] = mapped_column(String(32), nullable=True)
    etapa_hasta: Mapped[str | None] = mapped_column(String(32), nullable=True)
    detalle: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False, index=True
    )

    lead: Mapped["Lead"] = relationship(back_populates="movimientos")


class ProcessedMessage(Base):
    """Registro de `wamid` ya procesados para garantizar idempotencia.

    Meta reintenta webhooks si fallan o tardan >20s. Sin esta tabla,
    un mismo mensaje podría avanzar la máquina de estados dos veces.
    """
    __tablename__ = "processed_messages"

    wamid: Mapped[str] = mapped_column(String(128), primary_key=True)
    processed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )


class Producto(Base):
    """Una referencia del catálogo mayorista.

    `referencia` es la llave que el negocio ya usa por WhatsApp ("CK-1042"):
    es lo que el cliente dicta por teléfono y lo que el vendedor busca. Por
    eso es única e indexada, y se copia como snapshot en cada `PedidoItem`
    si mañana se renombra o borra la referencia, los pedidos históricos
    siguen siendo legibles.

    `tallas_json` / `colores_json` guardan listas simples en JSON. Es
    deliberado: son atributos de presentación que cambian por temporada y
    no vale la pena normalizarlos en tablas hijas mientras el catálogo esté
    en el orden de cientos de referencias.

    Precios en pesos enteros (COP no usa decimales en la práctica del
    mayoreo). Guardar float aquí sería invitar a errores de redondeo en
    los totales.
    """

    __tablename__ = "productos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    referencia: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    categoria: Mapped[str] = mapped_column(String(40), default="camiseta", nullable=False, index=True)
    genero: Mapped[str] = mapped_column(String(20), default="unisex", nullable=False, index=True)
    coleccion: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    descripcion: Mapped[str | None] = mapped_column(String(600), nullable=True)
    material: Mapped[str | None] = mapped_column(String(120), nullable=True)

    tallas_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    colores_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    precio_mayorista: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    precio_sugerido: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Curva: mínimo de unidades por referencia en venta mayorista. El portal
    # bloquea el envío por debajo de este número. Es la regla comercial que
    # hoy el vendedor tiene que repetir a mano en cada conversación.
    curva_minima: Mapped[int] = mapped_column(Integer, default=6, nullable=False)
    empaque: Mapped[str | None] = mapped_column(String(80), nullable=True)

    stock_estado: Mapped[str] = mapped_column(
        String(20), default=EstadoStock.DISPONIBLE.value, nullable=False
    )
    imagen_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    destacado: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    orden: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )


class Pedido(Base):
    """Pedido armado en el portal por el cliente, o en el CRM por el vendedor.

    Es la pieza que cierra el circuito: nace en el catálogo, aterriza en la
    ficha del lead y mueve la etapa del pipeline. `canal` distingue quién lo
    armó porque el reporte comercial cambia según eso: un pedido `portal` es
    demanda entrante sin costo de vendedor.

    Los totales se guardan calculados (no derivados en cada lectura) para
    que la vista lista y el analytics no tengan que sumar los ítems de cada
    pedido en cada request.
    """

    __tablename__ = "pedidos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    codigo: Mapped[str] = mapped_column(String(24), unique=True, index=True, nullable=False)
    lead_id: Mapped[int | None] = mapped_column(
        ForeignKey("leads.id", ondelete="SET NULL"), index=True, nullable=True
    )
    estado: Mapped[str] = mapped_column(
        String(20), default=EstadoPedido.BORRADOR.value, nullable=False, index=True
    )
    canal: Mapped[str] = mapped_column(String(16), default="portal", nullable=False)

    nota: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    responsable: Mapped[str | None] = mapped_column(String(120), nullable=True)

    total_unidades: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_valor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )
    enviado_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    items: Mapped[list["PedidoItem"]] = relationship(
        back_populates="pedido",
        cascade="all, delete-orphan",
        order_by="PedidoItem.id",
    )
    lead: Mapped["Lead | None"] = relationship()

    def recalcular(self) -> None:
        """Recalcula los totales desde los ítems. Llamar antes de cada commit."""
        self.total_unidades = sum(i.cantidad for i in self.items)
        self.total_valor = sum(i.subtotal for i in self.items)


class PedidoItem(Base):
    """Una línea de pedido: referencia × color × talla × cantidad.

    `referencia`, `nombre` y `precio_unitario` son snapshots del producto al
    momento del pedido. El `producto_id` queda como enlace blando para poder
    navegar de vuelta al catálogo, pero el pedido no depende de él: si la
    referencia sale de catálogo, la línea histórica sigue completa.
    """

    __tablename__ = "pedido_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    pedido_id: Mapped[int] = mapped_column(
        ForeignKey("pedidos.id", ondelete="CASCADE"), index=True, nullable=False
    )
    producto_id: Mapped[int | None] = mapped_column(
        ForeignKey("productos.id", ondelete="SET NULL"), nullable=True
    )

    referencia: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    color: Mapped[str | None] = mapped_column(String(60), nullable=True)
    talla: Mapped[str | None] = mapped_column(String(30), nullable=True)

    cantidad: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    precio_unitario: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    subtotal: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    pedido: Mapped["Pedido"] = relationship(back_populates="items")
