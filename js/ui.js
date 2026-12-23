/* ============ UTILIDADES ============ */
const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const norm = v => String(v || 'pending').trim().toLowerCase();
const done = () => S.missions.filter(m => m.state === 'completada').length;

const CATALOG_CATS = [
  ['all', 'TODO'],
  ['disenos', 'DISEÑOS DISPONIBLES'],
  ['tatuajes', 'TATUAJES HECHOS'],
  ['arte', 'MI ARTE'],
  ['grabados', 'GRABADOS Y ENCARGOS']
];

function catalogCatLabel(key) {
  const found = CATALOG_CATS.find(([k]) => k === key);
  return found ? found[1] : String(key || '').toUpperCase();
}

function getRankIdxFor(xp, completedCount, manualRank = null) {
  if (manualRank !== null && manualRank !== undefined && manualRank !== '') {
    const idx = Number(manualRank);
    if (!Number.isNaN(idx) && RANKS[idx]) return idx;
  }
  let r = 0;
  RANKS.forEach((x, i) => {
    if (xp >= x.xp && completedCount >= x.ms) r = i;
  });
  return r;
}

const rankIdx = () => getRankIdxFor(S.xp, done(), S.manualRank);
const level = () => Math.floor(S.xp / 250) + 1;

function safeUrl(u) {
  const s = String(u || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}

function getAvatarPreset(avatarUrl) {
  const raw = String(avatarUrl || '').trim();
  if (!raw.startsWith('avatar:')) return null;
  const id = raw.slice('avatar:'.length);
  return (typeof AVATARS !== 'undefined' ? AVATARS : []).find(a => a.id === id) || null;
}

function avatarHtml(alias, avatarUrl, extraStyle = '') {
  const preset = getAvatarPreset(avatarUrl);
  if (preset) {
    return `<div class="av" title="${esc(preset.label)}" style="padding:10px;${extraStyle}">${preset.svg}</div>`;
  }
  const safe = safeUrl(avatarUrl);
  if (safe) {
    return `<div class="av" style="overflow:hidden;padding:0;${extraStyle}"><img src="${esc(safe)}" alt="${esc(alias || 'Avatar')}" style="width:100%;height:100%;object-fit:cover;display:block"></div>`;
  }
  const initial = esc((alias || 'C')[0] || 'C').toUpperCase();
  return `<div class="av" style="${extraStyle}">${initial}</div>`;
}

function toast(t) {
  const e = $('#toast');
  if (!e) return;
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove('on'), 2600);
}

/* ============ RENDER CATÁLOGO (PÚBLICO Y PRIVADO) ============ */
function buildCatalogHTML(isMember = false) {
  const activeCat = S.catalogCat || 'all';
  const items = (S.catalogItems || []).filter(item =>
    activeCat === 'all' ? true : item.category === activeCat
  );

  const tabsHtml = CATALOG_CATS.map(([k, lbl]) =>
    `<button type="button" class="${activeCat === k ? 'on' : ''}" data-ccat="${esc(k)}">${esc(lbl)}</button>`
  ).join('');

  const cardsHtml = items.length ? items.map(item => {
    const hasPoints = Number(item.noix_cost || 0) > 0 || Number(item.ph_cost || 0) > 0;
    const costBadges = hasPoints
      ? `<div class="rw">${Number(item.noix_cost || 0) > 0 ? `<span class="nx">${Number(item.noix_cost)} NOIX</span>` : ''}${Number(item.ph_cost || 0) > 0 ? `<span class="sp">${Number(item.ph_cost)} PH</span>` : ''}</div>`
      : '';

    const canRedeem = isMember && hasPoints &&
      S.noix >= Number(item.noix_cost || 0) &&
      S.sp >= Number(item.ph_cost || 0);

    const redeemBtn = isMember && hasPoints
      ? `<button class="btn sm ${canRedeem ? 'ok' : ''}" type="button" data-redeem-item="${esc(item.id)}" ${canRedeem ? '' : 'disabled'}>${canRedeem ? 'CANJEAR CON PUNTOS' : 'PUNTOS INSUFICIENTES'}</button>`
      : '';

    const safeImg = safeUrl(item.image_url);

    return `<div class="panel cat-card">
      <div>
        ${safeImg ? `<img class="cat-img" src="${esc(safeImg)}" alt="${esc(item.title)}">` : ''}
        <div class="row" style="margin-top:8px">
          <span class="tag" style="margin:0">${esc(catalogCatLabel(item.category))}</span>
        </div>
        <h3 style="font-size:17px;margin-top:6px">${esc(item.title)}</h3>
        ${item.description ? `<p class="mu" style="margin-top:4px">${esc(item.description)}</p>` : ''}
        ${costBadges}
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">
        ${redeemBtn}
        <button class="btn sm" type="button" data-open-inquiry="${esc(item.id)}" data-item-title="${esc(item.title)}">SOLICITAR / ENCARGAR</button>
      </div>
    </div>`;
  }).join('') : '<div class="panel mu">Todavía no hay piezas publicadas en esta categoría.</div>';

  return `
    <div class="panel">
      <div class="row">
        <div>
          <div class="tag" style="margin:0">PORTFOLIO & TIENDA DE ESTUDIO</div>
          <h2 style="font-size:20px;margin-top:4px">GALERÍA DE PIEZAS Y DISEÑOS</h2>
        </div>
        <button class="btn sm ok" type="button" data-open-inquiry="">ENCARGO A MEDIDA</button>
      </div>
      <div class="tabs" style="margin-top:12px">${tabsHtml}</div>
    </div>
    <div class="cat-grid">${cardsHtml}</div>`;
}

function renderCatalog() {
  const pubTarget = $('#s-catalog-pub');
  if (pubTarget) pubTarget.innerHTML = buildCatalogHTML(false);
  const appTarget = $('#s-catalog');
  if (appTarget) appTarget.innerHTML = buildCatalogHTML(true);
}

/* ============ RENDER APP PRIVADA ============ */
function render() {
  renderCatalog();

  const adminNav = $('#adminNav');
  if (adminNav) adminNav.classList.toggle('hide', !S.isAdmin);
  if (!S.isAdmin && $('#s-admin')?.classList.contains('on')) {
    document.querySelectorAll('.scr').forEach(s => s.classList.remove('on'));
    $('#s-home')?.classList.add('on');
    document.querySelectorAll('nav button').forEach((b, i) => b.classList.toggle('on', i === 0));
  }

  const ri = rankIdx(), cur = RANKS[ri], nxt = RANKS[ri + 1];
  const pct = nxt ? Math.min(100, Math.max(0, (S.xp - cur.xp) / (nxt.xp - cur.xp) * 100)) : 100;
  const resHTML = `<div class="res">
    <div class="panel"><b class="xp">${S.xp}</b><small>XP</small></div>
    <div class="panel"><b class="sp">${S.sp}</b><small>PUNTOS HAB.</small></div>
    <div class="panel"><b class="nx">${S.noix}</b><small>NOIX</small></div></div>`;

  const mCard = m => `<div class="panel ms ${m.cat === 3 ? 'red' : ''}">
    <div class="row"><h3>${esc(m.name)}</h3><span class="st ${m.state === 'curso' ? 'disponible' : m.state}">${esc(ST[m.state] || m.state)}</span></div>
    <p class="mu">${esc(m.desc)}</p>
    <div class="rw">${m.xp ? `<span class="xp">+${m.xp} XP</span>` : ''}${m.sp ? `<span class="sp">+${m.sp} PH</span>` : ''}${m.noix ? `<span class="nx">+${m.noix} NOIX</span>` : ''}</div>
    <button class="btn sm" data-ask="${m.id}" ${m.state === 'disponible' ? '' : 'disabled'}>${m.state === 'pendiente' ? 'EN REVISIÓN' : m.state === 'completada' ? 'HECHA' : m.state === 'bloqueada' ? 'BLOQUEADA' : 'SOLICITAR'}</button></div>`;

  const feat = S.missions.filter(m => m.state === 'disponible').slice(0, 2);
  const ev = S.missions.find(m => m.cat === 3 && m.state === 'disponible');

  $('#s-home').innerHTML = `
    <div class="panel"><div class="tag">CENTRO DE OPERACIONES</div>
     <div class="id">${avatarHtml(S.alias, S.avatarUrl)}
      <div style="flex:1"><div class="mu">Bienvenido de nuevo</div><h2 style="font-size:20px">${esc(S.alias)}</h2>
      <div class="mu">Nivel ${level()} · ${esc(cur.n)}</div></div><div class="rk">${cur.k}</div></div>
     <div class="row" style="margin-top:14px"><span class="mu">${nxt ? `Hacia el rango ${nxt.k}` : 'Rango máximo'}</span><span class="xp orb" style="font-size:12px">${S.xp}${nxt ? ' / ' + nxt.xp : ''} XP</span></div>
     <div class="bar" style="margin-top:6px"><i style="width:${pct}%"></i></div></div>
    ${resHTML}
    ${ev ? `<div class="panel red"><div class="tag">ALERTA · EVENTO ACTIVO</div><h3 style="font-size:16px">${esc(ev.name)}</h3><p class="mu">${esc(ev.desc)}</p></div>` : ''}
    <div class="tag" style="margin:4px 0 -4px">MISIONES DESTACADAS</div>
    ${feat.length ? feat.map(mCard).join('') : '<div class="panel mu">No hay misiones disponibles ahora mismo. Vuelve pronto.</div>'}
    <div class="panel"><div class="tag">ÚLTIMA ACTIVIDAD</div>${S.log.length ? S.log.slice(0, 3).map(l => `<div class="row mu"><span>${esc(l.t)}</span><span>${esc(l.d)}</span></div>`).join('') : '<span class="mu">Todavía no hay actividad. Completa tu primera misión.</span>'}</div>`;

  $('#s-miss').innerHTML = `
    <div class="tabs" role="tablist">${CATS.map((c, i) => `<button role="tab" class="${i === S.cat ? 'on' : ''}" data-cat="${i}">${c.toUpperCase()}</button>`).join('')}</div>
    ${S.missions.filter(m => m.cat === S.cat).map(mCard).join('') || '<div class="panel mu">No hay misiones en esta categoría todavía.</div>'}`;

  $('#s-rank').innerHTML = `<div class="tag">PROGRESIÓN DE RANGOS</div>` + RANKS.map((r, i) => {
    const un = i <= ri;
    return `<button class="rank ${un ? '' : 'lock'} ${i === ri ? 'cur' : ''}" ${un ? `data-rk="${i}"` : 'disabled'}>
     <div class="l">${un ? r.k : '🔒'}</div><div style="flex:1"><h3 style="font-size:15px">Rango ${r.k} · ${r.n}</h3>
     <div class="mu">${r.xp} XP · ${r.ms} misiones</div></div><span class="mu">${i === ri ? 'ACTUAL' : ''}</span></button>
     ${S.open === i && un ? `<div class="det"><div class="mu">Requisitos</div><ul><li>${r.xp} XP acumulada</li><li>${r.ms} misiones completadas</li></ul>
     <div class="mu" style="margin-top:8px">Beneficios</div><ul>${r.perks.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}`;
  }).join('');

  const currentAvatarVal = String(S.avatarUrl || '').trim();
  const activePresetId = currentAvatarVal.startsWith('avatar:')
    ? currentAvatarVal.slice('avatar:'.length)
    : '';
  const presets = typeof AVATARS !== 'undefined' ? AVATARS : [];

  const avatarPickerHtml = presets.map(av => {
    const selected = av.id === activePresetId;
    return `
      <button
        type="button"
        class="av-pick ${selected ? 'on' : ''}"
        data-pick-avatar="${esc(av.id)}"
        aria-pressed="${selected ? 'true' : 'false'}"
        style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px;border-radius:10px;border:1px solid ${selected ? 'var(--ac, #22e6ff)' : 'rgba(255,255,255,.16)'};background:${selected ? 'rgba(34,230,255,.14)' : 'rgba(255,255,255,.03)'};cursor:pointer"
      >
        <span style="width:44px;height:44px;display:grid;place-items:center">${av.svg}</span>
        <span style="font-size:11px">${esc(av.label)}</span>
      </button>
    `;
  }).join('');

  $('#s-prof').innerHTML = `
    <div class="panel"><div class="tag">FICHA DEL CAZADOR</div>
     <div class="id">${avatarHtml(S.alias, S.avatarUrl)}<div style="flex:1"><h2 style="font-size:20px">${esc(S.alias)}</h2>
     <div class="mu">Rango ${cur.k} · Nivel ${level()}</div></div></div></div>
    <div class="panel"><div class="tag">EDITAR MI PERFIL</div>
     <form id="myProfileForm">
      <label>Nombre de cazador
        <input id="myName" type="text" value="${esc(S.alias || '')}" required>
      </label>
      <input type="hidden" id="myAvatarPreset" value="${esc(activePresetId)}">
      <div style="margin-top:10px">
        <div class="mu" style="margin-bottom:6px">Elige un emblema / avatar</div>
        <div class="av-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px">
          ${avatarPickerHtml}
        </div>
      </div>
      <button class="btn sm ok" type="submit" style="margin-top:12px">GUARDAR MI PERFIL</button>
     </form></div>
     $('#s-prof').innerHTML = `
    <div class="panel"><div class="tag">FICHA DEL CAZADOR</div>
     <div class="id">${avatarHtml(S.alias, S.avatarUrl)}<div style="flex:1"><h2 style="font-size:20px">${esc(S.alias)}</h2>
     <div class="mu">Rango ${cur.k} · Nivel ${level()}</div></div></div></div>
    <div class="panel"><div class="tag">EDITAR MI PERFIL</div>
     <form id="myProfileForm">
      <label>Nombre de cazador
        <input id="myName" type="text" value="${esc(S.alias || '')}" required>
      </label>
      <input type="hidden" id="myAvatarPreset" value="${esc(activePresetId)}">
      <div style="margin-top:10px">
        <div class="mu" style="margin-bottom:6px">Elige un emblema / avatar</div>
        <div class="av-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px">
          ${avatarPickerHtml}
        </div>
      </div>
      <button class="btn sm ok" type="submit" style="margin-top:12px">GUARDAR MI PERFIL</button>
     </form></div>
    <div class="panel"><div class="tag">SEGURIDAD · CONTRASEÑA</div>
     <form id="changePasswordForm">
      <label>Nueva contraseña
        <input id="newPass" type="password" minlength="6" autocomplete="new-password" placeholder="Mínimo 6 caracteres" required>
      </label>
      <label>Confirmar nueva contraseña
        <input id="newPassConfirm" type="password" minlength="6" autocomplete="new-password" placeholder="Repite la contraseña" required>
      </label>
      <button class="btn sm ok" type="submit" style="margin-top:12px">ACTUALIZAR CONTRASEÑA</button>
     </form></div>
    ${resHTML}
    <div class="panel"><div class="tag">ESTADÍSTICAS</div>
     <div class="row"><span>Misiones completadas</span><b>${done()}</b></div>
     <div class="row"><span>XP total</span><b class="xp">${S.xp}</b></div></div>
    <div class="panel"><div class="tag">HISTORIAL</div>${S.log.length ? S.log.map(l => `<div class="row mu"><span>${esc(l.t)}</span><span>${esc(l.d)}</span></div>`).join('') : '<span class="mu">Sin movimientos todavía.</span>'}</div>
    ${DEMO ? '<button class="btn" id="demoXp">DEMO: +250 XP</button>' : ''}
    <button class="btn" id="out" style="border-color:var(--re);color:var(--re)">CERRAR SESIÓN</button>`;
    ${resHTML}
    <div class="panel"><div class="tag">ESTADÍSTICAS</div>
     <div class="row"><span>Misiones completadas</span><b>${done()}</b></div>
     <div class="row"><span>XP total</span><b class="xp">${S.xp}</b></div></div>
    <div class="panel"><div class="tag">HISTORIAL</div>${S.log.length ? S.log.map(l => `<div class="row mu"><span>${esc(l.t)}</span><span>${esc(l.d)}</span></div>`).join('') : '<span class="mu">Sin movimientos todavía.</span>'}</div>
    ${DEMO ? '<button class="btn" id="demoXp">DEMO: +250 XP</button>' : ''}
    <button class="btn" id="out" style="border-color:var(--re);color:var(--re)">CERRAR SESIÓN</button>`;

  if (S.isAdmin) renderAdmin();
}

function renderAdmin() {
  const el = $('#s-admin');
  if (!el) return;

  const tabs = [
    ['access', 'ACCESO'],
    ['grants', 'XP / NOIX'],
    ['missions', 'MISIONES'],
    ['catalog', 'CATÁLOGO / ENCARGOS']
  ].map(([k, lbl]) =>
    `<button class="${S.adminTab === k ? 'on' : ''}" data-atab="${k}">${esc(lbl)}</button>`
  ).join('');

  let body = '';

  if (S.adminTab === 'access') {
    const allUsers = S.adminUsers || [];
    const approvedUsers = allUsers.filter(u => norm(u.access_status) === 'approved');

    const rosterHtml = approvedUsers.length ? approvedUsers.map(u => {
      const uXp = Number(u.xp || 0);
      const uLvl = Math.floor(uXp / 250) + 1;
      const uRank = RANKS[getRankIdxFor(uXp, 0, u.rank_override)] || RANKS[0];
      return `<div class="adm-row">
        <div style="display:flex;align-items:center;gap:10px">
          ${avatarHtml(u.username || u.email || 'C', u.avatar_url, 'width:40px;height:40px;font-size:16px')}
          <div>
            <div><strong>${esc(u.username || u.email || u.id)}</strong> <span class="st approved">ACTIVO</span> <span class="st disponible">RANGO ${esc(uRank.k)}</span>${u.is_admin ? ' <span class="st completada">ADMIN</span>' : ''}</div>
            <div class="mu">Nivel ${uLvl} · <span class="xp">${uXp} XP</span> · <span class="sp">${Number(u.skill_points || 0)} PH</span> · <span class="nx">${Number(u.noix || 0)} NOIX</span></div>
          </div>
        </div>
        <div class="adm-acts">
          <button class="btn sm" data-edit-user="${esc(u.id)}">EDITAR</button>
        </div>
      </div>`;
    }).join('') : '<div class="mu">No hay cazadores aceptados todavía.</div>';

    const usersHtml = allUsers.length ? allUsers.map(u => {
      const status = norm(u.access_status);
      const isApproved = status === 'approved';
      const isBlocked = status === 'blocked';

      const approveBtn = !isApproved
        ? `<button class="btn sm ok" data-acc-approve="${esc(u.id)}">ACEPTAR</button>`
        : '';

      const blockBtn = !isBlocked
        ? `<button class="btn sm warn" data-acc-block="${esc(u.id)}">BLOQUEAR</button>`
        : `<button class="btn sm ok" data-acc-approve="${esc(u.id)}">DESBLOQUEAR</button>`;

      return `<div class="adm-row">
        <div>
          <div><strong>${esc(u.username || u.email || u.id)}</strong> <span class="st ${status}">${esc(status.toUpperCase())}</span>${u.is_admin ? ' <span class="st completada">ADMIN</span>' : ''}</div>
          <div class="mu">${esc(u.email || '')} · XP: ${esc(u.xp || 0)} · PH: ${esc(u.skill_points || 0)} · NOIX: ${esc(u.noix || 0)}</div>
        </div>
        <div class="adm-acts">
          <button class="btn sm" data-edit-user="${esc(u.id)}">EDITAR</button>
          ${approveBtn}
          ${blockBtn}
          <button class="btn sm bad" data-acc-del="${esc(u.id)}">ELIMINAR</button>
        </div>
      </div>`;
    }).join('') : '<div class="mu">No hay usuarios cargados.</div>';

    const reqsHtml = (S.pendingRequests || []).length ? S.pendingRequests.map(r => {
      const reqUser = allUsers.find(u => String(u.id) === String(r.user_id));
      const reqName = reqUser?.username || reqUser?.email || r.user_id;
      return `
        <div class="adm-row">
          <div>
            <div><strong>${esc(reqName)}</strong> · Misión #${esc(r.mission_id)} · <span class="st pending">${esc(norm(r.status).toUpperCase())}</span></div>
            <div class="mu">Cazador: ${esc(reqName)}${r.proof ? ' · Prueba: ' + esc(r.proof) : ''}</div>
          </div>
          <div class="adm-acts">
            <button class="btn sm ok" data-req-ok="${esc(r.id)}">APROBAR</button>
            <button class="btn sm bad" data-req-no="${esc(r.id)}">RECHAZAR</button>
          </div>
        </div>
      `;
    }).join('') : '<div class="mu">No hay solicitudes pendientes.</div>';

    const selectedId = S.editUserId || (allUsers[0]?.id || '');
    const selectedUser = allUsers.find(u => String(u.id) === String(selectedId)) || null;
    const editOpts = allUsers.map(u =>
      `<option value="${esc(u.id)}" ${selectedUser && String(u.id) === String(selectedUser.id) ? 'selected' : ''}>${esc(u.username || u.email || u.id)}</option>`
    ).join('');

    const rankOpts = `<option value="" ${selectedUser && (selectedUser.rank_override === null || selectedUser.rank_override === undefined || selectedUser.rank_override === '') ? 'selected' : ''}>AUTOMÁTICO (POR XP Y MISIONES)</option>` +
      RANKS.map((rk, idx) => `<option value="${idx}" ${selectedUser && String(selectedUser.rank_override) === String(idx) ? 'selected' : ''}>RANGO ${esc(rk.k)} · ${esc(rk.n)}</option>`).join('');

    const avatarOpts = `<option value="">Sin avatar (inicial)</option>` +
      (typeof AVATARS !== 'undefined' ? AVATARS : []).map(av => {
        const val = `avatar:${av.id}`;
        const sel = selectedUser && String(selectedUser.avatar_url || '') === val ? 'selected' : '';
        return `<option value="${esc(val)}" ${sel}>Preset: ${esc(av.label)}</option>`;
      }).join('');

    body = `
      <div class="panel">
        <div class="tag">CAZADORES ACEPTADOS (${approvedUsers.length})</div>
        ${rosterHtml}
      </div>
      <div class="panel">
        <div class="tag">TODOS LOS USUARIOS Y ACCESOS</div>
        ${usersHtml}
      </div>
      <div class="panel">
        <div class="tag">EDITAR PERFIL Y RANGO</div>
        <form id="editProfileForm">
          <label>Seleccionar perfil
            <select id="epUser">${editOpts}</select>
          </label>
          <label>Nombre de cazador (username)
            <input id="epName" type="text" value="${selectedUser ? esc(selectedUser.username || '') : ''}" placeholder="Escribe el nombre">
          </label>
          <label>Avatar preset (avatar_url)
            <select id="epAvatar">${avatarOpts}</select>
          </label>
          <div class="res" style="margin-top:10px">
            <label style="margin-top:0">Estado de acceso
              <select id="epStatus">
                <option value="approved" ${selectedUser && norm(selectedUser.access_status) === 'approved' ? 'selected' : ''}>APPROVED</option>
                <option value="pending" ${selectedUser && norm(selectedUser.access_status) === 'pending' ? 'selected' : ''}>PENDING</option>
                <option value="blocked" ${selectedUser && norm(selectedUser.access_status) === 'blocked' ? 'selected' : ''}>BLOCKED</option>
              </select>
            </label>
            <label style="margin-top:0">Rol admin
              <select id="epAdmin">
                <option value="false" ${selectedUser && !selectedUser.is_admin ? 'selected' : ''}>NO</option>
                <option value="true" ${selectedUser && selectedUser.is_admin ? 'selected' : ''}>SÍ (ADMIN)</option>
              </select>
            </label>
          </div>
          <label>Rango asignado
            <select id="epRank">${rankOpts}</select>
          </label>
          <button class="btn sm ok" type="submit" style="margin-top:14px">GUARDAR PERFIL</button>
        </form>
      </div>
      <div class="panel">
        <div class="tag">SOLICITUDES DE MISIÓN PENDIENTES</div>
        ${reqsHtml}
      </div>`;
  }

  if (S.adminTab === 'grants') {
    const users = S.adminUsers || [];
    const opts = users.length
      ? users.map(u => `<option value="${esc(u.id)}">${esc(u.username || u.email || u.id)} (${esc(u.xp || 0)} XP · ${esc(u.skill_points || 0)} PH · ${esc(u.noix || 0)} NOIX)</option>`).join('')
      : `<option value="${esc(S.userId || '')}">${esc(S.alias || 'Usuario actual')}</option>`;

    const summaryHtml = users.length ? users.map(u => `
      <div class="adm-row">
        <div>
          <div><strong>${esc(u.username || u.email || u.id)}</strong> <span class="st ${norm(u.access_status)}">${esc(norm(u.access_status).toUpperCase())}</span></div>
          <div class="mu"><span class="xp">${Number(u.xp || 0)} XP</span> · <span class="sp">${Number(u.skill_points || 0)} PH</span> · <span class="nx">${Number(u.noix || 0)} NOIX</span></div>
        </div>
      </div>
    `).join('') : '<div class="mu">Sin datos de usuarios.</div>';

    body = `
      <div class="panel">
        <div class="tag">ASIGNAR O RESTAR XP, PH O NOIX</div>
        <form id="grantForm">
          <label>Cazador
            <select id="gUser">${opts}</select>
          </label>
          <div class="res" style="margin-top:10px">
            <label style="margin-top:0">XP<input id="gXp" type="number" value="0" step="10"></label>
            <label style="margin-top:0">PH<input id="gSp" type="number" value="0" step="1"></label>
            <label style="margin-top:0">NOIX<input id="gNoix" type="number" value="0" step="1"></label>
          </div>
          <label>Motivo
            <input id="gReason" type="text" placeholder="Ej. Premio de evento o ajuste manual">
          </label>
          <button class="btn sm ok" type="submit" style="margin-top:14px">APLICAR RECOMPENSA</button>
        </form>
      </div>
      <div class="panel">
        <div class="tag">ESTADO ACTUAL DE RECURSOS POR CAZADOR</div>
        ${summaryHtml}
      </div>`;
  }

  if (S.adminTab === 'missions') {
    const editing = S.editingMissionId
      ? S.missions.find(m => String(m.id) === String(S.editingMissionId))
      : null;

    body = `
      <div class="panel">
        <div class="tag">${editing ? 'EDITAR MISIÓN' : 'NUEVA MISIÓN'}</div>
        <form id="missForm">
          <input id="mId" type="hidden" value="${editing ? esc(editing.id) : ''}">
          <label>Título
            <input id="mTitle" type="text" value="${editing ? esc(editing.name) : ''}" required>
          </label>
          <label>Descripción
            <input id="mDesc" type="text" value="${editing ? esc(editing.desc || '') : ''}">
          </label>
          <div class="res" style="margin-top:10px">
            <label style="margin-top:0">Categoría
              <select id="mCat">
                ${CATS.map((c, idx) => `<option value="${idx}" ${editing && editing.cat === idx ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </label>
            <label style="margin-top:0">XP
              <input id="mXp" type="number" value="${editing ? esc(editing.xp) : '50'}">
            </label>
            <label style="margin-top:0">PH / NOIX
              <div style="display:flex;gap:6px;margin-top:5px">
                <input id="mSp" type="number" style="margin-top:0" value="${editing ? esc(editing.sp) : '0'}" title="PH">
                <input id="mNoix" type="number" style="margin-top:0" value="${editing ? esc(editing.noix) : '0'}" title="NOIX">
              </div>
            </label>
          </div>
          <div class="adm-acts" style="margin-top:14px">
            <button class="btn sm ok" type="submit">${editing ? 'GUARDAR CAMBIOS' : 'CREAR MISIÓN'}</button>
            ${editing ? '<button class="btn sm" type="button" id="cancelEditM">CANCELAR</button>' : ''}
          </div>
        </form>
      </div>

      <div class="panel">
        <div class="tag">MISIONES EXISTENTES</div>
        ${(S.missions || []).length ? S.missions.map(m => `
          <div class="adm-row">
            <div>
              <div><strong>${esc(m.name)}</strong> <span class="st disponible">${esc(CATS[m.cat] || '')}</span></div>
              <div class="mu">+${esc(m.xp)} XP · +${esc(m.sp)} PH · +${esc(m.noix)} NOIX</div>
            </div>
            <div class="adm-acts">
              <button class="btn sm" data-m-edit="${esc(m.id)}">EDITAR</button>
              <button class="btn sm bad" data-m-del="${esc(m.id)}">BORRAR</button>
            </div>
          </div>
        `).join('') : '<div class="mu">No hay misiones creadas.</div>'}
      </div>`;
  }

  if (S.adminTab === 'catalog') {
    const editingCat = S.editingCatalogId
      ? (S.catalogItems || []).find(c => String(c.id) === String(S.editingCatalogId))
      : null;

    const catItemsHtml = (S.catalogItems || []).length ? S.catalogItems.map(item => `
      <div class="adm-row">
        <div>
          <div><strong>${esc(item.title)}</strong> <span class="st disponible">${esc(catalogCatLabel(item.category))}</span></div>
          <div class="mu">${Number(item.noix_cost || 0)} NOIX · ${Number(item.ph_cost || 0)} PH</div>
        </div>
        <div class="adm-acts">
          <button class="btn sm" data-c-edit="${esc(item.id)}">EDITAR</button>
          <button class="btn sm bad" data-c-del="${esc(item.id)}">BORRAR</button>
        </div>
      </div>
    `).join('') : '<div class="mu">No hay piezas publicadas todavía.</div>';

    const inqHtml = (S.catalogInquiries || []).length ? S.catalogInquiries.map(iq => `
      <div class="adm-row">
        <div>
          <div><strong>${esc(iq.client_name)}</strong> · <span class="st ${iq.status === 'completed' ? 'completada' : 'pending'}">${esc(norm(iq.status || 'pending').toUpperCase())}</span></div>
          <div class="mu">${esc(iq.contact_info || '')} · ${esc(iq.inquiry_type || '')}</div>
          <div class="mu">${esc(iq.notes || '')}</div>
        </div>
        <div class="adm-acts">
          ${iq.status === 'completed' ? '' : `<button class="btn sm ok" data-iq-done="${esc(iq.id)}">HECHO</button>`}
          <button class="btn sm bad" data-iq-del="${esc(iq.id)}">BORRAR</button>
        </div>
      </div>
    `).join('') : '<div class="mu">No hay encargos registrados.</div>';

    body = `
      <div class="panel">
        <div class="tag">${editingCat ? 'EDITAR PIEZA' : 'NUEVA PIEZA DE CATÁLOGO'}</div>
        <form id="catalogItemForm">
          <input id="cId" type="hidden" value="${editingCat ? esc(editingCat.id) : ''}">
          <label>Título
            <input id="cTitle" type="text" value="${editingCat ? esc(editingCat.title) : ''}" required>
          </label>
          <label>Categoría
            <select id="cCategory">
              ${CATALOG_CATS.filter(([k]) => k !== 'all').map(([k, lbl]) => `<option value="${esc(k)}" ${editingCat && editingCat.category === k ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
            </select>
          </label>
          <label>Descripción
            <input id="cDesc" type="text" value="${editingCat ? esc(editingCat.description || '') : ''}">
          </label>
          <div class="res" style="margin-top:10px">
            <label style="margin-top:0">Coste NOIX<input id="cNoix" type="number" min="0" value="${editingCat ? esc(editingCat.noix_cost || 0) : '0'}"></label>
            <label style="margin-top:0">Coste PH<input id="cPh" type="number" min="0" value="${editingCat ? esc(editingCat.ph_cost || 0) : '0'}"></label>
          </div>
          <label>URL de imagen (opcional si subes archivo)
            <input id="cImageUrl" type="url" value="${editingCat ? esc(editingCat.image_url || '') : ''}" placeholder="https://...">
          </label>
          <label>Subir imagen desde dispositivo
            <input id="cImageFile" type="file" accept="image/*" style="margin-top:6px">
          </label>
          <div class="adm-acts" style="margin-top:14px">
            <button class="btn sm ok" type="submit">${editingCat ? 'GUARDAR PIEZA' : 'PUBLICAR PIEZA'}</button>
            ${editingCat ? '<button class="btn sm" type="button" id="cancelEditCat">CANCELAR</button>' : ''}
          </div>
        </form>
      </div>
      <div class="panel">
        <div class="tag">PIEZAS PUBLICADAS</div>
        ${catItemsHtml}
      </div>
      <div class="panel">
        <div class="tag">SOLICITUDES Y ENCARGOS</div>
        ${inqHtml}
      </div>`;
  }

  el.innerHTML = `<div class="tabs">${tabs}</div>${body}`;
}
