// Usuarios de demostración de COLOSO. El acceso es simulado: no hay servidor ni seguridad real.
// Cada usuario pertenece a un área (role) y ve solo lo que esa área necesita.
export const demoKey = '1234';
export const users = [
  {
    id: 'martha',
    name: 'Martha',
    title: 'Administración · dueña',
    role: 'direction',
    caps: ['articles', 'payments', 'authorize'],
    sees: 'Ve todo: costos, inventarios, cuentas y permisos. Crea artículos, fija precios, registra pagos y tiene la llave de autorización.',
  },
  {
    id: 'yazmin',
    name: 'Yazmín',
    title: 'Administración · tarifas y pagos',
    role: 'direction',
    caps: ['payments'],
    sees: 'Fija las tarifas de los satélites, prepara sus cuentas y registra los pagos: 70 % y 30 % con tintorería, o el total.',
  },
  {
    id: 'contabilidad',
    name: 'Contabilidad',
    title: 'Administración · consulta',
    role: 'direction',
    caps: [],
    sees: 'Ve lo mismo que Martha: costos, inventarios, cuentas y remisiones. No registra movimientos.',
  },
  {
    id: 'adiela',
    name: 'Adiela',
    title: 'Ventas · administra locales',
    role: 'sales',
    caps: ['articles', 'approveRestock'],
    sees: 'Órdenes de pedido, clientes y revisión. Crea artículos, fija precios y aprueba surtidos de los locales.',
  },
  {
    id: 'produccion',
    name: 'Producción',
    title: 'Cortes, talleres y terminación',
    role: 'admin',
    caps: [],
    sees: 'Cortes, estaciones, terminación, satélites e insumos.',
  },
  {
    id: 'bodega',
    name: 'Paola',
    title: 'Encargada de Bodega',
    role: 'warehouse',
    caps: [],
    sees: 'Empaque, recepción de cortes, inventario y surtido de locales. No ve precios ni costos.',
  },
  {
    id: 'johana',
    name: 'Johana',
    title: 'Administración de locales',
    role: 'storeadmin',
    caps: ['approveRestock'],
    sees: 'Aprueba los pedidos de surtido de los tres locales y consulta su inventario. No ve costos.',
  },
  {
    id: 'erika',
    name: 'Erika',
    title: 'Administración de locales',
    role: 'storeadmin',
    caps: ['approveRestock'],
    sees: 'Aprueba los pedidos de surtido de los tres locales y consulta su inventario. No ve costos.',
  },
  {
    id: 'nana',
    name: 'Nana',
    title: 'Administración de locales',
    role: 'storeadmin',
    caps: ['approveRestock'],
    sees: 'Aprueba surtidos y también los pide desde la caja de un local.',
  },
  {
    id: 'diseno',
    name: 'Diseño',
    title: 'Diseño y catálogo · usuario de ejemplo',
    role: 'design',
    caps: [],
    sees: 'Avisa a Ventas qué cambia en el catálogo (referencias nuevas, fotos, retiros) y sigue cada aviso hasta que queda publicado.',
  },
  {
    id: 'local-2281',
    name: 'Crazy Kids · Gran San 2281',
    title: 'Caja del local',
    role: 'store',
    storeId: '2281',
    caps: [],
    sees: 'Remisión, precios de venta, clientes, inventario de su local y pedido de surtido. No ve costos.',
  },
  {
    id: 'local-2265',
    name: 'Crazy Kids · Gran San 2265',
    title: 'Caja del local',
    role: 'store',
    storeId: '2265',
    caps: [],
    sees: 'Remisión, precios de venta, clientes, inventario de su local y pedido de surtido. No ve costos.',
  },
  {
    id: 'local-visto',
    name: 'Crazy Kids · Visto',
    title: 'Caja del local',
    role: 'store',
    storeId: 'visto',
    caps: [],
    sees: 'Remisión, precios de venta, clientes, inventario de su local y pedido de surtido. No ve costos.',
  },
];
export const userById = (id) => users.find((u) => u.id === id);
export const defaultUser = (role) => users.find((u) => u.role === role);
// Quienes piden el surtido desde los locales (respuesta de Juan, 23 de noviembre de 2026). El local en que trabaja cada una está por confirmar.
export const storeStaff = ['Karen', 'Nana', 'Mariana', 'Sofía', 'Vanessa'];
// Llave de autorización de Martha (Juan, 3 de diciembre): autoriza rebajas, descuentos y cambios de precio, y anular
// pagos ya registrados. La de la demo es de ejemplo; Martha la cambia en Permisos.
const demoAuthKey = '7777';
// Con servidor, el navegador nunca recibe la llave: esta marca deja pasar la acción y el servidor decide.
export const llaveEnServidor = 'la-revisa-el-servidor';
export const authorized = (state, key) =>
  typeof key === 'string' &&
  key.length > 0 &&
  (state?.authKey === llaveEnServidor || key === (state?.authKey || demoAuthKey));

// Reconoce al usuario por su identificador (martha, paola, produccion, local-2281…) o por su nombre, sin importar
// mayúsculas ni tildes.
const plain = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export function findUser(text) {
  const t = plain(text);
  if (!t) return null;
  return users.find((x) => [x.id, x.name, x.name.replace('Crazy Kids · ', '')].some((v) => plain(v) === t)) || null;
}
