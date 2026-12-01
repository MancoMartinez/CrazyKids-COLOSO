# Cuánto cobrar por el sistema Crazy Kids

**Documento interno. No entra a la reunión.**
Septiembre 2026 · TRM de referencia $3.126 por dólar

---

## 1. Lo primero: deje de llamarlo bot

El error de cobro empieza en el nombre. Si dice "le hice un bot de WhatsApp", el cliente
compara contra los $300 a $5.000 dólares que cobra cualquier agencia colombiana por
conectar un chatbot a una plataforma alquilada.<sup>1</sup> Ese es el piso del mercado y
usted no construyó eso.

Lo que existe y está en producción son tres productos integrados:

| Producto | Qué es | Contra qué se compara |
|---|---|---|
| Bot de calificación en WhatsApp | Flujo con botones, califica mayorista contra minorista, captura seis campos | Chatbot de agencia |
| CRM comercial | Once etapas, tablero arrastrable, tiempo real, bitácora fechada, responsables, analítica, vista lista | CRM a medida |
| Portal de catálogo mayorista | Enlace por cliente, matriz talla por color, validación de curva mínima, pedido que entra solo al CRM | NuORDER, JOOR, RepSpark |

Verificable hoy: 9.149 líneas de código propio, 164 pruebas automáticas, cerca de 30
endpoints, sistema de diseño completo, desplegado y corriendo con el número verificado
de Crazy Kids.

Nada de eso es alquilado. No hay una plataforma de terceros cobrando por debajo.

---

## 2. Anclas de mercado

Los números que sostienen el precio. Todos con fuente.

| Referencia | Rango | Equivalente en pesos | Fuente |
|---|---|---|---|
| Chatbot WhatsApp en Colombia, agencia | USD 300 a 5.000 | $940.000 a $15,6 M | 1 |
| Implementación de agente en Colombia | Desde $4,9 M pago único, más $890.000 al mes | | 1 |
| Rango declarado del mercado colombiano | $2 M a $60 M | | 1 |
| Chatbot calificador de leads con CRM, agencia de EE. UU. | USD 15.000 a 40.000 | $46,9 M a $125 M | 2 |
| CRM a medida | USD 20.000 a 100.000 | $62,5 M a $312 M | 3 |
| NuORDER, solo la parte de catálogo | Desde USD 7.000 **al año** | $21,9 M al año | 4 |
| NuORDER, costo total a tres años | USD 75.000 a 300.000 | $234 M a $938 M | 4 |
| Desarrollador senior freelance, chatbots | USD 120 a 200 la hora | | 5 |
| Desarrollador senior en Colombia, cliente internacional | USD 80 a 150 la hora | | 6 |

Lea la línea de NuORDER dos veces. **Ellos cobran cada año lo que usted va a cobrar una
sola vez**, y solo por el catálogo. Ese es su argumento más fuerte y se usa sin
agresividad, como dato de contexto.

---

## 3. Esfuerzo real invertido

Estimación construida sobre lo que se puede contar en el repositorio, no sobre memoria.

| Frente | Horas estimadas |
|---|---|
| Bot de WhatsApp, flujo y motor de mensajes | 45 a 60 |
| CRM: modelo, tablero, tiempo real, analítica, roles | 90 a 120 |
| Catálogo: modelos, portal, curva mínima, pedidos, administración | 70 a 95 |
| Sistema de diseño e identidad de producto | 30 a 45 |
| Infraestructura, Meta, WABA, despliegue y el mes de credenciales | 35 a 50 |
| Pruebas, corrección y verificación en vivo | 25 a 35 |
| **Total** | **295 a 405 horas** |

A USD 40 la hora, una tarifa modesta para trabajo solo en la región, eso da entre USD
11.800 y 16.200. En pesos: **$37 M a $50 M**.

Esa cifra es el costo, no el precio. Sirve para saber dónde está el piso.

---

## 4. Los tres números

### Piso: $18.000.000

Cóbrelo solo si necesita cerrar ya y la relación vale más que el margen. Debajo de esto
usted está trabajando por menos de USD 25 la hora, con tres sistemas entregados y una
infraestructura montada. No baje de aquí.

### Recomendado: $32.000.000

Este es el número. Justificación de una línea para la reunión: *cuesta menos que un año
y medio de la plataforma que usan las marcas grandes, y no se paga nunca más.*

Reparto sugerido dentro de la propuesta, porque el cliente necesita ver contra qué paga:

| Componente | Valor |
|---|---|
| Bot de WhatsApp y calificación automática | $6.000.000 |
| CRM comercial completo | $12.000.000 |
| Portal de catálogo mayorista | $10.000.000 |
| Sistema de diseño e identidad de producto | $4.000.000 |
| **Total** | **$32.000.000** |

### Techo defendible: $48.000.000

Solo con estos agregados dentro del alcance escrito:

- Carga del maestro real de productos, hecha por usted y no por ellos
- Dos sesiones de capacitación grabadas para el equipo
- Noventa días de soporte correctivo incluido
- Infraestructura pagada por tres años, prepagada dentro del precio
- Publicación de la aplicación ante Meta y acompañamiento hasta que apruebe

Sin esos agregados, $48 M no se sostiene y el cliente lo va a sentir.

---

## 5. Si ya cobró el bot y el CRM

Escenario probable, dado que el sistema venía funcionando desde abril. En ese caso lo
que está vendiendo ahora es la fase de catálogo, y el precio cambia:

| Concepto | Valor |
|---|---|
| Portal de catálogo mayorista | $10.000.000 |
| Sistema de diseño e identidad | $4.000.000 |
| Integración del catálogo con CRM y WhatsApp | $3.000.000 |
| **Fase de catálogo** | **$17.000.000** |

Rango negociable: **$14 M a $20 M**. Presente el estudio de mercado como parte del
entregable, porque lo es y porque nadie más se lo va a hacer.

---

## 6. El agujero del pago único

Usted escogió pago único sin mensualidad. Esa decisión deja un problema abierto que hay
que resolver por escrito, no de palabra: **el servidor cuesta plata todos los meses,
para siempre.**

Si nadie lo resuelve pasa una de dos cosas. Usted termina pagando el servidor de otro
durante años. O el sistema se cae un día porque una tarjeta venció y el cliente lo llama
a usted a reclamarle.

### Tres salidas, en orden de preferencia

**Primera: traspase las cuentas.** Crazy Kids abre su propia cuenta de Fly.io con su
tarjeta y usted mueve la aplicación. El WABA de Meta ya tiene tarjeta cargada, así que
esa mitad está resuelta. Usted queda como colaborador con acceso, sin ser el pagador.
Es la salida limpia y la que recomiendo.

**Segunda: prepague la infraestructura dentro del precio.** Sume $1.200.000 al valor
total y cubra tres años de servidor. Al cliente le suena a incluido y a usted le cuesta
la tercera parte de eso.

**Tercera: soporte por evento.** Sin mensualidad, sin retainer. Una tarifa por hora
declarada desde ahora, entre $180.000 y $250.000, aplicable a todo lo que pidan después
de los noventa días. Déjelo escrito en la propuesta. Si no lo escribe, todo cambio
futuro va a llegar como favor.

---

## 7. Lo que cuesta operar, mes a mes

Números reales, no estimados a ojo.

| Concepto | Costo mensual USD | En pesos |
|---|---|---|
| Servidor Fly.io, máquina compartida 1 GB | 5,92 | $18.500 |
| Volumen de datos persistente, 1 GB | 0,15 | $470 |
| IP dedicada y certificados | ~1,00 | $3.100 |
| **Infraestructura** | **~7 a 10** | **$22.000 a $31.000** |

WhatsApp merece explicación aparte, porque casi todo el mundo lo presupuesta mal.

Las conversaciones que inicia el cliente son gratis dentro de la ventana de veinticuatro
horas.<sup>7</sup> Todo el flujo del bot cae ahí. Lo único que se cobra son los avisos
que el sistema le manda al asesor, que entran como categoría utilidad a USD 0,0030 cada
uno en Colombia.<sup>7</sup> Con doscientos avisos al mes eso da sesenta centavos de
dólar.

**Total de operación: menos de $35.000 al mes.** Por eso la segunda salida del punto
anterior funciona tan bien. Tres años de servidor le cuestan a usted cerca de $400.000.

---

## 8. Lo que no debe entrar en el precio

Escríbalo como exclusión explícita en la propuesta. Cada uno de estos es un proyecto
aparte y cada uno se cobra.

- Fotografía de producto y edición de imágenes
- Digitación del maestro de productos si ellos entregan catálogo en papel o en PDF
- Integración con facturación electrónica, DIAN o software contable
- Pasarela de pagos dentro del portal
- Aplicación móvil nativa
- Campañas de mensajería masiva y su costo de Meta
- Migración de historiales de chat viejos

---

## 9. Cómo llevarlo a la reunión

No abra con el precio. Abra con la diapositiva de natalidad.

El orden que funciona: primero el dato de que nacen menos niños y el mercado crece
igual, porque eso los descoloca y los pone a pensar en retención. Después el circuito
completo, que es la única parte que se entiende sola. Después lo que falta, para que
vean que usted no está vendiendo humo. El precio va al final, verbal, y contra la línea
de NuORDER.

Frase para el momento del número: *las marcas grandes pagan veintidós millones al año
solo por el catálogo. Esto cuesta treinta y dos, una vez, y trae además el bot y el CRM.*

Si piden rebaja, no baje el precio. Quite alcance. Saque la carga del maestro de
productos, saque la capacitación, saque los noventa días de soporte. El precio con menos
cosas adentro protege el valor de lo que hizo. Un descuento sin quitar nada le dice al
cliente que el primer número estaba inflado.

---

## 10. Fuentes

1. Consolidación Digital, Botiffy y Ventiva IA, guías de precios de chatbot de WhatsApp
   en Colombia 2026. Rangos de agencia, implementación y operación.
   https://www.consolidaciondigital.com/blog/inteligencia-artificial/cuanto-cuesta-chatbot-whatsapp-colombia
2. Metageeks, Chatbot Developer Cost 2026. Precio fijo de agencia estadounidense para
   chatbot calificador con integración a CRM.
   https://www.metageeks.tech/insights/chatbot-developer-cost
3. Inicionet, CRM a medida y su costo. Rango de desarrollo de CRM personalizado.
   https://www.inicionet.com/crm-a-medida/
4. WizCommerce, NuORDER Pricing 2026. Precio de entrada, licencia por usuario y costo
   total a tres años. https://wizcommerce.com/blog/nuorder-pricing/
5. Metageeks, tarifas por hora de desarrolladores de chatbot en 2026.
   https://www.metageeks.tech/insights/chatbot-developer-cost
6. Talently y ARQ Finance, tarifas de desarrolladores colombianos para cliente
   internacional. https://talently.tech/blog/como-calcular-tarifa-internacional-como-programador-freelance/
7. Meta, tarifas de WhatsApp Business API por país, Colombia 2026. Conversaciones de
   servicio gratuitas y categoría utilidad a USD 0,0030.
   https://ominiflow.com/whatsapp-api-pricing/colombia
8. Deploy Handbook y Kuberns, precios de Fly.io 2026. Máquinas de CPU compartida,
   volúmenes y costo real de una aplicación en producción.
   https://deployhandbook.com/pricing/fly-io
