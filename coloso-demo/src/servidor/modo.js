// ¿La app corre con servidor (varios usuarios) o como demo en el navegador? Lo decide la compilación.
export const conServidor = import.meta.env?.MODE === 'servidor';
