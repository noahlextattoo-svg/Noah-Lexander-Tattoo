/* ============ UTILIDADES DE INTERFAZ ============ */
const $ = s => document.querySelector(s);

function esc(v) {
  return String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
}

/* ============ RANGOS Y PROGRESO ============ */
function rankOf(xp) {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].xp) idx = i;
  }
  return idx;
}

function gain(xp, sp, noix, reason) {
  const prevRank = rankOf(S.xp);
  S.xp = Math.max(0, S.xp + (xp || 0));
  S.sp = Math.max(0, S.sp + (sp || 0));
  S.noix = Math.max(0, S.noix + (noix || 0));

  const parts = [];
  if (xp) parts.push((xp > 0 ? '+' : '') + xp + ' XP');
  if (sp) parts.push((sp > 0 ? '+' : '') + sp + ' PH');
  if (noix) parts.push((noix > 0 ? '+' : '') + noix + ' NOIX');

  S.log.unshift({
    t: reason || 'Movimiento del sistema',
    d: parts.join(' · ') || 'Actualizado'
  });
  S.log = S.log.slice(0, 25);

  const nextRank = rankOf(S.xp);
  render();
  if (nextRank > prevRank) {
    const r = RANKS[nextRank];
    const sub = $('#upSub');
    const up = $('#up');
    if (sub) sub.textContent = 'Has alcanzado el rango ' + r.k + ' · ' + r.n + '.';
    if (up) up.classList.remove('hide');
  }
}

/* ============ RENDERIZADO PRINCIPAL ============ */
function render() {
  const rkIdx = rankOf(S.xp);
  const rk = RANKS[rkIdx];
  const nx = RANKS[rkIdx + 1];
  const doneMissions = S.missions.filter(m => m.state === 'completada').length;

  const hName = $('#hName');
  const hRank = $('#hRank');
  const hXp = $('#hXp');
  const hNoix = $('#hNoix');
  if (hName) hName.textContent = S.alias || 'Cazador';
  if (hRank) hRank.textContent = 'RANGO ' + rk.k;
  if (hXp) hXp.textContent = S.xp + ' XP';
  if (hNoix) hNoix.textContent = S.noix + ' NOIX';

  const navAdmin = $('#navAdmin');
  const sAdmin = $('#s-admin');
  if (navAdmin) navAdmin.classList.toggle('hide', !S.isAdmin);
  if (sAdmin && !S.isAdmin && sAdmin.classList.contains('on')) {
    sAdmin.classList.remove('on');
    const sHome = $('#s-home');
    if (sHome) sHome.classList.add('on');
    document.querySelectorAll('nav button').forEach((b, i) => b.classList.toggle('on', i === 0));
  }

  renderHome(rk, nx, doneMissions);
  renderMissions();
  renderRanks(rkIdx, doneMissions);
  renderProfile(rk, doneMissions);
  if (S.isAdmin) renderAdmin();
}

function renderHome(rk, nx, doneMissions) {
  const el = $('#s-home');
  if (!el) return;

  let pct = 100;
  let metaTxt = 'Rango máximo alcanzado';
  if (nx) {
    const span = Math.max(1, nx.xp - rk.xp);
    pct = Math.max(0, Math.min(100, Math.round(((S.xp - rk.xp) / span) * 100)));
    metaTxt = (S.xp - rk.xp) + ' / ' + span + ' XP para rango ' + nx.k + ' · ' + nx.n;
  }

  const activeMissions = S.missions.filter(m => m.active !== false && m.state !== 'completada').slice(0, 3);
  const recentLog = S.log.slice(0, 5);

  el.innerHTML = `
    <div class="card">
      <div class="row">
        <div>
          <div class="muted">ESTADO DEL CAZADOR</div>
          <h2 style="margin-top:4px">${esc(rk.k)} · ${esc(rk.n)}</h2>
        </div>
        <span class="tag">${esc(S.xp)} XP</span>
      </div>
      <div class="bar-wrap"><div class="bar" style="width:${pct}%"></div></div>
      <div class="row muted" style="margin-top:8px;font-size:13px">
        <span>${esc(metaTxt)}</span>
        <span>${pct}%</span>
      </div>
      <div class="stats3" style="margin-top:14px">
        <div class="stat"><div class="v">${esc(S.xp)}</div><div class="l">XP</div></div>
        <div class="stat"><div class="v">${esc(S.sp)}</div><div class="l">PH</div></div>
        <div class="stat"><div class="v">${esc(S.noix)}</div><div class="l">NOIX</div></div>
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn pri" data-go="missions">VER MISIONES</button>
        <button class="btn" id="demoXp">+250 XP PRUEBA</button>
      </div>
    </div>

    <div class="card">
      <h3>Misiones activas</h3>
      ${activeMissions.length ? activeMissions.map(m => `
        <div class="item">
          <div>
            <div><strong>${esc(m.name)}</strong> <span class="tag">${esc(ST[m.state] || m.state)}</span></div>
            <div class="muted" style="font-size:13px;margin-top:3px">${esc(m.desc)}</div>
          </div>
          <div class="right">
            <div class="muted" style="font-size:12px">+${esc(m.xp)} XP${m.sp ? ' · +' + esc(m.sp) + ' PH' : ''}${m.noix ? ' · +' + esc(m.noix) + ' NOIX' : ''}</div>
            ${m.state === 'disponible' || m.state === 'rechazada'
              ? `<button class="btn ok" style="margin-top:6px" data-ask="${esc(m.id)}">SOLICITAR</button>`
              : ''}
          </div>
        </div>
      `).join('') : `<div class="muted">No hay misiones pendientes en este momento.</div>`}
    </div>

    <div class="card">
      <h3>Actividad reciente</h3>
      ${recentLog.length ? recentLog.map(item => `
        <div class="item">
          <span>${esc(item.t)}</span>
          <strong class="ok">${esc(item.d)}</strong>
        </div>
      `).join('') : `<div class="muted">Aún no hay movimientos registrados (${doneMissions} misiones completadas).</div>`}
    </div>

    <div class="card">
      <h3>Reglas, premios y dinámicas</h3>
      <div class="muted" style="font-size:12px;margin-bottom:4px">REGLAS</div>
      <ul class="list">${(S.extras.rules || []).map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="muted" style="font-size:12px;margin:10px 0 4px">PREMIOS</div>
      <ul class="list">${(S.extras.prizes || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      <div class="muted" style="font-size:12px;margin:10px 0 4px">JUEGOS Y EVENTOS</div>
      <ul class="list">${(S.extras.games || []).map(g => `<li>${esc(g)}</li>`).join('')}</ul>
    </div>
  `;
}

function renderMissions() {
  const el = $('#s-missions');
  if (!el) return;

  const tabs = CATS.map((c, idx) =>
    `<button class="tab ${S.cat === idx ? 'on' : ''}" data-cat="${idx}">${esc(c)}</button>`
  ).join('');

  const list = S.missions.filter(m => m.active !== false && m.cat === S.cat);

  el.innerHTML = `
    <div class="card">
      <div class="tabs">${tabs}</div>
      ${list.length ? list.map(m => {
        const canAsk = m.state === 'disponible' || m.state === 'rechazada';
        return `
          <div class="item">
            <div>
              <div><strong>${esc(m.name)}</strong> <span class="tag">${esc(ST[m.state] || m.state)}</span></div>
              <div class="muted" style="font-size:13px;margin-top:3px">${esc(m.desc)}</div>
              <div class="muted" style="font-size:12px;margin-top:4px">Recompensa: +${esc(m.xp)} XP${m.sp ? ' · +' + esc(m.sp) + ' PH' : ''}${m.noix ? ' · +' + esc(m.noix) + ' NOIX' : ''}</div>
            </div>
            <div class="right">
              ${canAsk ? `<button class="btn ok" data-ask="${esc(m.id)}">SOLICITAR</button>` : `<span class="muted" style="font-size:12px">${esc(ST[m.state] || '')}</span>`}
            </div>
          </div>
        `;
      }).join('') : `<div class="muted">No hay misiones en esta categoría.</div>`}
    </div>
  `;
}

function renderRanks(rkIdx, doneMissions) {
  const el = $('#s-ranks');
  if (!el) return;

  el.innerHTML = `
    <div class="card">
      <h3>Escala de rangos</h3>
      <div class="muted" style="font-size:13px;margin-bottom:10px">Pulsa un rango para ver sus requisitos y ventajas.</div>
      ${RANKS.map((r, i) => {
        const unlocked = S.xp >= r.xp && doneMissions >= r.ms;
        const isCurrent = i === rkIdx;
        const isOpen = S.open === i;
        return `
          <div class="item" style="flex-direction:column;align-items:stretch">
            <div class="row" style="cursor:pointer" data-rk="${i}">
              <div>
                <strong>Rango ${esc(r.k)} · ${esc(r.n)}</strong>
                <div class="muted" style="font-size:12px">Req: ${esc(r.xp)} XP · ${esc(r.ms)} misiones</div>
              </div>
              <div>
                ${isCurrent ? '<span class="tag ok">ACTUAL</span>' : unlocked ? '<span class="tag">DESBLOQUEADO</span>' : '<span class="tag">BLOQUEADO</span>'}
              </div>
            </div>
            ${isOpen ? `
              <ul class="list" style="margin-top:10px">
                ${r.perks.map(pk => `<li>${esc(pk)}</li>`).join('')}
              </ul>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderProfile(rk, doneMissions) {
  const el = $('#s-profile');
  if (!el) return;

  el.innerHTML = `
    <div class="card">
      <h3>Ficha de cazador</h3>
      <form id="profForm" class="stack">
        <label>
          <span class="muted" style="font-size:12px">Alias / Nombre de cazador</span>
          <input id="pAlias" type="text" value="${esc(S.alias)}" maxlength="32" required />
        </label>
        <label>
          <span class="muted" style="font-size:12px">URL de avatar (opcional)</span>
          <input id="pAvatar" type="text" value="${esc(S.avatar)}" placeholder="https://..." />
        </label>
        <div class="muted" style="font-size:13px">
          Rango actual: <strong>${esc(rk.k)} · ${esc(rk.n)}</strong> · Misiones completadas: <strong>${esc(doneMissions)}</strong>
        </div>
        <div class="row">
          <button class="btn pri" type="submit">GUARDAR PERFIL</button>
          <button class="btn" type="button" id="out">CERRAR SESIÓN</button>
        </div>
      </form>
    </div>
  `;
}

function renderAdmin() {
  const el = $('#s-admin');
  if (!el) return;

  const tabs = [
    ['access', 'ACCESO'],
    ['grants', 'XP / NOIX'],
    ['missions', 'MISIONES'],
    ['extras', 'REGLAS / PREMIOS / JUEGOS']
  ].map(([key, label]) =>
    `<button class="tab ${S.adminTab === key ? 'on' : ''}" data-atab="${key}">${esc(label)}</button>`
  ).join('');

  let body = '';

  if (S.adminTab === 'access') {
    const usersHtml = (S.adminUsers || []).length ? S.adminUsers.map(u => {
      const status = String(u.access_status || 'pending').trim().toLowerCase();
      const isApproved = status === 'approved';
      const isBlocked = status === 'blocked';
      const badgeClass = isApproved ? 'tag ok' : isBlocked ? 'tag warn' : 'tag';

      const approveBtn = !isApproved
        ? `<button class="btn ok" data-acc-approve="${esc(u.id)}">ACEPTAR</button>`
        : '';

      const blockBtn = !isBlocked
        ? `<button class="btn warn" data-acc-block="${esc(u.id)}">BLOQUEAR</button>`
        : `<button class="btn ok" data-acc-approve="${esc(u.id)}">DESBLOQUEAR</button>`;

      return `
        <div class="item">
          <div>
            <div>
              <strong>${esc(u.username || u.email || u.id)}</strong>
              <span class="${badgeClass}">${esc(status.toUpperCase())}</span>
              ${u.is_admin ? '<span class="tag">ADMIN</span>' : ''}
            </div>
            <div class="muted" style="font-size:12px;margin-top:3px">
              ${esc(u.email || '')} · XP: ${esc(u.xp || 0)} · PH: ${esc(u.skill_points || 0)} · NOIX: ${esc(u.noix || 0)}
            </div>
          </div>
          <div class="row" style="gap:6px">
            ${approveBtn}
            ${blockBtn}
            <button class="btn bad" data-acc-del="${esc(u.id)}">ELIMINAR</button>
          </div>
        </div>
      `;
    }).join('') : `<div class="muted">No hay usuarios registrados en profiles.</div>`;

    const reqHtml = (S.pendingRequests || []).length ? S.pendingRequests.map(r => `
      <div class="item">
        <div>
          <div><strong>${esc(r.mission_title)}</strong> · <span class="tag">${esc(r.username)}</span></div>
          <div class="muted" style="font-size:12px;margin-top:3px">
            Recompensa: +${esc(r.xp || 0)} XP · +${esc(r.sp || 0)} PH · +${esc(r.noix || 0)} NOIX
            ${r.proof ? ' · Prueba: ' + esc(r.proof) : ''}
          </div>
        </div>
        <div class="row" style="gap:6px">
          <button class="btn ok" data-req-ok="${esc(r.id)}">APROBAR</button>
          <button class="btn bad" data-req-no="${esc(r.id)}">RECHAZAR</button>
        </div>
      </div>
    `).join('') : `<div class="muted">No hay solicitudes de misión pendientes.</div>`;

    body = `
      <div class="card">
        <h3>Usuarios y accesos</h3>
        ${usersHtml}
      </div>
      <div class="card">
        <h3>Solicitudes de misión pendientes</h3>
        ${reqHtml}
      </div>
    `;
  }

  if (S.adminTab === 'grants') {
    const options = (S.adminUsers || []).length
      ? S.adminUsers.map(u => `<option value="${esc(u.id)}">${esc(u.username || u.email || u.id)} (${esc(u.xp || 0)} XP / ${esc(u.noix || 0)} NOIX)</option>`).join('')
      : `<option value="${esc(S.userId || 'demo-user')}">${esc(S.alias || 'Usuario actual')}</option>`;

    body = `
      <div class="card">
        <h3>Asignar XP, PH o NOIX</h3>
        <form id="grantForm" class="stack">
          <label>
            <span class="muted" style="font-size:12px">Cazador</span>
            <select id="gUser">${options}</select>
          </label>
          <div class="stats3">
            <label>
              <span class="muted" style="font-size:12px">XP</span>
              <input id="gXp" type="number" value="0" step="10" />
            </label>
            <label>
              <span class="muted" style="font-size:12px">PH</span>
              <input id="gSp" type="number" value="0" step="1" />
            </label>
            <label>
              <span class="muted" style="font-size:12px">NOIX</span>
              <input id="gNoix" type="number" value="0" step="1" />
            </label>
          </div>
          <label>
            <span class="muted" style="font-size:12px">Motivo</span>
            <input id="gReason" type="text" placeholder="Ej. Premio de evento o ajuste manual" />
          </label>
          <button class="btn pri" type="submit">APLICAR RECOMPENSA</button>
        </form>
      </div>
    `;
  }

  if (S.adminTab === 'missions') {
    const editing = S.editingMissionId
      ? S.missions.find(m => String(m.id) === String(S.editingMissionId))
      : null;

    body = `
      <div class="card">
        <h3>${editing ? 'Editar misión' : 'Nueva misión'}</h3>
        <form id="missForm" class="stack">
          <input id="mId" type="hidden" value="${editing ? esc(editing.id) : ''}" />
          <label>
            <span class="muted" style="font-size:12px">Título</span>
            <input id="mTitle" type="text" value="${editing ? esc(editing.name) : ''}" required />
          </label>
          <label>
            <span class="muted" style="font-size:12px">Descripción</span>
            <input id="mDesc" type="text" value="${editing ? esc(editing.desc) : ''}" />
          </label>
          <div class="row" style="gap:10px">
            <label style="flex:1">
              <span class="muted" style="font-size:12px">Categoría</span>
              <select id="mCat">
                ${CATS.map((c, idx) => `<option value="${idx}" ${editing && editing.cat === idx ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </label>
            <label style="flex:1">
              <span class="muted" style="font-size:12px">Estado</span>
              <select id="mState">
                ${['disponible', 'curso', 'bloqueada'].map(st => `<option value="${st}" ${editing && editing.state === st ? 'selected' : ''}>${esc(ST[st])}</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="stats3">
            <label>
              <span class="muted" style="font-size:12px">XP</span>
              <input id="mXp" type="number" value="${editing ? esc(editing.xp) : '50'}" />
            </label>
            <label>
              <span class="muted" style="font-size:12px">PH</span>
              <input id="mSp" type="number" value="${editing ? esc(editing.sp) : '0'}" />
            </label>
            <label>
              <span class="muted" style="font-size:12px">NOIX</span>
              <input id="mNoix" type="number" value="${editing ? esc(editing.noix) : '0'}" />
            </label>
          </div>
          <div class="row">
            <button class="btn pri" type="submit">${editing ? 'GUARDAR CAMBIOS' : 'CREAR MISIÓN'}</button>
            ${editing ? `<button class="btn" type="button" id="cancelEditM">CANCELAR</button>` : ''}
          </div>
        </form>
      </div>

      <div class="card">
        <h3>Misiones existentes</h3>
        ${S.missions.map(m => `
          <div class="item">
            <div>
              <div><strong>${esc(m.name)}</strong> <span class="tag">${esc(CATS[m.cat] || '')}</span></div>
              <div class="muted" style="font-size:12px;margin-top:3px">+${esc(m.xp)} XP · +${esc(m.sp)} PH · +${esc(m.noix)} NOIX · ${esc(ST[m.state] || m.state)}</div>
            </div>
            <div class="row" style="gap:6px">
              <button class="btn" data-m-edit="${esc(m.id)}">EDITAR</button>
              <button class="btn bad" data-m-del="${esc(m.id)}">BORRAR</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (S.adminTab === 'extras') {
    body = `
      <div class="card">
        <h3>Reglas, premios y juegos (una línea por elemento)</h3>
        <form id="extrasForm" class="stack">
          <label>
            <span class="muted" style="font-size:12px">Reglas</span>
            <textarea id="exRules" rows="4">${esc((S.extras.rules || []).join('\n'))}</textarea>
          </label>
          <label>
            <span class="muted" style="font-size:12px">Premios</span>
            <textarea id="exPrizes" rows="4">${esc((S.extras.prizes || []).join('\n'))}</textarea>
          </label>
          <label>
            <span class="muted" style="font-size:12px">Juegos / Eventos</span>
            <textarea id="exGames" rows="4">${esc((S.extras.games || []).join('\n'))}</textarea>
          </label>
          <button class="btn pri" type="submit">GUARDAR CONTENIDO</button>
        </form>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="card">
      <div class="tabs">${tabs}</div>
    </div>
    ${body}
  `;
}
