import type { Direction, TileType } from '../data/types';

export type SpriteSource = HTMLCanvasElement | HTMLImageElement;

const INK = '#1e1b2e';

const BASE_PALETTE: Record<string, string> = {
  '.': '', // transparent
  k: INK, // crisp dark-navy outline
  w: '#fef9ef', // warm white / cream
  W: '#e2d9c8', // shaded cream
  s: '#f6c79c', // warm skin
  S: '#d89b6c', // shaded skin
  h: '#4e3124', // Randy messy hair
  H: '#734b38', // hair highlight
  b: '#2e6de0', // cobalt band tee / denim
  B: '#1e4696', // dark blue denim
  t: '#38bdf8', // sky / cyan glow
  T: '#0e7490', // deep teal
  r: '#ef4444', // bright red (Woofer earmuffs / awning)
  R: '#b91c1c', // deep red
  o: '#f97316', // orange headphones / vinyl accent
  y: '#facc15', // sunny gold / yellow
  Y: '#d97706', // amber / golden fur shadow
  g: '#f5b942', // Woofer golden fur
  G: '#68b85c', // lawn green
  d: '#529c48', // lawn green dark
  e: '#2f6e39', // deep foliage green
  l: '#9ee07a', // foliage highlight
  c: '#cbd5e1', // chrome silver light
  C: '#94a3b8', // chrome silver mid
  m: '#64748b', // chrome silver dark
  v: '#a855f7', // violet alien accent
  V: '#581c87', // deep violet
  p: '#f472b6', // pink / pastel
  P: '#db2777', // deep pink
  n: '#92400e', // wood / walnut
  N: '#b45309', // light wood
  a: '#334155', // dark slate / vinyl disc
  A: '#475569', // lighter slate
  f: '#d8b4fe', // lavender hair (Mrs. Henderson)
};

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function renderMatrix(
  rows: string[],
  paletteOverrides?: Record<string, string>,
): HTMLCanvasElement {
  const height = rows.length;
  const width = rows[0]?.length ?? 16;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const palette = paletteOverrides ? { ...BASE_PALETTE, ...paletteOverrides } : BASE_PALETTE;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < height; y++) {
    const row = rows[y];
    for (let x = 0; x < width; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  return canvas;
}

function mirrorHorizontal(rows: string[]): string[] {
  return rows.map((row) => row.split('').reverse().join(''));
}

// ============================================================================
// CHARACTER 16x16 PIXEL MATRICES
// ============================================================================

const RANDY_DOWN_0 = [
  '.....kkkkkk.....',
  '....khhHHhhk....',
  '...khhhhhhhhk...',
  '...koksssskok...',
  '...kokskskkok...',
  '....kksssskk....',
  '....kbbbybbk....',
  '...ksbbbybbsk...',
  '...ksbbbbbbsk...',
  '...kkbbbbbbkk...',
  '....kBBBBBBk....',
  '....kBBkkBBk....',
  '....kBB..BBk....',
  '....krr..rrk....',
  '....kkk..kkk....',
  '................',
];

const RANDY_DOWN_1 = [
  '.....kkkkkk.....',
  '....khhHHhhk....',
  '...khhhhhhhhk...',
  '...koksssskok...',
  '...kokskskkok...',
  '....kksssskk....',
  '....kbbbybbk....',
  '...ksbbbybbsk...',
  '...ksbbbbbbsk...',
  '...kkbbbbbbkk...',
  '....kBBBBBBk....',
  '....kBBkkBBk....',
  '...kBB....BBk...',
  '...krr....rrk...',
  '...kkk....kkk...',
  '................',
];

const RANDY_UP_0 = [
  '.....kkkkkk.....',
  '....khhHHhhk....',
  '...khhhhhhhhk...',
  '...kokhhhhkok...',
  '...kokhhhhkok...',
  '....kkhhhhkk....',
  '....kbbbbbbk....',
  '...ksbbbbbbsk...',
  '...ksbbbbbbsk...',
  '...kkbbbbbbkk...',
  '....kBBBBBBk....',
  '....kBBkkBBk....',
  '....kBB..BBk....',
  '....krr..rrk....',
  '....kkk..kkk....',
  '................',
];

const RANDY_UP_1 = [
  '.....kkkkkk.....',
  '....khhHHhhk....',
  '...khhhhhhhhk...',
  '...kokhhhhkok...',
  '...kokhhhhkok...',
  '....kkhhhhkk....',
  '....kbbbbbbk....',
  '...ksbbbbbbsk...',
  '...ksbbbbbbsk...',
  '...kkbbbbbbkk...',
  '....kBBBBBBk....',
  '....kBBkkBBk....',
  '...kBB....BBk...',
  '...krr....rrk...',
  '...kkk....kkk...',
  '................',
];

const RANDY_RIGHT_0 = [
  '.....kkkkkk.....',
  '....khhHHhhk....',
  '...khhhhhhhhk...',
  '...khhoksssk....',
  '...khhoksskk....',
  '....kkssssk.....',
  '....kbbbybk.....',
  '....ksbbybk.....',
  '....ksbbbbk.....',
  '....kkbbbbk.....',
  '....kBBBBBk.....',
  '....kBBkBBk.....',
  '....kBB.BBk.....',
  '....krr.rrk.....',
  '....kkk.kkk.....',
  '................',
];

const RANDY_RIGHT_1 = [
  '.....kkkkkk.....',
  '....khhHHhhk....',
  '...khhhhhhhhk...',
  '...khhoksssk....',
  '...khhoksskk....',
  '....kkssssk.....',
  '....kbbbybk.....',
  '....ksbbybk.....',
  '....ksbbbbk.....',
  '....kkbbbbk.....',
  '....kBBBBBk.....',
  '...kBBk.kBBk....',
  '...kBB...BBk....',
  '...krr...rrk....',
  '...kkk...kkk....',
  '................',
];

// Woofer: golden scruffy pup with bright red earmuffs!
const WOOFER_DOWN_0 = [
  '................',
  '................',
  '....kkkkkkkk....',
  '...krggggggrk...',
  '..krrggggggrrk..',
  '..krrgkggkgrrk..',
  '..krrggkkggRrk..',
  '...kkggwwggkk...',
  '....kggggggk....',
  '...kggggggggk...',
  '...kgYggggYgk...',
  '...kggggggggk...',
  '....kgg..ggk....',
  '....kgg..ggk....',
  '....kkk..kkk....',
  '................',
];

const WOOFER_DOWN_1 = [
  '................',
  '................',
  '....kkkkkkkk....',
  '...krggggggrk...',
  '..krrggggggrrk..',
  '..krrgkggkgrrk..',
  '..krrggkkggRrk..',
  '...kkggwwggkk...',
  '....kggggggk....',
  '...kggggggggk...',
  '...kgYggggYgk...',
  '...kggggggggk...',
  '...kgg....ggk...',
  '...kgg....ggk...',
  '...kkk....kkk...',
  '................',
];

const WOOFER_UP_0 = [
  '................',
  '................',
  '....kkkkkkkk....',
  '...krggggggrk...',
  '..krrggggggrrk..',
  '..krrggggggrrk..',
  '..krrggggggRrk..',
  '...kkggggggkk...',
  '....kggYYggk....',
  '...kgggYYgggk...',
  '...kggggggggk...',
  '...kggggggggk...',
  '....kgg..ggk....',
  '....kgg..ggk....',
  '....kkk..kkk....',
  '................',
];

const WOOFER_UP_1 = [
  '................',
  '................',
  '....kkkkkkkk....',
  '...krggggggrk...',
  '..krrggggggrrk..',
  '..krrggggggrrk..',
  '..krrggggggRrk..',
  '...kkggggggkk...',
  '....kggYYggk....',
  '...kgggYYgggk...',
  '...kggggggggk...',
  '...kggggggggk...',
  '...kgg....ggk...',
  '...kgg....ggk...',
  '...kkk....kkk...',
  '................',
];

const WOOFER_RIGHT_0 = [
  '................',
  '................',
  '......kkkkkk....',
  '.....kggggggk...',
  '....kgggrrgggk..',
  '....kgggrrgkgk..',
  '..kk.kggRRggkk..',
  '.kggkkggggggk...',
  '..kggggggggk....',
  '...kgggggggk....',
  '...kggYggggk....',
  '...kgggggggk....',
  '...kgg...ggk....',
  '...kgg...ggk....',
  '...kkk...kkk....',
  '................',
];

const WOOFER_RIGHT_1 = [
  '................',
  '................',
  '......kkkkkk....',
  '.....kggggggk...',
  '....kgggrrgggk..',
  '....kgggrrgkgk..',
  '.kk..kggRRggkk..',
  'kggk.kggggggk...',
  '..kggggggggk....',
  '...kgggggggk....',
  '...kggYggggk....',
  '...kgggggggk....',
  '....kgg.ggk.....',
  '...kgg...ggk....',
  '...kkk...kkk....',
  '................',
];

// Gabe: deadpan record store clerk (beanie, glasses, black band apron)
const NPC_GABE = [
  '....kkkkkkkk....',
  '...kRRRRRRRRk...',
  '...krrrrrrrrk...',
  '...kksssssskk...',
  '...kskksskksk...',
  '...kssSSSSssk...',
  '....kssssssk....',
  '...kaaaaaaaaak..',
  '...ksaawwaaask..',
  '...ksaawwaaask..',
  '...kkaaaaaaakk..',
  '....kAAAAAAk....',
  '....kAAkkAAk....',
  '....kAA..AAk....',
  '....kkk..kkk....',
  '................',
];

// Mailman Pete: powder-blue postal cap & uniform, warm mustache
const NPC_PETE = [
  '....kkkkkkkk....',
  '...kttttttttk...',
  '..kbbbbbbbbbbk..',
  '...kksssssskk...',
  '...kskssssksk...',
  '...ksshHHhssk...',
  '....kssssssk....',
  '...kttttttttk...',
  '...ksttynttsk...',
  '...ksttnnttsk...',
  '...kkttttttkk...',
  '....kBBBBBBk....',
  '....kBBkkBBk....',
  '....kBB..BBk....',
  '....kkk..kkk....',
  '................',
];

// Mrs. Henderson: curly lavender-silver hair, pastel floral dress
const NPC_HENDERSON = [
  '....kkkkkkkk....',
  '...kffwwwwffk...',
  '..kffwffffwffk..',
  '..kfkksssskkfk..',
  '...kskssssksk...',
  '...kssssssssk...',
  '....kssssssk....',
  '...kTTppppTTk...',
  '...ksTpyypTsk...',
  '...ksTTppTTsk...',
  '...kkTTTTTTkk...',
  '...kTTpTTpTTk...',
  '...kTTTTTTTTk...',
  '....kss..ssk....',
  '....kkk..kkk....',
  '................',
];

// ============================================================================
// 4 ALIEN ENEMIES (16x16)
// ============================================================================

const ENEMY_SCOUT = [
  '.......kk.......',
  '......kttk......',
  '.......kk.......',
  '....kkkkkkkk....',
  '...kcccwwccck...',
  '..kcckkkkkkcck..',
  '..kcckttttkcck..',
  '..kcckkkkkkcck..',
  '...kcccccccck...',
  '....kmmmmmmk....',
  '...kcmmmmmmck...',
  '...kcmmttmmck...',
  '....kmmmmmmk....',
  '....kmm..mmk....',
  '....kkk..kkk....',
  '................',
];

const ENEMY_HOA_DRONE = [
  '......kkkk......',
  '.....krrrrk.....',
  '......kkkk......',
  '...kkkkkkkkkk...',
  '..kcccwwwwccck..',
  '.kccCccccccCcck.',
  '.kcCkkrkkrkkCck.',
  '.kcCkkryyrkkCck.',
  '.kccCkkkkkkCcck.',
  '..kmmmmmmmmmmk..',
  '...kkkkkkkkkk...',
  '....kt.tt.tk....',
  '.....k....k.....',
  '................',
  '................',
  '................',
];

const ENEMY_TRIPOD = [
  '.....kkkkkk.....',
  '...kkccwwcckk...',
  '..kcccccccccck..',
  '..kcckkkkkkcck..',
  '..kcckvvvvkcck..',
  '..kcckvwwvkcck..',
  '..kcckkkkkkcck..',
  '...kmmmmmmmmk...',
  '....kkkkkkkk....',
  '...kmm.km.mmk...',
  '..kmm..km..mmk..',
  '..km...km...mk..',
  '.kmm...km...mmk.',
  '.km....km....mk.',
  '.kk....kk....kk.',
  '................',
];

const ENEMY_INSPECTOR = [
  '.....kkkkkk.....',
  '....kccwwcck....',
  '...kcccccccck...',
  '...kckkkkkkck...',
  '...kckyyyykck...',
  '...kckkkkkkck...',
  '....kcccccck....',
  '..kkVVVVVVVVkk..',
  '.kVVVVwwwwVVVVk.',
  '.kVVVVaVVaVVVVk.',
  '.kccVVVVVVVVnwk.',
  '..kkVVVVVVVVnwk.',
  '...kVVVVVVVVkk..',
  '...kVVk..kVVk...',
  '...kmmk..kmmk...',
  '...kkkk..kkkk...',
];

// ============================================================================
// FURNITURE & SPECIAL TILES (16x16)
// ============================================================================

const TILE_TURNTABLE = [
  'kkkkkkkkkkkkkkkk',
  'kNNNNNNNNNNNNNNk',
  'kNkkkkkkkkkkkkNk',
  'kNkcccccccccckNk',
  'kNkc.kaaaak.ckNk',
  'kNkc.kaAAak.ckNk',
  'kNkc.kaorAk.ckNk',
  'kNkc.kaAAak.ckNk',
  'kNkc.kaaaakckkNk',
  'kNkcccccccccckNk',
  'kNkkkkkkkkkkkkNk',
  'kNNNNNNNNNNNNNNk',
  'kknnnnnnnnnnnnkk',
  '.knnnnnnnnnnnnk.',
  '.knn........nnk.',
  '.kkk........kkk.',
];

const TILE_MILK_CRATE = [
  '................',
  '..kkkkkkkkkkkk..',
  '.krrbyyppttoork.',
  '.krrbyyppttoork.',
  '.kkkkkkkkkkkkkk.',
  '.kbbbbbbbbbbbbk.',
  '.kb.bb.bb.bb.bk.',
  '.kbbbbbbbbbbbbk.',
  '.kb.bb.bb.bb.bk.',
  '.kbbbbbbbbbbbbk.',
  '.kb.bb.bb.bb.bk.',
  '.kBBBBBBBBBBBBk.',
  '.kBBBBBBBBBBBBk.',
  '..kkkkkkkkkkkk..',
  '................',
  '................',
];

const TILE_BED_TOP = [
  'kkkkkkkkkkkkkkkk',
  'knnnnnnnnnnnnnnk',
  'kNNNNNNNNNNNNNNk',
  'kNkkkkkkkkkkkkNk',
  'kNkwwwwwwwwwwkNk',
  'kNkwwWWWWWWwwkNk',
  'kNkwwwwwwwwwwkNk',
  'kNkkkkkkkkkkkkNk',
  'kNkttttttttttkNk',
  'kNktwwwwwwwwtkNk',
  'kNkttttttttttkNk',
  'kNkrrrrrrrrrrkNk',
  'kNkrrrrrrrrrrkNk',
  'kNkttttttttttkNk',
  'kNkttttttttttkNk',
  'kNkkkkkkkkkkkkNk',
];

const TILE_BED_BOTTOM = [
  'kNkkkkkkkkkkkkNk',
  'kNkttttttttttkNk',
  'kNkrrrrrrrrrrkNk',
  'kNkrrrrrrrrrrkNk',
  'kNkttttttttttkNk',
  'kNktwwwwwwwwtkNk',
  'kNkttttttttttkNk',
  'kNkrrrrrrrrrrkNk',
  'kNkrrrrrrrrrrkNk',
  'kNkttttttttttkNk',
  'kNkkkkkkkkkkkkNk',
  'kNNNNNNNNNNNNNNk',
  'knnnnnnnnnnnnnnk',
  'kkkkkkkkkkkkkkkk',
  '.kkn........nkk.',
  '.kkk........kkk.',
];

const TILE_RECORD_BIN = [
  'kkkkkkkkkkkkkkkk',
  'kNNNNNNNNNNNNNNk',
  'kNkrrbbttyyppkNk',
  'kNkrrbbttyyppkNk',
  'kNkkkkkkkkkkkkNk',
  'kNkggoovvrrbbkNk',
  'kNkggoovvrrbbkNk',
  'kNkkkkkkkkkkkkNk',
  'kNNNNNNNNNNNNNNk',
  'knnnnnnnnnnnnnnk',
  'knnnnnnnnnnnnnnk',
  'knnnNNNNNNNNnnnk',
  'knnnnnnnnnnnnnnk',
  'kkkkkkkkkkkkkkkk',
  '.kn..........nk.',
  '.kk..........kk.',
];

const TILE_BARGAIN_BIN = [
  'kkkkkkkkkkkkkkkk',
  'kNNNNNNNNNNNNNNk',
  'kNkyyrrggbbppkNk',
  'kNkyyrrggbbppkNk',
  'kNkkkkkkkkkkkkNk',
  'kNNNNrrrrrrNNNNk',
  'knnnnrwwwwrnnnnk',
  'knnnnrwrrwrnnnnk',
  'knnnnrwwwwrnnnnk',
  'knnnnrrrrrrnnnnk',
  'knnnnnnnnnnnnnnk',
  'knnnnnnnnnnnnnnk',
  'kkkkkkkkkkkkkkkk',
  '.kn..........nk.',
  '.kk..........kk.',
  '................',
];

const TILE_MAILBOX = [
  '................',
  '....kkkkkkkk....',
  '...kbbbbbbbbk...',
  '..kbbBBBBBBbbk..',
  '..kbbBwwwwBrbk..',
  '..kbbBBBBBBrrk..',
  '..kbbbbbbbbbbk..',
  '...kkkkkkkkkk...',
  '......knnk......',
  '......knnk......',
  '......knnk......',
  '......knnk......',
  '......knnk......',
  '.....kddddk.....',
  '....kGGGGGGk....',
  '................',
];

const TILE_PARK_BENCH = [
  '................',
  '................',
  '.kkkkkkkkkkkkkk.',
  '.kNNNNNNNNNNNNk.',
  '.knnnnnnnnnnnnk.',
  '.kkkkkkkkkkkkkk.',
  '.kNNNNNNNNNNNNk.',
  '.knnnnnnnnnnnnk.',
  '.kkkkkkkkkkkkkk.',
  '..kaak....kaak..',
  '..kaak....kaak..',
  '.kNNNNNNNNNNNNk.',
  '.knnnnnnnnnnnnk.',
  '..kaak....kaak..',
  '..kkkk....kkkk..',
  '................',
];

const TILE_STREET_SIGN = [
  '................',
  '..kkkkkkkkkkkk..',
  '.keeeeeeeeeeeek.',
  '.kewwwwwwwwwwek.',
  '.kewweeeeewweek.',
  '.kewwwwwwwwwwek.',
  '.keeeeeeeeeeeek.',
  '..kkkkkkkkkkkk..',
  '......kcck......',
  '......kcck......',
  '......kcck......',
  '......kcck......',
  '......kcck......',
  '.....kmmmmk.....',
  '.....kkkkkk.....',
  '................',
];

const VINYL_ICON = [
  '....kkkkkkkk....',
  '..kkaaaaaaaaak..',
  '.kaaAAaaaaAAaak.',
  '.kaAaaaaaaaaAak.',
  'kaAaaakkkkaaaAak',
  'kaaaakoooookaaak',
  'kaaaakoyyookaaak',
  'kaaaakoykookaaak',
  'kaaaakoyyookaaak',
  'kaaaakoooookaaak',
  'kaAaaakkkkaaaAak',
  '.kaAaaaaaaaaAak.',
  '.kaaAAaaaaAAaak.',
  '..kkaaaaaaaaak..',
  '....kkkkkkkk....',
  '................',
];

// ============================================================================
// PROCEDURAL TILE & PROP PAINTERS
// ============================================================================

function paintTile(tile: TileType): HTMLCanvasElement {
  switch (tile) {
    case 'turntable_table':
      return compositeOver(paintTile('wood_floor'), renderMatrix(TILE_TURNTABLE));
    case 'milk_crate':
      return compositeOver(paintTile('wood_floor'), renderMatrix(TILE_MILK_CRATE));
    case 'bed_top':
      return compositeOver(paintTile('wood_floor'), renderMatrix(TILE_BED_TOP));
    case 'bed_bottom':
      return compositeOver(paintTile('wood_floor'), renderMatrix(TILE_BED_BOTTOM));
    case 'record_bin':
      return compositeOver(paintTile('checkered_floor'), renderMatrix(TILE_RECORD_BIN));
    case 'bargain_bin':
      return compositeOver(paintTile('checkered_floor'), renderMatrix(TILE_BARGAIN_BIN));
    case 'mailbox':
      return compositeOver(paintTile('grass'), renderMatrix(TILE_MAILBOX));
    case 'park_bench':
      return compositeOver(paintTile('grass'), renderMatrix(TILE_PARK_BENCH));
    case 'street_sign':
      return compositeOver(paintTile('grass'), renderMatrix(TILE_STREET_SIGN));
    default:
      break;
  }

  const canvas = createCanvas(16, 16);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  switch (tile) {
    case 'void': {
      ctx.fillStyle = '#151221';
      ctx.fillRect(0, 0, 16, 16);
      break;
    }
    case 'wood_floor': {
      ctx.fillStyle = '#d49a62';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#c4874e';
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillStyle = '#e2ae78';
      ctx.fillRect(2, 1, 5, 1);
      ctx.fillRect(9, 5, 5, 1);
      ctx.fillRect(3, 9, 6, 1);
      ctx.fillRect(10, 13, 4, 1);
      ctx.fillStyle = '#a86d3b';
      ctx.fillRect(8, 0, 1, 3);
      ctx.fillRect(4, 4, 1, 3);
      ctx.fillRect(12, 8, 1, 3);
      ctx.fillRect(6, 12, 1, 3);
      break;
    }
    case 'rug': {
      ctx.fillStyle = '#d9534f';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#b93835';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(6, 6, 4, 4);
      break;
    }
    case 'wall_apt': {
      ctx.fillStyle = '#efe3cc';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d8c8ab';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillStyle = '#925c36';
      ctx.fillRect(0, 13, 16, 3);
      ctx.fillStyle = INK;
      ctx.fillRect(0, 15, 16, 1);
      break;
    }
    case 'window_apt': {
      ctx.fillStyle = '#efe3cc';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#925c36';
      ctx.fillRect(0, 13, 16, 3);
      ctx.fillStyle = INK;
      ctx.fillRect(1, 2, 14, 10);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(2, 3, 12, 8);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(3, 4, 4, 2);
      ctx.fillRect(9, 7, 4, 2);
      ctx.fillStyle = '#fef9ef';
      ctx.fillRect(7, 3, 2, 8);
      ctx.fillRect(2, 6, 12, 1);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(1, 11, 14, 2);
      break;
    }
    case 'poster_wall': {
      ctx.fillStyle = '#efe3cc';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#925c36';
      ctx.fillRect(0, 13, 16, 3);
      ctx.fillStyle = INK;
      ctx.fillRect(3, 2, 10, 10);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(4, 3, 8, 8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(5, 4, 6, 3);
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(6, 5, 4, 1);
      ctx.fillStyle = '#fef9ef';
      ctx.fillRect(5, 8, 6, 2);
      break;
    }
    case 'vinyl_wall': {
      ctx.fillStyle = '#efe3cc';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#925c36';
      ctx.fillRect(0, 13, 16, 3);
      // Two framed sleeves
      ctx.fillStyle = INK;
      ctx.fillRect(1, 3, 6, 6);
      ctx.fillRect(9, 3, 6, 6);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(2, 4, 4, 4);
      ctx.fillStyle = '#14b8a6';
      ctx.fillRect(10, 4, 4, 4);
      ctx.fillStyle = '#fef9ef';
      ctx.fillRect(3, 5, 2, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(11, 5, 2, 2);
      break;
    }
    case 'stairs_down': {
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(0, 0, 16, 16);
      const shades = ['#d49a62', '#b97b45', '#965e2e', '#6f421d'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = shades[i];
        ctx.fillRect(2, 2 + i * 3, 12, 2);
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(7, 10, 2, 3);
      ctx.fillRect(6, 12, 4, 1);
      ctx.fillStyle = INK;
      ctx.strokeRect(0.5, 0.5, 15, 15);
      break;
    }
    case 'stairs_up': {
      ctx.fillStyle = '#6f421d';
      ctx.fillRect(0, 0, 16, 16);
      const shades = ['#f2c48d', '#d49a62', '#b97b45', '#965e2e'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = shades[i];
        ctx.fillRect(2, 2 + i * 3, 12, 2);
      }
      ctx.fillStyle = '#34d399';
      ctx.fillRect(7, 3, 2, 3);
      ctx.fillRect(6, 4, 4, 1);
      ctx.fillStyle = INK;
      ctx.strokeRect(0.5, 0.5, 15, 15);
      break;
    }
    case 'checkered_floor': {
      ctx.fillStyle = '#f5efe0';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#668899';
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillRect(8, 8, 8, 8);
      ctx.fillStyle = '#587888';
      ctx.fillRect(0, 7, 8, 1);
      ctx.fillRect(8, 15, 8, 1);
      break;
    }
    case 'wall_shop': {
      ctx.fillStyle = '#b45a3c';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#96442a';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 9, 16, 1);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(7, 0, 1, 4);
      ctx.fillRect(3, 5, 1, 4);
      ctx.fillRect(11, 5, 1, 4);
      ctx.fillRect(8, 10, 1, 4);
      break;
    }
    case 'shop_window': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(1, 2, 14, 11);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(2, 3, 4, 9);
      ctx.fillRect(7, 3, 2, 9);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillStyle = INK;
      ctx.fillRect(0, 13, 16, 3);
      break;
    }
    case 'counter': {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 1, 16, 5);
      ctx.fillStyle = '#fcd34d';
      ctx.fillRect(0, 1, 16, 1);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 7, 16, 8);
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 6, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      break;
    }
    case 'door_mat': {
      ctx.fillStyle = '#f5efe0';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = INK;
      ctx.fillRect(1, 2, 14, 12);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(2, 3, 12, 10);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(4, 5, 8, 6);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(5, 7, 6, 2);
      break;
    }
    case 'grass': {
      ctx.fillStyle = '#68b85c';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#529c48';
      ctx.fillRect(2, 3, 2, 1);
      ctx.fillRect(3, 2, 1, 2);
      ctx.fillRect(11, 10, 2, 1);
      ctx.fillRect(12, 9, 1, 2);
      ctx.fillStyle = '#7cc96f';
      ctx.fillRect(8, 4, 1, 2);
      ctx.fillRect(4, 12, 1, 2);
      break;
    }
    case 'grass_flower': {
      ctx.drawImage(paintTile('grass'), 0, 0);
      // Sunny yellow flower
      ctx.fillStyle = '#facc15';
      ctx.fillRect(3, 4, 3, 3);
      ctx.fillStyle = '#fef9ef';
      ctx.fillRect(4, 5, 1, 1);
      // Coral pink flower
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(10, 9, 3, 3);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(11, 10, 1, 1);
      // Sky white blossom
      ctx.fillStyle = '#fef9ef';
      ctx.fillRect(5, 11, 2, 2);
      break;
    }
    case 'sidewalk': {
      ctx.fillStyle = '#ece5d5';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d6ccb8';
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillStyle = '#f7f3e8';
      ctx.fillRect(1, 1, 13, 1);
      ctx.fillRect(1, 8, 13, 1);
      break;
    }
    case 'road': {
      ctx.fillStyle = '#474a5e';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#3d4052';
      ctx.fillRect(2, 3, 2, 1);
      ctx.fillRect(11, 11, 2, 1);
      ctx.fillStyle = '#54586e';
      ctx.fillRect(9, 5, 1, 1);
      ctx.fillRect(4, 13, 1, 1);
      break;
    }
    case 'road_line': {
      ctx.drawImage(paintTile('road'), 0, 0);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(2, 7, 12, 2);
      break;
    }
    case 'culdesac': {
      ctx.fillStyle = '#50546a';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#5e627a';
      ctx.fillRect(3, 4, 2, 1);
      ctx.fillRect(10, 12, 2, 1);
      ctx.fillStyle = '#44485c';
      ctx.fillRect(11, 3, 1, 1);
      ctx.fillRect(2, 11, 1, 1);
      break;
    }
    case 'picket_fence': {
      ctx.drawImage(paintTile('grass'), 0, 0);
      // Rails
      ctx.fillStyle = '#d6ccb8';
      ctx.fillRect(0, 6, 16, 2);
      ctx.fillRect(0, 11, 16, 2);
      // Pickets
      for (const px of [1, 5, 9, 13]) {
        ctx.fillStyle = INK;
        ctx.fillRect(px - 1, 3, 4, 12);
        ctx.fillStyle = '#fef9ef';
        ctx.fillRect(px, 4, 2, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, 3, 2, 1);
      }
      break;
    }
    case 'tree': {
      ctx.drawImage(paintTile('grass'), 0, 0);
      // Ground shadow
      ctx.fillStyle = '#3f7c37';
      ctx.fillRect(3, 13, 10, 2);
      // Trunk
      ctx.fillStyle = INK;
      ctx.fillRect(6, 10, 4, 5);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(7, 10, 2, 4);
      // Lush round canopy
      ctx.fillStyle = INK;
      ctx.fillRect(3, 1, 10, 10);
      ctx.fillRect(2, 3, 12, 7);
      ctx.fillStyle = '#2f7a3e';
      ctx.fillRect(3, 3, 10, 7);
      ctx.fillStyle = '#48a84c';
      ctx.fillRect(4, 2, 8, 6);
      ctx.fillStyle = '#8ee06b';
      ctx.fillRect(5, 3, 4, 2);
      ctx.fillRect(4, 5, 2, 1);
      break;
    }
    case 'bush': {
      ctx.drawImage(paintTile('grass'), 0, 0);
      ctx.fillStyle = INK;
      ctx.fillRect(2, 4, 12, 10);
      ctx.fillRect(1, 6, 14, 7);
      ctx.fillStyle = '#2a6f3a';
      ctx.fillRect(2, 6, 12, 7);
      ctx.fillStyle = '#45a14c';
      ctx.fillRect(3, 5, 10, 5);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(4, 6, 3, 2);
      ctx.fillRect(9, 7, 2, 1);
      // Tiny blossoms
      ctx.fillStyle = '#fde047';
      ctx.fillRect(10, 9, 1, 1);
      ctx.fillRect(5, 10, 1, 1);
      break;
    }
    case 'house_wall_pink': {
      paintSiding(ctx, '#f9a8d4', '#f472b6');
      break;
    }
    case 'house_wall_blue': {
      paintSiding(ctx, '#93c5fd', '#60a5fa');
      break;
    }
    case 'house_wall_yellow': {
      paintSiding(ctx, '#fde68a', '#f5c351');
      break;
    }
    case 'house_roof_coral': {
      paintRoof(ctx, '#fb7185', '#e11d48', '#fda4af');
      break;
    }
    case 'house_roof_teal': {
      paintRoof(ctx, '#2dd4bf', '#0f766e', '#99f6e4');
      break;
    }
    case 'house_roof_amber': {
      paintRoof(ctx, '#f59e0b', '#b45309', '#fcd34d');
      break;
    }
    case 'house_door': {
      paintSiding(ctx, '#fef3c7', '#e7d7a9');
      ctx.fillStyle = INK;
      ctx.fillRect(3, 2, 10, 14);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(4, 3, 8, 12);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(5, 4, 6, 4);
      ctx.fillRect(5, 9, 6, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(10, 9, 1, 2);
      break;
    }
    case 'house_window': {
      paintSiding(ctx, '#fef9ef', '#e5dec9');
      ctx.fillStyle = INK;
      ctx.fillRect(2, 2, 12, 11);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(3, 3, 10, 9);
      ctx.fillStyle = '#fef9ef';
      ctx.fillRect(7, 3, 2, 9);
      ctx.fillRect(3, 7, 10, 1);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(4, 4, 2, 2);
      break;
    }
    case 'garage_door': {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(6, 13, 4, 1);
      break;
    }
    case 'store_wall': {
      ctx.fillStyle = '#c2593f';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#9a3e28';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 9, 16, 1);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillStyle = '#d97055';
      ctx.fillRect(2, 1, 5, 2);
      ctx.fillRect(9, 6, 5, 2);
      break;
    }
    case 'store_awning': {
      for (let x = 0; x < 16; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? '#ef4444' : '#fef9ef';
        ctx.fillRect(x, 0, 4, 13);
        ctx.fillStyle = x % 8 === 0 ? '#b91c1c' : '#e2d9c8';
        ctx.fillRect(x, 12, 4, 3);
      }
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      break;
    }
    case 'store_sign': {
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(1, 2, 14, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(1, 2, 14, 2);
      ctx.fillRect(1, 12, 14, 2);
      // Mini spinning vinyl graphic on sign
      ctx.fillStyle = '#f97316';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#fef9ef';
      ctx.fillRect(7, 7, 2, 2);
      break;
    }
    case 'store_door': {
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(3, 3, 10, 8);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(4, 4, 3, 6);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(12, 9, 1, 3);
      break;
    }
    default:
      break;
  }

  return canvas;
}

function paintSiding(ctx: CanvasRenderingContext2D, base: string, shadow: string): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 3, 16, 1);
  ctx.fillRect(0, 7, 16, 1);
  ctx.fillRect(0, 11, 16, 1);
  ctx.fillRect(0, 15, 16, 1);
}

function paintRoof(
  ctx: CanvasRenderingContext2D,
  base: string,
  dark: string,
  highlight: string,
): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = dark;
  ctx.fillRect(0, 4, 16, 1);
  ctx.fillRect(0, 9, 16, 1);
  ctx.fillRect(0, 14, 16, 2);
  ctx.fillStyle = highlight;
  ctx.fillRect(1, 1, 6, 1);
  ctx.fillRect(9, 6, 6, 1);
  ctx.fillRect(2, 11, 5, 1);
}

function compositeOver(base: HTMLCanvasElement, overlay: HTMLCanvasElement): HTMLCanvasElement {
  const out = createCanvas(base.width, base.height);
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0);
  ctx.drawImage(overlay, 0, 0);
  return out;
}

function paintUfoProp(): HTMLCanvasElement {
  // 4x3 tiles = 64x48 crisp retro-chrome hovering saucer
  const canvas = createCanvas(64, 48);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 18, 36, 0.45)';
  ctx.fillRect(10, 38, 44, 7);
  ctx.fillRect(16, 36, 32, 10);

  // Soft tractor glow under saucer
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.fillRect(22, 32, 20, 9);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.fillRect(26, 32, 12, 6);

  // Lower metallic hull
  ctx.fillStyle = INK;
  ctx.fillRect(8, 22, 48, 11);
  ctx.fillRect(4, 19, 56, 9);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(10, 26, 44, 5);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(6, 20, 52, 7);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(8, 20, 48, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(12, 20, 20, 1);

  // Glowing rim lights
  const lightPositions = [10, 19, 28, 37, 46, 52];
  lightPositions.forEach((lx, idx) => {
    ctx.fillStyle = INK;
    ctx.fillRect(lx - 1, 22, 5, 4);
    ctx.fillStyle = idx % 2 === 0 ? '#38bdf8' : '#facc15';
    ctx.fillRect(lx, 23, 3, 2);
  });

  // Glass cockpit dome
  ctx.fillStyle = INK;
  ctx.fillRect(18, 6, 28, 14);
  ctx.fillRect(22, 3, 20, 5);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(20, 8, 24, 11);
  ctx.fillRect(23, 5, 18, 5);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(22, 7, 14, 6);
  ctx.fillStyle = '#fef9ef';
  ctx.fillRect(24, 7, 6, 2);
  ctx.fillRect(23, 9, 2, 2);

  // Antenna finial
  ctx.fillStyle = INK;
  ctx.fillRect(31, 0, 2, 4);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(30, 0, 4, 2);

  return canvas;
}

// ============================================================================
// SWAPPABLE ASSET MANIFEST & CACHE
// ============================================================================

class SpriteManifest {
  private cache = new Map<string, SpriteSource>();

  constructor() {
    this.initProceduralDefaults();
  }

  private initProceduralDefaults(): void {
    // Randy (4 directions x 2 frames)
    this.cache.set('randy_down_0', renderMatrix(RANDY_DOWN_0));
    this.cache.set('randy_down_1', renderMatrix(RANDY_DOWN_1));
    this.cache.set('randy_up_0', renderMatrix(RANDY_UP_0));
    this.cache.set('randy_up_1', renderMatrix(RANDY_UP_1));
    this.cache.set('randy_right_0', renderMatrix(RANDY_RIGHT_0));
    this.cache.set('randy_right_1', renderMatrix(RANDY_RIGHT_1));
    this.cache.set('randy_left_0', renderMatrix(mirrorHorizontal(RANDY_RIGHT_0)));
    this.cache.set('randy_left_1', renderMatrix(mirrorHorizontal(RANDY_RIGHT_1)));

    // Woofer (4 directions x 2 frames)
    this.cache.set('woofer_down_0', renderMatrix(WOOFER_DOWN_0));
    this.cache.set('woofer_down_1', renderMatrix(WOOFER_DOWN_1));
    this.cache.set('woofer_up_0', renderMatrix(WOOFER_UP_0));
    this.cache.set('woofer_up_1', renderMatrix(WOOFER_UP_1));
    this.cache.set('woofer_right_0', renderMatrix(WOOFER_RIGHT_0));
    this.cache.set('woofer_right_1', renderMatrix(WOOFER_RIGHT_1));
    this.cache.set('woofer_left_0', renderMatrix(mirrorHorizontal(WOOFER_RIGHT_0)));
    this.cache.set('woofer_left_1', renderMatrix(mirrorHorizontal(WOOFER_RIGHT_1)));

    // NPCs
    this.cache.set('npc_gabe', renderMatrix(NPC_GABE));
    this.cache.set('npc_pete', renderMatrix(NPC_PETE));
    this.cache.set('npc_henderson', renderMatrix(NPC_HENDERSON));

    // Enemies
    this.cache.set('enemy_scout', renderMatrix(ENEMY_SCOUT));
    this.cache.set('enemy_hoa_drone', renderMatrix(ENEMY_HOA_DRONE));
    this.cache.set('enemy_tripod', renderMatrix(ENEMY_TRIPOD));
    this.cache.set('enemy_inspector', renderMatrix(ENEMY_INSPECTOR));

    // Props & Icons
    this.cache.set('prop_ufo', paintUfoProp());
    this.cache.set('vinyl_icon', renderMatrix(VINYL_ICON));
  }

  /**
   * Allows swapping any procedural key with a real PNG sprite/tile image later
   * without changing any game rendering code.
   */
  public registerSprite(key: string, source: SpriteSource): void {
    this.cache.set(key, source);
  }

  public getSprite(key: string): SpriteSource | undefined {
    return this.cache.get(key);
  }

  public getTile(tile: TileType): SpriteSource {
    const key = `tile_${tile}`;
    let sprite = this.cache.get(key);
    if (!sprite) {
      sprite = paintTile(tile);
      this.cache.set(key, sprite);
    }
    return sprite;
  }

  public getCharacterSprite(
    character: 'randy' | 'woofer',
    facing: Direction,
    walkFrame: 0 | 1,
  ): SpriteSource | undefined {
    return this.cache.get(`${character}_${facing}_${walkFrame}`);
  }
}

let singletonManifest: SpriteManifest | null = null;

export function getSpriteManifest(): SpriteManifest {
  if (!singletonManifest) {
    singletonManifest = new SpriteManifest();
  }
  return singletonManifest;
}

export function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  dx: number,
  dy: number,
): void {
  const src = getSpriteManifest().getTile(tile);
  ctx.drawImage(src, Math.round(dx), Math.round(dy));
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  key: string,
  dx: number,
  dy: number,
  dw?: number,
  dh?: number,
): void {
  const src = getSpriteManifest().getSprite(key);
  if (!src) return;
  if (dw !== undefined && dh !== undefined) {
    ctx.drawImage(src, Math.round(dx), Math.round(dy), dw, dh);
  } else {
    ctx.drawImage(src, Math.round(dx), Math.round(dy));
  }
}

export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  character: 'randy' | 'woofer',
  facing: Direction,
  walkFrame: 0 | 1,
  dx: number,
  dy: number,
): void {
  const src = getSpriteManifest().getCharacterSprite(character, facing, walkFrame);
  if (!src) return;
  // Soft ground oval shadow beneath characters
  ctx.fillStyle = 'rgba(20, 18, 36, 0.28)';
  ctx.fillRect(Math.round(dx) + 3, Math.round(dy) + 13, 10, 2);
  ctx.drawImage(src, Math.round(dx), Math.round(dy));
}
