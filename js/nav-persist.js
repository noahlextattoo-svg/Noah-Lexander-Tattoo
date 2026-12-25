(function () {
  const SCREEN_KEY = 'nl_last_screen_v1';
  const PRIVATE_SCREENS = new Set(['s-admin', 's-profile']);
  let restoringScreen = false;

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
    }
  }

  function findNavTrigger(slug) {
    const selectors = [
      `[data-screen="${slug}"]`,
      `[data-nav="${slug}"]`,
      `[data-tab="${slug}"]`,
      `[href="#${slug}"]`,
      `[onclick*="${slug}"]`
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function restoreSavedScreen() {
    const savedId = localStorage.getItem(SCREEN_KEY);
    if (!savedId || savedId === 's-home') return;
    if (PRIVATE_SCREENS.has(savedId) && !isLoggedIn()) return;

    const target = document.getElementById(savedId);
    if (!target) return;

    const slug = savedId.replace(/^s-/, '');
    const navBtn = findNavTrigger(slug);

    restoringScreen = true;
    let attempts = 0;

    const timer = setInterval(() => {
      attempts++;
      const current = getCurrentScreenId();
      if (current === savedId) {
        clearInterval(timer);
        setTimeout(() => {
          restoringScreen = false;
        }, 300);
        return;
      }
      if (navBtn) {
        navBtn.click();
      } else if (typeof window.showScreen === 'function') {
        window.showScreen(slug);
      }
      if (attempts >= 8) {
        clearInterval(timer);
        restoringScreen = false;
      }
    }, 250);
  }

  function init() {
    document.addEventListener('click', () => setTimeout(saveCurrentScreen, 80), true);
    window.addEventListener('hashchange', saveCurrentScreen);
    window.addEventListener('load', () => setTimeout(restoreSavedScreen, 350));
    setTimeout(restoreSavedScreen, 450);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
