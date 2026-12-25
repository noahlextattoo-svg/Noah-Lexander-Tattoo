const missionsEnabled = () => (typeof ENABLE_MISSIONS === 'undefined' ? true : Boolean(ENABLE_MISSIONS));

const normVal = (v) => String(v || '').trim().toLowerCase();

function gain(xp = 0, sp = 0, noix = 0, label = '') {
  const prevRank = rankIdx();
  S.xp = Number(S.xp || 0) + Number(xp || 0);
  S.sp = Number(S.sp || 0) + Number(sp || 0);
  S.noix = Number(S.noix || 0) + Number(noix || 0);
  const nextRank = rankIdx();
  render();
  toast(label ? `${label}: +${xp} XP` : `+${xp} XP`);
  if (prevRank !== nextRank && $('#up')) {
    $('#up').innerHTML = `<div class="panel"><div class="tag">NUEVO RANGO</div><div class="big">${RANKS[nextRank].k}</div><button class="btn" id="upOk" type="button">CONTINUAR</button></div>`;
    $('#up').classList.remove('hide');
  }
}

function enter() {
  $('#publicView')?.classList.add('hide');
  $('#auth')?.classList.add('hide');
  $('#app')?.classList.remove('hide');
  $('#adminNav')?.classList.toggle('hide', !S.isAdmin);

  const tasks = [loadCatalog()];
  if (S.isAdmin) tasks.push(loadAdmin());
  Promise.all(tasks).then(() => render());
}

async function logout() {
  if (sb) await sb.auth.signOut();
  S.isAdmin = false;
  showAuthView(false);
}

/* ============ CARGA CATÁLOGO Y ADMIN ============ */
async function loadCatalog() {
  if (!sb) {
    S.catalogItems = S.catalogItems || [];
    return;
  }
  const { data, error } = await sb
    .from('catalog_items')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.warn('loadCatalog error:', error.message, error);
    return;
  }
  if (Array.isArray(data)) S.catalogItems = data;
}

async function loadAdmin() {
  if (!sb || !S.isAdmin) return;
  const [uRes, rRes, iqRes] = await Promise.all([
    sb.from('profiles').select('*').order('username', { ascending: true }),
    sb.from('mission_requests').select('*').eq('status', 'pending').order('id', { ascending: false }),
    sb.from('catalog_inquiries').select('*').order('created_at', { ascending: false })
  ]);

  if (uRes.error) console.warn('loadAdmin profiles error:', uRes.error.message, uRes.error);
  if (rRes.error) console.warn('loadAdmin requests error:', rRes.error.message, rRes.error);
  if (iqRes.error) {
    console.warn('loadAdmin inquiries error:', iqRes.error.message, iqRes.error);
    toast('No se pudieron cargar los encargos: ' + iqRes.error.message);
  }

  if (Array.isArray(uRes.data)) S.adminUsers = uRes.data;
  if (Array.isArray(rRes.data)) S.pendingRequests = rRes.data;
  if (Array.isArray(iqRes.data)) S.catalogInquiries = iqRes.data;
}

function showPublicView(pending = false) {
  $('#app')?.classList.add('hide');
  $('#auth')?.classList.add('hide');
  $('#publicView')?.classList.remove('hide');
  if (typeof applyThemeConfig === 'function') applyThemeConfig();
  if (pending) toast('Tu cuenta está pendiente de aprobación. Puedes explorar el catálogo.');
  if (typeof renderCatalog === 'function') renderCatalog();
}

function showAuthView(pending = false) {
  $('#publicView')?.classList.add('hide');
  $('#app')?.classList.add('hide');
  $('#auth')?.classList.remove('hide');
  $('#pendingBanner')?.classList.toggle('hide', !pending);
  if (typeof setMode === 'function') setMode('login');
}

function openInquiryModal(itemId = '', itemTitle = '') {
  const isDesign = Boolean(String(itemId || '').trim());

  if ($('#inqItemId')) $('#inqItemId').value = itemId || '';
  if ($('#inqTag')) {
    $('#inqTag').textContent = isDesign ? 'SOLICITUD DE RESERVA' : 'SOLICITUD DE DISEÑO / ENCARGO';
  }
  if ($('#inqItemTitle')) {
    $('#inqItemTitle').textContent = isDesign ? itemTitle : 'Encargo personalizado';
  }
  if ($('#inqSubtitle')) {
    $('#inqSubtitle').textContent = isDesign
      ? 'Indica tus datos, zona, tamaño aproximado y disponibilidad para este diseño.'
      : 'Cuéntame tu idea, tamaño aproximado, zona o qué pieza te interesa.';
  }

  $('#inqDesignFields')?.classList.toggle('hide', !isDesign);
  $('#inqCustomFields')?.classList.toggle('hide', isDesign);

  ['#inqZone', '#inqSize', '#inqAvailability'].forEach(sel => {
    const el = $(sel);
    if (el) {
      el.required = isDesign;
      if (!isDesign) el.value = '';
    }
  });

  if ($('#inqNotes')) {
    $('#inqNotes').required = !isDesign;
    if (isDesign) $('#inqNotes').value = '';
  }

  if (S.alias && $('#inqName') && !$('#inqName').value) $('#inqName').value = S.alias;
  $('#inquiryModal')?.classList.remove('hide');
}

/* ============ EVENTOS ============ */
document.addEventListener('change', e => {
  if (e.target.id === 'epUser') {
    S.editUserId = e.target.value;
    if (typeof renderAdmin === 'function') renderAdmin();
  }
});

document.addEventListener('click', async e => {
  const pickBtn = e.target.closest('[data-pick-avatar]');
  if (pickBtn) {
    const pickedId = pickBtn.dataset.pickAvatar || '';
    const hidden = $('#myAvatarPreset');
    if (hidden) hidden.value = pickedId;

    const form = pickBtn.closest('#myProfileForm') || document;
    form.querySelectorAll('[data-pick-avatar]').forEach(btn => {
      const isSel = btn.dataset.pickAvatar === pickedId;
      btn.classList.toggle('on', isSel);
      btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      btn.style.borderColor = isSel ? 'var(--ac, #22e6ff)' : 'rgba(255,255,255,.16)';
      btn.style.background = isSel ? 'rgba(34,230,255,.14)' : 'rgba(255,255,255,.03)';
    });
    return;
  }

  if (e.target.closest('#resetThemeBtn')) {
    localStorage.removeItem('nl_theme_v1');
    if (typeof applyThemeConfig === 'function' && typeof DEFAULT_THEME !== 'undefined') {
      applyThemeConfig(DEFAULT_THEME);
    }
    if (typeof renderAdmin === 'function') renderAdmin();
    toast('Estética restaurada');
    return;
  }

  const t = e.target.closest('button, a, #btnOpenClub, #btnBackPublic, [data-go], [data-ccat], [data-open-inquiry], [data-redeem-item]');
  if (!t) return;

  if (t.id === 'btnOpenClub') {
    showAuthView(false);
    return;
  }
  if (t.id === 'btnBackPublic') {
    showPublicView(false);
    return;
  }
  if (t.id === 'closeInquiryModal') {
    $('#inquiryModal')?.classList.add('hide');
    return;
  }
  if (t.dataset.ccat) {
    S.catalogCat = t.dataset.ccat;
    if (typeof renderCatalog === 'function') renderCatalog();
    return;
  }
  if (t.dataset.openInquiry !== undefined) {
    openInquiryModal(t.dataset.openInquiry, t.dataset.itemTitle || '');
    return;
  }
  if (t.dataset.redeemItem && sb) {
    const item = (S.catalogItems || []).find(x => String(x.id) === String(t.dataset.redeemItem));
    if (!item) return;
    if (!confirm(`¿Canjear "${item.title}" por ${item.noix_cost || 0} NOIX y ${item.ph_cost || 0} PH?`)) return;

    const u = (await sb.auth.getUser()).data.user;
    if (!u) return;
    const newNoix = Math.max(0, S.noix - Number(item.noix_cost || 0));
    const newSp = Math.max(0, S.sp - Number(item.ph_cost || 0));

    const { error: upErr } = await sb.from('profiles').update({
      noix: newNoix,
      skill_points: newSp
    }).eq('id', u.id);

    if (upErr) {
      toast('Error al canjear: ' + upErr.message);
      return;
    }

    await sb.from('catalog_inquiries').insert({
      item_id: item.id,
      client_name: S.alias || u.email,
      contact_info: u.email,
      inquiry_type: 'canje_puntos',
      notes: `Canje realizado con puntos (${item.noix_cost || 0} NOIX / ${item.ph_cost || 0} PH)`
    });

    toast('Canje registrado. Te contactaré pronto.');
    await loadRemote(u);
    if (S.isAdmin) await loadAdmin();
    render();
    return;
  }

  if (t.dataset.go) {
    document.querySelectorAll('.scr').forEach(s => s.classList.remove('on'));
    $('#s-' + t.dataset.go)?.classList.add('on');
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b === t));
    if (t.dataset.go === 'catalog') {
      await loadCatalog();
      if (typeof renderCatalog === 'function') renderCatalog();
    }
    if (t.dataset.go === 'admin' && S.isAdmin) {
      await Promise.all([loadAdmin(), loadCatalog()]);
      if (typeof renderAdmin === 'function') renderAdmin();
    }
    if ($('#screens')) $('#screens').scrollTop = 0;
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
    if (S.isAdmin) await loadAdmin();
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.dataset.editUser) {
    S.editUserId = t.dataset.editUser;
    S.adminTab = 'access';
    if (typeof renderAdmin === 'function') renderAdmin();
    $('#editProfileForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (t.dataset.ask) {
    const m = S.missions.find(x => x.id == t.dataset.ask);
    if (!m) return;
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
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.dataset.accBlock && sb) {
    if (!confirm('¿Seguro que quieres bloquear este usuario?')) return;
    const { error } = await sb.from('profiles').update({ access_status: 'blocked' }).eq('id', t.dataset.accBlock);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Usuario bloqueado');
    await loadAdmin();
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.dataset.accDel && sb) {
    if (!confirm('¿Seguro que quieres eliminar este perfil? Esta acción no se puede deshacer.')) return;
    const { error } = await sb.from('profiles').delete().eq('id', t.dataset.accDel);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Usuario eliminado');
    await loadAdmin();
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.dataset.reqOk && sb) {
    const { error } = await sb.from('mission_requests').update({ status: 'approved' }).eq('id', t.dataset.reqOk);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Solicitud aprobada');
    await loadAdmin();
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.dataset.reqNo && sb) {
    const { error } = await sb.from('mission_requests').update({ status: 'rejected' }).eq('id', t.dataset.reqNo);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Solicitud rechazada');
    await loadAdmin();
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.dataset.mEdit) {
    S.editingMissionId = t.dataset.mEdit;
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.id === 'cancelEditM') {
    S.editingMissionId = null;
    if (typeof renderAdmin === 'function') renderAdmin();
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
  if (t.dataset.cEdit) {
    S.editingCatalogId = t.dataset.cEdit;
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.id === 'cancelEditCat') {
    S.editingCatalogId = null;
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.dataset.cDel && sb) {
    if (!confirm('¿Seguro que quieres borrar esta pieza del catálogo?')) return;
    const { error } = await sb.from('catalog_items').delete().eq('id', t.dataset.cDel);
    if (error) { toast('Error al borrar pieza: ' + error.message); return; }
    if (String(S.editingCatalogId) === String(t.dataset.cDel)) S.editingCatalogId = null;
    toast('Pieza eliminada');
    await loadCatalog();
    render();
  }
  if (t.dataset.iqDone && sb) {
    const { error } = await sb.from('catalog_inquiries').update({ status: 'completed' }).eq('id', t.dataset.iqDone);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Encargo marcado como hecho');
    await loadAdmin();
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.dataset.iqDel && sb) {
    if (!confirm('¿Seguro que quieres borrar este encargo?')) return;
    const { error } = await sb.from('catalog_inquiries').delete().eq('id', t.dataset.iqDel);
    if (error) { toast('Error: ' + error.message); return; }
    toast('Encargo borrado');
    await loadAdmin();
    if (typeof renderAdmin === 'function') renderAdmin();
  }
  if (t.id === 'demoXp') gain(250, 0, 0, 'Bonus demo');
  if (t.id === 'upOk') $('#up')?.classList.add('hide');
  if (t.id === 'out') logout();
});

document.addEventListener('submit', async e => {
  if (e.target.id === 'themeForm') {
    e.preventDefault();
    const baseTheme = typeof getThemeConfig === 'function' ? getThemeConfig() : {};
    const nextTheme = {
      ...baseTheme,
      tagSize: Number($('#thTagSize')?.value || 10),
      headingSize: Number($('#thHeadingSize')?.value || 20),
      bodySize: Number($('#thBodySize')?.value || 15),
      muColor: $('#thMuColor')?.value || '#a59ec4',
      accent: $('#thAccent')?.value || '#a855f7',
      encargoWrap: $('#thEncargoWrap')?.value || 'normal'
    };
    localStorage.setItem('nl_theme_v1', JSON.stringify(nextTheme));
    if (typeof applyThemeConfig === 'function') applyThemeConfig(nextTheme);
    toast('Estética guardada');
    return;
  }

  if (e.target.id === 'inquiryForm') {
    e.preventDefault();
    const rawId = ($('#inqItemId')?.value || '').trim();
    const isDesign = Boolean(rawId);
    const item_id = rawId && /^\d+$/.test(rawId) ? Number(rawId) : null;
    const itemTitle = ($('#inqItemTitle')?.textContent || '').trim();
    const client_name = $('#inqName')?.value.trim();
    const contact_info = $('#inqContact')?.value.trim();

    let inquiry_type = 'encargo';
    let notes = '';

    if (isDesign) {
      const zone = $('#inqZone')?.value.trim();
      const size = $('#inqSize')?.value.trim();
      const availability = $('#inqAvailability')?.value.trim();

      if (!client_name || !contact_info || !zone || !size || !availability) {
        toast('Completa nombre, contacto, zona, tamaño y disponibilidad');
        return;
      }

      inquiry_type = 'reserva_diseno';
      notes = [
        itemTitle ? `Diseño: ${itemTitle}` : '',
        `Zona: ${zone}`,
        `Tamaño: ${size}`,
        `Disponibilidad: ${availability}`
      ].filter(Boolean).join(' · ');
    } else {
      inquiry_type = $('#inqType')?.value || 'encargo';
      notes = $('#inqNotes')?.value.trim();

      if (!client_name || !contact_info || !notes) {
        toast('Completa tu nombre, contacto y detalles');
        return;
      }
    }

    if (sb) {
      const { error } = await sb.from('catalog_inquiries').insert({
        item_id,
        client_name,
        contact_info,
        inquiry_type,
        notes,
        status: 'pending'
      });
      if (error) {
        toast('Error al enviar solicitud: ' + error.message);
        return;
      }
    }

    $('#inquiryForm').reset();
    $('#inquiryModal')?.classList.add('hide');
    if (S.isAdmin) {
      await loadAdmin();
      if (typeof renderAdmin === 'function') renderAdmin();
    }
    toast(isDesign ? 'Solicitud de reserva enviada. Te contactaré pronto.' : 'Solicitud enviada. Te responderé pronto.');
  }

  if (e.target.id === 'catalogItemForm' && sb) {
    e.preventDefault();
    const idVal = $('#cId')?.value.trim();
    const title = $('#cTitle')?.value.trim();
    const category = $('#cCategory')?.value || 'disenos';
    const description = $('#cDesc')?.value.trim() || '';
    const noix_cost = Math.max(0, Number($('#cNoix')?.value || 0));
    const ph_cost = Math.max(0, Number($('#cPh')?.value || 0));
    let image_url = $('#cImageUrl')?.value.trim() || null;
    const file = $('#cImageFile')?.files?.[0];

    if (!title) return;

    if (file) {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const path = `items/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const up = await sb.storage.from('catalog').upload(path, file, { upsert: true });
      if (up.error) {
        toast('Error al subir imagen: ' + up.error.message);
        return;
      }
      image_url = sb.storage.from('catalog').getPublicUrl(path).data.publicUrl;
    }

    if (image_url && !/^https?:\/\//i.test(image_url)) {
      image_url = null;
    }

    const payload = {
      title,
      category,
      description,
      image_url,
      noix_cost,
      ph_cost,
      available: true
    };

    if (idVal) {
      const { error } = await sb.from('catalog_items').update(payload).eq('id', idVal);
      if (error) { toast('Error al actualizar pieza: ' + error.message); return; }
    } else {
      const { error } = await sb.from('catalog_items').insert(payload);
      if (error) { toast('Error al publicar pieza: ' + error.message); return; }
    }

    S.editingCatalogId = null;
    toast(idVal ? 'Pieza actualizada' : 'Pieza publicada en el catálogo');
    await loadCatalog();
    render();
  }

  if (e.target.id === 'myProfileForm') {
    e.preventDefault();
    const newName = $('#myName')?.value.trim();
    const rawPreset = ($('#myAvatarPreset')?.value || '').trim();
    const validIds = new Set((typeof AVATARS !== 'undefined' ? AVATARS : []).map(a => a.id));
    const avatarValue = validIds.has(rawPreset) ? `avatar:${rawPreset}` : null;

    if (!newName || newName.length < 2) {
      toast('El nombre necesita al menos 2 caracteres');
      return;
    }

    if (sb) {
      const sessionUser = (await sb.auth.getUser()).data.user;
      if (sessionUser) {
        const { error } = await sb.from('profiles').update({
          username: newName,
          avatar_url: avatarValue
        }).eq('id', sessionUser.id);
        if (error) {
          toast('Error al guardar perfil: ' + error.message);
          return;
        }
        await loadRemote(sessionUser);
      }
    } else {
      S.alias = newName;
      S.avatarUrl = avatarValue || '';
    }

    toast('Perfil guardado');
    render();
  }

  if (e.target.id === 'changePasswordForm') {
    e.preventDefault();
    const pass = ($('#newPass')?.value || '').trim();
    const confirmPass = ($('#newPassConfirm')?.value || '').trim();

    if (pass.length < 6) {
      toast('La contraseña necesita al menos 6 caracteres');
      return;
    }
    if (pass !== confirmPass) {
      toast('Las contraseñas no coinciden');
      return;
    }
    if (!sb) {
      toast('No hay sesión activa con Supabase');
      return;
    }

    const { error } = await sb.auth.updateUser({ password: pass });
    if (error) {
      toast('Error al cambiar contraseña: ' + error.message);
      return;
    }

    $('#newPass').value = '';
    $('#newPassConfirm').value = '';
    toast('Contraseña actualizada');
  }

  if (e.target.id === 'editProfileForm' && sb) {
    e.preventDefault();
    const uid = $('#epUser')?.value;
    const username = $('#epName')?.value.trim() || null;
    const rawAvatar = $('#epAvatar')?.value.trim() || '';
    const validIds = new Set((typeof AVATARS !== 'undefined' ? AVATARS : []).map(a => a.id));
    let avatar_url = null;
    if (rawAvatar.startsWith('avatar:') && validIds.has(rawAvatar.slice('avatar:'.length))) {
      avatar_url = rawAvatar;
    } else if (/^https?:\/\//i.test(rawAvatar)) {
      avatar_url = rawAvatar;
    }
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
    if (typeof renderAdmin === 'function') renderAdmin();
  }
});

/* ============ ACCESO ============ */
let mode = 'login';
function setMode(m) {
  mode = m;
  if ($('#aErr')) $('#aErr').textContent = '';
  const t = {
    login: ['Entra en tu ficha de cazador.', 'ENTRAR', 'Crear una ficha nueva', 'He olvidado mi contraseña'],
    reg: ['Crea tu ficha para entrar en el sistema.', 'CREAR MI FICHA', 'Ya tengo ficha: iniciar sesión', 'He olvidado mi contraseña'],
    rec: ['Te enviaremos un enlace para elegir otra contraseña.', 'ENVIAR ENLACE', 'Volver a iniciar sesión', ''],
    new: ['Elige tu nueva contraseña.', 'GUARDAR CONTRASEÑA', '', '']
  }[m];
  if ($('#aSub')) $('#aSub').textContent = t[0];
  if ($('#aGo')) $('#aGo').textContent = t[1];
  const a = $('#lkA'), b = $('#lkB');
  if (a) {
    a.textContent = t[2];
    a.classList.toggle('hide', !t[2]);
    a.onclick = () => setMode(m === 'login' ? 'reg' : 'login');
  }
  if (b) {
    b.textContent = t[3];
    b.classList.toggle('hide', !t[3]);
    b.onclick = () => setMode('rec');
  }
  $('#fAlias')?.classList.toggle('hide', m !== 'reg');
  $('#fMail')?.classList.toggle('hide', m === 'new');
  $('#fPass')?.classList.toggle('hide', m === 'rec');
  if ($('#iPass')) $('#iPass').autocomplete = m === 'login' ? 'current-password' : 'new-password';
}

$('#aForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#aErr');
  if (err) err.textContent = '';
  const mail = ($('#iMail')?.value || '').trim(), pass = $('#iPass')?.value || '', alias = ($('#iAlias')?.value || '').trim();
  if (mode === 'reg' && alias.length < 3) {
    if (err) err.textContent = 'El nombre de cazador necesita al menos 3 caracteres.';
    return;
  }
  if (mode !== 'rec' && pass.length < 6) {
    if (err) err.textContent = 'La contraseña necesita al menos 6 caracteres.';
    return;
  }
  if (DEMO) {
    S.alias = alias || (mail.split('@')[0] || 'Cazador');
    enter();
    return;
  }
  if ($('#aGo')) $('#aGo').disabled = true;
  try {
    let r;
    if (mode === 'login') {
      r = await sb.auth.signInWithPassword({ email: mail, password: pass });
      if (!r.error && r.data.session) {
        const ok = await loadRemote(r.data.session.user);
        if (ok) enter();
        else showAuthView(true);
      }
    } else if (mode === 'reg') {
      r = await sb.auth.signUp({ email: mail, password: pass, options: { data: { alias } } });
      if (!r.error && err) {
        err.style.color = 'var(--ok)';
        err.textContent = 'Ficha creada. Queda pendiente de aprobación por el estudio.';
      }
    } else if (mode === 'rec') {
      r = await sb.auth.resetPasswordForEmail(mail, { redirectTo: location.href.split('#')[0] });
      if (!r.error && err) {
        err.style.color = 'var(--ok)';
        err.textContent = 'Enlace enviado. Revisa tu correo.';
      }
    } else {
      r = await sb.auth.updateUser({ password: pass });
      if (!r.error) toast('Contraseña actualizada');
    }
    if (r?.error && err) {
      err.style.color = 'var(--re)';
      err.textContent = 'No se pudo completar: ' + r.error.message;
    }
  } catch (x) {
    if (err) {
      err.style.color = 'var(--re)';
      err.textContent = 'Error de conexión. Inténtalo de nuevo.';
    }
  }
  if ($('#aGo')) $('#aGo').disabled = false;
});

async function loadRemote(user) {
  S.alias = (user.user_metadata && user.user_metadata.alias) || user.email.split('@')[0];
  S.isAdmin = false;

  try {
    const p = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (!p.data) {
      console.warn('loadRemote: perfil no encontrado para', user.id);
      await sb.auth.signOut();
      return false;
    }

    const resolveFn = typeof resolveAccess === 'function' ? resolveAccess : null;
    const normFn = typeof norm === 'function' ? norm : normVal;
    const access = resolveFn
      ? await resolveFn(sb, user, p.data)
      : {
          allowed: normFn(p.data.access_status) === 'approved' || p.data.is_admin === true,
          isAdmin: p.data.is_admin === true,
          status: normFn(p.data.access_status || 'pending')
        };

    S.alias = p.data.username || S.alias;
    S.avatarUrl = p.data.avatar_url || '';
    S.manualRank = p.data.rank_override ?? null;
    S.xp = p.data.xp || 0;
    S.sp = p.data.skill_points || 0;
    S.noix = p.data.noix || 0;
    S.isAdmin = Boolean(access.isAdmin);

    if (!access.allowed) {
      console.warn('loadRemote: acceso denegado', access);
      await sb.auth.signOut();
      return false;
    }

    const showMissions = typeof missionsEnabled === 'function'
      ? missionsEnabled()
      : (typeof ENABLE_MISSIONS === 'undefined' ? true : Boolean(ENABLE_MISSIONS));

    const [m, rq, lg] = await Promise.all([
      showMissions
        ? sb.from('missions').select('*').eq('active', true).order('id', { ascending: true })
        : Promise.resolve({ data: [], error: null }),
      showMissions
        ? sb.from('mission_requests').select('*').order('id', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      sb.from('activity_log').select('*').order('created_at', { ascending: false }).limit(50)
    ]);

    if (showMissions && Array.isArray(m.data)) {
      S.missions = m.data.map(row => ({
        id: row.id,
        name: row.title || row.name || 'Misión',
        desc: row.description || row.desc || '',
        cat: Number(row.category ?? row.cat ?? 0),
        state: normFn(row.status || row.state || 'disponible'),
        xp: Number(row.xp || 0),
        sp: Number(row.sp ?? row.skill_points ?? 0),
        noix: Number(row.noix || 0),
        active: row.active !== false
      }));
    } else {
      S.missions = [];
    }

    if (showMissions && Array.isArray(rq.data)) {
      S.pendingRequests = rq.data.filter(r => normFn(r.status) === 'pending');
    } else {
      S.pendingRequests = [];
    }

    if (Array.isArray(lg.data)) {
      S.log = lg.data;
    }
    return true;
  } catch (err) {
    console.error('loadRemote error:', err);
    return false;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (typeof applyThemeConfig === 'function') applyThemeConfig();
  await loadCatalog();
  if (sb) {
    const { data: { session } } = await sb.auth.getSession();
    if (session?.user) {
      const ok = await loadRemote(session.user);
      if (ok) {
        enter();
        return;
      }
      showPublicView(true);
      return;
    }
  }
  showPublicView(false);
});
