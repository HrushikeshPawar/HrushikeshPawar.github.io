(function () {
  var root = document.documentElement;
  var themeBtn = document.getElementById('themeToggle');
  var crtBtn = document.getElementById('crtToggle');

  function syncFigureThemes() {
    var theme = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    var crt = root.getAttribute('data-crt') === 'on' ? 'on' : 'off';
    var frames = document.querySelectorAll('iframe.essay-fig-frame');
    for (var i = 0; i < frames.length; i++) {
      try {
        if (frames[i].contentWindow) {
          frames[i].contentWindow.postMessage({ type: 'site-theme', theme: theme, crt: crt }, '*');
        }
      } catch (e) {}
    }
  }

  function setTheme(t, persist) {
    root.setAttribute('data-theme', t);
    if (themeBtn) themeBtn.textContent = 'theme: ' + t;
    if (persist) { try { localStorage.setItem('theme', t); } catch (e) {} }
    syncFigureThemes();
  }
  function setCrt(on, persist) {
    if (on) root.setAttribute('data-crt', 'on');
    else root.removeAttribute('data-crt');
    if (crtBtn) {
      crtBtn.textContent = 'crt: ' + (on ? 'on' : 'off');
      crtBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (persist) { try { localStorage.setItem('crt', on ? 'on' : 'off'); } catch (e) {} }
    syncFigureThemes();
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

  // Sync theme on iframe load & resize iframes to content height
  var figFrames = document.querySelectorAll('iframe.essay-fig-frame');
  for (var i = 0; i < figFrames.length; i++) {
    figFrames[i].addEventListener('load', syncFigureThemes);
  }

  window.addEventListener('message', function (ev) {
    var d = ev && ev.data;
    if (!d) return;
    if (d.type === 'fig-height' && d.id !== undefined && typeof d.height === 'number' && d.height > 0) {
      var target = document.querySelector('iframe.essay-fig-frame[data-fig-id="' + String(d.id) + '"]');
      if (target) {
        target.style.height = (Math.ceil(d.height) + 4) + 'px';
      }
    } else if (d.type === 'fig-ready') {
      syncFigureThemes();
    }
  });

  // Highlight active section in sticky essay TOC
  var tocLinks = document.querySelectorAll('.essay-toc a[href^="#"]');
  if (tocLinks.length > 0 && 'IntersectionObserver' in window) {
    var linkById = {};
    for (var j = 0; j < tocLinks.length; j++) {
      var href = tocLinks[j].getAttribute('href');
      if (href && href.length > 1) linkById[href.slice(1)] = tocLinks[j];
    }
    var headings = document.querySelectorAll('article h2[id], article h3[id]');
    if (headings.length > 0) {
      var observer = new IntersectionObserver(function (entries) {
        for (var k = 0; k < entries.length; k++) {
          if (entries[k].isIntersecting) {
            var id = entries[k].target.id;
            if (linkById[id]) {
              for (var m = 0; m < tocLinks.length; m++) tocLinks[m].classList.remove('active');
              linkById[id].classList.add('active');
            }
          }
        }
      }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });
      for (var n = 0; n < headings.length; n++) observer.observe(headings[n]);
    }
  }
})();
