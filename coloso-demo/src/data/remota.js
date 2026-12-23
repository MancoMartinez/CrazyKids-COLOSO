// Datos de referencia cuando COLOSO corre con servidor. El navegador los recibe después de iniciar sesión y solo con
// lo que su área puede ver; el servidor los instala al arrancar. Así el archivo real2026.js nunca viaja en la web.
// Lo elige la condición «coloso-servidor» de package.json (imports → #datos).
const vacio = {
  source: '',
  generated: '',
  sizes: ['0-6M', '6-12M', '12-18M', '18-24M', '24-36M', '2', '4', '6', '8', '10', '12', '14', '16', '18', 'XS', 'S', 'M', 'L'],
  cuts: [],
  satellites: [],
  dyers: [],
  states: [],
  rates: [],
  suppliers: [],
  bills: [],
  supplies: [],
  deliveries: [],
  kardex: [],
};
export default { ...vacio, ...(globalThis.__COLOSO_DATOS__ || {}) };
