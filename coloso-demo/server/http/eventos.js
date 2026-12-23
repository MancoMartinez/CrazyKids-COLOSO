// Avisos en vivo (Server-Sent Events): cada equipo conectado recibe lo que cambió, ya filtrado para su área.
const LATIDO = 25000;

export function rutaEventos(app, { operacion, cuentas }) {
  const abiertas = new Set();
  operacion.on('cambio', (cambio) => {
    for (const c of abiertas)
      c.enviar('cambio', { rev: cambio.rev, accion: cambio.accion, parches: operacion.parches(cambio, c.usuario) });
  });
  cuentas.on('cerrada', ({ huella, usuarioId, menos }) => {
    for (const c of abiertas)
      if (c.huella === huella || (c.usuario.id === usuarioId && c.huella !== menos)) {
        c.enviar('cerrada', {});
        c.cerrar();
      }
  });
  const pulso = setInterval(() => {
    for (const c of abiertas) c.res.write(': sigo aquí\n\n');
  }, LATIDO);
  pulso.unref();
  app.addHook('preClose', async () => {
    clearInterval(pulso);
    for (const c of abiertas) c.cerrar();
  });

  app.get('/api/eventos', async (req, reply) => {
    const { usuario, huella } = req.sesion;
    const { rev } = await operacion.estadoPara(usuario);
    reply.hijack();
    const res = reply.raw;
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
      Connection: 'keep-alive',
    });
    const c = {
      usuario,
      huella,
      res,
      enviar: (tipo, datos) => res.write(`event: ${tipo}\ndata: ${JSON.stringify(datos)}\n\n`),
      cerrar: () => {
        abiertas.delete(c);
        res.end();
      },
    };
    abiertas.add(c);
    c.enviar('hola', { rev });
    req.raw.on('close', () => abiertas.delete(c));
  });
}
