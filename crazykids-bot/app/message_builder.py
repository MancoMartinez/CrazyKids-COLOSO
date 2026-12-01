"""Constructores puros de payloads para la WhatsApp Cloud API.

Sin I/O, sin estado, sin dependencias externas. Totalmente testeables.
Cualquier cambio en los textos del bot se hace aquí.
"""
import unicodedata
from datetime import datetime


TIPO_CLIENTE_OPCIONES: dict[str, str] = {
    "unidad": "🛍️ Compra por unidad",
    "mayorista": "📦 Mayorista +6 prendas",
}

COMPRO_ANTES_OPCIONES: dict[str, str] = {
    "compro_si": "✅ Sí, ya compré antes",
    "compro_no": "🆕 No, primera vez",
}

URGENCIA_OPCIONES: dict[str, str] = {
    "esta_semana": "🔥 Esta semana",
    "este_mes": "📅 Este mes",
    "explorando": "👀 Estoy explorando",
}

# Menú post-venta (aparece en EN_ESPERA). Los IDs se mapean a intents
# en INTENT_FROM_MENU para el handler.
POST_SALE_MENU_OPCIONES: dict[str, str] = {
    "menu_catalogo": "Ver catálogo",
    "menu_ubicacion": "Ubicación tienda",
    "menu_asesor": "Hablar con asesor",
    "menu_reiniciar": "Nuevo pedido",
}

INTENT_FROM_MENU: dict[str, str] = {
    "menu_catalogo": "catalogo",
    "menu_ubicacion": "ubicacion",
    "menu_asesor": "asesor",
    "menu_reiniciar": "reiniciar",
}

# Texto libre → intent. Se matchea contra el texto normalizado (minúsculas,
# sin acentos, sin espacios extra).
INTENT_FROM_KEYWORD: dict[str, str] = {
    "menu": "menu",
    "menú": "menu",
    "opciones": "menu",
    "ayuda": "menu",
    "catalogo": "catalogo",
    "catálogo": "catalogo",
    "ver catalogo": "catalogo",
    "ver catálogo": "catalogo",
    "ubicacion": "ubicacion",
    "ubicación": "ubicacion",
    "direccion": "ubicacion",
    "dirección": "ubicacion",
    "tienda": "ubicacion",
    "donde estan": "ubicacion",
    "dónde están": "ubicacion",
    "asesor": "asesor",
    "vendedor": "asesor",
    "humano": "asesor",
    "persona": "asesor",
    "contacto": "asesor",
    "hablar": "asesor",
    "reiniciar": "reiniciar",
    "nuevo pedido": "reiniciar",
    "actualizar": "reiniciar",
    "actualizar datos": "reiniciar",
    "empezar de nuevo": "reiniciar",
}

_AFFIRMATIVE = {"si", "sí", "s", "yes", "ok", "dale", "confirmar", "claro"}
_NEGATIVE = {"no", "n", "cancelar", "cancela", "nada", "nel"}


def normalize(text: str) -> str:
    """Lowercase + strip + quita acentos. Para matching de keywords."""
    stripped = text.strip().lower()
    nfd = unicodedata.normalize("NFD", stripped)
    return "".join(c for c in nfd if unicodedata.category(c) != "Mn")


def detect_intent_from_text(text: str) -> str | None:
    """Intenta clasificar el texto del cliente en uno de los intents conocidos.

    Primero exact-match (tras normalizar). Si no, intenta substring match
    para cubrir frases como "quiero el catalogo porfavor".
    """
    norm = normalize(text)
    if not norm:
        return None

    keyword_norms = {normalize(k): v for k, v in INTENT_FROM_KEYWORD.items()}

    if norm in keyword_norms:
        return keyword_norms[norm]

    for kw, intent in keyword_norms.items():
        if kw in norm:
            return intent
    return None


def is_affirmative(text: str) -> bool:
    return normalize(text) in _AFFIRMATIVE


def is_negative(text: str) -> bool:
    return normalize(text) in _NEGATIVE


# --------- Constructores de payloads ---------

def text_message(to: str, body: str, *, preview_url: bool = False) -> dict:
    return {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to,
        "type": "text",
        "text": {"preview_url": preview_url, "body": body},
    }


def _interactive_list(to: str, body_text: str, section_title: str, opciones: dict[str, str],
                      button_label: str = "Seleccionar") -> dict:
    rows = [{"id": k, "title": v} for k, v in opciones.items()]
    return {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to,
        "type": "interactive",
        "interactive": {
            "type": "list",
            "body": {"text": body_text},
            "action": {
                "button": button_label,
                "sections": [{"title": section_title, "rows": rows}],
            },
        },
    }


# --------- Flujo inicial (pasos 1-4) ---------

def welcome(to: str) -> dict:
    return text_message(
        to,
        "¡Hola! Bienvenido a CrazyKids ✨ Llevamos más de 20 años creando ropa infantil "
        "que los niños aman. ¿Con quién tengo el gusto de hablar?",
    )


def ask_tipo_cliente(to: str, nombre: str) -> dict:
    return _interactive_list(
        to,
        f"¡Gracias, {nombre}! ¿Cómo te podemos ayudar hoy?",
        "Tipo de compra",
        TIPO_CLIENTE_OPCIONES,
    )


def non_mayorista_redirect(to: str) -> dict:
    return text_message(
        to,
        "¡Con gusto! Te conectamos con uno de nuestros asesores y te compartimos "
        "el catálogo para que lo explores mientras tanto 🤝",
    )


def welcome_name_ask(to: str) -> dict:
    return text_message(to, "¿Con quién tengo el gusto de hablar?")


def vendor_non_mayorista_nudge(vendor: str, *, telefono: str, timestamp: datetime) -> dict:
    wa_link = f"https://wa.me/{telefono}"
    body = (
        "🔔 *Entró un cliente de compra por unidad*\n\n"
        f"📱 {telefono}\n"
        f"🕐 {timestamp.strftime('%d/%m/%Y a las %H:%M')} UTC\n\n"
        f"Escríbele aquí 👉 {wa_link}"
    )
    return text_message(vendor, body, preview_url=True)


def ask_compro_antes(to: str) -> dict:
    return _interactive_list(
        to,
        "¿Ya has comprado con nosotros antes?",
        "Experiencia previa",
        COMPRO_ANTES_OPCIONES,
    )


def ask_urgencia(to: str) -> dict:
    return _interactive_list(
        to,
        "¿Qué tan pronto necesitas el pedido?",
        "Urgencia del pedido",
        URGENCIA_OPCIONES,
    )


def ask_ciudad(to: str) -> dict:
    return text_message(to, "¿Desde qué ciudad nos escribes?")


def catalog_intro(to: str) -> dict:
    return text_message(
        to,
        "¡Perfecto! Te compartimos nuestro catálogo para que lo explores 📲 "
        "Manejamos ropa de niño y niña en tallas de la 4 a la 16.",
    )


def catalog_link(to: str, url: str) -> dict:
    return text_message(to, url, preview_url=True)


def goodbye(to: str) -> dict:
    return text_message(
        to,
        "Uno de nuestros asesores se pondrá en contacto contigo muy pronto. "
        "¡Gracias por contactar a CrazyKids! 🩷",
    )


def unsupported_input(to: str) -> dict:
    return text_message(
        to,
        "Por favor, responde con texto o selecciona una de las opciones para "
        "poder continuar 😊",
    )


def ask_name_after_intent(to: str) -> dict:
    return text_message(
        to,
        "¡Con mucho gusto! Para poder atenderte mejor, ¿me dices tu nombre primero? 😊",
    )


def ask_city_after_intent(to: str) -> dict:
    return text_message(to, "¿Desde qué ciudad nos escribes?")


def ask_continue_after_intent(to: str) -> dict:
    return text_message(
        to,
        "¡Claro, lo tenemos en cuenta! Para atenderte mejor necesito "
        "terminar de conocerte. Continuamos 😊",
    )


# --------- EN_ESPERA / post-venta ---------

def post_sale_menu(to: str, nombre: str) -> dict:
    saludo = f"¿En qué más te podemos ayudar{', ' + nombre if nombre else ''}?"
    return _interactive_list(
        to,
        saludo,
        "Opciones",
        POST_SALE_MENU_OPCIONES,
    )


def store_location(to: str, address: str, maps_url: str) -> dict:
    body = f"📍 *Nuestra tienda*\n{address}"
    if maps_url:
        body += f"\n\n{maps_url}"
    return text_message(to, body, preview_url=bool(maps_url))


def store_location_unavailable(to: str) -> dict:
    return text_message(
        to,
        "Aún no tenemos nuestra dirección cargada por aquí. Un asesor te la "
        "compartirá apenas te contacte 🙏",
    )


def vendor_notified(to: str) -> dict:
    return text_message(
        to,
        "Listo ✅ Le avisamos a un asesor que quieres hablar con él. En un "
        "momento te escribe directamente.",
    )


def vendor_recontact_nudge(
    vendor: str,
    *,
    nombre: str,
    telefono: str,
    ciudad: str,
    timestamp: datetime,
) -> dict:
    """Nudge al vendedor: el cliente pide contacto humano."""
    wa_link = f"https://wa.me/{telefono}"
    body = (
        "🙋 *Un cliente está pidiendo asesor*\n\n"
        f"👤 {nombre or 'Todavía no nos dijo su nombre'}\n"
        f"📱 {telefono}\n"
        f"📍 {ciudad or 'Ciudad sin registrar'}\n"
        f"🕐 {timestamp.strftime('%d/%m/%Y a las %H:%M')} UTC\n\n"
        f"Escríbele aquí 👉 {wa_link}"
    )
    return text_message(vendor, body, preview_url=True)


def waiting_reminder(to: str) -> dict:
    """Se envía si el cliente escribe texto sin intent tras el cooldown.

    Más suave que el antiguo "already_registered": ofrece menú en vez de
    cerrar la conversación.
    """
    return text_message(
        to,
        "Seguimos en contacto contigo 🙌 Si quieres ver otras opciones "
        "escribe *menu* y te muestro qué más puedo hacer por ti.",
    )


def confirm_reset(to: str) -> dict:
    return text_message(
        to,
        "¿Quieres empezar un *nuevo pedido*? Esto reemplazará tus datos "
        "actuales. Responde *SÍ* para confirmar o *NO* para mantener tu info.",
    )


def confirm_reset_retry(to: str) -> dict:
    return text_message(
        to,
        "No te entendí 🙂 Responde *SÍ* para iniciar un nuevo pedido o "
        "*NO* para cancelar.",
    )


def reset_cancelled(to: str) -> dict:
    return text_message(
        to,
        "Perfecto, mantenemos tu información. Escribe *menu* cuando quieras "
        "ver otras opciones 👍",
    )


def reactivation_menu(to: str, nombre: str) -> dict:
    """Menú que se envía tras N días sin actividad."""
    saludo = f"¡Hola de nuevo{', ' + nombre if nombre else ''}! 👋 "
    body = (
        saludo
        + "Vi que nos escribiste hace un tiempo. ¿Te ayudamos a retomar?"
    )
    return _interactive_list(to, body, "Opciones", POST_SALE_MENU_OPCIONES)


# --------- Notificaciones al vendedor ---------

def vendor_lead_summary(
    to: str,
    *,
    nombre: str,
    telefono: str,
    tipo_negocio: str,
    tipo_tienda: str,
    presupuesto: str,
    ciudad: str,
    timestamp: datetime,
) -> dict:
    wa_link = f"https://wa.me/{telefono}"
    recurrente_line = f"🔁 {tipo_tienda}\n" if tipo_tienda else ""
    urgencia_line = f"⏰ Lo necesita: {presupuesto}\n" if presupuesto else ""
    body = (
        "📋 *Nuevo mayorista para CrazyKids*\n\n"
        f"👤 {nombre}\n"
        f"📱 {telefono}\n"
        f"📍 {ciudad}\n"
        + recurrente_line
        + urgencia_line
        + f"🕐 {timestamp.strftime('%d/%m/%Y a las %H:%M')} UTC\n\n"
        f"Escríbele aquí 👉 {wa_link}"
    )
    return text_message(to, body, preview_url=True)
