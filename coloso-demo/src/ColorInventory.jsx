import React, { useState } from 'react';
import { PageHead } from './ui/work.jsx';
import { catalog, sizes, available, reserved, sum } from './operationsModel.js';
import { allSizes } from './productionModel.js';
export default function ColorInventory({ ops, send }) {
  const [ref, setRef] = useState('X6311'),
    [color, setColor] = useState(''),
    [size, setSize] = useState('4'),
    [quantity, setQuantity] = useState(1);
  const limit = available(ops, ref, size, 'Por confirmar');
  return (
    <>
      <PageHead
        title="Inventario por color y talla"
        description="Cada color tiene su propio saldo. Lo reservado para azul no se toma del saldo rosa."
      />
      <details className="production-panel">
        <summary>Identificar colores del inventario anterior</summary>
        <p>
          El saldo antiguo permanece como “Por confirmar”. Clasifica solo las prendas que hayas contado físicamente. Las
          reservadas no se pueden reclasificar.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(
              'CLASSIFY_COLOR',
              { ref, color, size, quantity },
              'Color identificado. La cantidad total de prendas no cambió.',
            );
          }}
        >
          <div className="wk-form-grid">
            <label>
              Referencia
              <select value={ref} onChange={(e) => setRef(e.target.value)}>
                {catalog.map((p) => (
                  <option key={p.ref}>{p.ref}</option>
                ))}
              </select>
            </label>
            <label>
              Color identificado
              <input required maxLength={200} value={color} onChange={(e) => setColor(e.target.value)} />
            </label>
            <label>
              Talla
              <select value={size} onChange={(e) => setSize(e.target.value)}>
                {sizes.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Cantidad contada
              <input
                type="number"
                min="1"
                max={Math.max(0, limit)}
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </label>
          </div>
          <p>{limit} prendas sin color confirmado y sin reserva en esta talla.</p>
          <button
            className="wk-btn primary"
            disabled={!color.trim() || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > limit}
          >
            Asignar color al saldo contado
          </button>
        </form>
      </details>
      {catalog.map((p) => (
        <section className="wk-stock-section" key={p.ref}>
          <div className="wk-section-head">
            <h2>
              {p.ref} · {p.name}
            </h2>
            <span>{ops.locations?.[p.ref] || p.location}</span>
          </div>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Color / saldo</th>
                  {sizes.map((s) => (
                    <th key={s}>Talla {s}</th>
                  ))}
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(ops.colorStock[p.ref] || {}).map((color) => (
                  <React.Fragment key={color}>
                    {[
                      ['Estantería', (s) => ops.colorStock[p.ref][color][s] || 0],
                      ['Reservado', (s) => reserved(ops, p.ref, s, color)],
                      ['Disponible', (s) => available(ops, p.ref, s, color)],
                    ].map(([label, fn]) => (
                      <tr key={label} className={label === 'Disponible' ? 'wk-total-row' : ''}>
                        <th>
                          <strong>{color}</strong>
                          <small>{label}</small>
                        </th>
                        {sizes.map((s) => (
                          <td key={s}>{fn(s)}</td>
                        ))}
                        <td>
                          <strong>{sum(Object.fromEntries(sizes.map((s) => [s, fn(s)])))}</strong>
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {Object.keys(ops.colorStock)
        .filter((ref) => !catalog.some((p) => p.ref === ref))
        .map((ref) => {
          const colors = ops.colorStock[ref],
            cols = allSizes.filter((s) => Object.values(colors).some((q) => q[s]));
          return (
            <section className="wk-stock-section" key={ref}>
              <div className="wk-section-head">
                <h2>{ref} · recibida de producción</h2>
                <span>Aún no está en el catálogo de Ventas</span>
              </div>
              <div className="wk-table-wrap">
                <table className="wk-table">
                  <thead>
                    <tr>
                      <th>Color</th>
                      {cols.map((s) => (
                        <th key={s}>Talla {s}</th>
                      ))}
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(colors).map(([color, q]) => (
                      <tr key={color}>
                        <th>
                          <strong>{color}</strong>
                          <small>Estantería</small>
                        </th>
                        {cols.map((s) => (
                          <td key={s}>{q[s] || 0}</td>
                        ))}
                        <td>
                          <strong>{sum(q)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      <p className="wk-caption">
        Recepción y correcciones ingresan al color indicado en terminación. Empacar descuenta ese mismo color; corregir
        el empaque lo devuelve.
      </p>
    </>
  );
}
