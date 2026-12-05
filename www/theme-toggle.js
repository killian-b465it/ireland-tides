/**
 * Irish Fishing Hub — Shared Theme & Colour-Blind Helper for Standalone Pages
 * Keeps Deep Atlantic Dark, Sunlight Light Mode, and Colour-Blind Friendly Mode
 * in sync across Blog, Articles, About, Contact, and Species Hunt.
 */
(function () {
  function getTheme() {
    try { return localStorage.getItem('ifh_theme') === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
  }
  function getCB() {
    try { return localStorage.getItem('ifh_colorblind') === 'true'; } catch (e) { return false; }
  }

  function applyState(theme, cb) {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-colorblind', cb ? 'true' : 'false');
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', theme === 'light' ? '#eef4fa' : '#060e1a');

    const themeIcon = document.getElementById('sub-theme-icon');
    const themeBtn = document.getElementById('sub-theme-toggle');
    const cbBtn = document.getElementById('sub-cb-toggle');
    if (themeIcon) themeIcon.textContent = theme === 'light' ? '🌙' : '☀️';
    if (themeBtn) themeBtn.classList.toggle('active', theme === 'light');
    if (cbBtn) {
      cbBtn.classList.toggle('active', cb);
      cbBtn.classList.toggle('cb-active', cb);
      cbBtn.setAttribute('aria-pressed', cb ? 'true' : 'false');
    }
  }

  applyState(getTheme(), getCB());

  document.addEventListener('DOMContentLoaded', () => {
    const navRight = document.querySelector('.navbar .nav-right');
    if (navRight && !document.getElementById('sub-theme-toggle')) {
      const wrap = document.createElement('div');
      wrap.className = 'nav-display-toggles';
      wrap.setAttribute('role', 'group');
      wrap.setAttribute('aria-label', 'Display settings');
      wrap.innerHTML = `
        <button type="button" class="nav-icon-toggle" id="sub-theme-toggle" title="Switch between Deep Atlantic Dark & Sunlight Light mode" aria-label="Toggle Light/Dark theme">
          <span id="sub-theme-icon" class="nav-icon-emoji">☀️</span>
        </button>
        <button type="button" class="nav-icon-toggle" id="sub-cb-toggle" title="Toggle Colour-Blind Friendly Mode" aria-label="Toggle Colour-Blind mode" aria-pressed="false">
          <span class="nav-icon-emoji">👁️</span><span class="toggle-label">CB</span>
        </button>
      `;
      navRight.insertBefore(wrap, navRight.firstChild);

      document.getElementById('sub-theme-toggle').addEventListener('click', () => {
        const next = getTheme() === 'light' ? 'dark' : 'light';
        try { localStorage.setItem('ifh_theme', next); } catch (e) {}
        applyState(next, getCB());
      });

      document.getElementById('sub-cb-toggle').addEventListener('click', () => {
        const next = !getCB();
        try { localStorage.setItem('ifh_colorblind', next ? 'true' : 'false'); } catch (e) {}
        applyState(getTheme(), next);
      });
    }
    applyState(getTheme(), getCB());
  });
})();
