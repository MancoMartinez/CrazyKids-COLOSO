"""Parser del payload crudo de Meta → lista de IncomingMessage.

Hecho como función pura sin dependencias de framework para poder
probarlo con payloads canónicos de la documentación de Meta.
"""
from typing import Any

from app.schemas import IncomingMessage, IncomingType


def parse_webhook(payload: dict[str, Any]) -> list[IncomingMessage]:
    """Extrae los mensajes procesables del payload.

    Ignora eventos de `statuses` (delivered/read/sent) y cualquier
    estructura vacía. Devuelve [] cuando no hay mensajes.
    """
    messages: list[IncomingMessage] = []
    for entry in payload.get("entry", []) or []:
        for change in entry.get("changes", []) or []:
            value = change.get("value") or {}
            for raw in value.get("messages") or []:
                parsed = _parse_message(raw)
                if parsed is not None:
                    messages.append(parsed)
    return messages


def _parse_message(raw: dict[str, Any]) -> IncomingMessage | None:
    msg_id = raw.get("id")
    from_phone = raw.get("from")
    msg_type = raw.get("type")

    if not msg_id or not from_phone or not msg_type:
        return None

    if msg_type == "text":
        body = (raw.get("text") or {}).get("body") or ""
        return IncomingMessage(
            message_id=msg_id,
            from_phone=from_phone,
            type=IncomingType.TEXT,
            text=body,
        )

    if msg_type == "interactive":
        interactive = raw.get("interactive") or {}
        itype = interactive.get("type")
        if itype == "list_reply":
            reply_id = (interactive.get("list_reply") or {}).get("id")
            return IncomingMessage(
                message_id=msg_id,
                from_phone=from_phone,
                type=IncomingType.INTERACTIVE_LIST,
                reply_id=reply_id,
            )
        if itype == "button_reply":
            reply_id = (interactive.get("button_reply") or {}).get("id")
            return IncomingMessage(
                message_id=msg_id,
                from_phone=from_phone,
                type=IncomingType.INTERACTIVE_BUTTON,
                reply_id=reply_id,
            )

    # image, audio, sticker, location, document, video, contacts, ...
    return IncomingMessage(
        message_id=msg_id,
        from_phone=from_phone,
        type=IncomingType.UNSUPPORTED,
    )
