// Pixel-level film filters. They never touch the original captures: each call
// returns a new canvas, so filters can be switched freely after shooting.

export const FILTERS = [
  { id: 'original', name: 'Original', swatch: 'linear-gradient(135deg, #8d8d8d, #d9d9d9)' },
  { id: 'golden', name: 'Cozy Golden', swatch: 'linear-gradient(135deg, #ffcf6b, #a4561b)' },
  { id: 'snowy', name: 'Snowy Glow', swatch: 'linear-gradient(135deg, #ffffff, #a9c4e6)' },
  { id: 'bw', name: 'Classic B&W', swatch: 'linear-gradient(135deg, #111111, #f2f2f2)' },
  { id: 'velvet', name: 'Retro Velvet', swatch: 'linear-gradient(135deg, #e0475a, #4a0a1c)' }
];

// matrix rows produce r,g,b from [r,g,b]; offset is added afterwards.
const PARAMS = {
  golden: {
    matrix: [[1.08, 0.06, 0], [0.02, 1.0, 0], [0, 0.02, 0.8]],
    offset: [14, 6, -6],
    saturation: 1.08,
    contrast: 1.06,
    lift: 6,
    vignette: 0.38,
    edgeTint: [70, 32, 0],
    grain: 0
  },
  snowy: {
    matrix: [[0.96, 0.02, 0.02], [0.02, 0.98, 0.02], [0.02, 0.04, 1.04]],
    offset: [4, 12, 24],
    saturation: 0.78,
    contrast: 0.88,
    lift: 34,
    glow: 0.32,
    grain: 0
  },
  bw: {
    mono: true,
    contrast: 1.22,
    lift: 10,
    vignette: 0.3,
    edgeTint: [0, 0, 0],
    grain: 14
  },
  velvet: {
    matrix: [[1.12, 0.02, 0], [0, 0.9, 0.04], [0.06, 0, 0.88]],
    offset: [10, -6, 8],
    saturation: 1.12,
    contrast: 1.1,
    lift: 26,
    vignette: 0.5,
    edgeTint: [60, 0, 18],
    grain: 9
  }
};

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

// Returns a new canvas with the filter applied to `source` (canvas or image).
export const applyFilter = (source, filterId) => {
  const w = source.width;
  const h = source.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, w, h);

  const p = PARAMS[filterId];
  if (!p) return out;

  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;
  const m = p.matrix;
  const off = p.offset || [0, 0, 0];
  const sat = p.saturation ?? 1;
  const con = p.contrast ?? 1;
  const lift = p.lift || 0;
  const liftScale = (255 - lift) / 255;
  const vig = p.vignette || 0;
  const tint = p.edgeTint || [0, 0, 0];
  const glow = p.glow || 0;
  const grain = p.grain || 0;
  const cx = w / 2;
  const cy = h / 2;

  for (let y = 0; y < h; y++) {
    const dy = (y - cy) / cy;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      if (m) {
        const nr = r * m[0][0] + g * m[0][1] + b * m[0][2];
        const ng = r * m[1][0] + g * m[1][1] + b * m[1][2];
        const nb = r * m[2][0] + g * m[2][1] + b * m[2][2];
        r = nr; g = ng; b = nb;
      }
      r += off[0]; g += off[1]; b += off[2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (p.mono) {
        r = g = b = lum;
      } else if (sat !== 1) {
        r = lum + (r - lum) * sat;
        g = lum + (g - lum) * sat;
        b = lum + (b - lum) * sat;
      }

      r = (r - 128) * con + 128;
      g = (g - 128) * con + 128;
      b = (b - 128) * con + 128;

      r = lift + r * liftScale;
      g = lift + g * liftScale;
      b = lift + b * liftScale;

      if (vig || glow) {
        const dx = (x - cx) / cx;
        const dist = Math.min(1, (dx * dx + dy * dy) / 2);
        const e = dist * dist;
        if (vig) {
          const k = 1 - vig * e;
          r = r * k + tint[0] * vig * e;
          g = g * k + tint[1] * vig * e;
          b = b * k + tint[2] * vig * e;
        }
        if (glow) {
          const k = glow * e * 1.6;
          r += (255 - r) * k;
          g += (255 - g) * k;
          b += (255 - b) * k;
        }
      }

      if (grain) {
        const n = (Math.random() - 0.5) * grain;
        r += n; g += n; b += n;
      }

      d[i] = clamp(r);
      d[i + 1] = clamp(g);
      d[i + 2] = clamp(b);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return out;
};
