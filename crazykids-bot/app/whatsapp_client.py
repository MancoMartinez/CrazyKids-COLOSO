"""Cliente HTTP para la WhatsApp Cloud API.

Se define como Protocol (`MessageSender`) para permitir sustituir por
un fake en tests sin necesidad de mocks complejos.
"""
import time
from typing import Protocol

import httpx
import structlog

from app.schemas import OutgoingMessage


log = structlog.get_logger(__name__)


class MessageSender(Protocol):
    def send(self, message: OutgoingMessage) -> None: ...


class WhatsAppClient:
    def __init__(
        self,
        *,
        token: str,
        phone_id: str,
        api_version: str = "v21.0",
        base_url: str = "https://graph.facebook.com",
        timeout: float = 10.0,
        max_retries: int = 3,
        backoff_base: float = 1.0,
    ) -> None:
        self._url = f"{base_url}/{api_version}/{phone_id}/messages"
        self._headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        }
        self._timeout = timeout
        self._max_retries = max_retries
        self._backoff_base = backoff_base

    def send(self, message: OutgoingMessage) -> None:
        """Envía un mensaje con reintentos exponenciales para fallas transientes.

        Clasificación de resultados:
        - 2xx: éxito.
        - 4xx: rechazo permanente (título inválido, destinatario no
          autorizado, token vencido). Retryar no ayuda → se loguea y
          se continúa.
        - 5xx / error de red: transiente. Reintenta hasta `max_retries`
          con backoff exponencial (`backoff_base * 2^attempt`). Si tras
          los reintentos sigue fallando, burbujea la excepción.
        """
        delay = self._backoff_base
        last_server_status: int | None = None
        last_server_body: str | None = None

        for attempt in range(self._max_retries + 1):
            try:
                response = httpx.post(
                    self._url,
                    headers=self._headers,
                    json=message.payload,
                    timeout=self._timeout,
                )
            except httpx.HTTPError as exc:
                log.warning(
                    "whatsapp_error_red",
                    to=message.to,
                    attempt=attempt,
                    error=str(exc),
                )
                if attempt < self._max_retries:
                    time.sleep(delay)
                    delay *= 2
                    continue
                log.error("whatsapp_error_red_final", to=message.to, error=str(exc))
                raise

            if response.is_success:
                log.info(
                    "mensaje_enviado",
                    to=message.to,
                    type=message.payload.get("type"),
                    status=response.status_code,
                    attempt=attempt,
                )
                return

            if 400 <= response.status_code < 500:
                log.error(
                    "whatsapp_rechazo_permanente",
                    to=message.to,
                    status=response.status_code,
                    body=response.text,
                )
                return

            last_server_status = response.status_code
            last_server_body = response.text
            log.warning(
                "whatsapp_error_servidor",
                to=message.to,
                status=response.status_code,
                attempt=attempt,
                body=response.text,
            )
            if attempt < self._max_retries:
                time.sleep(delay)
                delay *= 2
                continue

            log.error(
                "whatsapp_error_servidor_final",
                to=message.to,
                status=last_server_status,
                body=last_server_body,
            )
            response.raise_for_status()
