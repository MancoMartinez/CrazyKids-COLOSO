import * as Tooltip from '@radix-ui/react-tooltip'
import { porId } from '../data/fuentes.js'

/* Nota al pie con la fuente completa al pasar el mouse. En la reunión
   evita tener que bajar a la bibliografía para responder de dónde
   salió una cifra. */
export default function Fuente({ id }) {
  const f = porId[id]
  if (!f) return null
  return (
    <Tooltip.Root delayDuration={120}>
      <Tooltip.Trigger asChild>
        <button className="marca-fuente" type="button" aria-label={`Fuente ${id}`}>{id}</button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top" align="center" sideOffset={6} collisionPadding={14}
          style={{
            maxWidth: 330, background: 'var(--sup)', color: 'var(--tinta)',
            border: '1px solid var(--linea)', boxShadow: 'var(--sombra)',
            padding: '11px 13px', borderRadius: 6, fontSize: 12.5, lineHeight: 1.45,
            zIndex: 90,
          }}
        >
          <strong style={{ display: 'block', marginBottom: 4 }}>{f.cita}</strong>
          <span style={{ color: 'var(--tinta-2)' }}>{f.detalle}</span>
          <span style={{
            display: 'block', marginTop: 6, fontFamily: 'var(--font-mono)',
            fontSize: 10.5, color: 'var(--azul)',
          }}>{f.host}</span>
          <Tooltip.Arrow style={{ fill: 'var(--linea)' }} />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
