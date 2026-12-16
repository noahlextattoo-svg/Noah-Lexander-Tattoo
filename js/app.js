/* ============ CARGA Y ADMIN ============ */
async function loadAdmin() {
  if (!sb || !S.isAdmin) return;
  const [uRes, rRes] = await Promise.all([
    sb.from('profiles').select('*').order('username', { ascending: true }),
    sb.from('mission_requests').select('*').eq('status', 'pending').order('id', { ascending: false })
  ]);
  if (Array.isArray(uRes.data)) S.adminUsers = uRes.data;
  if (Array.isArray(rRes.data)) S.pendingRequests = rRes.data;
}

/* ============ EVENTOS ============ */
document.addEventListener('change', e => {
  if (e.target.id === 'epUser') {
    S.editUserId = e.target.value;
    renderAdmin();
  }
});

document.addEventListener('click', async e => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.go) {
    document.querySelectorAll('.scr').forEach(s => s.classList.remove('on'));
    $('#s-' + t.dataset.go)?.classList.add('on');
    document.querySelectorAll('nav button').forEach((b, i) => b.classList.toggle('on', b === t));
    if (t.dataset.go === 'admin' && S.isAdmin) {
      await loadAdmin();
      renderAdmin();
    }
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
  if (t.dataset.atab) {
    S.adminTab = t.dataset.atab;
    renderAdmin();
  }
  if (t.dataset.editUser) {
    S.editUserId = t.dataset.editUser;
    S.adminTab = 'access';
    renderAdmin();
    $('#editProfileForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (t.dataset.ask) {
    const m = S.missions.find(x => x.id == t.dataset.ask);
    if (!DEMO && sb) {
      const proof = prompt('Pega aquí tu prueba (enlace, @usuario o nota). Puedes dejarlo vacío:') || null;
      sb.rpc('request_mission', { p_mission: m.id, p_proof: proof }).then(async r => {
        if (r.error) {
          toast(r.error.message);
          return;
        }
        toast('Solicitud enviada. Pendiente de validación.');
        const u = (await sb.auth.getUser()).data.user;
        await loadRemote(u);
        render();
      });
      return;
    }
    m.state = 'pendiente';
    render();
    toast('Solicitud enviada. Pendiente de validación.');
    setTimeout(() => { m.state = 'completada'; gain(m.xp, m.sp, m.noix, m.name); }, 1500);
  }
  if (t.dataset.accApprove && sb) {
    const { error } = await sb.from('profiles').update({ access_status: 'approved' }).eq('id', t.dataset.accApprove);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Usuario aprobado');
    await loadAdmin();
    renderAdmin();
  }
  if (t.dataset.accBlock && sb) {
    if (!confirm('¿Seguro que quieres bloquear este usuario?')) return;
    const { error } = await sb.from('profiles').update({ access_status: 'blocked' }).eq('id', t.dataset.accBlock);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Usuario bloqueado');
    await loadAdmin();
    renderAdmin();
  }
  if (t.dataset.accDel && sb) {
    if (!confirm('¿Seguro que quieres eliminar este perfil? Esta acción no se puede deshacer.')) return;
    const { error } = await sb.from('profiles').delete().eq('id', t.dataset.accDel);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Usuario eliminado');
    await loadAdmin();
    renderAdmin();
  }
  if (t.dataset.reqOk && sb) {
    const { error } = await sb.from('mission_requests').update({ status: 'approved' }).eq('id', t.dataset.reqOk);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Solicitud aprobada');
    await loadAdmin();
    renderAdmin();
  }
  if (t.dataset.reqNo && sb) {
    const { error } = await sb.from('mission_requests').update({ status: 'rejected' }).eq('id', t.dataset.reqNo);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Solicitud rechazada');
    await loadAdmin();
    renderAdmin();
  }
  if (t.dataset.mEdit) {
    S.editingMissionId = t.dataset.mEdit;
    renderAdmin();
  }
  if (t.id === 'cancelEditM') {
    S.editingMissionId = null;
    renderAdmin();
  }
  if (t.dataset.mDel) {
    if (!confirm('¿Seguro que quieres borrar esta misión?')) return;
    const mid = t.dataset.mDel;
    if (sb) {
      const { error } = await sb.from('missions').delete().eq('id', mid);
      if (error) { toast('Error al borrar: ' + error.message); return; }
    }
    S.missions = S.missions.filter(m => String(m.id) !== String(mid));
    if (String(S.editingMissionId) === String(mid)) S.editingMissionId = null;
    toast('Misión borrada');
    render();
  }
  if (t.id === 'demoXp') gain(250, 0, 0, 'Bonus demo');
  if (t.id === 'upOk') $('#up').classList.add('hide');
  if (t.id === 'out') logout();
});

document.addEventListener('submit', async e => {
  if (e.target.id === 'myProfileForm') {
    e.preventDefault();
    const newName = $('#myName')?.value.trim();
    let avatarUrl = $('#myAvatarUrl')?.value.trim() || null;
    const fileInput = $('#myAvatarFile');
    const file = fileInput?.files?.[0];

    if (!newName || newName.length < 2) {
      toast('El nombre necesita al menos 2 caracteres');
      return;
    }

    if (sb && file) {
      const sessionUser = (await sb.auth.getUser()).data.user;
      if (sessionUser) {
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        const path = `${sessionUser.id}/avatar-${Date.now()}.${ext}`;
        const up = await sb.storage.from('avatars').upload(path, file, { upsert: true });
        if (up.error) {
          toast('Error al subir foto: ' + up.error.message);
          return;
        }
        avatarUrl = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      }
    }

    if (sb) {
      const sessionUser = (await sb.auth.getUser()).data.user;
      if (sessionUser) {
        const { error } = await sb.from('profiles').update({
          username: newName,
          avatar_url: avatarUrl
        }).eq('id', sessionUser.id);
        if (error) {
          toast('Error al guardar perfil: ' + error.message);
          return;
        }
        await loadRemote(sessionUser);
      }
    } else {
      S.alias = newName;
      S.avatarUrl = avatarUrl;
    }

    toast('Perfil guardado');
    render();
  }

  if (e.target.id === 'editProfileForm' && sb) {
    e.preventDefault();
    const uid = $('#epUser')?.value;
    const username = $('#epName')?.value.trim() || null;
    const avatar_url = $('#epAvatar')?.value.trim() || null;
    const access_status = $('#epStatus')?.value || 'pending';
    const is_admin = $('#epAdmin')?.value === 'true';
    const rankRaw = $('#epRank')?.value;
    const rank_override = rankRaw === '' ? null : Number(rankRaw);
    if (!uid) return;

    const { error } = await sb.from('profiles').update({
      username,
      avatar_url,
      access_status,
      is_admin,
      rank_override
    }).eq('id', uid);

    if (error) {
      toast('Error al guardar perfil: ' + error.message);
      return;
    }

    S.editUserId = uid;
    toast('Perfil actualizado');
    await loadAdmin();
    const u = (await sb.auth.getUser()).data.user;
    if (u) await loadRemote(u);
    render();
  }

  if (e.target.id === 'missForm') {
    e.preventDefault();
    const idVal = $('#mId')?.value.trim();
    const title = $('#mTitle')?.value.trim();
    const desc = $('#mDesc')?.value.trim() || '';
    const cat = Number($('#mCat')?.value || 0);
    const xp = Number($('#mXp')?.value || 0);
    const sp = Number($('#mSp')?.value || 0);
    const noix = Number($('#mNoix')?.value || 0);
    if (!title) return;

    const payload = {
      title,
      description: desc,
      category: CATKEYS[cat] || 'diaria',
      xp_reward: xp,
      skill_points: sp,
      noix,
      active: true
    };

    if (sb) {
      if (idVal) {
        const { error } = await sb.from('missions').update(payload).eq('id', idVal);
        if (error) { toast('Error al guardar: ' + error.message); return; }
      } else {
        const { error } = await sb.from('missions').insert(payload);
        if (error) { toast('Error al crear: ' + error.message); return; }
      }
      const u = (await sb.auth.getUser()).data.user;
      await loadRemote(u);
    } else {
      if (idVal) {
        S.missions = S.missions.map(m => String(m.id) === String(idVal)
          ? { ...m, name: title, desc, cat, xp, sp, noix }
          : m);
      } else {
        S.missions.push({ id: Date.now(), cat, name: title, desc, xp, sp, noix, state: 'disponible' });
      }
    }

    S.editingMissionId = null;
    toast(idVal ? 'Misión actualizada' : 'Misión creada');
    render();
  }

  if (e.target.id === 'grantForm' && sb) {
    e.preventDefault();
    const uid = $('#gUser')?.value;
    const xp = Number($('#gXp')?.value || 0);
    const sp = Number($('#gSp')?.value || 0);
    const noix = Number($('#gNoix')?.value || 0);
    const reason = $('#gReason')?.value.trim() || 'Ajuste de administrador';
    if (!uid) return;

    const target = (S.adminUsers || []).find(u => String(u.id) === String(uid));
    const { error } = await sb.from('profiles').update({
      xp: Number(target?.xp || 0) + xp,
      skill_points: Number(target?.skill_points || 0) + sp,
      noix: Number(target?.noix || 0) + noix
    }).eq('id', uid);

    if (error) { toast('Error al asignar: ' + error.message); return; }
    toast('Recompensa aplicada');
    await loadAdmin();
    renderAdmin();
  }

  if (e.target.id === 'extrasForm') {
    e.preventDefault();
    const lines = sel => ($(sel)?.value || '').split('\n').map(x => x.trim()).filter(Boolean);
    S.extras = {
      rules: lines('#exRules'),
      prizes: lines('#exPrizes'),
      games: lines('#exGames')
    };
    toast('Contenido guardado');
    renderAdmin();
  }
});

/* ============ ACCESO ============ */
let mode = 'login';
function setMode(m) {
  mode = m;
  $('#aErr').textContent = '';
  const t = {
    login: ['Entra en tu ficha de cazador.', 'ENTRAR', 'Crear una ficha nueva', 'He olvidado mi contraseña'],
    reg: ['Crea tu ficha para entrar en el sistema.', 'CREAR MI FICHA', 'Ya tengo ficha: iniciar sesión', 'He olvidado mi contraseña'],
    rec: ['Te enviaremos un enlace para elegir otra contraseña.', 'ENVIAR ENLACE', 'Volver a iniciar sesión', ''],
    new: ['Elige tu nueva contraseña.', 'GUARDAR CONTRASEÑA', '', '']
  }[m];
  $('#aSub').textContent = t[0];
  $('#aGo').textContent = t[1];
  const a = $('#lkA'), b = $('#lkB');
  a.textContent = t[2];
  b.textContent = t[3];
  a.classList.toggle('hide', !t[2]);
  b.classList.toggle('hide', !t[3]);
  a.onclick = () => setMode(m === 'login' ? 'reg' : 'login');
  b.onclick = () => setMode('rec');
  $('#fAlias').classList.toggle('hide', m !== 'reg');
  $('#fMail').classList.toggle('hide', m === 'new');
  $('#fPass').classList.toggle('hide', m === 'rec');
  $('#iPass').autocomplete = m === 'login' ? 'current-password' : 'new-password';
}

$('#aForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#aErr');
  err.textContent = '';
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
        enter();
      }
    } else if (mode === 'reg') {
      r = await sb.auth.signUp({ email: mail, password: pass, options: { data: { alias } } });
      if (!r.error && !r.data.session) {
        err.style.color = 'var(--ok)';
        err.textContent = 'Ficha creada. Revisa tu correo para confirmarla.';
      }
    } else if (mode === 'rec') {
      r = await sb.auth.resetPasswordForEmail(mail, { redirectTo: location.href.split('#')[0] });
      if (!r.error) {
        err.style.color = 'var(--ok)';
        err.textContent = 'Enlace enviado. Revisa tu correo.';
      }
    } else {
      r = await sb.auth.updateUser({ password: pass });
      if (!r.error) toast('Contraseña actualizada');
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
  S.alias = (user.user_metadata && user.user_metadata.alias) || user.email.split('@')[0];
  S.isAdmin = false;

  try {
    const p = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (p.data) {
      S.alias = p.data.username || S.alias;
      S.avatarUrl = p.data.avatar_url || '';
      S.manualRank = p.data.rank_override ?? null;
      S.xp = p.data.xp || 0;
      S.sp = p.data.skill_points || 0;
      S.noix = p.data.noix || 0;
      S.isAdmin = p.data.is_admin === true;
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
        state: ok >= (x.max_per_user || 1) ? 'completada' : pend ? 'pendiente' : 'disponible'
      };
    });

    S.log = (lg.data || []).map(l => ({
      t: l.reason,
      d: (l.amount > 0 ? '+' : '') + l.amount + ' ' + ({ xp: 'XP', skill_points: 'PH', noix: 'NOIX' }[l.resource] || '')
    }));

    if (S.isAdmin) await loadAdmin();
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

  sb.auth.onAuthStateChange(ev => {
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
  enter();
})();
