// Referencias nuevas del catálogo (tablero, 15 dic): Martha o Adiela pegan las referencias que salieron en el
// catálogo de Publuu (copiadas de una hoja: referencia, nombre y precios por lista) y, si quieren, una foto de cada una.
// COLOSO no entra a Publuu: el catálogo se publica allá y aquí se cargan sus referencias para vender con ellas.
import React, { useMemo, useState } from 'react';
import { Upload, ClipboardPaste } from 'lucide-react';
import { money } from './model.js';
import { parseCatalogRows } from './catalogRows.js';

const MAX_SIDE = 320;

// La foto se reduce en el navegador a 320 px y JPEG para que quepa con el resto de datos.
export function shrinkPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('No es una imagen'));
    const url = URL.createObjectURL(file),
      img = new Image();
    img.onload = () => {
      const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height)),
        c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let q = 0.8,
        out = c.toDataURL('image/jpeg', q);
      while (out.length > 100000 && q > 0.35) out = c.toDataURL('image/jpeg', (q -= 0.15));
      out.length > 100000 ? reject(new Error('La foto quedó muy pesada')) : resolve(out);
    };
    img.onerror = () => reject(new Error('No se pudo leer la imagen'));
    img.src = url;
  });
}

export default function CatalogImport({ r, send }) {
  const [open, setOpen] = useState(false),
    [text, setText] = useState(''),
    [cols, setCols] = useState(() => r.lists.filter((l) => ['Detal', 'Mayorista 1', 'Mayorista 2'].includes(l))),
    [photos, setPhotos] = useState({}),
    [msg, setMsg] = useState('');
  const rows = useMemo(() => parseCatalogRows(text, cols), [text, cols]);
  const known = (ref) => r.articles.find((a) => a.ref === ref);
  const pick = async (ref, file) => {
    try {
      const data = await shrinkPhoto(file);
      setPhotos((p) => ({ ...p, [ref]: data }));
    } catch (e) {
      setMsg(`${ref}: ${e.message}.`);
    }
  };
  const load = () => {
    let ok = 0;
    for (const x of rows) {
      const old = known(x.ref);
      const done = send(
        'RETAIL_ARTICLE',
        {
          article: {
            ref: x.ref,
            code: old?.code || x.ref,
            name: x.name,
            cost: old?.cost || 0,
            prices: { ...(old?.prices || {}), ...x.prices },
            ...(photos[x.ref] ? { photo: photos[x.ref] } : {}),
          },
        },
        '',
      );
      if (done) ok++;
    }
    setMsg(`${ok} de ${rows.length} referencias cargadas en Artículos y precios.`);
    if (ok === rows.length) {
      setText('');
      setPhotos({});
    }
  };
  if (!open)
    return (
      <div className="wk-practice catalog-import-cta">
        <div>
          <strong>Referencias nuevas del catálogo</strong>
          <p>Pega las referencias nuevas de Publuu con sus precios y, si quieres, una foto de cada una.</p>
        </div>
        <button className="wk-btn" onClick={() => setOpen(true)}>
          <ClipboardPaste size={17} />
          Cargar referencias nuevas
        </button>
      </div>
    );
  return (
    <section className="production-panel catalog-import">
      <div className="wk-section-head">
        <div>
          <h2>Referencias nuevas del catálogo</h2>
          <p>
            Copia de una hoja de cálculo o escribe una referencia por línea: <strong>referencia, nombre</strong> y los
            precios en este orden. Los precios quedan de 1.000 en 1.000.
          </p>
        </div>
        <button className="wk-btn quiet" onClick={() => setOpen(false)}>
          Cerrar
        </button>
      </div>
      <fieldset className="catalog-cols">
        <legend>Columnas de precio, en orden</legend>
        {r.lists.map((l) => (
          <label key={l} className="packing-check">
            <input
              type="checkbox"
              checked={cols.includes(l)}
              onChange={(e) =>
                setCols(
                  e.target.checked ? r.lists.filter((x) => x === l || cols.includes(x)) : cols.filter((x) => x !== l),
                )
              }
            />
            {l}
          </label>
        ))}
      </fieldset>
      <label className="catalog-paste">
        Referencias
        <textarea
          rows={6}
          value={text}
          placeholder={`J6301\tJean niña bota recta\t45000\t32000\t30000`}
          onChange={(e) => {
            setText(e.target.value);
            setMsg('');
          }}
        />
        <small>Ejemplo ilustrativo: referencia, nombre, {cols.join(', ') || 'precios'}.</small>
      </label>
      {rows.length > 0 && (
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Foto</th>
                <th>Referencia</th>
                <th>Estado</th>
                {cols.map((l) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.ref}>
                  <td>
                    <label className="catalog-photo">
                      {photos[x.ref] || known(x.ref)?.photo ? (
                        <img src={photos[x.ref] || known(x.ref).photo} alt={`Foto de ${x.ref}`} />
                      ) : (
                        <Upload size={18} />
                      )}
                      <input type="file" accept="image/*" onChange={(e) => pick(x.ref, e.target.files[0])} />
                    </label>
                  </td>
                  <td>
                    <strong>{x.ref}</strong>
                    <small>{x.name}</small>
                  </td>
                  <td>{known(x.ref) ? 'Ya existe: se actualiza' : 'Nueva'}</td>
                  {cols.map((l) => (
                    <td key={l}>{x.prices[l] ? money(x.prices[l]) : '—'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="production-actions">
        <button className="wk-btn primary" disabled={!rows.length} onClick={load}>
          Cargar {rows.length || ''} {rows.length === 1 ? 'referencia' : 'referencias'}
        </button>
        {msg && <span className="wk-caption">{msg}</span>}
      </div>
    </section>
  );
}
