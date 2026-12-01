"""Tests unitarios de la máquina de estados (sin I/O, sin red)."""
from datetime import datetime, timedelta, timezone

from app import message_builder as mb
from app.flow import FlowService
from app.repositories import LeadRepository, ProcessedMessageRepository
from app.schemas import IncomingMessage, IncomingType


TELEFONO = "573001111111"
VENDOR = "573000000000"
CATALOG = "https://publuu.com/flip-book/997882/2214939"
STORE_ADDR = "Cra 10 #20-30, Medellín"
STORE_MAPS = "https://maps.google.com/?q=test"


def _flow(
    session,
    *,
    store_address: str = STORE_ADDR,
    store_maps_url: str = STORE_MAPS,
    silence_window_minutes: int = 30,
    reactivation_days: int = 7,
) -> FlowService:
    return FlowService(
        leads=LeadRepository(session),
        processed=ProcessedMessageRepository(session),
        vendor_phones=[VENDOR],
        catalog_url=CATALOG,
        store_address=store_address,
        store_maps_url=store_maps_url,
        silence_window_minutes=silence_window_minutes,
        reactivation_days=reactivation_days,
    )


def _text(body: str, wamid: str, *, telefono: str = TELEFONO) -> IncomingMessage:
    return IncomingMessage(
        message_id=wamid,
        from_phone=telefono,
        type=IncomingType.TEXT,
        text=body,
    )


def _list(reply_id: str, wamid: str, *, telefono: str = TELEFONO) -> IncomingMessage:
    return IncomingMessage(
        message_id=wamid,
        from_phone=telefono,
        type=IncomingType.INTERACTIVE_LIST,
        reply_id=reply_id,
    )


def _completar_flujo(flow: FlowService, prefix: str = "f") -> None:
    """Lleva un lead desde cero hasta EN_ESPERA (flujo mayorista completo)."""
    flow.handle(_text("hola", f"{prefix}1"))           # crea lead → PASO_NOMBRE
    flow.handle(_text("Juan", f"{prefix}2"))            # captura nombre → PASO_TIPO_CLIENTE
    flow.handle(_list("mayorista", f"{prefix}3"))       # selecciona mayorista → PASO_CIUDAD
    flow.handle(_text("Medellín", f"{prefix}4"))        # captura ciudad → PASO_COMPRO_ANTES
    flow.handle(_list("compro_si", f"{prefix}5"))       # compró antes → PASO_URGENCIA
    flow.handle(_list("esta_semana", f"{prefix}6"))     # urgencia → EN_ESPERA


# ========= bienvenida / paso nombre =========

def test_primer_mensaje_crea_lead_y_envia_bienvenida_con_pregunta_nombre(session):
    flow = _flow(session)
    out = flow.handle(_text("hola", "w1"))

    assert len(out) == 1
    assert out[0].to == TELEFONO
    body = out[0].payload["text"]["body"]
    assert "CrazyKids" in body
    assert "gusto de hablar" in body

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead is not None
    assert lead.paso_actual == 1  # PASO_NOMBRE
    assert lead.nombre is None


def test_paso_1_guarda_nombre_y_pregunta_tipo_cliente(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    out = flow.handle(_text("Juan Pérez", "w2"))

    assert len(out) == 1
    assert out[0].payload["type"] == "interactive"
    assert "Juan Pérez" in out[0].payload["interactive"]["body"]["text"]

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.nombre == "Juan Pérez"
    assert lead.paso_actual == 6  # PASO_TIPO_CLIENTE


# ========= paso tipo_cliente (paso 6) =========

def test_mayorista_avanza_a_paso_ciudad(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Ana", "w2"))
    out = flow.handle(_list("mayorista", "w3"))

    assert len(out) == 1
    assert out[0].to == TELEFONO
    assert out[0].payload["type"] == "text"  # ask_ciudad

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 5  # PASO_CIUDAD
    assert lead.tipo_negocio == "📦 Mayorista +6 prendas"


def test_unidad_envia_catalogo_y_notifica_vendedor(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Ana", "w2"))
    out = flow.handle(_list("unidad", "w3"))

    assert len(out) == 3
    assert out[0].to == TELEFONO
    assert out[1].to == TELEFONO
    assert out[1].payload["text"]["body"] == CATALOG
    assert out[2].to == VENDOR
    assert "compra por unidad" in out[2].payload["text"]["body"].lower()

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 7
    assert lead.estado == "en_espera"
    assert lead.tipo_negocio == "🛍️ Compra por unidad"


def test_tipo_cliente_input_invalido_pide_reintento(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Ana", "w2"))
    out = flow.handle(_text("no sé", "w3"))

    assert len(out) == 2
    assert "Por favor" in out[0].payload["text"]["body"]
    assert out[1].payload["type"] == "interactive"

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 6  # PASO_TIPO_CLIENTE


# ========= flujo completo mayorista =========

def test_flujo_completo_transiciona_a_en_espera(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    flow.handle(_text("Medellín", "w4"))
    flow.handle(_list("compro_si", "w5"))
    out = flow.handle(_list("esta_semana", "w6"))

    assert len(out) == 4
    assert [o.to for o in out] == [TELEFONO, TELEFONO, TELEFONO, VENDOR]
    assert out[1].payload["text"]["body"] == CATALOG
    body_vendedor = out[3].payload["text"]["body"]
    assert "Juan" in body_vendedor
    assert "Medellín" in body_vendedor
    assert "wa.me/573001111111" in body_vendedor

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.estado == "en_espera"
    assert lead.paso_actual == 7
    assert lead.ciudad == "Medellín"
    assert lead.tipo_tienda == "✅ Sí, ya compré antes"
    assert lead.presupuesto == "🔥 Esta semana"
    assert lead.last_bot_reply_at is not None


# ========= pasos intermedios =========

def test_paso_ciudad_guarda_y_avanza_a_compro_antes(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    out = flow.handle(_text("Cali", "w4"))

    assert len(out) == 1
    assert out[0].payload["type"] == "interactive"
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.ciudad == "Cali"
    assert lead.paso_actual == 2  # PASO_COMPRO_ANTES


def test_paso_compro_antes_rechaza_texto_libre(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    flow.handle(_text("Medellín", "w4"))
    out = flow.handle(_text("no sé", "w5"))

    assert len(out) == 2
    assert "Por favor" in out[0].payload["text"]["body"]
    assert out[1].payload["type"] == "interactive"
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 2  # PASO_COMPRO_ANTES


def test_paso_urgencia_rechaza_texto_libre(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    flow.handle(_text("Medellín", "w4"))
    flow.handle(_list("compro_no", "w5"))
    out = flow.handle(_text("lo antes posible", "w6"))

    assert len(out) == 2
    assert "Por favor" in out[0].payload["text"]["body"]
    assert out[1].payload["type"] == "interactive"
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 4  # PASO_URGENCIA


# ========= idempotencia / casos borde =========

def test_mensaje_duplicado_se_ignora(session):
    flow = _flow(session)
    flow.handle(_text("hola", "dup"))
    out2 = flow.handle(_text("hola", "dup"))
    assert out2 == []


def test_paso_nombre_rechaza_input_no_texto(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    out = flow.handle(IncomingMessage(
        message_id="w2",
        from_phone=TELEFONO,
        type=IncomingType.UNSUPPORTED,
    ))
    assert "Por favor" in out[0].payload["text"]["body"]

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1
    assert lead.nombre is None


def test_nombre_vacio_pide_reintento(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    out = flow.handle(_text("   ", "w2"))
    assert "Por favor" in out[0].payload["text"]["body"]
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1


def test_opciones_interactivas_respetan_limite_de_titulo():
    for title in mb.TIPO_CLIENTE_OPCIONES.values():
        assert len(title) <= 24, f"Muy largo: {title!r}"
    for title in mb.COMPRO_ANTES_OPCIONES.values():
        assert len(title) <= 24, f"Muy largo: {title!r}"
    for title in mb.URGENCIA_OPCIONES.values():
        assert len(title) <= 24, f"Muy largo: {title!r}"
    for title in mb.POST_SALE_MENU_OPCIONES.values():
        assert len(title) <= 24, f"Muy largo: {title!r}"


# ========= EN_ESPERA: silencio / recordatorio =========

def test_mensaje_sin_intent_dentro_de_cooldown_guarda_silencio(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_text("ok gracias", "w7"))
    assert out == []


def test_mensaje_sin_intent_despues_de_cooldown_envia_recordatorio(session):
    flow = _flow(session)
    _completar_flujo(flow)
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    lead.last_bot_reply_at = datetime.now(timezone.utc) - timedelta(minutes=45)
    session.flush()

    out = flow.handle(_text("oye estás ahí?", "w7"))
    assert len(out) == 1
    assert "menu" in out[0].payload["text"]["body"].lower()


# ========= EN_ESPERA: intents por keyword =========

def test_intent_menu_envia_lista_post_venta(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_text("menu", "w7"))
    assert len(out) == 1
    assert out[0].payload["type"] == "interactive"
    rows = out[0].payload["interactive"]["action"]["sections"][0]["rows"]
    row_ids = {r["id"] for r in rows}
    assert row_ids == set(mb.POST_SALE_MENU_OPCIONES.keys())


def test_intent_catalogo_reenvia_link(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_text("catalogo por favor", "w7"))
    assert len(out) == 2
    assert out[1].payload["text"]["body"] == CATALOG


def test_intent_ubicacion_envia_direccion(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_text("dónde están ubicados?", "w7"))
    assert len(out) == 1
    body = out[0].payload["text"]["body"]
    assert STORE_ADDR in body
    assert STORE_MAPS in body


def test_intent_ubicacion_sin_direccion_configurada(session):
    flow = _flow(session, store_address="", store_maps_url="")
    _completar_flujo(flow)
    out = flow.handle(_text("ubicación", "w7"))
    assert len(out) == 1
    assert "dirección" in out[0].payload["text"]["body"].lower()


def test_intent_asesor_notifica_vendedor_y_confirma_cliente(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_text("quiero hablar con un asesor", "w7"))
    assert len(out) == 2
    assert out[0].to == TELEFONO
    assert out[1].to == VENDOR
    vendor_body = out[1].payload["text"]["body"]
    assert "pidiendo asesor" in vendor_body
    assert "wa.me/573001111111" in vendor_body


def test_intent_menu_via_lista_interactiva(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_list("menu_catalogo", "w7"))
    assert len(out) == 2
    assert out[1].payload["text"]["body"] == CATALOG


# ========= EN_ESPERA: reiniciar con confirmación =========

def test_reiniciar_pide_confirmacion_y_no_borra_datos(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_text("reiniciar", "w7"))
    assert len(out) == 1
    assert "SÍ" in out[0].payload["text"]["body"]

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.pendiente_confirmacion_reset is True
    assert lead.nombre == "Juan"


def test_reiniciar_confirmado_con_si_resetea_y_envia_bienvenida(session):
    flow = _flow(session)
    _completar_flujo(flow)
    flow.handle(_text("reiniciar", "w7"))
    out = flow.handle(_text("SI", "w8"))

    assert len(out) == 1
    assert "CrazyKids" in out[0].payload["text"]["body"]

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1
    assert lead.estado == "en_progreso"
    assert lead.nombre is None
    assert lead.ciudad is None
    assert lead.pendiente_confirmacion_reset is False


def test_reiniciar_cancelado_con_no_mantiene_datos(session):
    flow = _flow(session)
    _completar_flujo(flow)
    flow.handle(_text("reiniciar", "w7"))
    out = flow.handle(_text("no", "w8"))

    assert len(out) == 1
    assert "mantenemos" in out[0].payload["text"]["body"].lower()

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.pendiente_confirmacion_reset is False
    assert lead.paso_actual == 7
    assert lead.nombre == "Juan"


def test_confirmacion_reset_ambigua_pide_clarificar(session):
    flow = _flow(session)
    _completar_flujo(flow)
    flow.handle(_text("reiniciar", "w7"))
    out = flow.handle(_text("tal vez", "w8"))

    assert "SÍ" in out[0].payload["text"]["body"]
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.pendiente_confirmacion_reset is True


# ========= reactivación tras N días =========

def test_reactivacion_tras_7_dias_envia_menu(session):
    flow = _flow(session, reactivation_days=7)
    _completar_flujo(flow)

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    lead.last_bot_reply_at = datetime.now(timezone.utc) - timedelta(days=8)
    session.flush()

    out = flow.handle(_text("hola", "w7"))
    assert len(out) == 1
    payload = out[0].payload
    assert payload["type"] == "interactive"
    assert "de nuevo" in payload["interactive"]["body"]["text"]

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.estado == "reactivacion"


def test_reactivacion_luego_elige_opcion_vuelve_a_en_espera(session):
    flow = _flow(session, reactivation_days=7)
    _completar_flujo(flow)
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    lead.last_bot_reply_at = datetime.now(timezone.utc) - timedelta(days=10)
    session.flush()

    flow.handle(_text("hola", "w7"))
    out = flow.handle(_list("menu_catalogo", "w8"))

    assert len(out) == 2
    assert out[1].payload["text"]["body"] == CATALOG

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.estado == "en_espera"


# ========= reiniciar durante pasos activos =========

def test_reiniciar_en_paso_activo_resetea_y_reinicia_flujo(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    out = flow.handle(_text("reiniciar", "w4"))

    assert len(out) == 1
    assert "CrazyKids" in out[0].payload["text"]["body"]

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1
    assert lead.nombre is None


# ========= aislamiento entre leads =========

def test_dos_telefonos_mantienen_leads_independientes(session):
    otro = "573002222222"
    flow = _flow(session)
    flow.handle(_text("hola", "a1", telefono=TELEFONO))
    flow.handle(_text("hola", "b1", telefono=otro))
    flow.handle(_text("Ana", "a2", telefono=TELEFONO))

    lead_a = LeadRepository(session).get_by_phone(TELEFONO)
    lead_b = LeadRepository(session).get_by_phone(otro)
    assert lead_a.nombre == "Ana"
    assert lead_b.nombre is None
    assert lead_a.paso_actual == 6  # PASO_TIPO_CLIENTE (después de capturar nombre)
    assert lead_b.paso_actual == 1  # PASO_NOMBRE


# ========= intents en pasos de captura =========

def test_paso_nombre_intent_catalogo_muestra_catalogo_y_pide_nombre(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    out = flow.handle(_text("quiero ver el catalogo", "w2"))

    assert len(out) == 3
    assert out[1].payload["text"]["body"] == CATALOG
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1
    assert lead.nombre is None


def test_paso_nombre_intent_asesor_notifica_vendedor_y_pide_nombre(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    out = flow.handle(_text("quiero un asesor", "w2"))

    assert len(out) == 3
    assert out[0].to == TELEFONO
    assert out[1].to == VENDOR
    assert "pidiendo asesor" in out[1].payload["text"]["body"]
    assert out[2].to == TELEFONO
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1
    assert lead.nombre is None


def test_paso_nombre_intent_otro_pide_nombre(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    out = flow.handle(_text("menu", "w2"))

    assert len(out) == 2
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1


def test_paso_ciudad_intent_asesor_notifica_vendedor_y_pide_ciudad(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    out = flow.handle(_text("asesor", "w4"))

    assert len(out) == 3
    assert out[1].to == VENDOR
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 5  # PASO_CIUDAD
    assert lead.ciudad is None


def test_paso_ciudad_intent_otro_pide_ciudad_de_nuevo(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    out = flow.handle(_text("menu", "w4"))

    assert len(out) == 2
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 5
    assert lead.ciudad is None


def test_paso_compro_antes_intent_catalogo_muestra_catalogo_y_repregunta(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    flow.handle(_text("Medellín", "w4"))
    out = flow.handle(_text("quiero ver el catalogo", "w5"))

    assert len(out) == 3
    assert out[1].payload["text"]["body"] == CATALOG
    assert out[2].payload["type"] == "interactive"
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 2  # PASO_COMPRO_ANTES
    assert lead.tipo_tienda is None


def test_paso_compro_antes_intent_asesor_notifica_vendedor_y_repregunta(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    flow.handle(_text("Medellín", "w4"))
    out = flow.handle(_text("asesor", "w5"))

    assert len(out) == 3
    assert out[0].to == TELEFONO
    assert out[1].to == VENDOR
    assert out[2].payload["type"] == "interactive"
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 2
    assert lead.tipo_tienda is None


def test_paso_urgencia_intent_en_texto_repregunta(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    flow.handle(_text("Medellín", "w4"))
    flow.handle(_list("compro_no", "w5"))
    out = flow.handle(_text("ubicacion", "w6"))

    assert len(out) == 2
    assert out[1].payload["type"] == "interactive"
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 4  # PASO_URGENCIA
    assert lead.presupuesto is None


def test_intent_asesor_via_lista_interactiva(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_list("menu_asesor", "w7"))

    assert len(out) == 2
    assert out[0].to == TELEFONO
    assert out[1].to == VENDOR
    assert "pidiendo asesor" in out[1].payload["text"]["body"]


def test_intent_ubicacion_via_lista_interactiva(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_list("menu_ubicacion", "w7"))

    assert len(out) == 1
    assert STORE_ADDR in out[0].payload["text"]["body"]


def test_intent_reiniciar_via_lista_interactiva(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_list("menu_reiniciar", "w7"))

    assert len(out) == 1
    assert "SÍ" in out[0].payload["text"]["body"]
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.pendiente_confirmacion_reset is True


# ========= casos adicionales =========

def test_confirmacion_reset_con_interactive_list_pide_clarificar(session):
    flow = _flow(session)
    _completar_flujo(flow)
    flow.handle(_text("reiniciar", "w7"))
    out = flow.handle(_list("menu_catalogo", "w8"))

    assert len(out) == 1
    assert "SÍ" in out[0].payload["text"]["body"]
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.pendiente_confirmacion_reset is True


def test_reactivacion_texto_sin_intent_limpia_estado_reactivacion(session):
    flow = _flow(session, reactivation_days=7)
    _completar_flujo(flow)

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    lead.last_bot_reply_at = datetime.now(timezone.utc) - timedelta(days=10)
    session.flush()

    flow.handle(_text("hola", "w7"))

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    lead.last_bot_reply_at = datetime.now(timezone.utc) - timedelta(minutes=45)
    session.flush()

    out = flow.handle(_text("no sé", "w8"))
    assert len(out) == 1
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.estado == "en_espera"


def test_en_espera_lista_interactiva_reply_id_desconocido_silencio(session):
    flow = _flow(session)
    _completar_flujo(flow)
    out = flow.handle(_list("id_inventado", "w7"))
    assert out == []


def test_en_espera_last_bot_reply_at_none_envia_recordatorio(session):
    flow = _flow(session)
    _completar_flujo(flow)

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    lead.last_bot_reply_at = None
    session.flush()

    out = flow.handle(_text("hola", "w7"))
    assert len(out) == 1
    assert "menu" in out[0].payload["text"]["body"].lower()


def test_nombre_truncado_a_200_chars(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("A" * 250, "w2"))

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.nombre is not None
    assert len(lead.nombre) == 200


def test_ciudad_truncada_a_200_chars(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))
    flow.handle(_list("mayorista", "w3"))
    flow.handle(_text("B" * 250, "w4"))

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.ciudad is not None
    assert len(lead.ciudad) == 200


def test_primer_mensaje_interactive_crea_lead_y_envia_bienvenida(session):
    flow = _flow(session)
    out = flow.handle(_list("menu_catalogo", "w1"))

    assert len(out) == 1
    assert "CrazyKids" in out[0].payload["text"]["body"]
    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1  # PASO_NOMBRE


def test_paso_tipo_cliente_con_nombre_none_no_crashea(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))
    flow.handle(_text("Juan", "w2"))

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    lead.nombre = None
    session.flush()

    out = flow.handle(_list("id_invalido", "w3"))
    assert len(out) == 2
    assert out[1].payload["type"] == "interactive"


def test_paso_desconocido_resetea_y_reinicia_flujo(session):
    flow = _flow(session)
    flow.handle(_text("hola", "w1"))

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    lead.paso_actual = 99
    session.flush()

    out = flow.handle(_text("hola", "w2"))
    assert len(out) == 1
    assert "CrazyKids" in out[0].payload["text"]["body"]

    lead = LeadRepository(session).get_by_phone(TELEFONO)
    assert lead.paso_actual == 1  # PASO_NOMBRE
