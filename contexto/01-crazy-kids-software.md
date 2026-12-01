# Crazy Kids — contexto del proyecto

Estamos construyendo una demo de un software para Crazy Kids, una empresa de ropa infantil. La meta es unificar en una plataforma web las operaciones comerciales y de producción que hoy se llevan manualmente en hojas de cálculo y documentos.

## Cómo colaborar

- Antes de cambiar algo, revisa el proyecto, el flujo actual y los componentes relacionados. No des por hecho que una función existe solo porque se describió en una conversación.
- Conserva las decisiones previas y comprueba cómo encaja cada cambio con los demás módulos.
- Prioriza una experiencia clara, profesional, accesible y fácil de usar para las personas de cada área. Bodega necesita especialmente orientación visual, pasos claros y buen uso táctil, además de mouse y teclado.
- Mantén la identidad visual de Crazy Kids: paleta existente, logo y animaciones suaves. Evita que los efectos distraigan del trabajo.
- Usa español natural y directo en la interfaz. Evita textos que suenen genéricos o artificiales.
- Distingue siempre entre lo que funciona en la demo, lo que es una simulación y lo que aún falta definir. No presentes la demo como un sistema ya desplegado o conectado entre estaciones en tiempo real.
- Haz los cambios necesarios, ejecútalos y comprueba los recorridos afectados. Resume qué cambió y qué queda pendiente.
- No inventes reglas de negocio. Si una decisión afecta pagos, inventario, estados o responsabilidades, revisa el contexto existente y pregunta si aún no se puede inferir.

## Áreas y flujo comercial

Cada persona debe ver principalmente las tareas de su área. Las áreas se conectan mediante órdenes y etapas del proceso, sin mezclar sus responsabilidades.

### Ventas
- La asesora crea una **orden de pedido** (no llamarla factura), con cliente, prendas, referencias, tallas, cantidades y color.
- El pedido debe conservar el color de cada prenda hasta Bodega.
- Debe existir el estado **Incompleto** para pedidos con faltantes o incidencias.
- Ventas revisa y libera las órdenes que pasan a Bodega.
- La plataforma debe poder generar una copia del pedido para compartir con el cliente. No confundirla con una factura fiscal.

### Bodega
- Las tareas deben organizarse por orden/cliente de destino, indicando qué empacar, cuánto, en qué color y talla.
- Una referencia puede estar repartida entre varios clientes. Los números de factura/orden de origen identifican las cantidades que pidió cada cliente; no sumar todo como si fuera un solo destino.
- La interfaz debe guiar recepción, clasificación, empaque y despacho, con cantidades legibles e indicadores visibles.
- La persona de Bodega define la ubicación y las instrucciones de empaque.
- El inventario debe descontarse de forma coherente, evitando dobles descuentos. En la demo se representa el recorrido de reserva, empaque y despacho; verifica las reglas implementadas antes de modificarlas.
- La vista de despachados debe priorizar el cliente y el pedido enviado, además de permitir consultar las prendas incluidas.

## Corte y Producción

Administración se enfoca en Corte y Producción y debe estar separada de Ventas. Un corte puede incluir varias referencias.

Flujo general:
**Trazo → Corte → estado Cortado → Satélite o Maquila → Tintorería → Fábrica/Terminación → Bodega o inventario vendible**, según corresponda.

- Debe existir una sección de cortes independiente.
- En cada etapa se necesita mostrar estado, cantidades y responsable.
- Las asignaciones a satélites deben identificar a la persona/proveedor y las referencias que tiene a cargo, para revisar qué completó antes de preparar su cuenta de cobro.
- Los precios de producción deben configurarse por referencia y satélite/proveedor.
- Un satélite puede recibir cortes, completar referencias y presentar una cuenta de cobro. La demo usa valores ilustrativos; no asumir tarifas reales.
- Hay maquila externa/subsatélite contratada por Crazy Kids, distinta de los satélites habituales. En el ejemplo aparece Rodolfo Granados. Debe quedar registrada dentro del control de CK, pero identificada como maquila externa.
- Algunos cortes llegan sin referencia definida. En Terminación se pueden asignar referencias y cantidades; el ejemplo acordado es Corte 28 con J2530 × 100 y J20901 × 50.
- El término de menú **"Cortes terminados → Corrección"** quedó por confirmar: no cambiarlo sin validar qué nombre y alcance se desean.

### Recepción, imperfectos y promoción
- Al recibir un corte, contar las prendas y separarlas en aptas, corrección/imperfectas y promoción.
- Solo las prendas aptas ingresan al inventario vendible.
- Las prendas imperfectas se devuelven para corregir y se pagan al satélite después de corregidas.
- La demo separa estas cantidades y registra la corrección, pero el seguimiento físico completo —responsable, envío, reparación y retorno— puede requerir ampliación.
- Las prendas de promoción deben permanecer separadas del inventario vendible. La política exacta de pago o destino de promoción requiere confirmación.

## Presentación y materiales

La demo incluye un catálogo visual y ejemplos de ventas, producción y Bodega. La presentación en video explica el proceso con textos emergentes, acercamientos y navegación por capítulos. Al editarla, conserva explicaciones claras y sincronizadas con lo que aparece en pantalla. El video es un recurso local y puede necesitar compatibilidad de formatos o abrirse mediante un servidor local.

Los manuales y documentos para compartir deben verse profesionales y no incluir información interna, datos reales de clientes ni credenciales. Identifica los valores de ejemplo como ilustrativos.

## Límites importantes

La demo local no equivale a una aplicación web desplegada ni a un backend compartido entre estaciones. No afirmar que hay sincronización multiusuario, autenticación real, pagos efectivamente ejecutados o comunicaciones externas si no se verifican en el código.

Al retomar el proyecto:
1. Inspecciona la estructura y los cambios existentes.
2. Recorre las pantallas y verifica los flujos antes de proponer reemplazos.
3. Compara cada solicitud con la implementación y señala claramente los pendientes.
4. Implementa cambios de forma coherente con el modelo de datos y las otras áreas.
5. Comprueba la experiencia visual y las acciones afectadas, y deja un resumen breve de resultados.
