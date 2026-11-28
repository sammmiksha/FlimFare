// Static configuration for the Mistletoe Christmas photobooth.
// All strip geometry is expressed in "design units": a strip is 300 x 900 units
// and every renderer scales that space to its output resolution.

export const POSE_COUNT = 8;
export const PHOTOS_PER_STRIP = 4;

export const STRIP_W = 300;
export const STRIP_H = 900;
export const PHOTO_ASPECT = 3 / 2;

const SLOT_X = 18;
const SLOT_TOP = 22;
const SLOT_W = 264;
const SLOT_H = SLOT_W / PHOTO_ASPECT; // 176
const SLOT_GAP = 10;

export const STRIP_SLOTS = Array.from({ length: PHOTOS_PER_STRIP }, (_, i) => ({
  x: SLOT_X,
  y: SLOT_TOP + i * (SLOT_H + SLOT_GAP),
  w: SLOT_W,
  h: SLOT_H
}));

export const FOOTER_TOP = SLOT_TOP + PHOTOS_PER_STRIP * SLOT_H + (PHOTOS_PER_STRIP - 1) * SLOT_GAP; // 756

export const POSES = [
  'Big festive smiles',
  'Lean in under the mistletoe',
  'Make a heart together',
  'Cheek kiss!',
  'Silliest face you have',
  'Surprised by Santa',
  'Cozy hug',
  'Blow a kiss to the camera'
];

export const PRESET_MESSAGES = [
  'Meet Me Under the Mistletoe',
  'Merry Christmas ♡',
  'December Magic',
  'Our Little Tradition'
];

// Decorative typography for names; handwriting styles for messages.
export const NAME_FONTS = [
  { id: 'christmas', name: 'Merry', family: '"Mountains of Christmas", cursive', weight: 700 },
  { id: 'vibes', name: 'Script', family: '"Great Vibes", cursive', weight: 400 },
  { id: 'serif', name: 'Elegant', family: '"Playfair Display", serif', weight: 700 },
  { id: 'bungee', name: 'Marquee', family: 'Bungee, sans-serif', weight: 400 },
  { id: 'typewriter', name: 'Typewriter', family: '"Courier Prime", monospace', weight: 700 }
];

export const MESSAGE_FONTS = [
  { id: 'caveat', name: 'Caveat', family: 'Caveat, cursive', weight: 700 },
  { id: 'vibes', name: 'Great Vibes', family: '"Great Vibes", cursive', weight: 400 },
  { id: 'pacifico', name: 'Pacifico', family: 'Pacifico, cursive', weight: 400 },
  { id: 'christmas', name: 'Mountains', family: '"Mountains of Christmas", cursive', weight: 700 }
];

export const FOOTER_STYLES = [
  { id: 'classic', name: 'Classic' },
  { id: 'ribbon', name: 'Ribbon Banner' },
  { id: 'postmark', name: 'Postmark' }
];

// Frame themes. `pattern` selects a procedural overlay in renderer.js; patterns are
// drawn as translucent overlays so they work on any custom background colour.
// `ornaments` are fixed decorations (same artwork as the decoration library).
export const FRAME_THEMES = [
  {
    id: 'noel',
    name: 'Classic Noel',
    paper: '#fbf5e6',
    ink: '#9b1b1b',
    accent: '#2f5d3a',
    photoBorder: '#ffffff',
    pattern: 'noel',
    ornaments: [
      { type: 'mistletoe', x: 30, y: 870, size: 46, angle: -18 },
      { type: 'mistletoe', x: 270, y: 870, size: 46, angle: 18 }
    ]
  },
  {
    id: 'velvet',
    name: 'Red Velvet',
    paper: '#7a0c16',
    ink: '#f3d27a',
    accent: '#d4af37',
    photoBorder: '#d4af37',
    pattern: 'velvet',
    ornaments: [
      { type: 'bow', x: 150, y: 14, size: 40, angle: 0 },
      { type: 'star', x: 28, y: 874, size: 26, angle: -10 },
      { type: 'star', x: 272, y: 874, size: 26, angle: 10 }
    ]
  },
  {
    id: 'pine',
    name: 'Pine Forest',
    paper: '#183a2a',
    ink: '#fdf3dc',
    accent: '#c9a14a',
    photoBorder: '#fdf3dc',
    pattern: 'pine',
    ornaments: [
      { type: 'star', x: 150, y: 742, size: 18, angle: 0 }
    ]
  },
  {
    id: 'kiss',
    name: 'First Kiss',
    paper: '#f7d6da',
    ink: '#a3253a',
    accent: '#d94f6b',
    photoBorder: '#ffffff',
    pattern: 'hearts',
    ornaments: [
      { type: 'mistletoe', x: 150, y: 16, size: 44, angle: 0 },
      { type: 'heart', x: 34, y: 872, size: 24, angle: -14 },
      { type: 'heart', x: 266, y: 872, size: 24, angle: 14 }
    ]
  },
  {
    id: 'snowglobe',
    name: 'Snowglobe Silver',
    paper: '#dfe5ec',
    ink: '#2b3a55',
    accent: '#8ea3bf',
    photoBorder: '#ffffff',
    pattern: 'snow',
    ornaments: [
      { type: 'snowflake', x: 30, y: 868, size: 34, angle: 0 },
      { type: 'snowflake', x: 270, y: 868, size: 34, angle: 20 }
    ]
  },
  {
    id: 'gingerbread',
    name: 'Gingerbread',
    paper: '#8a5a35',
    ink: '#fff6e8',
    accent: '#d33a3a',
    photoBorder: '#fff6e8',
    pattern: 'icing',
    ornaments: [
      { type: 'candycane', x: 32, y: 866, size: 40, angle: -12 },
      { type: 'candycane', x: 268, y: 866, size: 40, angle: 12 }
    ]
  }
];

export const BACKGROUND_SWATCHES = [
  '#fbf5e6', '#ffffff', '#7a0c16', '#b3121b', '#183a2a',
  '#f7d6da', '#dfe5ec', '#8a5a35', '#1d1b2e', '#111111'
];

export const EXPORT_FORMATS = [
  { id: 'strip1', name: 'Strip 1', desc: 'Poses 1–4 · 1200×3600 PNG' },
  { id: 'strip2', name: 'Strip 2', desc: 'Poses 5–8 · 1200×3600 PNG' },
  { id: 'pair', name: 'Both Strips', desc: 'Side by side · 2400×3600 PNG' },
  { id: 'story', name: 'Christmas Story', desc: '9:16 · 1440×2560 PNG' },
  { id: 'square', name: 'Square Collage', desc: '1:1 · 2400×2400 PNG' }
];

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const createDefaultDesign = () => ({
  themeId: 'noel',
  background: null, // null = theme paper colour
  filterId: 'golden',
  intensity: 1,
  names: '',
  message: PRESET_MESSAGES[0],
  nameFontId: 'christmas',
  messageFontId: 'caveat',
  captions: ['', ''],
  showDate: true,
  date: todayIso(),
  footerStyle: 'classic'
});

export const getTheme = (id) => FRAME_THEMES.find((t) => t.id === id) || FRAME_THEMES[0];
export const getNameFont = (id) => NAME_FONTS.find((f) => f.id === id) || NAME_FONTS[0];
export const getMessageFont = (id) => MESSAGE_FONTS.find((f) => f.id === id) || MESSAGE_FONTS[0];
