# CrazyKids · WhatsApp Bot

Bot conversacional determinístico (6 pasos) que captura leads comerciales en WhatsApp y envía el resumen al vendedor. Sin IA, sin NLP — flujo fijo.

## Stack

- Python 3.11+ · FastAPI · SQLAlchemy 2 · SQLite
- `pydantic-settings` para configuración tipada
- `structlog` para logs JSON
- `httpx` para hablar con la WhatsApp Cloud API oficial
- `pytest` para la suite de tests

## Estructura

```
crazykids-bot/
├── app/
│   ├── main.py              # Entry point (FastAPI + lifespan)
│   ├── webhook.py           # Endpoints GET/POST /webhook
│   ├── webhook_parser.py    # Meta payload → IncomingMessage
│   ├── flow.py              # Máquina de estados (6 pasos)
│   ├── message_builder.py   # Payloads Cloud API (texto + list)
│   ├── whatsapp_client.py   # Cliente HTTP (Protocol + impl)
│   ├── repositories.py      # LeadRepository, ProcessedMessageRepository
│   ├── models.py            # Tablas SQLAlchemy
│   ├── schemas.py           # DTOs del dominio
│   ├── database.py          # Engine + get_session
│   ├── config.py            # Settings (pydantic-settings)
│   └── logging_setup.py     # structlog
└── tests/
    ├── test_flow.py              # unitario (máquina de estados)
    ├── test_webhook_parser.py    # unitario (parsing)
    └── test_webhook.py           # integración (TestClient + fake sender)
```

## Setup local

### 1. Instalar dependencias

```bash
cd crazykids-bot
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Crear la app en Meta for Developers

1. Ir a https://developers.facebook.com/ → **My Apps** → **Create App**.
2. Tipo: **Business**. Nombre: CrazyKids (o el que prefieras).
3. En el panel de la app: **Add Product** → **WhatsApp** → **Set up**.
4. En **WhatsApp → API Setup**:
   - Copiar el **Temporary access token** (24h) → lo vas a pegar en `WHATSAPP_TOKEN`. Para producción usa un **System User Token** permanente.
   - Copiar el **Phone number ID** del número de prueba → `WHATSAPP_PHONE_ID`.
   - Agregar tu número personal como **Recipient** de prueba (te llegará un código de verificación por WhatsApp).

### 3. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` con los valores del paso anterior. `WHATSAPP_VERIFY_TOKEN` es un string que inventas tú (e.g. `crazykids-verify-2026`) — lo volverás a usar en el paso 5.

### 4. Arrancar el bot + exponer con ngrok

En una terminal:

```bash
uvicorn app.main:app --reload --port 8000
```

En otra terminal:

```bash
ngrok http 8000
```

Copia la URL pública `https://xxxxx.ngrok-free.app`.

### 5. Registrar el webhook en Meta

En **WhatsApp → Configuration → Webhook**:

- **Callback URL**: `https://xxxxx.ngrok-free.app/webhook`
- **Verify token**: el mismo que pusiste en `WHATSAPP_VERIFY_TOKEN`
- Click **Verify and save**. Meta hará un `GET /webhook?hub.mode=subscribe&...`; si el token coincide, respondemos con el challenge y queda verificado.

Luego, en **Webhook fields**, suscríbete a `messages`.

### 6. Probar

Desde tu WhatsApp personal (el que agregaste como recipient) envía cualquier mensaje al número de prueba. Deberías ver el flujo:

1. Bienvenida + pregunta por nombre
2. Lista: tipo de negocio
3. Lista: presupuesto
4. Pregunta por ciudad
5. Link del catálogo
6. Despedida + resumen al número en `VENDOR_PHONE`

## Tests

```bash
pytest
```

Cubre: máquina de estados completa, parser de payloads, idempotencia, inputs inválidos, webhook HTTP con fake sender.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `WHATSAPP_TOKEN` | Bearer token de Meta Cloud API |
| `WHATSAPP_PHONE_ID` | Phone Number ID del número Business |
| `WHATSAPP_VERIFY_TOKEN` | Token que inventas para la verificación inicial |
| `WHATSAPP_API_VERSION` | Default: `v21.0` |
| `VENDOR_PHONE` | Destino del resumen (solo dígitos, ej: `573001234567`) |
| `CATALOG_URL` | URL del flipbook público |
| `DATABASE_URL` | Default: `sqlite:///./leads.db` |
| `LOG_LEVEL` | `DEBUG` / `INFO` / `WARNING` (default `INFO`) |
| `LOG_JSON` | `true` para JSON estructurado, `false` para consola dev |

## Notas de diseño

- **Idempotencia**: cada `wamid` se registra en `processed_messages`. Meta reintenta webhooks en fallo; sin esto un mismo mensaje avanzaría la FSM dos veces.
- **FlowService puro**: no hace I/O hacia WhatsApp. Devuelve `list[OutgoingMessage]` que el endpoint envía. Esto permite testearlo sin red.
- **MessageSender Protocol**: el webhook depende de una interfaz, no de `WhatsAppClient`. En tests se inyecta un `FakeSender`.
- **Commit antes de enviar**: la transición de estado se persiste *antes* de llamar a Meta. Si el envío falla, el lead queda en el estado correcto y Meta reintentará sin duplicar el avance.
- **SQLite + SQLAlchemy 2.0 syntax**: zero-config, suficiente para la etapa actual. Migrar a Postgres es cambiar `DATABASE_URL`.
