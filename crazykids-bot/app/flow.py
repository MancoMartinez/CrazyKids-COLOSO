"""Máquina de estados del flujo conversacional CrazyKids.

Regla de diseño: este servicio NO hace I/O hacia WhatsApp. Devuelve una
lista de mensajes salientes que el endpoint debe enviar. Esto lo hace
100% testeable sin red ni mocks.

Estados:
    1..5        Captura de datos (nombre, tipo_negocio, tipo_tienda, presupuesto, ciudad).
    7 (EN_ESPERA)  Datos completados; vendedor ya notificado. El bot
                   responde sólo a intents (menu, catálogo, ubicación,
                   asesor, reiniciar) y respeta un cooldown de silencio
                   para no pisar la conversación humana. Tras N días sin
                   actividad reenvía un menú de reactivación.
"""
from datetime import datetime, timedelta, timezone

import structlog

from app import message_builder as mb
from app.models import EtapaCRM, Lead, LeadStatus
from app.repositories import LeadRepository, ProcessedMessageRepository
from app.schemas import IncomingMessage, IncomingType, OutgoingMessage


log = structlog.get_logger(__name__)


def _as_aware(dt: datetime | None) -> datetime | None:
    """SQLite no preserva tzinfo en algunos drivers; normalizamos a UTC."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


class FlowService:
    PASO_TIPO_CLIENTE = 6
    PASO_NOMBRE = 1
    PASO_COMPRO_ANTES = 2
    PASO_URGENCIA = 4
    PASO_CIUDAD = 5
    PASO_EN_ESPERA = 7

    def __init__(
        self,
        leads: LeadRepository,
        processed: ProcessedMessageRepository,
        *,
        vendor_phones: list[str],
        catalog_url: str,
        store_address: str = "",
        store_maps_url: str = "",
        silence_window_minutes: int = 30,
        reactivation_days: int = 7,
    ) -> None:
        self._leads = leads
        self._processed = processed
        self._vendor_phones = vendor_phones
        self._catalog_url = catalog_url
        self._store_address = store_address
        self._store_maps_url = store_maps_url
        self._cooldown = timedelta(minutes=silence_window_minutes)
        self._reactivation_threshold = timedelta(days=reactivation_days)

    # -------- entrada principal --------

    def handle(self, incoming: IncomingMessage) -> list[OutgoingMessage]:
        """Procesa un mensaje entrante y devuelve los mensajes a enviar.

        Idempotente: si el `wamid` ya fue procesado antes, devuelve [].
        Actualiza `last_bot_reply_at` cuando el bot emite respuesta al
        cliente, para alimentar el cooldown y la reactivación.
        """
        if self._processed.exists(incoming.message_id):
            log.info("mensaje_duplicado_ignorado", wamid=incoming.message_id)
            return []

        outgoing = self._route(incoming)
        self._processed.mark(incoming.message_id)

        if outgoing and any(m.to == incoming.from_phone for m in outgoing):
            lead = self._leads.get_by_phone(incoming.from_phone)
            if lead is not None:
                lead.last_bot_reply_at = datetime.now(timezone.utc)
                self._leads.save(lead)

        return outgoing

    # -------- ruteo --------

    def _route(self, incoming: IncomingMessage) -> list[OutgoingMessage]:
        lead = self._leads.get_by_phone(incoming.from_phone)

        if lead is None:
            return self._bienvenida(incoming.from_phone)

        handlers = {
            self.PASO_TIPO_CLIENTE: self._paso_tipo_cliente,
            self.PASO_NOMBRE: self._paso_nombre,
            self.PASO_COMPRO_ANTES: self._paso_compro_antes,
            self.PASO_URGENCIA: self._paso_urgencia,
            self.PASO_CIUDAD: self._paso_ciudad,
            self.PASO_EN_ESPERA: self._paso_en_espera,
        }
        handler = handlers.get(lead.paso_actual)
        if handler is None:
            log.warning("paso_desconocido_reset", paso=lead.paso_actual, telefono=lead.telefono)
            self._leads.reset_to_paso_nombre(lead)
            return [OutgoingMessage(to=lead.telefono, payload=mb.welcome(lead.telefono))]
        return handler(lead, incoming)

    # -------- captura inicial (pasos 1-4) --------

    def _bienvenida(self, telefono: str) -> list[OutgoingMessage]:
        self._leads.create(telefono=telefono, paso_actual=self.PASO_NOMBRE)
        log.info("lead_creado", telefono=telefono)
        return [OutgoingMessage(to=telefono, payload=mb.welcome(telefono))]

    def _paso_tipo_cliente(self, lead: Lead, incoming: IncomingMessage) -> list[OutgoingMessage]:
        if (
            incoming.type == IncomingType.INTERACTIVE_LIST
            and incoming.reply_id in mb.TIPO_CLIENTE_OPCIONES
        ):
            lead.tipo_negocio = mb.TIPO_CLIENTE_OPCIONES[incoming.reply_id]
            if incoming.reply_id == "mayorista":
                lead.paso_actual = self.PASO_CIUDAD
                self._leads.save(lead)
                log.info("cliente_mayorista", telefono=lead.telefono)
                return [OutgoingMessage(
                    to=lead.telefono,
                    payload=mb.ask_ciudad(lead.telefono),
                )]
            else:
                lead.paso_actual = self.PASO_EN_ESPERA
                lead.estado = LeadStatus.EN_ESPERA.value
                self._leads.save(lead)
                log.info("cliente_unidad", telefono=lead.telefono)
                ahora = datetime.now(timezone.utc)
                return [
                    OutgoingMessage(to=lead.telefono, payload=mb.non_mayorista_redirect(lead.telefono)),
                    OutgoingMessage(to=lead.telefono, payload=mb.catalog_link(lead.telefono, self._catalog_url)),
                    *[
                        OutgoingMessage(
                            to=vp,
                            payload=mb.vendor_non_mayorista_nudge(
                                vp,
                                telefono=lead.telefono,
                                timestamp=ahora,
                            ),
                        )
                        for vp in self._vendor_phones
                    ],
                ]
        if incoming.type == IncomingType.TEXT and incoming.text:
            intent = mb.detect_intent_from_text(incoming.text)
            if intent is not None:
                re_ask = OutgoingMessage(
                    to=lead.telefono,
                    payload=mb.ask_tipo_cliente(lead.telefono, lead.nombre or ""),
                )
                return self._interrupcion_por_intent(lead, intent, [re_ask])
        return [
            OutgoingMessage(to=lead.telefono, payload=mb.unsupported_input(lead.telefono)),
            OutgoingMessage(to=lead.telefono, payload=mb.ask_tipo_cliente(lead.telefono, lead.nombre or "")),
        ]

    def _paso_nombre(self, lead: Lead, incoming: IncomingMessage) -> list[OutgoingMessage]:
        texto = (incoming.text or "").strip() if incoming.type == IncomingType.TEXT else ""
        if not texto:
            return [OutgoingMessage(
                to=lead.telefono,
                payload=mb.unsupported_input(lead.telefono),
            )]
        intent = mb.detect_intent_from_text(texto)
        if intent is not None:
            re_ask = OutgoingMessage(to=lead.telefono, payload=mb.ask_name_after_intent(lead.telefono))
            return self._interrupcion_por_intent(lead, intent, [re_ask])
        lead.nombre = texto[:200]
        lead.paso_actual = self.PASO_TIPO_CLIENTE
        self._leads.save(lead)
        log.info("paso_nombre_ok", telefono=lead.telefono, nombre=lead.nombre)
        return [OutgoingMessage(
            to=lead.telefono,
            payload=mb.ask_tipo_cliente(lead.telefono, lead.nombre),
        )]

    def _paso_ciudad(self, lead: Lead, incoming: IncomingMessage) -> list[OutgoingMessage]:
        texto = (incoming.text or "").strip() if incoming.type == IncomingType.TEXT else ""
        if not texto:
            return [OutgoingMessage(
                to=lead.telefono,
                payload=mb.unsupported_input(lead.telefono),
            )]
        intent = mb.detect_intent_from_text(texto)
        if intent is not None:
            re_ask = OutgoingMessage(to=lead.telefono, payload=mb.ask_city_after_intent(lead.telefono))
            return self._interrupcion_por_intent(lead, intent, [re_ask])
        lead.ciudad = texto[:200]
        lead.paso_actual = self.PASO_COMPRO_ANTES
        self._leads.save(lead)
        log.info("paso_ciudad_ok", telefono=lead.telefono, ciudad=lead.ciudad)
        return [OutgoingMessage(
            to=lead.telefono,
            payload=mb.ask_compro_antes(lead.telefono),
        )]

    def _paso_compro_antes(self, lead: Lead, incoming: IncomingMessage) -> list[OutgoingMessage]:
        if (
            incoming.type != IncomingType.INTERACTIVE_LIST
            or incoming.reply_id not in mb.COMPRO_ANTES_OPCIONES
        ):
            if incoming.type == IncomingType.TEXT and incoming.text:
                intent = mb.detect_intent_from_text(incoming.text)
                if intent is not None:
                    re_ask = OutgoingMessage(
                        to=lead.telefono,
                        payload=mb.ask_compro_antes(lead.telefono),
                    )
                    return self._interrupcion_por_intent(lead, intent, [re_ask])
            return [
                OutgoingMessage(to=lead.telefono, payload=mb.unsupported_input(lead.telefono)),
                OutgoingMessage(to=lead.telefono, payload=mb.ask_compro_antes(lead.telefono)),
            ]
        lead.tipo_tienda = mb.COMPRO_ANTES_OPCIONES[incoming.reply_id]
        lead.paso_actual = self.PASO_URGENCIA
        self._leads.save(lead)
        log.info("paso_compro_antes_ok", telefono=lead.telefono)
        return [OutgoingMessage(
            to=lead.telefono,
            payload=mb.ask_urgencia(lead.telefono),
        )]

    def _paso_urgencia(self, lead: Lead, incoming: IncomingMessage) -> list[OutgoingMessage]:
        if (
            incoming.type != IncomingType.INTERACTIVE_LIST
            or incoming.reply_id not in mb.URGENCIA_OPCIONES
        ):
            if incoming.type == IncomingType.TEXT and incoming.text:
                intent = mb.detect_intent_from_text(incoming.text)
                if intent is not None:
                    re_ask = OutgoingMessage(
                        to=lead.telefono,
                        payload=mb.ask_urgencia(lead.telefono),
                    )
                    return self._interrupcion_por_intent(lead, intent, [re_ask])
            return [
                OutgoingMessage(to=lead.telefono, payload=mb.unsupported_input(lead.telefono)),
                OutgoingMessage(to=lead.telefono, payload=mb.ask_urgencia(lead.telefono)),
            ]
        lead.presupuesto = mb.URGENCIA_OPCIONES[incoming.reply_id]
        lead.paso_actual = self.PASO_EN_ESPERA
        lead.estado = LeadStatus.EN_ESPERA.value
        self._leads.save(lead)
        log.info("lead_en_espera", telefono=lead.telefono)

        ahora = datetime.now(timezone.utc)
        return [
            OutgoingMessage(to=lead.telefono, payload=mb.catalog_intro(lead.telefono)),
            OutgoingMessage(to=lead.telefono, payload=mb.catalog_link(lead.telefono, self._catalog_url)),
            OutgoingMessage(to=lead.telefono, payload=mb.goodbye(lead.telefono)),
            *[
                OutgoingMessage(
                    to=vp,
                    payload=mb.vendor_lead_summary(
                        vp,
                        nombre=lead.nombre or "",
                        telefono=lead.telefono,
                        tipo_negocio=lead.tipo_negocio or "",
                        tipo_tienda=lead.tipo_tienda or "",
                        presupuesto=lead.presupuesto or "",
                        ciudad=lead.ciudad or "",
                        timestamp=ahora,
                    ),
                )
                for vp in self._vendor_phones
            ],
        ]

    # -------- EN_ESPERA: intents + cooldown + reactivación --------

    def _paso_en_espera(self, lead: Lead, incoming: IncomingMessage) -> list[OutgoingMessage]:
        # Prioridad 1: resolver confirmación de reset pendiente antes que nada.
        if lead.pendiente_confirmacion_reset:
            return self._resolver_confirmacion_reset(lead, incoming)

        # Prioridad 2: si lleva N+ días sin actividad, enviar menú de reactivación.
        if self._debe_reactivar(lead):
            lead.estado = LeadStatus.REACTIVACION.value
            self._leads.save(lead)
            log.info("lead_reactivacion", telefono=lead.telefono)
            return [OutgoingMessage(
                to=lead.telefono,
                payload=mb.reactivation_menu(lead.telefono, lead.nombre or ""),
            )]

        # Prioridad 3: clasificar intent y responder.
        intent = self._extraer_intent(incoming)
        if intent is None:
            return self._silencio_o_recordatorio(lead)

        return self._ejecutar_intent(lead, intent)

    def _extraer_intent(self, incoming: IncomingMessage) -> str | None:
        if (
            incoming.type == IncomingType.INTERACTIVE_LIST
            and incoming.reply_id in mb.INTENT_FROM_MENU
        ):
            return mb.INTENT_FROM_MENU[incoming.reply_id]
        if incoming.type == IncomingType.TEXT and incoming.text:
            return mb.detect_intent_from_text(incoming.text)
        return None

    def _ejecutar_intent(self, lead: Lead, intent: str) -> list[OutgoingMessage]:
        # Si estaba en reactivación y eligió algo, volver a EN_ESPERA estándar.
        if lead.estado == LeadStatus.REACTIVACION.value:
            lead.estado = LeadStatus.EN_ESPERA.value
            self._leads.save(lead)

        if intent == "menu":
            return [OutgoingMessage(
                to=lead.telefono,
                payload=mb.post_sale_menu(lead.telefono, lead.nombre or ""),
            )]

        if intent == "catalogo":
            return [
                OutgoingMessage(to=lead.telefono, payload=mb.catalog_intro(lead.telefono)),
                OutgoingMessage(to=lead.telefono, payload=mb.catalog_link(lead.telefono, self._catalog_url)),
            ]

        if intent == "ubicacion":
            if not self._store_address:
                return [OutgoingMessage(
                    to=lead.telefono,
                    payload=mb.store_location_unavailable(lead.telefono),
                )]
            return [OutgoingMessage(
                to=lead.telefono,
                payload=mb.store_location(lead.telefono, self._store_address, self._store_maps_url),
            )]

        if intent == "asesor":
            ahora = datetime.now(timezone.utc)
            return [
                OutgoingMessage(to=lead.telefono, payload=mb.vendor_notified(lead.telefono)),
                *[
                    OutgoingMessage(
                        to=vp,
                        payload=mb.vendor_recontact_nudge(
                            vp,
                            nombre=lead.nombre or "",
                            telefono=lead.telefono,
                            ciudad=lead.ciudad or "",
                            timestamp=ahora,
                        ),
                    )
                    for vp in self._vendor_phones
                ],
            ]

        if intent == "reiniciar":
            lead.pendiente_confirmacion_reset = True
            self._leads.save(lead)
            log.info("reset_confirmacion_solicitada", telefono=lead.telefono)
            return [OutgoingMessage(to=lead.telefono, payload=mb.confirm_reset(lead.telefono))]

        # Intent desconocido (no debería ocurrir dado que detect_intent_from_text
        # solo produce keys conocidas). Fallback seguro: recordatorio suave.
        return [OutgoingMessage(to=lead.telefono, payload=mb.waiting_reminder(lead.telefono))]

    def _resolver_confirmacion_reset(
        self, lead: Lead, incoming: IncomingMessage
    ) -> list[OutgoingMessage]:
        texto = (incoming.text or "") if incoming.type == IncomingType.TEXT else ""

        if mb.is_affirmative(texto):
            self._leads.reset_to_paso_nombre(lead)
            log.info("lead_reseteado", telefono=lead.telefono)
            return [OutgoingMessage(to=lead.telefono, payload=mb.welcome(lead.telefono))]

        if mb.is_negative(texto):
            lead.pendiente_confirmacion_reset = False
            self._leads.save(lead)
            log.info("reset_cancelado", telefono=lead.telefono)
            return [OutgoingMessage(to=lead.telefono, payload=mb.reset_cancelled(lead.telefono))]

        return [OutgoingMessage(to=lead.telefono, payload=mb.confirm_reset_retry(lead.telefono))]

    def _interrupcion_por_intent(
        self, lead: Lead, intent: str, re_preguntas: list[OutgoingMessage]
    ) -> list[OutgoingMessage]:
        """Gestiona un intent recibido durante los pasos de captura (1-5).
        - 'catalogo': muestra el catálogo y re-lanza la pregunta actual.
        - 'asesor': notifica al vendedor con datos parciales y re-lanza la pregunta.
        - otros: mensaje de transición y re-lanza.
        El lead no avanza de paso en ningún caso.
        """
        msgs: list[OutgoingMessage] = []
        if intent == "catalogo":
            msgs.append(OutgoingMessage(to=lead.telefono, payload=mb.catalog_intro(lead.telefono)))
            msgs.append(OutgoingMessage(
                to=lead.telefono,
                payload=mb.catalog_link(lead.telefono, self._catalog_url),
            ))
        elif intent == "asesor":
            ahora = datetime.now(timezone.utc)
            msgs.append(OutgoingMessage(to=lead.telefono, payload=mb.vendor_notified(lead.telefono)))
            msgs.extend([
                OutgoingMessage(
                    to=vp,
                    payload=mb.vendor_recontact_nudge(
                        vp,
                        nombre=lead.nombre or "",
                        telefono=lead.telefono,
                        ciudad=lead.ciudad or "",
                        timestamp=ahora,
                    ),
                )
                for vp in self._vendor_phones
            ])
        elif intent == "reiniciar":
            self._leads.reset_to_paso_nombre(lead)
            log.info("lead_reseteado_en_paso_activo", telefono=lead.telefono)
            return [OutgoingMessage(to=lead.telefono, payload=mb.welcome(lead.telefono))]
        else:
            msgs.append(OutgoingMessage(
                to=lead.telefono,
                payload=mb.ask_continue_after_intent(lead.telefono),
            ))
        msgs.extend(re_preguntas)
        return msgs

    def _silencio_o_recordatorio(self, lead: Lead) -> list[OutgoingMessage]:
        """Dentro del cooldown → silencio (el vendedor humano está hablando).
        Después del cooldown → recordatorio suave con sugerencia de menú.
        Si el estado quedó en REACTIVACION por falta de intent, se normaliza aquí.
        """
        if lead.estado == LeadStatus.REACTIVACION.value:
            lead.estado = LeadStatus.EN_ESPERA.value
            self._leads.save(lead)

        last = _as_aware(lead.last_bot_reply_at)
        if last is not None:
            transcurrido = datetime.now(timezone.utc) - last
            if transcurrido < self._cooldown:
                log.info(
                    "silencio_selectivo",
                    telefono=lead.telefono,
                    transcurrido_seg=transcurrido.total_seconds(),
                )
                return []
        return [OutgoingMessage(to=lead.telefono, payload=mb.waiting_reminder(lead.telefono))]

    def _debe_reactivar(self, lead: Lead) -> bool:
        last = _as_aware(lead.last_bot_reply_at)
        if last is None:
            return False
        return (datetime.now(timezone.utc) - last) >= self._reactivation_threshold
