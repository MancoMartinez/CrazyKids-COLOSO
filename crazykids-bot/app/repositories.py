"""Repositorios: encapsulan el acceso a datos y aíslan al servicio de flujo
del ORM. Permite cambiar de SQLAlchemy a cualquier otra persistencia sin
tocar la lógica de negocio.
"""
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Lead, LeadStatus, ProcessedMessage


class LeadRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_phone(self, telefono: str) -> Lead | None:
        stmt = select(Lead).where(Lead.telefono == telefono)
        return self._session.execute(stmt).scalar_one_or_none()

    def create(self, *, telefono: str, paso_actual: int = 1) -> Lead:
        lead = Lead(
            telefono=telefono,
            paso_actual=paso_actual,
            estado=LeadStatus.EN_PROGRESO.value,
        )
        self._session.add(lead)
        self._session.flush()
        return lead

    def save(self, lead: Lead) -> Lead:
        lead.updated_at = datetime.now(timezone.utc)
        self._session.add(lead)
        self._session.flush()
        return lead

    def reset_to_paso_nombre(self, lead: Lead) -> Lead:
        """Limpia los datos capturados y devuelve el lead al paso 1.

        Se usa cuando el cliente confirma `reiniciar` en EN_ESPERA: queremos
        conservar el mismo teléfono (identidad) pero borrar respuestas para
        que el flujo vuelva a ejecutarse sin mezclar datos viejos.
        """
        lead.nombre = None
        lead.tipo_negocio = None
        lead.tipo_tienda = None
        lead.presupuesto = None
        lead.ciudad = None
        lead.paso_actual = 1  # PASO_NOMBRE: pide nombre antes de verificar mayorista
        lead.estado = LeadStatus.EN_PROGRESO.value
        lead.pendiente_confirmacion_reset = False
        lead.last_bot_reply_at = None
        return self.save(lead)


class ProcessedMessageRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def exists(self, wamid: str) -> bool:
        stmt = select(ProcessedMessage).where(ProcessedMessage.wamid == wamid)
        return self._session.execute(stmt).scalar_one_or_none() is not None

    def mark(self, wamid: str) -> None:
        self._session.add(ProcessedMessage(wamid=wamid))
        self._session.flush()
