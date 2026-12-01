"""Configuración tipada leída desde variables de entorno / archivo .env.

Usamos pydantic-settings para validar al arrancar la app: si falta una
credencial obligatoria, el proceso falla con un error claro en vez de
explotar en tiempo de ejecución durante el primer webhook.
"""
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    whatsapp_token: str = Field(..., description="Bearer token de Meta Cloud API")
    whatsapp_phone_id: str = Field(..., description="Phone Number ID del número Business")
    whatsapp_verify_token: str = Field(..., description="Verify token del webhook")
    whatsapp_app_secret: str = Field(
        default="",
        description=(
            "App Secret de la app de Meta. Se usa para validar la firma "
            "X-Hub-Signature-256 de cada POST del webhook. Si queda vacío "
            "se salta la validación (solo aceptable en desarrollo local)."
        ),
    )
    whatsapp_api_version: str = Field(default="v21.0")
    whatsapp_api_base_url: str = Field(default="https://graph.facebook.com")

    vendor_phone: str = Field(..., description="Número(s) destino del resumen de lead. Uno o varios separados por coma (ej: 573001234567,573009876543)")

    @property
    def vendor_phones(self) -> list[str]:
        return [p.strip() for p in self.vendor_phone.split(",") if p.strip()]
    catalog_url: str = Field(default="https://publuu.com/flip-book/997882/2370969")

    # Atención post-venta
    store_address: str = Field(
        default="",
        description="Dirección física de la tienda. Si está vacío, el bot responde que aún no tiene ubicación cargada.",
    )
    store_maps_url: str = Field(
        default="",
        description="URL de Google Maps de la tienda. Se incluye como link previsualizable.",
    )
    silence_window_minutes: int = Field(
        default=30,
        description="Ventana de silencio selectivo (min) tras handoff al vendedor. Evita que el bot pise la conversación humana.",
    )
    reactivation_days: int = Field(
        default=7,
        description="Días sin actividad tras los cuales el bot reactiva al cliente con menú de opciones.",
    )

    database_url: str = Field(default="sqlite:///./leads.db")

    crm_admin_password: str = Field(default="admin2025", description="Contraseña admin CRM")
    crm_vendor_password: str = Field(default="vendor2025", description="Contraseña vendedor CRM")

    log_level: str = Field(default="INFO")
    log_json: bool = Field(default=False)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Factory cacheada. La caché evita releer el .env en cada request."""
    return Settings()  # type: ignore[call-arg]
