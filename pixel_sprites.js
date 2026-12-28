// Hand-crafted 2D pixel-art sprite matrices, dynamic tier palettes, pets, all 25 monsters/bosses,
// and pixel-art Valbrume village buildings with visible upgrades.

export const OUTLINE = '#1a111d';

// Vibrant hue-shifted gear tier palettes (shadow, mid, highlight, accent)
export const TIER_PALETTES = [
  { d: '#5c331c', m: '#9e5d34', h: '#d49154', a: '#f5cd7a' }, // 0: Bois & Cuir
  { d: '#7a341d', m: '#cf6532', h: '#f59f56', a: '#ffe08a' }, // 1: Cuivre
  { d: '#3d4c63', m: '#7c8ea8', h: '#bfd0e6', a: '#f2f7ff' }, // 2: Fer
  { d: '#1d4d7a', m: '#348fd4', h: '#6be0ff', a: '#e6fcff' }, // 3: Acier Runique
  { d: '#3b649e', m: '#8cbef5', h: '#d9f0ff', a: '#ffffff' }, // 4: Mithril
  { d: '#6e1423', m: '#d92f2b', h: '#ff7b2e', a: '#ffe659' }, // 5: Draconium
];

export function tierPal(t) {
  return TIER_PALETTES[Math.max(0, Math.min(5, Math.round(t || 0)))];
}

// Compile an ASCII pixel matrix into offscreen canvases (normal + white flash silhouette).
export function bakeSprite(rows, palette, flipX = false) {
  const h = rows.length;
  let w = 0;
  for (let y = 0; y < h; y++) {
    if (rows[y].length > w) w = rows[y].length;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const ctx = canvas.getContext('2d');

  const flash = document.createElement('canvas');
  flash.width = canvas.width;
  flash.height = canvas.height;
  const fctx = flash.getContext('2d');

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const col = palette[row[x]];
      if (!col) continue;
      const dx = flipX ? (w - 1 - x) : x;
      ctx.fillStyle = col;
      ctx.fillRect(dx, y, 1, 1);
      fctx.fillStyle = '#fff9eb';
      fctx.fillRect(dx, y, 1, 1);
    }
  }
  return { canvas, flash, w: canvas.width, h: canvas.height };
}

function makeCache() {
  const map = new Map();
  return (key, builder) => {
    if (!map.has(key)) map.set(key, builder());
    return map.get(key);
  };
}

const heroCache = makeCache();
const weaponCache = makeCache();
const monsterCache = makeCache();
const petCache = makeCache();

// ── HERO (24x24 pixel art, facing right) ───────────────────────────────────────────────────────
const HERO_BODY_F0 = [
  '........................',
  '........................',
  '........................',
  '........OOOOOO..........',
  '.......OHHHHHHO.........',
  '......OHhhhhhhHO........',
  '......OOSSSSSSOO........',
  '......OSSfESfESO........',
  '......OSffffffSO........',
  '......OOSfffSSO.........',
  '....OOOROOOOOOO.........',
  '...ORRRammmmmaO.........',
  '..ORrRammmmmmmaO........',
  '..ORrROammmhhmaO........',
  '..ORrROaddddmmOO........',
  '...OO.OadddddaO.........',
  '......OOBB.OBBO.........',
  '......OOBB.OBBO.........',
  '......OOBB.OBBO.........',
  '......OKKO.OKKO.........',
  '......OKKO.OKKO.........',
  '.....OOKKO.OOKKO........',
  '.....OOOOO.OOOOO........',
  '........................',
];

const HERO_BODY_F1 = [
  '........................',
  '........................',
  '........................',
  '........................',
  '........OOOOOO..........',
  '.......OHHHHHHO.........',
  '......OHhhhhhhHO........',
  '......OOSSSSSSOO........',
  '......OSSfESfESO........',
  '......OSffffffSO........',
  '....OO.OOSffSSO.........',
  '...ORROOOOOOOOO.........',
  '..ORrRammmmmaO..........',
  '.ORrROammmhhmaO.........',
  '.ORrROaddddmmOO.........',
  '..OO..OadddddaO.........',
  '......OOBB..OBBO........',
  '......OBBO..OOBO........',
  '.....OOBO....OBBO.......',
  '.....OKKO....OKKO.......',
  '.....OKKO....OKKO.......',
  '....OOKKO...OOKKO.......',
  '....OOOOO...OOOOO.......',
  '........................',
];

const HERO_HAIR = [
  '........................',
  '........................',
  '........OOOOOO..........',
  '.......ObbbbbbO.........',
  '......ObbBBBBbbO........',
  '......ObBbbbbbBO........',
  '......OO......OO........',
];

const HERO_HELM = [
  '........OO..OO..........',
  '.......OAAOOAAO.........',
  '......OOHHHHHOOO........',
  '......OHHHHHhhHO........',
  '......OMMMaaMMMO........',
  '......ODMMaaMMDO........',
  '......OD.OOOO.DO........',
];

const SHIELD_MATRIX = [
  '.OOOOO.',
  'OAAAAAO',
  'OAMHMAO',
  'OAMAMAO',
  'OADMDAO',
  '.OADAO.',
  '..OOO..',
];

// 5 distinct weapon matrices drawn from grip origin near hand (facing right-up)
const WEAPON_MATRICES = {
  // 0: Épée
  0: [
    '.......OO',
    '......OWO',
    '.....OWHO',
    '....OWHMO',
    '...OWHMO.',
    '..OOHMO..',
    '.OAAOO...',
    'OOAO.....',
    'OBO......',
  ],
  // 1: Hache
  1: [
    '....OOOO.',
    '...OHHMWO',
    '..OMMMHWO',
    '..OMMDHWO',
    '..OODDBO.',
    '...OOBO..',
    '..OBBO...',
    '.OBBO....',
    'OOBO.....',
  ],
  // 2: Dagues
  2: [
    '......OO.',
    '.....OWO.',
    '....OWHO.',
    '...OHMO..',
    '..OAAO...',
    '.OOBO....',
    'OO.......',
    '.........',
    '.........',
  ],
  // 3: Bâton arcanique
  3: [
    '.....OAO.',
    '....OAWWO',
    '....OACCO',
    '.....OBO.',
    '....OBBO.',
    '...OBBO..',
    '..OBBO...',
    '.OBBO....',
    'OOBO.....',
  ],
  // 4: Marteau de guerre
  4: [
    '...OOOOOO',
    '..OMHHAAO',
    '..OMMMDDO',
    '..OODDDDO',
    '...OOBOO.',
    '...OBBO..',
    '..OBBO...',
    '.OBBO....',
    'OOBO.....',
  ],
};

export function getHeroSprites(armorTier, helmetTierPlus, offhandTierPlus, frame) {
  const f = frame ? 1 : 0;
  const key = `${armorTier}-${helmetTierPlus}-${offhandTierPlus}-${f}`;
  return heroCache(key, () => {
    const a = tierPal(armorTier);
    const body = bakeSprite(f ? HERO_BODY_F1 : HERO_BODY_F0, {
      O: OUTLINE,
      H: helmetTierPlus > 0 ? tierPal(helmetTierPlus - 1).h : '#7d4426',
      h: helmetTierPlus > 0 ? tierPal(helmetTierPlus - 1).m : '#592d19',
      S: '#f2c19b',
      f: '#ffe0c2',
      E: '#1f192e',
      R: '#d92f36',
      r: '#941a2b',
      a: a.a,
      m: a.m,
      d: a.d,
      B: '#59331e',
      K: '#804c2a',
    });
    const helm = helmetTierPlus > 0
      ? bakeSprite(HERO_HELM, {
          O: OUTLINE,
          H: tierPal(helmetTierPlus - 1).h,
          h: tierPal(helmetTierPlus - 1).m,
          M: tierPal(helmetTierPlus - 1).m,
          D: tierPal(helmetTierPlus - 1).d,
          A: tierPal(helmetTierPlus - 1).a,
        })
      : bakeSprite(HERO_HAIR, {
          O: OUTLINE,
          b: '#69341d',
          B: '#b56332',
        });
    const shield = offhandTierPlus > 0
      ? bakeSprite(SHIELD_MATRIX, {
          O: OUTLINE,
          A: tierPal(offhandTierPlus - 1).a,
          M: tierPal(offhandTierPlus - 1).m,
          H: tierPal(offhandTierPlus - 1).h,
          D: tierPal(offhandTierPlus - 1).d,
        })
      : null;
    return { body, helm, shield };
  });
}

export function getWeaponSprite(weaponKind, weaponTier) {
  const wk = Math.max(0, Math.min(4, Math.round(weaponKind || 0)));
  const wt = Math.max(0, Math.min(5, Math.round(weaponTier || 0)));
  return weaponCache(`${wk}-${wt}`, () => {
    const p = tierPal(wt);
    return bakeSprite(WEAPON_MATRICES[wk], {
      O: OUTLINE,
      W: '#ffffff',
      H: p.h,
      M: p.m,
      D: p.d,
      A: wk === 3 ? '#ffd94a' : p.a,
      C: wk === 3 ? '#4ce0ff' : p.h,
      B: '#6e3d21',
    });
  });
}

// ── 4 COMPANION PETS (14x14 pixel art, facing right) ───────────────────────────────────────────
const PET_DEFS = {
  1: { // Loup de Valbrume
    f0: [
      '..............',
      '........O.O...',
      '.......OSSO...',
      '..OO..OSSWSO..',
      '.OSSOOSSSEWO..',
      '.OSSWSSSSWWO..',
      '..OSSSSSSOO...',
      '..OSSDDSSO....',
      '..OS..OS.OS...',
      '..OO..OO.OO...',
    ],
    f1: [
      '........O.O...',
      '.......OSSO...',
      '..OO..OSSWSO..',
      '.OSSOOSSSEWO..',
      '.OSSWSSSSWWO..',
      '..OSSSSSSOO...',
      '..OSSDDSSO....',
      '.OS...OS..OS..',
      '.OO...OO..OO..',
      '..............',
    ],
    pal: { O: OUTLINE, S: '#8f9bb0', W: '#d9e4f2', D: '#566178', E: '#ffd447' },
  },
  2: { // Chouette Runique
    f0: [
      '...OO..OO.....',
      '..OBBOOBBO....',
      '..OBWWWWBO....',
      '.OBWEWWEWBO...',
      'OCBWWYYWWBCO..',
      'OCCBWWWWBCCO..',
      '.OCBBBBBBCO...',
      '..ODBBBBDO....',
      '...OY..YO.....',
      '..............',
    ],
    f1: [
      '.OO..OO..OO...',
      'OCCOBBBOOCCO..',
      'OCCBWWWWBCCO..',
      '.OCWEWWEWCO...',
      '..BWWYYWWB....',
      '..OBWWWWBO....',
      '..OBBBBBBO....',
      '..ODBBBBDO....',
      '...OY..YO.....',
      '..............',
    ],
    pal: { O: OUTLINE, B: '#5e76a8', W: '#f5efe1', C: '#4ad4ff', D: '#38466b', Y: '#ffd040', E: '#ffe361' },
  },
  3: { // Mini-Golem de Cristal
    f0: [
      '....OOOOOO....',
      '...OSSSSSSO...',
      '..OSSCSCSSO...',
      '.OOSSCCCSSOO..',
      'OSOSCCCCCCSOS.',
      'OSOSCCWWCCSOS.',
      'OODSCBBBBCSDO.',
      '..ODDDDDDDDO..',
      '..ODDO..ODDO..',
      '..OOOO..OOOO..',
    ],
    f1: [
      '..............',
      '....OOOOOO....',
      '...OSSSSSSO...',
      '..OSSCSCSSO...',
      '.OOSSCCCSSOO..',
      'OSOSCCWWCCSOS.',
      'OSOSCBBBBCSOS.',
      'OODDDDDDDDDO..',
      '..ODDO..ODDO..',
      '..OOOO..OOOO..',
    ],
    pal: { O: OUTLINE, S: '#8c9fb5', D: '#4a586e', C: '#52e3ff', B: '#258be0', W: '#e6fcff' },
  },
  4: { // Dragonneau de Braise
    f0: [
      '.OO......OO...',
      'ORFO..O.ORFO..',
      'ORFFOORORRO...',
      '.OORFORRYERO..',
      '..ORRFFFYYOO..',
      '..ORRRRRRRO...',
      '..ORRRYYRRO...',
      '...OR..OR.....',
      '...OO..OO.....',
      '..............',
    ],
    f1: [
      '.........OO...',
      '......O.ORFO..',
      '..OO.ORORRO...',
      '.ORFORRRYERO..',
      'ORFFORRFFFYYO.',
      '.OORORRRRRRO..',
      '..ORRRYYRRO...',
      '...OR..OR.....',
      '...OO..OO.....',
      '..............',
    ],
    pal: { O: OUTLINE, R: '#e33b2e', F: '#ff8a24', Y: '#ffe359', E: '#fffce0' },
  },
};

export function getPetSprite(petId, frame) {
  const def = PET_DEFS[Math.round(petId)];
  if (!def) return null;
  const f = frame ? 1 : 0;
  return petCache(`${petId}-${f}`, () => bakeSprite(f ? def.f1 : def.f0, def.pal));
}

// ── 25 DISTINCT PIXEL-ART MONSTERS & 5 BOSSES (facing left toward hero!) ────────────────────
function buildMonsterDefs() {
  const O = OUTLINE;
  return {
    // 0: Slime d'Émeraude
    0: {
      f0: [
        '.....OOOOOO.....',
        '...OOGGGGGGGO...',
        '..OGWWGGGGGGGO..',
        '.OGWGGGGGGGGGGO.',
        '.OGGGEEGGEEGGGO.',
        'OGGGGEGGGGEGGGGO',
        'OGGGGGGGGGGGGGGO',
        'OGGDDDDDDDDDDGGO',
        '.ODDDDDDDDDDDDO.',
        '..OOOOOOOOOOOO..',
      ],
      f1: [
        '................',
        '....OOOOOOOO....',
        '..OOGGGGGGGGGO..',
        '.OGWWGGGGGGGGGO.',
        'OGGGEEGGEEGGGGGO',
        'OGGGEGGGGEGGGGGO',
        'OGGGGGGGGGGGGGGO',
        'OGDDDDDDDDDDDDGO',
        '.OODDDDDDDDDDOO.',
        '...OOOOOOOOOO...',
      ],
      pal: { O, G: '#3ee066', W: '#baffc7', D: '#1d9447', E: '#15241b' },
    },
    // 1: Loup Gris
    1: {
      f0: [
        '..O.O...........',
        '.OSSOO..........',
        'OSEESSOO...OOO..',
        'OSSWWSSOOOSSSOO.',
        '.OWSSSSSSSSHSSO.',
        '..OSSSSSSSSSDO..',
        '..OSSDDDDDDDSO..',
        '..OS..OD..OS.O..',
        '..OO..OO..OO....',
      ],
      f1: [
        '..O.O...........',
        '.OSSOO..........',
        'OSEESSOO..OOO...',
        'OSSWWSSOOSSSOO..',
        '.OWSSSSSSSSHSSO.',
        '..OSSSSSSSSSDO..',
        '..OSSDDDDDDDSO..',
        '.OS...O..OS..O..',
        '.OO...O..OO.....',
      ],
      pal: { O, S: '#7c8ba3', W: '#cad6e8', H: '#a3b3cc', D: '#455169', E: '#ff4938' },
    },
    // 2: Gobelin Pillard
    2: {
      f0: [
        '...OOOO..OO.....',
        '..OGGGGOOGGO....',
        'OOGGGHGGGGGGO...',
        '.OGGEGGEGGGO....',
        '..OGGGWWGGGO....',
        '.OOBBYYYYBBO....',
        'OSSOBBBBBBBBO...',
        'OSSOBBDDDDDBO...',
        '.OO.ODDO.ODDO...',
        '....OOOO.OOOO...',
      ],
      f1: [
        '...OOOO..OO.....',
        'O.OGGGGOOGGO....',
        'OOGGGHGGGGGGO...',
        'OSGGEGGEGGGO....',
        'OSOGGGWWGGGO....',
        '.OOBBYYYYBBO....',
        '..OOBBBBBBBBO...',
        '...OBBDDDDDBO...',
        '...ODDO...ODDO..',
        '...OOOO...OOOO..',
      ],
      pal: { O, G: '#52c443', H: '#8ef065', W: '#fff2cf', B: '#8c4b27', D: '#542a16', Y: '#ffd040', S: '#b8c8db' },
    },
    // 3: Sanglier Farouche
    3: {
      f0: [
        '.....OOOOOOOO...',
        '...OOBBBBBBBBO..',
        '..OBBHHHHHHBBBO.',
        '.OBEWBBBBBBBBBO.',
        'OWWBBBBBBBBBDDDO',
        'OBBBBBBBBBBDDDDO',
        '.ODDBBBBBDDDDDO.',
        '..ODDO...ODDO...',
        '..OOOO...OOOO...',
      ],
      f1: [
        '................',
        '.....OOOOOOOO...',
        '...OOBBBBBBBBO..',
        '..OBBHHHHHHBBBO.',
        '.OBEWBBBBBBBBBO.',
        'OWWBBBBBBBBBDDDO',
        'OBBBBBBBBBBDDDDO',
        '.ODDO.ODDO..O...',
        '.OOOO.OOOO......',
      ],
      pal: { O, B: '#8f5232', H: '#c47c4b', D: '#542e1d', W: '#fff2cc', E: '#ff4238' },
    },
    // 4: BOSS Roi Gobelin Grok
    4: {
      boss: true,
      f0: [
        '......OY..OY..OY....',
        '......OYYYYYYYYO....',
        '....OOGGGHGGGGGGGOO.',
        '...OGGGGEGGEGGGGGGGO',
        '....OGGGGWWGGGGGGGO.',
        '..OORRRRRRRRRRRROO..',
        'OYYOORROYYYYYORRRO..',
        'OWWOORROBBBBBORRRO..',
        'OWWOOORODDDDDORRO...',
        '.OO..OODDO.ODDOO....',
        '.....OOOOO.OOOOO....',
      ],
      f1: [
        '......OY..OY..OY....',
        '......OYYYYYYYYO....',
        '....OOGGGHGGGGGGGOO.',
        'O...OGGGGEGGEGGGGGG.',
        'OYO.OGGGGWWGGGGGGGO.',
        'OWWOORRRRRRRRRRRROO.',
        'OWWOORROYYYYYORRRO..',
        '.OO.ORROBBBBBORRRO..',
        '....OORODDDDDORRO...',
        '....ODDO...ODDOO....',
        '....OOOO...OOOOO....',
      ],
      pal: { O, Y: '#ffd540', W: '#e6f0ff', G: '#3eab3d', H: '#85ed5f', R: '#cf2534', B: '#733e22', D: '#452414', E: '#ffea5e' },
    },
    // 5: Araignée Venimeuse
    5: {
      f0: [
        '......OOOOOO....',
        '....OOBBBBBBOO..',
        '..OOBBBHHHHBBBO.',
        '.OBOBBBEGGEBBBO.',
        'O.O.OBBBBBBBBOO.',
        'O.O..OOOBBBBOO..',
        'O..O..O.O..O.O..',
        'O..O..O.O..O..O.',
      ],
      f1: [
        '......OOOOOO....',
        '....OOBBBBBBOO..',
        '..OOBBBHHHHBBBO.',
        'O.OBBBBEGGEBBBO.',
        '.O.OOBBBBBBBBOO.',
        '.O..O.OOBBBBOO..',
        '..O..O..O..O.O..',
        '..O..O..O..O..O.',
      ],
      pal: { O, B: '#3d3054', H: '#745a9e', G: '#4cff69', E: '#ff3b3b' },
    },
    // 6: Bandit Masqué
    6: {
      f0: [
        '.....OOOOOO.....',
        '....ORRRRRRO....',
        '...ORRRHHHROO...',
        '...OOFFFFFFOO...',
        '...OFEEFFEFEO...',
        '..OOBBCCCCBBO...',
        '.OSSOBBYYBBBO...',
        '..OO.OBDDDBO....',
        '.....OBO.OBO....',
        '.....OOO.OOO....',
      ],
      f1: [
        '.....OOOOOO.....',
        '....ORRRRRRO....',
        '...ORRRHHHROO...',
        '...OOFFFFFFOO...',
        '...OFEEFFEFEO...',
        '.OSSOBBCCCCBBO..',
        '..OO.BBYYBBBO...',
        '.....OBDDDBO....',
        '....OBO...OBO...',
        '....OOO...OOO...',
      ],
      pal: { O, R: '#bf2e32', H: '#f05b4f', F: '#2a2230', E: '#ffcf40', B: '#5e3c28', C: '#8c6142', D: '#382216', Y: '#ffd040', S: '#cbdcf0' },
    },
    // 7: Sanglier Runique
    7: {
      f0: [
        '.....OOCCOOOO...',
        '...OOBBCCCCBBBO.',
        '..OBBHHHHHHHHBO.',
        '.OBEWBBBBBBBBBO.',
        'OWWBBCCBBBBDDDO.',
        'OBBBBCCBBBBDDDDO',
        '.ODDBBBBBDDDDDO.',
        '..ODDO...ODDO...',
        '..OOOO...OOOO...',
      ],
      f1: [
        '................',
        '.....OOCCOOOO...',
        '...OOBBCCCCBBBO.',
        '..OBBHHHHHHHHBO.',
        '.OBEWBBBBBBBBBO.',
        'OWWBBCCBBBBDDDO.',
        'OBBBBCCBBBBDDDDO',
        '.ODDO.ODDO..O...',
        '.OOOO.OOOO......',
      ],
      pal: { O, B: '#3b4e70', H: '#6e8bb5', D: '#24304a', W: '#e6fcff', C: '#45dcff', E: '#59ecff' },
    },
    // 8: Tréant Corrompu
    8: {
      f0: [
        '..OOOOOOOOOOO...',
        '.OGGGHHHHHGGGGO.',
        'OGGHHHHGGHHHHGGO',
        '.OOGGGBBBBGGGOO.',
        '...OOBBHHBBBO...',
        '..OBOBEYYEBBBO..',
        '..OBOBBBBBBBBO..',
        '...OOBDDDDDBO...',
        '...OBBO..OBBO...',
        '...OOOO..OOOO...',
      ],
      f1: [
        '..OOOOOOOOOOO...',
        '.OGGHHHHGGGGGGO.',
        'OGGHHGGGGHHHHGGO',
        '.OOGGGBBBBGGGOO.',
        '..OBOBBHHBBBBO..',
        '..OBOBEYYEBBOO..',
        '...OOBBBBBBBBO..',
        '...OOBDDDDDBO...',
        '..OBBO....OBBO..',
        '..OOOO....OOOO..',
      ],
      pal: { O, G: '#26783c', H: '#54c958', B: '#6e4226', D: '#422616', Y: '#ff8a24', E: '#ffe359' },
    },
    // 9: BOSS Reine Arachné
    9: {
      boss: true,
      f0: [
        '......OY..OY..OY....',
        '......OYYYYYYYYO....',
        '....OOBBBBBBBBBBBO..',
        '..OOBBBBHHHHHHBBBBO.',
        '.OBOOBBBEGGEGGEBBBO.',
        'O..OOBBBBBBBBBBBBOO.',
        'O.O.OOOBBBGGGGBBBO..',
        'O.O..O.OOBBBBBBOO...',
        'O..O..O..O..O..O.O..',
        'O..O..O..O..O...O.O.',
      ],
      f1: [
        '......OY..OY..OY....',
        '......OYYYYYYYYO....',
        '....OOBBBBBBBBBBBO..',
        '..OOBBBBHHHHHHBBBBO.',
        'O.OBOBBBEGGEGGEBBBO.',
        '.O.OOBBBBBBBBBBBBOO.',
        '.O..OOOBBBGGGGBBBO..',
        '..O..O.OOBBBBBBOO...',
        '..O..O...O..O..O..O.',
        '...O..O..O...O..O.O.',
      ],
      pal: { O, Y: '#ffd540', B: '#402659', H: '#814ca8', G: '#4dff77', E: '#ff4757' },
    },
    // 10: Kobold Mineur
    10: {
      f0: [
        '....OOYYOO......',
        '...OYYYYYYO.....',
        '..OORRRHRROO....',
        '..ORREERREOO....',
        '..ORRRWWWROO....',
        '.OOBBMMMMBBO....',
        'OSSOBBDDDDDO....',
        '..OOOBBOOBBO....',
        '....OOOOOOOO....',
      ],
      f1: [
        '....OOYYOO......',
        '...OYYYYYYO.....',
        '..OORRRHRROO....',
        '..ORREERREOO....',
        '.OSSRRWWWROO....',
        '..OOBBMMMMBBO...',
        '...OBBDDDDDO....',
        '...OBBO..OBBO...',
        '...OOOO..OOOO...',
      ],
      pal: { O, Y: '#ffd040', R: '#d96934', H: '#f5a15b', W: '#fff2cc', E: '#24181f', B: '#6e4326', M: '#8f9eb5', D: '#4a5469', S: '#cbdcf0' },
    },
    // 11: Squelette de Fer
    11: {
      f0: [
        '.....OOOOOO.....',
        '....OWWWWWWO....',
        '...OWWEWWEWWO...',
        '...OWWOOOOOWO...',
        '..OOSSWWWWSSOO..',
        '.OSSOBBSSBBOSSO.',
        '.OSSOSSWWSSOSSO.',
        '..OO.OSOOOS.OO..',
        '.....OSOOSO.....',
        '.....OOOOOO.....',
      ],
      f1: [
        '.....OOOOOO.....',
        '....OWWWWWWO....',
        '...OWWEWWEWWO...',
        'O..OWWOOOOOWO...',
        'OSOOSSWWWWSSOO..',
        'OSS.OBBSSBBOSSO.',
        '.OO.OSSWWSSOSSO.',
        '.....OSOOOS.OO..',
        '....OSO..OSO....',
        '....OOO..OOO....',
      ],
      pal: { O, W: '#f2ecdc', S: '#8a9bb5', B: '#4e5d75', E: '#40e0ff' },
    },
    // 12: Golem de Pierre
    12: {
      f0: [
        '....OOOOOOOO....',
        '...OSSSSSSSSO...',
        '..OSSHEEHHSSSO..',
        '.OSSSSSSSSSSSSO.',
        'OSDSOOSYYSOOSDSO',
        'OSDSOSYWWYSOSDSO',
        'ODDSOOSYYSOOSDDO',
        '.OO.OSSDDDSSO.OO',
        '....OSSO.OSSO...',
        '....OOOO.OOOO...',
      ],
      f1: [
        '....OOOOOOOO....',
        '...OSSSSSSSSO...',
        '..OSSHEEHHSSSO..',
        '.OSSSSSSSSSSSSO.',
        'OSDSOOSYYSOOSDSO',
        'OSDSOSYWWYSOSDSO',
        'ODDSOOSYYSOOSDDO',
        'OO..OSSDDDSSO..O',
        '....OSSO.OSSO...',
        '....OOOO.OOOO...',
      ],
      pal: { O, S: '#8c94a3', H: '#c2cbd9', D: '#535b6b', Y: '#ffae2b', W: '#fff4a8', E: '#ffd84d' },
    },
    // 13: Chauve-Souris de Braise
    13: {
      f0: [
        'OO...O..O...OO..',
        'ORFO.ORRO.OFRO..',
        'ORFFOORROOFFRO..',
        '.ORRREEEERRRO...',
        '..OORFFFFROO....',
        '...OORRRROO.....',
        '.....OOOO.......',
      ],
      f1: [
        '................',
        '.....O..O.......',
        '....OORROO......',
        '.OORREEEERROO...',
        'ORFFOFFFFOFFRO..',
        'ORFO.ORRO.OFRO..',
        '.OO..OOOO..OO...',
      ],
      pal: { O, R: '#bf2b21', F: '#ff7d21', E: '#ffe659' },
    },
    // 14: BOSS Colosse d'Obsidienne
    14: {
      boss: true,
      f0: [
        '......OOOOOOOO......',
        '.....OBBHHHHBBO.....',
        '....OBBEEEEEEBBO....',
        '..OOBBBBBBBBBBBBOO..',
        'OBBBOBBBRFFRBBBOBBBO',
        'OBBBOOBRFYYFRBOOBBBO',
        'ODDBOOBRFYYFRBOOBDDO',
        'ODDO.OOBBRRBBBOO.DDO',
        '.OO..OBBBO.OBBBO..OO',
        '.....OBBBO.OBBBO....',
        '.....OOOOO.OOOOO....',
      ],
      f1: [
        '......OOOOOOOO......',
        '.....OBBHHHHBBO.....',
        '....OBBEEEEEEBBO....',
        '..OOBBBBBBBBBBBBOO..',
        'OBBBOOBBRFFRBBOOBBBO',
        'ODDBOOBRFYYFRBOOBDDO',
        'ODDOOOBRFYYFRBOOODDO',
        '.OO..OOBBRRBBBOO..OO',
        '.....OBBBO.OBBBO....',
        '....OBBBO...OBBBO...',
        '....OOOOO...OOOOO...',
      ],
      pal: { O, B: '#342c47', H: '#615282', D: '#1f1a2b', R: '#db2b1f', F: '#ff7a1f', Y: '#ffe359', E: '#ff9924' },
    },
    // 15: Goule des Marais
    15: {
      f0: [
        '.....OOOOOO.....',
        '....OGGGHHGO....',
        '...OGGEGGEGGO...',
        '..OOGGGWWGGGO...',
        '.OGDOODDDDDOGO..',
        'OGDO.ODDDDDDDO..',
        '.OO..ODDO.ODDO..',
        '.....OOOO.OOOO..',
      ],
      f1: [
        '.....OOOOOO.....',
        '....OGGGHHGO....',
        '...OGGEGGEGGO...',
        '.OGOGGGWWGGGO...',
        'OGDOOODDDDDOGO..',
        '.OO..ODDDDDDDO..',
        '....ODDO...ODDO.',
        '....OOOO...OOOO.',
      ],
      pal: { O, G: '#649e58', H: '#9ad47b', D: '#385e36', W: '#e8e0c8', E: '#ffe359' },
    },
    // 16: Spectre Lunaire
    16: {
      f0: [
        '.....OOOOOO.....',
        '....OCCCCCCOO...',
        '...OCCWWWWCCCO..',
        '..OCCWEWWEWWCO..',
        '..OCCCCCCCCCCO..',
        '..OCCBBBBBBCCO..',
        '..OCCCCCCCCCCO..',
        '..OC.OC..OC.OC..',
        '...O..O..O..O...',
      ],
      f1: [
        '................',
        '.....OOOOOO.....',
        '....OCCCCCCOO...',
        '...OCCWWWWCCCO..',
        '..OCCWEWWEWWCO..',
        '..OCCCCCCCCCCO..',
        '..OCCBBBBBBCCO..',
        '.OC..OC..OC..OC.',
        '..O...O..O...O..',
      ],
      pal: { O: '#1f2e4d', C: '#6ce2ff', W: '#e6fcff', B: '#3480cc', E: '#fff899' },
    },
    // 17: Nécromancien
    17: {
      f0: [
        '.....OOOOOO.....',
        '....OBBBBBBO....',
        '...OBBHHHHBBO...',
        '..OBBOOOOOOBBO..',
        '..OBOOEOOEOOBO..',
        '.OCOBBBBBBBOBO..',
        'OWCOBBBBCCCBBBO.',
        '.OCOBBDDCCDDDBO.',
        '..OBBDDDDDDDDBO.',
        '...OOOOOOOOOOO..',
      ],
      f1: [
        '.....OOOOOO.....',
        '....OBBBBBBO....',
        '...OBBHHHHBBO...',
        '.OOBBOOOOOOBBO..',
        'OWCOBOEOOEOOBO..',
        '.OCOBBBBBBBOBO..',
        '..OOBBBBCCCBBBO.',
        '...OBBDDCCDDDBO.',
        '..OBBDDDDDDDDBO.',
        '..OOOOOOOOOOOOO.',
      ],
      pal: { O, B: '#30294a', H: '#5d5087', D: '#1f1933', C: '#45e6b5', W: '#e6fff8', E: '#5effca' },
    },
    // 18: Chevalier Maudit
    18: {
      f0: [
        '.....OOCCOO.....',
        '....OSSSSSSO....',
        '...OSSEEEESSO...',
        '..OOSDDDDDDSOO..',
        '.OSSOSSCCSSOSSO.',
        'OWWOSSCCCCSSOSSO',
        '.OO.OSDDDDDSO...',
        '....OSSO.OSSO...',
        '....OOOO.OOOO...',
      ],
      f1: [
        '.....OOCCOO.....',
        '....OSSSSSSO....',
        'O..OSSEEEESSO...',
        'OSOOOSDDDDDSOO..',
        'OWWOSSCCCCSSOSSO',
        '.OO.OSDDDDDSOSSO',
        '....OSSO.OSSO...',
        '...OSSO...OSSO..',
        '...OOOO...OOOO..',
      ],
      pal: { O, S: '#5d6b85', D: '#333b4d', C: '#4ce6d8', W: '#c4fff9', E: '#5effed' },
    },
    // 19: BOSS Liche Souveraine
    19: {
      boss: true,
      f0: [
        '......OY..OY..OY....',
        '......OYYYYYYYYO....',
        '.....OOWWWWWWWWOO...',
        '....OWWWCEECWWWWWO..',
        '...OWWWOOOOOOWWWWO..',
        '..OCOBBBBBBBBBBBOBO.',
        '.OWCOBBYCCCCYBBBOBO.',
        '..OCOBBCCCCCCBBBOBO.',
        '...OBBBBCCCCBBBBBO..',
        '....OB.OB..BO.OBO...',
        '.....O..O..O...O....',
      ],
      f1: [
        '......OY..OY..OY....',
        '......OYYYYYYYYO....',
        '.....OOWWWWWWWWOO...',
        '.O..OWWWCEECWWWWWO..',
        'OWCOWWWOOOOOOWWWWO..',
        '.OCOBBBBBBBBBBBBOBO.',
        '..OOBBBYCCCCYBBBOBO.',
        '...OBBBCCCCCCBBBOBO.',
        '...OBBBBCCCCBBBBBO..',
        '...OB..OB..BO..OBO..',
        '....O...O..O....O...',
      ],
      pal: { O, Y: '#ffd540', W: '#f2ecdb', B: '#2a334f', C: '#42f2d8', E: '#42f2d8' },
    },
    // 20: Drake de Braise
    20: {
      f0: [
        '...........OO..OO...',
        '.....OO..OORFOORRO..',
        '...OORROORFFFRRRRO..',
        '..ORERROOORRRRRRO...',
        '.ORRRRRYYYYYRRRRO...',
        '..OORRRYYYYYRRROO...',
        '...OORRRRRRRRROO....',
        '....ORRO...ORRO.....',
        '....OOOO...OOOO.....',
      ],
      f1: [
        '........OO..OO......',
        '.....OORFOORRO......',
        '...OORFFFRRRRROO....',
        '..ORERRRRORRRRRRO...',
        '.ORRRRRYYYYYRRRRO...',
        '..OORRRYYYYYRRROO...',
        '...OORRRRRRRRROO....',
        '...ORRO....ORRO.....',
        '...OOOO....OOOO.....',
      ],
      pal: { O, R: '#de3526', F: '#ff8a24', Y: '#ffd84d', E: '#fff9b0' },
    },
    // 21: Élémentaire de Magma
    21: {
      f0: [
        '.....OYYYYO.....',
        '...OORFFFFROO...',
        '..ORFFWWWWFFRO..',
        '..ORFYEOOEYFRO..',
        '.OORFFFFFFFFROO.',
        'ORRRFFYYYYFFRRRO',
        '.OORRFFFFFFRROO.',
        '...OOR.OO.ROO...',
        '....O..OO..O....',
      ],
      f1: [
        '....OOYYYYOO....',
        '...ORFFFFFFRO...',
        '..ORFFWWWWFFRO..',
        '.OORFYEOOEYFROO.',
        'ORRRFFFFFFFFRRRO',
        '.OORFFYYYYFFROO.',
        '..OORRFFFFRROO..',
        '..OOR..OO..ROO..',
        '...O...OO...O...',
      ],
      pal: { O: '#4a1814', R: '#db2c1c', F: '#ff7d1c', Y: '#ffe347', W: '#fff9cc', E: '#1a0a09' },
    },
    // 22: Chevalier Draconique
    22: {
      f0: [
        '....OY..OO..YO..',
        '....OORRRRRROO..',
        '...ORREEYYERRO..',
        '..OORRRRRRRROO..',
        '.OYYORODDDORRYO.',
        'OWWYOODFFDDORYYO',
        '.OO..ODDDDDO.OO.',
        '....ORRO.ORRO...',
        '....OOOO.OOOO...',
      ],
      f1: [
        '....OY..OO..YO..',
        '....OORRRRRROO..',
        'O..ORREEYYERRO..',
        'OWWOORRRRRRROO..',
        'OYY.ORODDDORRYO.',
        '.OO..ODFFDDORYYO',
        '.....ODDDDDO.OO.',
        '...ORRO...ORRO..',
        '...OOOO...OOOO..',
      ],
      pal: { O, R: '#bf2626', D: '#5e1a22', Y: '#ffd540', F: '#ff8a24', W: '#fff4c2', E: '#ffe659' },
    },
    // 23: Gardien de Cendre
    23: {
      f0: [
        '....OOOOOOOO....',
        '...ODDDDDDDDO...',
        '..ODDEEOOEEDDO..',
        '.OODSSSSSSSSDOO.',
        'OSODOSRFFRSODOSO',
        'OSODOSFYYFSODOSO',
        'ODDDOSRFFRSODDD.',
        '.OO.ODDDDDDO.OO.',
        '....ODDO.ODDO...',
        '....OOOO.OOOO...',
      ],
      f1: [
        '....OOOOOOOO....',
        '...ODDDDDDDDO...',
        '..ODDEEOOEEDDO..',
        '.OODSSSSSSSSDOO.',
        'OSODOSRFFRSODOSO',
        'ODDDOSFYYFSODDD.',
        '.OO.OSRFFRSODDO.',
        '....ODDDDDDO.OO.',
        '...ODDO...ODDO..',
        '...OOOO...OOOO..',
      ],
      pal: { O, D: '#383033', S: '#6b6064', R: '#e33b22', F: '#ff8a24', Y: '#ffe359', E: '#ff9e24' },
    },
    // 24: BOSS Dragon Ancien Ignis-Rex
    24: {
      boss: true,
      f0: [
        '.............OO...OO....',
        '....OY.....OORFOOORRO...',
        '...OYRO...ORFFFORRRRRO..',
        '..ORRRRROORFFFFFRRRRROO.',
        '.OREYYRRROORRRRRRRRRRRO.',
        'ORRRRRRROOORRRRRRRRYYRO.',
        '.OORRRROYYYYYYRRRRYYRRO.',
        '..OORRRYYYYYYYYRRRRYRO..',
        '...OORRRRRYYYYRRRRRROO..',
        '....ORRRO..OORRO..ORRO..',
        '....OOOOO..OOOOO..OOOO..',
      ],
      f1: [
        '....OY..................',
        '...OYRO....OORFOOORRO...',
        '..ORRRRRO.ORFFFORRRRRO..',
        '.OREYYRRROORFFFFFRRRRROO',
        'ORRRRRRROOORRRRRRRRRRRO.',
        '.OORRRROOOORRRRRRRRYYRO.',
        '..OORRRYYYYYYYRRRRYYRRO.',
        '...OORRYYYYYYYYRRRRYRO..',
        '...OORRRRRYYYYRRRRRROO..',
        '...ORRO...OORRO...ORRO..',
        '...OOOO...OOOOO...OOOO..',
      ],
      pal: { O, R: '#cf2520', F: '#ff7d1c', Y: '#ffd942', E: '#fffad1' },
    },
  };
}

const MONSTER_DEFS = buildMonsterDefs();

export function getMonsterSprite(id, frame) {
  const key = Math.max(0, Math.min(24, Math.round(id || 0)));
  const f = frame ? 1 : 0;
  return monsterCache(`${key}-${f}`, () => {
    const def = MONSTER_DEFS[key] || MONSTER_DEFS[0];
    return { ...bakeSprite(f ? def.f1 : def.f0, def.pal), boss: Boolean(def.boss) };
  });
}

// ── PIXEL-ART VILLAGE BUILDINGS & PROPS ────────────────────────────────────────────────────────
function rect(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawForgeBuilding(ctx, x, groundY, lvl, timeSec) {
  const extraH = Math.min(lvl - 1, 5) * 3;
  const w = 44;
  const h = 28 + extraH;
  const topY = groundY - h;

  // Chimney
  rect(ctx, x + 4, topY - 16, 10, 18, OUTLINE);
  rect(ctx, x + 5, topY - 15, 8, 16, '#6e6975');
  rect(ctx, x + 5, topY - 15, 3, 16, '#9690a0');
  rect(ctx, x + 3, topY - 17, 12, 3, OUTLINE);
  rect(ctx, x + 4, topY - 16, 10, 2, '#9690a0');

  // Stone wall base
  rect(ctx, x, topY, w, h, OUTLINE);
  rect(ctx, x + 1, topY + 1, w - 2, h - 2, '#5c5563');
  rect(ctx, x + 2, topY + 2, 12, h - 4, '#756d7d');
  // Timber beams
  rect(ctx, x + 1, topY + 9, w - 2, 2, '#3b2419');
  // Subtle brick marks
  rect(ctx, x + 30, topY + 14, 6, 3, '#463f4d');
  rect(ctx, x + 34, topY + 20, 6, 3, '#463f4d');

  // Roof (vibrant crimson terracotta)
  rect(ctx, x - 3, topY - 8, w + 6, 10, OUTLINE);
  rect(ctx, x - 2, topY - 7, w + 4, 8, '#b82e2a');
  rect(ctx, x - 1, topY - 7, w + 2, 3, '#e8523f');
  rect(ctx, x - 2, topY - 2, w + 4, 2, '#7d1e23');
  for (let i = 0; i < w + 2; i += 6) {
    rect(ctx, x - 1 + i, topY - 5, 1, 5, '#7d1e23');
  }

  // Glowing animated furnace opening
  const pulse = Math.sin(timeSec * 8) > 0;
  rect(ctx, x + 8, groundY - 14, 18, 14, OUTLINE);
  rect(ctx, x + 9, groundY - 13, 16, 12, '#291213');
  rect(ctx, x + 10, groundY - 10, 14, 9, pulse ? '#ff6a1a' : '#eb4e1a');
  rect(ctx, x + 12, groundY - 8, 10, 7, pulse ? '#ffd942' : '#ff9d2e');
  rect(ctx, x + 14, groundY - 6, 6, 5, '#fff9c4');

  // Anvil outside right
  const ax = x + 32;
  rect(ctx, ax, groundY - 5, 10, 5, OUTLINE);
  rect(ctx, ax + 1, groundY - 4, 8, 2, '#919db0');
  rect(ctx, ax + 2, groundY - 2, 6, 2, '#4a5366');
  rect(ctx, ax - 1, groundY - 5, 3, 2, '#cbdcf0');

  // Guild crest at level 3+
  if (lvl >= 3) {
    rect(ctx, x + 19, topY - 10, 6, 6, OUTLINE);
    rect(ctx, x + 20, topY - 9, 4, 4, '#ffd040');
    rect(ctx, x + 21, topY - 8, 2, 2, '#fff8c4');
  }
}

export function drawInnBuilding(ctx, x, groundY, lvl, timeSec) {
  const extraH = Math.min(lvl - 1, 4) * 3;
  const w = 46;
  const h = 30 + extraH;
  const topY = groundY - h;

  // Half-timbered plaster walls
  rect(ctx, x, topY, w, h, OUTLINE);
  rect(ctx, x + 1, topY + 1, w - 2, h - 2, '#ebd2a4');
  rect(ctx, x + 2, topY + 2, w - 4, 4, '#d1b07b');
  // Timber frame
  rect(ctx, x + 1, topY + 11, w - 2, 2, '#5e3520');
  rect(ctx, x + 14, topY + 1, 2, h - 2, '#5e3520');
  rect(ctx, x + 30, topY + 1, 2, h - 2, '#5e3520');

  // Pitched warm brown roof
  rect(ctx, x - 3, topY - 7, w + 6, 9, OUTLINE);
  rect(ctx, x - 2, topY - 6, w + 4, 7, '#8f4d27');
  rect(ctx, x, topY - 11, w, 6, OUTLINE);
  rect(ctx, x + 1, topY - 10, w - 2, 5, '#b86832');
  rect(ctx, x + 2, topY - 10, w - 4, 2, '#e3904b');

  // Glowing paned windows
  const glow = Math.sin(timeSec * 2.5) > -0.4 ? '#ffe066' : '#ffbd38';
  for (const wx of [x + 4, x + 34]) {
    rect(ctx, wx, topY + 4, 8, 6, OUTLINE);
    rect(ctx, wx + 1, topY + 5, 6, 4, glow);
    rect(ctx, wx + 3, topY + 5, 1, 4, '#5e3520');
    rect(ctx, wx, groundY - 14, 8, 7, OUTLINE);
    rect(ctx, wx + 1, groundY - 13, 6, 5, glow);
    rect(ctx, wx + 3, groundY - 13, 1, 5, '#5e3520');
  }

  // Door
  rect(ctx, x + 18, groundY - 14, 10, 14, OUTLINE);
  rect(ctx, x + 19, groundY - 13, 8, 13, '#6e3a20');
  rect(ctx, x + 20, groundY - 12, 6, 2, '#91522e');
  rect(ctx, x + 25, groundY - 7, 1, 1, '#ffd040');

  // Hanging inn sign
  rect(ctx, x + 43, topY + 13, 6, 2, '#5e3520');
  rect(ctx, x + 44, topY + 15, 6, 6, OUTLINE);
  rect(ctx, x + 45, topY + 16, 4, 4, '#f5c242');
}

export function drawWizardTower(ctx, x, groundY, lvl, timeSec) {
  const extraH = Math.min(lvl - 1, 7) * 5;
  const w = 30;
  const h = 44 + extraH;
  const topY = groundY - h;

  // Stone body
  rect(ctx, x, topY, w, h, OUTLINE);
  rect(ctx, x + 1, topY + 1, w - 2, h - 2, '#8087a3');
  rect(ctx, x + 2, topY + 2, 7, h - 4, '#aab4cf');
  rect(ctx, x + 22, topY + 2, 6, h - 4, '#59607a');
  // Trim band
  rect(ctx, x - 2, topY, w + 4, 4, OUTLINE);
  rect(ctx, x - 1, topY + 1, w + 2, 2, '#c5cfeb');

  // Vibrant royal blue conical pixel spire
  rect(ctx, x - 4, topY - 5, w + 8, 6, OUTLINE);
  rect(ctx, x - 3, topY - 4, w + 6, 4, '#2458bd');
  rect(ctx, x - 1, topY - 11, w + 2, 7, OUTLINE);
  rect(ctx, x, topY - 10, w, 6, '#3074de');
  rect(ctx, x + 3, topY - 17, w - 6, 7, OUTLINE);
  rect(ctx, x + 4, topY - 16, w - 8, 6, '#3e8ef0');
  rect(ctx, x + 8, topY - 22, w - 16, 6, OUTLINE);
  rect(ctx, x + 9, topY - 21, w - 18, 5, '#59afff');
  rect(ctx, x + 12, topY - 26, 6, 5, OUTLINE);
  rect(ctx, x + 13, topY - 25, 4, 4, '#f5c542');

  // Floating arcane crystal above spire
  const cy = topY - 34 + Math.round(Math.sin(timeSec * 3.8) * 2.5);
  rect(ctx, x + 12, cy, 6, 8, OUTLINE);
  rect(ctx, x + 13, cy + 1, 4, 6, '#3cd9ff');
  rect(ctx, x + 13, cy + 1, 2, 3, '#e8fdff');
  if (lvl >= 2) {
    const ox = x + 15 + Math.round(Math.cos(timeSec * 4) * 8);
    const oy = cy + 3 + Math.round(Math.sin(timeSec * 4) * 3);
    rect(ctx, ox, oy, 2, 2, '#ffe359');
  }

  // Arched glowing window
  rect(ctx, x + 11, topY + 11, 8, 12, OUTLINE);
  rect(ctx, x + 12, topY + 12, 6, 10, '#4be0ff');
  rect(ctx, x + 13, topY + 13, 2, 4, '#ebfdff');
  // Door
  rect(ctx, x + 10, groundY - 13, 10, 13, OUTLINE);
  rect(ctx, x + 11, groundY - 12, 8, 12, '#4a2b1d');
}

export function drawMarketStall(ctx, x, groundY, lvl) {
  const w = 42;
  const h = 24;
  const topY = groundY - h;

  // Support posts
  rect(ctx, x + 2, topY + 4, 4, h - 4, OUTLINE);
  rect(ctx, x + 3, topY + 5, 2, h - 5, '#8c532b');
  rect(ctx, x + w - 6, topY + 4, 4, h - 4, OUTLINE);
  rect(ctx, x + w - 5, topY + 5, 2, h - 5, '#8c532b');

  // Counter
  rect(ctx, x + 1, groundY - 10, w - 2, 10, OUTLINE);
  rect(ctx, x + 2, groundY - 9, w - 4, 8, '#a66232');
  rect(ctx, x + 2, groundY - 9, w - 4, 2, '#d98f4a');

  // Goods on counter (gold coins, emerald pot, crimson cloth)
  rect(ctx, x + 7, groundY - 14, 7, 5, OUTLINE);
  rect(ctx, x + 8, groundY - 13, 5, 3, '#ffd040');
  rect(ctx, x + 17, groundY - 15, 6, 6, OUTLINE);
  rect(ctx, x + 18, groundY - 14, 4, 4, '#44d96a');
  rect(ctx, x + 27, groundY - 14, 7, 5, OUTLINE);
  rect(ctx, x + 28, groundY - 13, 5, 3, '#3ec7ff');

  // Festive striped awning
  rect(ctx, x - 2, topY, w + 4, 9, OUTLINE);
  for (let i = 0; i < w + 2; i += 6) {
    const red = (Math.floor(i / 6) % 2) === 0;
    rect(ctx, x - 1 + i, topY + 1, Math.min(6, w + 2 - i), 6, red ? '#d9302e' : '#faf0da');
    rect(ctx, x - 1 + i, topY + 7, Math.min(6, w + 2 - i), 1, red ? '#9e1b21' : '#d6c19b');
  }

  // Upgrade banner
  if (lvl >= 2) {
    rect(ctx, x + 17, topY - 8, 8, 8, OUTLINE);
    rect(ctx, x + 18, topY - 7, 6, 6, '#f5c242');
    rect(ctx, x + 19, topY - 6, 4, 4, '#fff8c4');
  }
}

export function drawFountain(ctx, x, groundY, timeSec) {
  const drop = Math.floor(timeSec * 8) % 3;
  // Basin
  rect(ctx, x - 12, groundY - 6, 24, 7, OUTLINE);
  rect(ctx, x - 11, groundY - 5, 22, 5, '#8e96a8');
  rect(ctx, x - 10, groundY - 5, 20, 2, '#c5cfeb');
  rect(ctx, x - 9, groundY - 4, 18, 2, '#3db8ff');
  // Pedestal
  rect(ctx, x - 3, groundY - 14, 6, 10, OUTLINE);
  rect(ctx, x - 2, groundY - 13, 4, 8, '#a8b2c7');
  // Animated fountain water arcs
  rect(ctx, x - 1, groundY - 18 - (drop % 2), 2, 4, '#e6fcff');
  rect(ctx, x - 4 - drop, groundY - 14 + drop * 2, 2, 2, '#4ce0ff');
  rect(ctx, x + 3 + drop, groundY - 14 + drop * 2, 2, 2, '#4ce0ff');
}

export function drawLantern(ctx, x, groundY, timeSec) {
  const flicker = Math.sin(timeSec * 7 + x) > 0;
  rect(ctx, x - 1, groundY - 17, 2, 17, '#291f24');
  rect(ctx, x - 3, groundY - 19, 6, 5, OUTLINE);
  rect(ctx, x - 2, groundY - 18, 4, 3, flicker ? '#ffe561' : '#ffb536');
  rect(ctx, x - 1, groundY - 18, 2, 2, '#fffce0');
  // Subtle warm dithered halo
  ctx.fillStyle = 'rgba(255, 210, 74, 0.22)';
  ctx.fillRect(Math.round(x - 6), Math.round(groundY - 22), 12, 10);
}

export function drawPixelTree(ctx, x, groundY, scale = 1, leafDark = '#1d6e35', leafMid = '#32ab49', leafHi = '#6be065') {
  const s = scale;
  // Trunk
  rect(ctx, x - 3 * s, groundY - 14 * s, 6 * s, 14 * s, OUTLINE);
  rect(ctx, x - 2 * s, groundY - 13 * s, 4 * s, 13 * s, '#7d4a26');
  rect(ctx, x - 2 * s, groundY - 13 * s, 2 * s, 13 * s, '#a66838');
  // Canopy cluster (crisp layered 3-tone shading)
  rect(ctx, x - 13 * s, groundY - 26 * s, 26 * s, 15 * s, OUTLINE);
  rect(ctx, x - 9 * s, groundY - 33 * s, 18 * s, 10 * s, OUTLINE);
  rect(ctx, x - 12 * s, groundY - 25 * s, 24 * s, 13 * s, leafDark);
  rect(ctx, x - 11 * s, groundY - 25 * s, 21 * s, 9 * s, leafMid);
  rect(ctx, x - 8 * s, groundY - 32 * s, 16 * s, 10 * s, leafMid);
  rect(ctx, x - 6 * s, groundY - 31 * s, 10 * s, 5 * s, leafHi);
  rect(ctx, x - 10 * s, groundY - 23 * s, 6 * s, 3 * s, leafHi);
}

export function drawPixelPine(ctx, x, groundY, scale = 1) {
  const s = scale;
  rect(ctx, x - 2 * s, groundY - 10 * s, 5 * s, 10 * s, OUTLINE);
  rect(ctx, x - 1 * s, groundY - 9 * s, 3 * s, 9 * s, '#5c331e');
  const tiers = [
    { y: -11, w: 22, h: 9 },
    { y: -19, w: 17, h: 9 },
    { y: -27, w: 12, h: 9 },
    { y: -34, w: 7, h: 8 },
  ];
  for (const t of tiers) {
    rect(ctx, x - (t.w / 2) * s, groundY + (t.y - t.h) * s, t.w * s, t.h * s, OUTLINE);
    rect(ctx, x - (t.w / 2 - 1) * s, groundY + (t.y - t.h + 1) * s, (t.w - 2) * s, (t.h - 2) * s, '#175938');
    rect(ctx, x - (t.w / 2 - 1) * s, groundY + (t.y - t.h + 1) * s, (t.w - 3) * s, 4 * s, '#25874d');
    rect(ctx, x - (t.w / 2 - 2) * s, groundY + (t.y - t.h + 1) * s, Math.max(2, t.w / 2 - 2) * s, 2 * s, '#52cc72');
  }
}
