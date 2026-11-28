// Vector Christmas decorations. Each artwork is a square 100x100 SVG so it stays
// crisp at any export resolution and needs no network requests.

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">${body}</svg>`;

const wreathLeaves = () => {
  let out = '';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 360;
    const fill = i % 2 ? '#2f6b3a' : '#3f8a47';
    out += `<ellipse cx="50" cy="16" rx="7" ry="13" fill="${fill}" stroke="#1d4426" stroke-width="1" transform="rotate(${a} 50 50) rotate(35 50 16)"/>`;
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 360 + 20;
    out += `<circle cx="50" cy="${i % 2 ? 24 : 12}" r="3.6" fill="#d21f2b" stroke="#8e0f13" stroke-width=".8" transform="rotate(${a} 50 50)"/>`;
  }
  return out;
};

const DECORATION_SVGS = {
  mistletoe: svg(`
    <path d="M50 20 C49 36 50 50 50 62" stroke="#4d6b2c" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g fill="#6f9a3a" stroke="#3f5a22" stroke-width="1.5">
      <path d="M50 40 C32 28 14 36 9 51 C26 56 42 52 50 40Z"/>
      <path d="M50 40 C68 28 86 36 91 51 C74 56 58 52 50 40Z"/>
      <path d="M50 52 C36 52 23 64 23 81 C40 77 50 66 50 52Z"/>
      <path d="M50 52 C64 52 77 64 77 81 C60 77 50 66 50 52Z"/>
    </g>
    <g stroke="#a9c96a" stroke-width="1.2" fill="none" opacity=".8" stroke-linecap="round">
      <path d="M48 41 C36 40 24 44 14 50"/><path d="M52 41 C64 40 76 44 86 50"/>
      <path d="M49 54 C41 60 33 69 27 78"/><path d="M51 54 C59 60 67 69 73 78"/>
    </g>
    <g fill="#fdfbf2" stroke="#c9c2a8" stroke-width="1">
      <circle cx="45" cy="58" r="5.5"/><circle cx="55.5" cy="57" r="5.5"/><circle cx="50" cy="65" r="5.5"/>
    </g>
    <g fill="#ffffff"><circle cx="43.5" cy="56.5" r="1.6"/><circle cx="54" cy="55.5" r="1.6"/><circle cx="48.5" cy="63.5" r="1.6"/></g>
    <path d="M50 20 C38 6 25 10 29 21 C33 29 46 23 50 20Z" fill="#c4161c" stroke="#7e0b10" stroke-width="1.2"/>
    <path d="M50 20 C62 6 75 10 71 21 C67 29 54 23 50 20Z" fill="#c4161c" stroke="#7e0b10" stroke-width="1.2"/>
    <circle cx="50" cy="20" r="4.5" fill="#8e0f13"/>
  `),
  bow: svg(`
    <defs><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d42230"/><stop offset="1" stop-color="#7d0a12"/></linearGradient></defs>
    <path d="M46 52 L30 92 L39 87 L44 96 L54 54Z" fill="#8e0f17" stroke="#5c060c" stroke-width="1.2"/>
    <path d="M54 52 L70 92 L61 87 L56 96 L46 54Z" fill="#9a111b" stroke="#5c060c" stroke-width="1.2"/>
    <path d="M50 48 C30 18 6 24 9 44 C12 62 36 60 50 48Z" fill="url(#v)" stroke="#5c060c" stroke-width="1.5"/>
    <path d="M50 48 C70 18 94 24 91 44 C88 62 64 60 50 48Z" fill="url(#v)" stroke="#5c060c" stroke-width="1.5"/>
    <path d="M44 46 C34 34 20 30 16 40" stroke="#f06a72" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>
    <path d="M56 46 C66 34 80 30 84 40" stroke="#f06a72" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>
    <rect x="41" y="39" width="18" height="18" rx="6" fill="#b3121b" stroke="#5c060c" stroke-width="1.5"/>
    <path d="M45 43 C48 41 52 41 55 43" stroke="#f06a72" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  `),
  star: svg(`
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#f3c742"/><stop offset="1" stop-color="#c58a12"/></linearGradient></defs>
    <path d="M50 8 L61.2 36.6 L91.8 38.4 L68.1 57.9 L75.9 87.6 L50 71 L24.1 87.6 L31.9 57.9 L8.2 38.4 L38.8 36.6Z" fill="url(#g)" stroke="#9a6a0c" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M50 18 L57 38 L50 60 L43 38Z" fill="#fff8d6" opacity=".55"/>
    <path d="M84 10 L86 16 L92 18 L86 20 L84 26 L82 20 L76 18 L82 16Z" fill="#fff4b8"/>
  `),
  snowflake: svg(`
    <defs>
      <g id="a"><path d="M50 50 L50 8 M50 22 L40 13 M50 22 L60 13 M50 35 L41 28 M50 35 L59 28" stroke-linecap="round" fill="none"/></g>
    </defs>
    <g stroke="#7fa7d4" stroke-width="7">
      <use href="#a"/><use href="#a" transform="rotate(60 50 50)"/><use href="#a" transform="rotate(120 50 50)"/>
      <use href="#a" transform="rotate(180 50 50)"/><use href="#a" transform="rotate(240 50 50)"/><use href="#a" transform="rotate(300 50 50)"/>
    </g>
    <g stroke="#ffffff" stroke-width="3.6">
      <use href="#a"/><use href="#a" transform="rotate(60 50 50)"/><use href="#a" transform="rotate(120 50 50)"/>
      <use href="#a" transform="rotate(180 50 50)"/><use href="#a" transform="rotate(240 50 50)"/><use href="#a" transform="rotate(300 50 50)"/>
    </g>
    <circle cx="50" cy="50" r="5" fill="#ffffff" stroke="#7fa7d4" stroke-width="1.5"/>
  `),
  bell: svg(`
    <defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c58a12"/><stop offset=".35" stop-color="#ffe27a"/><stop offset="1" stop-color="#b07a0c"/></linearGradient></defs>
    <path d="M50 22 C32 22 29 39 29 55 C29 66 23 70 18 77 L82 77 C77 70 71 66 71 55 C71 39 68 22 50 22Z" fill="url(#b)" stroke="#8a5c08" stroke-width="2"/>
    <rect x="15" y="74" width="70" height="8" rx="4" fill="#e3b23c" stroke="#8a5c08" stroke-width="1.6"/>
    <circle cx="50" cy="88" r="6.5" fill="#e3b23c" stroke="#8a5c08" stroke-width="1.6"/>
    <path d="M40 31 C35 39 35 51 35 63" stroke="#fff6c8" stroke-width="3" fill="none" opacity=".75" stroke-linecap="round"/>
    <path d="M50 21 C40 9 30 12 33 20 C36 26 46 23 50 21Z" fill="#c4161c" stroke="#7e0b10" stroke-width="1.2"/>
    <path d="M50 21 C60 9 70 12 67 20 C64 26 54 23 50 21Z" fill="#c4161c" stroke="#7e0b10" stroke-width="1.2"/>
    <circle cx="50" cy="21" r="4" fill="#8e0f13"/>
  `),
  heart: svg(`
    <defs><radialGradient id="h" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff6b7d"/><stop offset=".6" stop-color="#d81e3c"/><stop offset="1" stop-color="#9c0f27"/></radialGradient></defs>
    <path d="M50 88 C18 66 7 47 7 32 C7 18 19 9 31 9 C40 9 46 14 50 22 C54 14 60 9 69 9 C81 9 93 18 93 32 C93 47 82 66 50 88Z" fill="url(#h)" stroke="#7d0a1e" stroke-width="2.2"/>
    <path d="M24 24 C28 18 35 17 39 20" stroke="#ffd1d8" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>
  `),
  wreath: svg(`
    <circle cx="50" cy="50" r="34" fill="none" stroke="#1d4426" stroke-width="14"/>
    ${wreathLeaves()}
    <path d="M50 84 L40 99 L46 97 L48 100 L52 86Z" fill="#9a111b"/>
    <path d="M50 84 L60 99 L54 97 L52 100 L48 86Z" fill="#b3121b"/>
    <path d="M50 82 C38 70 26 74 28 82 C30 90 44 88 50 82Z" fill="#c4161c" stroke="#7e0b10" stroke-width="1.2"/>
    <path d="M50 82 C62 70 74 74 72 82 C70 90 56 88 50 82Z" fill="#c4161c" stroke="#7e0b10" stroke-width="1.2"/>
    <circle cx="50" cy="82" r="4.5" fill="#8e0f13"/>
  `),
  candycane: svg(`
    <path d="M60 93 L60 34 C60 13 33 13 33 32" stroke="#7e0b10" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M60 93 L60 34 C60 13 33 13 33 32" stroke="#ffffff" stroke-width="11.5" fill="none" stroke-linecap="round"/>
    <path d="M60 93 L60 34 C60 13 33 13 33 32" stroke="#d21f2b" stroke-width="11.5" fill="none" stroke-dasharray="6 7"/>
    <path d="M63 88 L63 35 C63 25 58 20 52 19" stroke="#ffffff" stroke-width="1.8" fill="none" opacity=".7" stroke-linecap="round"/>
  `)
};

export const DECORATIONS = [
  { id: 'mistletoe', name: 'Mistletoe' },
  { id: 'bow', name: 'Velvet Bow' },
  { id: 'star', name: 'Golden Star' },
  { id: 'snowflake', name: 'Snowflake' },
  { id: 'bell', name: 'Bell' },
  { id: 'heart', name: 'Heart' },
  { id: 'wreath', name: 'Wreath' },
  { id: 'candycane', name: 'Candy Cane' }
];

export const decorationUrl = (type) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DECORATION_SVGS[type])}`;

const imageCache = new Map();

const loadDecoration = (type) => {
  if (!imageCache.has(type)) {
    imageCache.set(type, new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load decoration "${type}"`));
      img.src = decorationUrl(type);
    }));
  }
  return imageCache.get(type);
};

// Resolves to a Map(type -> HTMLImageElement) for every decoration.
export const loadAllDecorations = async () => {
  const entries = await Promise.all(
    DECORATIONS.map(async ({ id }) => [id, await loadDecoration(id)])
  );
  return new Map(entries);
};
