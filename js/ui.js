/* ============ UTILIDADES ============ */
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));
const done = () => S.missions.filter(m => m.state === 'completada').length;
const rankIdx = () => {
  let r = 0;
  RANKS.forEach((x, i) => {
    if (S.xp >= x.xp && done() >= x.ms) r = i;
  });
  return r;
};
const level = () => Math.floor(S.xp / 250) + 1;

function avatarHTML(alias, avatarUrl) {
  const initial = esc((alias || 'C')[0] || 'C').toUpperCase();
  const cleanUrl = (avatarUrl || '').trim();
  if (!cleanUrl) return `<div class="av">${initial}</div>`;
  return `<div class="av"><img src="${esc(cleanUrl)}" alt="${esc(alias || 'Cazador')}" onerror="this.parentElement.textContent='${initial}'"></div>`;
}

function toast(t) {
  const e = $('#toast');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove('on'), 2600);
}

/* ============ RENDER ============ */
function render() {
  const adminNav = $('#adminNav');
  if (adminNav) {
    adminNav.classList.toggle('hide', !S.isAdmin);
  }

  const ri = rankIdx(), cur = RANKS[ri], nxt = RANKS[ri + 1];
  const pct = nxt ? Math.min(100, Math.max(0, (S.xp - cur.xp) / (nxt.xp - cur.xp) * 100)) : 100;
  const resHTML = `<div class="res">
   <div class="panel"><b class="xp">${S.xp}</b><small>XP</small></div>
   <div class="panel"><b class="sp">${S.sp}</b><small>PUNTOS HAB.</small></div>
   <div class="panel"><b class="nx">${S.noix}</b><small>NOIX</small></div></div>`;

  const mCard = m => `<div class="panel ms ${m.cat === 3 ? 'red' : ''}">
   <div class="row"><h3>${esc(m.name)}</h3><span class="st ${m.state === 'curso' ? 'disponible' : m.state}">${ST[m.state]}</span></div>
   <p class="mu">${esc(m.desc)}</p>
   <div class="rw">${m.xp ? `<span class="xp">+${m.xp} XP</span>` : ''}${m.sp ? `<span class="sp">+${m.sp} PH</span>` : ''}${m.noix ? `<span class="nx">+${m.noix} NOIX</span>` : ''}</div>
   <button class="btn sm" data-ask="${m.id}" ${m.state === 'disponible' ? '' : 'disabled'}>${m.state === 'pendiente' ? 'EN REVISIÓN' : m.state === 'completada' ? 'HECHA' : m.state === 'bloqueada' ? 'BLOQUEADA' : 'SOLICITAR'}</button></div>`;

  const feat = S.missions.filter(m => m.state === 'disponible').slice(0, 2);
  const ev = S.missions.find(m => m.cat === 3 && m.state === 'disponible');

  $('#s-home').innerHTML = `
   <div class="panel"><div class="tag">CENTRO DE OPERACIONES</div>
    <div class="id">${avatarHTML(S.alias, S.avatar)}
     <div style="flex:1"><div class="mu">Bienvenido de nuevo</div><h2 style="font-size:20px">${esc(S.alias)}</h2>
     <div class="mu">Nivel ${level()} · ${esc(cur.n)}</div></div><div class="rk">${cur.k}</div></div>
    <div class="row" style="margin-top:14px"><span class="mu">${nxt ? `Hacia el rango ${nxt.k}` : 'Rango máximo'}</span><span class="xp orb" style="font-size:12px">${S.xp}${nxt ? ' / ' + nxt.xp : ''} XP</span></div>
    <div class="bar" style="margin-top:6px"><i style="width:${pct}%"></i></div></div>
   ${resHTML}
   ${ev ? `<div class="panel red"><div class="tag">ALERTA · EVENTO ACTIVO</div><h3 style="font-size:16px">${esc(ev.name)}</h3><p class="mu">${esc(ev.desc)}</p></div>` : ''}
   <div class="tag" style="margin:4px 0 -4px">MISIONES DESTACADAS</div>
   ${feat.length ? feat.map(mCard).join('') : '<div class="panel mu">No hay misiones disponibles ahora mismo. Vuelve pronto.</div>'}
   <div class="panel"><div class="tag">REGLAS, PREMIOS Y JUEGOS</div>
    <div class="mu" style="margin-bottom:4px">Reglas</div>
    <ul style="margin-left:18px;margin-bottom:8px">${(S.extras.rules || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="mu" style="margin-bottom:4px">Premios</div>
    <ul style="margin-left:18px;margin-bottom:8px">${(S.extras.prizes || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="mu" style="margin-bottom:4px">Juegos y dinámicas</div>
    <ul style="margin-left:18px">${(S.extras.games || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
   </div>
   <div class="panel"><div class="tag">ÚLTIMA ACTIVIDAD</div>${S.log.length ? S.log.slice(0, 3).map(l => `<div class="row mu"><span>${esc(l.t)}</span><span>${esc(l.d)}</span></div>`).join('') : '<span class="mu">Todavía no hay actividad. Completa tu primera misión.</span>'}</div>`;

  $('#s-miss').innerHTML = `
   <div class="tabs" role="tablist">${CATS.map((c, i) => `<button role="tab" class="${i === S.cat ? 'on' : ''}" data-cat="${i}">${c.toUpperCase()}</button>`).join('')}</div>
   ${S.missions.filter(m => m.cat === S.cat).map(mCard).join('') || '<div class="panel mu">No hay misiones en esta categoría todavía.</div>'}`;

  $('#s-rank').innerHTML = `<div class="tag">PROGRESIÓN DE RANGOS</div>` + RANKS.map((r, i) => {
    const un = i <= ri;
    return `<button class="rank ${un ? '' : 'lock'} ${i === ri ? 'cur' : ''}" ${un ? `data-rk="${i}"` : 'disabled'}>
    <div class="l">${un ? r.k : '🔒'}</div><div style="flex:1"><h3 style="font-size:15px">Rango ${r.k} · ${r.n}</h3>
    <div class="mu">${r.xp} XP · ${r.ms} misiones</div></div><span class="mu">${i === ri ? 'ACTUAL' : ''}</span></button>
    ${S.open === i && un ? `<div class="det"><div class="mu">Requisitos (provisionales)</div><ul><li>${r.xp} XP acumulada</li><li>${r.ms} misiones completadas</li></ul>
    <div class="mu" style="margin-top:8px">Beneficios</div><ul>${r.perks.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}`;
  }).join('') + `<p class="mu">Los requisitos definitivos están por decidir.</p>`;

  $('#s-prof').innerHTML = `
   <div class="panel"><div class="tag">FICHA DEL CAZADOR</div>
    <div class="id">${avatarHTML(S.alias, S.avatar)}<div style="flex:1"><h2 style="font-size:20px">${esc(S.alias)}</h2>
    <div class="mu">Rango ${cur.k} · Nivel ${level()}</div></div></div></div>
   ${resHTML}
   <div class="panel"><div class="tag">EDITAR PERFIL</div>
    <form id="profForm">
     <label>Alias de cazador<input id="pAlias" value="${esc(S.alias)}" maxlength="24" required></label>
     <label>URL de imagen de perfil (opcional)<input id="pAvatar" type="url" value="${esc(S.avatar || '')}" placeholder="https://..."></label>
     <div class="acts"><button class="btn sm" type="submit">GUARDAR PERFIL</button></div>
    </form>
   </div>
   <div class="panel"><div class="tag">ESTADÍSTICAS</div>
    <div class="row"><span>Misiones completadas</span><b>${done()}</b></div>
    <div class="row"><span>XP total</span><b class="xp">${S.xp}</b></div></div>
   <div class="panel"><div class="tag">HISTORIAL</div>${S.log.length ? S.log.map(l => `<div class="row mu"><span>${esc(l.t)}</span><span>${esc(l.d)}</span></div>`).join('') : '<span class="mu">Sin movimientos todavía.</span>'}</div>
   ${DEMO ? '<button class="btn" id="demoXp">DEMO: +250 XP</button>' : ''}
   <button class="btn" id="out" style="border-color:var(--re);color:var(--re)">CERRAR SESIÓN</button>`;

  renderAdmin();
}

function renderAdmin() {
  const sec = $('#s-admin');
  if (!sec) return;
  if (!S.isAdmin) {
    sec.innerHTML = '';
    return;
  }

  const tabs = [
    ['access', 'ACCESO'],
    ['rewards', 'XP / NOIX'],
    ['missions', 'MISIONES'],
    ['extras', 'REGLAS / PREMIOS / JUEGOS']
  ];

  const userOptions = (S.adminUsers.length
    ? S.adminUsers
    : [{ id: S.userId || 'self', email: S.email || 'mi cuenta', username: S.alias, access_status: 'approved' }]
  ).map(u => `<option value="${esc(u.id)}">${esc(u.username || u.email || u.id)} (${esc(u.email || 'sin correo')})</option>`).join('');

  const editingM = S.missions.find(m => String(m.id) === String(S.editingMissionId)) || null;

  let bodyHTML = '';

  if (S.adminTab === 'access') {
    bodyHTML = `<div class="panel"><div class="tag">SOLICITUDES DE ACCESO (CORREOS)</div>
     <p class="mu" style="margin-bottom:8px">Sin aprobación, un usuario no puede entrar en la aplicación.</p>
     ${S.adminUsers.length ? S.adminUsers.map(u => {
       const st = u.access_status || 'pending';
       return `<div class="item-box">
        <div class="row"><div><b>${esc(u.username || 'Cazador')}</b> <span class="mu">· ${esc(u.email || u.id)}</span></div>
        <span class="st ${st === 'approved' ? 'completada' : st === 'blocked' ? 'bloqueada' : 'pendiente'}">${esc(st.toUpperCase())}</span></div>
        <div class="acts">
         <button class="btn sm ok" data-acc-approve="${esc(u.id)}">ACEPTAR</button>
         <button class="btn sm bad" data-acc-block="${esc(u.id)}">BLOQUEAR</button>
         <button class="btn sm bad" data-acc-del="${esc(u.id)}">BORRAR</button>
        </div>
       </div>`;
     }).join('') : '<div class="mu">No hay solicitudes o usuarios registrados para gestionar.</div>'}
    </div>`;
  }

  if (S.adminTab === 'rewards') {
    bodyHTML = `
     <div class="panel"><div class="tag">SOLICITUDES DE MISIONES PENDIENTES</div>
      ${S.pendingRequests.length ? S.pendingRequests.map(r => `<div class="item-box">
       <div class="row"><b>${esc(r.username || r.user_id)}</b><span class="st pendiente">PENDIENTE</span></div>
       <div class="mu">Misión: ${esc(r.mission_title || r.mission_id)} · +${r.xp || 0} XP · +${r.sp || 0} PH · +${r.noix || 0} NOIX</div>
       ${r.proof ? `<div class="mu">Prueba: ${esc(r.proof)}</div>` : ''}
       <div class="acts">
        <button class="btn sm ok" data-req-ok="${esc(r.id)}">APROBAR Y DAR</button>
        <button class="btn sm bad" data-req-no="${esc(r.id)}">RECHAZAR</button>
       </div>
      </div>`).join('') : '<div class="mu">No hay solicitudes de misión pendientes ahora mismo.</div>'}
     </div>
     <div class="panel"><div class="tag">ASIGNAR XP / PH / NOIX MANUALMENTE</div>
      <form id="grantForm">
       <label>Cazador<select id="gUser">${userOptions}</select></label>
       <div class="grid3">
        <label>XP<input id="gXp" type="number" value="50"></label>
        <label>Puntos Hab. (PH)<input id="gSp" type="number" value="0"></label>
        <label>NOIX<input id="gNoix" type="number" value="0"></label>
       </div>
       <label>Motivo / Misión completada<input id="gReason" placeholder="Ej: Misión completada o evento" required></label>
       <div class="acts"><button class="btn sm gold" type="submit">ASIGNAR RECOMPENSA</button></div>
      </form>
     </div>`;
  }

  if (S.adminTab === 'missions') {
    bodyHTML = `
     <div class="panel"><div class="tag">${editingM ? 'EDITAR MISIÓN' : 'NUEVA MISIÓN'}</div>
      <form id="missForm">
       <input type="hidden" id="mId" value="${editingM ? esc(editingM.id) : ''}">
       <label>Título<input id="mTitle" value="${editingM ? esc(editingM.name) : ''}" required></label>
       <label>Descripción<textarea id="mDesc" required>${editingM ? esc(editingM.desc) : ''}</textarea></label>
       <div class="grid2">
        <label>Categoría<select id="mCat">${CATS.map((c, i) => `<option value="${i}" ${editingM && editingM.cat === i ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label>Estado inicial<select id="mState">${['disponible', 'bloqueada', 'pendiente', 'completada'].map(s => `<option value="${s}" ${editingM && editingM.state === s ? 'selected' : ''}>${ST[s]}</option>`).join('')}</select></label>
       </div>
       <div class="grid3">
        <label>XP<input id="mXp" type="number" value="${editingM ? editingM.xp : 50}"></label>
        <label>PH<input id="mSp" type="number" value="${editingM ? editingM.sp : 0}"></label>
        <label>NOIX<input id="mNoix" type="number" value="${editingM ? editingM.noix : 0}"></label>
       </div>
       <div class="acts">
        <button class="btn sm" type="submit">${editingM ? 'GUARDAR CAMBIOS' : 'CREAR MISIÓN'}</button>
        ${editingM ? '<button class="btn sm bad" type="button" id="cancelEditM">CANCELAR</button>' : ''}
       </div>
      </form>
     </div>
     <div class="panel"><div class="tag">MISIONES ACTUALES (${S.missions.length})</div>
      ${S.missions.map(m => `<div class="item-box">
       <div class="row"><b>${esc(m.name)}</b><span class="st ${m.state}">${ST[m.state] || esc(m.state)}</span></div>
       <div class="mu">${esc(CATS[m.cat] || 'General')} · +${m.xp} XP · +${m.sp} PH · +${m.noix} NOIX</div>
       <div class="acts">
        <button class="btn sm" data-m-edit="${esc(m.id)}">EDITAR</button>
        <button class="btn sm bad" data-m-del="${esc(m.id)}">ELIMINAR</button>
       </div>
      </div>`).join('') || '<div class="mu">No hay misiones creadas.</div>'}
     </div>`;
  }

  if (S.adminTab === 'extras') {
    bodyHTML = `<div class="panel"><div class="tag">REGLAS, PREMIOS Y JUEGOS</div>
     <form id="extrasForm">
      <label>Reglas (una por línea)<textarea id="exRules">${esc((S.extras.rules || []).join('\n'))}</textarea></label>
      <label>Premios (una por línea)<textarea id="exPrizes">${esc((S.extras.prizes || []).join('\n'))}</textarea></label>
      <label>Juegos y dinámicas (una por línea)<textarea id="exGames">${esc((S.extras.games || []).join('\n'))}</textarea></label>
      <div class="acts"><button class="btn sm" type="submit">GUARDAR CONTENIDO</button></div>
     </form>
    </div>`;
  }

  sec.innerHTML = `
   <div class="panel"><div class="tag">PANEL DE ADMINISTRACIÓN</div>
    <div class="tabs">${tabs.map(([k, lbl]) => `<button class="${S.adminTab === k ? 'on' : ''}" data-atab="${k}">${lbl}</button>`).join('')}</div>
   </div>
   ${bodyHTML}`;
}

function celebrate(r) {
  const u = $('#up');
  u.innerHTML = `<div><div class="tag">ASCENSO DE RANGO</div><div class="big">${r.k}</div><h2 style="color:var(--go)">${esc(r.n)}</h2><p class="mu" style="margin:10px 0 20px">Has desbloqueado nuevos beneficios.</p><button class="btn" id="upOk">CONTINUAR</button></div>`;
  u.classList.remove('hide');
  $('#upOk').focus();
}

function gain(xp, sp, noix, why) {
  const before = rankIdx();
  S.xp += xp;
  S.sp += sp;
  S.noix += noix;
  S.log.unshift({ t: why, d: '+' + [xp && xp + ' XP', sp && sp + ' PH', noix && noix + ' NOIX'].filter(Boolean).join(' ') });
  render();
  toast('+' + xp + ' XP');
  if (rankIdx() > before) celebrate(RANKS[rankIdx()]);
}
