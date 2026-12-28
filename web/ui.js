// Rendu des 5 onglets de l'interface (Monde, Sac, Forge, Sorts, Héros) et aperçu des recettes de forge.
import { pxIcon } from './pixel_icons.js';

const SLOT_NAMES = ['Arme', 'Main gauche', 'Casque', 'Armure', 'Bottes', 'Anneau'];
const WEAPON_NAMES = ['Épée', 'Hache', 'Dagues', 'Bâton', 'Marteau'];
const TIER_NAMES = ['Bois & Cuir', 'Cuivre', 'Fer', 'Acier Runique', 'Mithril', 'Draconium'];
const RARITY_NAMES = ['Commun', 'Peu commun', 'Rare', 'Épique', 'Légendaire'];
const CATALYST_NAMES = ['Aucun', 'Pierre de Braise', 'Cristal de Givre', 'Cœur de Chêne', 'Plume de Vent', 'Sceau de Fortune'];

export function fmt(n) {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)}k`;
  return Math.floor(num).toLocaleString('fr-FR');
}

function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function computeCraftPreview(slot, weaponKind, tier, cat) {
  const primaryMat = [2, 3, 6, 7, 10, 17][tier];
  let secondaryMat;
  if (tier === 0) secondaryMat = (slot === 3 || slot === 4) ? 1 : 0;
  else if (tier === 1) secondaryMat = slot === 0 ? 4 : 1;
  else if (tier === 2) secondaryMat = slot === 5 ? 8 : 5;
  else if (tier === 3) secondaryMat = (slot === 1 || slot === 5) ? 9 : 11;
  else if (tier === 4) secondaryMat = slot === 0 ? 16 : 9;
  else secondaryMat = slot === 0 ? 16 : 12;

  const baseGold = [25, 65, 165, 420, 1050, 2600][tier];
  const slotMult = [12000, 10000, 9500, 11500, 9000, 11000][slot];
  const gold = Math.floor((baseGold * slotMult) / 10000) + (cat !== 0 ? 40 * (tier + 1) : 0);
  const pQty = slot === 0 ? (weaponKind === 4 ? 6 + tier : 4 + tier) : slot === 3 ? 5 + tier : (slot === 1 ? 4 + tier : (slot === 5 ? 2 + tier : 3 + tier));
  const reqs = [
    { mat_id: primaryMat, qty: pQty },
    { mat_id: secondaryMat, qty: 2 + Math.floor(tier / 2) },
  ];
  if (slot === 0 && weaponKind === 3) reqs.push({ mat_id: 8, qty: 1 + tier });
  if (slot === 5 && tier >= 1) reqs.push({ mat_id: 8, qty: 1 + Math.floor(tier / 2) });
  if (cat === 1) reqs.push({ mat_id: 13, qty: 1 });
  else if (cat === 2) reqs.push({ mat_id: 14, qty: 1 });
  else if (cat === 3) reqs.push({ mat_id: 2, qty: 6 });
  else if (cat === 4) reqs.push({ mat_id: 11, qty: 2 });
  else if (cat === 5) reqs.push({ mat_id: 16, qty: 1 });

  let setName = '';
  if ((tier === 1 || tier === 2) && cat === 4) setName = 'Chasseur de Sylvombre';
  else if ((tier === 1 || tier === 2) && cat === 3) setName = 'Garde de Fer-Rouge';
  else if (tier === 3 && cat === 2) setName = 'Archimage des Brumes';
  else if (tier === 3 && cat === 3) setName = 'Garde de Fer-Rouge';
  else if (tier === 3 && cat === 4) setName = 'Chasseur de Sylvombre';
  else if (tier === 4 && cat === 2) setName = 'Archimage des Brumes';
  else if (tier === 4 && (cat === 1 || cat === 5)) setName = 'Tueur de Dragons';
  else if (tier >= 5) setName = cat === 2 ? 'Archimage des Brumes' : 'Tueur de Dragons';

  const forgeReq = [1, 1, 2, 3, 4, 5][tier];
  return { gold, reqs, setName, forgeReq };
}

function itemStatLine(it) {
  const sc = 1 + (it.enhance_level || 0) * 0.12;
  const parts = [];
  if (it.atk > 0) parts.push(`ATK +${Math.floor(it.atk * sc)}`);
  if (it.mag > 0) parts.push(`MAG +${Math.floor(it.mag * sc)}`);
  if (it.def > 0) parts.push(`DEF +${Math.floor(it.def * sc)}`);
  if (it.hp > 0) parts.push(`PV +${Math.floor(it.hp * sc)}`);
  if (it.mp > 0) parts.push(`PM +${Math.floor(it.mp * sc)}`);
  if (it.crit_bps > 0) parts.push(`Crit +${(it.crit_bps / 100).toFixed(1)}%`);
  if (it.speed_bps > 0) parts.push(`Vit +${(it.speed_bps / 100).toFixed(0)}%`);
  if (it.gold_bps > 0) parts.push(`Or +${(it.gold_bps / 100).toFixed(0)}%`);
  if (it.loot_bps > 0) parts.push(`Butin +${(it.loot_bps / 100).toFixed(0)}%`);
  if (it.lifesteal_bps > 0) parts.push(`Vol +${(it.lifesteal_bps / 100).toFixed(1)}%`);
  if (it.mp_regen > 0) parts.push(`+${it.mp_regen} PM/s`);
  if (it.cd_bps > 0) parts.push(`CD -${(it.cd_bps / 100).toFixed(0)}%`);
  return parts.join(' • ');
}

function reqChipsHtml(snap, gold, reqs) {
  const gOk = snap.gold >= gold;
  let html = `<span class="req-chip ${gOk ? 'ok' : 'miss'}">${fmt(gold)} Or</span>`;
  for (const r of reqs) {
    const m = snap.materials[r.mat_id];
    const have = m ? m.qty : 0;
    const ok = have >= r.qty;
    html += `<span class="req-chip ${ok ? 'ok' : 'miss'}">${esc(m ? m.name : `?${r.mat_id}`)} ${have}/${r.qty}</span>`;
  }
  return html;
}

function canAfford(snap, gold, reqs) {
  if (snap.gold < gold) return false;
  for (const r of reqs) {
    const m = snap.materials[r.mat_id];
    if (!m || m.qty < r.qty) return false;
  }
  return true;
}

export function renderHotbar(container, snap, onCast, onToggleAuto) {
  if (!container) return;
  const slots = snap.hotbar || [];

  // Crée les 4 boutons une seule fois afin de ne jamais perdre un tap tactile pendant le rafraîchissement.
  if (container.children.length !== slots.length) {
    container.innerHTML = slots
      .map((h) => `
        <button class="spell-slot-btn" data-slot="${h.slot}" type="button">
          <span class="auto-dot" data-auto-slot="${h.slot}"></span>
          <span class="cd-overlay"></span>
          <span class="spell-slot-icon"></span>
          <span class="spell-slot-name"></span>
          <span class="spell-slot-sub"></span>
        </button>`)
      .join('');

    container.querySelectorAll('.spell-slot-btn').forEach((btn) => {
      const slot = Number(btn.dataset.slot);
      btn.addEventListener('click', (ev) => {
        const autoEl = ev.target.closest('[data-auto-slot]');
        if (autoEl) {
          ev.stopPropagation();
          onToggleAuto(slot);
          return;
        }
        onCast(slot);
      });
    });
  }

  for (let i = 0; i < slots.length; i++) {
    const h = slots[i];
    const btn = container.children[i];
    const dot = btn.querySelector('.auto-dot');
    const cd = btn.querySelector('.cd-overlay');
    const icon = btn.querySelector('.spell-slot-icon');
    const name = btn.querySelector('.spell-slot-name');
    const sub = btn.querySelector('.spell-slot-sub');

    if (h.spell_id >= 10) {
      btn.className = 'spell-slot-btn empty';
      btn.title = 'Emplacement de sort vide';
      dot.className = 'auto-dot';
      cd.style.height = '0%';
      if (btn.dataset.iconKey !== 'empty') {
        btn.dataset.iconKey = 'empty';
        icon.innerHTML = pxIcon('empty', 16);
      }
      name.textContent = 'Vide';
      sub.textContent = '';
    } else {
      const cdPct = h.cd_rem_ms > 0 ? Math.min(100, (h.cd_rem_ms / Math.max(1, h.cd_total_ms)) * 100) : 0;
      const cdLabel = h.cd_rem_ms > 0 ? `${(h.cd_rem_ms / 1000).toFixed(1)}s` : `${h.mp_cost} PM`;
      const iconKey = `spell_${h.spell_id}`;
      btn.className = `spell-slot-btn${h.ready ? ' ready' : ''}`;
      btn.title = `${h.name} (pastille verte = lancement auto)`;
      dot.className = `auto-dot${h.auto_cast ? ' on' : ''}`;
      cd.style.height = `${cdPct}%`;
      if (btn.dataset.iconKey !== iconKey) {
        btn.dataset.iconKey = iconKey;
        icon.innerHTML = pxIcon(iconKey, 16);
      }
      name.textContent = h.name.split(' ')[0];
      sub.textContent = cdLabel;
    }
  }
}

export function renderDrawer(container, snap, uiState, actions) {
  if (!container || !snap) return;
  const tab = uiState.tab;

  if (tab === 'world') {
    container.innerHTML = renderWorldTab(snap);
  } else if (tab === 'bag') {
    container.innerHTML = renderBagTab(snap);
  } else if (tab === 'forge') {
    container.innerHTML = renderForgeTab(snap, uiState);
  } else if (tab === 'spells') {
    container.innerHTML = renderSpellsTab(snap);
  } else {
    container.innerHTML = renderHeroTab(snap, uiState);
  }

  bindDrawerEvents(container, uiState, actions);
}

function renderWorldTab(snap) {
  const zonesHtml = snap.zones
    .filter((z) => z.id > 0)
    .map((z) => {
      const active = !snap.in_village && snap.zone_id === z.id;
      const badge = z.boss_cleared
        ? '<span class="badge badge-ok">Boss vaincu</span>'
        : z.unlocked
        ? `<span class="badge badge-gold">Niv. ${z.rec_level}+</span>`
        : '<span class="badge">Verrouillé</span>';
      return `
        <div class="card">
          <div class="card-row">
            <div class="card-main">
              <div class="card-title">${esc(z.name)} ${badge}</div>
              <div class="card-sub">${esc(z.subtitle)}</div>
              <div class="card-sub" style="color:#c9b489;margin-top:2px">Butin : ${esc(z.drop_hint)}</div>
            </div>
            <button class="btn ${active ? 'btn-ok' : 'btn-ember'}" data-cmd="travel" data-a="${z.id}" ${!z.unlocked ? 'disabled' : ''}>
              ${active ? 'En cours' : 'Explorer'}
            </button>
          </div>
        </div>`;
    })
    .join('');

  const bldHtml = snap.buildings
    .map((b) => {
      const afford = b.level < b.max_level && canAfford(snap, b.upgrade_gold, b.upgrade_reqs);
      return `
        <div class="card">
          <div class="card-row">
            <div class="card-main">
              <div class="card-title">${esc(b.name)} <span class="badge badge-gold">Niv. ${b.level}</span></div>
              <div class="card-sub">${esc(b.desc)}</div>
              <div class="card-sub" style="color:#8cd9a1;margin-top:2px">${esc(b.bonus_label)}</div>
            </div>
            <button class="btn btn-primary btn-sm" data-cmd="upgrade_building" data-a="${b.id}" ${!afford ? 'disabled' : ''}>
              ${b.level >= b.max_level ? 'Max' : 'Améliorer'}
            </button>
          </div>
          ${b.level < b.max_level ? `<div class="req-list">${reqChipsHtml(snap, b.upgrade_gold, b.upgrade_reqs)}</div>` : ''}
        </div>`;
    })
    .join('');

  const petsHtml = snap.pets
    .map((p) => {
      const m = snap.materials[p.unlock_mat_id];
      const afford = !p.unlocked && snap.gold >= p.unlock_gold && (m ? m.qty >= p.unlock_mat_qty : false);
      return `
        <div class="card">
          <div class="card-row">
            <div class="card-main">
              <div class="card-title">${esc(p.name)} ${p.active ? '<span class="badge badge-ok">Actif</span>' : ''}</div>
              <div class="card-sub">${esc(p.desc)}</div>
            </div>
            <button class="btn ${p.active ? 'btn-ok' : p.unlocked ? 'btn-primary' : 'btn-ember'} btn-sm" data-cmd="select_pet" data-a="${p.id}" ${!p.unlocked && !afford ? 'disabled' : ''}>
              ${p.active ? 'Actif' : p.unlocked ? 'Choisir' : 'Adopter'}
            </button>
          </div>
          ${!p.unlocked ? `<div class="req-list">${reqChipsHtml(snap, p.unlock_gold, [{ mat_id: p.unlock_mat_id, qty: p.unlock_mat_qty }])}</div>` : ''}
        </div>`;
    })
    .join('');

  return `
    <h2 class="section-title">
      <span>Village de Valbrume</span>
      <button class="btn btn-sm ${snap.in_village ? 'btn-ok' : 'btn-primary'}" data-cmd="travel" data-a="0">
        ${snap.in_village ? 'Au village' : 'Rentrer'}
      </button>
    </h2>
    <div class="toggle-grid">
      <button class="toggle-pill ${snap.auto_boss ? 'on' : ''}" data-cmd="toggle_auto_boss" type="button">
        <span>Auto-Boss (v.10)</span><span>${snap.auto_boss ? 'ON' : 'OFF'}</span>
      </button>
      <button class="toggle-pill ${snap.auto_retreat ? 'on' : ''}" data-cmd="toggle_auto_retreat" type="button">
        <span>Retraite auto</span><span>${snap.auto_retreat ? 'ON' : 'OFF'}</span>
      </button>
      <button class="toggle-pill ${snap.auto_cast_all ? 'on' : ''}" data-cmd="toggle_auto_cast_all" type="button">
        <span>Sorts auto</span><span>${snap.auto_cast_all ? 'ON' : 'OFF'}</span>
      </button>
      <button class="toggle-pill ${snap.auto_sell_common ? 'on' : ''}" data-cmd="toggle_auto_sell" type="button">
        <span>Vente auto T0</span><span>${snap.auto_sell_common ? 'ON' : 'OFF'}</span>
      </button>
    </div>

    <h2 class="section-title"><span>Zones d'aventure</span><span class="muted">Vague ${snap.wave}/10</span></h2>
    ${zonesHtml}

    <h2 class="section-title"><span>Bâtiments du village</span></h2>
    ${bldHtml}

    <h2 class="section-title"><span>Familiers compagnons</span></h2>
    ${petsHtml}

    <h2 class="section-title"><span>Autel d'Ascension</span></h2>
    <div class="card">
      <div class="card-sub">
        Éclats actuels : <strong style="color:#7ce4ff;display:inline-flex;align-items:center;gap:3px">${snap.ascension_shards} ${pxIcon('shard', 12)}</strong>
        (+${snap.ascension_shards * 15}% stats, +${snap.ascension_shards * 20}% Or/Butin).<br>
        Accessible dès le Niv. 25 ou après le Boss des Mines.
      </div>
      <div class="btn-row">
        <button class="btn btn-primary btn-block" data-cmd="ascend" ${!snap.can_ascend ? 'disabled' : ''}>
          ${snap.can_ascend ? `${pxIcon('shard', 14)}<span>Ascension (+${snap.ascension_gain})</span>` : 'Ascension verrouillée'}
        </button>
      </div>
    </div>`;
}

function renderBagTab(snap) {
  const eqIds = new Set(snap.equipped.map((e) => e.id).filter((id) => id > 0));
  const equippedHtml = snap.equipped
    .map((it) => {
      if (!it.id) {
        return `<div class="card" style="padding:8px 10px;opacity:0.6"><div class="card-title">${SLOT_NAMES[it.slot]}</div><div class="card-sub">Vide</div></div>`;
      }
      return `
        <div class="card" style="padding:8px 10px">
          <div class="card-row">
            <div class="card-main">
              <div class="card-title rar-${it.rarity}">${esc(it.name)}${it.enhance_level > 0 ? ` +${it.enhance_level}` : ''}</div>
              <div class="card-sub">${SLOT_NAMES[it.slot]} • ${esc(itemStatLine(it))}</div>
            </div>
            <button class="btn btn-sm" data-cmd="unequip" data-a="${it.slot}">Retirer</button>
          </div>
        </div>`;
    })
    .join('');

  const bagItems = snap.inventory.filter((it) => !eqIds.has(it.id));
  const bagHtml = bagItems.length
    ? bagItems
        .map((it) => {
          return `
            <div class="card">
              <div class="card-row">
                <div class="card-main">
                  <div class="card-title rar-${it.rarity}">${esc(it.name)}${it.enhance_level > 0 ? ` +${it.enhance_level}` : ''}</div>
                  <div class="card-sub">${SLOT_NAMES[it.slot]} • ${RARITY_NAMES[it.rarity]}${it.set_id ? ' • Panoplie' : ''}</div>
                  <div class="card-sub" style="color:#ddd0bb">${esc(itemStatLine(it))}</div>
                </div>
              </div>
              <div class="btn-row">
                <button class="btn btn-primary btn-sm" data-cmd="equip" data-a="${it.id}">Équiper</button>
                <button class="btn btn-sm" data-cmd="lock_item" data-a="${it.id}">${pxIcon(it.locked ? 'lock' : 'unlock', 13)}<span>${it.locked ? 'Verrouillé' : 'Verrouiller'}</span></button>
                <button class="btn btn-danger btn-sm" data-cmd="salvage" data-a="${it.id}" ${it.locked ? 'disabled' : ''}>Recycler</button>
              </div>
            </div>`;
        })
        .join('')
    : '<div class="muted" style="margin-bottom:8px">Aucun équipement en réserve. Forgez-en à Valbrume !</div>';

  const ownedMats = snap.materials.filter((m) => m.qty > 0);
  const matsHtml = ownedMats.length
    ? ownedMats
        .map((m) => `
          <div class="card" style="padding:8px 10px">
            <div class="card-row">
              <div class="card-main">
                <div class="card-title">${esc(m.name)} <span class="badge badge-gold">×${fmt(m.qty)}</span></div>
                <div class="card-sub">${esc(m.category)} • ${fmt(m.sell_price)} Or/u • ${esc(m.zone_hint)}</div>
              </div>
              <div style="display:flex;gap:4px">
                <button class="btn btn-sm" data-cmd="sell_mat" data-a="${m.id}" data-b="1" ${!snap.in_village ? 'disabled' : ''}>×1</button>
                <button class="btn btn-primary btn-sm" data-cmd="sell_mat" data-a="${m.id}" data-b="0" ${!snap.in_village ? 'disabled' : ''}>Tout</button>
              </div>
            </div>
          </div>`)
        .join('')
    : '<div class="muted">Votre bourse de ressources est vide. Partez chasser des monstres !</div>';

  return `
    <h2 class="section-title"><span>Marché de Valbrume</span><span class="muted">Bonus vente +${Math.round(snap.stats.sell_bps / 100 - 100)}%</span></h2>
    <div class="card">
      ${!snap.in_village ? `<div class="card-sub" style="margin-bottom:6px;color:#ffb482">Vous devez être à Valbrume pour vendre votre butin.</div>` : ''}
      <div class="btn-row" style="margin-top:0">
        ${!snap.in_village ? `<button class="btn btn-ok btn-block" data-cmd="travel" data-a="0">Rentrer à Valbrume pour vendre</button>` : ''}
        <button class="btn btn-primary" style="flex:1" data-cmd="sell_all" data-flag="false" ${!snap.in_village || snap.total_loot_value === 0 ? 'disabled' : ''}>
          Vendre tout (+${fmt(snap.total_loot_value)} Or)
        </button>
        <button class="btn" style="flex:1" data-cmd="sell_all" data-flag="true" ${!snap.in_village || snap.surplus_loot_value === 0 ? 'disabled' : ''}>
          Surplus (+${fmt(snap.surplus_loot_value)} Or)
        </button>
      </div>
    </div>

    <h2 class="section-title"><span>Butin & Ressources</span></h2>
    ${matsHtml}

    <h2 class="section-title"><span>Équipement porté</span></h2>
    ${equippedHtml}

    <h2 class="section-title"><span>Sac d'équipement (${snap.inventory.length}/48)</span></h2>
    ${bagHtml}`;
}

function renderForgeTab(snap, uiState) {
  const sub = uiState.forgeSub;
  const subBar = `
    <div class="subtabs">
      <button class="subtab ${sub === 'craft' ? 'active' : ''}" data-forge-sub="craft" type="button">Forger</button>
      <button class="subtab ${sub === 'enhance' ? 'active' : ''}" data-forge-sub="enhance" type="button">Améliorer</button>
      <button class="subtab ${sub === 'alchemy' ? 'active' : ''}" data-forge-sub="alchemy" type="button">Alchimie</button>
    </div>`;

  if (!snap.in_village) {
    return `${subBar}
      <div class="card">
        <div class="card-title">Forge fermée hors du village</div>
        <div class="card-sub">Rentrez à Valbrume pour forger, renforcer vos armes ou brasser des potions.</div>
        <div class="btn-row"><button class="btn btn-ok btn-block" data-cmd="travel" data-a="0">Retourner à Valbrume</button></div>
      </div>`;
  }

  if (sub === 'alchemy') {
    const potHtml = snap.potions
      .map((p) => {
        const afford = canAfford(snap, p.brew_gold, p.reqs);
        return `
          <div class="card">
            <div class="card-row">
              <div class="card-main">
                <div class="card-title">${pxIcon(`potion_${p.id}`, 16)}<span>${esc(p.name)}</span><span class="badge badge-gold">Stock : ${p.qty}</span></div>
                <div class="card-sub">${esc(p.desc)}</div>
              </div>
            </div>
            <div class="req-list">${reqChipsHtml(snap, p.brew_gold, p.reqs)}</div>
            <div class="btn-row">
              <button class="btn btn-primary btn-sm" data-cmd="brew_potion" data-a="${p.id}" ${!afford ? 'disabled' : ''}>Brasser</button>
              <button class="btn btn-ok btn-sm" data-cmd="use_potion" data-a="${p.id}" ${p.qty === 0 ? 'disabled' : ''}>Boire</button>
            </div>
          </div>`;
      })
      .join('');
    return `${subBar}<h2 class="section-title"><span>Chaudron d'Alchimie</span></h2>${potHtml}`;
  }

  if (sub === 'enhance') {
    const listHtml = snap.inventory.length
      ? snap.inventory
          .map((it) => {
            const enhGold = (45 + it.tier * 65) * (it.enhance_level + 1);
            const enhEss = 1 + Math.floor(it.enhance_level / 2) + Math.floor(it.tier / 2);
            const canEnh = it.enhance_level < 10 && canAfford(snap, enhGold, [{ mat_id: 8, qty: enhEss }]);
            const refGold = 50 + it.tier * 80;
            const refEss = 2 + it.tier;
            const canRef = canAfford(snap, refGold, [{ mat_id: 8, qty: refEss }]);
            return `
              <div class="card">
                <div class="card-title rar-${it.rarity}">${esc(it.name)} <span class="badge badge-gold">+${it.enhance_level}/10</span></div>
                <div class="card-sub">${SLOT_NAMES[it.slot]} • ${esc(itemStatLine(it))}</div>
                <div class="req-list">${reqChipsHtml(snap, enhGold, [{ mat_id: 8, qty: enhEss }])}</div>
                <div class="btn-row">
                  <button class="btn btn-ember btn-sm" data-cmd="enhance" data-a="${it.id}" ${!canEnh ? 'disabled' : ''}>
                    ${it.enhance_level >= 10 ? 'Max +10' : 'Renforcer (+12%)'}
                  </button>
                  <button class="btn btn-sm" data-cmd="reforge" data-a="${it.id}" data-b="${uiState.craftCat}" ${!canRef ? 'disabled' : ''}>
                    Reforger (${refGold} Or, ${refEss} Ess.)
                  </button>
                </div>
              </div>`;
          })
          .join('')
      : '<div class="muted">Forgez d\'abord un équipement.</div>';
    return `${subBar}
      <h2 class="section-title"><span>Renforcement & Reforge</span></h2>
      <div class="card">
        <div class="card-sub">Les armes brillent d'une aura pixel dès +3 (cyan), +6 (braise) et +9 (or solaire) !</div>
      </div>
      ${listHtml}`;
  }

  // Sous-onglet Forger
  const prev = computeCraftPreview(uiState.craftSlot, uiState.craftWeapon, uiState.craftTier, uiState.craftCat);
  const forgeLvl = (snap.buildings[0] && snap.buildings[0].level) || 1;
  const lvlOk = forgeLvl >= prev.forgeReq;
  const afford = lvlOk && canAfford(snap, prev.gold, prev.reqs);
  const lastBanner = snap.last_crafted
    ? `<div class="card crafted-banner">
        <div class="card-sub">Dernière création</div>
        <div class="card-title rar-${snap.last_crafted.rarity}">${esc(snap.last_crafted.name)} (${RARITY_NAMES[snap.last_crafted.rarity]})</div>
        <div class="card-sub" style="color:#f0e3cd">${esc(itemStatLine(snap.last_crafted))}</div>
      </div>`
    : '';

  return `${subBar}
    ${lastBanner}
    <h2 class="section-title">
      <span>Atelier de Forge</span>
      <span class="muted">Forge Niv. ${forgeLvl} • Maîtrise ${snap.forge_level}</span>
    </h2>
    <div class="card">
      <div class="card-sub" style="margin-bottom:5px">Type d'équipement</div>
      <div class="grid-3">
        ${SLOT_NAMES.map((n, i) => `<button class="pick-btn ${uiState.craftSlot === i ? 'active' : ''}" data-craft-slot="${i}" type="button">${n}</button>`).join('')}
      </div>

      ${uiState.craftSlot === 0 ? `
        <div class="card-sub" style="margin:10px 0 5px">Archétype d'arme</div>
        <div class="grid-3">
          ${WEAPON_NAMES.map((n, i) => `<button class="pick-btn ${uiState.craftWeapon === i ? 'active' : ''}" data-craft-weapon="${i}" type="button">${n}</button>`).join('')}
        </div>` : ''}

      <div class="card-sub" style="margin:10px 0 5px">Matériau (Palier)</div>
      <div class="grid-3">
        ${TIER_NAMES.map((n, i) => `<button class="pick-btn ${uiState.craftTier === i ? 'active' : ''}" data-craft-tier="${i}" type="button">${n}</button>`).join('')}
      </div>

      <div class="card-sub" style="margin:10px 0 5px">Catalyseur / Rune optionnelle</div>
      <div class="grid-2">
        ${CATALYST_NAMES.map((n, i) => `<button class="pick-btn ${uiState.craftCat === i ? 'active' : ''}" data-craft-cat="${i}" type="button">${n}</button>`).join('')}
      </div>

      <div style="margin-top:12px">
        <div class="card-sub">
          ${!lvlOk ? `<span style="color:#ff9c94">Forge Niv. ${prev.forgeReq} requise !</span>` : `Forge Niv. ${prev.forgeReq} OK`}
          ${prev.setName ? ` • <span style="color:#f7c645">Panoplie : ${esc(prev.setName)}</span>` : ''}
        </div>
        <div class="req-list">${reqChipsHtml(snap, prev.gold, prev.reqs)}</div>
      </div>

      <div class="btn-row" style="margin-top:12px">
        <button class="btn btn-ember btn-block" data-cmd="craft" data-a="${uiState.craftSlot}" data-b="${uiState.craftWeapon}" data-c="${uiState.craftTier}" data-d="${uiState.craftCat}" ${!afford ? 'disabled' : ''}>
          Forger ${uiState.craftSlot === 0 ? WEAPON_NAMES[uiState.craftWeapon] : SLOT_NAMES[uiState.craftSlot]} (${TIER_NAMES[uiState.craftTier]})
        </button>
      </div>
    </div>`;
}

function renderSpellsTab(snap) {
  const towerLvl = (snap.buildings[2] && snap.buildings[2].level) || 1;
  const html = snap.spells
    .map((sp) => {
      const reqs = sp.learn_mat_qty > 0 ? [{ mat_id: sp.learn_mat_id, qty: sp.learn_mat_qty }] : [];
      const unlocked = snap.level >= sp.unlock_level && towerLvl >= sp.tower_req;
      const afford = sp.rank < sp.max_rank && unlocked && canAfford(snap, sp.learn_gold, reqs);
      const hotBtns = sp.rank > 0
        ? `<div class="btn-row">
            ${[0, 1, 2, 3].map((slot) => `<button class="btn btn-sm ${sp.hotbar_slot === slot ? 'btn-ok' : ''}" data-cmd="set_hotbar" data-a="${slot}" data-b="${sp.id}">Slot ${slot + 1}</button>`).join('')}
          </div>`
        : '';
      return `
        <div class="card">
          <div class="card-row">
            <div class="card-main">
              <div class="card-title">${pxIcon(`spell_${sp.id}`, 16)}<span>${esc(sp.name)}</span><span class="badge badge-ember">${esc(sp.tier_label)}</span>${sp.rank > 0 ? `<span class="badge badge-gold">Rg. ${sp.rank}/5</span>` : ''}</div>
              <div class="card-sub">${esc(sp.desc)}</div>
              <div class="card-sub" style="margin-top:2px;color:#9bc7f0">
                ${sp.mp_cost} PM • CD ${(sp.cooldown_ms / 1000).toFixed(1)}s • Puissance ${sp.power_pct}%
                ${!unlocked ? ` • <span style="color:#ff9c94">Niv.${sp.unlock_level} & Tour Niv.${sp.tower_req}</span>` : ''}
              </div>
            </div>
            <button class="btn btn-primary btn-sm" data-cmd="learn_spell" data-a="${sp.id}" ${!afford ? 'disabled' : ''}>
              ${sp.rank >= sp.max_rank ? 'Max' : sp.rank === 0 ? 'Apprendre' : 'Améliorer'}
            </button>
          </div>
          ${sp.rank < sp.max_rank && (sp.learn_gold > 0 || reqs.length > 0) ? `<div class="req-list">${reqChipsHtml(snap, sp.learn_gold, reqs)}</div>` : ''}
          ${hotBtns}
        </div>`;
    })
    .join('');

  return `<h2 class="section-title"><span>Grimoire des Arcanes</span><span class="muted">Tour Niv. ${towerLvl}</span></h2>${html}`;
}

function renderHeroTab(snap) {
  const st = snap.stats;
  const xpPct = Math.min(100, (snap.xp / Math.max(1, snap.xp_next)) * 100);
  const questsHtml = snap.quests
    .map((q) => {
      const done = q.progress >= q.goal && !q.claimed;
      const pct = Math.min(100, (q.progress / Math.max(1, q.goal)) * 100);
      return `
        <div class="card">
          <div class="card-row">
            <div class="card-main">
              <div class="card-title">${esc(q.title)}</div>
              <div class="card-sub">${q.progress} / ${q.goal} • +${fmt(q.reward_gold)} Or, +${fmt(q.reward_xp)} XP</div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>
            <button class="btn ${done ? 'btn-ok' : ''} btn-sm" data-cmd="claim_quest" data-a="${q.id}" ${!done ? 'disabled' : ''}>
              ${done ? 'Réclamer' : 'En cours'}
            </button>
          </div>
        </div>`;
    })
    .join('');

  const setsHtml = snap.sets
    .map((s) => `
      <div class="card" style="padding:8px 10px">
        <div class="card-title">${esc(s.name)} <span class="badge ${s.pieces >= 2 ? 'badge-ok' : ''}">${s.pieces}/4</span></div>
        <div class="card-sub" style="color:${s.pieces >= 2 ? '#8af5a3' : '#c7b195'}">(2) ${esc(s.bonus2)}</div>
        <div class="card-sub" style="color:${s.pieces >= 4 ? '#ffe059' : '#c7b195'}">(4) ${esc(s.bonus4)}</div>
      </div>`)
    .join('');

  const bestiaryHtml = snap.bestiary
    .filter((b) => b.kills > 0 || b.is_boss)
    .slice(0, 12)
    .map((b) => `
      <div class="stat-cell">
        <span style="display:inline-flex;align-items:center;gap:4px">${b.is_boss ? pxIcon('crown', 12) : ''}${esc(b.name)}</span>
        <strong>${fmt(b.kills)}${b.bonus_pct > 0 ? ` (+${b.bonus_pct}%)` : ''}</strong>
      </div>`)
    .join('');

  return `
    <h2 class="section-title"><span>${esc(snap.hero_name)} — Niv. ${snap.level}</span><span class="muted">${fmt(snap.xp)}/${fmt(snap.xp_next)} XP</span></h2>
    <div class="card">
      <div class="bar-box compact" style="margin-bottom:10px"><div class="bar-fill bar-xp" style="width:${xpPct}%"></div></div>
      <div class="stat-grid">
        <div class="stat-cell"><span>Attaque</span><strong>${fmt(st.atk)}</strong></div>
        <div class="stat-cell"><span>Magie</span><strong>${fmt(st.mag)}</strong></div>
        <div class="stat-cell"><span>Défense</span><strong>${fmt(st.def)}</strong></div>
        <div class="stat-cell"><span>Critique</span><strong>${(st.crit_bps / 100).toFixed(1)}%</strong></div>
        <div class="stat-cell"><span>Vitesse</span><strong>${(st.speed_bps / 100).toFixed(0)}%</strong></div>
        <div class="stat-cell"><span>Vol de vie</span><strong>${(st.lifesteal_bps / 100).toFixed(1)}%</strong></div>
        <div class="stat-cell"><span>Bonus Or</span><strong>${(st.gold_bps / 100).toFixed(0)}%</strong></div>
        <div class="stat-cell"><span>Bonus Butin</span><strong>${(st.loot_bps / 100).toFixed(0)}%</strong></div>
      </div>
      <div class="card-sub" style="margin-top:8px">
        Monstres : <strong>${fmt(snap.total_kills)}</strong> • Boss : <strong>${fmt(snap.total_bosses)}</strong> • Objets forgés : <strong>${fmt(snap.total_crafted)}</strong> • Sorts : <strong>${fmt(snap.total_spells_cast)}</strong>
      </div>
    </div>

    <h2 class="section-title"><span>Contrats & Quêtes</span></h2>
    ${questsHtml}

    <h2 class="section-title"><span>Panoplies (Sets)</span></h2>
    ${setsHtml}

    <h2 class="section-title"><span>Bestiaire</span></h2>
    <div class="stat-grid">${bestiaryHtml || '<div class="muted">Explorez pour remplir le bestiaire.</div>'}</div>

    <h2 class="section-title"><span>Sauvegarde</span></h2>
    <div class="card">
      <div class="btn-row" style="margin-top:0">
        <button class="btn btn-primary btn-sm" data-action="export-save" type="button">Exporter</button>
        <button class="btn btn-sm" data-action="import-save" type="button">Importer</button>
        <button class="btn btn-danger btn-sm" data-action="reset-save" type="button">Réinitialiser</button>
      </div>
    </div>`;
}

function bindDrawerEvents(container, uiState, actions) {
  container.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = { op: btn.dataset.cmd };
      if (btn.dataset.a !== undefined) cmd.a = Number(btn.dataset.a);
      if (btn.dataset.b !== undefined) cmd.b = Number(btn.dataset.b);
      if (btn.dataset.c !== undefined) cmd.c = Number(btn.dataset.c);
      if (btn.dataset.d !== undefined) cmd.d = Number(btn.dataset.d);
      if (btn.dataset.flag !== undefined) cmd.flag = btn.dataset.flag === 'true';
      actions.sendCommand(cmd);
    });
  });

  container.querySelectorAll('[data-forge-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.forgeSub = btn.dataset.forgeSub;
      actions.redrawDrawer();
    });
  });
  container.querySelectorAll('[data-craft-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.craftSlot = Number(btn.dataset.craftSlot);
      actions.redrawDrawer();
    });
  });
  container.querySelectorAll('[data-craft-weapon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.craftWeapon = Number(btn.dataset.craftWeapon);
      actions.redrawDrawer();
    });
  });
  container.querySelectorAll('[data-craft-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.craftTier = Number(btn.dataset.craftTier);
      actions.redrawDrawer();
    });
  });
  container.querySelectorAll('[data-craft-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.craftCat = Number(btn.dataset.craftCat);
      actions.redrawDrawer();
    });
  });

  container.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.action;
      if (act === 'export-save') actions.openExportModal();
      else if (act === 'import-save') actions.openImportModal();
      else if (act === 'reset-save') actions.confirmReset();
    });
  });
}
