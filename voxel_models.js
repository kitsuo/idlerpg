// Constructeurs procéduraux de modèles voxel 3D pour Valbrume (héros, 25 monstres, familiers, village et 5 biomes).

const TIER_COLORS = [
  [0.62, 0.45, 0.29], // 0: Bois & Cuir
  [0.82, 0.50, 0.29], // 1: Cuivre
  [0.63, 0.68, 0.74], // 2: Fer
  [0.36, 0.68, 0.84], // 3: Acier Runique
  [0.74, 0.86, 0.96], // 4: Mithril
  [0.92, 0.34, 0.20], // 5: Draconium
];

const TIER_ACCENT = [
  [0.44, 0.30, 0.18],
  [0.94, 0.69, 0.40],
  [0.40, 0.44, 0.50],
  [0.52, 0.90, 1.00],
  [0.95, 0.98, 1.00],
  [1.00, 0.76, 0.24],
];

export const BIOME_PALETTES = [
  // 0: Village de Valbrume (crépuscule chaleureux)
  {
    skyTop: [0.18, 0.27, 0.44],
    skyBottom: [0.76, 0.56, 0.38],
    fog: [0.46, 0.39, 0.36],
    groundA: [0.34, 0.48, 0.27],
    groundB: [0.28, 0.41, 0.22],
    pathA: [0.56, 0.51, 0.44],
    pathB: [0.48, 0.44, 0.38],
    sunDir: [0.55, 0.82, 0.45],
    sunColor: [1.05, 0.92, 0.76],
    ambient: [0.38, 0.36, 0.42],
  },
  // 1: Prairie des Émeraudes (matin clair)
  {
    skyTop: [0.22, 0.52, 0.82],
    skyBottom: [0.78, 0.89, 0.76],
    fog: [0.64, 0.79, 0.72],
    groundA: [0.33, 0.63, 0.26],
    groundB: [0.27, 0.55, 0.21],
    pathA: [0.69, 0.58, 0.39],
    pathB: [0.61, 0.50, 0.33],
    sunDir: [0.45, 0.9, 0.35],
    sunColor: [1.08, 1.0, 0.85],
    ambient: [0.40, 0.48, 0.45],
  },
  // 2: Forêt de Sylvombre (sous-bois doré-vert)
  {
    skyTop: [0.09, 0.20, 0.18],
    skyBottom: [0.24, 0.42, 0.32],
    fog: [0.19, 0.32, 0.26],
    groundA: [0.18, 0.36, 0.20],
    groundB: [0.14, 0.29, 0.16],
    pathA: [0.38, 0.28, 0.19],
    pathB: [0.31, 0.23, 0.15],
    sunDir: [0.3, 0.88, 0.5],
    sunColor: [0.92, 0.96, 0.78],
    ambient: [0.28, 0.38, 0.32],
  },
  // 3: Mines de Fer-Rouge (ocres & braises)
  {
    skyTop: [0.15, 0.09, 0.08],
    skyBottom: [0.42, 0.22, 0.14],
    fog: [0.32, 0.18, 0.13],
    groundA: [0.34, 0.26, 0.24],
    groundB: [0.27, 0.21, 0.20],
    pathA: [0.45, 0.30, 0.22],
    pathB: [0.36, 0.23, 0.18],
    sunDir: [-0.4, 0.75, 0.55],
    sunColor: [1.10, 0.78, 0.52],
    ambient: [0.34, 0.26, 0.25],
  },
  // 4: Ruines des Brumes (bleu-ardoise mystique)
  {
    skyTop: [0.11, 0.17, 0.24],
    skyBottom: [0.36, 0.46, 0.52],
    fog: [0.30, 0.39, 0.44],
    groundA: [0.26, 0.31, 0.33],
    groundB: [0.21, 0.26, 0.28],
    pathA: [0.42, 0.46, 0.47],
    pathB: [0.35, 0.39, 0.41],
    sunDir: [0.35, 0.85, -0.3],
    sunColor: [0.82, 0.92, 1.04],
    ambient: [0.34, 0.40, 0.44],
  },
  // 5: Cratère du Dragon (basalte & lave ardente)
  {
    skyTop: [0.16, 0.06, 0.05],
    skyBottom: [0.68, 0.22, 0.09],
    fog: [0.48, 0.16, 0.08],
    groundA: [0.19, 0.14, 0.14],
    groundB: [0.14, 0.10, 0.11],
    pathA: [0.30, 0.18, 0.14],
    pathB: [0.22, 0.13, 0.11],
    sunDir: [0.2, 0.78, 0.6],
    sunColor: [1.18, 0.68, 0.40],
    ambient: [0.42, 0.24, 0.20],
  },
];

function box(list, x, y, z, sx, sy, sz, color, emissive = 0) {
  list.push({ x, y, z, sx, sy, sz, color, emissive });
}

function tierColor(t) {
  return TIER_COLORS[Math.max(0, Math.min(5, Math.round(t)))];
}

function tierAccent(t) {
  return TIER_ACCENT[Math.max(0, Math.min(5, Math.round(t)))];
}

// Reconstruit la géométrie statique d'un biome ou du village (mis en cache tant que zone/niveaux ne changent pas).
export function buildEnvironmentVoxels(zoneId, fLvl = 1, mLvl = 1, tLvl = 1, iLvl = 1) {
  const out = [];
  const pal = BIOME_PALETTES[zoneId] || BIOME_PALETTES[0];

  // Plateau voxel principal
  const half = zoneId === 0 ? 7 : 6;
  for (let gx = -half; gx <= half; gx++) {
    for (let gz = -4; gz <= 4; gz++) {
      const alt = (gx + gz) & 1;
      const isPath = zoneId === 0
        ? (Math.abs(gz) <= 1 || (Math.abs(gx) <= 1 && gz >= -3 && gz <= 3))
        : (Math.abs(gz) <= 1);
      const col = isPath
        ? (alt ? pal.pathA : pal.pathB)
        : (alt ? pal.groundA : pal.groundB);
      const h = isPath ? 0.42 : 0.46;
      box(out, gx * 1.0, -0.5 + h * 0.5, gz * 1.0, 0.99, h, 0.99, col, 0);
    }
  }
  // Socle épais sous l'île flottante pour une silhouette voxel marquée
  box(out, 0, -0.95, 0, (half * 2 + 1) * 0.98, 0.9, 8.9, zoneId === 5 ? [0.10, 0.07, 0.07] : [0.33, 0.25, 0.19], 0);
  box(out, 0, -1.55, 0, (half * 2 - 1) * 0.92, 0.55, 7.6, zoneId === 5 ? [0.08, 0.05, 0.05] : [0.24, 0.18, 0.14], 0);

  if (zoneId === 0) {
    // ── VILLAGE DE VALBRUME ──
    const stone = [0.58, 0.56, 0.52];
    const stoneDark = [0.42, 0.40, 0.37];
    const wood = [0.46, 0.29, 0.16];
    const wall = [0.85, 0.78, 0.65];

    // 1. Forge (arrière gauche) : grandit avec fLvl
    const fH = 1.6 + Math.min(fLvl, 6) * 0.18;
    box(out, -4.6, fH * 0.5, -2.5, 2.3, fH, 2.0, stoneDark, 0);
    box(out, -4.6, fH + 0.35, -2.5, 2.6, 0.5, 2.3, [0.48, 0.20, 0.16], 0);
    // Cheminée + foyer ardent
    box(out, -5.4, fH + 1.0, -3.1, 0.7, 1.5, 0.7, stone, 0);
    box(out, -4.6, 0.65, -1.48, 0.95, 0.85, 0.25, [1.0, 0.42, 0.08], 1.2);
    // Enclume
    box(out, -3.1, 0.32, -1.3, 0.55, 0.35, 0.35, [0.22, 0.24, 0.28], 0);
    box(out, -3.1, 0.55, -1.3, 0.75, 0.16, 0.32, [0.42, 0.45, 0.50], 0);
    if (fLvl >= 3) {
      box(out, -4.6, fH + 0.75, -1.5, 1.2, 0.18, 0.18, [1.0, 0.68, 0.18], 0.9);
    }

    // 2. Tour de l'Archimage (arrière centre-droit) : s'élève avec tLvl
    const tH = 2.6 + Math.min(tLvl, 8) * 0.42;
    box(out, 1.4, tH * 0.5, -3.0, 1.6, tH, 1.6, [0.64, 0.63, 0.68], 0);
    box(out, 1.4, tH + 0.28, -3.0, 1.9, 0.42, 1.9, [0.20, 0.38, 0.62], 0);
    box(out, 1.4, tH + 0.8, -3.0, 1.35, 0.65, 1.35, [0.18, 0.34, 0.58], 0);
    box(out, 1.4, tH + 1.35, -3.0, 0.75, 0.55, 0.75, [0.16, 0.30, 0.52], 0);
    // Fenêtres lumineuses
    box(out, 1.4, tH * 0.6, -2.18, 0.32, 0.55, 0.1, [0.45, 0.88, 1.0], 1.1);
    box(out, 1.4, 0.6, -2.18, 0.52, 0.95, 0.1, wood, 0);

    // 3. Grand Marché (droite avant/milieu) : auvent rayé rouge & crème
    const mW = 1.9 + Math.min(mLvl, 5) * 0.12;
    box(out, 4.7, 0.55, -2.2, mW, 1.1, 1.4, wood, 0);
    for (let s = 0; s < 5; s++) {
      const col = s % 2 === 0 ? [0.76, 0.22, 0.18] : [0.94, 0.88, 0.74];
      box(out, 3.8 + s * (mW / 4.2), 1.65, -2.1, 0.42, 0.22, 1.75, col, 0);
    }
    box(out, 3.7, 0.95, -1.45, 0.18, 1.3, 0.18, wood, 0);
    box(out, 5.6, 0.95, -1.45, 0.18, 1.3, 0.18, wood, 0);
    // Caisses & tonneaux dorés
    box(out, 4.2, 0.35, -1.0, 0.5, 0.5, 0.5, [0.68, 0.48, 0.24], 0);
    box(out, 4.9, 0.3, -1.0, 0.42, 0.42, 0.42, [0.92, 0.72, 0.22], 0.25);

    // 4. Auberge du Sanglier (arrière gauche-centre)
    const iH = 1.55 + Math.min(iLvl, 5) * 0.22;
    box(out, -1.6, iH * 0.5, -3.0, 2.2, iH, 1.7, wall, 0);
    box(out, -1.6, iH + 0.3, -3.0, 2.5, 0.48, 2.0, [0.54, 0.34, 0.18], 0);
    box(out, -1.6, iH + 0.72, -3.0, 1.9, 0.42, 1.4, [0.46, 0.28, 0.15], 0);
    // Fenêtres chaudes d'auberge
    box(out, -2.15, 0.85, -2.13, 0.42, 0.42, 0.08, [1.0, 0.80, 0.36], 0.95);
    box(out, -1.05, 0.85, -2.13, 0.42, 0.42, 0.08, [1.0, 0.80, 0.36], 0.95);
    box(out, -1.6, 0.48, -2.13, 0.46, 0.85, 0.08, wood, 0);

    // Fontaine centrale de Valbrume
    box(out, 0, 0.22, 0.0, 1.75, 0.4, 1.75, stone, 0);
    box(out, 0, 0.35, 0.0, 1.35, 0.22, 1.35, [0.22, 0.62, 0.86], 0.35);
    box(out, 0, 0.75, 0.0, 0.38, 0.9, 0.38, stoneDark, 0);

    // Arche d'aventure (sortie droite du village)
    box(out, 6.4, 1.2, -1.1, 0.55, 2.4, 0.55, stone, 0);
    box(out, 6.4, 1.2, 1.1, 0.55, 2.4, 0.55, stone, 0);
    box(out, 6.4, 2.5, 0.0, 0.62, 0.5, 2.9, stoneDark, 0);
    box(out, 6.4, 2.15, 0.0, 0.3, 0.3, 0.3, [0.98, 0.72, 0.25], 0.85);

    // Arbres & lampadaires chaleureux
    addTree(out, -6.0, 2.7, 1.1, [0.22, 0.52, 0.22]);
    addTree(out, 5.8, 2.9, 1.0, [0.24, 0.56, 0.25]);
    addTree(out, -3.5, 3.3, 0.9, [0.30, 0.58, 0.24]);
    addLantern(out, -1.9, 1.35);
    addLantern(out, 2.2, 1.35);
    addLantern(out, 4.9, 1.45);
    return out;
  }

  // ── BIOMES D'AVENTURE ──
  if (zoneId === 1) {
    // Prairie : chênes, fleurs colorées, muret de pierre
    addTree(out, -4.8, -3.0, 1.25, [0.28, 0.64, 0.24]);
    addTree(out, 4.6, -2.9, 1.15, [0.34, 0.68, 0.26]);
    addTree(out, -2.2, -3.4, 0.95, [0.26, 0.58, 0.22]);
    addTree(out, 1.8, -3.6, 1.05, [0.32, 0.62, 0.22]);
    const flowers = [
      [-4.1, 2.7, [0.98, 0.84, 0.25]],
      [-2.8, 3.1, [0.94, 0.45, 0.36]],
      [1.2, 2.8, [0.96, 0.92, 0.84]],
      [3.6, 2.5, [0.98, 0.78, 0.22]],
      [5.0, 3.2, [0.55, 0.78, 0.98]],
    ];
    for (const [fx, fz, fc] of flowers) {
      box(out, fx, 0.14, fz, 0.16, 0.24, 0.16, [0.22, 0.52, 0.18], 0);
      box(out, fx, 0.28, fz, 0.26, 0.18, 0.26, fc, 0.1);
    }
    box(out, 0.0, 0.35, -2.9, 1.6, 0.65, 0.55, [0.58, 0.56, 0.52], 0);
  } else if (zoneId === 2) {
    // Forêt de Sylvombre : pins sombres, champignons bioluminescents, rochers moussus
    for (const [tx, tz, sc] of [[-5.0, -2.7, 1.25], [-2.5, -3.4, 1.4], [0.5, -3.5, 1.15], [3.3, -3.1, 1.35], [5.2, -2.5, 1.1]]) {
      addPine(out, tx, tz, sc, [0.10, 0.32, 0.18]);
    }
    for (const [mx, mz] of [[-3.6, 2.6], [-0.4, 3.0], [2.9, 2.8], [4.6, 2.2]]) {
      box(out, mx, 0.18, mz, 0.16, 0.32, 0.16, [0.85, 0.80, 0.68], 0);
      box(out, mx, 0.38, mz, 0.38, 0.18, 0.38, [0.26, 0.88, 0.66], 0.85);
    }
    box(out, -4.4, 0.45, 2.9, 0.9, 0.8, 0.7, [0.28, 0.34, 0.30], 0);
  } else if (zoneId === 3) {
    // Mines de Fer-Rouge : arches rocheuses, filons de cuivre/mithril, lanternes, rails
    for (const [rx, rz, h] of [[-4.9, -2.9, 2.6], [-2.0, -3.4, 3.0], [2.1, -3.3, 2.9], [4.8, -2.7, 2.4]]) {
      box(out, rx, h * 0.5, rz, 1.6, h, 1.4, [0.35, 0.24, 0.20], 0);
      box(out, rx + 0.35, h * 0.45, rz + 0.72, 0.36, 0.36, 0.14, rx > 0 ? [0.68, 0.86, 0.98] : [0.92, 0.56, 0.24], 0.65);
    }
    box(out, -4.0, 0.08, -0.45, 10.0, 0.08, 0.12, [0.50, 0.52, 0.56], 0);
    box(out, -4.0, 0.08, 0.45, 10.0, 0.08, 0.12, [0.50, 0.52, 0.56], 0);
    addLantern(out, -3.4, -1.9);
    addLantern(out, 3.6, -1.9);
  } else if (zoneId === 4) {
    // Ruines des Brumes : colonnes brisées, bassins d'eau spectrale, runes
    for (const [px, pz, h] of [[-4.5, -2.8, 2.8], [-1.7, -3.2, 1.9], [1.4, -3.1, 3.2], [4.4, -2.7, 2.2]]) {
      box(out, px, h * 0.5, pz, 0.78, h, 0.78, [0.46, 0.52, 0.56], 0);
      box(out, px, 0.2, pz, 1.05, 0.3, 1.05, [0.34, 0.40, 0.44], 0);
      if (h > 2.5) {
        box(out, px, h * 0.6, pz + 0.4, 0.22, 0.42, 0.08, [0.42, 0.88, 0.95], 1.1);
      }
    }
    box(out, -3.0, 0.04, 2.9, 2.2, 0.08, 1.3, [0.22, 0.55, 0.62], 0.45);
    box(out, 3.4, 0.04, 2.9, 1.8, 0.08, 1.2, [0.22, 0.55, 0.62], 0.45);
  } else {
    // Cratère du Dragon : pics de basalte & failles de lave incandescente
    for (const [bx, bz, h] of [[-5.0, -3.0, 3.1], [-2.1, -3.4, 2.4], [1.9, -3.3, 3.4], [4.9, -2.6, 2.7]]) {
      box(out, bx, h * 0.5, bz, 1.5, h, 1.3, [0.16, 0.12, 0.13], 0);
      box(out, bx, h + 0.2, bz, 0.9, 0.4, 0.8, [0.24, 0.14, 0.12], 0);
    }
    box(out, -2.8, 0.02, 2.8, 2.8, 0.10, 1.1, [1.0, 0.34, 0.04], 1.35);
    box(out, 2.8, 0.02, 2.7, 2.4, 0.10, 1.2, [1.0, 0.42, 0.08], 1.35);
    box(out, 0.0, 0.02, -2.4, 4.2, 0.10, 0.75, [1.0, 0.28, 0.04], 1.25);
  }

  return out;
}

function addTree(out, x, z, scale, leafColor) {
  box(out, x, 0.55 * scale, z, 0.38 * scale, 1.1 * scale, 0.38 * scale, [0.42, 0.27, 0.14], 0);
  box(out, x, 1.35 * scale, z, 1.25 * scale, 0.85 * scale, 1.25 * scale, leafColor, 0);
  box(out, x, 1.95 * scale, z, 0.88 * scale, 0.55 * scale, 0.88 * scale, [leafColor[0] * 1.12, leafColor[1] * 1.12, leafColor[2] * 1.05], 0);
}

function addPine(out, x, z, scale, leafColor) {
  box(out, x, 0.55 * scale, z, 0.32 * scale, 1.1 * scale, 0.32 * scale, [0.34, 0.21, 0.12], 0);
  box(out, x, 1.15 * scale, z, 1.3 * scale, 0.55 * scale, 1.3 * scale, leafColor, 0);
  box(out, x, 1.7 * scale, z, 0.96 * scale, 0.58 * scale, 0.96 * scale, [leafColor[0] * 1.15, leafColor[1] * 1.15, leafColor[2] * 1.1], 0);
  box(out, x, 2.25 * scale, z, 0.56 * scale, 0.55 * scale, 0.56 * scale, [leafColor[0] * 1.25, leafColor[1] * 1.25, leafColor[2] * 1.2], 0);
}

function addLantern(out, x, z) {
  box(out, x, 0.65, z, 0.14, 1.3, 0.14, [0.24, 0.20, 0.18], 0);
  box(out, x, 1.35, z, 0.30, 0.30, 0.30, [1.0, 0.80, 0.32], 1.25);
  box(out, x, 1.56, z, 0.38, 0.10, 0.38, [0.22, 0.18, 0.16], 0);
}

// Héros articulé en voxels (arme, bouclier, armure et casque reflètent l'équipement réel !).
export function appendHeroVoxels(out, state, timeSec) {
  const x = state.heroX;
  const z = state.inVillage ? 1.55 + Math.sin(timeSec * 0.7) * 0.25 : 0.0;
  const walking = !state.inVillage && state.phase === 0;
  const bob = walking ? Math.abs(Math.sin(timeSec * 12)) * 0.12 : Math.sin(timeSec * 3.0) * 0.04;
  const swing = state.heroSwing; // 1 -> 0
  const cast = state.heroCast;   // 1 -> 0
  const yaw = state.inVillage ? Math.sin(timeSec * 0.5) * 0.35 : 0;

  const armorCol = tierColor(state.armorTier);
  const armorAcc = tierAccent(state.armorTier);
  const wCol = tierColor(state.weaponTier);
  const wAcc = tierAccent(state.weaponTier);
  const enh = state.weaponEnhance;
  const glow = enh >= 9 ? 1.3 : enh >= 6 ? 0.9 : enh >= 3 ? 0.5 : 0;
  const glowCol = enh >= 9 ? [1.0, 0.78, 0.22] : enh >= 6 ? [0.98, 0.45, 0.16] : [0.38, 0.88, 1.0];

  const legSwing = walking ? Math.sin(timeSec * 12) * 0.18 : 0;
  // Bottes & jambes
  box(out, x - 0.16, 0.22 + (legSwing > 0 ? legSwing * 0.3 : 0), z + legSwing, 0.24, 0.44, 0.26, [0.28, 0.22, 0.18], 0);
  box(out, x + 0.16, 0.22 + (legSwing < 0 ? -legSwing * 0.3 : 0), z - legSwing, 0.24, 0.44, 0.26, [0.28, 0.22, 0.18], 0);
  // Torse armure
  box(out, x, 0.72 + bob, z, 0.62, 0.62, 0.38, armorCol, 0);
  box(out, x, 0.74 + bob, z + 0.19, 0.36, 0.34, 0.08, armorAcc, 0);
  // Cape rouge-bordeaux
  const capeWave = Math.sin(timeSec * 5.0) * 0.06;
  box(out, x - 0.24, 0.66 + bob, z - 0.22 - capeWave, 0.46, 0.78, 0.10, [0.64, 0.16, 0.16], 0);
  // Tête
  box(out, x, 1.24 + bob, z, 0.46, 0.44, 0.44, [0.94, 0.78, 0.64], 0);
  // Yeux
  box(out, x + 0.22, 1.26 + bob, z - 0.10, 0.06, 0.08, 0.08, [0.10, 0.12, 0.16], 0);
  box(out, x + 0.22, 1.26 + bob, z + 0.10, 0.06, 0.08, 0.08, [0.10, 0.12, 0.16], 0);

  // Casque (ou chevelure si aucun casque équipé)
  if (state.helmetTierPlus > 0) {
    const hCol = tierColor(state.helmetTierPlus - 1);
    const hAcc = tierAccent(state.helmetTierPlus - 1);
    box(out, x, 1.44 + bob, z, 0.54, 0.24, 0.52, hCol, 0);
    box(out, x - 0.22, 1.30 + bob, z, 0.12, 0.30, 0.50, hCol, 0);
    box(out, x + 0.02, 1.60 + bob, z, 0.16, 0.22, 0.36, hAcc, 0);
  } else {
    box(out, x - 0.02, 1.44 + bob, z, 0.50, 0.18, 0.48, [0.36, 0.22, 0.12], 0);
  }

  // Bras gauche + Bouclier / Tome
  box(out, x - 0.04, 0.78 + bob, z - 0.36, 0.22, 0.46, 0.22, armorCol, 0);
  if (state.offhandTierPlus > 0) {
    const sCol = tierColor(state.offhandTierPlus - 1);
    const sAcc = tierAccent(state.offhandTierPlus - 1);
    box(out, x + 0.16, 0.76 + bob, z - 0.48, 0.14, 0.62, 0.52, sCol, 0);
    box(out, x + 0.24, 0.76 + bob, z - 0.48, 0.08, 0.34, 0.24, sAcc, 0.15);
  }

  // Bras droit + Arme animée
  const armLift = swing > 0 ? Math.sin(swing * Math.PI) * 0.55 : cast > 0 ? 0.42 : 0;
  const armFwd = swing > 0 ? Math.sin(swing * Math.PI) * 0.48 : 0;
  const wx = x + 0.26 + armFwd + yaw * 0.1;
  const wy = 0.80 + bob + armLift * 0.5;
  const wz = z + 0.36;
  box(out, x + 0.08 + armFwd * 0.3, 0.78 + bob + armLift * 0.25, z + 0.36, 0.22, 0.44, 0.22, armorCol, 0);

  const wk = Math.round(state.weaponKind);
  if (wk === 0) {
    // Épée
    box(out, wx + 0.08, wy + 0.02, wz, 0.12, 0.14, 0.34, [0.92, 0.72, 0.24], 0);
    box(out, wx + 0.18 + armFwd * 0.4, wy + 0.45 - swing * 0.35, wz, 0.14, 0.92, 0.14, wCol, glow * 0.6);
    if (glow > 0) box(out, wx + 0.20 + armFwd * 0.4, wy + 0.65 - swing * 0.35, wz, 0.18, 0.56, 0.18, glowCol, glow * 0.9);
  } else if (wk === 1) {
    // Hache
    box(out, wx + 0.10, wy + 0.32, wz, 0.10, 0.98, 0.10, [0.46, 0.29, 0.15], 0);
    box(out, wx + 0.32 + armFwd * 0.3, wy + 0.62 - swing * 0.35, wz, 0.42, 0.44, 0.12, wCol, glow * 0.5);
    if (glow > 0) box(out, wx + 0.46 + armFwd * 0.3, wy + 0.62 - swing * 0.35, wz, 0.12, 0.42, 0.14, glowCol, glow);
  } else if (wk === 2) {
    // Dagues doubles
    box(out, wx + 0.22, wy + 0.20, wz, 0.10, 0.56, 0.10, wCol, glow * 0.6);
    box(out, x + 0.30, 0.72 + bob, z - 0.38, 0.10, 0.52, 0.10, wAcc, glow * 0.6);
  } else if (wk === 3) {
    // Bâton arcanique avec cristal lévitant
    box(out, wx + 0.12, wy + 0.38, wz, 0.11, 1.38, 0.11, [0.48, 0.30, 0.16], 0);
    const orbColor = cast > 0 ? [1.0, 0.92, 0.45] : wAcc;
    box(out, wx + 0.12, wy + 1.18 + Math.sin(timeSec * 6) * 0.05, wz, 0.30, 0.30, 0.30, orbColor, 1.25 + cast);
  } else {
    // Marteau de guerre
    box(out, wx + 0.10, wy + 0.38, wz, 0.12, 1.08, 0.12, [0.42, 0.26, 0.14], 0);
    box(out, wx + 0.26 + armFwd * 0.35, wy + 0.80 - swing * 0.45, wz, 0.56, 0.40, 0.42, wCol, glow * 0.5);
    box(out, wx + 0.26 + armFwd * 0.35, wy + 0.80 - swing * 0.45, wz, 0.60, 0.16, 0.46, wAcc, glow * 0.8);
  }

  // Aura d'égide ou furie
  if (state.shieldPct > 0.01) {
    for (let i = 0; i < 6; i++) {
      const a = timeSec * 2.6 + (i * Math.PI * 2) / 6;
      box(out, x + Math.cos(a) * 0.92, 0.85 + Math.sin(timeSec * 3.5 + i) * 0.22, z + Math.sin(a) * 0.92, 0.20, 0.28, 0.10, [0.98, 0.82, 0.32], 1.25);
    }
  }
  if (state.furyActive) {
    box(out, x, 0.06, z, 1.15, 0.06, 1.15, [1.0, 0.34, 0.12], 1.1);
  }
}

// Familier compagnon en voxels.
export function appendPetVoxels(out, state, timeSec) {
  const pid = Math.round(state.petId);
  if (pid <= 0) return;
  const px = state.heroX - 0.95;
  const pz = state.inVillage ? 1.05 : -0.95;
  const bob = Math.sin(timeSec * 5.0) * 0.06;

  if (pid === 1) {
    // Loup de Valbrume
    box(out, px, 0.36 + bob, pz, 0.62, 0.32, 0.32, [0.58, 0.58, 0.62], 0);
    box(out, px + 0.34, 0.50 + bob, pz, 0.28, 0.26, 0.26, [0.68, 0.68, 0.72], 0);
    box(out, px + 0.30, 0.66 + bob, pz - 0.08, 0.10, 0.12, 0.08, [0.46, 0.46, 0.50], 0);
    box(out, px + 0.30, 0.66 + bob, pz + 0.08, 0.10, 0.12, 0.08, [0.46, 0.46, 0.50], 0);
    box(out, px - 0.38, 0.48 + bob, pz, 0.22, 0.14, 0.14, [0.50, 0.50, 0.54], 0);
  } else if (pid === 2) {
    // Chouette Runique flottante
    const hover = 1.45 + Math.sin(timeSec * 4.2) * 0.16;
    const flap = Math.sin(timeSec * 11) * 0.12;
    box(out, px, hover, pz, 0.36, 0.42, 0.34, [0.88, 0.85, 0.78], 0);
    box(out, px, hover + 0.02, pz + 0.28, 0.18, 0.14 + flap, 0.32, [0.42, 0.72, 0.94], 0.55);
    box(out, px, hover + 0.02, pz - 0.28, 0.18, 0.14 + flap, 0.32, [0.42, 0.72, 0.94], 0.55);
    box(out, px + 0.19, hover + 0.08, pz - 0.08, 0.06, 0.08, 0.08, [1.0, 0.86, 0.28], 1.2);
    box(out, px + 0.19, hover + 0.08, pz + 0.08, 0.06, 0.08, 0.08, [1.0, 0.86, 0.28], 1.2);
  } else if (pid === 3) {
    // Mini-Golem de Cristal
    box(out, px, 0.48 + bob, pz, 0.52, 0.58, 0.48, [0.48, 0.56, 0.64], 0);
    box(out, px, 0.82 + bob, pz, 0.34, 0.24, 0.32, [0.58, 0.68, 0.78], 0);
    box(out, px + 0.22, 0.54 + bob, pz, 0.16, 0.22, 0.22, [0.35, 0.92, 1.0], 1.2);
  } else {
    // Dragonneau de Braise
    const hover = 1.38 + Math.sin(timeSec * 4.8) * 0.18;
    const flap = Math.sin(timeSec * 13) * 0.16;
    box(out, px, hover, pz, 0.52, 0.34, 0.34, [0.88, 0.28, 0.16], 0.25);
    box(out, px + 0.30, hover + 0.14, pz, 0.28, 0.26, 0.28, [0.96, 0.38, 0.18], 0.3);
    box(out, px, hover + 0.22 + flap, pz - 0.34, 0.38, 0.10, 0.46, [1.0, 0.66, 0.18], 0.6);
    box(out, px, hover + 0.22 + flap, pz + 0.34, 0.38, 0.10, 0.46, [1.0, 0.66, 0.18], 0.6);
  }
}

// 25 monstres & boss en voxels avec silhouettes bien distinctes.
export function appendMonsterVoxels(out, state, timeSec) {
  if (!state.monsterAlive) return;
  const id = Math.round(state.monsterId);
  const boss = state.monsterIsBoss;
  const mx = boss ? 1.85 : 1.65;
  const mz = 0;
  const scale = boss ? 1.48 : 1.0;
  const flash = state.monsterHitFlash > 0.15;
  const bob = Math.abs(Math.sin(timeSec * (boss ? 2.6 : 4.2))) * 0.14 * scale;
  const stunTilt = state.monsterStun ? Math.sin(timeSec * 28) * 0.08 : 0;

  const paint = (c) => (flash ? [1.0, 0.96, 0.88] : state.monsterSlow ? [c[0] * 0.65, c[1] * 0.85, Math.min(1, c[2] * 1.35 + 0.2)] : c);
  const em = flash ? 0.95 : 0;
  const b = (dx, dy, dz, sx, sy, sz, c, e = 0) => {
    box(out, mx + dx * scale + stunTilt, dy * scale + bob, mz + dz * scale, sx * scale, sy * scale, sz * scale, paint(c), Math.max(em, e));
  };

  if (id === 0) {
    // Slime d'Émeraude
    b(0, 0.42, 0, 0.95, 0.72 + Math.sin(timeSec * 6) * 0.1, 0.95, [0.22, 0.82, 0.42], 0.25);
    b(0, 0.78, 0, 0.68, 0.24, 0.68, [0.46, 0.96, 0.58], 0.35);
    b(-0.46, 0.45, -0.18, 0.10, 0.16, 0.16, [0.06, 0.12, 0.08], 0);
    b(-0.46, 0.45, 0.18, 0.10, 0.16, 0.16, [0.06, 0.12, 0.08], 0);
  } else if (id === 1) {
    // Loup Gris
    b(0, 0.52, 0, 1.15, 0.48, 0.52, [0.44, 0.46, 0.50]);
    b(-0.58, 0.72, 0, 0.46, 0.40, 0.42, [0.54, 0.56, 0.60]);
    b(-0.62, 0.96, -0.14, 0.16, 0.18, 0.12, [0.36, 0.36, 0.40]);
    b(-0.62, 0.96, 0.14, 0.16, 0.18, 0.12, [0.36, 0.36, 0.40]);
    b(-0.80, 0.72, -0.12, 0.08, 0.08, 0.08, [1.0, 0.24, 0.18], 1.1);
    b(-0.80, 0.72, 0.12, 0.08, 0.08, 0.08, [1.0, 0.24, 0.18], 1.1);
    b(-0.36, 0.18, -0.18, 0.20, 0.36, 0.20, [0.36, 0.38, 0.42]);
    b(0.36, 0.18, 0.18, 0.20, 0.36, 0.20, [0.36, 0.38, 0.42]);
  } else if (id === 2 || id === 4) {
    // Gobelin / Roi Gobelin Grok
    const skin = id === 4 ? [0.24, 0.56, 0.20] : [0.36, 0.68, 0.24];
    b(0, 0.55, 0, 0.66, 0.68, 0.52, [0.46, 0.30, 0.18]);
    b(0, 1.12, 0, 0.58, 0.48, 0.56, skin);
    b(-0.08, 1.24, -0.34, 0.16, 0.16, 0.22, skin);
    b(-0.08, 1.24, 0.34, 0.16, 0.16, 0.22, skin);
    b(-0.28, 1.14, -0.12, 0.08, 0.10, 0.10, [1.0, 0.78, 0.16], 1.0);
    b(-0.28, 1.14, 0.12, 0.08, 0.10, 0.10, [1.0, 0.78, 0.16], 1.0);
    b(-0.46, 0.78, -0.38, 0.22, 0.76, 0.22, id === 4 ? [0.85, 0.68, 0.22] : [0.58, 0.60, 0.66]);
    if (id === 4) {
      b(0, 1.46, 0, 0.62, 0.24, 0.60, [0.98, 0.78, 0.18], 0.5);
      b(-0.18, 1.66, 0, 0.18, 0.22, 0.18, [0.98, 0.20, 0.18], 0.9);
    }
  } else if (id === 3 || id === 7) {
    // Sanglier / Sanglier Runique
    const fur = id === 7 ? [0.34, 0.44, 0.58] : [0.46, 0.28, 0.18];
    b(0, 0.56, 0, 1.20, 0.66, 0.72, fur);
    b(-0.62, 0.54, 0, 0.36, 0.36, 0.42, [0.68, 0.48, 0.38]);
    b(-0.78, 0.48, -0.22, 0.22, 0.14, 0.12, [0.96, 0.92, 0.80]);
    b(-0.78, 0.48, 0.22, 0.22, 0.14, 0.12, [0.96, 0.92, 0.80]);
    if (id === 7) b(0, 0.92, 0, 0.65, 0.16, 0.24, [0.38, 0.88, 1.0], 1.2);
  } else if (id === 5 || id === 9) {
    // Araignée / Reine Arachné
    const shell = id === 9 ? [0.22, 0.12, 0.26] : [0.18, 0.18, 0.22];
    b(0.28, 0.56, 0, 0.88, 0.68, 0.84, shell);
    b(-0.34, 0.46, 0, 0.52, 0.44, 0.52, shell);
    b(-0.58, 0.52, -0.14, 0.10, 0.10, 0.10, [0.32, 0.98, 0.36], 1.2);
    b(-0.58, 0.52, 0.14, 0.10, 0.10, 0.10, [0.32, 0.98, 0.36], 1.2);
    for (let l = -1; l <= 1; l++) {
      b(l * 0.28, 0.28, -0.68, 0.14, 0.52, 0.42, [0.26, 0.20, 0.26]);
      b(l * 0.28, 0.28, 0.68, 0.14, 0.52, 0.42, [0.26, 0.20, 0.26]);
    }
    if (id === 9) b(0.28, 0.96, 0, 0.44, 0.22, 0.44, [0.95, 0.78, 0.24], 0.5);
  } else if (id === 8) {
    // Tréant Corrompu
    b(0, 0.86, 0, 0.78, 1.38, 0.68, [0.36, 0.24, 0.14]);
    b(0, 1.66, 0, 1.28, 0.78, 1.18, [0.18, 0.46, 0.22]);
    b(-0.40, 1.05, -0.16, 0.08, 0.14, 0.14, [1.0, 0.56, 0.14], 1.1);
    b(-0.40, 1.05, 0.16, 0.08, 0.14, 0.14, [1.0, 0.56, 0.14], 1.1);
  } else if (id === 12 || id === 14) {
    // Golem de Pierre / Colosse d'Obsidienne
    const rock = id === 14 ? [0.16, 0.14, 0.20] : [0.52, 0.50, 0.48];
    const core = id === 14 ? [1.0, 0.36, 0.10] : [0.96, 0.68, 0.20];
    b(0, 0.92, 0, 1.12, 1.22, 0.92, rock);
    b(0, 1.66, 0, 0.64, 0.48, 0.62, rock);
    b(-0.56, 0.96, 0, 0.12, 0.42, 0.42, core, 1.25);
    b(-0.08, 0.92, -0.68, 0.42, 0.96, 0.38, rock);
    b(-0.08, 0.92, 0.68, 0.42, 0.96, 0.38, rock);
  } else if (id === 19 || id === 16 || id === 17) {
    // Spectre Lunaire / Nécromancien / Liche Souveraine
    const cloak = id === 16 ? [0.36, 0.58, 0.72] : id === 19 ? [0.18, 0.20, 0.30] : [0.24, 0.22, 0.28];
    const glowC = id === 19 ? [0.26, 0.94, 0.86] : [0.48, 0.86, 1.0];
    b(0, 0.92 + Math.sin(timeSec * 3.8) * 0.12, 0, 0.72, 1.28, 0.66, cloak, 0.2);
    b(0, 1.68 + Math.sin(timeSec * 3.8) * 0.12, 0, 0.48, 0.48, 0.48, [0.90, 0.88, 0.80]);
    b(-0.26, 1.72 + Math.sin(timeSec * 3.8) * 0.12, -0.11, 0.08, 0.10, 0.10, glowC, 1.4);
    b(-0.26, 1.72 + Math.sin(timeSec * 3.8) * 0.12, 0.11, 0.08, 0.10, 0.10, glowC, 1.4);
    if (id === 19) b(0, 2.02 + Math.sin(timeSec * 3.8) * 0.12, 0, 0.56, 0.28, 0.56, [0.96, 0.78, 0.22], 0.8);
  } else if (id === 20 || id === 24) {
    // Drake de Braise / Dragon Ancien Ignis-Rex
    const scales = id === 24 ? [0.68, 0.14, 0.12] : [0.82, 0.28, 0.14];
    const belly = [0.96, 0.68, 0.24];
    const wingFlap = Math.sin(timeSec * 6.5) * 0.25;
    b(0.18, 0.82, 0, 1.38, 0.78, 0.82, scales, 0.2);
    b(0.16, 0.56, 0, 1.12, 0.34, 0.66, belly, 0.25);
    // Cou & gueule
    b(-0.62, 1.34, 0, 0.58, 0.56, 0.52, scales, 0.25);
    b(-0.98, 1.24, 0, 0.52, 0.28, 0.38, scales);
    b(-0.74, 1.48, -0.16, 0.10, 0.10, 0.10, [1.0, 0.90, 0.22], 1.4);
    b(-0.74, 1.48, 0.16, 0.10, 0.10, 0.10, [1.0, 0.90, 0.22], 1.4);
    // Ailes monumentales
    b(0.12, 1.42 + wingFlap, -0.92, 0.96, 0.16, 1.18, scales, 0.35);
    b(0.12, 1.42 + wingFlap, 0.92, 0.96, 0.16, 1.18, scales, 0.35);
    // Queue & cornes
    b(1.06, 0.66, 0, 0.78, 0.32, 0.34, scales);
    b(-0.46, 1.78, -0.22, 0.24, 0.40, 0.14, [0.95, 0.88, 0.72]);
    b(-0.46, 1.78, 0.22, 0.24, 0.40, 0.14, [0.95, 0.88, 0.72]);
  } else {
    // Humanoïdes guerriers / Squelettes / Magma / Chevaliers
    const paletteMap = {
      6: [0.46, 0.30, 0.22],  // Bandit
      10: [0.76, 0.42, 0.22], // Kobold
      11: [0.72, 0.74, 0.78], // Squelette de Fer
      13: [0.88, 0.32, 0.14], // Chauve-Souris de Braise
      15: [0.34, 0.46, 0.32], // Goule
      18: [0.32, 0.34, 0.44], // Chevalier Maudit
      21: [0.98, 0.38, 0.08], // Élémentaire Magma
      22: [0.68, 0.18, 0.16], // Chevalier Draconique
      23: [0.38, 0.28, 0.26], // Gardien de Cendre
    };
    const bodyCol = paletteMap[id] || [0.55, 0.48, 0.44];
    b(0, 0.68, 0, 0.74, 0.88, 0.56, bodyCol, id === 21 ? 0.9 : 0);
    b(0, 1.32, 0, 0.52, 0.48, 0.50, id === 11 ? [0.90, 0.88, 0.82] : bodyCol, id === 21 ? 1.1 : 0);
    b(-0.26, 1.34, -0.12, 0.08, 0.09, 0.09, [1.0, 0.36, 0.14], 1.25);
    b(-0.26, 1.34, 0.12, 0.08, 0.09, 0.09, [1.0, 0.36, 0.14], 1.25);
    b(-0.42, 0.84, -0.40, 0.20, 0.78, 0.18, [0.76, 0.78, 0.84]);
  }

  // Indicateurs visuels d'altération (Brûlure / Givre)
  if (state.monsterBurn) {
    for (let i = 0; i < 4; i++) {
      const a = timeSec * 7 + i * 1.57;
      box(out, mx + Math.cos(a) * 0.65 * scale, 0.65 + ((timeSec * 2 + i * 0.3) % 1.0) * 1.0, mz + Math.sin(a) * 0.65 * scale, 0.16, 0.22, 0.16, [1.0, 0.44, 0.08], 1.35);
    }
  }
  if (state.monsterSlow) {
    box(out, mx, 0.08, mz, 1.25 * scale, 0.12, 1.25 * scale, [0.46, 0.88, 1.0], 0.9);
  }
}
