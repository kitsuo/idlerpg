// Vibrant 2D pixel-art Canvas renderer on a strict virtual pixel grid with Bayer-dithered skies,
// parallax depth, Valbrume living village, 5 richly themed biomes, loot physics, and 10 spectacular spells.

import {
  OUTLINE,
  getHeroSprites,
  getWeaponSprite,
  getPetSprite,
  getMonsterSprite,
  drawForgeBuilding,
  drawInnBuilding,
  drawWizardTower,
  drawMarketStall,
  drawFountain,
  drawLantern,
  drawPixelTree,
  drawPixelPine,
} from './pixel_sprites.js';

// Vibrant hue-shifted medieval-fantasy palettes (sky bands + parallax + rich textured ground)
const BIOMES = [
  // 0: Village de Valbrume (vibrant golden-hour azure → warm amber sunset)
  {
    sky: ['#2666b8', '#4298db', '#8bd1f2', '#f7cf86'],
    cloud: '#fff5de',
    cloudShade: '#f2c896',
    hillFar: '#4c75a8',
    hillNear: '#3b8c52',
    grassTop: '#64d154',
    grassMid: '#3eab44',
    grassDeep: '#247338',
    pathTop: '#c4b8c9',
    pathMid: '#9a90a6',
    pathDark: '#695f75',
    ambient: 'firefly',
  },
  // 1: Prairie des Émeraudes (vivid sunny storybook morning)
  {
    sky: ['#1e78d6', '#3ca8f0', '#87dcff', '#dcf7ff'],
    cloud: '#ffffff',
    cloudShade: '#bce3fa',
    hillFar: '#4998bd',
    hillNear: '#45b557',
    grassTop: '#7be359',
    grassMid: '#43bf49',
    grassDeep: '#228538',
    pathTop: '#f0cb84',
    pathMid: '#cf9b57',
    pathDark: '#996436',
    ambient: 'petal',
  },
  // 2: Forêt de Sylvombre (emerald canopy, bright sunbeams & glowing mushrooms)
  {
    sky: ['#0f403d', '#1c6b57', '#38a173', '#8be0a2'],
    cloud: '#a8f0bd',
    cloudShade: '#42a375',
    hillFar: '#165245',
    hillNear: '#1d7548',
    grassTop: '#4fd66e',
    grassMid: '#24944d',
    grassDeep: '#125435',
    pathTop: '#a6794b',
    pathMid: '#7d5232',
    pathDark: '#4f2f20',
    ambient: 'spore',
  },
  // 3: Mines de Fer-Rouge (warm ochre canyon glow, ore veins & embers)
  {
    sky: ['#381c2b', '#6b2c2e', '#ad4c2f', '#eb8d44'],
    cloud: '#f5a962',
    cloudShade: '#a64d32',
    hillFar: '#4f242c',
    hillNear: '#7a3b2e',
    grassTop: '#9e5d40',
    grassMid: '#6e3e33',
    grassDeep: '#3d2224',
    pathTop: '#c4814d',
    pathMid: '#8a5233',
    pathDark: '#522c21',
    ambient: 'ember',
  },
  // 4: Ruines des Brumes (luminous moonlit teal & gothic silhouettes)
  {
    sky: ['#162647', '#244675', '#3e7da3', '#7cc9d4'],
    cloud: '#b8e8eb',
    cloudShade: '#5d9fb0',
    hillFar: '#213a5e',
    hillNear: '#2d5773',
    grassTop: '#59a69f',
    grassMid: '#3a757a',
    grassDeep: '#204452',
    pathTop: '#9eb6bf',
    pathMid: '#6e8694',
    pathDark: '#445869',
    ambient: 'mist',
  },
  // 5: Cratère du Dragon (dramatic crimson-gold volcanic caldera)
  {
    sky: ['#2b0d1f', '#6b1627', '#bd3324', '#ff8c2e'],
    cloud: '#ffaa47',
    cloudShade: '#9e2b22',
    hillFar: '#3d1624',
    hillNear: '#5c2024',
    grassTop: '#753430',
    grassMid: '#472124',
    grassDeep: '#261318',
    pathTop: '#9c422c',
    pathMid: '#662823',
    pathDark: '#361419',
    ambient: 'ember',
  },
];

// Vibrant indigo-crimson Faille des Anciens (Infinite Rift) biome palette
const RIFT_BIOME = {
  sky: ['#140926', '#2e104d', '#6e1d5c', '#c9385f'],
  cloud: '#ff7fb8',
  cloudShade: '#692161',
  hillFar: '#28103d',
  hillNear: '#421754',
  grassTop: '#9c40ff',
  grassMid: '#481b66',
  grassDeep: '#1d0b2b',
  pathTop: '#d15cff',
  pathMid: '#6d2a8a',
  pathDark: '#2e1142',
  ambient: 'rift',
};

// 4x4 Bayer threshold matrix (values 0..15) for crisp retro sky dithering
const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

function drawPixelCircle(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  const ri = Math.round(r);
  const r2 = ri * ri;
  for (let dy = -ri; dy <= ri; dy++) {
    const span = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
    ctx.fillRect(rx - span, ry + dy, span * 2 + 1, 1);
  }
}

function drawPixelRing(ctx, cx, cy, r, thick, color) {
  ctx.fillStyle = color;
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  const outer = Math.round(r);
  const inner = Math.max(0, outer - thick);
  const o2 = outer * outer;
  const i2 = inner * inner;
  for (let dy = -outer; dy <= outer; dy++) {
    const y2 = dy * dy;
    const ox = Math.floor(Math.sqrt(Math.max(0, o2 - y2)));
    if (y2 >= i2) {
      ctx.fillRect(rx - ox, ry + dy, ox * 2 + 1, 1);
    } else {
      const ix = Math.floor(Math.sqrt(Math.max(0, i2 - y2)));
      ctx.fillRect(rx - ox, ry + dy, Math.max(1, ox - ix), 1);
      ctx.fillRect(rx + ix + 1, ry + dy, Math.max(1, ox - ix), 1);
    }
  }
}

function drawEllipseShadow(ctx, cx, cy, rx, ry) {
  ctx.fillStyle = 'rgba(20, 12, 22, 0.38)';
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / Math.max(1, ry * ry))));
    ctx.fillRect(icx - w, icy + dy, w * 2, 1);
  }
}

function drawDitheredSky(ctx, vw, groundY, bands) {
  const n = bands.length;
  const bandH = groundY / n;
  for (let y = 0; y < groundY; y++) {
    const f = y / Math.max(1, bandH);
    const idx = Math.min(n - 1, Math.floor(f));
    const next = Math.min(n - 1, idx + 1);
    const local = f - idx;
    ctx.fillStyle = bands[idx];
    ctx.fillRect(0, y, vw, 1);
    // Dither lower 45% of each band into the next color
    if (next !== idx && local > 0.52) {
      const amt = Math.min(1, (local - 0.52) / 0.48) * 16;
      ctx.fillStyle = bands[next];
      const by = (y & 3) * 4;
      for (let x = 0; x < vw; x++) {
        if (BAYER4[by + (x & 3)] < amt) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

function drawCloud(ctx, x, y, w, cMain, cShade) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  ctx.fillStyle = cShade;
  ctx.fillRect(ix + 1, iy + 5, w - 2, 4);
  ctx.fillStyle = cMain;
  ctx.fillRect(ix, iy + 3, w, 4);
  ctx.fillRect(ix + 4, iy, w - 8, 4);
  ctx.fillRect(ix + 8, iy - 2, Math.max(4, w - 16), 3);
}

export function createPixelRenderer(canvas, floatLayer, onTapScene) {
  const ctx = canvas.getContext('2d');
  // Internal pixel-art offscreen surface
  const buf = document.createElement('canvas');
  buf.width = 256;
  buf.height = 180;
  const bctx = buf.getContext('2d');

  let parallax = 0;
  let dragStart = null;
  let dragMoved = false;

  const particles = [];
  const ambient = [];
  const activeSpells = [];
  const slashArcs = [];
  const coins = [];
  let skyDarken = 0;
  let screenFlash = 0;
  let screenFlashColor = '#fff6cc';

  // Touch drag for subtle parallax & tap for attack / venture out
  canvas.addEventListener('pointerdown', (ev) => {
    dragStart = { x: ev.clientX, p: parallax };
    dragMoved = false;
  });
  window.addEventListener('pointermove', (ev) => {
    if (!dragStart) return;
    const dx = ev.clientX - dragStart.x;
    if (Math.abs(dx) > 6) dragMoved = true;
    parallax = Math.max(-22, Math.min(22, dragStart.p + dx * 0.08));
  });
  window.addEventListener('pointerup', () => {
    if (dragStart && !dragMoved && onTapScene) onTapScene();
    dragStart = null;
  });

  function spawnParticle(x, y, vx, vy, size, color, life, grav = 75) {
    if (particles.length > 260) particles.shift();
    particles.push({ x, y, vx, vy, size, color, life, maxLife: life, grav });
  }

  function spawnBurst(x, y, count, colors, speed = 42, size = 2, grav = 68) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.75) * speed;
      const col = colors[i % colors.length];
      spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 16, size, col, 0.35 + Math.random() * 0.45, grav);
    }
  }

  function spawnCoins(x, groundY, count) {
    for (let i = 0; i < count; i++) {
      if (coins.length > 24) coins.shift();
      coins.push({
        x: x + (Math.random() * 14 - 7),
        y: groundY - 12,
        vx: (Math.random() - 0.5) * 56,
        vy: -50 - Math.random() * 38,
        groundY: groundY + Math.random() * 8 - 2,
        life: 1.15 + Math.random() * 0.35,
        gem: i % 3 === 0,
        col: i % 2 === 0 ? '#4cd8ff' : '#4dff77',
      });
    }
  }

  function spawnFloatingText(text, kind = 'hit', xPct = 66, yPct = 40) {
    if (!floatLayer) return;
    const el = document.createElement('div');
    el.className = `float-text float-${kind}`;
    el.textContent = text;
    el.style.left = `${xPct + (Math.random() * 10 - 5)}%`;
    el.style.top = `${yPct + (Math.random() * 8 - 4)}%`;
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 920);
  }

  function currentAnchors() {
    const vw = buf.width;
    const vh = buf.height;
    const groundY = Math.round(vh * 0.55);
    return {
      vw,
      vh,
      groundY,
      heroX: Math.round(vw * 0.28),
      monsterX: Math.round(vw * 0.70),
      petX: Math.round(vw * 0.14),
    };
  }

  function triggerSpellVfx(spellId) {
    const { heroX, monsterX, groundY } = currentAnchors();
    activeSpells.push({
      id: spellId,
      t: 0,
      dur: spellId >= 7 ? 1.75 : spellId >= 5 ? 1.05 : 0.75,
      hx: heroX + 8,
      tx: monsterX,
      gy: groundY,
    });
    if (spellId === 7 || spellId === 9) skyDarken = Math.min(1, skyDarken + 0.85);
    if (spellId === 8) skyDarken = Math.min(1, skyDarken + 0.52);
    if (spellId === 5) { screenFlash = 0.45; screenFlashColor = '#d4f7ff'; }
    if (spellId === 8) { screenFlash = 0.4; screenFlashColor = '#fff7bf'; }
    if (spellId === 9) { screenFlash = 0.7; screenFlashColor = '#ffffff'; }
    if (spellId === 0) spawnBurst(monsterX, groundY - 18, 12, ['#4ce0ff', '#ffffff', '#ffe359'], 46, 2, 32);
    if (spellId === 1) spawnBurst(heroX, groundY - 18, 14, ['#45f070', '#d4ffde', '#ffe359'], 30, 2, -26);
    if (spellId === 2) spawnBurst(monsterX, groundY - 18, 22, ['#ff571c', '#ff9e24', '#fff08a'], 60, 3, 28);
    if (spellId === 3) spawnBurst(monsterX, groundY - 18, 18, ['#4cd8ff', '#dcf9ff', '#2e7ae8'], 54, 2, 42);
    if (spellId === 5) spawnBurst(monsterX, groundY - 14, 24, ['#ffffff', '#4ce0ff', '#ffe359'], 64, 2, 24);
    if (spellId === 7) spawnBurst(monsterX, groundY - 8, 36, ['#ff471a', '#ff9e24', '#ffe359', '#6e302c'], 76, 3, 55);
    if (spellId === 8) spawnBurst(monsterX, groundY - 22, 30, ['#ffe359', '#ffffff', '#ffad2e'], 66, 2, -16);
    if (spellId === 9) spawnBurst(monsterX, groundY - 22, 46, ['#ffffff', '#ffe359', '#4ce0ff', '#ff7b29'], 92, 3, 10);
  }

  function handleFxEvent(ev) {
    if (!ev) return;
    const { heroX, monsterX, groundY } = currentAnchors();
    switch (ev.kind) {
      case 1: // HIT
        slashArcs.push({ x: monsterX - 4, y: groundY - 18, t: 0, dur: 0.2, crit: false });
        spawnBurst(monsterX - 4, groundY - 18, 7, ['#ffffff', '#ffe69e', '#ffbd4a'], 40, 2, 55);
        spawnFloatingText(`-${ev.value}`, 'hit', 68, 48);
        break;
      case 2: // CRIT
        slashArcs.push({ x: monsterX - 4, y: groundY - 20, t: 0, dur: 0.28, crit: true });
        spawnBurst(monsterX, groundY - 20, 14, ['#ffe359', '#ff9429', '#ffffff'], 58, 3, 48);
        spawnFloatingText(`${ev.value}!`, 'crit', 68, 42);
        break;
      case 3: // MONSTER_HIT
        spawnBurst(heroX, groundY - 18, 7, ['#ff5c52', '#ffada6', '#ffffff'], 34, 2, 55);
        spawnFloatingText(`-${ev.value}`, 'hurt', 29, 48);
        break;
      case 4: // KILL
        spawnBurst(monsterX, groundY - 16, ev.crit ? 34 : 18, ['#ffe359', '#ff9924', '#ffffff'], ev.crit ? 72 : 48, 3, 62);
        spawnCoins(monsterX, groundY, ev.crit ? 9 : 4);
        spawnFloatingText(ev.label || `+${ev.value} Or`, 'gold', 68, 38);
        break;
      case 5: // LOOT
        spawnBurst(monsterX, groundY - 18, 14, ['#4ce0ff', '#ffffff', '#ffe359'], 46, 2, 42);
        if (ev.label) spawnFloatingText(ev.label, 'loot', 50, 32);
        break;
      case 6: // SPELL
        triggerSpellVfx(ev.spell_id);
        if (ev.value > 0 && ev.spell_id !== 1 && ev.spell_id !== 4) {
          spawnFloatingText(`${ev.value}`, 'spell', 68, 38);
        }
        break;
      case 7: // HEAL
        spawnBurst(heroX, groundY - 16, 12, ['#45f070', '#d4ffde'], 28, 2, -28);
        spawnFloatingText(ev.label || `+${ev.value} PV`, 'heal', 29, 42);
        break;
      case 8: // LEVEL_UP
        screenFlash = 0.35;
        screenFlashColor = '#fff0a6';
        spawnBurst(heroX, groundY - 20, 30, ['#ffe359', '#ffffff', '#ff9e24'], 58, 2, -20);
        spawnFloatingText(ev.label || 'Niveau supérieur !', 'gold', 50, 30);
        break;
      case 9: // CRAFT
        spawnBurst(Math.round(buf.width * 0.16), groundY - 16, 18, ['#ff8f2e', '#ffe359', '#ffffff'], 46, 2, 48);
        if (ev.label) spawnFloatingText(ev.label, 'loot', 50, 32);
        break;
      case 10: // SELL
        spawnCoins(Math.round(buf.width * 0.82), groundY, 6);
        if (ev.label) spawnFloatingText(ev.label, 'gold', 52, 32);
        break;
      case 11: // UPGRADE
        spawnBurst(Math.round(buf.width * 0.5), groundY - 28, 22, ['#ffe359', '#4ce0ff', '#ffffff'], 50, 2, 26);
        if (ev.label) spawnFloatingText(ev.label, 'gold', 50, 30);
        break;
      case 13: // BOSS_SPAWN
        screenFlash = 0.38;
        screenFlashColor = '#ff7b54';
        spawnBurst(monsterX, groundY - 22, 32, ['#ff3b2f', '#ff9e24', '#ffe359'], 68, 3, 28);
        spawnFloatingText(`BOSS : ${ev.label}`, 'crit', 50, 28);
        break;
      case 15: // PET_HIT
        spawnFloatingText(`-${ev.value}`, 'pet', 60, 54);
        break;
      case 18: // ASCEND
        skyDarken = 0.85;
        screenFlash = 0.65;
        screenFlashColor = '#fff6bd';
        spawnBurst(Math.round(buf.width * 0.5), groundY - 24, 52, ['#ffe359', '#4ce0ff', '#ffffff'], 78, 3, 10);
        spawnFloatingText(ev.label || 'Ascension !', 'gold', 50, 30);
        break;
      case 19: // TOAST
        if (ev.label) spawnFloatingText(ev.label, 'loot', 50, 30);
        break;
      case 20: // DODGE
        spawnBurst(heroX, groundY - 16, 8, ['#b8f5ff', '#ffffff'], 36, 2, 10);
        spawnFloatingText(ev.label || 'Esquive !', 'dodge', 29, 38);
        break;
      case 21: // REACTION
        screenFlash = 0.28;
        screenFlashColor = '#ffd45e';
        spawnBurst(monsterX, groundY - 20, 26, ['#ff7b24', '#4ce0ff', '#ffe359', '#ffffff'], 68, 3, 24);
        spawnFloatingText(ev.label || 'RÉACTION !', 'reaction', 58, 36);
        break;
      case 22: // COUNTER
        screenFlash = 0.35;
        screenFlashColor = '#ffe994';
        spawnBurst(monsterX, groundY - 22, 28, ['#ffe359', '#ffffff', '#ff5733'], 74, 3, 20);
        spawnFloatingText(ev.label || 'CONTRÉ !', 'counter', 52, 36);
        break;
      case 23: // ECHO
        spawnBurst(monsterX, groundY - 18, 16, ['#c46bff', '#4ce0ff', '#ffffff'], 52, 2, 16);
        spawnFloatingText(ev.label || 'ÉCHO !', 'echo', 66, 38);
        break;
      case 24: // ELITE_SPAWN
        spawnBurst(monsterX, groundY - 20, 22, ev.color_id === 2 ? ['#ffe047', '#ffffff', '#ff9e24'] : ['#ff4d6d', '#ffe047', '#ffffff'], 56, 2, 32);
        if (ev.label) spawnFloatingText(ev.label, ev.color_id === 2 ? 'gold' : 'crit', 52, 38);
        break;
      case 25: // MASTERWORK
        screenFlash = 0.4;
        screenFlashColor = '#fff0a8';
        spawnBurst(Math.round(buf.width * 0.2), groundY - 18, 32, ['#ffe047', '#ffffff', '#ff7b24', '#4ce0ff'], 64, 3, 28);
        if (ev.label) spawnFloatingText(ev.label, 'reaction', 50, 36);
        break;
      case 26: // ACHIEVEMENT
        screenFlash = 0.32;
        screenFlashColor = '#fff2a6';
        spawnBurst(Math.round(buf.width * 0.5), groundY - 30, 34, ['#ffe359', '#4ce0ff', '#ffffff'], 62, 2, 18);
        if (ev.label) spawnFloatingText(ev.label, 'gold', 50, 34);
        break;
      default:
        break;
    }
  }

  function resizeVirtualAndDisplay() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const dw = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const dh = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== dw || canvas.height !== dh) {
      canvas.width = dw;
      canvas.height = dh;
    }
    const aspect = dw / Math.max(1, dh);
    let vw, vh;
    if (aspect >= 256 / 180) {
      vh = 180;
      vw = Math.max(256, Math.min(340, Math.round(180 * aspect)));
    } else {
      vw = 256;
      vh = Math.max(180, Math.min(236, Math.round(256 / Math.max(0.5, aspect))));
    }
    if (buf.width !== vw || buf.height !== vh) {
      buf.width = vw;
      buf.height = vh;
    }
  }

  function updateAmbient(type, vw, vh, groundY, dt, timeSec) {
    if (ambient.length < 18 && Math.random() < 0.25) {
      ambient.push({
        x: Math.random() * vw,
        y: type === 'ember' ? vh - 10 : Math.random() * groundY,
        vx: type === 'petal' || type === 'mist' ? 8 + Math.random() * 12 : (Math.random() - 0.5) * 8,
        vy: type === 'ember' ? -14 - Math.random() * 16 : type === 'petal' ? 10 + Math.random() * 8 : (Math.random() - 0.5) * 6,
        phase: Math.random() * 6.28,
        life: 3 + Math.random() * 4,
      });
    }
    for (let i = ambient.length - 1; i >= 0; i--) {
      const a = ambient[i];
      a.life -= dt;
      a.x += (a.vx + Math.sin(timeSec * 2 + a.phase) * 4) * dt;
      a.y += a.vy * dt;
      if (a.life <= 0 || a.x < -8 || a.x > vw + 8 || a.y < -8 || a.y > vh + 8) {
        ambient.splice(i, 1);
        continue;
      }
      if (type === 'firefly') {
        const on = Math.sin(timeSec * 5 + a.phase) > 0;
        if (on) {
          bctx.fillStyle = '#fff58f';
          bctx.fillRect(Math.round(a.x), Math.round(a.y), 2, 2);
        }
      } else if (type === 'petal') {
        bctx.fillStyle = i % 2 === 0 ? '#ffd6e5' : '#fff5b8';
        bctx.fillRect(Math.round(a.x), Math.round(a.y), 2, 2);
      } else if (type === 'spore') {
        bctx.fillStyle = '#73ffcf';
        bctx.fillRect(Math.round(a.x), Math.round(a.y), 2, 2);
      } else if (type === 'ember') {
        bctx.fillStyle = i % 2 === 0 ? '#ff9924' : '#ffe359';
        bctx.fillRect(Math.round(a.x), Math.round(a.y), 2, 2);
      } else if (type === 'mist') {
        bctx.fillStyle = 'rgba(205, 240, 247, 0.30)';
        bctx.fillRect(Math.round(a.x), Math.round(a.y), 10, 2);
      } else if (type === 'rift') {
        bctx.fillStyle = i % 3 === 0 ? '#ff69b4' : (i % 3 === 1 ? '#b76bff' : '#ffe359');
        bctx.fillRect(Math.round(a.x), Math.round(a.y), 2, 2);
      }
    }
  }

  function drawBackground(zoneId, vw, vh, groundY, timeSec, st) {
    const pal = st.inRift ? RIFT_BIOME : (BIOMES[zoneId] || BIOMES[0]);
    drawDitheredSky(bctx, vw, groundY, pal.sky);

    // Sun or Moon or Rift Vortex
    if (st.inRift) {
      const rx = vw * 0.5 + parallax * 0.12;
      const ry = groundY * 0.42;
      drawPixelRing(bctx, rx, ry, 24 + Math.sin(timeSec * 3) * 2, 3, '#c84dff');
      drawPixelRing(bctx, rx, ry, 16 + Math.cos(timeSec * 4) * 2, 2, '#ff4f9e');
      drawPixelCircle(bctx, rx, ry, 8, '#ffe6fa');
    } else if (zoneId === 4) {
      drawPixelCircle(bctx, vw * 0.78 + parallax * 0.15, groundY * 0.28, 12, '#eefcff');
      drawPixelCircle(bctx, vw * 0.78 + 4 + parallax * 0.15, groundY * 0.28 - 2, 10, pal.sky[1]);
    } else if (zoneId === 5) {
      drawPixelCircle(bctx, vw * 0.52 + parallax * 0.1, groundY * 0.35, 16, '#ff6d2e');
      drawPixelCircle(bctx, vw * 0.52 + parallax * 0.1, groundY * 0.35, 11, '#ffd942');
    } else if (zoneId === 0 || zoneId === 1) {
      const sx = zoneId === 0 ? vw * 0.68 : vw * 0.76;
      const sy = zoneId === 0 ? groundY * 0.44 : groundY * 0.26;
      drawPixelCircle(bctx, sx + parallax * 0.1, sy, 12, 'rgba(255, 240, 166, 0.32)');
      drawPixelCircle(bctx, sx + parallax * 0.1, sy, 8, '#fff7bd');
    }

    // Drifting clouds
    if (zoneId !== 3) {
      const c1x = ((timeSec * 5 + 24) % (vw + 60)) - 40 + parallax * 0.2;
      const c2x = ((timeSec * 3.5 + 145) % (vw + 70)) - 50 + parallax * 0.2;
      drawCloud(bctx, c1x, groundY * 0.16, 36, pal.cloud, pal.cloudShade);
      drawCloud(bctx, c2x, groundY * 0.28, 28, pal.cloud, pal.cloudShade);
    }

    // Distant jagged mountains (parallax layer 1)
    bctx.fillStyle = pal.hillFar;
    const p1 = Math.round(parallax * 0.3);
    for (let x = -24; x < vw + 24; x += 2) {
      const h = 14 + Math.round(Math.abs(Math.sin((x - p1) * 0.032)) * 22 + Math.sin((x - p1) * 0.08) * 6);
      bctx.fillRect(x, groundY - h, 2, h);
    }

    // Rolling midground hills (parallax layer 2)
    bctx.fillStyle = pal.hillNear;
    const p2 = Math.round(parallax * 0.55);
    for (let x = -24; x < vw + 24; x += 2) {
      const h = 8 + Math.round(Math.sin((x - p2) * 0.045) * 7 + Math.cos((x - p2) * 0.025) * 5);
      bctx.fillRect(x, groundY - h, 2, h);
    }

    // Ground plane with rich pixel texture & path stripe
    bctx.fillStyle = pal.grassDeep;
    bctx.fillRect(0, groundY, vw, vh - groundY);
    bctx.fillStyle = pal.grassMid;
    bctx.fillRect(0, groundY, vw, 34);
    bctx.fillStyle = pal.grassTop;
    bctx.fillRect(0, groundY, vw, 5);

    // Highlighted combat / cobblestone road
    const roadY = groundY + 8;
    bctx.fillStyle = pal.pathDark;
    bctx.fillRect(0, roadY - 1, vw, 20);
    bctx.fillStyle = pal.pathMid;
    bctx.fillRect(0, roadY, vw, 17);
    bctx.fillStyle = pal.pathTop;
    bctx.fillRect(0, roadY, vw, 3);

    // Crisp cobblestone / dirt / lava fissure details
    const scroll = !st.inVillage && st.phase === 0 ? Math.floor(timeSec * 48) : 0;
    for (let i = -16; i < vw + 16; i += 14) {
      const sx = i - (scroll % 14) + Math.round(parallax);
      if (zoneId === 0) {
        // Cobblestones
        bctx.fillStyle = '#d9cfe0';
        bctx.fillRect(sx, roadY + 2, 10, 5);
        bctx.fillRect(sx + 6, roadY + 9, 10, 5);
        bctx.fillStyle = '#695f75';
        bctx.fillRect(sx, roadY + 7, 10, 1);
      } else if (zoneId === 3) {
        // Mine rails
        bctx.fillStyle = '#472a1c';
        bctx.fillRect(sx, roadY + 3, 3, 12);
        bctx.fillStyle = '#bccad9';
        bctx.fillRect(0, roadY + 5, vw, 2);
        bctx.fillRect(0, roadY + 12, vw, 2);
      } else if (zoneId === 5) {
        // Glowing lava cracks in foreground
        bctx.fillStyle = Math.sin(timeSec * 4 + i) > 0 ? '#ff9924' : '#ff571c';
        bctx.fillRect(sx, roadY + 19, 8, 2);
        bctx.fillRect(sx + 3, roadY + 21, 5, 2);
      } else {
        // Sunlit grass tufts & pebbles
        bctx.fillStyle = pal.grassTop;
        bctx.fillRect(sx, groundY + 30, 3, 2);
        bctx.fillRect(sx + 2, groundY + 28, 1, 3);
        bctx.fillStyle = pal.pathDark;
        bctx.fillRect(sx + 4, roadY + 6, 3, 2);
      }
    }

    // ── BIOME LANDMARKS ──
    const ox = Math.round(parallax * 0.85);
    if (zoneId === 0) {
      // Valbrume Village: 4 upgradable pixel-art buildings cleanly framed across vw!
      const g = groundY + 5;
      drawForgeBuilding(bctx, Math.round(vw * 0.04) + ox, g, st.forgeLvl, timeSec);
      drawInnBuilding(bctx, Math.round(vw * 0.25) + ox, g, st.innLvl, timeSec);
      drawWizardTower(bctx, Math.round(vw * 0.50) + ox, g, st.towerLvl, timeSec);
      drawMarketStall(bctx, Math.round(vw * 0.72) + ox, g, st.marketLvl);
      // Side trees & village gate accent
      drawPixelTree(bctx, Math.round(vw * 0.94) + ox, g + 1, 0.95);
      // Chimney smoke rising from Forge
      const smY = g - 44 - Math.min(st.forgeLvl - 1, 5) * 3 - ((timeSec * 14) % 18);
      bctx.fillStyle = 'rgba(235, 228, 240, 0.78)';
      bctx.fillRect(Math.round(vw * 0.04) + 7 + ox + Math.round(Math.sin(timeSec * 3) * 2), Math.round(smY), 5, 4);
      // Warm lanterns
      drawLantern(bctx, Math.round(vw * 0.23) + ox, roadY + 2, timeSec);
      drawLantern(bctx, Math.round(vw * 0.69) + ox, roadY + 2, timeSec);
    } else if (zoneId === 1) {
      drawPixelTree(bctx, 26 + ox, groundY + 4, 1.05, '#1d7536', '#3cc751', '#8cf06c');
      drawPixelTree(bctx, Math.round(vw * 0.52) + ox, groundY + 3, 0.9, '#1d7536', '#3cc751', '#8cf06c');
      drawPixelTree(bctx, vw - 28 + ox, groundY + 4, 1.1, '#1d7536', '#3cc751', '#8cf06c');
      // Colorful pixel wildflowers
      const flowerCols = ['#ffe359', '#ff6e9c', '#ffffff', '#6be0ff'];
      for (let i = 0; i < 8; i++) {
        const fx = Math.round(((i * 37 + 12) % vw) + ox);
        const fy = groundY + 3 + (i % 3) * 14 + (i > 4 ? 14 : 0);
        bctx.fillStyle = '#248c3e';
        bctx.fillRect(fx, fy, 1, 3);
        bctx.fillStyle = flowerCols[i % flowerCols.length];
        bctx.fillRect(fx - 1, fy - 1, 3, 2);
      }
    } else if (zoneId === 2) {
      // Diagonal emerald sunbeams
      bctx.fillStyle = 'rgba(182, 255, 198, 0.14)';
      for (const bx of [vw * 0.18, vw * 0.58]) {
        for (let k = 0; k < groundY; k += 2) {
          bctx.fillRect(Math.round(bx + k * 0.25), k, 18, 2);
        }
      }
      for (const tx of [20, 62, vw * 0.5, vw - 52, vw - 18]) {
        drawPixelPine(bctx, Math.round(tx) + ox, groundY + 4, tx === 62 ? 1.15 : 0.95);
      }
      // Glowing cyan mushrooms
      for (const mx of [36, vw * 0.44, vw - 34]) {
        bctx.fillStyle = OUTLINE;
        bctx.fillRect(Math.round(mx) - 3 + ox, groundY + 26, 7, 4);
        bctx.fillStyle = '#47f5d2';
        bctx.fillRect(Math.round(mx) - 2 + ox, groundY + 27, 5, 2);
        bctx.fillStyle = '#ebd9b4';
        bctx.fillRect(Math.round(mx) + ox, groundY + 29, 2, 3);
      }
    } else if (zoneId === 3) {
      // Rock pillars & gleaming ore veins
      for (const rx of [22, vw * 0.54, vw - 34]) {
        bctx.fillStyle = OUTLINE;
        bctx.fillRect(Math.round(rx) + ox, groundY - 38, 20, 42);
        bctx.fillStyle = '#5e332b';
        bctx.fillRect(Math.round(rx) + 1 + ox, groundY - 37, 18, 40);
        bctx.fillStyle = '#854c3c';
        bctx.fillRect(Math.round(rx) + 2 + ox, groundY - 37, 6, 38);
        // Gleaming cyan/copper ore crystals
        bctx.fillStyle = rx > vw * 0.5 ? '#6be0ff' : '#ff9f40';
        bctx.fillRect(Math.round(rx) + 7 + ox, groundY - 22, 5, 5);
        bctx.fillStyle = '#ffffff';
        bctx.fillRect(Math.round(rx) + 8 + ox, groundY - 21, 2, 2);
      }
      drawLantern(bctx, Math.round(vw * 0.34) + ox, roadY + 2, timeSec);
      drawLantern(bctx, Math.round(vw * 0.72) + ox, roadY + 2, timeSec);
    } else if (zoneId === 4) {
      // Broken gothic columns with glowing runes
      for (const [px, h] of [[28, 36], [vw * 0.48, 24], [vw * 0.84, 42]]) {
        bctx.fillStyle = OUTLINE;
        bctx.fillRect(Math.round(px) + ox, groundY - h + 4, 14, h);
        bctx.fillStyle = '#6c8094';
        bctx.fillRect(Math.round(px) + 1 + ox, groundY - h + 5, 12, h - 2);
        bctx.fillStyle = '#a3bcc9';
        bctx.fillRect(Math.round(px) + 2 + ox, groundY - h + 5, 4, h - 2);
        bctx.fillStyle = '#52f0ff';
        bctx.fillRect(Math.round(px) + 6 + ox, groundY - h + 14, 2, 6);
      }
    } else {
      // Basalt spires & glowing lava pools
      for (const [bx, h] of [[18, 42], [vw * 0.44, 28], [vw * 0.78, 46]]) {
        bctx.fillStyle = OUTLINE;
        bctx.fillRect(Math.round(bx) + ox, groundY - h + 4, 18, h);
        bctx.fillStyle = '#382026';
        bctx.fillRect(Math.round(bx) + 1 + ox, groundY - h + 5, 16, h - 2);
        bctx.fillStyle = '#632e2e';
        bctx.fillRect(Math.round(bx) + 2 + ox, groundY - h + 5, 5, h - 2);
      }
      const lp = Math.sin(timeSec * 5) > 0 ? '#ffe359' : '#ff8a24';
      bctx.fillStyle = '#ff3b1c';
      bctx.fillRect(10, groundY + 29, vw * 0.35, 6);
      bctx.fillStyle = lp;
      bctx.fillRect(16, groundY + 31, vw * 0.25, 2);
      bctx.fillRect(vw * 0.65, groundY + 29, vw * 0.28, 5);
    }
  }

  function drawHeroAndPet(st, anchors, timeSec) {
    const scale = 2;
    const walking = !st.inVillage && st.phase === 0;
    const frame = walking ? (Math.floor(timeSec * 7) % 2) : (Math.floor(timeSec * 2.2) % 2);
    const lunge = st.heroSwing > 0 ? Math.sin(st.heroSwing * Math.PI) * 14 : 0;
    const bob = st.inVillage ? 0 : (walking ? -Math.abs(Math.sin(timeSec * 7)) * 2 : 0);
    const hx = st.inVillage
      ? Math.round(anchors.vw * 0.40 + parallax * 0.85)
      : Math.round(anchors.heroX + lunge);
    const hy = anchors.groundY + (st.inVillage ? 18 : 16);

    // Pet companion
    if (st.petId > 0) {
      const pet = getPetSprite(st.petId, Math.floor(timeSec * 4) % 2);
      if (pet) {
        const px = st.inVillage ? hx - 32 : anchors.petX;
        const pFloat = (st.petId === 2 || st.petId === 4) ? Math.round(Math.sin(timeSec * 5) * 3) - 14 : 0;
        drawEllipseShadow(bctx, px, hy + 1, 9, 3);
        bctx.drawImage(pet.canvas, Math.round(px - pet.w), Math.round(hy - pet.h * 2 + pFloat), pet.w * 2, pet.h * 2);
      }
    }

    // Grounded hero shadow
    drawEllipseShadow(bctx, hx, hy + 1, 14, 4);

    // Stance aura ring
    if (st.stance === 1) {
      drawPixelRing(bctx, hx, hy + 1, 15, 1, 'rgba(255, 90, 54, 0.75)');
    } else if (st.stance === 2) {
      drawPixelRing(bctx, hx, hy + 1, 15, 1, 'rgba(82, 217, 255, 0.78)');
    }

    // Fury aura under feet
    if (st.furyActive) {
      drawPixelRing(bctx, hx, hy + 1, 16 + (Math.floor(timeSec * 10) % 2), 2, '#ff6a1f');
    }

    const { body, helm, shield } = getHeroSprites(st.armorTier, st.helmetTierPlus, st.offhandTierPlus, frame);
    const drawX = Math.round(hx - (body.w * scale) / 2);
    const drawY = Math.round(hy - body.h * scale + bob);

    // Body + helmet/hair overlay
    bctx.drawImage(body.canvas, drawX, drawY, body.w * scale, body.h * scale);
    bctx.drawImage(helm.canvas, drawX, drawY + (frame ? 2 : 0), helm.w * scale, helm.h * scale);

    // Weapon in right hand with swing & enchantment sparkle
    const wep = getWeaponSprite(st.weaponKind, st.weaponTier);
    const wAngleOffset = st.heroSwing > 0 ? Math.sin(st.heroSwing * Math.PI) * 8 : (st.heroCast > 0 ? -5 : 0);
    const wx = drawX + 30 + Math.round(wAngleOffset * 0.6);
    const wy = drawY + 14 + Math.round(st.heroSwing > 0 ? Math.sin(st.heroSwing * Math.PI) * 6 : -Math.abs(wAngleOffset) * 0.4);
    bctx.drawImage(wep.canvas, wx, wy, wep.w * scale, wep.h * scale);

    if (st.weaponEnhance >= 3) {
      const auraCol = st.weaponEnhance >= 9 ? '#ffe359' : st.weaponEnhance >= 6 ? '#ff8a24' : '#4ce0ff';
      const spX = wx + 8 + Math.round(Math.sin(timeSec * 9) * 5);
      const spY = wy + 4 + Math.round(Math.cos(timeSec * 7) * 5);
      bctx.fillStyle = auraCol;
      bctx.fillRect(spX, spY, 2, 2);
      bctx.fillStyle = '#ffffff';
      bctx.fillRect(spX, spY, 1, 1);
    }

    // Off-hand shield
    if (shield) {
      bctx.drawImage(shield.canvas, drawX + 4, drawY + 22, shield.w * scale, shield.h * scale);
    }

    // Égide Runique dome & orbiting pixel runes
    if (st.shieldPct > 0.01) {
      drawPixelRing(bctx, hx, hy - 20, 22, 2, 'rgba(255, 224, 102, 0.78)');
      for (let i = 0; i < 4; i++) {
        const a = timeSec * 4 + (i * Math.PI) / 2;
        bctx.fillStyle = '#fff5ad';
        bctx.fillRect(Math.round(hx + Math.cos(a) * 23), Math.round(hy - 20 + Math.sin(a) * 14), 3, 3);
      }
    }
  }

  function drawMonster(st, anchors, timeSec) {
    if (!st.monsterAlive) return;
    const boss = st.monsterIsBoss;
    const scale = boss ? 3 : 2;
    const frame = Math.floor(timeSec * (boss ? 3.2 : 4.5)) % 2;
    const spr = getMonsterSprite(st.monsterId, frame);
    const flash = st.monsterHitFlash > 0.15;
    const recoil = flash ? 4 : 0;
    const stunShake = st.monsterStun ? Math.round(Math.sin(timeSec * 36) * 2) : 0;
    const mx = anchors.monsterX + recoil + stunShake;
    const my = anchors.groundY + 16;

    drawEllipseShadow(bctx, mx, my + 1, boss ? 26 : 15, boss ? 6 : 4);

    // Elite / Mimic / Boss Charge auras
    if (st.monsterVariant === 1) {
      const pulse = Math.floor(timeSec * 6) % 2;
      drawPixelRing(bctx, mx, my - 18, 22 + pulse, 2, 'rgba(255, 77, 109, 0.85)');
      drawPixelRing(bctx, mx, my - 18, 25 + pulse, 1, 'rgba(255, 214, 71, 0.65)');
    } else if (st.monsterVariant === 2) {
      const pulse = Math.floor(timeSec * 8) % 2;
      drawPixelRing(bctx, mx, my - 16, 20 + pulse, 2, '#ffe047');
      for (let i = 0; i < 4; i++) {
        const a = timeSec * 5 + (i * Math.PI) / 2;
        bctx.fillStyle = '#fff9c4';
        bctx.fillRect(Math.round(mx + Math.cos(a) * 22), Math.round(my - 16 + Math.sin(a) * 14), 2, 2);
      }
    }

    if (st.bossChargePct > 0.01) {
      const cr = 18 + Math.round(st.bossChargePct * 18);
      drawPixelRing(bctx, mx, my - 24, cr, 3, (Math.floor(timeSec * 14) % 2 === 0) ? '#ff4433' : '#ffe359');
    }

    const img = flash ? spr.flash : spr.canvas;
    const dw = spr.w * scale;
    const dh = spr.h * scale;
    bctx.drawImage(img, Math.round(mx - dw / 2), Math.round(my - dh), dw, dh);

    if (st.bossChargePct > 0.01) {
      // Flashing pixel "!" warning sign above boss
      const wy = Math.round(my - dh - 16 + Math.sin(timeSec * 18) * 2);
      bctx.fillStyle = OUTLINE;
      bctx.fillRect(mx - 4, wy - 1, 9, 13);
      bctx.fillStyle = (Math.floor(timeSec * 12) % 2 === 0) ? '#ff4433' : '#ffe359';
      bctx.fillRect(mx - 2, wy + 1, 5, 6);
      bctx.fillRect(mx - 2, wy + 8, 5, 3);
    }

    // Status overlays
    if (st.monsterSlow) {
      bctx.fillStyle = 'rgba(82, 217, 255, 0.35)';
      bctx.fillRect(Math.round(mx - dw / 2), Math.round(my - 8), dw, 8);
    }
    if (st.monsterBurn) {
      for (let i = 0; i < 4; i++) {
        const fx = mx - 10 + i * 6 + Math.round(Math.sin(timeSec * 12 + i) * 2);
        const fy = my - 10 - ((Math.floor(timeSec * 18) + i * 7) % 18);
        bctx.fillStyle = i % 2 === 0 ? '#ff6a1f' : '#ffe359';
        bctx.fillRect(fx, fy, 3, 4);
      }
    }
    if (st.monsterStun) {
      for (let i = 0; i < 3; i++) {
        const a = timeSec * 7 + (i * Math.PI * 2) / 3;
        bctx.fillStyle = '#ffe359';
        bctx.fillRect(Math.round(mx + Math.cos(a) * 12), Math.round(my - dh - 4 + Math.sin(a) * 3), 3, 3);
      }
    }
  }

  function updateAndDrawSpells(dt) {
    for (let i = activeSpells.length - 1; i >= 0; i--) {
      const sp = activeSpells[i];
      sp.t += dt;
      const p = Math.min(1, sp.t / sp.dur);
      const { hx, tx, gy } = sp;

      if (sp.id === 0) {
        // Étincelle
        const x = hx + (tx - hx) * p;
        const y = gy - 18 - Math.sin(p * Math.PI) * 12;
        drawPixelCircle(bctx, x, y, 5, '#4ce0ff');
        drawPixelCircle(bctx, x, y, 3, '#ffffff');
      } else if (sp.id === 1) {
        // Soin : green pixel crosses rising
        for (let k = 0; k < 4; k++) {
          const cx = hx - 12 + k * 6;
          const cy = gy - 4 - p * 34 - (k % 2) * 8;
          bctx.fillStyle = '#3ee069';
          bctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 3, 3, 7);
          bctx.fillRect(Math.round(cx) - 3, Math.round(cy) - 1, 7, 3);
          bctx.fillStyle = '#e0ffe8';
          bctx.fillRect(Math.round(cx), Math.round(cy), 1, 1);
        }
      } else if (sp.id === 2) {
        // Boule de Feu
        const fp = Math.min(1, p * 1.5);
        const x = hx + (tx - hx) * fp;
        const y = gy - 20 - Math.sin(fp * Math.PI) * 18;
        if (p < 0.65) {
          drawPixelCircle(bctx, x, y, 10, '#e33b22');
          drawPixelCircle(bctx, x, y, 7, '#ff8f24');
          drawPixelCircle(bctx, x, y, 4, '#fff9b8');
        } else {
          const br = 8 + (p - 0.65) * 65;
          drawPixelRing(bctx, tx, gy - 18, br, 5, '#ff6a1a');
          drawPixelCircle(bctx, tx, gy - 18, Math.max(2, br * 0.45), '#ffe359');
        }
      } else if (sp.id === 3) {
        // Lance de Givre
        const fp = Math.min(1, p * 1.7);
        const x = hx + (tx - hx) * fp;
        bctx.fillStyle = '#2678d9';
        bctx.fillRect(Math.round(x) - 16, gy - 20, 26, 6);
        bctx.fillStyle = '#4cd8ff';
        bctx.fillRect(Math.round(x) - 12, gy - 19, 24, 4);
        bctx.fillStyle = '#ffffff';
        bctx.fillRect(Math.round(x) - 6, gy - 18, 18, 2);
        if (p > 0.5) {
          drawPixelRing(bctx, tx, gy - 16, (p - 0.5) * 44, 3, '#dcf9ff');
        }
      } else if (sp.id === 5) {
        // Chaîne d'Éclairs jagged bolt
        if (p < 0.72) {
          let bx = tx;
          for (let y = 0; y < gy + 12; y += 6) {
            const nx = tx + Math.round(Math.sin(y * 0.25 + sp.t * 50) * 9);
            bctx.fillStyle = '#4ce0ff';
            bctx.fillRect(Math.min(bx, nx) - 2, y, Math.abs(nx - bx) + 5, 7);
            bctx.fillStyle = '#ffffff';
            bctx.fillRect(nx, y, 2, 7);
            bx = nx;
          }
        }
      } else if (sp.id === 6) {
        // Tempête de Lames : 6 whirling cyan pixel blades
        for (let k = 0; k < 6; k++) {
          const a = sp.t * 14 + (k * Math.PI) / 3;
          const sx = Math.round(tx + Math.cos(a) * 26);
          const sy = Math.round(gy - 16 + Math.sin(a) * 14);
          bctx.fillStyle = OUTLINE;
          bctx.fillRect(sx - 2, sy - 8, 5, 16);
          bctx.fillStyle = '#7ce8ff';
          bctx.fillRect(sx - 1, sy - 7, 3, 12);
          bctx.fillStyle = '#ffffff';
          bctx.fillRect(sx, sy - 6, 1, 10);
        }
      } else if (sp.id === 7) {
        // Pluie de Météores : 5 diagonal flaming rocks
        for (let m = 0; m < 5; m++) {
          const mp = (sp.t - m * 0.16) / 0.65;
          if (mp >= 0 && mp <= 1.2) {
            const mx = tx - 44 + m * 20 + mp * 26;
            const my = -10 + Math.min(1, mp) * (gy + 16);
            bctx.fillStyle = '#ff7d1c';
            bctx.fillRect(Math.round(mx) - 10, Math.round(my) - 14, 12, 16);
            bctx.fillStyle = '#ffe359';
            bctx.fillRect(Math.round(mx) - 6, Math.round(my) - 8, 8, 10);
            drawPixelCircle(bctx, mx, my, 8, '#543533');
            drawPixelCircle(bctx, mx - 1, my - 1, 6, '#ff6a1a');
            if (mp >= 0.95) {
              drawPixelRing(bctx, mx, gy + 12, (mp - 0.95) * 90, 4, '#ffe359');
            }
          }
        }
      } else if (sp.id === 8) {
        // Jugement Céleste : colossal golden pillar + rising halos
        const bw = Math.round(Math.sin(p * Math.PI) * 34);
        if (bw > 2) {
          bctx.fillStyle = 'rgba(255, 224, 92, 0.72)';
          bctx.fillRect(tx - bw, 0, bw * 2, gy + 18);
          bctx.fillStyle = '#fffce0';
          bctx.fillRect(tx - Math.round(bw * 0.45), 0, Math.round(bw * 0.9), gy + 18);
          for (let h = 0; h < 2; h++) {
            const hy = gy - ((p * 110 + h * 45) % Math.max(40, gy));
            bctx.fillStyle = '#ffe359';
            bctx.fillRect(tx - bw - 8, Math.round(hy), (bw + 8) * 2, 3);
          }
        }
      } else if (sp.id === 9) {
        // Supernova Astrale : implosion → colossal concentric shockwave
        if (p < 0.35) {
          const r = 4 + (p / 0.35) * 24;
          drawPixelCircle(bctx, tx, gy - 20, r, '#ff9e24');
          drawPixelCircle(bctx, tx, gy - 20, r * 0.65, '#4ce0ff');
          drawPixelCircle(bctx, tx, gy - 20, r * 0.35, '#ffffff');
        } else {
          const bp = (p - 0.35) / 0.65;
          drawPixelRing(bctx, tx, gy - 20, bp * 150, 10, '#ffe359');
          drawPixelRing(bctx, tx, gy - 20, bp * 125, 6, '#4ce0ff');
          drawPixelRing(bctx, tx, gy - 20, bp * 100, 4, '#ffffff');
        }
      }

      if (sp.t >= sp.dur) activeSpells.splice(i, 1);
    }
  }

  function updateAndDrawSlashes(dt) {
    for (let i = slashArcs.length - 1; i >= 0; i--) {
      const s = slashArcs[i];
      s.t += dt;
      const p = s.t / s.dur;
      const r = s.crit ? 22 : 14;
      bctx.fillStyle = s.crit ? '#ffe359' : '#ffffff';
      const steps = 10;
      for (let k = 0; k <= steps; k++) {
        const a = -1.2 + (k / steps) * 2.4;
        const px = Math.round(s.x + Math.cos(a) * r * (0.7 + p * 0.5));
        const py = Math.round(s.y + Math.sin(a) * r);
        const w = s.crit ? 4 : 3;
        bctx.fillRect(px, py, w, w);
      }
      if (s.t >= s.dur) slashArcs.splice(i, 1);
    }
  }

  function updateAndDrawCoins(dt) {
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.life -= dt;
      if (c.life <= 0) {
        coins.splice(i, 1);
        continue;
      }
      c.vy += 180 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y >= c.groundY) {
        c.y = c.groundY;
        c.vy *= -0.45;
        c.vx *= 0.72;
      }
      bctx.fillStyle = OUTLINE;
      bctx.fillRect(Math.round(c.x) - 2, Math.round(c.y) - 2, 5, 5);
      bctx.fillStyle = c.gem ? c.col : '#ffd040';
      bctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 3, 3);
      bctx.fillStyle = '#ffffff';
      bctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 1, 1);
    }
  }

  function parseRenderArray(arr) {
    return {
      time: arr[0],
      inVillage: arr[1] > 0.5,
      zoneId: Math.round(arr[2]),
      wave: Math.round(arr[3]),
      heroX: arr[4],
      heroSwing: arr[5],
      heroCast: arr[6],
      hpPct: arr[7],
      mpPct: arr[8],
      shieldPct: arr[9],
      weaponKind: arr[10],
      weaponTier: arr[11],
      weaponEnhance: arr[12],
      armorTier: arr[13],
      helmetTierPlus: arr[14],
      offhandTierPlus: arr[15],
      monsterAlive: arr[16] > 0.5,
      monsterId: arr[17],
      monsterIsBoss: arr[18] > 0.5,
      monsterHpPct: arr[19],
      monsterHitFlash: arr[20],
      monsterBurn: arr[21] > 0.5,
      monsterSlow: arr[22] > 0.5,
      monsterStun: arr[23] > 0.5,
      petId: arr[24],
      forgeLvl: Math.round(arr[25]),
      marketLvl: Math.round(arr[26]),
      towerLvl: Math.round(arr[27]),
      innLvl: Math.round(arr[28]),
      shakeSec: arr[29],
      comboCount: Math.round(arr[30]),
      furyActive: arr[31] > 0.5,
      monsterVariant: Math.round(arr[36] || 0),
      bossChargePct: arr[37] || 0,
      inRift: (arr[38] || 0) > 0.5,
      stance: Math.round(arr[39] || 0),
      killStreak: Math.round(arr[40] || 0),
    };
  }

  function renderFrame(rawArr, dtSec) {
    const dt = Math.min(0.05, Math.max(0.001, dtSec || 0.016));
    const st = parseRenderArray(rawArr);
    resizeVirtualAndDisplay();

    const anchors = currentAnchors();
    const { vw, vh, groundY } = anchors;
    const pal = st.inRift ? RIFT_BIOME : (BIOMES[st.zoneId] || BIOMES[0]);

    bctx.imageSmoothingEnabled = false;
    drawBackground(st.zoneId, vw, vh, groundY, st.time, st);

    // Fountain in center of Valbrume plaza
    if (st.inVillage) {
      drawFountain(bctx, Math.round(vw * 0.57 + parallax * 0.85), groundY + 19, st.time);
    }

    drawHeroAndPet(st, anchors, st.time);
    drawMonster(st, anchors, st.time);
    updateAndDrawSlashes(dt);
    updateAndDrawCoins(dt);
    updateAmbient(pal.ambient, vw, vh, groundY, dt, st.time);

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.grav * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      const sz = Math.max(1, Math.round(pt.size * (pt.life / pt.maxLife + 0.35)));
      bctx.fillStyle = pt.color;
      bctx.fillRect(Math.round(pt.x), Math.round(pt.y), sz, sz);
    }

    if (skyDarken > 0) {
      bctx.fillStyle = `rgba(20, 8, 22, ${skyDarken * 0.45})`;
      bctx.fillRect(0, 0, vw, vh);
      skyDarken = Math.max(0, skyDarken - dt * 0.9);
    }

    updateAndDrawSpells(dt);

    if (screenFlash > 0) {
      bctx.fillStyle = screenFlashColor;
      bctx.globalAlpha = screenFlash;
      bctx.fillRect(0, 0, vw, vh);
      bctx.globalAlpha = 1;
      screenFlash = Math.max(0, screenFlash - dt * 2.4);
    }

    // Blit offscreen pixel canvas sharply onto display canvas with optional pixel screen shake
    const shake = Math.min(4, st.shakeSec * 7.5);
    const sx = Math.round((Math.random() - 0.5) * shake * (canvas.width / vw));
    const sy = Math.round((Math.random() - 0.5) * shake * (canvas.height / vh));
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = pal.grassDeep;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(buf, sx, sy, canvas.width, canvas.height);
  }

  return {
    isPixel2D: () => true,
    renderFrame,
    handleFxEvent,
    triggerSpellVfx,
    spawnFloatingText,
  };
}
