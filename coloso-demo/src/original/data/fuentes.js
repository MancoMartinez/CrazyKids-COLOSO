export const FUENTES = [
  {
    id: 1,
    cita: 'DANE, Estadísticas Vitales, boletín II semestre 2025 preliminar',
    detalle: 'Publicado el 20 de marzo de 2026. Nacimientos, tasa de fecundidad y serie histórica.',
    url: 'https://www.dane.gov.co/files/operaciones/EEVV/2026/20-mar-2026/bol-EEVV-IIsem2025pr.pdf',
    host: 'dane.gov.co',
  },
  {
    id: 2,
    cita: "Expert Market Research, Colombia Children's Clothing Market Report",
    detalle: 'Tamaño 2025, proyección 2026 a 2035 y segmentación por canal.',
    url: 'https://www.expertmarketresearch.com/reports/colombia-childrens-clothing-market',
    host: 'expertmarketresearch.com',
  },
  {
    id: 3,
    cita: 'Inexmoda, Observatorio Sistema Moda, balance de comercio diciembre 2025',
    detalle: 'Gasto sectorial, estacionalidad de diciembre y proyección 2026.',
    url: 'https://inexmoda.org.co/wp-content/uploads/2025/12/Sistema-Moda-Colombia-Balance-Comercio-Diciembre-2025-Inexmoda.pdf',
    host: 'inexmoda.org.co',
  },
  {
    id: 4,
    cita: 'Blip, estadísticas de WhatsApp Business en Latinoamérica 2026',
    detalle: 'Con datos atribuidos a Meta e Infobip. Penetración, transacciones en conversación, completación de formularios e integración con CRM.',
    url: 'https://www.blip.ai/blog/es/whatsapp/estadisticas-whatsapp-marketing-latam/',
    host: 'blip.ai',
  },
  {
    id: 5,
    cita: 'Cámara Colombiana de Comercio Electrónico, informe 2025',
    detalle: 'Reportado por Forbes Colombia en febrero de 2026. Ventas y transacciones del comercio electrónico.',
    url: 'https://forbes.co/2026/02/19/tecnologia/comercio-electronico-en-colombia-alcanzo-1454-billones-en-ventas-en-2025',
    host: 'forbes.co',
  },
  {
    id: 6,
    cita: 'RepSpark y JOOR, sobre line sheets digitales frente a PDF estáticos',
    detalle: 'Errores de pedido, preferencia de compradores mayoristas y el caso STANCE.',
    url: 'https://www.repspark.com/blog/what-is-a-digital-line-sheet-and-why-static-pdfs-are-costing-you-sales',
    host: 'repspark.com',
  },
  {
    id: 7,
    cita: 'WizCommerce, NuORDER Pricing 2026',
    detalle: 'Precio de entrada, licenciamiento por usuario y costo total a tres años de las plataformas mayoristas.',
    url: 'https://wizcommerce.com/blog/nuorder-pricing/',
    host: 'wizcommerce.com',
  },
  {
    id: 8,
    cita: 'Portafolio, análisis DANE sobre natalidad',
    detalle: 'Marzo de 2026. Contexto sobre la desaceleración de la caída.',
    url: 'https://www.portafolio.co/economia/la-natalidad-cayo-4-5-en-2025-y-mantuvo-su-tendencia-a-la-baja-pero-con-desaceleracion-dane-490470',
    host: 'portafolio.co',
  },
  {
    id: 9,
    cita: 'Infobae Colombia, la moda como sector en crecimiento',
    detalle: 'Enero de 2026. Desempeño del sistema moda frente al resto de la economía.',
    url: 'https://www.infobae.com/colombia/2026/01/29/la-moda-le-gano-a-la-crisis-asi-se-convirtio-en-uno-de-los-pocos-sectores-que-crecieron-en-colombia/',
    host: 'infobae.com',
  },
]

export const porId = Object.fromEntries(FUENTES.map((f) => [f.id, f]))
