// Instala los datos de referencia antes de cargar las reglas del negocio: src/data/remota.js los lee al importarse.
import ejemplo from '../datos/ejemplo.js';

globalThis.__COLOSO_DATOS__ ??= ejemplo;
