(function () {
  'use strict';

  const DATA_URL = '../data/f6-packet-diff.json';

  function range(start, end) {
    const out = [];
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }

  const LENSES = [
    {
      id: 'all',
      label: 'All',
      lines: [],
      title: 'Full certified packet (810 chars → 39,790 chars)',
      callout: 'Every blind guess from luna-blank is replaced by pinned scoring weights, toolchain revisions, namespace scope, and the 2,162-token reference proof.'
    },
    {
      id: 'scoring',
      label: 'Scoring & Exchange Rate',
      lines: range(17, 28),
      title: 'Eliminated: guessing the objective & token/HB trade-off',
      callout: 'Pins the exact 3-part mean score, reference denominators (2,162 tokens; 58,092 HB), point exchange rate (1 token = 26.9 HB = 0.015 pts), and exact tokenizer rules.'
    },
    {
      id: 'toolchain',
      label: 'Toolchain Scope',
      lines: range(30, 37),
      title: 'Eliminated: guessing Lean versions, imports & open scope',
      callout: 'Pins both required toolchains (Lean v4.27.0 and v4.26.0), standalone putnambench file layout, available imports (Mathlib, Aesop), and active scope (root namespace, open Set).'
    },
    {
      id: 'steps',
      label: 'Step Prices',
      lines: range(39, 97),
      title: 'Eliminated: ~170 blind lean_goal calls reconstructing the baseline',
      callout: 'Gives the complete 2,162-token reference proof and step prices up front so the agent can refactor immediately instead of rediscovering the proof.'
    },
    {
      id: 'hb',
      label: 'Per-Line HB & Unattributed',
      lines: [2, 19, 23, 39],
      title: 'Eliminated: guessing where the 58,092 heartbeats are spent',
      callout: 'Links heartbeat reduction (58,092 HB) and the 26.9 HB/token exchange rate to per-step prices; lines 98–340 of the full packet break down per-line HB and unattributed overhead.'
    },
    {
      id: 'rules',
      label: 'Team & Rules',
      lines: [1, 2, 20, 21, 32],
      title: 'Eliminated: guessing fast-vs-submit gating & validity rules',
      callout: 'Specifies that fast mode checks only the measurement version while submit checks every required Lean version, and a non-compiling proof scores zero.'
    }
  ];

  const ALL_ANNOTATED = new Set(
    LENSES.filter((l) => l.id !== 'all').flatMap((l) => l.lines)
  );

  const state = {
    data: null,
    activeLens: 'all'
  };

  const els = {
    btnDark: document.getElementById('btn-dark'),
    btnLight: document.getElementById('btn-light'),
    btnCrt: document.getElementById('btn-crt'),
    blankTitle: document.getElementById('blank-title'),
    blankMeta: document.getElementById('blank-meta'),
    blankBody: document.getElementById('blank-body'),
    v10Title: document.getElementById('v10-title'),
    v10Meta: document.getElementById('v10-meta'),
    lensBar: document.getElementById('lens-bar'),
    lensCallout: document.getElementById('lens-callout'),
    v10Body: document.getElementById('v10-body')
  };

  function setupThemeControls() {
    const root = document.documentElement;

    function setTheme(mode) {
      root.setAttribute('data-theme', mode);
      els.btnDark.setAttribute('aria-pressed', String(mode === 'dark'));
      els.btnLight.setAttribute('aria-pressed', String(mode === 'light'));
    }

    els.btnDark.addEventListener('click', () => setTheme('dark'));
    els.btnLight.addEventListener('click', () => setTheme('light'));
    els.btnCrt.addEventListener('click', () => {
      const on = root.getAttribute('data-crt') === 'on';
      if (on) {
        root.removeAttribute('data-crt');
        els.btnCrt.setAttribute('aria-pressed', 'false');
      } else {
        root.setAttribute('data-crt', 'on');
        els.btnCrt.setAttribute('aria-pressed', 'true');
      }
    });
  }

  function renderBlank(data) {
    els.blankTitle.textContent = data.blank_title;
    els.blankMeta.textContent =
      data.blank_chars.toLocaleString() +
      ' chars · no proof, no scoring rule, no step prices';

    els.blankBody.innerHTML = '';
    const paras = data.blank_text.split('\n\n');
    paras.forEach((p) => {
      const el = document.createElement('p');
      el.className = 'f6-blank-p';
      el.textContent = p;
      els.blankBody.appendChild(el);
    });
  }

  function renderPacketLines(data) {
    els.v10Title.textContent = data.v10_title;
    els.v10Meta.textContent =
      data.v10_total_lines.toLocaleString() +
      ' total lines · ' +
      data.v10_total_chars.toLocaleString() +
      ' chars (excerpt: lines 1–' +
      data.v10_lines.length +
      ')';

    const frag = document.createDocumentFragment();
    data.v10_lines.forEach((line, idx) => {
      const lineNum = idx + 1;
      const row = document.createElement('div');
      row.className = 'f6-line';
      row.dataset.line = String(lineNum);

      const ln = document.createElement('span');
      ln.className = 'f6-ln num';
      ln.textContent = String(lineNum);

      const lc = document.createElement('span');
      lc.className = 'f6-lc';
      lc.textContent = line === '' ? ' ' : line;

      row.appendChild(ln);
      row.appendChild(lc);
      frag.appendChild(row);
    });

    const tail = document.createElement('div');
    tail.className = 'f6-excerpt-tail num';
    tail.textContent =
      '… lines ' +
      (data.v10_lines.length + 1) +
      '–' +
      data.v10_total_lines +
      ' of ' +
      data.v10_total_lines +
      ' in full certified packet (remainder of original proof, per-line HB table & unattributed overhead)';
    frag.appendChild(tail);

    els.v10Body.innerHTML = '';
    els.v10Body.appendChild(frag);
  }

  function applyLens(lensId) {
    state.activeLens = lensId;
    const lens = LENSES.find((l) => l.id === lensId) || LENSES[0];
    const hitSet = new Set(lens.lines);
    const isAll = lens.id === 'all';

    els.lensBar.querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lens === lens.id));
    });

    els.lensCallout.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = lens.title + ': ';
    els.lensCallout.appendChild(strong);
    els.lensCallout.appendChild(document.createTextNode(lens.callout));

    let firstHit = null;
    const rows = els.v10Body.querySelectorAll('.f6-line');
    rows.forEach((row) => {
      const lineNum = Number(row.dataset.line);
      if (isAll) {
        row.classList.remove('is-hit', 'is-dimmed');
        row.classList.toggle('is-annotated', ALL_ANNOTATED.has(lineNum));
      } else {
        row.classList.remove('is-annotated');
        const hit = hitSet.has(lineNum);
        row.classList.toggle('is-hit', hit);
        row.classList.toggle('is-dimmed', !hit);
        if (hit && !firstHit) firstHit = row;
      }
    });

    if (firstHit) {
      const offset = firstHit.offsetTop - els.v10Body.offsetTop - 24;
      els.v10Body.scrollTo({ top: Math.max(0, offset), behavior: 'smooth' });
    } else if (isAll) {
      els.v10Body.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function buildLensChips() {
    LENSES.forEach((lens) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ap-chip';
      btn.dataset.lens = lens.id;
      btn.textContent = lens.label;
      btn.setAttribute('aria-pressed', String(lens.id === state.activeLens));
      btn.addEventListener('click', () => applyLens(lens.id));
      els.lensBar.appendChild(btn);
    });
  }

  async function init() {
    setupThemeControls();
    buildLensChips();
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      state.data = data;
      renderBlank(data);
      renderPacketLines(data);
      applyLens('all');
    } catch (err) {
      els.lensCallout.textContent = 'Failed to load ' + DATA_URL + ': ' + err.message;
    }
  }

  init();
})();
