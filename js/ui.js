const $ = window.$ || ((sel, root = document) => root.querySelector(sel));
const norm = window.norm || (v => String(v || '').trim().toLowerCase());

function isMissionsEnabled() {
  if (typeof missionsEnabled === 'function') return Boolean(missionsEnabled());
  if (typeof ENABLE_MISSIONS !== 'undefined') return Boolean(ENABLE_MISSIONS);
  return true;
}

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('on'), 2600);
}

function rankIdx() {
  if (typeof RANKS === 'undefined' || !Array.isArray(RANKS)) return 0;
  if (S.manualRank !== null && S.manualRank !== undefined && RANKS[S.manualRank]) {
    return Number(S.manualRank);
  }
  let idx = 0;
  RANKS.forEach((r, i) => {
    if (Number(S.xp || 0) >= Number(r.min || 0)) idx = i;
  });
  return idx;
}

/* ============ CASILLAS PLEGABLES ADMIN ============ */
function admBox(title, bodyHtml, { count = null, open = false } = {}) {
  const badge = count !== null ? `<span class="adm-count">${esc(count)}</span>` : '';
  return `
    <details class="adm-box"${open ? ' open' : ''}>
      <summary>
        <span>${esc(title)}</span>
        ${badge}
      </summary>
      <div class="adm-body">${bodyHtml}</div>
    </details>
  `;
}

/* ============ AVATAR ============ */
function renderAvatarHtml(avatarUrl, alias = 'CZ', sizeClass = '') {
  const val = String(avatarUrl || '').trim();
  if (val.startsWith('avatar:') && typeof AVATARS !== 'undefined') {
    const id = val.slice('avatar:'.length);
    const preset = AVATARS.find(a => a.id === id);
    if (preset) {
      return `<div class="av ${sizeClass}" title="${esc(preset.label)}">${preset.svg || esc(preset.label.slice(0, 2))}</div>`;
    }
  }
  if (/^https?:\/\//i.test(val)) {
    return `<div class="av ${sizeClass}"><img src="${esc(val)}" alt="${esc(alias)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;"></div>`;
  }
  const initials = esc((alias || 'CZ').slice(0, 2).toUpperCase());
  return `<div class="av ${sizeClass}">${initials}</div>`;
}

function renderAvatarPickerHtml(currentAvatarUrl = '') {
  if (typeof AVATARS === 'undefined' || !Array.isArray(AVATARS) || !AVATARS.length) return '';
  const currentId = String(currentAvatarUrl || '').startsWith('avatar:')
    ? String(currentAvatarUrl).slice('avatar:'.length)
    : '';
  return `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px;">
      ${AVATARS.map(av => {
        const active = av.id === currentId;
        return `
          <button
            type="button"
            data-pick-avatar="${esc(av.id)}"
            aria-pressed="${active ? 'true' : 'false'}"
            class="panel"
            style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 8px;cursor:pointer;border-color:${active ? '#a855f7' : 'rgba(255,255,255,.16)'};background:${active ? 'rgba(168,85,247,.16)' : 'rgba(255,255,255,.03)'};"
          >
            ${av.svg ? `<span style="display:inline-flex;width:44px;height:44px;">${av.svg}</span>` : ''}
            <span class="mu" style="font-size:13px;font-weight:600;">${esc(av.label || av.id)}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

/* ============ MISIONES ============ */
function missionCardHtml(m) {
  const st = norm(m.state || 'disponible');
  const isDone = st === 'completada' || st === 'completed' || st === 'approved';
  const isPending = st === 'pendiente' || st === 'pending';

  let badge = `<span class="st" style="background:rgba(168,85,247,.18);border:1px solid rgba(168,85,247,.45);color:#fff;">DISPONIBLE</span>`;
  let actionBtn = `<button class="btn sm ok" type="button" data-ask="${esc(m.id)}">SOLICITAR</button>`;
  if (isDone) {
    badge = `<span class="st completada">COMPLETADA</span>`;
    actionBtn = '';
  } else if (isPending) {
    badge = `<span class="st pending">PENDIENTE</span>`;
    actionBtn = '';
  }

  return `
    <div class="panel">
      <div class="row" style="gap:10px;align-items:flex-start;">
        <div>
          <strong class="orb" style="font-size:18px;">${esc(m.name || m.title || 'Misión')}</strong>
          <div class="mu" style="margin-top:6px;font-size:15px;">${esc(m.desc || m.description || '')}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-shrink:0;">
          ${badge}
          ${actionBtn}
        </div>
      </div>
      <div class="rw" style="margin-top:10px;">
        ${Number(m.xp || 0) ? `<span class="st xp">+${Number(m.xp)} XP</span>` : ''}
        ${Number(m.sp || 0) ? `<span class="st sp">+${Number(m.sp)} PH</span>` : ''}
        ${Number(m.noix || 0) ? `<span class="st nx">+${Number(m.noix)} NOIX</span>` : ''}
      </div>
    </div>
  `;
}

function renderHome() {
  const box = $('#s-home');
  if (!box) return;

  const allowMissions = isMissionsEnabled();
  const idx = rankIdx();
  const rank = (typeof RANKS !== 'undefined' && RANKS[idx]) ? RANKS[idx] : { k: 'E', min: 0, name: 'Iniciado' };
  const next = (typeof RANKS !== 'undefined' && RANKS[idx + 1]) ? RANKS[idx + 1] : null;
  const xp = Number(S.xp || 0);
  const lvl = Math.max(1, Math.floor(xp / 250) + 1);
  const pct = next
    ? Math.max(0, Math.min(100, ((xp - Number(rank.min || 0)) / Math.max(1, Number(next.min || 1) - Number(rank.min || 0))) * 100))
    : 100;

  const allMissions = allowMissions && Array.isArray(S.missions) ? S.missions : [];
  const featured = allMissions.slice(0, 3);

  const catNames = (typeof CATS !== 'undefined' && Array.isArray(CATS) && CATS.length)
    ? CATS
    : ['DIARIAS', 'SEMANALES', 'EVENTOS', 'SECRETAS', 'LOGROS', 'COMUNIDAD'];
  const catKeys = (typeof CATKEYS !== 'undefined' && Array.isArray(CATKEYS) && CATKEYS.length)
    ? CATKEYS
    : ['diaria', 'semanal', 'evento', 'secreta', 'logro', 'comunidad'];

  const activeCat = Number(S.cat || 0);
  const activeKey = catKeys[activeCat] || 'diaria';
  const activeMissions = allMissions.filter(m => {
    const mCat = Number(m.cat ?? -1);
    const mKey = norm(m.category || '');
    return mCat === activeCat || mKey === activeKey;
  });

  const logs = Array.isArray(S.log) ? S.log : [];

  const missionsSectionHtml = allowMissions ? `
    <div class="tag" style="margin:18px 0 10px;">MISIONES DESTACADAS</div>
    <div class="ms">
      ${featured.length ? featured.map(missionCardHtml).join('') : `<div class="panel"><p class="mu" style="margin:0;">No hay misiones destacadas todavía.</p></div>`}
    </div>

    <div class="panel" style="margin-top:16px;">
      <div class="row" style="margin-bottom:10px;flex-wrap:wrap;gap:10px;">
        <div class="tag" style="margin:0;">MISIONES ACTIVAS</div>
        <div class="tabs" style="flex-wrap:wrap;">
          ${catNames.map((name, i) => `
            <button type="button" data-cat="${i}" class="${i === activeCat ? 'on' : ''}">${esc(String(name).toUpperCase())}</button>
          `).join('')}
        </div>
      </div>
      <div class="ms">
        ${activeMissions.length
          ? activeMissions.map(missionCardHtml).join('')
          : `<p class="mu" style="margin:0;">No hay misiones en esta categoría todavía.</p>`}
      </div>
    </div>
  ` : '';

  box.innerHTML = `
    <div class="panel">
      <div class="tag">CENTRO DE OPERACIONES</div>
      <div class="row" style="align-items:center;">
        <div class="id">
          ${renderAvatarHtml(S.avatarUrl, S.alias)}
          <div>
            <div class="mu" style="font-size:15px;">Bienvenido de nuevo</div>
            <h2 style="margin:2px 0;font-size:24px;">${esc(S.alias || 'Cazador')}</h2>
            <div class="mu" style="font-size:16px;">Nivel ${lvl} · ${esc(rank.name || `Rango ${rank.k}`)}</div>
          </div>
        </div>
        <div class="rk">${esc(rank.k)}</div>
      </div>
      <div class="row" style="margin-top:14px;font-size:14px;">
        <span class="mu">${next ? `Siguiente: ${esc(next.k)}` : 'Rango máximo'}</span>
        <span class="orb" style="color:var(--ac,#22e6ff);">${xp} XP</span>
      </div>
      <div class="bar" style="margin-top:8px;"><i style="width:${pct}%"></i></div>
    </div>

    <div class="res" style="margin-top:12px;">
      <div class="panel"><b class="xp orb">${xp}</b><small>XP</small></div>
      <div class="panel"><b class="sp orb">${Number(S.sp || 0)}</b><small>PUNTOS HAB.</small></div>
      <div class="panel"><b class="nx orb">${Number(S.noix || 0)}</b><small>NOIX</small></div>
    </div>

    ${missionsSectionHtml}

    <div class="panel" style="margin-top:16px;">
      <div class="tag">ACCESOS RÁPIDOS</div>
      <div class="adm-acts" style="margin-top:8px;">
        <button class="btn sm ok" type="button" data-go="catalog">VER CATÁLOGO</button>
        <button class="btn sm" type="button" data-open-inquiry="">ENCARGO A MEDIDA</button>
        ${typeof DEMO !== 'undefined' && DEMO ? `<button class="btn sm" type="button" id="demoXp">+250 XP DEMO</button>` : ''}
      </div>
    </div>

    <div class="panel" style="margin-top:16px;">
      <div class="tag">REGISTRO</div>
      ${logs.length ? logs.slice(0, 12).map(entry => `
        <div class="adm-row">
          <div>
            <strong>${esc(entry.title || entry.action || entry.message || 'Actividad')}</strong>
            <div class="mu">${esc(entry.detail || entry.notes || '')}</div>
          </div>
        </div>
      `).join('') : `<p class="mu" style="margin:0;">Sin actividad reciente.</p>`}
    </div>
  `;
}

function renderMissionsScreen() {
  const box = $('#s-miss');
  if (!box) return;

  if (!isMissionsEnabled()) {
    box.classList.add('hide');
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }

  const catNames = (typeof CATS !== 'undefined' && Array.isArray(CATS) && CATS.length)
    ? CATS
    : ['DIARIAS', 'SEMANALES', 'EVENTOS', 'SECRETAS', 'LOGROS', 'COMUNIDAD'];

  const catKeys = (typeof CATKEYS !== 'undefined' && Array.isArray(CATKEYS) && CATKEYS.length)
    ? CATKEYS
    : ['diaria', 'semanal', 'evento', 'secreta', 'logro', 'comunidad'];

  const activeCat = Number(S.cat || 0);
  const activeKey = catKeys[activeCat] || 'diaria';

  const missions = (Array.isArray(S.missions) ? S.missions : []).filter(m => {
    const mCat = Number(m.cat ?? -1);
    const mKey = norm(m.category || '');
    return mCat === activeCat || mKey === activeKey;
  });

  box.innerHTML = `
    <div class="tabs" style="margin-bottom:14px;flex-wrap:wrap;">
      ${catNames.map((name, i) => `
        <button type="button" data-cat="${i}" class="${i === activeCat ? 'on' : ''}">${esc(String(name).toUpperCase())}</button>
      `).join('')}
    </div>
    <div class="ms">
      ${missions.length
        ? missions.map(missionCardHtml).join('')
        : `<div class="panel"><p class="mu" style="margin:0;">No hay misiones en esta categoría todavía.</p></div>`}
    </div>
  `;
}

/* ============ RANGOS (REQUISITOS Y BENEFICIOS) ============ */
function renderRanks() {
  const box = $('#s-rank');
  if (!box || typeof RANKS === 'undefined' || !Array.isArray(RANKS)) return;

  const currentIdx = rankIdx();
  const xp = Number(S.xp || 0);
  const curRank = RANKS[currentIdx] || RANKS[0];
  const curPerks = Array.isArray(curRank?.perks) ? curRank.perks : [];

  const summaryHtml = `
    <div class="panel" style="margin-bottom:12px;">
      <div class="tag">PROGRESIÓN DE RANGOS</div>
      <h2 class="orb" style="margin:2px 0 6px;">RANGO ACTUAL: ${esc(curRank.k)} · ${esc(curRank.name || '')}</h2>
      <div class="mu" style="font-size:14px;">Requisito: ${Number(curRank.min || 0)} XP · Tu XP: ${xp} XP</div>
      ${curPerks.length ? `
        <div style="margin-top:10px;">
          <div class="tag" style="margin:0 0 6px;">BENEFICIOS ACTIVOS</div>
          <ul style="margin:0;padding-left:18px;">
            ${curPerks.map(p => `<li>${esc(p)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
    </div>
  `;

  const listHtml = RANKS.map((r, i) => {
    const minXp = Number(r.min || 0);
    const unlocked = xp >= minXp || i <= currentIdx;
    const isCur = i === currentIdx;
    const isOpen = S.open === i;
    const perks = Array.isArray(r.perks) ? r.perks : [];

    return `
      <button type="button" class="rank ${isCur ? 'cur' : ''} ${unlocked ? '' : 'lock'}" data-rk="${i}">
        <div class="l">${esc(r.k)}</div>
        <div style="flex:1;">
          <div class="row">
            <strong>${esc(r.name || `Rango ${r.k}`)}</strong>
            <span class="mu">Requisito: ${minXp} XP</span>
          </div>
          <div class="mu">${isCur ? 'Rango actual' : (unlocked ? 'Desbloqueado' : `Faltan ${Math.max(0, minXp - xp)} XP`)}</div>
        </div>
      </button>
      ${isOpen ? `
        <div class="det">
          <div><strong>Requisitos:</strong> Mínimo ${minXp} XP${r.req ? ` · ${esc(r.req)}` : ''}.</div>
          <div style="margin-top:6px;"><strong>Beneficios:</strong></div>
          ${perks.length
            ? `<ul style="margin:4px 0 0;padding-left:18px;">${perks.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`
            : `<div class="mu">${esc(r.desc || 'Beneficios de progresión del estudio.')}</div>`}
        </div>
      ` : ''}
    `;
  }).join('');

  box.innerHTML = summaryHtml + listHtml;
}

/* ============ PERFIL ============ */
function renderProfile() {
  const box = $('#s-prof');
  if (!box) return;

  const idx = rankIdx();
  const rank = (typeof RANKS !== 'undefined' && RANKS[idx]) ? RANKS[idx] : { k: 'E', min: 0 };
  const lvl = Math.max(1, Math.floor(Number(S.xp || 0) / 250) + 1);
  const val = String(S.avatarUrl || '');
  const presetId = val.startsWith('avatar:') ? val.slice('avatar:'.length) : '';

  box.innerHTML = `
    <div class="panel" style="margin-bottom:12px;">
      <div class="row" style="align-items:flex-start;gap:10px;">
        <div>
          <div class="tag">FICHA DEL CAZADOR</div>
          <div class="id">
            ${renderAvatarHtml(val, S.alias)}
            <div>
              <h2 style="margin:2px 0;font-size:22px;">${esc(S.alias || 'Cazador')}</h2>
              <div class="mu" style="font-size:15px;">Rango ${esc(rank.k)} · Nivel ${lvl}</div>
            </div>
          </div>
        </div>
        <button class="btn sm bad" type="button" id="out">CERRAR SESIÓN</button>
      </div>
    </div>

    <div class="panel" style="margin-bottom:12px;">
      <div class="tag">EDITAR MI PERFIL</div>
      <form id="myProfileForm">
        <label>Nombre de cazador
          <input id="myName" value="${esc(S.alias || '')}" required>
        </label>
        <input type="hidden" id="myAvatarPreset" value="${esc(presetId)}">
        <div style="margin-top:14px;">
          <div class="mu" style="font-size:14px;font-weight:600;">Elige un emblema / avatar</div>
          ${renderAvatarPickerHtml(val)}
        </div>
        <button class="btn" type="submit" style="margin-top:14px;width:auto;">GUARDAR MI PERFIL</button>
      </form>
    </div>

    <div class="panel">
      <div class="tag">SEGURIDAD</div>
      <form id="changePasswordForm">
        <label>Nueva contraseña
          <input id="newPass" type="password" minlength="6">
        </label>
        <label>Confirmar contraseña
          <input id="newPassConfirm" type="password" minlength="6">
        </label>
        <div class="adm-acts" style="margin-top:14px;">
          <button class="btn sm" type="submit">ACTUALIZAR CONTRASEÑA</button>
        </div>
      </form>
    </div>
  `;
}

/* ============ CATÁLOGO PORTFOLIO (PÚBLICO Y PRIVADO) ============ */
function matchCatalogCat(item, cat) {
  const c = norm(item.category || 'disenos');
  if (cat === 'all') return true;
  if (cat === 'disenos') return c === 'disenos' || c === 'design' || c === 'designs';
  if (cat === 'tattoos') return c === 'tattoos' || c === 'tatuajes' || c === 'realizados';
  if (cat === 'arte') return c === 'arte' || c === 'art' || c === 'prints' || c === 'merch';
  if (cat === 'grabado') return c === 'grabado' || c === 'engraving' || c === 'encargos';
  return c === cat;
}

function catalogTagLabel(category) {
  const c = norm(category || 'disenos');
  if (c === 'tattoos' || c === 'tatuajes' || c === 'realizados') return 'TATUAJE REALIZADO';
  if (c === 'arte' || c === 'art' || c === 'prints' || c === 'merch') return 'MI ARTE';
  if (c === 'grabado' || c === 'engraving' || c === 'encargos') return 'GRABADO Y ENCARGOS';
  return 'DISEÑO DISPONIBLE';
}

function buildCatalogHtml() {
  const items = Array.isArray(S.catalogItems) ? S.catalogItems : [];
  const validCats = ['all', 'disenos', 'tattoos', 'arte', 'grabado'];
  const cat = validCats.includes(S.catalogCat) ? S.catalogCat : 'all';
  const filtered = items.filter(i => matchCatalogCat(i, cat));

  const headerHtml = `
    <div class="panel" style="margin-bottom:14px;">
      <div class="row" style="gap:12px;flex-wrap:wrap;">
        <div>
          <div class="tag" style="margin:0">PORTFOLIO &amp; TIENDA DE ESTUDIO</div>
          <h2 class="orb" style="margin:4px 0 2px;">GALERÍA DE PIEZAS Y DISEÑOS</h2>
          <p class="mu" style="margin:0;">Explora los diseños listos para reservar, tatuajes realizados, arte y grabados.</p>
        </div>
        <button class="btn sm ok" type="button" data-open-inquiry="">ENCARGO A MEDIDA</button>
      </div>
    </div>
  `;

  const navHtml = `
    <div class="tabs" style="margin-bottom:14px;flex-wrap:wrap;">
      <button type="button" data-ccat="all" class="${cat === 'all' ? 'on' : ''}">TODO</button>
      <button type="button" data-ccat="disenos" class="${cat === 'disenos' ? 'on' : ''}">DISEÑOS DISPONIBLES</button>
      <button type="button" data-ccat="tattoos" class="${cat === 'tattoos' ? 'on' : ''}">TATUAJES REALIZADOS</button>
      <button type="button" data-ccat="arte" class="${cat === 'arte' ? 'on' : ''}">MI ARTE</button>
      <button type="button" data-ccat="grabado" class="${cat === 'grabado' ? 'on' : ''}">GRABADO Y ENCARGOS</button>
    </div>
  `;

  if (!filtered.length) {
    return headerHtml + navHtml + `<div class="panel"><p class="mu">No hay elementos en esta sección todavía.</p></div>`;
  }

  const cardsHtml = filtered.map(item => {
    const c = norm(item.category || 'disenos');
    const isDesign = c === 'disenos' || c === 'design' || c === 'designs';
    const isCustom = c === 'arte' || c === 'art' || c === 'prints' || c === 'merch' || c === 'grabado' || c === 'engraving' || c === 'encargos';
    const noixReward = Number(item.noix_cost || 0);
    const imgHtml = item.image_url
      ? `<img src="${esc(item.image_url)}" alt="${esc(item.title || 'Pieza')}" class="cat-img" loading="lazy">`
      : '';

    let actionBtn = '';
    if (isDesign) {
      actionBtn = `<button class="btn sm ok" type="button" data-open-inquiry="${esc(item.id)}" data-item-title="${esc(item.title)}">SOLICITAR RESERVA</button>`;
    } else if (isCustom) {
      actionBtn = `<button class="btn sm" type="button" data-open-inquiry="" data-item-title="${esc(item.title)}">ENCARGO A MEDIDA</button>`;
    }

    return `
      <article class="panel cat-card">
        <div>
          ${imgHtml}
          <div class="row" style="margin-top:8px;">
            <span class="tag">${esc(catalogTagLabel(item.category))}</span>
            ${isDesign && noixReward > 0 ? `<span class="st nx">+${noixReward} NOIX AL TATUARTE</span>` : ''}
          </div>
          <h3 class="orb" style="margin:6px 0;">${esc(item.title || 'Sin título')}</h3>
          <p class="mu" style="margin:0;">${esc(item.description || '')}</p>
        </div>
        ${actionBtn}
      </article>
    `;
  }).join('');

  return headerHtml + navHtml + `<div class="cat-grid">${cardsHtml}</div>`;
}

function renderCatalog() {
  const html = buildCatalogHtml();
  if ($('#s-catalog-pub')) $('#s-catalog-pub').innerHTML = html;
  if ($('#s-catalog')) $('#s-catalog').innerHTML = html;
}

/* ============ PANEL ADMIN RECOGIDO ============ */
function renderAdmin() {
  const host = $('#s-admin');
  if (!host) return;

  const allowMissions = isMissionsEnabled();
  let tab = S.adminTab || 'access';
  if (tab === 'missions' && !allowMissions) {
    tab = 'access';
    S.adminTab = 'access';
  }

  const users = Array.isArray(S.adminUsers) ? S.adminUsers : [];
  const reqs = allowMissions && Array.isArray(S.pendingRequests) ? S.pendingRequests : [];
  const inquiries = Array.isArray(S.catalogInquiries) ? S.catalogInquiries : [];
  const catalog = Array.isArray(S.catalogItems) ? S.catalogItems : [];
  const missions = allowMissions && Array.isArray(S.missions) ? S.missions : [];

  const tabsHtml = `
    <div class="tabs" style="margin-bottom:14px;">
      <button type="button" data-atab="access" class="${tab === 'access' ? 'on' : ''}">ACCESO</button>
      <button type="button" data-atab="xp" class="${tab === 'xp' ? 'on' : ''}">XP / NOIX</button>
      ${allowMissions ? `<button type="button" data-atab="missions" class="${tab === 'missions' ? 'on' : ''}">MISIONES</button>` : ''}
      <button type="button" data-atab="catalog" class="${tab === 'catalog' ? 'on' : ''}">CATÁLOGO / ENCARGOS</button>
    </div>
  `;

  let body = '';

  if (tab === 'access') {
    const accepted = users.filter(u => norm(u.access_status) === 'approved');
    const pendingUsers = users.filter(u => norm(u.access_status) !== 'approved');
    const labelUser = u => {
      const mail = (u.email || '').trim();
      const alias = (u.username || '').trim();
      if (mail && alias && mail.toLowerCase() !== alias.toLowerCase()) return `${mail} · ${alias}`;
      return mail || alias || u.id;
    };

    const pendingUsersHtml = pendingUsers.length
      ? pendingUsers.map(u => `
          <div class="adm-row">
            <div>
              <strong>${esc(labelUser(u))}</strong>
              <div class="mu">Estado: ${esc(u.access_status || 'pending')} · XP: ${Number(u.xp || 0)}</div>
            </div>
            <div class="adm-acts">
              <button class="btn sm ok" type="button" data-acc-approve="${esc(u.id)}">APROBAR</button>
              <button class="btn sm warn" type="button" data-acc-block="${esc(u.id)}">BLOQUEAR</button>
              <button class="btn sm bad" type="button" data-acc-del="${esc(u.id)}">BORRAR</button>
            </div>
          </div>
        `).join('')
      : `<p class="mu">No hay solicitudes de acceso pendientes.</p>`;

    const acceptedHtml = accepted.length
      ? accepted.map(u => `
          <div class="adm-row">
            <div>
              <strong>${esc(labelUser(u))}</strong>
              <div class="mu">approved${u.is_admin ? ' · ADMIN' : ''} · XP: ${Number(u.xp || 0)}</div>
            </div>
            <div class="adm-acts">
              <button class="btn sm" type="button" data-edit-user="${esc(u.id)}">EDITAR</button>
              <button class="btn sm warn" type="button" data-acc-block="${esc(u.id)}">BLOQUEAR</button>
            </div>
          </div>
        `).join('')
      : `<p class="mu">Sin cazadores aceptados.</p>`;

    const allUsersHtml = users.length
      ? users.map(u => {
          const isApproved = norm(u.access_status) === 'approved';
          return `
            <div class="adm-row">
              <div>
                <strong>${esc(labelUser(u))}</strong>
                <div class="mu">Estado: ${esc(u.access_status || 'pending')} · XP: ${Number(u.xp || 0)}</div>
              </div>
              <div class="adm-acts">
                ${!isApproved ? `<button class="btn sm ok" type="button" data-acc-approve="${esc(u.id)}">APROBAR</button>` : ''}
                <button class="btn sm warn" type="button" data-acc-block="${esc(u.id)}">BLOQUEAR</button>
                <button class="btn sm bad" type="button" data-acc-del="${esc(u.id)}">BORRAR</button>
              </div>
            </div>
          `;
        }).join('')
      : `<p class="mu">No hay usuarios cargados.</p>`;

    const selectedUser = users.find(u => String(u.id) === String(S.editUserId)) || users[0] || null;
    const editFormHtml = selectedUser ? `
      <form id="editProfileForm">
        <label>Usuario
          <select id="epUser">
            ${users.map(u => `<option value="${esc(u.id)}" ${String(u.id) === String(selectedUser.id) ? 'selected' : ''}>${esc(labelUser(u))}</option>`).join('')}
          </select>
        </label>
        <label>Alias <input id="epName" value="${esc(selectedUser.username || '')}"></label>
        <label>Avatar <input id="epAvatar" value="${esc(selectedUser.avatar_url || '')}"></label>
        <label>Estado
          <select id="epStatus">
            <option value="pending" ${norm(selectedUser.access_status) === 'pending' ? 'selected' : ''}>pending</option>
            <option value="approved" ${norm(selectedUser.access_status) === 'approved' ? 'selected' : ''}>approved</option>
            <option value="blocked" ${norm(selectedUser.access_status) === 'blocked' ? 'selected' : ''}>blocked</option>
          </select>
        </label>
        <label>Admin
          <select id="epAdmin">
            <option value="false" ${!selectedUser.is_admin ? 'selected' : ''}>No</option>
            <option value="true" ${selectedUser.is_admin ? 'selected' : ''}>Sí</option>
          </select>
        </label>
        <label>Rango manual (vacío = automático)
          <input id="epRank" type="number" value="${selectedUser.rank_override ?? ''}">
        </label>
        <div class="adm-acts" style="margin-top:12px;">
          <button class="btn sm ok" type="submit">GUARDAR PERFIL</button>
        </div>
      </form>
    ` : `<p class="mu">Selecciona un usuario.</p>`;

    const reqsHtml = reqs.length
      ? reqs.map(r => `
          <div class="adm-row">
            <div>
              <strong>Misión #${esc(r.mission_id)}</strong>
              <div class="mu">Usuario: ${esc(r.user_id)} · ${esc(r.proof || 'Sin prueba')}</div>
            </div>
            <div class="adm-acts">
              <button class="btn sm ok" type="button" data-req-ok="${esc(r.id)}">APROBAR</button>
              <button class="btn sm bad" type="button" data-req-no="${esc(r.id)}">RECHAZAR</button>
            </div>
          </div>
        `).join('')
      : `<p class="mu">No hay solicitudes de misión pendientes.</p>`;

    const boxes = [
      admBox('Solicitudes de acceso pendientes', pendingUsersHtml, { count: pendingUsers.length, open: true })
    ];
    if (allowMissions) {
      boxes.push(admBox('Solicitud de misión pendientes', reqsHtml, { count: reqs.length, open: true }));
    }
    boxes.push(
      admBox('Cazadores aceptados', acceptedHtml, { count: accepted.length, open: false }),
      admBox('Todos los usuarios y acceso', allUsersHtml, { count: users.length, open: false }),
      admBox('Editar perfil y rango', editFormHtml, { open: false })
    );
    body = boxes.join('');
  }

  if (tab === 'xp') {
    const grantHtml = `
      <form id="grantForm">
        <label>Cazador
          <select id="gUser">
            ${users.map(u => `<option value="${esc(u.id)}">${esc(u.username || u.email || u.id)}</option>`).join('')}
          </select>
        </label>
        <label>XP <input id="gXp" type="number" value="0"></label>
        <label>PH <input id="gSp" type="number" value="0"></label>
        <label>NOIX <input id="gNoix" type="number" value="0"></label>
        <div class="adm-acts" style="margin-top:12px;">
          <button class="btn sm ok" type="submit">ASIGNAR RECOMPENSA</button>
        </div>
      </form>
    `;
    body = admBox('Asignar XP / PH / NOIX', grantHtml, { open: true });
  }

  if (tab === 'missions' && allowMissions) {
    const editing = missions.find(m => String(m.id) === String(S.editingMissionId)) || null;
    const formHtml = `
      <form id="missForm">
        <input type="hidden" id="mId" value="${esc(editing?.id || '')}">
        <label>Título <input id="mTitle" required value="${esc(editing?.name || '')}"></label>
        <label>Descripción <textarea id="mDesc">${esc(editing?.desc || '')}</textarea></label>
        <label>Categoría
          <select id="mCat">
            <option value="0" ${Number(editing?.cat) === 0 ? 'selected' : ''}>Diaria</option>
            <option value="1" ${Number(editing?.cat) === 1 ? 'selected' : ''}>Semanal</option>
            <option value="2" ${Number(editing?.cat) === 2 ? 'selected' : ''}>Evento</option>
            <option value="3" ${Number(editing?.cat) === 3 ? 'selected' : ''}>Secreta</option>
            <option value="4" ${Number(editing?.cat) === 4 ? 'selected' : ''}>Logro</option>
            <option value="5" ${Number(editing?.cat) === 5 ? 'selected' : ''}>Comunidad</option>
          </select>
        </label>
        <label>XP <input id="mXp" type="number" value="${Number(editing?.xp || 0)}"></label>
        <label>PH <input id="mSp" type="number" value="${Number(editing?.sp || 0)}"></label>
        <label>NOIX <input id="mNoix" type="number" value="${Number(editing?.noix || 0)}"></label>
        <div class="adm-acts" style="margin-top:12px;">
          <button class="btn sm ok" type="submit">${editing ? 'GUARDAR CAMBIOS' : 'CREAR MISIÓN'}</button>
          ${editing ? `<button class="btn sm" type="button" id="cancelEditM">CANCELAR</button>` : ''}
        </div>
      </form>
    `;

    const listHtml = missions.length
      ? missions.map(m => `
          <div class="adm-row">
            <div>
              <strong>${esc(m.name)}</strong>
              <div class="mu">+${m.xp} XP · +${m.sp} PH · +${m.noix} NOIX</div>
            </div>
            <div class="adm-acts">
              <button class="btn sm" type="button" data-m-edit="${esc(m.id)}">EDITAR</button>
              <button class="btn sm bad" type="button" data-m-del="${esc(m.id)}">BORRAR</button>
            </div>
          </div>
        `).join('')
      : `<p class="mu">No hay misiones activas.</p>`;

    body = [
      admBox(editing ? 'Editar misión' : 'Nueva misión', formHtml, { open: true }),
      admBox('Misiones activas', listHtml, { count: missions.length, open: false })
    ].join('');
  }

  if (tab === 'catalog') {
    const editingItem = catalog.find(c => String(c.id) === String(S.editingCatalogId)) || null;
    const itemFormHtml = `
      <form id="catalogItemForm">
        <input type="hidden" id="cId" value="${esc(editingItem?.id || '')}">
        <label>Título <input id="cTitle" required value="${esc(editingItem?.title || '')}"></label>
        <label>Sección
          <select id="cCategory">
            <option value="disenos" ${norm(editingItem?.category || 'disenos') === 'disenos' ? 'selected' : ''}>Diseños disponibles</option>
            <option value="tattoos" ${norm(editingItem?.category || '') === 'tattoos' ? 'selected' : ''}>Tatuajes realizados</option>
            <option value="arte" ${norm(editingItem?.category || '') === 'arte' ? 'selected' : ''}>Mi arte</option>
            <option value="grabado" ${norm(editingItem?.category || '') === 'grabado' ? 'selected' : ''}>Grabado y encargos</option>
          </select>
        </label>
        <label>Descripción <textarea id="cDesc">${esc(editingItem?.description || '')}</textarea></label>
        <label>Recompensa NOIX al tatuarse <input id="cNoix" type="number" value="${Number(editingItem?.noix_cost || 0)}"></label>
        <label>PH extra (opcional) <input id="cPh" type="number" value="${Number(editingItem?.ph_cost || 0)}"></label>
        <label>URL imagen <input id="cImageUrl" value="${esc(editingItem?.image_url || '')}"></label>
        <label>Subir imagen <input id="cImageFile" type="file" accept="image/*"></label>
        <div class="adm-acts" style="margin-top:12px;">
          <button class="btn sm ok" type="submit">${editingItem ? 'ACTUALIZAR PIEZA' : 'PUBLICAR PIEZA'}</button>
          ${editingItem ? `<button class="btn sm" type="button" id="cancelEditCat">CANCELAR</button>` : ''}
        </div>
      </form>
    `;

    const piecesHtml = catalog.length
      ? catalog.map(c => `
          <div class="adm-row">
            <div style="display:flex;align-items:center;gap:10px;">
              ${c.image_url ? `<img src="${esc(c.image_url)}" alt="${esc(c.title)}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid var(--line);">` : ''}
              <div>
                <strong>${esc(c.title)}</strong>
                <div class="mu">${esc(catalogTagLabel(c.category))} · +${Number(c.noix_cost || 0)} NOIX</div>
              </div>
            </div>
            <div class="adm-acts">
              <button class="btn sm" type="button" data-c-edit="${esc(c.id)}">EDITAR</button>
              <button class="btn sm bad" type="button" data-c-del="${esc(c.id)}">BORRAR</button>
            </div>
          </div>
        `).join('')
      : `<p class="mu">No hay piezas publicadas.</p>`;

    const inquiriesHtml = inquiries.length
      ? inquiries.map(iq => `
          <div class="adm-row">
            <div>
              <strong>${esc(iq.client_name || 'Sin nombre')}</strong>
              <span class="st ${norm(iq.status) === 'completed' ? 'completada' : 'pending'}">${esc(iq.status || 'pending')}</span>
              <div class="mu">${esc(iq.inquiry_type || 'reserva_diseno')} · ${esc(iq.contact_info || '')}</div>
              <div style="margin-top:4px;">${esc(iq.notes || '')}</div>
            </div>
            <div class="adm-acts">
              <button class="btn sm ok" type="button" data-iq-done="${esc(iq.id)}">HECHO</button>
              <button class="btn sm bad" type="button" data-iq-del="${esc(iq.id)}">BORRAR</button>
            </div>
          </div>
        `).join('')
      : `<p class="mu">No hay solicitudes ni encargos todavía.</p>`;

    body = [
      admBox('Solicitudes y encargos', inquiriesHtml, { count: inquiries.length, open: true }),
      admBox(editingItem ? 'Editar pieza de catálogo' : 'Nueva pieza de catálogo', itemFormHtml, { open: false }),
      admBox('Piezas publicadas', piecesHtml, { count: catalog.length, open: false })
    ].join('');
  }

  host.innerHTML = tabsHtml + body;
}

/* ============ RENDER GENERAL ============ */
function render() {
  const allowMissions = isMissionsEnabled();

  document.querySelectorAll('nav button[data-go="missions"], [data-go="missions"]').forEach(btn => {
    btn.classList.toggle('hide', !allowMissions);
    btn.style.display = allowMissions ? '' : 'none';
  });

  ['s-missions', 's-miss'].forEach(id => {
    const scr = document.getElementById(id);
    if (!scr) return;
    scr.classList.toggle('hide', !allowMissions);
    scr.style.display = allowMissions ? '' : 'none';
    if (!allowMissions && scr.classList.contains('on')) {
      scr.classList.remove('on');
      const fallbackScr = document.getElementById('s-catalog') || document.getElementById('s-prof') || document.getElementById('s-home');
      fallbackScr?.classList.add('on');
      document.querySelectorAll('nav button').forEach(b => {
        const go = b.dataset.go;
        b.classList.toggle('on', fallbackScr?.id === 's-' + go);
      });
    }
  });

  const idx = rankIdx();
  const rank = (typeof RANKS !== 'undefined' && RANKS[idx]) ? RANKS[idx] : { k: 'E', min: 0 };

  if ($('#sideRankLine')) {
    $('#sideRankLine').textContent = `Rango ${rank.k} · ${Number(S.xp || 0)} XP`;
  }

  renderHome();
  if (allowMissions) renderMissionsScreen();
  renderRanks();
  renderProfile();
  renderCatalog();
  if (S.isAdmin) renderAdmin();
}
