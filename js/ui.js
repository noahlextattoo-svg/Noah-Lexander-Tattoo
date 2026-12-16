/* ============ UTILIDADES ============ */
const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const norm = v => String(v || 'pending').trim().toLowerCase();
const done = () => S.missions.filter(m => m.state === 'completada').length;
const rankIdx = () => {
  let r = 0;
  RANKS.forEach((x, i) => {
    if (S.xp >= x.xp && done() >= x.ms) r = i;
  });
  return r;
};
const level = () => Math.floor(S.xp / 250) + 1;

function toast(t) {
  const e = $('#toast');
  if (!e) return;
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove('on'), 2600);
}

/* ============ RENDER ============ */
function render() {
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
     <div class="id"><div class="av">${esc(S.alias[0] || 'C').toUpperCase()}</div>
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

  $('#s-prof').innerHTML = `
    <div class="panel"><div class="tag">FICHA DEL CAZADOR</div>
     <div class="id"><div class="av">${esc(S.alias[0] || 'C').toUpperCase()}</div><div style="flex:1"><h2 style="font-size:20px">${esc(S.alias)}</h2>
     <div class="mu">Rango ${cur.k} · Nivel ${level()}</div></div></div></div>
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

  const usersHtml = (S.adminUsers || []).length ? S.adminUsers.map(u => {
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
        ${approveBtn}
        ${blockBtn}
        <button class="btn sm bad" data-acc-del="${esc(u.id)}">ELIMINAR</button>
      </div>
    </div>`;
  }).join('') : '<div class="mu">No hay usuarios cargados.</div>';

  const reqsHtml = (S.pendingRequests || []).length ? S.pendingRequests.map(r => `
    <div class="adm-row">
      <div>
        <div><strong>Misión #${esc(r.mission_id)}</strong> · <span class="st pending">${esc(norm(r.status).toUpperCase())}</span></div>
        <div class="mu">Usuario: ${esc(r.user_id)}${r.proof ? ' · Prueba: ' + esc(r.proof) : ''}</div>
      </div>
      <div class="adm-acts">
        <button class="btn sm ok" data-req-ok="${esc(r.id)}">APROBAR</button>
        <button class="btn sm bad" data-req-no="${esc(r.id)}">RECHAZAR</button>
      </div>
    </div>
  `).join('') : '<div class="mu">No hay solicitudes pendientes.</div>';

  el.innerHTML = `
    <div class="panel">
      <div class="tag">PANEL DE ADMINISTRACIÓN · ACCESOS</div>
      ${usersHtml}
    </div>
    <div class="panel">
      <div class="tag">SOLICITUDES DE MISIÓN PENDIENTES</div>
      ${reqsHtml}
    </div>`;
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
