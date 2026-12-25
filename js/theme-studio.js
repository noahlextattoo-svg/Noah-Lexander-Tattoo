(function () {
  const STORAGE_KEY = 'nl_theme_targets_v1';
  const FAB_POS_KEY = 'nl_fab_pos_v1';
  const STYLE_ID = 'nl-studio-overrides';
  const HOST_ID = 'nl-studio-host';
  const FAB_ID = 'nl-edit-fab';
  const DRAWER_ID = 'nl-edit-drawer';
  const BANNER_ID = 'nl-picker-banner';
  const REMOTE_ROW_ID = 'default';

  const SECTIONS = [
    {
      id: 'principal',
      label: 'Página principal',
      items: [
        { label: 'Barra superior · Botones', selector: '.pub-bar .btn' },
        { label: 'Tag superior', selector: '#publicView .screens .tag' },
        { label: 'Título principal', selector: '#publicView .screens h2, #s-catalog-pub h2' },
        { label: 'Subtítulo / explorar', selector: '#publicView .screens .mu, #s-catalog-pub .mu' },
        { label: 'Botón ENCARGO A MEDIDA', selector: '#s-catalog-pub .cat-head-btn, [data-open-inquiry]' },
        { label: 'Tarjetas · Títulos', selector: '.cat-card h3' },
        { label: 'Tarjetas · Textos / tamaño (6cm)', selector: '.cat-card p, .cat-card .mu, .cat-meta' },
        { label: 'Tarjetas · Botones', selector: '.cat-card .btn' }
      ]
    },
    {
      id: 'inicio',
      label: 'Inicio',
      items: [
        { label: 'Títulos', selector: '#s-home h1, #s-home h2, #s-home h3' },
        { label: 'Textos', selector: '#s-home .mu, #s-home p' },
        { label: 'Botones', selector: '#s-home .btn' }
      ]
    },
    {
      id: 'catalogo',
      label: 'Catálogo',
      items: [
        { label: 'Títulos de sección', selector: '#s-catalog h2, #s-catalog h3' },
        { label: 'Explorar / subtítulos', selector: '#s-catalog .mu, #s-catalog p' },
        { label: 'Filtros / categorías', selector: '[data-ccat], #s-catalog .tabs button' },
        { label: 'Piezas · Títulos', selector: '#s-catalog .cat-card h3' },
        { label: 'Piezas · Tamaño / specs (6cm)', selector: '#s-catalog .cat-card p, #s-catalog .cat-card .mu, #s-catalog .cat-meta' },
        { label: 'Piezas · Botones', selector: '#s-catalog .cat-card .btn' }
      ]
    },
    {
      id: 'rango',
      label: 'Rango',
      items: [
        { label: 'Títulos / rango actual', selector: '#s-rank h1, #s-rank h2, #s-rank h3, #s-rank .big' },
        { label: 'Tags de rango', selector: '#s-rank .tag' },
        { label: 'Textos / descripciones', selector: '#s-rank .mu, #s-rank p' },
        { label: 'Botones', selector: '#s-rank .btn' }
      ]
    },
    {
      id: 'perfil',
      label: 'Perfil',
      items: [
        { label: 'Títulos / nombre', selector: '#s-profile h1, #s-profile h2, #s-profile h3' },
        { label: 'Etiquetas / campos', selector: '#s-profile label, #s-profile .mu' },
        { label: 'Botones', selector: '#s-profile .btn' }
      ]
    },
    {
      id: 'admin',
      label: 'Admin',
      items: [
        { label: 'Pestañas superiores', selector: '#s-admin .tabs button' },
        { label: 'Títulos / tags de panel', selector: '#s-admin h2, #s-admin h3, #s-admin .tag' },
        { label: 'Textos / filas', selector: '#s-admin .mu, #s-admin .adm-row' },
        { label: 'Botones de admin', selector: '#s-admin .btn' }
      ]
    },
    {
      id: 'acceso',
      label: 'Acceso',
      items: [
        { label: 'Título', selector: '#auth h1' },
        { label: 'Botones', selector: '#auth .btn' }
      ]
    },
    {
      id: 'menu',
      label: 'Menú',
      items: [{ label: 'Botones del menú', selector: '.sidebar nav button, nav button' }]
    },
    {
      id: 'general',
      label: 'General',
      items: [
        { label: 'Todos los botones (.btn)', selector: '.btn' },
        { label: 'Todas las etiquetas (.tag)', selector: '.tag' }
      ]
    }
  ];

  const FONTS = [
    { label: 'Actual', value: '' },
    { label: 'Rajdhani', value: "'Rajdhani', system-ui, sans-serif" },
    { label: 'Orbitron', value: "'Orbitron', system-ui, sans-serif" },
    { label: 'Sistema', value: 'system-ui, -apple-system, sans-serif' }
  ];

  let isStudioActive = false;
  let editTouchMode = false;
  let navPauseMode = false;
  let drawerMinimized = false;
  let hoveredEl = null;
  let pickedEl = null;
  let applyToGroup = true;
  let showAdvancedSelector = false;
  let activeSectionId = SECTIONS[0].id;
  let activeSelector = SECTIONS[0].items[0].selector;
  let lastSyncStatus = 'Pendiente';
  let isRenderingHost = false;
  let adminObserver = null;
  let cachedSessionEmail = '';

  let fabDragging = false;
  let fabMoved = false;
  let fabStartX = 0;
  let fabStartY = 0;
  let fabOrigLeft = null;
  let fabOrigTop = null;

  function getSupabaseClient() {
    const candidates = [
      window.sb,
      window.supabaseClient,
      window.supabase && typeof window.supabase.from === 'function' ? window.supabase : null,
      window.supabase && window.supabase.client,
      window.supabase && window.supabase.db,
      typeof sb !== 'undefined' ? sb : null
    ];
    for (const c of candidates) {
      if (c && typeof c.from === 'function') return c;
    }
    return null;
  }

  function getAuthHelper() {
    const db = getSupabaseClient();
    if (db && db.auth) return db.auth;
    if (window.supabase && window.supabase.auth) return window.supabase.auth;
    return null;
  }

  async function refreshSessionEmail() {
    const auth = getAuthHelper();
    if (!auth) return;
    try {
      if (typeof auth.getSession === 'function') {
        const { data } = await auth.getSession();
        cachedSessionEmail = data?.session?.user?.email || '';
      } else if (auth.session && auth.session.user && auth.session.user.email) {
        cachedSessionEmail = auth.session.user.email;
      }
    } catch {}
  }

  const isAdminNow = () => {
    const s = window.S || window.APP_STATE || null;
    if (s && (s.isAdmin || s.admin || s.role === 'admin' || s.profile?.is_admin || s.profile?.role === 'admin')) {
      return true;
    }
    const auth = getAuthHelper();
    const email = cachedSessionEmail || auth?.session?.user?.email || window.currentUserEmail || '';
    if (email && typeof window.isAdminEmail === 'function' && window.isAdminEmail(email)) {
      return true;
    }
    const adminScreen = document.getElementById('s-admin');
    if (adminScreen && (adminScreen.classList.contains('on') || adminScreen.offsetParent !== null)) {
      return true;
    }
    if (document.querySelector('[data-atab="studio"]')) {
      return true;
    }
    return false;
  };

  const escLocal = v =>
    typeof window.esc === 'function'
      ? window.esc(v)
      : String(v ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');

  const notify = msg => {
    if (typeof window.toast === 'function') window.toast(msg);
    else console.log('[theme-studio]', msg);
  };

  function loadMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveMapLocal(map) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  }

  function loadFabPos() {
    try {
      const p = JSON.parse(localStorage.getItem(FAB_POS_KEY) || 'null');
      return p && typeof p.left === 'number' && typeof p.top === 'number' ? p : null;
    } catch {
      return null;
    }
  }

  function saveFabPos(left, top) {
    localStorage.setItem(FAB_POS_KEY, JSON.stringify({ left, top }));
  }

  function clampFabPos(left, top, fab) {
    const w = fab.offsetWidth || 50;
    const h = fab.offsetHeight || 50;
    const maxL = Math.max(8, window.innerWidth - w - 8);
    const maxT = Math.max(8, window.innerHeight - h - 8);
    return {
      left: Math.min(Math.max(8, left), maxL),
      top: Math.min(Math.max(8, top), maxT)
    };
  }

  function buildCssFromMap(map) {
    return Object.entries(map)
      .filter(([sel, cfg]) => sel && cfg)
      .map(([sel, cfg]) => {
        const d = [];
        if (cfg.fontFamily) d.push(`font-family:${cfg.fontFamily} !important`);
        if (cfg.fontSize) d.push(`font-size:${Number(cfg.fontSize)}px !important`);
        if (cfg.fontWeight) d.push(`font-weight:${cfg.fontWeight} !important`);
        if (cfg.color) d.push(`color:${cfg.color} !important`);
        if (cfg.bg) d.push(`background:${cfg.bg} !important`);
        if (cfg.radius) d.push(`border-radius:${cfg.radius} !important`);
        if (cfg.padding) d.push(`padding:${cfg.padding} !important`);
        if (cfg.align) d.push(`text-align:${cfg.align} !important`);
        if (cfg.whiteSpace) d.push(`white-space:${cfg.whiteSpace} !important`);
        return d.length ? `${sel}{${d.join(';')}}` : '';
      })
      .filter(Boolean)
      .join('\n');
  }

  function applyThemeStudio() {
    const map = loadMap();
    let el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_ID;
      document.head.appendChild(el);
    }
    el.textContent = buildCssFromMap(map);
  }

  async function syncSaveRemote(map) {
    const client = getSupabaseClient();
    if (!client) {
      lastSyncStatus = 'Solo en este dispositivo (sin DB)';
      notify('Guardado en este dispositivo');
      return;
    }
    const { error } = await client
      .from('site_theme_studio')
      .upsert({ id: REMOTE_ROW_ID, targets: map, updated_at: new Date().toISOString() }, { onConflict: 'id' });

    if (error) {
      const isRls = error.status === 403 || error.code === '42501';
      lastSyncStatus = isRls ? 'Sin permiso para guardar (RLS)' : `Error: ${error.message}`;
      notify(lastSyncStatus);
      return;
    }
    lastSyncStatus = `Sincronizado · ${new Date().toLocaleTimeString()}`;
    notify('Guardado y sincronizado');
  }

  async function syncLoadRemote() {
    const client = getSupabaseClient();
    if (!client) {
      lastSyncStatus = 'Solo local (sin DB)';
      return;
    }
    const { data, error } = await client
      .from('site_theme_studio')
      .select('targets, updated_at')
      .eq('id', REMOTE_ROW_ID)
      .maybeSingle();

    if (error) {
      const isRls = error.status === 403 || error.code === '42501';
      lastSyncStatus = isRls ? 'Sin permiso de lectura (RLS)' : `Error: ${error.message}`;
      return;
    }
    if (!data || !data.targets || typeof data.targets !== 'object') {
      lastSyncStatus = 'Sin datos en nube';
      return;
    }
    saveMapLocal(data.targets);
    applyThemeStudio();
    lastSyncStatus = `Sincronizado · ${data.updated_at ? new Date(data.updated_at).toLocaleTimeString() : 'ok'}`;
    if (isStudioActive) renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
  }

  function cssEscapeIdent(s) {
    return String(s).replace(/([^\w-])/g, '\\$1');
  }

  function buildSelectorForElement(el, groupMode = false) {
    if (!el || el.nodeType !== 1) return '';
    const tag = el.tagName.toLowerCase();
    const cls = Array.from(el.classList || []).filter(c => !c.startsWith('nl-') && c !== 'on' && c !== 'active');

    if (groupMode) {
      if (cls.includes('btn')) return '.btn';
      if (cls.includes('tag')) return '.tag';
      if (cls.includes('mu')) return '.mu';
      if (cls.includes('cat-meta')) return '.cat-meta';
      if (cls.length) return `.${cssEscapeIdent(cls[0])}`;
      const screen = el.closest('[id^="s-"]');
      return screen ? `#${cssEscapeIdent(screen.id)} ${tag}` : tag;
    }

    if (el.id) return `#${cssEscapeIdent(el.id)}`;
    const parts = [];
    let cur = el;
    let depth = 0;
    while (cur && cur.nodeType === 1 && depth < 4) {
      let p = cur.tagName.toLowerCase();
      const c = Array.from(cur.classList || []).filter(x => !x.startsWith('nl-') && x !== 'on').slice(0, 2);
      if (c.length) p += '.' + c.map(cssEscapeIdent).join('.');
      const par = cur.parentElement;
      if (par) {
        const sibs = Array.from(par.children).filter(x => x.tagName === cur.tagName);
        if (sibs.length > 1) p += `:nth-of-type(${sibs.indexOf(cur) + 1})`;
      }
      parts.unshift(p);
      if (cur.id) break;
      cur = par;
      depth++;
    }
    return parts.join(' > ');
  }

  function rgbToHex(rgb) {
    const m = String(rgb || '').match(/\d+/g);
    if (!m || m.length < 3) return '#e9e5ff';
    return '#' + m.slice(0, 3).map(n => Number(n).toString(16).padStart(2, '0')).join('');
  }

  function getComputedDefaults(selector) {
    const el = document.querySelector(selector);
    if (!el) {
      return { fontSize: 16, fontWeight: '', color: '#e9e5ff', bg: '', radius: '', padding: '', align: '', whiteSpace: 'normal', fontFamily: '' };
    }
    const cs = getComputedStyle(el);
    return {
      fontSize: Math.round(parseFloat(cs.fontSize) || 16),
      fontWeight: '',
      color: rgbToHex(cs.color),
      bg: '',
      radius: '',
      padding: '',
      align: '',
      whiteSpace: cs.whiteSpace === 'nowrap' ? 'nowrap' : 'normal',
      fontFamily: ''
    };
  }

  function ensureFab() {
    let fab = document.getElementById(FAB_ID);
    if (!isAdminNow()) {
      if (fab) fab.style.display = 'none';
      return;
    }
    if (!fab) {
      fab = document.createElement('button');
      fab.id = FAB_ID;
      fab.type = 'button';
      fab.setAttribute('aria-label', 'Editar estética');
      fab.style.cssText =
        'position:fixed;z-index:2147483645;width:50px;height:50px;border-radius:999px;' +
        'border:1px solid #c084fc;background:#1b1333;color:#fff;font-size:20px;line-height:1;' +
        'display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.6);user-select:none;';

      const saved = loadFabPos();
      const initLeft = saved ? saved.left : window.innerWidth - 66;
      const initTop = saved ? saved.top : window.innerHeight - 150;
      const clamped = clampFabPos(initLeft, initTop, fab);
      fab.style.left = `${clamped.left}px`;
      fab.style.top = `${clamped.top}px`;

      fab.addEventListener('pointerdown', e => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        const rect = fab.getBoundingClientRect();
        fabDragging = true;
        fabMoved = false;
        fabStartX = e.clientX;
        fabStartY = e.clientY;
        fabOrigLeft = rect.left;
        fabOrigTop = rect.top;
        fab.style.cursor = 'grabbing';
        fab.setPointerCapture?.(e.pointerId);
      });

      fab.addEventListener('pointermove', e => {
        if (!fabDragging) return;
        const dx = e.clientX - fabStartX;
        const dy = e.clientY - fabStartY;
        if (Math.hypot(dx, dy) > 8) fabMoved = true;
        if (!fabMoved) return;
        const pos = clampFabPos(fabOrigLeft + dx, fabOrigTop + dy, fab);
        fab.style.left = `${pos.left}px`;
        fab.style.top = `${pos.top}px`;
      });

      const endDrag = e => {
        if (!fabDragging) return;
        fabDragging = false;
        fab.style.cursor = 'grab';
        fab.releasePointerCapture?.(e.pointerId);
        if (fabMoved) {
          const rect = fab.getBoundingClientRect();
          saveFabPos(rect.left, rect.top);
        }
      };

      fab.addEventListener('pointerup', endDrag);
      fab.addEventListener('pointercancel', endDrag);

      document.body.appendChild(fab);
    }

    fab.style.display = 'flex';
    fab.textContent = editTouchMode ? '✕' : '✎';
    fab.title = editTouchMode ? 'Salir de edición (arrastra para mover)' : 'Editar estética (arrastra para mover)';
    fab.style.background = editTouchMode ? '#7e22ce' : '#1b1333';
  }

  function renderBanner() {
    let banner = document.getElementById(BANNER_ID);
    if (!banner) {
      banner = document.createElement('div');
      banner.id = BANNER_ID;
      banner.style.cssText =
        'position:fixed;left:12px;right:12px;top:12px;z-index:2147483646;background:#1b1333;color:#fff;' +
        'border:1px solid #a855f7;padding:10px 12px;border-radius:12px;display:flex;gap:8px;' +
        'align-items:center;justify-content:space-between;font-family:system-ui,sans-serif;';
      document.body.appendChild(banner);
    }
    const text = navPauseMode
      ? 'Navegación libre: entra a Inicio, Catálogo, Rangos o Perfil'
      : 'Toca cualquier botón, texto o formulario para editarlo';
    banner.innerHTML =
      `<span>${text}</span>` +
      '<div style="display:flex;gap:6px;">' +
      `<button type="button" class="btn sm" id="nlBannerNav">${navPauseMode ? 'VOLVER A EDITAR' : 'NAVEGAR'}</button>` +
      '<button type="button" class="btn sm bad" id="nlBannerExit">SALIR</button>' +
      '</div>';
    banner.style.display = 'flex';
  }

  function setTouchEditMode(active) {
    editTouchMode = active;
    if (!active) {
      navPauseMode = false;
      drawerMinimized = false;
    }
    const banner = document.getElementById(BANNER_ID);
    if (active) {
      renderBanner();
    } else {
      if (hoveredEl) {
        hoveredEl.style.outline = '';
        hoveredEl = null;
      }
      if (pickedEl) {
        pickedEl.style.outline = '';
        pickedEl = null;
      }
      if (banner) banner.style.display = 'none';
      const drw = document.getElementById(DRAWER_ID);
      if (drw) drw.style.display = 'none';
    }
    ensureFab();
  }

  function readDrawerValues() {
    return {
      fontFamily: document.getElementById('nlDrwFont')?.value || '',
      fontSize: Number(document.getElementById('nlDrwSize')?.value || 16),
      fontWeight: document.getElementById('nlDrwWeight')?.value || '',
      color: document.getElementById('nlDrwColor')?.value || '',
      bg: (document.getElementById('nlDrwBg')?.value || '').trim(),
      radius: (document.getElementById('nlDrwRadius')?.value || '').trim(),
      padding: (document.getElementById('nlDrwPadding')?.value || '').trim(),
      align: document.getElementById('nlDrwAlign')?.value || '',
      whiteSpace: document.getElementById('nlDrwWrap')?.value || 'normal'
    };
  }

  function applyLivePreviewFromDrawer() {
    if (!activeSelector) return;
    const map = loadMap();
    map[activeSelector] = readDrawerValues();
    saveMapLocal(map);
    applyThemeStudio();
  }

  function renderDrawerBody(el, txtPreview, cur) {
    const drawer = document.getElementById(DRAWER_ID);
    if (!drawer) return;

    if (drawerMinimized) {
      drawer.style.cssText =
        'position:fixed;left:10px;right:74px;bottom:14px;z-index:2147483647;' +
        'background:#140f26;color:#f3efff;border:1px solid #a855f7;border-radius:999px;padding:8px 12px;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.7);font-family:system-ui,sans-serif;display:flex;' +
        'align-items:center;justify-content:space-between;gap:8px;';
      drawer.innerHTML = `
        <div style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          <strong style="color:#c084fc;">EDITANDO:</strong> ${escLocal(activeSelector)}
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="btn sm ok" id="nlDrwToggleMin">ABRIR</button>
          <button type="button" class="btn sm ok" id="nlDrwSave">GUARDAR</button>
        </div>
      `;
      return;
    }

    drawer.style.cssText =
      'position:fixed;left:10px;right:10px;bottom:74px;z-index:2147483647;max-height:62vh;overflow:auto;' +
      'background:#140f26;color:#f3efff;border:1px solid #a855f7;border-radius:14px;padding:14px;' +
      'box-shadow:0 12px 32px rgba(0,0,0,.75);font-family:system-ui,sans-serif;display:block;';

    drawer.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
        <div style="min-width:0;">
          <div style="font-size:11px;color:#c084fc;font-weight:700;">EDITANDO ELEMENTO</div>
          <div style="font-size:13px;opacity:.95;">${escLocal(txtPreview || el?.tagName?.toLowerCase() || '')}</div>
          <div id="nlDrwSelLabel" style="font-size:11px;opacity:.7;word-break:break-all;">${escLocal(activeSelector)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="btn sm" id="nlDrwToggleMin">VER PÁGINA</button>
          <button type="button" class="btn sm bad" id="nlDrwClose">CERRAR</button>
        </div>
      </div>
      <label style="display:flex;gap:8px;align-items:center;font-size:13px;margin-bottom:10px;">
        <input type="checkbox" id="nlDrwGroup" ${applyToGroup ? 'checked' : ''}>
        Aplicar a todos los iguales
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <label style="font-size:12px;">Fuente
          <select id="nlDrwFont">
            ${FONTS.map(f => `<option value="${escLocal(f.value)}" ${cur.fontFamily === f.value ? 'selected' : ''}>${f.label}</option>`).join('')}
          </select>
        </label>
        <label style="font-size:12px;">Tamaño (px)
          <input id="nlDrwSize" type="number" min="9" max="72" value="${Number(cur.fontSize || 16)}">
        </label>
        <label style="font-size:12px;">Grosor
          <select id="nlDrwWeight">
            <option value="" ${!cur.fontWeight ? 'selected' : ''}>Normal</option>
            <option value="600" ${cur.fontWeight === '600' ? 'selected' : ''}>Semi</option>
            <option value="700" ${cur.fontWeight === '700' ? 'selected' : ''}>Bold</option>
          </select>
        </label>
        <label style="font-size:12px;">Color texto
          <input id="nlDrwColor" type="color" value="${cur.color || '#e9e5ff'}">
        </label>
        <label style="font-size:12px;">Fondo
          <input id="nlDrwBg" placeholder="ej. #2a184b" value="${escLocal(cur.bg || '')}">
        </label>
        <label style="font-size:12px;">Bordes
          <input id="nlDrwRadius" placeholder="ej. 12px" value="${escLocal(cur.radius || '')}">
        </label>
        <label style="font-size:12px;">Padding
          <input id="nlDrwPadding" placeholder="ej. 8px 14px" value="${escLocal(cur.padding || '')}">
        </label>
        <label style="font-size:12px;">Alineación
          <select id="nlDrwAlign">
            <option value="" ${!cur.align ? 'selected' : ''}>Actual</option>
            <option value="left" ${cur.align === 'left' ? 'selected' : ''}>Izquierda</option>
            <option value="center" ${cur.align === 'center' ? 'selected' : ''}>Centro</option>
            <option value="right" ${cur.align === 'right' ? 'selected' : ''}>Derecha</option>
          </select>
        </label>
        <label style="font-size:12px;grid-column:1/-1;">Líneas
          <select id="nlDrwWrap">
            <option value="normal" ${cur.whiteSpace !== 'nowrap' ? 'selected' : ''}>Varias líneas</option>
            <option value="nowrap" ${cur.whiteSpace === 'nowrap' ? 'selected' : ''}>1 sola línea</option>
          </select>
        </label>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
        <button type="button" class="btn sm ok" id="nlDrwSave">GUARDAR</button>
        <button type="button" class="btn sm bad" id="nlDrwReset">QUITAR ESTILO</button>
      </div>
    `;
  }

  function openDrawerForElement(el) {
    try {
      if (!el) return;
      if (pickedEl && pickedEl !== el) pickedEl.style.outline = '';
      pickedEl = el;
      pickedEl.style.outline = '2px solid #22e6ff';
      drawerMinimized = false;
      activeSelector = buildSelectorForElement(el, applyToGroup) || el.tagName.toLowerCase();

      const map = loadMap();
      const cur = { ...getComputedDefaults(activeSelector), ...(map[activeSelector] || {}) };
      const txtPreview = (el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 45);

      let drawer = document.getElementById(DRAWER_ID);
      if (!drawer) {
        drawer = document.createElement('div');
        drawer.id = DRAWER_ID;
        document.body.appendChild(drawer);
      }

      renderDrawerBody(el, txtPreview, cur);
    } catch (err) {
      notify('Error al abrir editor: ' + (err?.message || err));
    }
  }

  async function saveDrawerStyle() {
    if (!activeSelector) return;
    const map = loadMap();
    map[activeSelector] = readDrawerValues();
    saveMapLocal(map);
    applyThemeStudio();
    await syncSaveRemote(map);
    if (isStudioActive) renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
  }

  function renderStudioPanel(container, selOverride = '') {
    if (!container) return;
    const map = loadMap();
    const section = SECTIONS.find(s => s.id === activeSectionId) || SECTIONS[0];
    const inSection = section.items.some(i => i.selector === selOverride);
    activeSelector = selOverride || (inSection ? selOverride : activeSelector) || section.items[0].selector;
    const cur = { ...getComputedDefaults(activeSelector), ...(map[activeSelector] || {}) };

    const savedListHtml = Object.keys(map).length
      ? Object.entries(map)
          .map(
            ([sel, cfg]) => `
          <div class="adm-row">
            <div>
              <strong>${escLocal(sel)}</strong>
              <div class="mu">${cfg.fontSize ? `${cfg.fontSize}px` : 'auto'} · ${cfg.align || 'auto'} · ${cfg.whiteSpace === 'nowrap' ? '1 línea' : 'normal'}</div>
            </div>
            <div class="adm-acts">
              <button type="button" class="btn sm" data-studio-pick="${escLocal(sel)}">EDITAR</button>
              <button type="button" class="btn sm bad" data-studio-del="${escLocal(sel)}">QUITAR</button>
            </div>
          </div>
        `
          )
          .join('')
      : `<p class="mu">Sin cambios guardados.</p>`;

    isRenderingHost = true;
    container.innerHTML = `
      <div class="panel" style="margin-bottom:12px;">
        <div class="tag">ESTUDIO · ${escLocal(lastSyncStatus)}</div>
        <div class="adm-acts" style="margin-bottom:10px;flex-wrap:wrap;">
          <button type="button" class="btn sm ok" id="stStartTouchEdit">EDITAR TOCANDO</button>
        </div>
        <form id="studioElementForm">
          <label>Sección
            <select id="stSection">
              ${SECTIONS.map(s => `<option value="${s.id}" ${s.id === section.id ? 'selected' : ''}>${escLocal(s.label)}</option>`).join('')}
            </select>
          </label>
          <label>Elemento rápido
            <select id="stItem">
              ${section.items.map(it => `<option value="${escLocal(it.selector)}" ${it.selector === activeSelector ? 'selected' : ''}>${escLocal(it.label)}</option>`).join('')}
            </select>
          </label>
          <label>Selector CSS
            <input id="stSelector" value="${escLocal(activeSelector)}" ${showAdvancedSelector ? '' : 'readonly'}>
          </label>
          <label>Tipografía
            <select id="stFont">
              ${FONTS.map(f => `<option value="${escLocal(f.value)}" ${cur.fontFamily === f.value ? 'selected' : ''}>${f.label}</option>`).join('')}
            </select>
          </label>
          <label>Tamaño (px)
            <input id="stSize" type="number" min="9" max="72" value="${Number(cur.fontSize || 16)}">
          </label>
          <label>Grosor
            <select id="stWeight">
              <option value="" ${!cur.fontWeight ? 'selected' : ''}>Normal</option>
              <option value="600" ${cur.fontWeight === '600' ? 'selected' : ''}>Semi</option>
              <option value="700" ${cur.fontWeight === '700' ? 'selected' : ''}>Bold</option>
            </select>
          </label>
          <label>Color texto
            <input id="stColor" type="color" value="${cur.color || '#e9e5ff'}">
          </label>
          <label>Fondo
            <input id="stBg" placeholder="Vacío = sin tocar" value="${escLocal(cur.bg || '')}">
          </label>
          <label>Bordes (radius)
            <input id="stRadius" placeholder="ej. 12px" value="${escLocal(cur.radius || '')}">
          </label>
          <label>Padding
            <input id="stPadding" placeholder="ej. 8px 14px" value="${escLocal(cur.padding || '')}">
          </label>
          <label>Alineación
            <select id="stAlign">
              <option value="" ${!cur.align ? 'selected' : ''}>Actual</option>
              <option value="left" ${cur.align === 'left' ? 'selected' : ''}>Izquierda</option>
              <option value="center" ${cur.align === 'center' ? 'selected' : ''}>Centro</option>
              <option value="right" ${cur.align === 'right' ? 'selected' : ''}>Derecha</option>
            </select>
          </label>
          <label>Líneas
            <select id="stWrap">
              <option value="normal" ${cur.whiteSpace !== 'nowrap' ? 'selected' : ''}>Varias líneas</option>
              <option value="nowrap" ${cur.whiteSpace === 'nowrap' ? 'selected' : ''}>Una sola línea</option>
            </select>
          </label>
          <div class="adm-acts" style="margin-top:12px;flex-wrap:wrap;">
            <button type="submit" class="btn sm ok">GUARDAR</button>
            <button type="button" class="btn sm" id="stToggleAdv">${showAdvancedSelector ? 'BLOQUEAR CSS' : 'EDITAR CSS'}</button>
            <button type="button" class="btn sm bad" id="stClearAll">BORRAR TODO</button>
          </div>
        </form>
      </div>
      <div class="panel">
        <div class="tag">GUARDADOS</div>
        ${savedListHtml}
      </div>
    `;
    queueMicrotask(() => {
      isRenderingHost = false;
    });
  }

  function attachAdminObserver() {
    const adminEl = document.getElementById('s-admin');
    if (!adminEl || adminObserver) return;
    adminObserver = new MutationObserver(() => {
      if (isRenderingHost) return;
      syncAdminUi();
    });
    adminObserver.observe(adminEl, { childList: true, subtree: false });
  }

  function syncAdminUi() {
    ensureFab();
    attachAdminObserver();
    const host = document.getElementById('s-admin');
    if (!host) return;
    const tabs = host.querySelector('.tabs');
    if (!tabs) return;

    let studioBtn = tabs.querySelector('[data-atab="studio"]');
    if (!studioBtn) {
      studioBtn = document.createElement('button');
      studioBtn.type = 'button';
      studioBtn.dataset.atab = 'studio';
      studioBtn.textContent = 'ELEMENTOS';
      tabs.appendChild(studioBtn);
    }

    const activeKey = isStudioActive ? 'studio' : window.S?.adminTab || 'access';
    tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.atab === activeKey));

    let panel = document.getElementById(HOST_ID);
    if (isStudioActive) {
      Array.from(host.children).forEach(ch => {
        if (ch !== tabs && ch.id !== HOST_ID) ch.style.display = 'none';
      });
      if (!panel) {
        panel = document.createElement('div');
        panel.id = HOST_ID;
        host.appendChild(panel);
      }
      panel.style.display = '';
      if (!panel.innerHTML.trim()) renderStudioPanel(panel, activeSelector);
    } else if (panel) {
      panel.style.display = 'none';
      Array.from(host.children).forEach(ch => {
        if (ch !== tabs && ch.id !== HOST_ID) ch.style.display = '';
      });
    }
  }

  document.addEventListener(
    'mouseover',
    e => {
      if (!editTouchMode || navPauseMode) return;
      if (e.target.closest(`#${DRAWER_ID}, #${FAB_ID}, #${BANNER_ID}`)) return;
      const target =
        e.target.closest('button, [role="button"], input[type="submit"], a, h1, h2, h3, p, span, label, .tag, .mu, .cat-card, .panel') ||
        e.target;
      if (!target) return;
      if (hoveredEl && hoveredEl !== target && hoveredEl !== pickedEl) hoveredEl.style.outline = '';
      hoveredEl = target;
      if (hoveredEl !== pickedEl) hoveredEl.style.outline = '2px dashed #c084fc';
    },
    true
  );

  document.addEventListener(
    'click',
    async e => {
      if (e.target.closest(`#${DRAWER_ID}, #${FAB_ID}, #${BANNER_ID}`)) {
        if (e.target.closest(`#${FAB_ID}`)) {
          e.preventDefault();
          e.stopPropagation();
          if (fabMoved) {
            fabMoved = false;
            return;
          }
          setTouchEditMode(!editTouchMode);
          return;
        }
        if (e.target.closest('#nlBannerNav')) {
          e.preventDefault();
          e.stopPropagation();
          navPauseMode = !navPauseMode;
          renderBanner();
          return;
        }
        if (e.target.closest('#nlBannerExit') || e.target.closest('#nlDrwClose')) {
          e.preventDefault();
          e.stopPropagation();
          setTouchEditMode(false);
          return;
        }
        if (e.target.closest('#nlDrwToggleMin')) {
          e.preventDefault();
          e.stopPropagation();
          drawerMinimized = !drawerMinimized;
          const map = loadMap();
          const cur = { ...getComputedDefaults(activeSelector), ...(map[activeSelector] || {}) };
          const txtPreview = (pickedEl?.textContent || pickedEl?.value || '').trim().replace(/\s+/g, ' ').slice(0, 45);
          renderDrawerBody(pickedEl, txtPreview, cur);
          return;
        }
        if (e.target.closest('#nlDrwSave')) {
          e.preventDefault();
          e.stopPropagation();
          await saveDrawerStyle();
          return;
        }
        if (e.target.closest('#nlDrwReset') && activeSelector) {
          e.preventDefault();
          e.stopPropagation();
          const map = loadMap();
          delete map[activeSelector];
          saveMapLocal(map);
          applyThemeStudio();
          await syncSaveRemote(map);
          if (isStudioActive) renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
          return;
        }
        return;
      }

      if (editTouchMode && !navPauseMode && isAdminNow()) {
        e.preventDefault();
        e.stopPropagation();
        const target =
          e.target.closest('button, [role="button"], input[type="submit"], a, h1, h2, h3, p, span, label, .tag, .mu, .cat-card, .panel') ||
          e.target;
        openDrawerForElement(target);
        return;
      }

      if (e.target.closest('input, select, textarea, label')) return;

      const tabBtn = e.target.closest('#s-admin .tabs button[data-atab]');
      if (tabBtn) {
        const key = tabBtn.dataset.atab;
        if (key === 'studio') {
          e.preventDefault();
          e.stopPropagation();
          isStudioActive = true;
          if (window.S) window.S.adminTab = 'studio';
          syncAdminUi();
          renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
          return;
        }
        isStudioActive = false;
        setTimeout(syncAdminUi, 40);
        return;
      }

      if (e.target.closest('#stStartTouchEdit')) {
        setTouchEditMode(true);
        return;
      }

      if (e.target.closest('#stToggleAdv')) {
        showAdvancedSelector = !showAdvancedSelector;
        renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
        return;
      }

      const pick = e.target.closest('[data-studio-pick]');
      if (pick) {
        activeSelector = pick.getAttribute('data-studio-pick') || activeSelector;
        renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
        return;
      }

      const del = e.target.closest('[data-studio-del]');
      if (del) {
        const sel = del.getAttribute('data-studio-del');
        const map = loadMap();
        delete map[sel];
        saveMapLocal(map);
        applyThemeStudio();
        await syncSaveRemote(map);
        renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
        return;
      }

      if (e.target.closest('#stClearAll')) {
        const empty = {};
        saveMapLocal(empty);
        applyThemeStudio();
        await syncSaveRemote(empty);
        renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
      }
    },
    true
  );

  document.addEventListener('input', e => {
    if (e.target.closest(`#${DRAWER_ID}`) && e.target.id !== 'nlDrwGroup') {
      applyLivePreviewFromDrawer();
    }
  });

  document.addEventListener('change', e => {
    if (e.target.id === 'nlDrwGroup' && pickedEl) {
      applyToGroup = e.target.checked;
      activeSelector = buildSelectorForElement(pickedEl, applyToGroup);
      const lbl = document.getElementById('nlDrwSelLabel');
      if (lbl) lbl.textContent = activeSelector;
      applyLivePreviewFromDrawer();
      return;
    }
    if (e.target.closest(`#${DRAWER_ID}`) && e.target.id !== 'nlDrwGroup') {
      applyLivePreviewFromDrawer();
      return;
    }
    if (e.target.id === 'stSection') {
      activeSectionId = e.target.value;
      const sec = SECTIONS.find(s => s.id === activeSectionId) || SECTIONS[0];
      activeSelector = sec.items[0].selector;
      renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
    } else if (e.target.id === 'stItem') {
      activeSelector = e.target.value;
      renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
    }
  });

  document.addEventListener('submit', async e => {
    if (e.target.id !== 'studioElementForm') return;
    e.preventDefault();
    const selector = (document.getElementById('stSelector')?.value || '').trim();
    if (!selector) return;

    activeSelector = selector;
    const map = loadMap();
    map[selector] = {
      fontFamily: document.getElementById('stFont')?.value || '',
      fontSize: Number(document.getElementById('stSize')?.value || 16),
      fontWeight: document.getElementById('stWeight')?.value || '',
      color: document.getElementById('stColor')?.value || '',
      bg: (document.getElementById('stBg')?.value || '').trim(),
      radius: (document.getElementById('stRadius')?.value || '').trim(),
      padding: (document.getElementById('stPadding')?.value || '').trim(),
      align: document.getElementById('stAlign')?.value || '',
      whiteSpace: document.getElementById('stWrap')?.value || 'normal'
    };
    saveMapLocal(map);
    applyThemeStudio();
    await syncSaveRemote(map);
    renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
  });

  async function start() {
    applyThemeStudio();
    await refreshSessionEmail();
    syncAdminUi();
    await syncLoadRemote();
    setInterval(async () => {
      await refreshSessionEmail();
      syncAdminUi();
    }, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
