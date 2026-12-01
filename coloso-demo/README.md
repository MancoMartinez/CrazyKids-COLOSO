# Crazy Kids Conectado · experiencia 2

Propuesta cinematográfica y demo comercial en una sola aplicación React. La carpeta original `../crazykids-deck` permanece intacta.

Actualización del 9 de septiembre: tema claro predeterminado con fondo hueso y degradados de marca tenues. `src/ivory.css` ajusta superficies, contraste y estados de la interfaz. El shader usa composición normal y pigmentos de marca en claro; conserva composición aditiva en oscuro. La migración del tema mantiene los datos de la demo y la calculadora. `src/product.css` incorpora tipografía sans, jerarquía de producto, navegación móvil desplegable y una guía única del recorrido.

## Abrir

```sh
cd /Users/MancoMenStudio/Desktop/CrazyKids/crazykids-astra
npm install
npm run dev
```

[Propuesta](http://localhost:5274/#/propuesta/inicio) · [Sistema](http://localhost:5274/#/demo/inbox) · [Flujo completo](http://localhost:5274/#/demo/flow)

Actualización del 10 de septiembre: el sistema tiene identidad independiente. Fondo blanco frío, controles iris, Archivo variable, navegación lateral y cinco fases visibles. La conversación y la ficha comparten el escritorio. En móvil, dos pestañas permiten alternar entre ambas. La presentación conserva su identidad y sus escenas.

## Presentar y entregar

Usa las flechas para cambiar de capa, ⌘K para buscar, T para alternar tema y F para pantalla completa. Cambia entre propuesta y sistema desde la barra superior. La app conserva el recorrido, el tema y la calculadora en el navegador.

```sh
npm run build
npm run single
```

Entrega `dist-single/index.html`. Incluye fuentes, aplicación, estilos y escena 3D. Abre desde disco sin servidor ni conexión. Los enlaces bibliográficos requieren internet. El build web vive en `dist/`.

## Arquitectura visual

- Vite 5 + React 18, JavaScript y módulos ES.
- Three 0.169 + React Three Fiber 8.18 + Drei 9.122. Escena persistente con 14.000 partículas en escritorio y 6.000 en móvil. DPR adaptable y alternativa gráfica ante pérdida de WebGL.
- React Spring Three 9.7. Cámara y encuadre con resorte. Profundidad que responde al puntero.
- Framer Motion 11.18. Transiciones de contenido, selección compartida, cifras y ensamblado de marca. Canvas 2D transforma cuatro franjas en partículas y destellos sin crear otro contexto WebGL.
- D3 7.9. Escalas y curvas de la operación y del contexto de mercado.
- Zustand 5 con persistencia. Tema, capas recorridas, calculadora y estado de la demo.
- React Router 6.30.6 con HashRouter. Parche dentro de la rama 6 solicitada.
- Radix Dialog y Tooltip. Paleta de navegación con búsqueda, teclado y foco administrado.
- Tailwind 4 mediante su plugin Vite. Tokens y CSS propio por experiencia.
- Avenir Next y tipografía nativa del sistema con Archivo variable como alternativa local. DM Mono para datos. Fuentes de respaldo incluidas en la entrega.
- vite-plugin-singlefile y Terser. HTML autónomo.

`src/original/data/marca.js` conserva la geometría medida del logo. Las seis formas originales permanecen en `src/original/escena/formas.js`. La experiencia agrega una órbita y una red. El shader interpola las nubes y responde a los hitos del recorrido. El núcleo lateral recupera el ensamblado de marca por capas visitadas.

## Diez capas

1. El siguiente ciclo comercial.
2. La base actual y la primera activación.
3. Cinco momentos de una operación conectada.
4. Nueve pasos del contacto a la recompra.
5. Dirección, comercial y operaciones.
6. Contexto de mercado en una mirada.
7. Cinco fases con responsables y criterio de aceptación.
8. Calculadora de contribución incremental.
9. Acuerdos y preparación del piloto.
10. Fuentes y alcance.

## Demo

Entra por Conversaciones. La ficha indica la siguiente acción. Abre Ver flujo para explorar una explicación de 70 segundos y diez etapas con objetos 3D y partículas. Reproduce, pausa, cambia la velocidad o selecciona una etapa. La explicación no altera los datos de la demo. Su vista previa anima al pasar el puntero o recibir foco. El sonido respeta el control general de silencio.

Pulsa Reiniciar en la barra del sistema. Elige Reiniciar demo para recuperar el ejemplo de Valentina o Limpiar demo para mostrar el espacio vacío. Iniciar contacto de ejemplo recupera el mismo caso. Ambas opciones descartan el avance, pedidos, cambios de inventario y ajustes de la sesión simulada.

Activa o silencia los sonidos desde el altavoz superior. Web Audio genera tonos breves después de interactuar. La preferencia persiste. No descarga grabaciones ni consume un servicio externo.

Completa el perfil en Conversaciones. Comparte el catálogo. Arma una curva por talla y color. Envía y cotiza el pedido. Explora 48 horas sin respuesta y el recordatorio. Confirma la aceptación. Verifica el pago manualmente. Prepara las referencias, registra la guía y confirma la entrega. Recupera el pedido para solicitar una recompra.

Equipo y catálogo permite reasignar la atención, editar precios, ajustar metas y explorar un pronóstico supuesto. Integraciones permite reservar existencias y crear un borrador contable. Resultados muestra hitos y exporta CSV.

La demo usa la tienda ficticia Pequeños Pasos. Cada acción valida sus requisitos. El pedido conserva una copia del precio original. La recompra genera una solicitud por validar. La demo no confirma un segundo pago.

Todas las acciones son locales. No contacta clientes, envía WhatsApp, procesa pagos ni modifica el CRM real. Las funciones propuestas requieren acuerdo de alcance e implementación.

## Código

| Archivo | Responsabilidad |
| --- | --- |
| src/App.jsx | Rutas, modos, corte de capas, paleta y teclado |
| src/Cinema.jsx | Diez capas y visualizaciones interactivas |
| src/Scene.jsx | Escena persistente, cámara y respuesta al puntero |
| src/original/ | Geometría, shader y componentes recuperados |
| src/Proposal.jsx | Calculadora y acuerdos del piloto |
| src/Demo.jsx | Módulos comerciales, ficha y conversación |
| src/WorkspaceChrome.jsx | Barra del sistema y navegación lateral |
| src/workspace.css | Identidad independiente y adaptación móvil del sistema |
| src/FlowExperience.jsx | Explicación de diez etapas y controles de reproducción |
| src/FlowVisual.jsx | Objetos 3D, partículas y vista previa del flujo |
| src/JourneyGuide.jsx | Siguiente acción, fases y estado vacío |
| src/ParticleTransition.jsx | Franja, dispersión y destello final |
| src/sound.js | Sonidos sintetizados y captura de interacción |
| src/product.css | Refinamiento de tipografía e interfaz |
| src/Management.jsx | Equipo, precios, metas e integraciones |
| src/store.js | Estado Zustand persistente |
| src/model.js | Reglas y cálculos de negocio |
| src/cinema.css | Identidad, temas, escena y adaptación de la demo |
| src/styles.css | Estructura de los módulos |
| archive-v1/ | App y propuesta de la primera versión |

## Verificación

```sh
npm test
npm run test:browser
node tests/experience.mjs
node tests/refinements.mjs
node tests/workspace.mjs
npm run single
npm run test:browser -- --offline
```

Las pruebas usan Chrome instalado y contextos aislados. Comprueban el ciclo completo, requisitos del pago y despacho, persistencia, CSV, precios, responsables, inventario y contabilidad simulada. La prueba de experiencia revisa WebGL animado, respuesta al puntero, paleta, circuito, temas y móvil. Las capturas quedan en `test-results/`.

La variante offline abre el archivo desde disco, bloquea la red y exige cero peticiones HTTP. La app respeta movimiento reducido.

## Dependencias y operación

Conservar Vite 5 mantiene avisos de seguridad en el entorno de desarrollo. El servidor escucha solo en 127.0.0.1. Evita exponerlo a la red. El HTML entregable funciona sin Vite. React Router 6 también conserva avisos de la auditoría en capacidades que esta app no utiliza, como SSR y redirecciones externas de entrada no confiable. Antes de alojar un servicio público, acuerda actualizar estas ramas y vuelve a ejecutar las pruebas. No ejecutes una actualización mayor forzada sobre esta entrega.

## Fuentes

El contenido usa el resumen y código local del proyecto con corte del 8 de septiembre de 2026. El capítulo de mercado enlaza el boletín DANE de Estadísticas Vitales 2025 preliminar y la estimación de Expert Market Research. Distingue cifras observadas, proyecciones y escenarios de calculadora.

La guía de presentaciones orientó la jerarquía y el control de fuentes. Esta entrega conserva el formato de app web solicitado. Los activos editoriales de la primera versión permanecen como archivo de trabajo y no forman parte de la portada actual.

## Showroom Focus · 8 de octubre

El catálogo incluye las ocho fotografías reales y el video aportado de la colección Focus. Abrir `#/demo/catalog` y usar **Presentar** para ampliar el estudio. Las vistas se seleccionan con las miniaturas o flechas; el cursor inclina la escena, y **Elegir tallas** abre CK-1210 en la matriz existente. Precio y disponibilidad leen el mismo estado que administración e inventario. La asociación con CK-1210 es solo de demostración: el SKU, precio, curva, colores y tallas no han sido confirmados para la prenda fotografiada.

React y Three ya instalados componen una escena 2.5D: no hay geometría corporal ni ángulos generados. Un shader integra el fondo amarillo de las fotos sin modificar los originales; el video conserva su edición original en una pasarela independiente, sin el antiguo marco de espejo. **Fondo original** permite comparar. El video se entrega a 720p, sin audio, en H.264 (5,5 MB); el original permanece en Descargas. La reproducción requiere una acción, respeta movimiento reducido, y se pausa al ocultar la pestaña o cerrar la pasarela. Si WebGL falla, se muestra el material original.

`node tests/showroom.mjs` verifica vistas, reproducción, presentación, selección y tamaño móvil. `node tests/showroom.mjs --offline` verifica la entrega autónoma después de `npm run single`. Los medios están incluidos en el HTML autónomo; no requiere servicios ni dependencias nuevas.

### Pasarela y partículas

El estudio reutiliza `formaLogo` y `coloresDe` de la presentación original, con el mismo degradado de marca. La figura se dispersa en cintas con profundidad y responde al cursor y a la selección de fotografías. **Pausar efectos** detiene el movimiento decorativo; se respeta también la preferencia del sistema.

**Ver video** abre una pasarela modal con el catálogo desenfocado detrás. El video es un elemento visible y sus eventos reales gobiernan pausa, tiempo y reproducción; la versión anterior podía mostrar un reproductor alternativo detenido mientras su botón controlaba un elemento desconectado. La nueva prueba comprueba avance real de `currentTime`, pausa, reanudación y navegación temporal. Los capítulos son puntos editoriales de esta película, no detección automática de escenas. La luz y las partículas toman el color medio y los cambios entre fotogramas a baja resolución, seis veces por segundo aproximadamente; no se realiza seguimiento corporal ni se generan vistas inexistentes. Los destellos, collages y transiciones ya están incorporados en el video suministrado.

## Estaciones, terminación e insumos · 10 de noviembre

Corte y producción suma Estaciones, Terminación e Insumos, y carga los datos reales de 2026 desde los Excel. Detalle, reglas de importación y pendientes en `docs/etapa-estaciones-10-noviembre.md`.

| Archivo | Responsabilidad |
| --- | --- |
| scripts/import/excel-2026.py | Genera `src/data/real2026.js` desde los cuatro Excel |
| src/productionModel.js | Rutas, estaciones, seguimiento, labores de terminación y kardex de insumos |
| src/ProductionStations.jsx | Ruta, estaciones previas, seguimiento, piso de terminación, tablero y resumen del corte |
| src/Supplies.jsx | Inventario de insumos, salidas por corte, entregas y remisiones |
| tests/stations.test.js | Reglas de la etapa |

`dist-single/index.html` está actualizado. `dist/` conserva el build anterior: ejecuta `npm run build` para regenerarlo.
