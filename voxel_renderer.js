// Moteur de rendu Voxel 3D WebGL2 instancié (+ secours Canvas 2D isométrique + effets de sorts spectaculaires).

import { BIOME_PALETTES, buildEnvironmentVoxels, appendHeroVoxels, appendPetVoxels, appendMonsterVoxels } from './voxel_models.js';

const MAX_INSTANCES = 4096;
const INSTANCE_FLOATS = 10; // px,py,pz, sx,sy,sz, r,g,b, emissive

const VERT_SRC = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 iPos;
layout(location = 3) in vec3 iScale;
layout(location = 4) in vec3 iColor;
layout(location = 5) in float iEmissive;

uniform mat4 uVP;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uAmbient;

out vec3 vColor;
out float vEmissive;

void main() {
  vec3 worldPos = iPos + aPos * iScale;
  gl_Position = uVP * vec4(worldPos, 1.0);
  float diff = max(dot(normalize(aNormal), normalize(uSunDir)), 0.0);
  float hemi = 0.5 + 0.5 * aNormal.y;
  float edgeBoost = (abs(aNormal.y) > 0.5) ? 1.08 : (abs(aNormal.x) > 0.5 ? 0.94 : 0.86);
  vec3 lit = iColor * (uAmbient * (0.72 + 0.35 * hemi) + uSunColor * diff * 0.78) * edgeBoost;
  vColor = mix(lit, iColor * (1.25 + iEmissive * 0.45), clamp(iEmissive, 0.0, 1.0));
  vEmissive = iEmissive;
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec3 vColor;
in float vEmissive;
out vec4 outColor;

void main() {
  outColor = vec4(clamp(vColor, 0.0, 1.35), 1.0);
}`;

function createUnitCubeData() {
  // 36 sommets : position (3) + normale (3)
  const f = [
    // +Z
    -0.5,-0.5,0.5, 0,0,1,  0.5,-0.5,0.5, 0,0,1,  0.5,0.5,0.5, 0,0,1,
    -0.5,-0.5,0.5, 0,0,1,  0.5,0.5,0.5, 0,0,1, -0.5,0.5,0.5, 0,0,1,
    // -Z
     0.5,-0.5,-0.5, 0,0,-1, -0.5,-0.5,-0.5, 0,0,-1, -0.5,0.5,-0.5, 0,0,-1,
     0.5,-0.5,-0.5, 0,0,-1, -0.5,0.5,-0.5, 0,0,-1,  0.5,0.5,-0.5, 0,0,-1,
    // +Y
    -0.5,0.5,0.5, 0,1,0,  0.5,0.5,0.5, 0,1,0,  0.5,0.5,-0.5, 0,1,0,
    -0.5,0.5,0.5, 0,1,0,  0.5,0.5,-0.5, 0,1,0, -0.5,0.5,-0.5, 0,1,0,
    // -Y
    -0.5,-0.5,-0.5, 0,-1,0,  0.5,-0.5,-0.5, 0,-1,0,  0.5,-0.5,0.5, 0,-1,0,
    -0.5,-0.5,-0.5, 0,-1,0,  0.5,-0.5,0.5, 0,-1,0, -0.5,-0.5,0.5, 0,-1,0,
    // +X
     0.5,-0.5,0.5, 1,0,0,  0.5,-0.5,-0.5, 1,0,0,  0.5,0.5,-0.5, 1,0,0,
     0.5,-0.5,0.5, 1,0,0,  0.5,0.5,-0.5, 1,0,0,  0.5,0.5,0.5, 1,0,0,
    // -X
    -0.5,-0.5,-0.5, -1,0,0, -0.5,-0.5,0.5, -1,0,0, -0.5,0.5,0.5, -1,0,0,
    -0.5,-0.5,-0.5, -1,0,0, -0.5,0.5,0.5, -1,0,0, -0.5,0.5,-0.5, -1,0,0,
  ];
  return new Float32Array(f);
}

function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

function mat4Mul(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader error: ${info}`);
  }
  return sh;
}

export function createVoxelRenderer(canvas, floatLayer, onTapScene) {
  let gl = null;
  let ctx2d = null;
  let program = null;
  let vao = null;
  let instBuf = null;
  let uniforms = {};
  const instData = new Float32Array(MAX_INSTANCES * INSTANCE_FLOATS);

  let envCacheKey = '';
  let envVoxels = [];
  const particles = [];
  const activeSpells = [];
  let skyDarken = 0;
  let camYaw = 0;
  let dragStart = null;
  let dragMoved = false;

  try {
    gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'default' });
  } catch {
    gl = null;
  }

  if (gl) {
    try {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program));
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      uniforms = {
        uVP: gl.getUniformLocation(program, 'uVP'),
        uSunDir: gl.getUniformLocation(program, 'uSunDir'),
        uSunColor: gl.getUniformLocation(program, 'uSunColor'),
        uAmbient: gl.getUniformLocation(program, 'uAmbient'),
      };

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      const cubeData = createUnitCubeData();
      const cubeBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, cubeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, cubeData, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

      instBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, instData.byteLength, gl.DYNAMIC_DRAW);
      const stride = INSTANCE_FLOATS * 4;
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 0);
      gl.vertexAttribDivisor(2, 1);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 12);
      gl.vertexAttribDivisor(3, 1);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 24);
      gl.vertexAttribDivisor(4, 1);
      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 1, gl.FLOAT, false, stride, 36);
      gl.vertexAttribDivisor(5, 1);

      gl.bindVertexArray(null);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
    } catch {
      gl = null;
    }
  }

  if (!gl) {
    ctx2d = canvas.getContext('2d');
  }

  // Rotation tactile / souris + détection de clic/tap pour frapper le monstre
  canvas.addEventListener('pointerdown', (ev) => {
    dragStart = { x: ev.clientX, y: ev.clientY, yaw: camYaw };
    dragMoved = false;
  });
  window.addEventListener('pointermove', (ev) => {
    if (!dragStart) return;
    const dx = ev.clientX - dragStart.x;
    if (Math.abs(dx) > 6) dragMoved = true;
    camYaw = Math.max(-0.85, Math.min(0.85, dragStart.yaw - dx * 0.0045));
  });
  window.addEventListener('pointerup', () => {
    if (dragStart && !dragMoved && onTapScene) {
      onTapScene();
    }
    dragStart = null;
  });

  function spawnParticle(x, y, z, vx, vy, vz, size, color, life, grav = 9.0, emissive = 1.0) {
    if (particles.length > 360) particles.shift();
    particles.push({ x, y, z, vx, vy, vz, size, color, life, maxLife: life, grav, emissive });
  }

  function spawnBurst(x, y, z, count, color, speed = 4.2, size = 0.16, grav = 8.5, em = 1.2) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.4 + Math.random() * 0.8) * speed;
      spawnParticle(x, y, z, Math.cos(a) * sp, (0.4 + Math.random() * 0.9) * speed, Math.sin(a) * sp, size * (0.7 + Math.random() * 0.6), color, 0.35 + Math.random() * 0.45, grav, em);
    }
  }

  function spawnFloatingText(text, kind = 'hit', xPct = 62, yPct = 42) {
    if (!floatLayer) return;
    const el = document.createElement('div');
    el.className = `float-text float-${kind}`;
    el.textContent = text;
    el.style.left = `${xPct + (Math.random() * 14 - 7)}%`;
    el.style.top = `${yPct + (Math.random() * 10 - 5)}%`;
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function triggerSpellVfx(spellId, heroX, targetX = 1.75) {
    activeSpells.push({ id: spellId, t: 0, dur: spellId >= 7 ? 1.85 : spellId >= 5 ? 1.15 : 0.85, hx: heroX, tx: targetX });
    if (spellId === 7 || spellId === 9) skyDarken = Math.min(1, skyDarken + 0.85);
    if (spellId === 8) skyDarken = Math.min(1, skyDarken + 0.55);
    if (spellId === 0) spawnBurst(targetX, 1.0, 0, 12, [0.45, 0.90, 1.0], 3.8, 0.14);
    if (spellId === 1) spawnBurst(heroX, 0.5, 0, 16, [0.30, 0.96, 0.55], 3.0, 0.15, -2.5);
    if (spellId === 2) spawnBurst(targetX, 0.9, 0, 26, [1.0, 0.45, 0.08], 5.2, 0.22);
    if (spellId === 3) spawnBurst(targetX, 0.9, 0, 22, [0.42, 0.92, 1.0], 4.6, 0.18, 6.0);
    if (spellId === 5) spawnBurst(targetX, 1.1, 0, 28, [0.55, 0.95, 1.0], 5.8, 0.16, 4.0);
    if (spellId === 7) spawnBurst(targetX, 0.6, 0, 42, [1.0, 0.36, 0.06], 7.0, 0.25, 10.0);
    if (spellId === 8) spawnBurst(targetX, 0.8, 0, 34, [1.0, 0.90, 0.38], 5.8, 0.22, -2.0);
    if (spellId === 9) spawnBurst(targetX, 1.3, 0, 56, [1.0, 0.80, 0.25], 8.5, 0.26, 2.0);
  }

  function handleFxEvent(ev, heroX) {
    if (!ev) return;
    switch (ev.kind) {
      case 1: // HIT
        spawnBurst(1.65, 0.95, 0, 7, [1.0, 0.92, 0.68], 3.2, 0.12, 9.0, 0.8);
        spawnFloatingText(`-${ev.value}`, 'hit', 64, 44);
        break;
      case 2: // CRIT
        spawnBurst(1.65, 1.05, 0, 14, [1.0, 0.72, 0.18], 4.8, 0.16, 9.0, 1.2);
        spawnFloatingText(`${ev.value}!`, 'crit', 62, 37);
        break;
      case 3: // MONSTER_HIT
        spawnBurst(heroX, 0.9, 0, 6, [0.95, 0.25, 0.22], 2.8, 0.12, 8.0, 0.7);
        spawnFloatingText(`-${ev.value}`, 'hurt', 32, 46);
        break;
      case 4: // KILL
        spawnBurst(1.65, 0.85, 0, ev.crit ? 42 : 18, [0.98, 0.78, 0.22], ev.crit ? 6.2 : 4.2, 0.19, 11.0, 1.0);
        spawnFloatingText(ev.label || `+${ev.value} Or`, 'gold', 62, 32);
        break;
      case 5: // LOOT
        spawnBurst(1.65, 0.9, 0, 16, [0.42, 0.86, 1.0], 4.2, 0.17, 7.5, 1.2);
        if (ev.label) spawnFloatingText(ev.label, 'loot', 50, 26);
        break;
      case 6: // SPELL
        triggerSpellVfx(ev.spell_id, heroX, 1.7);
        if (ev.value > 0 && ev.spell_id !== 1 && ev.spell_id !== 4) {
          spawnFloatingText(`${ev.value}`, 'spell', 62, 30);
        }
        break;
      case 7: // HEAL
        spawnBurst(heroX, 0.8, 0, 12, [0.30, 0.96, 0.56], 2.8, 0.14, -2.5, 1.1);
        spawnFloatingText(ev.label || `+${ev.value} PV`, 'heal', 32, 38);
        break;
      case 8: // LEVEL_UP
        spawnBurst(heroX, 1.0, 0, 38, [1.0, 0.84, 0.26], 6.0, 0.20, 4.0, 1.4);
        spawnFloatingText(ev.label || 'Niveau supérieur !', 'gold', 50, 24);
        break;
      case 9: // CRAFT
        spawnBurst(-4.2, 1.2, -1.6, 22, [1.0, 0.56, 0.14], 4.5, 0.16, 7.0, 1.3);
        if (ev.label) spawnFloatingText(ev.label, 'loot', 50, 28);
        break;
      case 10: // SELL
        spawnBurst(4.5, 1.1, -1.6, 18, [1.0, 0.84, 0.22], 3.8, 0.16, 6.0, 1.2);
        if (ev.label) spawnFloatingText(ev.label, 'gold', 52, 30);
        break;
      case 11: // UPGRADE
        spawnBurst(0, 1.2, -1.2, 26, [0.98, 0.78, 0.26], 4.8, 0.18, 4.0, 1.2);
        if (ev.label) spawnFloatingText(ev.label, 'gold', 50, 24);
        break;
      case 13: // BOSS_SPAWN
        spawnBurst(1.8, 1.2, 0, 36, [0.96, 0.22, 0.14], 6.2, 0.22, 5.0, 1.2);
        spawnFloatingText(`BOSS : ${ev.label}`, 'crit', 50, 22);
        break;
      case 15: // PET_HIT
        spawnFloatingText(`-${ev.value}`, 'pet', 58, 52);
        break;
      case 18: // ASCEND
        skyDarken = 0.9;
        spawnBurst(0, 1.4, 0, 64, [1.0, 0.90, 0.42], 8.2, 0.24, 1.5, 1.4);
        spawnFloatingText(ev.label || 'Ascension !', 'gold', 50, 22);
        break;
      case 19: // TOAST
        if (ev.label) spawnFloatingText(ev.label, 'loot', 50, 22);
        break;
      default:
        break;
    }
  }

  function updateAndAppendSpells(out, dt) {
    for (let i = activeSpells.length - 1; i >= 0; i--) {
      const sp = activeSpells[i];
      sp.t += dt;
      const p = Math.min(1, sp.t / sp.dur);
      const { hx, tx } = sp;

      if (sp.id === 0) {
        // Étincelle arcanique
        const x = hx + (tx - hx) * p;
        const y = 1.15 + Math.sin(p * Math.PI) * 0.45;
        out.push({ x, y, z: 0, sx: 0.30, sy: 0.30, sz: 0.30, color: [0.45, 0.92, 1.0], emissive: 1.5 });
      } else if (sp.id === 1) {
        // Soin mineur : spirale émeraude
        for (let k = 0; k < 5; k++) {
          const a = p * 8 + k * 1.25;
          out.push({ x: hx + Math.cos(a) * 0.72, y: 0.2 + p * 2.0 + (k % 2) * 0.2, z: Math.sin(a) * 0.72, sx: 0.18, sy: 0.18, sz: 0.18, color: [0.28, 0.96, 0.56], emissive: 1.4 });
        }
      } else if (sp.id === 2) {
        // Boule de feu
        const x = hx + (tx - hx) * Math.min(1, p * 1.6);
        const y = 1.25 + Math.sin(Math.min(1, p * 1.6) * Math.PI) * 0.7;
        const r = p > 0.6 ? 0.85 * (1 - (p - 0.6) * 1.8) : 0.48;
        out.push({ x, y, z: 0, sx: r, sy: r, sz: r, color: [1.0, 0.42, 0.06], emissive: 1.5 });
        out.push({ x, y, z: 0, sx: r * 0.65, sy: r * 0.65, sz: r * 0.65, color: [1.0, 0.90, 0.30], emissive: 1.6 });
      } else if (sp.id === 3) {
        // Lance de givre
        const x = hx + (tx - hx) * Math.min(1, p * 1.8);
        out.push({ x, y: 1.05, z: 0, sx: 1.1, sy: 0.22, sz: 0.22, color: [0.50, 0.94, 1.0], emissive: 1.45 });
        if (p > 0.45) {
          for (let k = 0; k < 6; k++) {
            const a = k * 1.047 + p * 3;
            out.push({ x: tx + Math.cos(a) * 0.85, y: 0.4 + p * 0.5, z: Math.sin(a) * 0.85, sx: 0.22, sy: 0.62, sz: 0.22, color: [0.68, 0.96, 1.0], emissive: 1.2 });
          }
        }
      } else if (sp.id === 5) {
        // Chaîne d'éclairs depuis le ciel
        if (p < 0.75) {
          for (let seg = 0; seg < 10; seg++) {
            const jitter = Math.sin(seg * 4.1 + sp.t * 40) * 0.28;
            out.push({ x: tx + jitter, y: seg * 0.72 + 0.3, z: Math.cos(seg * 3.3 + sp.t * 32) * 0.22, sx: 0.24, sy: 0.78, sz: 0.24, color: [0.62, 0.96, 1.0], emissive: 1.6 });
          }
        }
      } else if (sp.id === 6) {
        // Tempête de lames : 6 épées spectrales tourbillonnantes
        for (let k = 0; k < 6; k++) {
          const a = sp.t * 11 + k * (Math.PI / 3);
          const rad = 1.05 + Math.sin(p * Math.PI) * 0.45;
          out.push({ x: tx + Math.cos(a) * rad, y: 0.85 + Math.sin(a * 2) * 0.45, z: Math.sin(a) * rad, sx: 0.16, sy: 0.96, sz: 0.12, color: [0.76, 0.94, 1.0], emissive: 1.4 });
        }
      } else if (sp.id === 7) {
        // Pluie de Météores (5 météores colossaux tombant en diagonale !)
        for (let m = 0; m < 5; m++) {
          const delay = m * 0.16;
          const mp = (sp.t - delay) / 0.72;
          if (mp >= 0 && mp <= 1.2) {
            const mx = tx - 2.4 + m * 0.95 + (1 - mp) * -2.2;
            const my = Math.max(0.25, (1 - mp) * 7.8);
            const mz = ((m % 3) - 1) * 0.9;
            out.push({ x: mx, y: my, z: mz, sx: 0.72, sy: 0.72, sz: 0.72, color: [0.22, 0.12, 0.10], emissive: 0.2 });
            out.push({ x: mx, y: my, z: mz, sx: 0.84, sy: 0.56, sz: 0.56, color: [1.0, 0.36, 0.05], emissive: 1.5 });
            out.push({ x: mx - 0.35, y: my + 0.55, z: mz, sx: 0.42, sy: 0.85, sz: 0.42, color: [1.0, 0.72, 0.16], emissive: 1.4 });
          }
        }
      } else if (sp.id === 8) {
        // Jugement Céleste : pilier solaire gigantesque & halos
        const w = Math.sin(p * Math.PI) * 1.45;
        if (w > 0.08) {
          out.push({ x: tx, y: 4.0, z: 0, sx: w, sy: 8.6, sz: w, color: [1.0, 0.92, 0.42], emissive: 1.6 });
          for (let h = 0; h < 2; h++) {
            const hy = 0.5 + ((p * 2.5 + h * 0.5) % 1) * 5.0;
            for (let k = 0; k < 8; k++) {
              const a = k * (Math.PI / 4) + sp.t * 4;
              out.push({ x: tx + Math.cos(a) * (w + 0.65), y: hy, z: Math.sin(a) * (w + 0.65), sx: 0.28, sy: 0.18, sz: 0.28, color: [1.0, 0.98, 0.72], emissive: 1.5 });
            }
          }
        }
      } else if (sp.id === 9) {
        // Supernova Astrale : implosion puis onde de choc cosmique massive !
        if (p < 0.35) {
          const core = 0.3 + p * 3.8;
          out.push({ x: tx, y: 1.4, z: 0, sx: core, sy: core, sz: core, color: [1.0, 0.92, 0.55], emissive: 1.6 });
          for (let k = 0; k < 10; k++) {
            const a = sp.t * 9 + k * 0.628;
            const d = (1 - p / 0.35) * 4.0;
            out.push({ x: tx + Math.cos(a) * d, y: 1.4 + Math.sin(a * 1.5) * d * 0.5, z: Math.sin(a) * d, sx: 0.25, sy: 0.25, sz: 0.25, color: [0.65, 0.88, 1.0], emissive: 1.5 });
          }
        } else {
          const blast = (p - 0.35) / 0.65;
          const ringR = 0.6 + blast * 6.5;
          for (let k = 0; k < 18; k++) {
            const a = k * ((Math.PI * 2) / 18) + blast * 1.5;
            out.push({ x: tx + Math.cos(a) * ringR, y: 0.55 + Math.sin(blast * Math.PI) * 1.2, z: Math.sin(a) * ringR, sx: 0.48, sy: 0.48, sz: 0.48, color: k % 2 === 0 ? [1.0, 0.82, 0.22] : [0.46, 0.90, 1.0], emissive: 1.5 });
          }
        }
      }

      if (sp.t >= sp.dur) {
        activeSpells.splice(i, 1);
      }
    }
  }

  function resizeIfNeeded() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h };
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
    };
  }

  function renderFrame(rawArr, dtSec) {
    const dt = Math.min(0.05, Math.max(0.001, dtSec || 0.016));
    const st = parseRenderArray(rawArr);
    const { w, h } = resizeIfNeeded();

    const cacheKey = `${st.zoneId}-${st.forgeLvl}-${st.marketLvl}-${st.towerLvl}-${st.innLvl}`;
    if (cacheKey !== envCacheKey) {
      envCacheKey = cacheKey;
      envVoxels = buildEnvironmentVoxels(st.zoneId, st.forgeLvl, st.marketLvl, st.towerLvl, st.innLvl);
    }

    const voxels = envVoxels.slice();

    // Éléments animés du village (eau de fontaine, cristal de la Tour, fumée de la Forge)
    if (st.inVillage) {
      const t = st.time;
      voxels.push({ x: 0, y: 1.38 + Math.sin(t * 6) * 0.14, z: 0, sx: 0.24, sy: 0.36, sz: 0.24, color: [0.46, 0.88, 1.0], emissive: 0.75 });
      const towerH = 2.6 + Math.min(st.towerLvl, 8) * 0.42;
      voxels.push({ x: 1.4, y: towerH + 2.15 + Math.sin(t * 3.0) * 0.18, z: -3.0, sx: 0.42, sy: 0.42, sz: 0.42, color: [0.45, 0.90, 1.0], emissive: 1.4 });
      const smokeY = 2.8 + Math.min(st.forgeLvl, 6) * 0.18 + ((t * 1.4) % 1.4);
      voxels.push({ x: -5.4 + Math.sin(t * 2.5) * 0.15, y: smokeY, z: -3.1, sx: 0.42, sy: 0.36, sz: 0.42, color: [0.68, 0.66, 0.64], emissive: 0 });
    }

    appendHeroVoxels(voxels, st, st.time);
    appendPetVoxels(voxels, st, st.time);
    appendMonsterVoxels(voxels, st, st.time);

    // Mise à jour particules
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy -= pt.grav * dt;
      pt.x += pt.vx * dt;
      pt.y = Math.max(0.08, pt.y + pt.vy * dt);
      pt.z += pt.vz * dt;
      const s = pt.size * Math.max(0.25, pt.life / pt.maxLife);
      voxels.push({ x: pt.x, y: pt.y, z: pt.z, sx: s, sy: s, sz: s, color: pt.color, emissive: pt.emissive });
    }

    updateAndAppendSpells(voxels, dt);
    skyDarken = Math.max(0, skyDarken - dt * 0.9);

    const pal = BIOME_PALETTES[st.zoneId] || BIOME_PALETTES[0];
    const shakeAmt = Math.min(0.45, st.shakeSec * 0.85);
    const sxOff = (Math.random() - 0.5) * shakeAmt;
    const syOff = (Math.random() - 0.5) * shakeAmt;

    const count = Math.min(voxels.length, MAX_INSTANCES);
    if (gl && program) {
      for (let i = 0; i < count; i++) {
        const v = voxels[i];
        const o = i * INSTANCE_FLOATS;
        instData[o + 0] = v.x;
        instData[o + 1] = v.y;
        instData[o + 2] = v.z;
        instData[o + 3] = v.sx;
        instData[o + 4] = v.sy;
        instData[o + 5] = v.sz;
        instData[o + 6] = v.color[0];
        instData[o + 7] = v.color[1];
        instData[o + 8] = v.color[2];
        instData[o + 9] = v.emissive || 0;
      }

      const dark = 1.0 - skyDarken * 0.58;
      gl.viewport(0, 0, w, h);
      gl.clearColor(
        ((pal.skyTop[0] + pal.skyBottom[0]) * 0.5) * dark,
        ((pal.skyTop[1] + pal.skyBottom[1]) * 0.5) * dark,
        ((pal.skyTop[2] + pal.skyBottom[2]) * 0.5) * dark,
        1.0
      );
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const dist = st.inVillage ? 13.8 : 11.4;
      const baseYaw = st.inVillage ? 0.08 : 0.0;
      const yaw = baseYaw + camYaw;
      const eye = [Math.sin(yaw) * dist + sxOff, (st.inVillage ? 7.6 : 6.0) + syOff, Math.cos(yaw) * dist];
      const target = [st.inVillage ? 0.0 : 0.45, st.inVillage ? 0.9 : 0.85, st.inVillage ? -0.6 : 0.0];
      const proj = mat4Perspective((40 * Math.PI) / 180, w / h, 0.2, 60.0);
      const view = mat4LookAt(eye, target, [0, 1, 0]);
      const vp = mat4Mul(proj, view);

      gl.useProgram(program);
      gl.uniformMatrix4fv(uniforms.uVP, false, vp);
      gl.uniform3fv(uniforms.uSunDir, pal.sunDir);
      gl.uniform3f(uniforms.uSunColor, pal.sunColor[0] * dark, pal.sunColor[1] * dark, pal.sunColor[2] * dark);
      gl.uniform3fv(uniforms.uAmbient, pal.ambient);

      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData.subarray(0, count * INSTANCE_FLOATS));
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
      gl.bindVertexArray(null);
    } else if (ctx2d) {
      // Secours Canvas 2D isométrique si WebGL2 indisponible
      const c = ctx2d;
      c.fillStyle = `rgb(${Math.round(pal.skyBottom[0] * 180)}, ${Math.round(pal.skyBottom[1] * 180)}, ${Math.round(pal.skyBottom[2] * 180)})`;
      c.fillRect(0, 0, w, h);
      const scale = Math.min(w, h) / 14;
      const cx = w * 0.5 + sxOff * 20;
      const cy = h * 0.58 + syOff * 20;
      const sorted = voxels.slice(0, count).sort((a, b) => (a.z + a.x * 0.2 + a.y * 0.1) - (b.z + b.x * 0.2 + b.y * 0.1));
      for (const v of sorted) {
        const px = cx + (v.x - v.z * 0.25) * scale;
        const py = cy + (v.z * 0.45 - v.y) * scale;
        const sw = v.sx * scale;
        const sh = v.sy * scale;
        c.fillStyle = `rgb(${Math.min(255, Math.round(v.color[0] * 255))},${Math.min(255, Math.round(v.color[1] * 255))},${Math.min(255, Math.round(v.color[2] * 255))})`;
        c.fillRect(px - sw * 0.5, py - sh * 0.5, sw, sh);
      }
    }
  }

  return {
    isWebGL2: () => Boolean(gl),
    renderFrame,
    handleFxEvent,
    triggerSpellVfx,
    spawnFloatingText,
    resetCamera() {
      camYaw = 0;
    },
  };
}
