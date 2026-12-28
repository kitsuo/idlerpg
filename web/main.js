// Boucle principale de Valbrume : charge Blood Wasm, lance le rendu 2D Pixel Art 60 FPS, l'audio et la sauvegarde.

import { createGameBridge } from './wasm_bridge.js';
import { createPixelRenderer } from './pixel_renderer.js';
import { createAudio } from './audio.js';
import { pxIcon } from './pixel_icons.js';
import { fmt, renderDrawer, renderHotbar } from './ui.js';

const SAVE_KEY = 'valbrume_save_v1';
const SAVE_TS_KEY = 'valbrume_save_ts_v1';

const uiState = {
  tab: 'world',
  worldSub: 'zones',
  forgeSub: 'craft',
  heroSub: 'talents',
  expZone: 1,
  craftSlot: 0,
  craftWeapon: 0,
  craftTier: 0,
  craftCat: 0,
};

let bridge = null;
let renderer = null;
const audio = createAudio();
let snap = null;
let lastFrameMs = performance.now();
let hudAccMs = 0;
let drawerDirty = true;
let drawerAccMs = 0;
let saveAccMs = 0;

const $ = (id) => document.getElementById(id);

const STANCE_LABELS = ['Équilibrée', 'Offensive', 'Défensive'];

function showModal(html) {
  const bd = $('modal-backdrop');
  const card = $('modal-card');
  card.innerHTML = html;
  bd.classList.remove('hidden');
  card.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => bd.classList.add('hidden'));
  });
  return card;
}

function saveToStorage() {
  if (!bridge) return;
  try {
    const raw = bridge.getSaveString();
    if (raw) {
      localStorage.setItem(SAVE_KEY, raw);
      localStorage.setItem(SAVE_TS_KEY, String(Date.now()));
    }
  } catch {
    // Ignore les erreurs de quota navigation privée
  }
}

function syncHud() {
  if (!snap) return;
  $('hud-lvl').textContent = `Niv. ${snap.level}`;
  $('hud-gold').innerHTML = `${pxIcon('coin', 14)}<span>${fmt(snap.gold)} Or</span>`;
  const sh = $('hud-shards');
  if (snap.ascension_shards > 0 || snap.lifetime_shards > 0) {
    sh.style.display = 'inline-flex';
    sh.innerHTML = `${pxIcon('shard', 14)}<span>${fmt(snap.ascension_shards)}</span>`;
  } else {
    sh.style.display = 'none';
  }

  const z = snap.zones[snap.zone_id];
  const zoneChip = $('stage-zone-chip');
  zoneChip.classList.toggle('in-rift', Boolean(snap.in_rift));
  if (snap.in_village) {
    zoneChip.innerHTML = `<strong>Valbrume</strong> <span style="white-space:nowrap">• Village</span>`;
  } else if (snap.in_rift) {
    const tStr = snap.rift_timer_ms > 0 ? ` • ${Math.ceil(snap.rift_timer_ms / 1000)}s` : '';
    zoneChip.innerHTML = `<strong>Faille</strong> <span style="white-space:nowrap">• Étage ${snap.rift_floor}${tStr}</span>${snap.combo_count > 1 ? ` <span style="white-space:nowrap">• ${snap.combo_count}×</span>` : ''}`;
  } else {
    zoneChip.innerHTML = `<strong>${z ? z.name : 'Zone'}</strong> <span style="white-space:nowrap">• Vague ${snap.wave}/10</span>${snap.combo_count > 1 ? ` <span style="white-space:nowrap">• ${snap.combo_count}×</span>` : ''}`;
  }

  const stPill = $('stage-stance-pill');
  if (stPill) {
    const stId = snap.stance || 0;
    stPill.textContent = STANCE_LABELS[stId] || 'Équilibrée';
    stPill.classList.toggle('off', stId === 1);
    stPill.classList.toggle('def', stId === 2);
  }
  const streakEl = $('stage-streak-badge');
  if (streakEl) {
    if (!snap.in_village && (snap.kill_streak || 0) >= 2) {
      streakEl.style.display = 'inline-flex';
      streakEl.textContent = `${snap.kill_streak}× série`;
    } else {
      streakEl.style.display = 'none';
    }
  }

  const mw = $('monster-bar-wrap');
  if (!snap.in_village && snap.monster && snap.monster.alive) {
    mw.style.display = 'block';
    const isElite = snap.monster.variant === 1;
    const isMimic = snap.monster.variant === 2;
    mw.classList.toggle('is-boss', Boolean(snap.monster.is_boss));
    mw.classList.toggle('is-elite', isElite);
    mw.classList.toggle('is-mimic', isMimic);
    const leadIcon = snap.monster.is_boss ? pxIcon('crown', 13) : (isMimic ? pxIcon('coin', 12) : (isElite ? pxIcon('spark_star', 12) : ''));
    $('monster-name').innerHTML = `${leadIcon}<span>${snap.monster.name}</span>`;
    const tags = [];
    if (snap.monster.burn) tags.push(pxIcon('burn', 12));
    if (snap.monster.slow) tags.push(pxIcon('slow', 12));
    if (snap.monster.stun) tags.push(pxIcon('stun', 12));
    if (snap.monster.shatter) tags.push(pxIcon('shatter', 12));
    $('monster-tags').innerHTML = tags.join('');

    const varBadge = $('monster-variant-badge');
    if (varBadge) {
      if (isElite && snap.monster.affix_name) {
        varBadge.style.display = 'block';
        varBadge.textContent = `Élite • ${snap.monster.affix_name}`;
      } else if (isMimic && snap.monster.flee_rem_ms > 0) {
        varBadge.style.display = 'block';
        varBadge.textContent = `Fuit dans ${(snap.monster.flee_rem_ms / 1000).toFixed(1)}s !`;
      } else {
        varBadge.style.display = 'none';
      }
    }

    const chWrap = $('boss-charge-wrap');
    if (chWrap) {
      if ((snap.monster.charge_pct || 0) > 0) {
        chWrap.style.display = 'block';
        $('boss-charge-fill').style.width = `${snap.monster.charge_pct}%`;
      } else {
        chWrap.style.display = 'none';
      }
    }

    const mpct = Math.max(0, Math.min(100, (snap.monster.hp / Math.max(1, snap.monster.max_hp)) * 100));
    $('monster-hp-fill').style.width = `${mpct}%`;
    $('monster-hp-txt').textContent = `${fmt(snap.monster.hp)} / ${fmt(snap.monster.max_hp)}`;
  } else {
    mw.style.display = 'none';
  }

  const hpPct = Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.max_hp)) * 100));
  const shPct = Math.max(0, Math.min(100, (snap.shield_hp / Math.max(1, snap.max_hp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (snap.mp / Math.max(1, snap.max_mp)) * 100));
  $('hero-hp-fill').style.width = `${hpPct}%`;
  const shEl = $('hero-shield-fill');
  shEl.style.display = shPct > 0 ? 'block' : 'none';
  shEl.style.width = `${shPct}%`;
  $('hero-hp-txt').textContent = `PV ${fmt(snap.hp)}/${fmt(snap.max_hp)}${snap.shield_hp > 0 ? ` (+${fmt(snap.shield_hp)})` : ''}`;
  $('hero-mp-fill').style.width = `${mpPct}%`;
  $('hero-mp-txt').textContent = `PM ${fmt(snap.mp)}/${fmt(snap.max_mp)}`;

  const toast = $('status-toast');
  if (snap.last_message) toast.textContent = snap.last_message;

  const travelBtn = $('btn-travel-toggle');
  if (snap.in_village) {
    if (travelBtn.dataset.mode !== 'adv') {
      travelBtn.dataset.mode = 'adv';
      travelBtn.innerHTML = `${pxIcon('sword', 14)}<span>Aventure</span>`;
    }
    travelBtn.classList.remove('to-village');
  } else {
    if (travelBtn.dataset.mode !== 'vil') {
      travelBtn.dataset.mode = 'vil';
      travelBtn.innerHTML = `${pxIcon('village', 14)}<span>Village</span>`;
    }
    travelBtn.classList.add('to-village');
  }

  renderHotbar(
    $('hotbar-row'),
    snap,
    (slot) => sendCommand({ op: 'cast_spell', a: slot }),
    (slot) => sendCommand({ op: 'toggle_hotbar_auto', a: slot })
  );
}

const actions = {
  sendCommand,
  redrawDrawer() {
    if (!snap) return;
    renderDrawer($('drawer-scroll'), snap, uiState, actions);
    drawerDirty = false;
  },
  openExportModal() {
    const raw = bridge.getSaveString();
    const card = showModal(`
      <h2>Exporter la sauvegarde</h2>
      <div class="muted" style="margin-bottom:8px">Copiez ce code JSON pour sauvegarder ou transférer votre progression sur smartphone.</div>
      <textarea class="textarea-save" readonly>${raw}</textarea>
      <div class="btn-row">
        <button class="btn btn-primary" id="btn-copy-save" type="button">Copier</button>
        <button class="btn" data-close-modal type="button">Fermer</button>
      </div>
    `);
    card.querySelector('#btn-copy-save').addEventListener('click', () => {
      navigator.clipboard?.writeText(raw).catch(() => {});
      card.querySelector('#btn-copy-save').textContent = 'Copié !';
    });
  },
  openImportModal() {
    const card = showModal(`
      <h2>Importer une sauvegarde</h2>
      <div class="muted" style="margin-bottom:8px">Collez votre code JSON de sauvegarde ci-dessous :</div>
      <textarea class="textarea-save" id="import-json-input" placeholder='{"version":2,...}'></textarea>
      <div class="btn-row">
        <button class="btn btn-primary" id="btn-do-import" type="button">Charger</button>
        <button class="btn" data-close-modal type="button">Annuler</button>
      </div>
    `);
    card.querySelector('#btn-do-import').addEventListener('click', () => {
      const txt = card.querySelector('#import-json-input').value.trim();
      if (txt && bridge.loadSave(txt)) {
        saveToStorage();
        refreshAll(true);
        $('modal-backdrop').classList.add('hidden');
      } else {
        card.querySelector('#btn-do-import').textContent = 'JSON invalide';
      }
    });
  },
  confirmReset() {
    const card = showModal(`
      <h2>Recommencer la partie ?</h2>
      <div class="muted" style="margin-bottom:10px">Toute votre progression locale (héros, équipement, village) sera effacée.</div>
      <div class="btn-row">
        <button class="btn btn-danger" id="btn-confirm-reset" type="button">Réinitialiser</button>
        <button class="btn" data-close-modal type="button">Annuler</button>
      </div>
    `);
    card.querySelector('#btn-confirm-reset').addEventListener('click', () => {
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(SAVE_TS_KEY);
      sendCommand({ op: 'reset_game' });
      $('modal-backdrop').classList.add('hidden');
    });
  },
};

function processEvents(events, heroX) {
  for (const ev of events) {
    renderer.handleFxEvent(ev, heroX);
    if (ev.kind === 1) audio.hit(false);
    else if (ev.kind === 2) audio.hit(true);
    else if (ev.kind === 3) audio.monsterHit();
    else if (ev.kind === 4) audio.kill(Boolean(ev.crit));
    else if (ev.kind === 6) audio.spell(ev.spell_id);
    else if (ev.kind === 8 || ev.kind === 26) audio.levelUp();
    else if (ev.kind === 9 || ev.kind === 25) audio.craft(Boolean(ev.crit));
    else if (ev.kind === 10) audio.sell();
    else if (ev.kind === 11 || ev.kind === 22) audio.upgrade();
    else if (ev.kind === 12) audio.potion();
    else if (ev.kind === 21 || ev.kind === 23) audio.spell(5);
  }
}

function sendCommand(cmd) {
  if (!bridge) return;
  audio.unlock();
  bridge.command(cmd);
  const rState = bridge.getRenderState();
  processEvents(bridge.drainEvents(), rState[4]);
  refreshAll(true);
}

function refreshAll(forceDrawer = false) {
  if (!bridge) return;
  snap = bridge.getSnapshot();
  syncHud();
  if (forceDrawer || drawerDirty) {
    renderDrawer($('drawer-scroll'), snap, uiState, actions);
    drawerDirty = false;
  }
}

function setTab(tab) {
  uiState.tab = tab;
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  $('drawer-scroll').scrollTop = 0;
  actions.redrawDrawer();
}

function maybeShowOfflineModal() {
  if (!snap || !snap.offline || !snap.offline.active) return;
  const o = snap.offline;
  const mins = Math.max(1, Math.floor(o.elapsed_secs / 60));
  const card = showModal(`
    <h2>De retour à Valbrume !</h2>
    <div class="muted" style="margin-bottom:10px">Pendant vos <strong>${mins} min</strong> d'absence, votre héros a continué l'aventure :</div>
    <div class="stat-grid" style="margin-bottom:12px">
      <div class="stat-cell"><span>Monstres vaincus</span><strong>${fmt(o.kills)}</strong></div>
      <div class="stat-cell"><span>Or gagné</span><strong>+${fmt(o.gold_gained)}</strong></div>
      <div class="stat-cell"><span>XP gagnée</span><strong>+${fmt(o.xp_gained || 0)}</strong></div>
      <div class="stat-cell"><span>Ressources / Objets</span><strong>+${fmt(o.mats_found)} / +${fmt(o.items_found)}</strong></div>
    </div>
    <button class="btn btn-primary btn-block" id="btn-offline-ok" type="button">Récupérer le butin</button>
  `);
  card.querySelector('#btn-offline-ok').addEventListener('click', () => {
    $('modal-backdrop').classList.add('hidden');
    sendCommand({ op: 'dismiss_offline' });
  });
}

function frame(nowMs) {
  const dtMs = Math.min(100, Math.max(0, nowMs - lastFrameMs));
  lastFrameMs = nowMs;

  if (bridge && renderer) {
    bridge.tick(dtMs);
    const rState = bridge.getRenderState();
    const events = bridge.drainEvents();
    if (events.length > 0) {
      processEvents(events, rState[4]);
      drawerDirty = true;
    }
    renderer.renderFrame(rState, dtMs * 0.001);

    hudAccMs += dtMs;
    drawerAccMs += dtMs;
    saveAccMs += dtMs;

    if (hudAccMs >= 110) {
      hudAccMs = 0;
      snap = bridge.getSnapshot();
      syncHud();
    }
    if (drawerAccMs >= 1000) {
      const liveTab = uiState.tab === 'world' || uiState.tab === 'bag';
      if (liveTab || (drawerDirty && uiState.tab === 'hero')) {
        drawerAccMs = 0;
        actions.redrawDrawer();
      }
    }
    if (saveAccMs >= 10_000) {
      saveAccMs = 0;
      saveToStorage();
    }
  }

  requestAnimationFrame(frame);
}

async function boot() {
  try {
    // Hydrate unified 16x16 pixel-art icons across nav tabs and audio button
    document.querySelectorAll('[data-icon]').forEach((el) => {
      el.innerHTML = pxIcon(el.dataset.icon, 18);
    });
    $('btn-audio').innerHTML = pxIcon('sound_on', 18);

    bridge = await createGameBridge('./game.wasm');
    renderer = createPixelRenderer($('game-canvas'), $('float-layer'), () => {
      audio.unlock();
      if (!snap) return;
      if (snap.in_village) {
        sendCommand({ op: 'travel', a: Math.max(1, snap.last_zone_id || 1) });
      } else {
        sendCommand({ op: 'tap_attack' });
      }
    });

    // Charge sauvegarde locale + gains hors ligne
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      bridge.loadSave(saved);
      const lastTs = Number(localStorage.getItem(SAVE_TS_KEY) || '0');
      if (lastTs > 0) {
        const elapsedSecs = Math.floor((Date.now() - lastTs) / 1000);
        if (elapsedSecs >= 60) {
          bridge.simulateOffline(elapsedSecs);
        }
      }
    }

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.unlock();
        setTab(btn.dataset.tab);
      });
    });

    $('btn-travel-toggle').addEventListener('click', () => {
      audio.unlock();
      if (!snap) return;
      if (snap.in_village) sendCommand({ op: 'travel', a: Math.max(1, snap.last_zone_id || 1) });
      else sendCommand({ op: 'travel', a: 0 });
    });

    $('stage-stance-pill')?.addEventListener('click', () => {
      if (!snap) return;
      const next = ((snap.stance || 0) + 1) % 3;
      sendCommand({ op: 'set_stance', a: next });
    });

    $('btn-audio').addEventListener('click', () => {
      const next = !audio.isMuted();
      audio.setMuted(next);
      $('btn-audio').innerHTML = pxIcon(next ? 'sound_off' : 'sound_on', 18);
      if (!next) audio.unlock();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) saveToStorage();
    });
    window.addEventListener('pagehide', saveToStorage);

    refreshAll(true);
    maybeShowOfflineModal();
    $('loading-screen').classList.add('hidden');
    lastFrameMs = performance.now();
    requestAnimationFrame(frame);
  } catch (err) {
    $('loading-msg').textContent = `Erreur : ${err.message}`;
  }
}

boot();
