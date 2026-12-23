// Paleta de COLOSO (la misma del material comercial). Colores en 0..1 para three.js.
export const HEX = {
  fondo: '#07080F', fondo1: '#0A0C1A', fondo2: '#151933', texto: '#F2F3F8', suave: '#A8ACC7',
  iris: '#7B6BFF', iris2: '#9D91FF', ambar: '#F5B841', menta: '#3DDC97', coral: '#F08A7E', lila: '#D9D3FF',
}
const rgb = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]
export const C = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, rgb(v)]))
