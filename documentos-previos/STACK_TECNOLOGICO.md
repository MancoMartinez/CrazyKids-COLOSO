# Stack Tecnológico — CrazyKids Bot

---

## Backend

| Tecnología | Rol |
|---|---|
| **Python 3.11** | Lenguaje principal |
| **FastAPI** | Framework web / API REST + Webhooks |
| **Uvicorn** | Servidor ASGI |
| **SQLAlchemy 2.0** | ORM para acceso a base de datos |
| **SQLite** | Base de datos (archivo `leads.db`) |
| **Pydantic v2** | Validación de datos y settings |
| **Structlog** | Logging estructurado (JSON en prod) |
| **Jinja2** | Templates HTML del CRM |
| **httpx** | Cliente HTTP async (llamadas a WhatsApp API) |

---

## Frontend (CRM Web)

| Tecnología | Rol |
|---|---|
| **Tailwind CSS** (CDN) | Estilos utilitarios, dark/light mode |
| **Chart.js 4.4** | Gráficos en panel de Analytics |
| **SortableJS 1.15** | Drag & drop en vista Kanban |
| **Vanilla JS** | Lógica de UI (sin framework) |

---

## Infraestructura

| Tecnología | Rol |
|---|---|
| **Docker** | Containerización de la app |
| **Fly.io** | Hosting en la nube (región Virginia) |
| **Volumen persistente Fly** | Almacenamiento de la base de datos SQLite |

---

## Integraciones Externas

| Servicio | Rol |
|---|---|
| **WhatsApp Cloud API (Meta)** | Canal de mensajería con clientes |
| **Publuu** | Hosting del catálogo digital (flip-book) |

---

## Testing

| Tecnología | Rol |
|---|---|
| **pytest** | Suite de tests (64 tests) |

---

**Resumen**: app Python monolítica — API + bot + CRM en un solo contenedor Docker sobre Fly.io, sin frameworks JS pesados ni servicios de terceros adicionales.
