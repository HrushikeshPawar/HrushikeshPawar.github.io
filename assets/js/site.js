(function () {
  var root = document.documentElement;
  var themeBtn = document.getElementById('themeToggle');
  var crtBtn = document.getElementById('crtToggle');

  function setTheme(t, persist) {
    root.setAttribute('data-theme', t);
    if (themeBtn) themeBtn.textContent = 'theme: ' + t;
    if (persist) { try { localStorage.setItem('theme', t); } catch (e) {} }
  }
  function setCrt(on, persist) {
    if (on) root.setAttribute('data-crt', 'on');
    else root.removeAttribute('data-crt');
    if (crtBtn) {
      crtBtn.textContent = 'crt: ' + (on ? 'on' : 'off');
      crtBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (persist) { try { localStorage.setItem('crt', on ? 'on' : 'off'); } catch (e) {} }
  }

  // reflect state set by the inline head script
  setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);
  var crtStored = null;
  try { crtStored = localStorage.getItem('crt'); } catch (e) {}
  // easter egg: 404 boots into full CRT unless the visitor explicitly turned it off
  var crtOn = root.getAttribute('data-crt') === 'on' ||
    (document.body.getAttribute('data-kind') === '404' && crtStored !== 'off');
  setCrt(crtOn, false);

  if (themeBtn) themeBtn.addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true);
  });
  if (crtBtn) crtBtn.addEventListener('click', function () {
    setCrt(root.getAttribute('data-crt') !== 'on', true);
  });
})();
