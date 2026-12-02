import { lineKey } from './colorInventory.js';
import React, { useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Printer } from 'lucide-react';
import { money } from './model.js';
import { sum, orderTotal, orderUnits } from './operationsModel.js';
import logo from './assets/ck-logo.png';
export function PrintButton({ children, document }) {
  const [printing, setPrinting] = useState(false);
  function print() {
    flushSync(() => setPrinting(true));
    documentGlobal.body.classList.add('work-printing');
    try {
      window.print();
    } finally {
      documentGlobal.body.classList.remove('work-printing');
      setPrinting(false);
    }
  }
  return (
    <>
      <button className="wk-btn" onClick={print}>
        <Printer size={17} />
        {children || 'Imprimir / guardar PDF'}
      </button>
      {printing && createPortal(<div className="work-print-layer">{document}</div>, documentGlobal.body)}
    </>
  );
}
const documentGlobal = globalThis.document;
export function OrderDocument({ order: o }) {
  const branches = (o.branches || []).length > 1 ? o.branches : [];
  const bn = (id) => branches.find((b) => b.id === id)?.name || '';
  return (
    <article className="work-document">
      <header>
        <img src={logo} alt="Crazy Kids" />
        <div>
          <h2>Orden de pedido</h2>
          <strong>N.º {o.id || 'BORRADOR'}</strong>
          <span>{o.date}</span>
          {o.urgent && <b className="doc-urgent">Despacho inmediato</b>}
        </div>
      </header>
      <dl className="doc-client">
        {[
          ['Cliente', o.client],
          ['Administrador', o.administrator],
          ['Ciudad', o.city],
          ['Dirección', o.address],
          ['Vendedor', o.seller || 'Adiela'],
          ['NIT / C.C.', o.taxId],
          ['Teléfono', o.phone],
          ...(o.deliveryDate ? [['Entrega al cliente', o.deliveryDate]] : []),
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v || '—'}</dd>
          </div>
        ))}
      </dl>
      <table>
        <thead>
          <tr>
            {['Código', 'Referencia', 'Cantidad por talla', 'Cant.', 'Valor unit.', 'Valor total'].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {o.lines.map((l) => (
            <tr key={lineKey(l)}>
              <td>{l.ref}</td>
              <td>
                {l.name}
                {branches.length > 0 && <small>Tienda: {bn(l.branch)}</small>}
                <small>Color: {l.color || 'Por confirmar'}</small>
                {l.notes && <small>{l.notes}</small>}
              </td>
              <td>
                {Object.entries(l.quantities)
                  .filter(([, n]) => n > 0)
                  .map(([s, n]) => (
                    <span className="doc-size-quantity" key={s}>
                      <b>Talla {s}</b>
                      <span>
                        {n} {n === 1 ? 'prenda' : 'prendas'}
                      </span>
                    </span>
                  ))}
              </td>
              <td>{sum(l.quantities)}</td>
              <td>{money(l.price)}</td>
              <td>{money(l.price * sum(l.quantities))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan="3">Total</th>
            <td>{orderUnits(o)}</td>
            <td colSpan="2">{money(orderTotal(o))}</td>
          </tr>
        </tfoot>
      </table>
      {branches.length > 0 && (
        <p>
          <strong>Tiendas:</strong>{' '}
          {branches.map((b) => [b.name, b.city, b.address].filter(Boolean).join(' · ')).join(' / ')}. Un solo cobro;
          despacho por tienda.
        </p>
      )}
      {o.notes && (
        <p>
          <strong>Observaciones:</strong> {o.notes}
        </p>
      )}
      <div className="doc-signatures">
        <p>
          Firma vendedor
          <br />
          <span>{o.seller || 'Adiela'}</span>
        </p>
        <p>
          Firma cliente · NIT / C.C.
          <br />
          <span>________________________________</span>
        </p>
      </div>
      <footer>
        Copia de demostración · Orden de pedido, no factura electrónica. Cantidades y precios sujetos a revisión.
      </footer>
    </article>
  );
}
// Orden de pedido en blanco, con los campos y renglones del talonario, para escribir a mano cuando no hay equipo.
export function BlankOrderDocument({ rows = 28 }) {
  return (
    <article className="work-document blank-order">
      <header>
        <img src={logo} alt="Crazy Kids" />
        <div>
          <h2>Orden de pedido</h2>
          <strong>N.º ________</strong>
        </div>
      </header>
      <dl className="doc-client blank-fields">
        {['Fecha', 'Cliente', 'Administrador', 'Ciudad', 'Dirección', 'Vendedor'].map((k) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd />
          </div>
        ))}
      </dl>
      <div className="blank-flags">
        <span>☐ Despacho inmediato</span>
        <span>Entrega al cliente: ____________</span>
        <span>Tiendas: ______________________________</span>
      </div>
      <table>
        <thead>
          <tr>
            {['Código', 'Referencia', 'Tallas', 'Cant.', 'Valor unit.', 'Valor total'].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, i) => (
            <tr key={i}>
              {Array.from({ length: 6 }, (_, j) => (
                <td key={j} />
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan="5">Total $</th>
            <td />
          </tr>
        </tfoot>
      </table>
      <div className="doc-signatures">
        <p>
          Firma vendedor
          <br />
          <span>________________________________</span>
        </p>
        <p>
          Firma cliente · NIT / C.C.
          <br />
          <span>________________________________</span>
        </p>
      </div>
      <footer>
        Cra. 10 No. 9-37 · Locales 2265 - 2281 · Tels. 601 243 4424 - 601 342 0386 · C.C. Gran San Victorino · Bogotá,
        D.C.
      </footer>
    </article>
  );
}
export function BillDocument({ bill: b }) {
  return (
    <article className="work-document">
      <header>
        <img src={logo} alt="Crazy Kids" />
        <div>
          <h2>Cuenta de cobro</h2>
          <strong>{b.code}</strong>
          <span>{new Date(b.date).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}</span>
        </div>
      </header>
      <p>
        <strong>{b.payer}</strong> · Identificación {b.payerId}
      </p>
      <p>
        Debe a <strong>{b.supplier}</strong> · Identificación {b.supplierId}
      </p>
      <p>
        Por confección del corte {b.cut}, referencia {b.ref}, recibido en Bodega.
      </p>
      <table>
        <thead>
          <tr>
            <th>Prendas recibidas</th>
            <th>Valor unitario</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{b.quantity}</td>
            <td>{money(b.rate)}</td>
            <td>{money(b.total)}</td>
          </tr>
        </tbody>
      </table>
      <div className="doc-signatures">
        <p>
          Firma del satélite
          <br />
          <span>________________________________</span>
        </p>
      </div>
      <footer>Borrador de demostración para revisión contable. No acredita pago.</footer>
    </article>
  );
}
