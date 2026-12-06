(function () {
  'use strict';

  const DATA_URL = '../data/f5-inits-timelapse.json';

  const SHORT_LABELS = {
    'reference': 'Reference (224 / 4,251 / 33.33)',
    'luna-source': 'luna-source (147 / 1,456 / 66.71)',
    'qwen38-v4': 'qwen38-v4 (221 / 557 / 62.75)',
    'final': 'Final Submission (64 / 180 / 88.98)'
  };

  const LEAN_KEYWORDS = new Set([
    'theorem', 'lemma', 'def', 'by', 'intro', 'intros', 'cases', 'apply',
    'refine', 'simp_all', 'simp', 'exact', 'have', 'let', 'exists', 'obtain',
    'induction', 'case', 'constructor', 'rw', 'specialize', 'split', 'next',
    'assumption', 'generalizing', 'only', 'at', 'with', 'fun', 'absurd'
  ]);

  const LEAN_KW_RE = new RegExp(
    '\\b(' + Array.from(LEAN_KEYWORDS).join('|') + ')\\b',
    'g'
  );

  const state = {
    stages: [],
    index: 0,
    ref: null
  };

  const els = {
    btnDark: document.getElementById('btn-dark'),
    btnLight: document.getElementById('btn-light'),
    btnCrt: document.getElementById('btn-crt'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    slider: document.getElementById('stage-slider'),
    steps: document.getElementById('stage-steps'),
    valTokens: document.getElementById('val-tokens'),
    barTokens: document.getElementById('bar-tokens'),
    deltaTokens: document.getElementById('delta-tokens'),
    valHb: document.getElementById('val-hb'),
    barHb: document.getElementById('bar-hb'),
    deltaHb: document.getElementById('delta-hb'),
    valScore: document.getElementById('val-score'),
    barScore: document.getElementById('bar-score'),
    deltaScore: document.getElementById('delta-score'),
    stageDate: document.getElementById('stage-date'),
    stageNote: document.getElementById('stage-note'),
    stageLines: document.getElementById('stage-lines'),
    codeView: document.getElementById('code-view')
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

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function highlightLeanLine(rawLine) {
    const commentIdx = rawLine.indexOf('--');
    let codePart = rawLine;
    let commentPart = '';
    if (commentIdx !== -1) {
      codePart = rawLine.slice(0, commentIdx);
      commentPart = rawLine.slice(commentIdx);
    }

    let html = escapeHtml(codePart);
    html = html.replace(LEAN_KW_RE, '<span class="lean-kw">$1</span>');
    html = html.replace(/(→|←|∃|∧|⟨|⟩|·|▸|:=|&lt;;&gt;)/g, '<span class="lean-sym">$1</span>');

    if (commentPart) {
      html += '<span class="lean-comment">' + escapeHtml(commentPart) + '</span>';
    }
    return html || ' ';
  }

  function renderCode(code) {
    const lines = code.split('\n');
    const frag = document.createDocumentFragment();
    for (let i = 0; i < lines.length; i++) {
      const row = document.createElement('div');
      row.className = 'f5-line';

      const ln = document.createElement('span');
      ln.className = 'f5-ln num';
      ln.textContent = String(i + 1);

      const lc = document.createElement('span');
      lc.className = 'f5-lc';
      lc.innerHTML = highlightLeanLine(lines[i]);

      row.appendChild(ln);
      row.appendChild(lc);
      frag.appendChild(row);
    }
    els.codeView.innerHTML = '';
    els.codeView.appendChild(frag);
    els.stageLines.textContent = lines.length + ' lines';
  }

  function formatPctReduction(val, refVal) {
    if (val === refVal) {
      return { text: '0.0% vs Reference (baseline)', isRef: true };
    }
    const pct = ((refVal - val) / refVal) * 100;
    const sign = pct >= 0 ? '-' : '+';
    return {
      text: sign + Math.abs(pct).toFixed(1) + '% vs Reference',
      isRef: false
    };
  }

  function renderStage(idx) {
    if (!state.stages.length) return;
    state.index = Math.max(0, Math.min(state.stages.length - 1, idx));
    const s = state.stages[state.index];
    const ref = state.ref;

    els.slider.value = String(state.index);
    els.btnPrev.disabled = state.index === 0;
    els.btnNext.disabled = state.index === state.stages.length - 1;

    const buttons = els.steps.querySelectorAll('button');
    buttons.forEach((btn, i) => {
      const active = i === state.index;
      btn.setAttribute('aria-pressed', String(active));
      btn.setAttribute('aria-selected', String(active));
    });

    // Tokens
    els.valTokens.textContent = s.tokens.toLocaleString() + ' / ' + ref.tokens.toLocaleString();
    const tokPctRemaining = Math.max(2, Math.min(100, (s.tokens / ref.tokens) * 100));
    els.barTokens.style.width = tokPctRemaining.toFixed(1) + '%';
    const tokDelta = formatPctReduction(s.tokens, ref.tokens);
    els.deltaTokens.textContent = tokDelta.text;
    els.deltaTokens.classList.toggle('is-ref', tokDelta.isRef);

    // Heartbeats
    els.valHb.textContent = s.hb.toLocaleString() + ' / ' + ref.hb.toLocaleString();
    const hbPctRemaining = Math.max(2, Math.min(100, (s.hb / ref.hb) * 100));
    els.barHb.style.width = hbPctRemaining.toFixed(1) + '%';
    const hbDelta = formatPctReduction(s.hb, ref.hb);
    els.deltaHb.textContent = hbDelta.text;
    els.deltaHb.classList.toggle('is-ref', hbDelta.isRef);

    // Score
    els.valScore.textContent = s.score.toFixed(2) + ' / 100';
    els.barScore.style.width = Math.max(0, Math.min(100, s.score)).toFixed(2) + '%';
    if (s.id === ref.id) {
      els.deltaScore.textContent = '0.00 pts vs Reference (baseline)';
      els.deltaScore.classList.add('is-ref');
    } else {
      const diff = s.score - ref.score;
      const sign = diff >= 0 ? '+' : '';
      els.deltaScore.textContent = sign + diff.toFixed(2) + ' pts vs Reference';
      els.deltaScore.classList.remove('is-ref');
    }

    els.stageDate.textContent = s.date;
    els.stageNote.textContent = s.note;
    renderCode(s.code);
  }

  function buildStepButtons() {
    els.steps.innerHTML = '';
    state.stages.forEach((s, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ap-btn';
      btn.setAttribute('role', 'tab');
      btn.textContent = SHORT_LABELS[s.id] || s.label;
      btn.addEventListener('click', () => renderStage(i));
      els.steps.appendChild(btn);
    });
  }

  function setupNavigation() {
    els.btnPrev.addEventListener('click', () => renderStage(state.index - 1));
    els.btnNext.addEventListener('click', () => renderStage(state.index + 1));
    els.slider.addEventListener('input', (e) => {
      renderStage(Number(e.target.value));
    });

    document.addEventListener('keydown', (e) => {
      if (e.target === els.slider) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        renderStage(state.index - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        renderStage(state.index + 1);
      }
    });
  }

  async function init() {
    setupThemeControls();
    setupNavigation();
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      state.stages = data.stages || [];
      state.ref = state.stages[0];
      els.slider.max = String(Math.max(0, state.stages.length - 1));
      buildStepButtons();
      renderStage(0);
    } catch (err) {
      els.stageNote.textContent = 'Failed to load ' + DATA_URL + ': ' + err.message;
    }
  }

  init();
})();
