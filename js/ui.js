const $ = window.$ || ((sel, root = document) => root.querySelector(sel));
const norm = window.norm || (v => String(v || '').trim().toLowerCase());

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

const DEFAULT_THEME = {
  headingFont: "'Rajdhani', system-ui, sans-serif",
  bodyFont: "'Rajdhani', system-ui, sans-serif",
  tagSize: 10,
  headingSize: 20,
  bodySize: 15,
  accent: '#a855f7',
  muColor: '#a59ec4',
  encargoWrap: 'normal'
};

function getThemeConfig() {
  try {
    const raw = localStorage.getItem('nl_theme_v1');
    return { ...DEFAULT_THEME, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return { ...DEFAULT_THEME };
  }
}

function applyThemeConfig(cfg = null) {
  const t = { ...getThemeConfig(), ...(cfg || {}) };
  const root = document.documentElement;

  root.style.setProperty('--mu', t.muColor);
  root.style.setProperty('--accent-admin', t.accent);

  let styleEl = document.getElementById('admin-theme-overrides');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'admin-theme-overrides';
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = `
    #publicView .screens .tag { font-size: ${Number(t.tagSize)}px !important; }
    #publicView .screens h1, #publicView .screens h2 {
      font-family: ${t.headingFont} !important;
      font-size: ${Number(t.headingSize)}px !important;
    }
    #publicView .screens .mu, #s-catalog-pub .mu {
      font-family: ${t.bodyFont} !important;
      font-size: ${Number(t.bodySize)}px !important;
      color: var(--mu) !important;
    }
    #s-catalog-pub .cat-head-btn {
      white-space: ${t.encargoWrap === 'nowrap' ? 'nowrap' : 'normal'} !important;
    }
  `;
}

function rankIdx() {
  if (typeof RANKS === 'undefined' || !Array.isArray(RANKS) || !RANKS.length) return 0;
  if (S.manualRank !== null && S.manualRank !== undefined && S.manualRank !== '' && RANKS[Number(S.manualRank)]) {
    return Number(S.manualRank);
  }
  const xp = Number(S.xp || 0);
  let idx = 0;
  RANKS.forEach((r, i) => {
    const reqXp = Number(r.xp ?? r.min ?? 0);
    if (xp >= reqXp) idx = i;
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

function renderHome() {
  const box = $('#s-home');
  if (!box) return;

  const idx = rankIdx();
  const rank = (typeof RANKS !== 'undefined' && RANKS[idx]) ? RANKS[idx] : { k: 'E', xp: 0, n: 'Iniciado' };
  const next = (typeof RANKS !== 'undefined' && RANKS[idx + 1]) ? RANKS[idx + 1] : null;
  const xp = Number(S.xp || 0);
  const lvl = Math.max(1, Math.floor(xp / 250) + 1);
  const curMin = Number(rank.xp ?? rank.min ?? 0);
  const nextMin = next ? Number(next.xp ?? next.min ?? 0) : curMin;
  const pct = next
    ? Math.max(0, Math.min(100, ((xp - curMin) / Math.max(1, nextMin - curMin)) * 100))
    : 100;

  const logs = Array.isArray(S.log) ? S.log : [];

  box.innerHTML = `
    <div class="panel">
      <div class="tag">CENTRO DE OPERACIONES</div>
      <div class="row" style="align-items:center;">
        <div class="id">
          ${renderAvatarHtml(S.avatarUrl, S.alias)}
          <div>
            <div class="mu" style="font-size:15px;">Bienvenido de nuevo</div>
            <h2 style="margin:2px 0;font-size:24px;">${esc(S.alias || 'Cazador')}</h2>
            <div class="mu" style="font-size:16px;">Nivel ${lvl} · ${esc(rank.n || rank.name || `Rango ${rank.k}`)}</div>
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
      <div class="panel"><b class="nx orb">${Number(S.noix || 0)}</b><small>NOIX</small></div>
    </div>

    <div class="panel" style="margin-top:16px;">
      <div class="row">
        <div class="tag" style="margin:0;">ACCESOS RÁPIDOS</div>
        <button class="btn sm" type="button" data-open-inquiry="">ENCARGO<br>A MEDIDA</button>
      </div>
      <div class="adm-acts" style="margin-top:10px;">
        <button class="btn sm ok" type="button" data-go="catalog">VER CATÁLOGO</button>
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

/* ============ RANGOS (REQUISITOS Y BENEFICIOS) ============ */
function renderRanks() {
  const box = $('#s-rank');
  if (!box || typeof RANKS === 'undefined' || !Array.isArray(RANKS)) return;

  const hasManual = S.manualRank !== null && S.manualRank !== undefined && S.manualRank !== '' && RANKS[Number(S.manualRank)];
  const currentIdx = rankIdx();
  const xp = Number(S.xp || 0);
  const curRank = RANKS[currentIdx] || RANKS[0];
  const curMin = Number(curRank.xp ?? curRank.min ?? 0);
  const curPerks = Array.isArray(curRank?.perks) ? curRank.perks : [];

  const summaryHtml = `
    <div class="panel" style="margin-bottom:12px;">
      <div class="tag">PROGRESIÓN DE RANGOS</div>
      <h2 class="orb" style="margin:2px 0 6px;">RANGO ACTUAL: ${esc(curRank.k)} · ${esc(curRank.n || curRank.name || '')}</h2>
      <div class="mu" style="font-size:14px;">Requisito: ${curMin} XP · Tu XP: ${xp} XP</div>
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
    const minXp = Number(r.xp ?? r.min ?? 0);
    const unlocked = i === 0 || xp >= minXp || (hasManual && i <= currentIdx);
    const isCur = i === currentIdx;
    const isOpen = unlocked && S.open === i;
    const perks = Array.isArray(r.perks) ? r.perks : [];

    return `
      <button
        type="button"
        class="rank ${isCur ? 'cur' : ''} ${unlocked ? '' : 'lock'}"
        ${unlocked ? `data-rk="${i}"` : 'aria-disabled="true"'}
        aria-expanded="${isOpen ? 'true' : 'false'}"
      >
        <div class="l">${esc(r.k)}</div>
        <div style="flex:1;">
          <div class="row">
            <strong>${esc(r.n || r.name || `Rango ${r.k}`)}</strong>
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
      <div class="row cat-head">
        <div class="cat-head-text">
          <div class="tag" style="margin:0">PORTFOLIO &amp; TIENDA</div>
          <h2 style="margin:4px 0 2px;">GALERÍA DE PIEZAS<br>Y DISEÑOS</h2>
          <p class="mu" style="margin:0;">Explora los diseños listos para reservar, tatuajes realizados, arte y grabados.</p>
        </div>
        <button class="btn sm ok cat-head-btn" type="button" data-open-inquiry="">ENCARGO<br>A MEDIDA</button>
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

  let tab = S.adminTab || 'access';
  if (tab === 'missions') {
    tab = 'access';
    S.adminTab = 'access';
  }

  const users = Array.isArray(S.adminUsers) ? S.adminUsers : [];
  const inquiries = Array.isArray(S.catalogInquiries) ? S.catalogInquiries : [];
  const catalog = Array.isArray(S.catalogItems) ? S.catalogItems : [];

  const tabsHtml = `
    <div class="tabs" style="margin-bottom:14px;">
      <button type="button" data-atab="access" class="${tab === 'access' ? 'on' : ''}">ACCESO</button>
      <button type="button" data-atab="xp" class="${tab === 'xp' ? 'on' : ''}">XP / NOIX</button>
      <button type="button" data-atab="catalog" class="${tab === 'catalog' ? 'on' : ''}">CATÁLOGO / ENCARGOS</button>
      <button type="button" data-atab="theme" class="${tab === 'theme' ? 'on' : ''}">ESTÉTICA</button>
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

    body = [
      admBox('Solicitudes de acceso pendientes', pendingUsersHtml, { count: pendingUsers.length, open: true }),
      admBox('Cazadores aceptados', acceptedHtml, { count: accepted.length, open: false }),
      admBox('Todos los usuarios y acceso', allUsersHtml, { count: users.length, open: false }),
      admBox('Editar perfil y rango', editFormHtml, { open: false })
    ].join('');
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

  if (tab === 'theme') {
    const t = getThemeConfig();
    const themeHtml = `
      <form id="themeForm">
        <label>Tamaño tag (px) <input id="thTagSize" type="number" min="8" max="24" value="${Number(t.tagSize)}"></label>
        <label>Tamaño títulos catálogo (px) <input id="thHeadingSize" type="number" min="14" max="42" value="${Number(t.headingSize)}"></label>
        <label>Tamaño textos .mu (px) <input id="thBodySize" type="number" min="11" max="24" value="${Number(t.bodySize)}"></label>
        <label>Color .mu <input id="thMuColor" type="color" value="${esc(t.muColor)}"></label>
        <label>Color acento <input id="thAccent" type="color" value="${esc(t.accent)}"></label>
        <label>Botón encargo
          <select id="thEncargoWrap">
            <option value="normal" ${t.encargoWrap === 'normal' ? 'selected' : ''}>Partir en líneas</option>
            <option value="nowrap" ${t.encargoWrap === 'nowrap' ? 'selected' : ''}>Una sola línea</option>
          </select>
        </label>
        <div class="adm-acts" style="margin-top:12px;">
          <button class="btn sm ok" type="submit">GUARDAR ESTÉTICA</button>
          <button class="btn sm" type="button" id="resetThemeBtn">RESTAURAR</button>
        </div>
      </form>
    `;
    body = admBox('Estética de la web', themeHtml, { open: true });
  }

  host.innerHTML = tabsHtml + body;
}

/* ============ RENDER GENERAL ============ */
function render() {
  document.querySelectorAll('nav button[data-go="missions"], [data-go="missions"]').forEach(btn => {
    btn.classList.add('hide');
    btn.style.display = 'none';
  });

  ['s-missions', 's-miss'].forEach(id => {
    const scr = document.getElementById(id);
    if (!scr) return;
    scr.classList.add('hide');
    scr.style.display = 'none';
    if (scr.classList.contains('on')) {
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
  renderRanks();
  renderProfile();
  renderCatalog();
  if (S.isAdmin) renderAdmin();
  applyThemeConfig();
}
