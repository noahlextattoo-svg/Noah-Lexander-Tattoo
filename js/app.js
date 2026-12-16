const sb = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

function normStatus(v) {
  return String(v || 'pending').trim().toLowerCase();
}

async function initApp() {
  if (!sb) {
    render();
    return;
  }

  const { data: { session } } = await sb.auth.getSession();
  if (session && session.user) {
    S.userId = session.user.id;
    S.email = session.user.email || '';
    await loadUserData();
  }
  render();
  bindEvents();
}

async function loadUserData() {
  if (!sb || !S.userId) return;

  const { data: prof } = await sb
    .from('profiles')
    .select('*')
    .eq('id', S.userId)
    .maybeSingle();

  if (prof) {
    S.alias = prof.username || S.email || 'Cazador';
    S.avatar = prof.avatar_url || '';
    S.xp = Number(prof.xp || 0);
    S.sp = Number(prof.skill_points || 0);
    S.noix = Number(prof.noix || 0);
    const emailMatch = String(S.email || '').trim().toLowerCase() === String(ADMIN_EMAIL || '').trim().toLowerCase();
    S.isAdmin = Boolean(prof.is_admin) || emailMatch;
  }

  const { data: missions } = await sb.from('missions').select('*').order('id', { ascending: true });
  if (Array.isArray(missions)) {
    S.missions = missions.map(m => ({
      id: m.id,
      name: m.title || m.name || 'Misión',
      desc: m.description || m.desc || '',
      cat: Number(m.category ?? m.cat ?? 0),
      state: normStatus(m.status || m.state || 'disponible'),
      xp: Number(m.xp || 0),
      sp: Number(m.sp ?? m.skill_points ?? 0),
      noix: Number(m.noix || 0),
      active: m.active !== false
    }));
  }

  const { data: settings } = await sb.from('system_settings').select('*');
  if (Array.isArray(settings)) {
    const map = {};
    settings.forEach(row => { map[row.key] = row.value; });
    S.extras = {
      rules: Array.isArray(map.rules) ? map.rules : [],
      prizes: Array.isArray(map.prizes) ? map.prizes : [],
      games: Array.isArray(map.games) ? map.games : []
    };
  }

  if (S.isAdmin) {
    await loadAdminData();
  }
}

async function loadAdminData() {
  if (!sb) return;
  const { data: users } = await sb.from('profiles').select('*').order('username', { ascending: true });
  if (Array.isArray(users)) S.adminUsers = users;

  const { data: reqs } = await sb.from('mission_requests').select('*').order('id', { ascending: false });
  if (Array.isArray(reqs)) {
    S.pendingRequests = reqs.filter(r => normStatus(r.status) === 'pending');
  }
}

function bindEvents() {
  document.addEventListener('click', async e => {
    const tabBtn = e.target.closest('nav button[data-sec]');
    if (tabBtn) {
      const sec = tabBtn.dataset.sec;
      document.querySelectorAll('nav button').forEach(b => b.classList.remove('on'));
      tabBtn.classList.add('on');
      document.querySelectorAll('main > section').forEach(s => s.classList.remove('on'));
      const target = $(`#s-${sec}`);
      if (target) target.classList.add('on');
      return;
    }

    const goBtn = e.target.closest('[data-go]');
    if (goBtn) {
      const btn = document.querySelector(`nav button[data-sec="${goBtn.dataset.go}"]`);
      if (btn) btn.click();
      return;
    }

    if (e.target.closest('#demoXp')) {
      gain(250, 0, 0, 'Prueba de XP');
      return;
    }

    const catBtn = e.target.closest('[data-cat]');
    if (catBtn) {
      S.cat = Number(catBtn.dataset.cat);
      renderMissions();
      return;
    }

    const rkRow = e.target.closest('[data-rk]');
    if (rkRow) {
      const idx = Number(rkRow.dataset.rk);
      S.open = S.open === idx ? null : idx;
      renderRanks(rankOf(S.xp), S.missions.filter(m => m.state === 'completada').length);
      return;
    }

    const atabBtn = e.target.closest('[data-atab]');
    if (atabBtn) {
      S.adminTab = atabBtn.dataset.atab;
      renderAdmin();
      return;
    }

    const appBtn = e.target.closest('[data-acc-approve]');
    if (appBtn && sb) {
      const uid = appBtn.dataset.accApprove;
      const { error } = await sb.from('profiles').update({ access_status: 'approved' }).eq('id', uid);
      if (error) {
        toast('Error al aprobar: ' + error.message);
        return;
      }
      toast('Usuario aprobado');
      await loadAdminData();
      renderAdmin();
      return;
    }

    const blkBtn = e.target.closest('[data-acc-block]');
    if (blkBtn && sb) {
      const uid = blkBtn.dataset.accBlock;
      const { error } = await sb.from('profiles').update({ access_status: 'blocked' }).eq('id', uid);
      if (error) {
        toast('Error al bloquear: ' + error.message);
        return;
      }
      toast('Usuario bloqueado');
      await loadAdminData();
      renderAdmin();
      return;
    }

    const delBtn = e.target.closest('[data-acc-del]');
    if (delBtn && sb) {
      const uid = delBtn.dataset.accDel;
      const { error } = await sb.from('profiles').delete().eq('id', uid);
      if (error) {
        toast('Error al eliminar: ' + error.message);
        return;
      }
      toast('Perfil eliminado');
      await loadAdminData();
      renderAdmin();
      return;
    }

    if (e.target.closest('#out') && sb) {
      await sb.auth.signOut();
      location.reload();
    }
  });

  document.addEventListener('submit', async e => {
    if (e.target.id === 'profForm' && sb && S.userId) {
      e.preventDefault();
      const alias = $('#pAlias')?.value.trim() || 'Cazador';
      const avatar = $('#pAvatar')?.value.trim() || '';
      const { error } = await sb.from('profiles').update({ username: alias, avatar_url: avatar }).eq('id', S.userId);
      if (error) {
        toast('Error al guardar perfil: ' + error.message);
        return;
      }
      S.alias = alias;
      S.avatar = avatar;
      toast('Perfil guardado');
      render();
    }
  });
}

document.addEventListener('DOMContentLoaded', initApp);
