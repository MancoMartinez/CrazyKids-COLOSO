"""DTOs internos del dominio.

`IncomingMessage` es la vista normalizada de un mensaje entrante,
independiente del formato concreto de Meta. `OutgoingMessage` es el
par (destinatario, payload) que el cliente WhatsApp debe enviar.
"""
from dataclasses import dataclass
from enum import StrEnum


class IncomingType(StrEnum):
    TEXT = "text"
    INTERACTIVE_LIST = "interactive_list"
    INTERACTIVE_BUTTON = "interactive_button"
    UNSUPPORTED = "unsupported"


@dataclass(frozen=True)
class IncomingMessage:
    message_id: str
    from_phone: str
    type: IncomingType
    text: str | None = None
    reply_id: str | None = None


@dataclass(frozen=True)
class OutgoingMessage:
    to: str
    payload: dict
