// High-resolution Canvas 2D renderer for Mistletoe strips and export layouts.
// The eight original captures are never modified: every render derives resized
// and filtered copies on demand, so themes and filters can change freely.

import { calculateCropTransform } from '../utils/cropHelper';
import { applyFilter } from './filters';
import {
  STRIP_W,
  STRIP_H,
  STRIP_SLOTS,
  FOOTER_TOP,
  PHOTOS_PER_STRIP,
  getTheme,
  getNameFont,
  getMessageFont
} from './config';

const PREVIEW_MAX_DIM = 720;
const EXPORT_MAX_DIM = 1800;
const TYPEWRITER = { family: '"Courier Prime", monospace', weight: 700 };
const STORY_FONT = { family: '"Mountains of Christmas", cursive', weight: 700 };

// ---------------------------------------------------------------------------
// Photo source cache
// ---------------------------------------------------------------------------

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load photo'));
    img.src = src;
  });

const resizeToCanvas = (img, maxDim) => {
  const k = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * k));
  canvas.height = Math.max(1, Math.round(img.height * k));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
};

// Caches decoded/resized/filtered photo canvases keyed by photo id.
// Large (preview-sized) filtered copies are kept for the active filter only.
export const createRenderCache = () => {
  const images = new Map();
  const sized = new Map();
  const filtered = new Map();

  const getImage = (photo) => {
    if (!images.has(photo.id)) images.set(photo.id, loadImage(photo.src));
    return images.get(photo.id);
  };

  const getSized = (photo, maxDim) => {
    const key = `${photo.id}|${maxDim}`;
    if (!sized.has(key)) sized.set(key, getImage(photo).then((img) => resizeToCanvas(img, maxDim)));
    return sized.get(key);
  };

  return {
    async getSource(photo, maxDim, filterId) {
      if (!photo) return null;
      const base = await getSized(photo, maxDim);
      if (filterId === 'original') return { base, filtered: null };
      const key = `${maxDim}|${filterId}|${photo.id}`;
      if (!filtered.has(key)) {
        if (maxDim >= 400) {
          for (const k of filtered.keys()) {
            if (k.startsWith(`${maxDim}|`) && !k.startsWith(`${maxDim}|${filterId}|`)) filtered.delete(k);
          }
        }
        filtered.set(key, applyFilter(base, filterId));
      }
      return { base, filtered: filtered.get(key) };
    },
    clear() {
      images.clear();
      sized.clear();
      filtered.clear();
    }
  };
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const mulberry32 = (seed) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const hexToRgb = (hex) => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const luminance = (hex) => {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (a, b) => {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

// Keep footer text readable when the user picks a custom background.
const resolveInk = (theme, background) => {
  if (!background || contrastRatio(background, theme.ink) >= 3) return theme.ink;
  return luminance(background) > 0.35 ? '#2a1a12' : '#fff8ec';
};

const fontString = (font, size) => `${font.weight} ${size}px ${font.family}`;

// Shrinks the font until `text` fits in maxW; returns the applied size.
const fitFont = (ctx, text, font, size, maxW, minSize = 6) => {
  let s = size;
  ctx.font = fontString(font, s);
  while (s > minSize && ctx.measureText(text).width > maxW) {
    s -= 0.5;
    ctx.font = fontString(font, s);
  }
  return s;
};

const currentScale = (ctx) => {
  const t = ctx.getTransform();
  return Math.hypot(t.a, t.b);
};

export const formatDate = (iso) => {
  const parts = (iso || '').split('-');
  if (parts.length !== 3 || parts.some((p) => !p)) return '';
  const [y, m, d] = parts;
  return `${d} · ${m} · ${y}`;
};

const loadedFonts = new Set();

// Canvas text silently falls back to system fonts unless webfonts are loaded first.
export const ensureFonts = async (design) => {
  if (!document.fonts?.load) return;
  const fonts = [getNameFont(design.nameFontId), getMessageFont(design.messageFontId), TYPEWRITER, STORY_FONT];
  await Promise.all(
    fonts.map(async (font) => {
      const spec = fontString(font, 32);
      if (loadedFonts.has(spec)) return;
      try {
        await document.fonts.load(spec, 'Merry Christmas ♡ 0123');
        loadedFonts.add(spec);
      } catch {
        // Fall back to the next family in the stack.
      }
    })
  );
};

const strokeInset = (ctx, w, h, inset, color, lineWidth, alpha = 1, dash = null) => {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  if (dash) {
    ctx.setLineDash(dash);
    ctx.lineCap = 'round';
  }
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  ctx.restore();
};

const heartPath = (ctx, x, y, s) => {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.78, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.78, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.closePath();
};

// ---------------------------------------------------------------------------
// Paper and patterns (all in design units; w/h vary by layout)
// ---------------------------------------------------------------------------

const drawPattern = (ctx, theme, w, h, seed) => {
  const rand = mulberry32(seed);
  const area = (w * h) / (STRIP_W * STRIP_H);

  switch (theme.pattern) {
    case 'noel': {
      ctx.fillStyle = 'rgba(120, 80, 40, 0.08)';
      for (let i = 0; i < Math.round(320 * area); i++) {
        ctx.fillRect(rand() * w, rand() * h, 0.9, 0.9);
      }
      strokeInset(ctx, w, h, 6, theme.ink, 2.4, 0.85);
      strokeInset(ctx, w, h, 10, theme.accent, 1, 0.9);
      break;
    }
    case 'velvet': {
      const fold = 24;
      for (let x = 0; x < w; x += fold) {
        const g = ctx.createLinearGradient(x, 0, x + fold, 0);
        g.addColorStop(0, 'rgba(0, 0, 0, 0.26)');
        g.addColorStop(0.5, 'rgba(255, 255, 255, 0.07)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, fold, h);
      }
      const sheen = ctx.createRadialGradient(w / 2, 0, 0, w / 2, 0, h * 0.6);
      sheen.addColorStop(0, 'rgba(255, 214, 140, 0.18)');
      sheen.addColorStop(1, 'rgba(255, 214, 140, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
      strokeInset(ctx, w, h, 6, '#d4af37', 2, 1);
      strokeInset(ctx, w, h, 10, '#d4af37', 0.7, 0.8);
      break;
    }
    case 'pine': {
      for (let i = 0; i < Math.round(140 * area); i++) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + rand() * 0.45})`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 0.5 + rand() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      const trees = Math.max(5, Math.round(w / 34));
      for (let i = 0; i <= trees; i++) {
        const x = (i / trees) * w + (rand() - 0.5) * 12;
        const th = 34 + rand() * 34;
        const tw = th * 0.6;
        for (let layer = 0; layer < 3; layer++) {
          const top = h - th + layer * th * 0.24;
          const lw = tw * (0.55 + layer * 0.22);
          ctx.beginPath();
          ctx.moveTo(x, top);
          ctx.lineTo(x - lw / 2, top + th * 0.42);
          ctx.lineTo(x + lw / 2, top + th * 0.42);
          ctx.closePath();
          ctx.fill();
        }
      }
      strokeInset(ctx, w, h, 6, theme.ink, 1.2, 0.55);
      break;
    }
    case 'hearts': {
      for (let i = 0; i < Math.round(40 * area); i++) {
        const s = 5 + rand() * 7;
        ctx.save();
        ctx.translate(rand() * w, rand() * h);
        ctx.rotate((rand() - 0.5) * 0.8);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + rand() * 0.3})`;
        heartPath(ctx, 0, -s / 2, s);
        ctx.fill();
        ctx.restore();
      }
      strokeInset(ctx, w, h, 7, theme.ink, 1.2, 0.55, [0.1, 4]);
      break;
    }
    case 'snow': {
      const frost = ctx.createLinearGradient(0, 0, 0, h);
      frost.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      frost.addColorStop(0.4, 'rgba(255, 255, 255, 0)');
      frost.addColorStop(1, 'rgba(160, 178, 204, 0.25)');
      ctx.fillStyle = frost;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < Math.round(180 * area); i++) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + rand() * 0.5})`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 0.4 + rand() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      strokeInset(ctx, w, h, 6, '#ffffff', 3, 0.95);
      strokeInset(ctx, w, h, 10, '#8ea3bf', 0.8, 0.9);
      break;
    }
    case 'icing': {
      ctx.fillStyle = '#fff6e8';
      for (let y = 0; y < h; y += 12) {
        ctx.beginPath();
        ctx.arc(0, y + 6, 6, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(w, y + 6, 6, Math.PI / 2, (Math.PI * 3) / 2);
        ctx.fill();
      }
      strokeInset(ctx, w, h, 11, '#fff6e8', 2.2, 0.95, [0.1, 6]);
      const candy = ['#d33a3a', '#3f8a47', '#f3c742'];
      for (let i = 0; i < Math.round(26 * area); i++) {
        ctx.fillStyle = candy[i % candy.length];
        ctx.beginPath();
        ctx.arc(14 + rand() * (w - 28), 14 + rand() * (h - 28), 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      break;
  }
};

const drawPaper = (ctx, theme, background, w, h, seed) => {
  ctx.fillStyle = background || theme.paper;
  ctx.fillRect(0, 0, w, h);
  drawPattern(ctx, theme, w, h, seed);
};

// ---------------------------------------------------------------------------
// Photos, decorations, footer
// ---------------------------------------------------------------------------

const drawCover = (ctx, src, x, y, w, h) => {
  const t = calculateCropTransform(src.width, src.height, w, h, null);
  const sx = (t.maxOffsetX - t.offsetXClamped) / t.s;
  const sy = (t.maxOffsetY - t.offsetYClamped) / t.s;
  ctx.drawImage(src, sx, sy, w / t.s, h / t.s, x, y, w, h);
};

const drawPhoto = (ctx, { x, y, w, h }, source, intensity, theme, ink, poseNumber) => {
  const k = currentScale(ctx);
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 4 * k;
  ctx.shadowOffsetY = 1.5 * k;
  ctx.fillStyle = theme.photoBorder;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.restore();

  if (source) {
    drawCover(ctx, source.base, x, y, w, h);
    if (source.filtered && intensity > 0) {
      ctx.save();
      ctx.globalAlpha = intensity;
      drawCover(ctx, source.filtered, x, y, w, h);
      ctx.restore();
    }
    return;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.6;
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, `Pose ${poseNumber}`, TYPEWRITER, Math.min(16, h / 4), w - 20);
  ctx.fillText(`Pose ${poseNumber}`, x + w / 2, y + h / 2);
  ctx.restore();
};

const drawDecor = (ctx, img, { x, y, size, angle = 0, flipX = false }) => {
  if (!img) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
};

const ribbonColours = (theme) =>
  theme.id === 'velvet' ? { fill: '#d4af37', tail: '#a8861f', text: '#3a0a0a' } : { fill: '#b3121b', tail: '#7e0b10', text: '#fff8ec' };

const drawRibbon = (ctx, cx, cy, width, colours) => {
  const half = width / 2;
  const hh = 12;
  ctx.fillStyle = colours.tail;
  [-1, 1].forEach((dir) => {
    const inner = cx + dir * (half - 6);
    const outer = cx + dir * (half + 14);
    ctx.beginPath();
    ctx.moveTo(inner, cy - hh + 5);
    ctx.lineTo(outer, cy - hh + 5);
    ctx.lineTo(outer - dir * 7, cy + 5);
    ctx.lineTo(outer, cy + hh + 5);
    ctx.lineTo(inner, cy + hh + 5);
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillStyle = colours.fill;
  ctx.fillRect(cx - half, cy - hh, width, hh * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(cx - half, cy - hh, width, 3);
};

const drawPostmark = (ctx, cx, cy, r, ink, iso) => {
  const parts = (iso || '').split('-');
  const hasDate = parts.length === 3 && parts.every(Boolean);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([2, 2]);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(0, 0, r - 3.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fontString(TYPEWRITER, r * 0.3);
  ctx.fillText('NOEL', 0, -r * 0.5);
  ctx.font = fontString(TYPEWRITER, r * 0.42);
  ctx.fillText(hasDate ? `${parts[2]}.${parts[1]}` : '♡', 0, 0);
  ctx.font = fontString(TYPEWRITER, r * 0.3);
  ctx.fillText(hasDate ? parts[0] : 'XMAS', 0, r * 0.5);
  ctx.restore();
};

const drawFooter = (ctx, design, theme, ink, stripIndex) => {
  const cx = STRIP_W / 2;
  const message = design.message.trim();
  const names = design.names.trim();
  const caption = (design.captions[stripIndex] || '').trim();
  const dateText = design.showDate ? formatDate(design.date) : '';
  const nameFont = getNameFont(design.nameFontId);
  const msgFont = getMessageFont(design.messageFontId);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;

  if (message) {
    fitFont(ctx, message, msgFont, 26, 236, 10);
    ctx.fillText(message, cx, FOOTER_TOP + 28);
  }

  if (names) {
    const nameY = FOOTER_TOP + 62;
    if (design.footerStyle === 'ribbon') {
      const size = fitFont(ctx, names, nameFont, 20, 190, 9);
      const colours = ribbonColours(theme);
      const width = Math.min(214, ctx.measureText(names).width + 34);
      drawRibbon(ctx, cx, nameY, width, colours);
      ctx.font = fontString(nameFont, size);
      ctx.fillStyle = colours.text;
      ctx.fillText(names, cx, nameY + 1);
      ctx.fillStyle = ink;
    } else {
      fitFont(ctx, names, nameFont, 22, 220, 9);
      ctx.fillText(names, cx, nameY);
    }
  }

  if (caption) {
    fitFont(ctx, caption, TYPEWRITER, 11, 180, 6);
    ctx.fillText(caption, cx, FOOTER_TOP + 89);
  }

  if (design.footerStyle === 'postmark') {
    drawPostmark(ctx, cx, FOOTER_TOP + 117, 21, ink, design.showDate ? design.date : '');
  } else if (dateText) {
    ctx.font = fontString(TYPEWRITER, 10);
    ctx.globalAlpha = 0.85;
    ctx.fillText(dateText, cx, FOOTER_TOP + 112);
  }
  ctx.restore();
};

// Draws one complete four-cut strip in design units (STRIP_W x STRIP_H) at the
// current transform. `sources` holds up to 4 {base, filtered} entries or null.
export const drawStrip = (ctx, { sources, design, stripIndex, decorations, decorImages }) => {
  const theme = getTheme(design.themeId);
  const ink = resolveInk(theme, design.background);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, STRIP_W, STRIP_H);
  ctx.clip();
  drawPaper(ctx, theme, design.background, STRIP_W, STRIP_H, 11 + stripIndex * 37);
  STRIP_SLOTS.forEach((slot, i) => {
    drawPhoto(ctx, slot, sources[i], design.intensity, theme, ink, stripIndex * PHOTOS_PER_STRIP + i + 1);
  });
  theme.ornaments.forEach((o) => drawDecor(ctx, decorImages.get(o.type), o));
  drawFooter(ctx, design, theme, ink, stripIndex);
  decorations.forEach((d) => drawDecor(ctx, decorImages.get(d.type), d));
  ctx.restore();
};

const loadStripSources = (cache, photos, stripIndex, maxDim, filterId) =>
  Promise.all(
    photos
      .slice(stripIndex * PHOTOS_PER_STRIP, (stripIndex + 1) * PHOTOS_PER_STRIP)
      .map((p) => cache.getSource(p, maxDim, filterId))
  );

const makeCanvas = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  return canvas;
};

// Strip background for the interactive editor (decorations are Fabric objects there).
export const renderStripPreview = async ({ cache, photos, design, stripIndex, decorImages, pixelWidth }) => {
  await ensureFonts(design);
  const sources = await loadStripSources(cache, photos, stripIndex, PREVIEW_MAX_DIM, design.filterId);
  const scale = pixelWidth / STRIP_W;
  const canvas = makeCanvas(STRIP_W * scale, STRIP_H * scale);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawStrip(ctx, { sources, design, stripIndex, decorations: [], decorImages });
  return canvas;
};

// Small square swatch of photo 1 rendered through a filter (filter picker).
export const renderFilterThumb = async ({ cache, photo, filterId, size }) => {
  const source = await cache.getSource(photo, 200, filterId);
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  drawCover(ctx, source.filtered || source.base, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.85);
};

// ---------------------------------------------------------------------------
// Export layouts
// ---------------------------------------------------------------------------

const drawStripAt = (ctx, x, y, scale, angleDeg, stripArgs) => {
  ctx.save();
  ctx.translate(x + (STRIP_W * scale) / 2, y + (STRIP_H * scale) / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.translate((-STRIP_W * scale) / 2, (-STRIP_H * scale) / 2);
  if (angleDeg) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 18 * scale;
    ctx.shadowOffsetY = 7 * scale;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, STRIP_W * scale, STRIP_H * scale);
    ctx.restore();
  }
  ctx.scale(scale, scale);
  drawStrip(ctx, stripArgs);
  ctx.restore();
};

const drawStory = (ctx, W, H, design, stripArgs, decorImages) => {
  const u = W / 300; // story design unit
  ctx.save();
  ctx.scale(u, u);
  const uh = H / u;
  const base = ctx.createLinearGradient(0, 0, 0, uh);
  base.addColorStop(0, '#6d0a14');
  base.addColorStop(1, '#250207');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 300, uh);
  drawPattern(ctx, { pattern: 'velvet' }, 300, uh, 5);
  const glow = ctx.createRadialGradient(150, 40, 0, 150, 40, 260);
  glow.addColorStop(0, 'rgba(255, 196, 92, 0.35)');
  glow.addColorStop(1, 'rgba(255, 196, 92, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 300, uh);
  const rand = mulberry32(99);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + rand() * 0.55})`;
    ctx.beginPath();
    ctx.arc(rand() * 300, rand() * uh, 0.3 + rand() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  drawDecor(ctx, decorImages.get('mistletoe'), { x: 34, y: 58, size: 40, angle: -16 });
  drawDecor(ctx, decorImages.get('mistletoe'), { x: 266, y: 58, size: 40, angle: 16 });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f3d27a';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 3 * u;
  fitFont(ctx, 'Merry Christmas', STORY_FONT, 34, 200);
  ctx.fillText('Merry Christmas', 150, 46);
  ctx.shadowBlur = 0;

  const sub = design.names.trim() || design.message.trim();
  if (sub) {
    ctx.fillStyle = '#fff3dc';
    const msgFont = getMessageFont(design.messageFontId);
    fitFont(ctx, sub, msgFont, 16, 220, 8);
    ctx.fillText(sub, 150, 74);
  }

  const dateText = design.showDate ? formatDate(design.date) : '';
  ctx.fillStyle = 'rgba(255, 243, 220, 0.85)';
  ctx.font = fontString(TYPEWRITER, 7);
  ctx.fillText(dateText ? `the mistletoe photobooth · ${dateText}` : 'the mistletoe photobooth', 150, uh - 22);
  ctx.restore();

  // Strips drawn in pixel space: 600 x 1800 each, tilted like loose prints.
  const scale = 2;
  const gap = 70;
  const left = (W - (STRIP_W * scale * 2 + gap)) / 2;
  const top = 470;
  drawStripAt(ctx, left, top, scale, -2.5, stripArgs[0]);
  drawStripAt(ctx, left + STRIP_W * scale + gap, top + 20, scale, 2.5, stripArgs[1]);
};

const drawSquare = async (ctx, W, design, cache, photos, decorImages) => {
  const u = W / 300;
  const theme = getTheme(design.themeId);
  const ink = resolveInk(theme, design.background);
  const sources = await Promise.all(photos.map((p) => cache.getSource(p, EXPORT_MAX_DIM, design.filterId)));

  ctx.save();
  ctx.scale(u, u);
  drawPaper(ctx, theme, design.background, 300, 300, 23);

  const margin = 15;
  const gap = 6;
  const cell = (300 - margin * 2 - gap * 2) / 3;
  const order = [0, 1, 2, 3, 'card', 4, 5, 6, 7];
  order.forEach((entry, idx) => {
    const x = margin + (idx % 3) * (cell + gap);
    const y = margin + Math.floor(idx / 3) * (cell + gap);
    if (entry !== 'card') {
      drawPhoto(ctx, { x, y, w: cell, h: cell }, sources[entry], design.intensity, theme, ink, entry + 1);
      return;
    }
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
    ctx.restore();

    const cx = x + cell / 2;
    drawDecor(ctx, decorImages.get('mistletoe'), { x: cx, y: y + 18, size: 24 });
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    const message = design.message.trim() || 'Merry Christmas ♡';
    fitFont(ctx, message, getMessageFont(design.messageFontId), 13, cell - 12, 5);
    ctx.fillText(message, cx, y + 44);
    const names = design.names.trim();
    if (names) {
      fitFont(ctx, names, getNameFont(design.nameFontId), 11, cell - 14, 5);
      ctx.fillText(names, cx, y + 60);
    }
    const dateText = design.showDate ? formatDate(design.date) : '';
    if (dateText) {
      ctx.font = fontString(TYPEWRITER, 5.5);
      ctx.fillText(dateText, cx, y + 75);
    }
    ctx.restore();
  });

  const cornerType = theme.ornaments[0]?.type || 'star';
  [[8, 8, -20], [292, 8, 20], [8, 292, -160], [292, 292, 160]].forEach(([x, y, a]) =>
    drawDecor(ctx, decorImages.get(cornerType), { x, y, size: 16, angle: a })
  );
  ctx.restore();
};

// Renders an export layout to a fresh canvas at print resolution.
export const renderExport = async (formatId, { photos, design, decorations, decorImages }) => {
  await ensureFonts(design);
  const cache = createRenderCache();
  try {
    const stripArgs = await Promise.all(
      [0, 1].map(async (stripIndex) => ({
        sources: await loadStripSources(cache, photos, stripIndex, EXPORT_MAX_DIM, design.filterId),
        design,
        stripIndex,
        decorations: decorations[stripIndex] || [],
        decorImages
      }))
    );

    switch (formatId) {
      case 'strip1':
      case 'strip2': {
        const scale = 4;
        const canvas = makeCanvas(STRIP_W * scale, STRIP_H * scale);
        const ctx = canvas.getContext('2d');
        ctx.scale(scale, scale);
        drawStrip(ctx, stripArgs[formatId === 'strip1' ? 0 : 1]);
        return canvas;
      }
      case 'pair': {
        const scale = 4;
        const canvas = makeCanvas(STRIP_W * scale * 2, STRIP_H * scale);
        const ctx = canvas.getContext('2d');
        drawStripAt(ctx, 0, 0, scale, 0, stripArgs[0]);
        drawStripAt(ctx, STRIP_W * scale, 0, scale, 0, stripArgs[1]);
        return canvas;
      }
      case 'story': {
        const canvas = makeCanvas(1440, 2560);
        drawStory(canvas.getContext('2d'), 1440, 2560, design, stripArgs, decorImages);
        return canvas;
      }
      case 'square': {
        const canvas = makeCanvas(2400, 2400);
        await drawSquare(canvas.getContext('2d'), 2400, design, cache, photos, decorImages);
        return canvas;
      }
      default:
        throw new Error(`Unknown export format: ${formatId}`);
    }
  } finally {
    cache.clear();
  }
};

export const canvasToBlob = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))), 'image/png');
  });
