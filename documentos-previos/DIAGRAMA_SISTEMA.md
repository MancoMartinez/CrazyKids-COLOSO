# CrazyKids — Diagrama del Sistema

```mermaid
flowchart TD
    %% ── Actores externos ──────────────────────────────────────
    Cliente(["📱 Cliente\nWhatsApp"])
    Asesor(["👤 Asesor\nCrazyKids"])

    %% ── Meta ─────────────────────────────────────────────────
    subgraph META["☁️ Meta — WhatsApp Cloud API"]
        WA["📨 WhatsApp API\nenvío / recepción de mensajes"]
    end

    %% ── Fly.io ───────────────────────────────────────────────
    subgraph FLY["🖥️ Fly.io · crazykids-bot.fly.dev"]

        subgraph BOT["Bot — Lógica conversacional"]
            Webhook["🔗 POST /webhook\nrecibe mensajes de Meta"]
            Flow["⚙️ flow.py\nmaneja el estado del cliente\npor pasos del flujo"]
            Builder["✏️ message_builder.py\nconstruye los payloads\nde respuesta"]
        end

        subgraph API["CRM — API REST"]
            Router["🗂️ crm_router.py\nGET · PATCH · POST\nsobre leads"]
            SSE["📡 SSE /events\nactualización en tiempo real\nsin recargar página"]
        end

        subgraph STORAGE["💾 Volumen persistente Fly"]
            DB[("SQLite\nleads.db\nnombre · ciudad · tipo · urgencia\nemail · notas · etapa_crm")]
        end

    end

    %% ── CRM Frontend ─────────────────────────────────────────
    subgraph CRM["🌐 CRM · /crm  —  solo acceso con contraseña"]
        Kanban["📋 Tablero Kanban\n11 etapas del pipeline\narrastrar para mover leads"]
        Panel["🪪 Ficha de cliente\nnombre · teléfono · ciudad\nemail · notas · etapa"]
        Stats["📊 Analytics\ngráficas por etapa\nChart.js"]
    end

    %% ── Servicio externo ─────────────────────────────────────
    Publuu(["📖 Publuu\nCatálogo digital\nflip-book"])

    %% ══════════════════════════════════════════════════════════
    %% FLUJO ENTRANTE — cliente escribe al bot
    %% ══════════════════════════════════════════════════════════
    Cliente -- "1· Escribe mensaje" --> WA
    WA -- "2· POST /webhook\ncon payload JSON" --> Webhook
    Webhook -- "3· Extrae texto\ny estado actual" --> Flow
    Flow -- "4· Decide respuesta\nsegún paso del flujo" --> Builder
    Builder -- "5· Payload WhatsApp\nformateado" --> WA
    WA -- "6· Entrega respuesta" --> Cliente

    %% ── Persistencia del lead ────────────────────────────────
    Flow -- "Crea / actualiza lead\nnombre · ciudad · tipo\nurgencia · paso_actual" --> DB

    %% ── Notificación al asesor ───────────────────────────────
    Flow -- "Lead nuevo completo:\nnotifica por WhatsApp\ncon link directo" --> Asesor

    %% ── Envío de catálogo ────────────────────────────────────
    Flow -- "Envía URL del catálogo" --> WA
    Publuu -. "Catálogo abre\nen el teléfono del cliente" .-> Cliente

    %% ══════════════════════════════════════════════════════════
    %% FLUJO CRM — asesor gestiona leads
    %% ══════════════════════════════════════════════════════════
    Asesor -- "Accede con contraseña" --> Kanban
    Asesor -- "Abre ficha de cliente" --> Panel

    Kanban -- "PATCH /api/leads/:id/etapa\ncambia etapa al arrastrar" --> Router
    Panel -- "PATCH /api/leads/:id\nguarda email y notas\nal salir del campo" --> Router
    Stats -- "GET /api/leads\nlista todos los leads" --> Router

    Router -- "Lee y escribe\ndatos del lead" --> DB
    Router -- "Emite evento\nal guardar cambio" --> SSE
    SSE -- "Push en tiempo real\na todos los asesores\nconectados" --> Kanban

    %% ── WhatsApp directo desde CRM ───────────────────────────
    Panel -- "Botón WhatsApp\nwa.me/573001..." --> Asesor

    %% ══════════════════════════════════════════════════════════
    %% Estilos
    %% ══════════════════════════════════════════════════════════
    style META fill:#e8f5e9,stroke:#43a047
    style FLY fill:#e3f2fd,stroke:#1e88e5
    style BOT fill:#fff9c4,stroke:#f9a825
    style API fill:#fce4ec,stroke:#e91e63
    style STORAGE fill:#ede7f6,stroke:#7b1fa2
    style CRM fill:#f3e5f5,stroke:#8e24aa
    style DB fill:#d1c4e9,stroke:#512da8
```
