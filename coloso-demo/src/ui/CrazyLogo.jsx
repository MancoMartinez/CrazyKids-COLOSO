// Logo oficial de Crazy Kids, idéntico al de «logo versiones.pdf»: los vectores, el ® y el degradado salen del archivo
// (ui/logoPaths.js) y aquí solo se elige la versión. No se deforma, no se rota y no se recolorea fuera del manual.
// variant: 'vertical' | 'horizontal' | 'symbol'. tagline: con «BOYS & GIRLS»; el manual pide omitirlo en tamaños
// pequeños (vertical por debajo de 72 × 99,8 px, horizontal por debajo de 135 × 60 px).
// tone (versiones del manual):
//   'blue'     símbolo Azul Enérgico y palabra Negro Profundo (sobre oscuro, `dark`: palabra Blanco Algodón)
//   'gradient' símbolo en el degradado oficial y palabra Negro Profundo (con `dark`: Blanco Algodón)
//   'ink'      todo en Negro Profundo (positivo)
//   'algodon'  todo en Blanco Algodón (negativo, sobre fondos oscuros)
import React, { useId } from 'react';
import { LOGO } from './logoPaths.js';

export const MARCA = {
  algodon: '#f4f0ed',
  rosaSuave: '#fcaece',
  rosaChicle: '#fc7abe',
  rojo: '#fc3838',
  azulHielo: '#a7d8f9',
  azul: '#3939ff',
  azulNeon: '#001ce9',
  negro: '#201e1f',
  lima: '#daff02',
  verde: '#37de52',
  verdeBosque: '#1f3d19',
  lila: '#dbb8ff',
  violeta: '#b76df7',
  violetaElectrico: '#7d00ff',
  uva: '#4e356e',
  azulNoche: '#040e3d',
  vino: '#590202',
};

export default function CrazyLogo({
  variant = 'horizontal',
  tagline = true,
  tone = 'blue',
  dark = false,
  height = 40,
  className = '',
  title = 'Crazy Kids',
}) {
  const id = 'ck' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const lay = LOGO[variant === 'horizontal' ? 'horizontal' : 'vertical'];
  const [x, y, w, h] = variant === 'symbol' ? lay.boxSymbol : tagline ? lay.box : lay.boxShort;
  const word = tone === 'ink' ? MARCA.negro : tone === 'algodon' || dark ? MARCA.algodon : MARCA.negro;
  const sym = tone === 'ink' ? MARCA.negro : tone === 'algodon' ? MARCA.algodon : MARCA.azul;
  let inner = tone === 'gradient' ? lay.grad.replaceAll('{ID}', id) : lay.sym.replaceAll('{S}', sym);
  if (variant !== 'symbol') inner += lay.word.replaceAll('{W}', word) + (tagline ? lay.tag.replaceAll('{W}', word) : '');
  return (
    <svg
      className={`ck-logo ck-logo-${variant} ${className}`}
      viewBox={`${x} ${y} ${w} ${h}`}
      height={height}
      width={Math.round((height * w) / h)}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : 'true'}
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}
