/* ============ EVENTOS ============ */
document.addEventListener('click', async e => {
  const t = e.target.closest('button');
  if (!t) return;

  if (t.dataset.go) {
    document.querySelectorAll('.scr').forEach(s => s.classList.remove('on'));
    $('#s-' + t.dataset.go).classList.add('on');
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b === t));
    $('#screens').scrollTop = 0;
  }

  if (t.dataset.cat) {
    S.cat = +t.dataset.cat;
    render();
  }

  if (t.dataset.rk) {
    S.open = S.open === +t.dataset.rk ? null : +t.dataset.rk;
    render();
  }

  if (t.dataset.ask) {
    const m = S.missions.find(x => String(x.id) === String(t.dataset.ask));
    if (!m) return;
    if (!DEMO) {
      const proof = prompt('Pega aquí tu prueba (enlace, @usuario o nota). Puedes dejarlo vacío:') || null;
      const r = await sb.rpc('request_mission', { p_mission: m.id, p_proof: proof });
      if (r.error) { toast(r.error.message); return; }
      toast('Solicitud enviada. Pendiente de validación.');
      const u = (await sb.auth.getUser()).data.user;
      await loadRemote(u);
      render();
      return;
    }
    m.state = 'pendiente';
    S.pendingRequests.push({
      id: 'req-' + Date.now(),
      user_id: 'demo-user',
      username: S.alias,
      mission_id: m.id,
      mission_title: m.name,
      xp: m.xp,
      sp: m.sp,
      noix: m.noix,
      proof: 'Solicitud demo',
      status: 'pending'
    });
    render();
    toast('Solicitud enviada. Pendiente de validación.');
    setTimeout(() => {
      m.state = 'completada';
      gain(m.xp, m.sp, m.noix, m.name);
    }, 1500);
  }

  if (t.dataset.atab) {
    S.adminTab = t.dataset.atab;
    render();
  }

  /* ---- ADMIN: ACCESO ---- */
  if (t.dataset.accApprove) {
    await setUserAccess(t.dataset.accApprove, 'approved');
  }
  if (t.dataset.accBlock) {
    await setUserAccess(t.dataset.accBlock, 'blocked');
  }
  if (t.dataset.accDel) {
    await deleteUserRecord(t.dataset.accDel);
  }

  /* ---- ADMIN: SOLICITUDES DE MISIÓN ---- */
  if (t.dataset.reqOk) {
    await resolveMissionRequest(t.dataset.reqOk, 'approved');
  }
  if (t.dataset.reqNo) {
    await resolveMissionRequest(t.dataset.reqNo, 'rejected');
  }

  /* ---- ADMIN: MISIONES ---- */
  if (t.dataset.mEdit) {
    S.editingMissionId = t.dataset.mEdit;
    S.adminTab = 'missions';
    render();
  }
  if (t.id === 'cancelEditM') {
    S.editingMissionId = null;
    render();
  }
  if (t.dataset.mDel) {
    await deleteMissionItem(t.dataset.mDel);
  }

  if (t.id === 'demoXp') gain(250, 0, 0, 'Bonus demo');
  if (t.id === 'upOk') $('#up').classList.add('hide');
  if (t.id === 'out' || t.id === 'aWaitOut') logout();
});

document.addEventListener('submit', async e => {
  /* ---- PERFIL ---- */
  if (e.target.id === 'profForm') {
    e.preventDefault();
    const newAlias = ($('#pAlias').value || '').trim();
    const newAvatar = ($('#pAvatar').value || '').trim();
    if (newAlias.length < 3) {
      toast('El alias debe tener al menos 3 caracteres.');
      return;
    }
    S.alias = newAlias;
    S.avatar = newAvatar;
    if (!DEMO && S.userId) {
      const r = await sb.from('profiles').update({
        username: newAlias,
        avatar_url: newAvatar || null
      }).eq('id', S.userId);
      if (r.error) { toast('No se pudo guardar en Supabase: ' + r.error.message); return; }
    }
    render();
    toast('Perfil actualizado.');
  }

  /* ---- ADMIN: ASIGNAR XP / PH / NOIX ---- */
  if (e.target.id === 'grantForm') {
    e.preventDefault();
    const targetId = $('#gUser').value;
    const xp = parseInt($('#gXp').value, 10) || 0;
    const sp = parseInt($('#gSp').value, 10) || 0;
    const noix = parseInt($('#gNoix').value, 10) || 0;
    const reason = ($('#gReason').value || '').trim() || 'Asignación de administración';
    await grantRewardsToUser(targetId, xp, sp, noix, reason);
  }

  /* ---- ADMIN: CREAR / EDITAR MISIÓN ---- */
  if (e.target.id === 'missForm') {
    e.preventDefault();
    const idVal = ($('#mId').value || '').trim();
    const payload = {
      title: ($('#mTitle').value || '').trim(),
      description: ($('#mDesc').value || '').trim(),
      category: CATKEYS[+$('#mCat').value] || 'diaria',
      state: $('#mState').value || 'disponible',
      xp_reward: parseInt($('#mXp').value, 10) || 0,
      skill_points: parseInt($('#mSp').value, 10) || 0,
      noix: parseInt($('#mNoix').value, 10) || 0,
      active: true
    };
    if (!payload.title) { toast('Escribe un título para la misión.'); return; }
    await saveMissionItem(idVal || null, payload);
  }

  /* ---- ADMIN: REGLAS, PREMIOS Y JUEGOS ---- */
  if (e.target.id === 'extrasForm') {
    e.preventDefault();
    const splitLines = txt => (txt || '').split('\n').map(s => s.trim()).filter(Boolean);
    S.extras = {
      rules: splitLines($('#exRules').value),
      prizes: splitLines($('#exPrizes').value),
      games: splitLines($('#exGames').value)
    };
    if (!DEMO) {
      await sb.from('system_settings').upsert({
        id: 'main',
        rules: S.extras.rules,
        prizes: S.extras.prizes,
        games: S.extras.games
      });
    }
    render();
    toast('Reglas, premios y juegos guardados.');
  }
});

/* ============ ACCIONES ADMIN ============ */
async function setUserAccess(userId, status) {
  const u = S.adminUsers.find(x => String(x.id) === String(userId));
  if (u) u.access_status = status;
  if (!DEMO) {
    const r = await sb.from('profiles').update({ access_status: status }).eq('id', userId);
    if (r.error) { toast('Error: ' + r.error.message); return; }
  }
  render();
  toast(status === 'approved' ? 'Acceso aprobado.' : 'Usuario bloqueado.');
}

async function deleteUserRecord(userId) {
  S.adminUsers = S.adminUsers.filter(x => String(x.id) !== String(userId));
  if (!DEMO) {
    const r = await sb.from('profiles').delete().eq('id', userId);
    if (r.error) { toast('Error al borrar: ' + r.error.message); return; }
  }
  render();
  toast('Registro de usuario eliminado.');
}

async function resolveMissionRequest(reqId, decision) {
  const idx = S.pendingRequests.findIndex(r => String(r.id) === String(reqId));
  const req = idx >= 0 ? S.pendingRequests[idx] : null;
  if (!req) return;

  if (DEMO) {
    S.pendingRequests.splice(idx, 1);
    const m = S.missions.find(x => String(x.id) === String(req.mission_id));
    if (decision === 'approved') {
      if (m) m.state = 'completada';
      gain(req.xp || 0, req.sp || 0, req.noix || 0, req.mission_title || 'Misión aprobada');
    } else {
      if (m) m.state = 'disponible';
      render();
      toast('Solicitud rechazada.');
    }
    return;
  }

  const upd = await sb.from('mission_requests').update({ status: decision }).eq('id', req.id);
  if (upd.error) { toast('Error: ' + upd.error.message); return; }

  if (decision === 'approved') {
    await grantRewardsToUser(
      req.user_id,
      req.xp || 0,
      req.sp || 0,
      req.noix || 0,
      'Misión aprobada: ' + (req.mission_title || req.mission_id),
      true
    );
  }
  const curUser = (await sb.auth.getUser()).data.user;
  await loadRemote(curUser);
  render();
  toast(decision === 'approved' ? 'Misión aprobada y recompensas enviadas.' : 'Solicitud rechazada.');
}

async function grantRewardsToUser(userId, xp, sp, noix, reason, silent = false) {
  if (DEMO || String(userId) === String(S.userId) || String(userId) === 'demo-user') {
    gain(xp, sp, noix, reason);
    return;
  }

  const target = S.adminUsers.find(u => String(u.id) === String(userId));
  const nextXp = (target ? target.xp || 0 : 0) + xp;
  const nextSp = (target ? target.skill_points || 0 : 0) + sp;
  const nextNoix = (target ? target.noix || 0 : 0) + noix;

  const pRes = await sb.from('profiles').update({
    xp: nextXp,
    skill_points: nextSp,
    noix: nextNoix
  }).eq('id', userId);

  if (pRes.error) { toast('Error al actualizar puntos: ' + pRes.error.message); return; }

  const entries = [];
  if (xp) entries.push({ user_id: userId, resource: 'xp', amount: xp, reason });
  if (sp) entries.push({ user_id: userId, resource: 'skill_points', amount: sp, reason });
  if (noix) entries.push({ user_id: userId, resource: 'noix', amount: noix, reason });
  if (entries.length) await sb.from('ledger').insert(entries);

  const curUser = (await sb.auth.getUser()).data.user;
  await loadRemote(curUser);
  render();
  if (!silent) toast('Recompensas asignadas.');
}

async function saveMissionItem(id, payload) {
  if (DEMO) {
    const mapped = {
      id: id || Date.now(),
      cat: Math.max(0, CATKEYS.indexOf(payload.category)),
      name: payload.title,
      desc: payload.description,
      xp: payload.xp_reward,
      sp: payload.skill_points,
      noix: payload.noix,
      state: payload.state,
      active: true,
      maxPerUser: 1
    };
    if (id) {
      S.missions = S.missions.map(m => String(m.id) === String(id) ? mapped : m);
    } else {
      S.missions.push(mapped);
    }
    S.editingMissionId = null;
    render();
    toast(id ? 'Misión actualizada.' : 'Misión creada.');
    return;
  }

  let res;
  if (id) {
    res = await sb.from('missions').update(payload).eq('id', id);
  } else {
    res = await sb.from('missions').insert(payload);
  }
  if (res.error) { toast('Error al guardar misión: ' + res.error.message); return; }

  S.editingMissionId = null;
  const curUser = (await sb.auth.getUser()).data.user;
  await loadRemote(curUser);
  render();
  toast(id ? 'Misión actualizada.' : 'Misión creada.');
}

async function deleteMissionItem(id) {
  if (DEMO) {
    S.missions = S.missions.filter(m => String(m.id) !== String(id));
    if (String(S.editingMissionId) === String(id)) S.editingMissionId = null;
    render();
    toast('Misión eliminada.');
    return;
  }

  const res = await sb.from('missions').delete().eq('id', id);
  if (res.error) { toast('Error al eliminar misión: ' + res.error.message); return; }

  if (String(S.editingMissionId) === String(id)) S.editingMissionId = null;
  const curUser = (await sb.auth.getUser()).data.user;
  await loadRemote(curUser);
  render();
  toast('Misión eliminada.');
}

/* ============ ACCESO ============ */
let mode = 'login';

function setMode(m) {
  mode = m;
  $('#aErr').textContent = '';
  const t = {
    login: ['Entra en tu ficha de cazador.', 'ENTRAR', 'Crear una ficha nueva', 'He olvidado mi contraseña'],
    reg: ['Crea tu ficha para entrar en el sistema.', 'CREAR MI FICHA', 'Ya tengo ficha: iniciar sesión', 'He olvidado mi contraseña'],
    rec: ['Te enviaremos un enlace para elegir otra contraseña.', 'ENVIAR ENLACE', 'Volver a iniciar sesión', ''],
    new: ['Elige tu nueva contraseña.', 'GUARDAR CONTRASEÑA', '', ''],
    wait: ['Tu solicitud está pendiente de aprobación por el administrador. No podrás entrar hasta ser aceptado.', 'REVISAR ESTADO', 'Iniciar sesión con otra cuenta', '']
  }[m];

  $('#aSub').textContent = t[0];
  $('#aGo').textContent = t[1];
  $('#aWaitOut').classList.toggle('hide', m !== 'wait');
  const a = $('#lkA'), b = $('#lkB');
  a.textContent = t[2];
  b.textContent = t[3];
  a.classList.toggle('hide', !t[2]);
  b.classList.toggle('hide', !t[3]);
  a.onclick = () => setMode(m === 'login' ? 'reg' : 'login');
  b.onclick = () => setMode('rec');

  $('#fAlias').classList.toggle('hide', m !== 'reg');
  $('#fMail').classList.toggle('hide', m === 'new' || m === 'wait');
  $('#fPass').classList.toggle('hide', m === 'rec' || m === 'wait');
  $('#iPass').autocomplete = m === 'login' ? 'current-password' : 'new-password';
}

$('#aForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#aErr');
  err.textContent = '';

  if (mode === 'wait') {
    if (DEMO) { enter(); return; }
    const u = (await sb.auth.getUser()).data.user;
    if (!u) { setMode('login'); return; }
    await loadRemote(u);
    if (S.isAdmin || S.accessStatus === 'approved') {
      enter();
    } else if (S.accessStatus === 'blocked') {
      err.style.color = 'var(--re)';
      err.textContent = 'Tu cuenta ha sido bloqueada por el administrador.';
    } else {
      err.style.color = 'var(--go)';
      err.textContent = 'Sigue pendiente de aprobación.';
    }
    return;
  }

  const mail = $('#iMail').value.trim(), pass = $('#iPass').value, alias = $('#iAlias').value.trim();

  if (mode === 'reg' && alias.length < 3) {
    err.textContent = 'El nombre de cazador necesita al menos 3 caracteres.';
    return;
  }
  if (mode !== 'rec' && pass.length < 6) {
    err.textContent = 'La contraseña necesita al menos 6 caracteres.';
    return;
  }
  if (DEMO) {
    S.alias = alias || (mail.split('@')[0] || 'Cazador');
    S.email = mail || 'demo@correo.com';
    enter();
    return;
  }

  $('#aGo').disabled = true;
  try {
    let r;
    if (mode === 'login') {
      r = await sb.auth.signInWithPassword({ email: mail, password: pass });
      if (!r.error && r.data.session) {
        await loadRemote(r.data.session.user);
        if (S.isAdmin || S.accessStatus === 'approved') {
          enter();
        } else if (S.accessStatus === 'blocked') {
          err.style.color = 'var(--re)';
          err.textContent = 'Tu acceso está bloqueado.';
        } else {
          setMode('wait');
        }
      }
    } else if (mode === 'reg') {
      r = await sb.auth.signUp({ email: mail, password: pass, options: { data: { alias } } });
      if (!r.error) {
        if (r.data.user) {
          await sb.from('profiles').upsert({
            id: r.data.user.id,
            email: mail,
            username: alias,
            access_status: 'pending'
          }, { onConflict: 'id' });
        }
        if (!r.data.session) {
          err.style.color = 'var(--ok)';
          err.textContent = 'Solicitud enviada. Confirma tu correo y espera la aprobación del administrador.';
        } else {
          await loadRemote(r.data.session.user);
          if (S.isAdmin || S.accessStatus === 'approved') enter();
          else setMode('wait');
        }
      }
    } else if (mode === 'rec') {
      r = await sb.auth.resetPasswordForEmail(mail, { redirectTo: location.href.split('#')[0] });
      if (!r.error) {
        err.style.color = 'var(--ok)';
        err.textContent = 'Enlace enviado. Revisa tu correo.';
      }
    } else {
      r = await sb.auth.updateUser({ password: pass });
      if (!r.error) { toast('Contraseña actualizada'); }
    }
    if (r.error) {
      err.style.color = 'var(--re)';
      err.textContent = 'No se pudo completar: ' + r.error.message;
    }
  } catch (x) {
    err.style.color = 'var(--re)';
    err.textContent = 'Error de conexión. Inténtalo de nuevo.';
  }
  $('#aGo').disabled = false;
});

async function loadRemote(user) {
  S.userId = user.id;
  S.email = user.email || '';
  const mailLower = S.email.trim().toLowerCase();
  const isMailAdmin = Boolean(ADMIN_EMAIL && mailLower === ADMIN_EMAIL);
  S.alias = (user.user_metadata && user.user_metadata.alias) || (user.email ? user.email.split('@')[0] : 'Cazador');
  S.avatar = (user.user_metadata && user.user_metadata.avatar_url) || '';
  S.accessStatus = isMailAdmin ? 'approved' : 'pending';
  S.isAdmin = isMailAdmin;

  try {
    const p = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();

    if (p.data) {
      S.alias = p.data.username || S.alias;
      S.avatar = p.data.avatar_url || S.avatar;
      S.xp = p.data.xp || 0;
      S.sp = p.data.skill_points || 0;
      S.noix = p.data.noix || 0;
      S.isAdmin = isMailAdmin || p.data.is_admin === true;
      S.accessStatus = isMailAdmin ? 'approved' : (p.data.access_status || 'pending');
    }

    const [m, rq, lg] = await Promise.all([
      sb.from('missions').select('*').eq('active', true).order('id'),
      sb.from('mission_requests').select('mission_id,status').eq('user_id', user.id),
      sb.from('ledger').select('resource,amount,reason,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20)
    ]);

    const reqs = rq.data || [];

    S.missions = (m.data || []).map(x => {
      const mine = reqs.filter(r => r.mission_id === x.id);
      const ok = mine.filter(r => r.status === 'approved').length;
      const pend = mine.some(r => r.status === 'pending');

      return {
        id: x.id,
        cat: Math.max(0, CATKEYS.indexOf(x.category)),
        name: x.title || 'Misión',
        desc: x.description || '',
        xp: x.xp_reward || 0,
        sp: x.skill_points || 0,
        noix: x.noix || 0,
        state: ok >= (x.max_per_user || 1) ? 'completada' : pend ? 'pendiente' : (x.state || 'disponible'),
        active: x.active !== false,
        maxPerUser: x.max_per_user || 1
      };
    });

    S.log = (lg.data || []).map(l => ({
      t: l.reason,
      d: (l.amount > 0 ? '+' : '') + l.amount + ' ' + ({ xp: 'XP', skill_points: 'PH', noix: 'NOIX' }[l.resource] || '')
    }));

    const sets = await sb.from('system_settings').select('*').eq('id', 'main').maybeSingle();
    if (sets && sets.data) {
      S.extras = {
        rules: Array.isArray(sets.data.rules) ? sets.data.rules : S.extras.rules,
        prizes: Array.isArray(sets.data.prizes) ? sets.data.prizes : S.extras.prizes,
        games: Array.isArray(sets.data.games) ? sets.data.games : S.extras.games
      };
    }

    if (S.isAdmin) {
      const [allP, allReq] = await Promise.all([
        sb.from('profiles').select('*').order('created_at', { ascending: false }),
        sb.from('mission_requests').select('*').eq('status', 'pending')
      ]);
      S.adminUsers = allP.data || [];
      const mMap = new Map(S.missions.map(item => [String(item.id), item]));
      const uMap = new Map(S.adminUsers.map(item => [String(item.id), item]));
      S.pendingRequests = (allReq.data || []).map(r => {
        const mm = mMap.get(String(r.mission_id)) || {};
        const uu = uMap.get(String(r.user_id)) || {};
        return {
          ...r,
          username: uu.username || uu.email || r.user_id,
          mission_title: mm.name || ('Misión #' + r.mission_id),
          xp: mm.xp || 0,
          sp: mm.sp || 0,
          noix: mm.noix || 0
        };
      });
    } else {
      S.adminUsers = [];
      S.pendingRequests = [];
    }
  } catch (x) {
    toast('No se pudieron leer los datos');
  }
}

function enter() {
  $('#auth').classList.add('hide');
  $('#app').classList.remove('hide');
  render();
}

async function logout() {
  if (sb) await sb.auth.signOut();
  location.reload();
}

/* ============ ARRANQUE ============ */
(async function init() {
  $('#app').classList.add('hide');
  $('#auth').classList.remove('hide');
  setMode('login');

  if (DEMO) {
    $('#demoNote').classList.remove('hide');
    return;
  }

  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') {
      $('#app').classList.add('hide');
      $('#auth').classList.remove('hide');
      setMode('new');
    }

    if (ev === 'SIGNED_OUT') {
      $('#app').classList.add('hide');
      $('#auth').classList.remove('hide');
      setMode('login');
    }
  });

  const { data, error } = await sb.auth.getSession();

  if (error || !data.session) {
    $('#app').classList.add('hide');
    $('#auth').classList.remove('hide');
    setMode('login');
    return;
  }

  await loadRemote(data.session.user);
  if (S.isAdmin || S.accessStatus === 'approved') {
    enter();
  } else {
    $('#app').classList.add('hide');
    $('#auth').classList.remove('hide');
    setMode('wait');
  }
})();
