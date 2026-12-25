(function () {
  const SCREEN_KEY = 'nl_last_screen_v1';
  const PRIVATE_SCREENS = new Set(['s-admin', 's-profile', 's-prof']);
  const SLUG_MAP = {
    profile: 'prof',
    prof: 'prof',
    home: 'home',
    catalog: 'catalog',
    rank: 'rank',
    admin: 'admin'
  };

  let restoringScreen = false;
  let userNavigatedManually = false;

  function normalizeSlug(raw) {
    const clean = String(raw || '').replace(/^s-/, '').replace(/^#/, '').trim().toLowerCase();
    return SLUG_MAP[clean] || clean;
  }

  function isLoggedIn() {
    const s = window.S || window.APP_STATE || null;
    if (s && (s.user || s.session || s.isAuthenticated || s.isAdmin)) return true;
    if (window.currentUserEmail) return true;
    const auth = window.sb?.auth || window.supabaseClient?.auth || window.supabase?.auth;
    return Boolean(auth?.session?.user);
  }

  function getCurrentScreenId() {
    const screens = Array.from(document.querySelectorAll('[id^="s-"]'));
    const active = screens.find(el => {
      if (el.id === 's-admin' && el.dataset.studioActive === '1') return false;
      return el.classList.contains('on') || el.classList.contains('active') || el.offsetParent !== null;
    });
    return active ? active.id : '';
  }

  function saveCurrentScreen() {
    if (restoringScreen) return;
    const id = getCurrentScreenId();
    if (id && id !== 's-admin') {
      localStorage.setItem(SCREEN_KEY, id);
      const slug = normalizeSlug(id);
      if (slug && location.hash !== '#' + slug) {
        try {
          history.replaceState(null, '', '#' + slug);
        } catch {}
      }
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
    if (!slug || slug === 'home' || slug === 'admin') return '';
    const candidates = slug === 'prof' ? ['s-prof', 's-profile'] : [`s-${slug}`, `s-${raw.replace(/^s-/, '')}`];
    return candidates.find(id => document.getElementById(id)) || candidates[0];
  }

  function getTargetScreenId() {
    const hashSlug = (location.hash || '').replace(/^#/, '').trim();
    if (hashSlug && hashSlug !== 'home' && hashSlug !== 'admin') {
      return resolveScreenId(hashSlug);
    }
    return resolveScreenId(localStorage.getItem(SCREEN_KEY) || '');
  }

  function forceScreen(targetId) {
    const slug = normalizeSlug(targetId);
    const navBtn = findNavTrigger(slug);
    if (navBtn) {
      navBtn.click();
    } else if (typeof window.showScreen === 'function') {
      window.showScreen(slug);
    }
    if (window.S && 'screen' in window.S) window.S.screen = slug;
  }

  function restoreSavedScreen() {
    if (userNavigatedManually) return;
    const targetId = getTargetScreenId();
    if (!targetId) return;
    if (PRIVATE_SCREENS.has(targetId) && !isLoggedIn()) return;

    restoringScreen = true;
    let attempts = 0;

    const timer = setInterval(() => {
      attempts++;
      if (userNavigatedManually) {
        clearInterval(timer);
        restoringScreen = false;
        return;
      }
      const current = getCurrentScreenId();
      if (current === targetId || normalizeSlug(current) === normalizeSlug(targetId)) {
        clearInterval(timer);
        setTimeout(() => {
          restoringScreen = false;
        }, 400);
        return;
      }
      forceScreen(targetId);
      if (attempts >= 16) {
        clearInterval(timer);
        restoringScreen = false;
      }
    }, 250);
  }

  function init() {
    document.addEventListener(
      'click',
      e => {
        if (restoringScreen) return;
        if (e.isTrusted && e.target.closest('[data-go], [data-screen], [data-nav], [data-tab], [href^="#"]')) {
          userNavigatedManually = true;
        }
        setTimeout(saveCurrentScreen, 80);
      },
      true
    );

    window.addEventListener('hashchange', () => {
      if (!restoringScreen) saveCurrentScreen();
    });
    window.addEventListener('load', () => setTimeout(restoreSavedScreen, 400));
    window.addEventListener('pageshow', () => setTimeout(restoreSavedScreen, 300));
    setTimeout(restoreSavedScreen, 500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
