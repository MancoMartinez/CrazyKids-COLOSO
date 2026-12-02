export const runwayChapters = [
  { at: 0, label: 'Silueta' },
  { at: 3, label: 'Retrato' },
  { at: 12, label: 'Detalles' },
  { at: 20, label: 'Actitud' },
];
export function frameAtmosphere(pixels, previous) {
  let r = 0,
    g = 0,
    b = 0,
    movement = 0;
  const count = pixels.length / 4;
  if (!count) return { color: '#8574e8', energy: 0 };
  for (let i = 0; i < pixels.length; i += 4) {
    r += pixels[i];
    g += pixels[i + 1];
    b += pixels[i + 2];
    if (previous?.length === pixels.length)
      movement +=
        Math.abs(pixels[i] - previous[i]) +
        Math.abs(pixels[i + 1] - previous[i + 1]) +
        Math.abs(pixels[i + 2] - previous[i + 2]);
  }
  const rgb = [r, g, b].map((c) => Math.round(c / count));
  return {
    color: `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`,
    energy: Math.min(1, movement / (count * 3 * 45)),
  };
}
