import React, { useEffect, useState } from 'react';
import { FileUp, ClipboardPaste, ScanLine, AlertTriangle, ArrowRight, RotateCw, Plus } from 'lucide-react';
import { PageHead, Back, Empty } from './ui/work.jsx';
import { money } from './model.js';
import { catalog, draftFromDocument, formatKey, priceFor } from './operationsModel.js';
import { rowsFromText, parseStoreTable, parseTranscription, matchRef, docSizes } from './clientFormats.js';
import { readPdf } from './pdfReader.js';

// Ejemplos tomados de documentos reales de clientes (noviembre de 2026). Solo algunas filas.
const tableSample = [
  'FECHA: 02 de octubre 2026',
  'CLIENTE: NAVANA',
  ['REF', 'DESCRIPCION', 'BOSA', 'DUITAMA', 'SOACHA', 'TUNJA', 'PRECIO', 'TOTAL PEDIDO', 'COLORES'].join('\t'),
  ['J6389', 'JEANS NIÑA MOÑO', 18, 18, 12, 12, 48000, 60, 'GRIS OSC- GRIS CLARO - NEGRO'],
  ['J6200', 'JEANS NIÑA ESTRELLAS BARDADA', 18, 12, 12, '', 50000, 42, 'ROSA'],
  ['S6226', 'SHORT NIÑA BORDADO FLORES', 12, 12, 12, '', 39000, 36, 'AZUL OSC -MEDIO-CLARO'],
  ['X6042', 'CAMISETA M/C NIÑO', 12, 12, 12, 12, 30000, 48, 'POCO CAFÉ 8 A LA 16'],
  ['X6311', 'CAMISETA M/C NIÑO', 12, 12, 12, 12, 25000, 48, 'POCO ROJO'],
]
  .map((r) => (Array.isArray(r) ? r.join('\t') : r))
  .join('\n');
const scanSample = {
  stores: ['Panty Jeans', 'El Universo de la Moda'],
  first: '4',
  text: 'N6053 Bermuda niño | 2333333 | 2333333\nN6202 Bermuda niño | 2333333 | 2333333\nN6022 Bermuda niño cargo | 2444444 | 2444444\nN6051 Bermuda niño cargo | 2444444 | 2444444',
};
const title = (v) =>
  String(v)
    .toLocaleLowerCase('es')
    .replace(/(^|[\s.])\S/g, (m) => m.toLocaleUpperCase('es'));

export default function SalesImport({ ops, send, go }) {
  const [mode, setMode] = useState('pdf'),
    [doc, setDoc] = useState(null),
    [stores, setStores] = useState([]),
    [client, setClient] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [text, setText] = useState(''),
    [images, setImages] = useState([]),
    [turn, setTurn] = useState(90),
    [scan, setScan] = useState({ stores: ['Tienda 1', 'Tienda 2'], first: '4', text: '' }),
    [fileName, setFileName] = useState('');
  const saved = ops.clientFormats?.[formatKey(client)];
  function load(d, source) {
    if (!d || !d.rows.length) {
      setDoc(null);
      setError(
        source === 'scan'
          ? 'No encontré referencias. Escribe una línea por referencia: código | tallas de la tienda 1 | tallas de la tienda 2.'
          : 'No encontré una tabla con referencias y una columna por tienda. Revisa que el texto incluya el encabezado (REF, DESCRIPCIÓN, tiendas, PRECIO).',
      );
      return;
    }
    setError('');
    setDoc(d);
    const name = d.client || client;
    setClient(name);
    const memory = ops.clientFormats?.[formatKey(name)];
    setStores(
      d.stores.map((n) => {
        const x = memory?.stores.find((y) => y.name === n);
        return { name: n, label: x?.label || title(n), city: x?.city || '', address: x?.address || '', include: true };
      }),
    );
  }
  // Si el cliente ya mandó este formato, COLOSO recuerda el nombre, la ciudad y la dirección de cada tienda.
  useEffect(() => {
    if (!saved || !doc) return;
    setStores((list) =>
      list.map((st) => {
        const x = saved.stores.find((y) => y.name === st.name);
        return x && !st.city && !st.address
          ? { ...st, label: x.label || st.label, city: x.city, address: x.address }
          : st;
      }),
    );
  }, [saved, doc]);
  async function onFile(file) {
    if (!file) return;
    setBusy(true);
    setError('');
    setImages([]);
    setDoc(null);
    setFileName(file.name);
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error('El archivo pesa más de 15 MB.');
      const r = await readPdf(file);
      if (r.rows.length) {
        load(parseStoreTable(r.rows), 'pdf');
      }
      if (r.images.length) {
        setImages(r.images);
        if (!r.rows.length) {
          setMode('scan');
          setError('');
        }
      }
    } catch (e) {
      setError(`No pude leer el PDF: ${e.message || e}. Prueba pegando el texto desde Excel.`);
    } finally {
      setBusy(false);
    }
  }
  const refs = catalog.map((p) => p.ref),
    list = ops.retail.clients.find((c) => c.name === client)?.list || 'Mayorista 1';
  const used = stores.filter((s) => s.include);
  function create() {
    const c = ops.retail.clients.find((x) => x.name === client);
    const r = draftFromDocument(ops, doc, stores, { ...(c || {}), name: client });
    if (!r.draft.lines.length) {
      setError(
        'Ninguna referencia del documento tiene inventario en COLOSO todavía. La orden no se puede armar con esta demo.',
      );
      return;
    }
    if (client.trim())
      send('CLIENT_FORMAT', {
        client,
        format: {
          kind: doc.kind,
          stores: stores.map(({ name, label, city, address }) => ({ name, label, city, address })),
        },
      });
    if (
      send(
        'DRAFT',
        { draft: r.draft },
        `Orden armada desde el documento: ${r.draft.lines.length} líneas. Revisa y guarda.`,
      )
    )
      go('new');
  }
  return (
    <>
      <Back onClick={() => go('orders')} />
      <PageHead
        title="Pedido del cliente"
        description="Algunos clientes mandan su pedido en su propio formato. COLOSO lo lee y arma la orden de pedido con una tienda por columna."
      />
      <div className="import-modes" role="tablist">
        {[
          ['pdf', 'Subir PDF', FileUp],
          ['text', 'Pegar desde Excel o PDF', ClipboardPaste],
          ['scan', 'Hoja escaneada', ScanLine],
        ].map(([k, l, Icon]) => (
          <button
            key={k}
            role="tab"
            aria-selected={mode === k}
            onClick={() => {
              setMode(k);
              setError('');
            }}
          >
            <Icon size={18} />
            {l}
          </button>
        ))}
      </div>
      {mode === 'pdf' && (
        <section className="production-panel">
          <h2>PDF que mandó el cliente</h2>
          <label className="import-file">
            <FileUp size={22} />
            <span>{busy ? 'Leyendo…' : fileName || 'Elige el PDF del pedido'}</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              disabled={busy}
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>
          <p className="wk-caption">
            El archivo se lee en este navegador y no se sube a ningún lado. Si es un PDF exportado de Excel, se leen las
            columnas. Si es un escaneo, pasa a «Hoja escaneada» para transcribirlo viendo la página.
          </p>
        </section>
      )}
      {mode === 'text' && (
        <section className="production-panel">
          <div className="wk-section-head">
            <h2>Texto del pedido</h2>
            <button
              className="wk-btn quiet"
              onClick={() => {
                setText(tableSample);
                load(parseStoreTable(rowsFromText(tableSample)));
              }}
            >
              Cargar ejemplo · NAVANA
            </button>
          </div>
          <textarea
            className="import-text"
            rows="8"
            value={text}
            placeholder={
              'Copia la tabla del Excel del cliente, con el encabezado, y pégala aquí.\nREF  DESCRIPCIÓN  BOSA  DUITAMA  …  PRECIO  TOTAL  COLORES'
            }
            onChange={(e) => setText(e.target.value)}
          />
          <div className="production-actions">
            <p>Desde Excel se conservan las casillas vacías. Desde un PDF, revisa las filas marcadas.</p>
            <button
              className="wk-btn primary"
              disabled={!text.trim()}
              onClick={() => load(parseStoreTable(rowsFromText(text)))}
            >
              Leer pedido
            </button>
          </div>
        </section>
      )}
      {mode === 'scan' && (
        <section className="production-panel">
          <div className="wk-section-head">
            <h2>Hoja escaneada</h2>
            <button className="wk-btn quiet" onClick={() => setScan(scanSample)}>
              Cargar ejemplo · pedido 077
            </button>
          </div>
          <p>
            Una hoja escaneada no trae texto. Escribe una línea por referencia como se lee en la hoja:{' '}
            <strong>código | tallas de la primera tienda | tallas de la segunda</strong>. Las tallas van como en el
            talonario (<code>4-16=3</code>, <code>4=2 6-16=3</code>) o con los dígitos de la hoja desde la talla inicial
            (<code>2444444</code>).
          </p>
          <div className={images.length ? 'scan-layout' : ''}>
            {images.length > 0 && (
              <div className="scan-pages">
                <button className="wk-btn quiet" onClick={() => setTurn((turn + 90) % 360)}>
                  <RotateCw size={16} />
                  Girar
                </button>
                {images.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Página ${i + 1} del pedido escaneado`}
                    style={{ transform: `rotate(${turn}deg)` }}
                  />
                ))}
              </div>
            )}
            <div>
              <div className="wk-form-grid">
                {scan.stores.map((n, i) => (
                  <label key={i}>
                    Tienda {i + 1}
                    <input
                      value={n}
                      maxLength={200}
                      onChange={(e) =>
                        setScan({ ...scan, stores: scan.stores.map((x, j) => (j === i ? e.target.value : x)) })
                      }
                    />
                  </label>
                ))}
                <label>
                  Talla inicial de los dígitos
                  <select value={scan.first} onChange={(e) => setScan({ ...scan, first: e.target.value })}>
                    {docSizes.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </div>
              {scan.stores.length < 6 && (
                <button
                  className="wk-text-button"
                  onClick={() => setScan({ ...scan, stores: [...scan.stores, `Tienda ${scan.stores.length + 1}`] })}
                >
                  <Plus size={16} />
                  Agregar tienda
                </button>
              )}
              <textarea
                className="import-text"
                rows="8"
                value={scan.text}
                placeholder="N6022 Bermuda niño cargo | 2444444 | 2444444"
                onChange={(e) => setScan({ ...scan, text: e.target.value })}
              />
              <div className="production-actions">
                <p>
                  Cliente
                  <input
                    aria-label="Cliente del pedido escaneado"
                    list="ck-clients-import"
                    value={client}
                    maxLength={200}
                    onChange={(e) => setClient(e.target.value)}
                  />
                </p>
                <button
                  className="wk-btn primary"
                  disabled={!scan.text.trim() || scan.stores.some((s) => !s.trim())}
                  onClick={() =>
                    load(
                      {
                        ...parseTranscription(
                          scan.text,
                          scan.stores.map((s) => s.trim()),
                          scan.first,
                        ),
                        client,
                      },
                      'scan',
                    )
                  }
                >
                  Leer transcripción
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
      {error && (
        <p className="wk-error" role="alert">
          {error}
        </p>
      )}
      {doc && (
        <section className="production-panel import-result">
          <div className="wk-section-head">
            <h2>Así lo leyó COLOSO</h2>
            <span className="wk-status active">{doc.kind}</span>
          </div>
          {doc.warnings.map((w, i) => (
            <p key={i} className="import-warning">
              <AlertTriangle size={16} />
              {w}
            </p>
          ))}
          <div className="wk-form-grid">
            <label>
              Cliente
              <input
                list="ck-clients-import"
                value={client}
                maxLength={200}
                onChange={(e) => setClient(e.target.value)}
              />
            </label>
            {doc.date && (
              <label>
                Fecha del documento
                <input value={doc.date} readOnly />
              </label>
            )}
            {doc.deliveryDate && (
              <label>
                Entrega al cliente
                {doc.deliveryStart && doc.deliveryStart !== doc.deliveryDate ? ` · desde ${doc.deliveryStart}` : ''}
                <input value={doc.deliveryDate} readOnly />
              </label>
            )}
          </div>
          <datalist id="ck-clients-import">
            {ops.retail.clients.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
          {saved && (
            <p className="wk-caption">
              Formato de {saved.client} reconocido: {saved.kind}. Se usaron las tiendas guardadas en su último pedido.
            </p>
          )}
          <h3>Tiendas del documento</h3>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Incluir</th>
                  <th>Columna</th>
                  <th>Nombre de la tienda</th>
                  <th>Ciudad</th>
                  <th>Dirección</th>
                  <th>Prendas</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((st, i) => {
                  const n = doc.rows.reduce((a, r) => a + (r.qty[st.name] || 0), 0);
                  const set = (patch) => setStores(stores.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                  return (
                    <tr key={st.name}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Incluir ${st.name}`}
                          checked={st.include}
                          disabled={!n}
                          onChange={(e) => set({ include: e.target.checked })}
                        />
                      </td>
                      <td>{st.name}</td>
                      <td>
                        <input
                          aria-label={`Nombre de ${st.name}`}
                          value={st.label}
                          maxLength={200}
                          onChange={(e) => set({ label: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Ciudad de ${st.name}`}
                          value={st.city}
                          maxLength={200}
                          onChange={(e) => set({ city: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Dirección de ${st.name}`}
                          value={st.address}
                          maxLength={200}
                          onChange={(e) => set({ address: e.target.value })}
                        />
                      </td>
                      <td>{n}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <h3>Referencias</h3>
          <div className="wk-table-wrap">
            <table className="wk-table import-rows">
              <thead>
                <tr>
                  <th>Referencia</th>
                  {used.map((s) => (
                    <th key={s.name}>{s.label}</th>
                  ))}
                  <th>Total</th>
                  <th>Precio del documento</th>
                  <th>Precio en COLOSO · {list}</th>
                  <th>Observaciones</th>
                  <th>En COLOSO</th>
                </tr>
              </thead>
              <tbody>
                {doc.rows.map((r, i) => {
                  const m = matchRef(r.ref, refs),
                    p = m.ref && priceFor(ops, m.ref, list);
                  return (
                    <tr key={i} className={r.review ? 'needs-review' : ''}>
                      <td>
                        <strong>{r.ref}</strong>
                        <small>{r.description}</small>
                      </td>
                      {used.map((s) => (
                        <td key={s.name}>{r.qty[s.name] ?? '—'}</td>
                      ))}
                      <td>
                        <strong>{r.units}</strong>
                        {r.total != null && r.total !== r.units && (
                          <small className="shortage">El documento dice {r.total}</small>
                        )}
                      </td>
                      <td>{r.price ? money(r.price) : '—'}</td>
                      <td className={p && r.price && p !== r.price ? 'shortage' : ''}>
                        {p ? money(p) : m.ref ? 'Sin precio en la lista' : '—'}
                      </td>
                      <td>
                        {r.notes || '—'}
                        {(r.from || r.to) && (
                          <small>
                            Tallas {r.from} a {r.to}
                          </small>
                        )}
                      </td>
                      <td>
                        {m.ref ? (
                          <span className="wk-status success">{m.guessed ? `Sí · ${m.ref}` : 'Sí'}</span>
                        ) : m.ambiguous ? (
                          <span className="wk-status warning">Varias: {m.ambiguous.join(', ')}</span>
                        ) : (
                          <span className="wk-status">Sin inventario</span>
                        )}
                        {r.review && <small className="shortage">Revisar cantidades</small>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="production-actions">
            <p>
              {doc.rows.filter((r) => matchRef(r.ref, refs).ref).length} de {doc.rows.length} referencias tienen
              inventario en COLOSO. Las cantidades por tienda se nivelan por talla según lo disponible; las
              observaciones quedan en cada línea. Reemplaza el borrador de «Nuevo pedido».
            </p>
            <button className="wk-btn primary" disabled={!used.length} onClick={create}>
              Armar orden de pedido <ArrowRight size={16} />
            </button>
          </div>
          <p className="wk-caption">
            Demo: Bodega solo tiene inventario cargado de {refs.length} referencias, así que la mayoría del documento
            queda listada sin inventario. Con el inventario real, todas entrarían a la orden.
          </p>
        </section>
      )}
      {!doc && !error && mode !== 'scan' && (
        <Empty title="Sin documento todavía">
          Sube el PDF o pega el texto del pedido. También puedes cargar el ejemplo.
        </Empty>
      )}
    </>
  );
}
