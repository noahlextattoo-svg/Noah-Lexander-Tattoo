(function () {
  const STORAGE_KEY = 'nl_theme_targets_v1';
  const STYLE_ID = 'nl-studio-overrides';
  const HOST_ID = 'nl-studio-host';
  const REMOTE_ROW_ID = 'default';

  const SECTIONS = [
    {
      id: 'principal',
      label: 'Página principal (escaparate)',
      items: [
        { label: 'Barra superior · Botones', selector: '.pub-bar .btn' },
        { label: 'Tag superior (PORTFOLIO & TIENDA)', selector: '#publicView .screens .tag' },
        { label: 'Título principal (GALERÍA DE PIEZAS)', selector: '#publicView .screens h2, #s-catalog-pub h2' },
        { label: 'Subtítulo / descripción', selector: '#publicView .screens .mu, #s-catalog-pub .mu' },
        { label: 'Botón ENCARGO A MEDIDA', selector: '#s-catalog-pub .cat-head-btn, [data-open-inquiry]' },
        { label: 'Tarjetas · Títulos', selector: '.cat-card h3' },
        { label: 'Tarjetas · Botones', selector: '.cat-card .btn' }
      ]
    },
    {
      id: 'inicio',
      label: 'Inicio (dentro de la app)',
      items: [
        { label: 'Encabezados de Inicio', selector: '#s-home h1, #s-home h2, #s-home h3' },
        { label: 'Textos secundarios de Inicio', selector: '#s-home .mu' },
        { label: 'Botones de Inicio', selector: '#s-home .btn' }
      ]
    },
    {
      id: 'catalogo',
      label: 'Catálogo (dentro de la app)',
      items: [
        { label: 'Títulos de sección', selector: '#s-catalog h2, #s-catalog h3' },
        { label: 'Filtros / categorías', selector: '[data-ccat]' },
        { label: 'Botones de piezas', selector: '#s-catalog .btn' }
      ]
    },
    {
      id: 'acceso',
      label: 'Acceso / Login',
      items: [
        { label: 'Título de acceso', selector: '#auth h1' },
        { label: 'Botón principal de acceso', selector: '#auth .btn' }
      ]
    },
    {
      id: 'menu',
      label: 'Menú y navegación',
      items: [
        { label: 'Botones del menú', selector: '.sidebar nav button, nav button' }
      ]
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
    { label: 'Rajdhani', value: "'Rajdhani', system-ui, sans-serif" },
    { label: 'Orbitron', value: "'Orbitron', system-ui, sans-serif" },
    { label: 'Sistema', value: 'system-ui, -apple-system, sans-serif' }
  ];

  let isStudioActive = false;
  let showAdvancedSelector = false;
  let activeSectionId = SECTIONS[0].id;
  let activeSelector = SECTIONS[0].items[0].selector;
  let isRenderingHost = false;

  const escLocal = v =>
    typeof window.esc === 'function'
      ? window.esc(v)
      : String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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

  async function syncSaveRemote(map) {
    if (!window.sb) return;
    try {
      const { error } = await window.sb
        .from('site_theme_studio')
        .upsert({ id: REMOTE_ROW_ID, targets: map, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      if (error) console.warn('theme-studio syncSaveRemote:', error.message);
    } catch (e) {
      console.warn('theme-studio syncSaveRemote exception:', e);
    }
  }

  async function syncLoadRemote() {
    if (!window.sb) return;
    try {
      const { data, error } = await window.sb
        .from('site_theme_studio')
        .select('targets')
        .eq('id', REMOTE_ROW_ID)
        .maybeSingle();
      if (error || !data || !data.targets || typeof data.targets !== 'object') return;
      saveMapLocal(data.targets);
      applyThemeStudio();
      const host = document.getElementById(HOST_ID);
      if (isStudioActive && host) renderStudioPanel(host, activeSelector);
    } catch (e) {
      console.warn('theme-studio syncLoadRemote exception:', e);
    }
  }

  function rgbToHex(rgb) {
    const m = String(rgb || '').match(/\d+/g);
    if (!m || m.length < 3) return '#a855f7';
    return '#' + m.slice(0, 3).map(n => Number(n).toString(16).padStart(2, '0')).join('');
  }

  function buildCssFromMap(map) {
    return Object.entries(map)
      .filter(([sel, cfg]) => sel && cfg)
      .map(([sel, cfg]) => {
        const decls = [];
        if (cfg.fontFamily) decls.push(`font-family:${cfg.fontFamily} !important`);
        if (cfg.fontSize) decls.push(`font-size:${Number(cfg.fontSize)}px !important`);
        if (cfg.color) decls.push(`color:${cfg.color} !important`);
        if (cfg.bg) decls.push(`background:${cfg.bg} !important`);
        if (cfg.whiteSpace) decls.push(`white-space:${cfg.whiteSpace} !important`);
        return decls.length ? `${sel}{${decls.join(';')}}` : '';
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

  function findLabelForSelector(selector) {
    for (const sec of SECTIONS) {
      const hit = sec.items.find(i => i.selector === selector);
      if (hit) return `${sec.label.split(' (')[0]} · ${hit.label}`;
    }
    return selector;
  }

  function getComputedDefaults(selector) {
    const el = document.querySelector(selector);
    if (!el) return { fontSize: 16, color: '#e9e5ff', bg: '', whiteSpace: 'normal', fontFamily: '' };
    const cs = getComputedStyle(el);
    return {
      fontSize: Math.round(parseFloat(cs.fontSize) || 16),
      color: rgbToHex(cs.color),
      bg: '',
      whiteSpace: cs.whiteSpace === 'nowrap' ? 'nowrap' : 'normal',
      fontFamily: ''
    };
  }

  function renderStudioPanel(container, selOverride = '') {
    if (!container) return;
    const map = loadMap();
    const section = SECTIONS.find(s => s.id === activeSectionId) || SECTIONS[0];
    activeSelector = selOverride || activeSelector || section.items[0].selector;
    const cur = { ...getComputedDefaults(activeSelector), ...(map[activeSelector] || {}) };

    const savedListHtml = Object.keys(map).length
      ? Object.entries(map).map(([sel, cfg]) => `
          <div class="adm-row">
            <div>
              <strong>${escLocal(findLabelForSelector(sel))}</strong>
              <div class="mu">${cfg.fontSize ? `${cfg.fontSize}px` : 'auto'} · ${cfg.whiteSpace === 'nowrap' ? '1 línea' : 'normal'}</div>
            </div>
            <div class="adm-acts">
              <button type="button" class="btn sm" data-studio-pick="${escLocal(sel)}">EDITAR</button>
              <button type="button" class="btn sm bad" data-studio-del="${escLocal(sel)}">QUITAR</button>
            </div>
          </div>
        `).join('')
      : `<p class="mu">Aún no hay cambios guardados.</p>`;

    isRenderingHost = true;
    container.innerHTML = `
      <div class="panel" style="margin-bottom:12px;">
        <div class="tag">ESTUDIO POR SECCIÓN</div>
        <form id="studioElementForm">
          <label>Sección
            <select id="stSection">
              ${SECTIONS.map(s => `<option value="${s.id}" ${s.id === section.id ? 'selected' : ''}>${escLocal(s.label)}</option>`).join('')}
            </select>
          </label>
          <label>Elemento de esa sección
            <select id="stItem">
              ${section.items.map(it => `<option value="${escLocal(it.selector)}" ${it.selector === activeSelector ? 'selected' : ''}>${escLocal(it.label)}</option>`).join('')}
            </select>
          </label>
          ${showAdvancedSelector ? `
            <label>Selector CSS (avanzado)
              <input id="stSelector" value="${escLocal(activeSelector)}">
            </label>
          ` : `<input id="stSelector" type="hidden" value="${escLocal(activeSelector)}">`}
          <label>Tipografía
            <select id="stFont">
              <option value="" ${!cur.fontFamily ? 'selected' : ''}>Mantener actual</option>
              ${FONTS.map(f => `<option value="${escLocal(f.value)}" ${cur.fontFamily === f.value ? 'selected' : ''}>${f.label}</option>`).join('')}
            </select>
          </label>
          <label>Tamaño de fuente (px)
            <input id="stSize" type="number" min="9" max="64" value="${Number(cur.fontSize || 16)}">
          </label>
          <label>Color de texto
            <input id="stColor" type="color" value="${cur.color || '#e9e5ff'}">
          </label>
          <label>Fondo (opcional)
            <input id="stBg" placeholder="Vacío = sin tocar" value="${escLocal(cur.bg || '')}">
          </label>
          <label>Ajuste de línea
            <select id="stWrap">
              <option value="normal" ${cur.whiteSpace !== 'nowrap' ? 'selected' : ''}>Normal (varias líneas)</option>
              <option value="nowrap" ${cur.whiteSpace === 'nowrap' ? 'selected' : ''}>Una sola línea</option>
            </select>
          </label>
          <div class="adm-acts" style="margin-top:12px;flex-wrap:wrap;">
            <button type="submit" class="btn sm ok">GUARDAR Y SINCRONIZAR</button>
            <button type="button" class="btn sm" id="stSyncPull">TRAER DE NUBE</button>
            <button type="button" class="btn sm" id="stToggleAdv">${showAdvancedSelector ? 'OCULTAR CSS' : 'MODO CSS'}</button>
            <button type="button" class="btn sm bad" id="stClearAll">BORRAR TODO</button>
          </div>
        </form>
      </div>
      <div class="panel">
        <div class="tag">CAMBIOS GUARDADOS</div>
        ${savedListHtml}
      </div>
    `;
    setTimeout(() => { isRenderingHost = false; }, 0);
  }

  function syncAdminUi() {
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

    const activeKey = isStudioActive ? 'studio' : (window.S?.adminTab || 'access');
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

  document.addEventListener('click', async e => {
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

    if (e.target.closest('#stToggleAdv')) {
      showAdvancedSelector = !showAdvancedSelector;
      renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
      return;
    }

    if (e.target.closest('#stSyncPull')) {
      await syncLoadRemote();
      if (typeof window.toast === 'function') window.toast('Sincronizado desde la nube');
      return;
    }

    const pick = e.target.closest('[data-studio-pick]');
    if (pick) {
      activeSelector = pick.getAttribute('data-studio-pick') || activeSelector;
      const foundSec = SECTIONS.find(s => s.items.some(i => i.selector === activeSelector));
      if (foundSec) activeSectionId = foundSec.id;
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
      if (typeof window.toast === 'function') window.toast('Cambio eliminado');
      return;
    }

    if (e.target.closest('#stClearAll')) {
      const empty = {};
      saveMapLocal(empty);
      applyThemeStudio();
      await syncSaveRemote(empty);
      renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
      if (typeof window.toast === 'function') window.toast('Estilos borrados');
    }
  }, true);

  document.addEventListener('change', e => {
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
      color: document.getElementById('stColor')?.value || '',
      bg: (document.getElementById('stBg')?.value || '').trim(),
      whiteSpace: document.getElementById('stWrap')?.value || 'normal'
    };
    saveMapLocal(map);
    applyThemeStudio();
    await syncSaveRemote(map);
    renderStudioPanel(document.getElementById(HOST_ID), activeSelector);
    if (typeof window.toast === 'function') window.toast('Guardado y sincronizado');
  });

  const bodyObserver = new MutationObserver(() => {
    if (isRenderingHost) return;
    syncAdminUi();
  });

  async function start() {
    applyThemeStudio();
    syncAdminUi();
    await syncLoadRemote();
    if (document.body) {
      bodyObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
