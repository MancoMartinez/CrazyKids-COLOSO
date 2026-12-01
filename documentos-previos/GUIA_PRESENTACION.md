# CrazyKids — Guía de Producto
**Presentación para cliente · Abril 2026**

---

## ¿Qué es?

Un sistema completo de captación y gestión de clientes para CrazyKids, compuesto por dos partes:

1. **Bot de WhatsApp** — atiende al cliente las 24 horas, califica el tipo de comprador y recopila su información automáticamente.
2. **CRM en web** — panel privado donde el equipo de ventas ve todos los leads, los mueve por etapas del proceso comercial y registra notas de seguimiento.

---

## 1. Bot de WhatsApp — Flujo de conversación

El bot guía a cada cliente por una conversación corta con botones de selección (no texto libre). Al final, notifica automáticamente al asesor con los datos capturados.

### Pasos del flujo

```
Cliente escribe al número de WhatsApp
        ↓
1. Bienvenida + ¿Con quién hablo?
        ↓
2. ¿Cómo te podemos ayudar?
   ├── 🛍️ Compra por unidad
   │       → Redirige al asesor + envía catálogo
   └── 📦 Mayorista +6 prendas de distintas tallas
           ↓
       3. ¿Desde qué ciudad nos escribes?
           ↓
       4. ¿Ya has comprado con nosotros antes?
          ├── ✅ Sí, ya compré antes
          └── 🆕 No, primera vez
                   ↓
              5. ¿Qué tan pronto necesitas el pedido?
                 ├── 🔥 Esta semana
                 ├── 📅 Este mes
                 └── 👀 Estoy explorando
                          ↓
                   Envía catálogo + despedida
                   Notifica al asesor por WhatsApp
                   Lead queda registrado en el CRM
```

### Mensajes principales (editables en message_builder.py)

| Momento | Texto que ve el cliente |
|---|---|
| Bienvenida | "¡Hola! Bienvenido a CrazyKids ✨ Llevamos más de 20 años creando ropa infantil que los niños aman. ¿Con quién tengo el gusto de hablar?" |
| Catálogo | "¡Perfecto! Te compartimos nuestro catálogo para que lo explores 📲 Manejamos ropa de niño y niña en tallas de la 4 a la 16." |
| Despedida | "Uno de nuestros asesores se pondrá en contacto contigo muy pronto. ¡Gracias por contactar a CrazyKids! 🩷" |

---

## 2. CRM — Panel de gestión de ventas

Acceso: **https://crazykids-bot.fly.dev/crm**

El equipo inicia sesión con contraseña y ve el tablero Kanban con todos los leads organizados por etapa comercial.

### Las 11 etapas del pipeline

| # | Etapa | Qué significa |
|---|---|---|
| 1 | 🆕 Nuevo lead | El bot capturó al cliente, nadie lo ha contactado aún |
| 2 | 📞 Contactado | Un asesor ya habló con él |
| 3 | 🔥 Interesado | Mostró interés real, se está preparando cotización |
| 4 | 📄 Cotización enviada | Se le envió precio y propuesta |
| 5 | ⏳ Pendiente de pago | Aceptó, falta confirmar transferencia |
| 6 | 🏭 En preparación | Pago confirmado, pedido en producción |
| 7 | 🚚 Pedido enviado | Despachado con guía de envío |
| 8 | ✅ Venta exitosa | Recibió conforme, venta cerrada |
| 9 | 🔄 Cliente recurrente | Ha comprado más de una vez |
| 10 | ❄️ Frío / En pausa | No responde o postergó la compra |
| 11 | 🚫 Perdido | Decidió no comprar |

### Lo que puede hacer el asesor en el CRM

- **Ver** todos los leads con nombre, teléfono y ciudad en tarjetas visuales
- **Mover** un lead de etapa con un clic o arrastrando la tarjeta
- **Abrir la ficha** de cualquier cliente y ver todos sus datos: tipo de cliente, urgencia, historial
- **Agregar correo y notas** de seguimiento directamente en la ficha — se guardan automáticamente al salir del campo
- **Escribirle por WhatsApp** con un botón directo desde la ficha
- **Buscar** cualquier cliente por nombre, teléfono o ciudad
- **Ver el tablero en tiempo real** — si otro asesor mueve un lead, se actualiza sin recargar la página

---

## 3. Plataformas utilizadas

| Plataforma | Para qué se usa | Acceso |
|---|---|---|
| **Fly.io** | Servidor donde corre el bot y el CRM | https://fly.io/apps/crazykids-bot |
| **Meta / WhatsApp Cloud API** | Envío y recepción de mensajes de WhatsApp | https://developers.facebook.com |
| **Publuu** | Catálogo digital en flip-book interactivo | https://publuu.com/flip-book/997882/2370969 |
| **GitHub** (opcional) | Control de versiones del código fuente | Repositorio privado |

### Monitoreo del servidor (Fly.io)

Desde el panel de Fly.io se puede ver:
- **Estado de la máquina** — si está activa o caída
- **Logs en tiempo real** — cada mensaje que recibe el bot queda registrado
- **Métricas** — uso de CPU y memoria
- **Volumen de datos** — donde vive la base de datos SQLite

---

## 4. Textos que se pueden modificar fácilmente

Todo el texto que el bot envía está centralizado en un solo archivo: `app/message_builder.py`. No hay que tocar lógica para cambiar un mensaje.

### Ejemplos de lo que es editable:

**Opciones del menú principal**
```python
"unidad":     "🛍️ Compra por unidad"
"mayorista":  "📦 Mayorista +6 prendas de distintas tallas"
```

**Opciones de urgencia**
```python
"esta_semana": "🔥 Esta semana"
"este_mes":    "📅 Este mes"
"explorando":  "👀 Estoy explorando"
```

**Menú post-venta** (cliente que ya compró y escribe de nuevo)
```python
"Ver catálogo"
"Ubicación tienda"
"Hablar con asesor"
"Nuevo pedido"
```

**Palabras clave que el bot reconoce** (texto libre del cliente)
```
"catálogo", "ver catálogo", "ubicación", "dirección",
"asesor", "vendedor", "hablar", "reiniciar", "nuevo pedido"…
```

---

## 5. Stack técnico (resumen para el equipo)

| Componente | Tecnología |
|---|---|
| Servidor web | FastAPI (Python) |
| Base de datos | SQLite en volumen persistente |
| Hosting | Fly.io (Virginia, free tier) |
| Mensajería | WhatsApp Cloud API (Meta) |
| Frontend CRM | HTML + CSS + JavaScript vanilla |
| Actualizaciones en tiempo real | Server-Sent Events (SSE) |

---

## 6. Próximos pasos sugeridos

- [ ] Conectar número de WhatsApp real de CrazyKids (actualmente en modo sandbox)
- [ ] Definir contraseñas definitivas de acceso al CRM
- [ ] Cargar los primeros leads reales del equipo de ventas
- [ ] Configurar el texto de la dirección y link de Google Maps de la tienda
- [ ] Revisar catálogo en Publuu y confirmar que el link es el definitivo
