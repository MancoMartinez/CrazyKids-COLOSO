/** Reglas de arquitectura de COLOSO. Correr con `npm run audit:arquitectura`. */
const modelos = '^src/(operationsModel|productionModel|retailModel|model|clientFormats|lonas|users|salesMetrics|colorInventory|liveSales|processLayout)\\.js$';
module.exports = {
  forbidden: [
    { name: 'sin-ciclos', severity: 'warn', comment: 'Un módulo no debe depender de sí mismo a través de otros.', from: {}, to: { circular: true } },
    { name: 'modelos-sin-pantallas', severity: 'error', comment: 'Las reglas del negocio no importan componentes de pantalla.', from: { path: modelos }, to: { path: '\\.jsx$' } },
    { name: 'coloso-sin-propuesta', severity: 'error', comment: 'COLOSO no depende de la propuesta ni de la escena 3D.', from: { path: '^src/(Operations|Production|Retail|Sales|Supplies|ReferencePacking|OrderExtras|AdminOverview|ColorInventory|Login|LiveSales|ProcessMap)' }, to: { path: '^src/(Cinema|Scene|Proposal|ParticleTransition|original/)' } },
    { name: 'produccion-sin-ventas', severity: 'warn', comment: 'Corte y Producción no usa precios, listas ni locales.', from: { path: '^src/(Production|ProductionStations|Supplies)\\.jsx$' }, to: { path: '^src/(retailModel\\.js|OperationsSales\\.jsx|SalesImport\\.jsx|Retail\\.jsx)$' } },
    { name: 'bodega-sin-ventas', severity: 'warn', comment: 'Bodega no usa precios ni la toma de pedidos.', from: { path: '^src/(OperationsWarehouse|ReferencePacking)\\.jsx$' }, to: { path: '^src/(retailModel\\.js|OperationsSales\\.jsx|SalesImport\\.jsx)$' } },
    { name: 'acceso-publico', severity: 'error', comment: 'La página de acceso es pública: no carga modelos, usuarios ni datos del negocio.', from: { path: '^src/(servidor/Acceso|servidor/CambiarClave|ui/LoginForm)\\.jsx$' }, to: { path: '^src/(.*[mM]odel\\.js|users\\.js|data/|store\\.js)' } },
    { name: 'reglas-sin-infraestructura', severity: 'error', comment: 'Los servicios y las reglas no conocen HTTP.', from: { path: '^server/(aplicacion|dominio|infra)/' }, to: { path: '^server/http/' } },
    { name: 'http-sin-base', severity: 'error', comment: 'HTTP habla con los servicios, nunca con la base de datos.', from: { path: '^server/http/' }, to: { path: '^server/infra/' } },
    { name: 'archivos-huerfanos', severity: 'warn', comment: 'Archivo que nadie importa.', from: { orphan: true, pathNot: ['\\.d\\.ts$', '(^|/)\\.[^/]+\\.(c|m)?js$', '^src/main\\.jsx$', '^src/data/remota\\.js$'] }, to: {} },
  ],
  options: { doNotFollow: { path: 'node_modules' }, exclude: { path: '^(archive-v1|node_modules|dist|dist-single)' }, includeOnly: '^(src|server)' },
};
