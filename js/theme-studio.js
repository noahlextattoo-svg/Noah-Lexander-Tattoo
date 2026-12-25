(function () {
  const STORAGE_KEY = 'nl_theme_targets_v1';
  const STYLE_ID = 'nl-studio-overrides';

  const PRESET_TARGETS = [
    { id: 'pub_tag', label: 'Tag catálogo (PORTFOLIO & TIENDA)', selector: '#publicView .screens .tag' },
    { id: 'pub_h2', label: 'Título catálogo (GALERÍA DE PIEZAS)', selector: '#publicView .screens h2, #s-catalog-pub h2' },
    { id: 'pub_mu', label: 'Subtítulo catálogo (.mu)', selector: '#publicView .screens .mu, #s-catalog-pub .mu' },
    { id: 'encargo_btn', label: 'Botón ENCARGO A MEDIDA', selector: '#s-catalog-pub .cat-head-btn, [data-open-inquiry]' },
    { id: 'pub_bar_btn', label: 'Botones barra superior pública', selector: '.pub-bar .btn' },
    { id: 'card_title', label: 'Títulos de tarjetas del catálogo', selector: '.cat-card h3' },
    { id: 'card_btn', label: 'Botones de tarjetas del catálogo', selector: '.cat-card .btn' },
    { id: 'auth_h1', label: 'Título acceso (SISTEMA DE CAZADORES)', selector: '#auth h1' },
    { id: 'nav_btn', label: 'Botones menú lateral / inferior', selector: '.sidebar nav button' },
    { id: 'all_btn', label: 'Todos los botones (.btn)', selector: '.btn' }
  ];

  const FONTS = [
    { label: 'Rajdhani', value: "'Rajdhani', system-ui, sans-serif" },
    { label: 'Orbitron', value: "'Orbitron', system-ui, sans-serif" },
    { label: 'Sistema', value: 'system-ui, -apple-system, sans-serif' }
  ];

  function loadMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveMap(map) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  }

  function rgbToHex(rgb) {
    const m = String(rgb || '').match(/\d+/g);
    if (!m || m.length < 3) return '#a855f7';
    return '#' + m.slice(0, 3).map(n => Number(n).toString(16).padStart(2, '0')).join('');
  }

  function buildCssFromMap(map) {
    const rules = [];
    Object.entries(map).forEach(([selector, cfg]) => {
      if (!selector || !cfg) return;
      const decls = [];
      if (cfg.fontFamily) decls.push(`font-family:${cfg.fontFamily} !important`);
      if (cfg.fontSize) decls.push(`font-size:${Number(cfg.fontSize)}px !important`);
      if (cfg.color) decls.push(`color:${cfg.color} !important`);
      if (cfg.bg) decls.push(`background:${cfg.bg} !important`);
      if (cfg.align) decls.push(`text-align:${cfg.align} !important`);
      if (cfg.whiteSpace) decls.push(`white-space:${cfg.whiteSpace} !important`);
      if (decls.length) {
        rules.push(`${selector}{${decls.join(';')}}`);
      }
    });
    return rules.join('\n');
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

  function detectPageSelectors() {
    const found = [];
    const seen = new Set(PRESET_TARGETS.map(p => p.selector));
    const candidates = document.querySelectorAll('h1, h2, h3, .tag, button, .btn, .mu');
    candidates.forEach((node, idx) => {
      if (node.closest('#s-admin')) return;
      const txt = (node.textContent || '').trim().replace(/\s+/g, ' ');
      if (!txt) return;
      let sel = '';
      if (node.id) sel = `#${node.id}`;
      else if (node.classList.length) {
        const cls = Array.from(node.classList).slice(0, 2).join('.');
        sel = `${node.tagName.toLowerCase()}.${cls}`;
      }
      if (!sel || seen.has(sel) || found.length >= 25) return;
      seen.add(sel);
      found.push({
        id: `auto_${idx}`,
        label: `[Auto] ${txt.slice(0, 32)} (${sel})`,
        selector: sel
      });
    });
    return [...PRESET_TARGETS, ...found];
  }

  function getComputedDefaults(selector) {
    const el = document.querySelector(selector);
    if (!el) {
      return { fontSize: 16, color: '#e9e5ff', bg: '', align: '', whiteSpace: 'normal', fontFamily: '' };
    }
    const cs = getComputedStyle(el);
    return {
      fontSize: Math.round(parseFloat(cs.fontSize) || 16),
      color: rgbToHex(cs.color),
      bg: '',
      align: cs.textAlign || '',
      whiteSpace: cs.whiteSpace === 'nowrap' ? 'nowrap' : 'normal',
      fontFamily: ''
    };
  }

  function renderStudioPanel(container, currentSelector = '') {
    if (!container) return;
    const targets = detectPageSelectors();
    const map = loadMap();
    const activeSelector = currentSelector || targets[0].selector;
    const saved = map[activeSelector] || {};
    const comp = getComputedDefaults(activeSelector);
    const cur = { ...comp, ...saved };

    const savedListHtml = Object.keys(map).length
      ? Object.entries(map).map(([sel, cfg]) => `
          <div class="adm-row">
            <div>
              <strong>${window.esc ? window.esc(sel) : sel}</strong>
              <div class="mu">${cfg.fontSize ? `${cfg.fontSize}px` : 'auto'} · ${cfg.whiteSpace || 'normal'}</div>
            </div>
            <div class="adm-acts">
              <button type="button" class="btn sm" data-studio-pick="${window.esc ? window.esc(sel) : sel}">EDITAR</button>
              <button type="button" class="btn sm bad" data-studio-del="${window.esc ? window.esc(sel) : sel}">QUITAR</button>
            </div>
          </div>
        `).join('')
      : `<p class="mu">Aún no hay elementos personalizados.</p>`;

    container.innerHTML = `
      <div class="panel" style="margin-bottom:12px;">
        <div class="tag">ESTUDIO POR ELEMENTO</div>
        <form id="studioElementForm">
          <label>Elemento predefinido o detectado
            <select id="stPreset">
              ${targets.map(t => `<option value="${window.esc ? window.esc(t.selector) : t.selector}" ${t.selector === activeSelector ? 'selected' : ''}>${window.esc ? window.esc(t.label) : t.label}</option>`).join('')}
            </select>
          </label>
          <label>Selector CSS exacto (editable)
            <input id="stSelector" value="${window.esc ? window.esc(activeSelector) : activeSelector}">
          </label>
          <label>Tipografía
            <select id="stFont">
              <option value="" ${!cur.fontFamily ? 'selected' : ''}>Mantener actual</option>
              ${FONTS.map(f => `<option value="${window.esc ? window.esc(f.value) : f.value}" ${cur.fontFamily === f.value ? 'selected' : ''}>${f.label}</option>`).join('')}
            </select>
          </label>
          <label>Tamaño de fuente (px)
            <input id="stSize" type="number" min="9" max="64" value="${Number(cur.fontSize || 16)}">
          </label>
          <label>Color de texto
            <input id="stColor" type="color" value="${cur.color || '#e9e5ff'}">
          </label>
          <label>Fondo opcional (vacío = sin tocar)
            <input id="stBg" placeholder="Ej. rgba(168,85,247,.2) o #140f26" value="${window.esc ? window.esc(cur.bg || '') : (cur.bg || '')}">
          </label>
          <label>Ajuste de línea
            <select id="stWrap">
              <option value="normal" ${cur.whiteSpace !== 'nowrap' ? 'selected' : ''}>Permitir saltos / 2 líneas</option>
              <option value="nowrap" ${cur.whiteSpace === 'nowrap' ? 'selected' : ''}>Una sola línea (nowrap)</option>
            </select>
          </label>
          <div class="adm-acts" style="margin-top:12px;">
            <button type="submit" class="btn sm ok">APLICAR Y GUARDAR</button>
            <button type="button" class="btn sm bad" id="stClearAll">BORRAR TODO</button>
          </div>
        </form>
      </div>
      <div class="panel">
        <div class="tag">ELEMENTOS GUARDADOS</div>
        ${savedListHtml}
      </div>
    `;
  }

  function injectTabIntoAdmin() {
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

    const isStudio = window.S && window.S.adminTab === 'studio';
    tabs.querySelectorAll('button').forEach(b => {
      b.classList.toggle('on', b.dataset.atab === (window.S?.adminTab || 'access'));
    });

    let panel = document.getElementById('nl-studio-host');
    if (isStudio) {
      Array.from(host.children).forEach(ch => {
        if (ch !== tabs && ch.id !== 'nl-studio-host') ch.style.display = 'none';
      });
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'nl-studio-host';
        host.appendChild(panel);
      }
      panel.style.display = '';
      renderStudioPanel(panel, panel.dataset.activeSel || '');
    } else if (panel) {
      panel.style.display = 'none';
      Array.from(host.children).forEach(ch => {
        if (ch !== tabs && ch.id !== 'nl-studio-host') ch.style.display = '';
      });
    }
  }

  document.addEventListener('change', e => {
    if (e.target.id === 'stPreset') {
      const input = document.getElementById('stSelector');
      if (input) input.value = e.target.value;
      const host = document.getElementById('nl-studio-host');
      if (host) {
        host.dataset.activeSel = e.target.value;
        renderStudioPanel(host, e.target.value);
      }
    }
  });

  document.addEventListener('submit', e => {
    if (e.target.id !== 'studioElementForm') return;
    e.preventDefault();
    const selector = (document.getElementById('stSelector')?.value || '').trim();
    if (!selector) return;

    const map = loadMap();
    map[selector] = {
      fontFamily: document.getElementById('stFont')?.value || '',
      fontSize: Number(document.getElementById('stSize')?.value || 16),
      color: document.getElementById('stColor')?.value || '',
      bg: (document.getElementById('stBg')?.value || '').trim(),
      whiteSpace: document.getElementById('stWrap')?.value || 'normal'
    };
    saveMap(map);
    applyThemeStudio();
    const host = document.getElementById('nl-studio-host');
    if (host) {
      host.dataset.activeSel = selector;
      renderStudioPanel(host, selector);
    }
    if (typeof window.toast === 'function') window.toast('Estilo guardado para el elemento');
  });

document.addEventListener('click', e => {
    const tabBtn = e.target.closest('#s-admin .tabs [data-atab="studio"]');
    if (tabBtn) {
      e.preventDefault();
      e.stopPropagation();
      if (window.S) window.S.adminTab = 'studio';
      injectTabIntoAdmin();
      return;
    }

    const pick = e.target.closest('[data-studio-pick]');
    if (pick) {
      const sel = pick.getAttribute('data-studio-pick');
      const host = document.getElementById('nl-studio-host');
      if (host) {
        host.dataset.activeSel = sel;
        renderStudioPanel(host, sel);
      }
      return;
    }
    const del = e.target.closest('[data-studio-del]');
    if (del) {
      const sel = del.getAttribute('data-studio-del');
      const map = loadMap();
      delete map[sel];
      saveMap(map);
      applyThemeStudio();
      const host = document.getElementById('nl-studio-host');
      if (host) renderStudioPanel(host, host.dataset.activeSel || '');
      if (typeof window.toast === 'function') window.toast('Regla eliminada');
      return;
    }
    if (e.target.closest('#stClearAll')) {
      localStorage.removeItem(STORAGE_KEY);
      applyThemeStudio();
      const host = document.getElementById('nl-studio-host');
      if (host) renderStudioPanel(host, '');
      if (typeof window.toast === 'function') window.toast('Estilos por elemento borrados');
    }
  }, true);

  let observerTimer = null;
  const adminObserver = new MutationObserver(() => {
    clearTimeout(observerTimer);
    observerTimer = setTimeout(() => {
      injectTabIntoAdmin();
      applyThemeStudio();
    }, 30);
  });

  function startObserver() {
    const adminHost = document.getElementById('s-admin');
    if (adminHost) {
      adminObserver.observe(adminHost, { childList: true, subtree: false });
    }
    injectTabIntoAdmin();
  }

  const origRender = window.render;
  if (typeof origRender === 'function') {
    window.render = function () {
      origRender.apply(this, arguments);
      applyThemeStudio();
      if (window.S && window.S.isAdmin) injectTabIntoAdmin();
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyThemeStudio();
    startObserver();
  });

  if (document.readyState !== 'loading') {
    applyThemeStudio();
    startObserver();
  }
})();
