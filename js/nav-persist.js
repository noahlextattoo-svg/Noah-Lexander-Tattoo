(function () {
  const SCREEN_KEY = 'nl_last_screen_v1';
  const AUTH_SCREENS = new Set(['s-prof', 's-profile', 's-admin']);
  const SLUG_MAP = {
    profile: 'prof',
    prof: 'prof',
    home: 'home',
    catalog: 'catalog',
    rank: 'rank',
    admin: 'admin'
  };

  const bootTime = Date.now();
  let restoringScreen = false;
  let restoreDone = false;
  let userNavigatedManually = false;
  let authRetryTimer = null;

  function clearRestoringOverlay() {
    try {
      delete document.documentElement.dataset.nlRestoring;
    } catch {}
  }

  function normalizeSlug(raw) {
    const clean = String(raw || '').replace(/^s-/, '').replace(/^#/, '').trim().toLowerCase();
    return SLUG_MAP[clean] || clean;
  }

  function getSupabaseClient() {
    return window.sb || window.supabaseClient || window.supabase || null;
  }

  function hasStoredSupabaseSession() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.includes('auth-token')) continue;
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const session = parsed?.currentSession || parsed?.session || parsed;
        if (session?.access_token || session?.user?.id) return true;
      }
    } catch {}
    return false;
  }

  async function isLoggedIn() {
    const s = window.S || window.APP_STATE || null;
    if (s && (s.user || s.session || s.isAuthenticated || s.isAdmin)) return true;
    if (window.currentUserEmail) return true;

    const sb = getSupabaseClient();
    if (sb?.auth?.session?.user) return true;

    try {
      const { data } = await sb?.auth?.getSession?.();
      if (data?.session?.user) return true;
    } catch {}

    return hasStoredSupabaseSession();
  }

  function isAdminReady() {
    const s = window.S || window.APP_STATE || null;
    if (s && (s.isAdmin || s.role === 'admin' || s.user?.role === 'admin')) return true;
    const btn = document.getElementById('adminNav');
    if (btn && !btn.classList.contains('hide') && btn.offsetParent !== null) return true;
    const panel = document.getElementById('s-admin');
    if (panel && panel.dataset.studioActive === '1') return true;
    return false;
  }

  function getCurrentScreenId() {
    const screens = Array.from(document.querySelectorAll('[id^="s-"]'));
    const active = screens.find(el => {
      if (el.id === 's-admin' && el.dataset.studioActive === '1') return true;
      const style = getComputedStyle(el);
      const visible = style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
      return el.classList.contains('on') || el.classList.contains('active') || visible;
    });
    return active ? active.id : '';
  }

  function saveCurrentScreen(force = false) {
    if (restoringScreen) return;
    if (!force && !restoreDone && Date.now() - bootTime < 2200) return;

    const id = getCurrentScreenId();
    if (!id) return;
    if (!force && id === 's-home' && !userNavigatedManually && !restoreDone) return;

    localStorage.setItem(SCREEN_KEY, id);
    const slug = normalizeSlug(id);
    if (slug && location.hash !== '#' + slug) {
      try {
        history.replaceState(null, '', '#' + slug);
      } catch {}
    }
  }

  function findNavTrigger(slug) {
    const goSlug = normalizeSlug(slug);
    return (
      document.querySelector(`[data-go="${goSlug}"]`) ||
      document.querySelector(`[data-screen="${slug}"], [data-nav="${slug}"], [data-tab="${slug}"], [href="#${slug}"]`) ||
      null
    );
  }

  function resolveScreenId(raw) {
    const slug = normalizeSlug(raw);
    if (!slug || slug === 'home') return '';
    const candidates = slug === 'prof' ? ['s-prof', 's-profile'] : [`s-${slug}`, `s-${raw.replace(/^s-/, '')}`];
    return candidates.find(id => document.getElementById(id)) || candidates[0];
  }

  function getTargetScreenId() {
    const hashSlug = (location.hash || '').replace(/^#/, '').trim();
    if (hashSlug && hashSlug !== 'home') {
      return resolveScreenId(hashSlug);
    }
    return resolveScreenId(localStorage.getItem(SCREEN_KEY) || '');
  }

  function forceScreen(targetId) {
    const slug = normalizeSlug(targetId);
    const navBtn = findNavTrigger(slug);
    if (navBtn) {
      navBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      navBtn.click();
    } else if (typeof window.showScreen === 'function') {
      window.showScreen(slug);
    }
    if (window.S && 'screen' in window.S) window.S.screen = slug;
  }

  async function restoreSavedScreen(allowAuthRetry = true) {
    if (userNavigatedManually || restoringScreen) {
      clearRestoringOverlay();
      return;
    }

    const targetId = getTargetScreenId();
    if (!targetId) {
      clearRestoringOverlay();
      restoreDone = true;
      return;
    }

    const logged = await isLoggedIn();
    if (AUTH_SCREENS.has(targetId) && !logged && allowAuthRetry) {
      clearTimeout(authRetryTimer);
      authRetryTimer = setTimeout(() => restoreSavedScreen(false), 900);
      return;
    }

    if (targetId === 's-admin' && !isAdminReady() && allowAuthRetry) {
      clearTimeout(authRetryTimer);
      authRetryTimer = setTimeout(() => restoreSavedScreen(false), 1100);
      return;
    }

    restoringScreen = true;
    let attempts = 0;

    const timer = setInterval(() => {
      attempts++;
      if (userNavigatedManually) {
        clearInterval(timer);
        restoringScreen = false;
        clearRestoringOverlay();
        restoreDone = true;
        return;
      }

      const current = getCurrentScreenId();
      if (current === targetId || normalizeSlug(current) === normalizeSlug(targetId)) {
        clearInterval(timer);
        restoringScreen = false;
        clearRestoringOverlay();
        restoreDone = true;
        saveCurrentScreen(true);
        return;
      }

      forceScreen(targetId);

      if (attempts >= 24) {
        clearInterval(timer);
        restoringScreen = false;
        clearRestoringOverlay();
        restoreDone = true;
      }
    }, 250);
  }

  function bindAuthListener() {
    const sb = getSupabaseClient();
    const auth = sb?.auth;
    if (!auth?.onAuthStateChange || auth._navPersistBound) return;
    auth._navPersistBound = true;
    auth.onAuthStateChange((event, session) => {
      if (userNavigatedManually) return;
      const targetId = getTargetScreenId();
      if (session?.user && AUTH_SCREENS.has(targetId)) {
        restoreDone = false;
        setTimeout(() => restoreSavedScreen(false), 200);
      }
    });
  }

  function init() {
    document.addEventListener(
      'click',
      e => {
        if (restoringScreen) return;
        const navHit = e.target.closest('[data-go], [data-screen], [data-nav], [data-tab], [href^="#"]');
        if (e.isTrusted && navHit) {
          userNavigatedManually = true;
          clearRestoringOverlay();
          restoreDone = true;
          setTimeout(() => saveCurrentScreen(true), 80);
        }
      },
      true
    );

    window.addEventListener('hashchange', () => {
      if (!restoringScreen && (restoreDone || userNavigatedManually)) {
        saveCurrentScreen(true);
      }
    });

    window.addEventListener('load', () => {
      bindAuthListener();
      setTimeout(() => restoreSavedScreen(true), 450);
    });
    window.addEventListener('pageshow', () => {
      bindAuthListener();
      setTimeout(() => restoreSavedScreen(true), 350);
    });
    setTimeout(() => {
      bindAuthListener();
      restoreSavedScreen(true);
    }, 600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
