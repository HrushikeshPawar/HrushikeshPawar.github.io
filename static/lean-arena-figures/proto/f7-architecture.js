/* ==========================================================================
   F7 · Lean Arena architecture & one-ledger team
   Interactive controller for Pipeline (5 Stages) and Team & One Ledger
   ========================================================================== */
(function () {
  'use strict';

  const PIPELINE_ITEMS = {
    s1: {
      kind: 'STAGE 1 · INPUT',
      title: '1. Problem',
      summary: 'Raw Lean 4 theorem file with its unoptimized baseline proof and fixed Mathlib imports.',
      measures: 'Baseline proof compiles cleanly; establishes reference token count, heartbeat count, and line span.',
      returns: 'Immutable problem spec (theorem signature, baseline AST, target check hash) with zero hints or priors.'
    },
    s2: {
      kind: 'STAGE 2 · PROFILING',
      title: '2. Lean Context + Profile',
      summary: 'Warm Lean elaboration of the baseline proof to extract per-step cost, goal states, and tactic hotspots.',
      measures: 'Per-tactic token count, elaboration heartbeats (HB), typeclass synthesis cost, and exact scoring rule weights.',
      returns: 'Annotated AST profile: line-by-line goal states, top HB/token bottlenecks, and baseline score.'
    },
    s3: {
      kind: 'STAGE 3 · PACKET',
      title: '3. 40k Certified Packet',
      summary: 'Deterministic, size-bounded context packet built before any LLM token is spent.',
      measures: 'Passes a 14-check certification gate: ≤40,000 chars, exact scoring formula, verified local/Mathlib lemma signatures.',
      returns: 'Self-contained 40k prompt packet with per-step prices, proof skeleton, and tactic-cost breakdown.'
    },
    s4: {
      kind: 'STAGE 4 · SEARCH',
      title: '4. arena run (Sol + 5 DeepSeek)',
      summary: 'Multi-agent proof refactoring loop where GPT-6.1 Sol coordinates 5 DeepSeek worker slots on one graph & ledger.',
      measures: 'Every candidate compile is scored by the warm Lean service; settled API cost is tracked against a hard $2.50 cap.',
      returns: 'Ranked candidate DAG with parent provenance, best-so-far proof, and settled-cost ledger.'
    },
    s5: {
      kind: 'STAGE 5 · VERIFICATION',
      title: '5. arena submit (Cold Gate)',
      summary: 'Final independent verification of the winning candidate in a fresh, cold Lean 4 process.',
      measures: 'Fresh cold-start elaboration, zero sorry / custom axiom audit, exact theorem signature match, final score.',
      returns: 'Certified submission artifact with locked token/HB score and reproducible cold-gate receipt.'
    },
    compile: {
      kind: 'TOOL · VERIFY',
      title: 'compile',
      summary: 'Submits a candidate proof to the shared warm Lean 4 service and records it in the candidate graph.',
      measures: 'Syntax/type validity, exact token count, elaboration heartbeats (HB), and composite score vs. baseline.',
      returns: 'Node ID, pass/fail status, exact score delta, or structured Lean error diagnostics with line/column.'
    },
    goal: {
      kind: 'TOOL · INSPECT',
      title: 'goal',
      summary: 'Queries the Lean tactic state at a specific line and column inside any candidate or baseline proof.',
      measures: 'Local hypotheses, target type, metavariable bindings, and remaining subgoals at the cursor.',
      returns: 'Formatted Lean pretty-printed goal context before and after the tactic at (line, col).'
    },
    search: {
      kind: 'TOOL · RETRIEVE',
      title: 'search',
      summary: 'Queries the local lemma index and Mathlib declaration index by name, type pattern, or keyword.',
      measures: 'Signature match relevance and import availability within the problem environment.',
      returns: 'Ranked list of matching lemma names, full type signatures, and module paths.'
    },
    read: {
      kind: 'TOOL · SOURCE',
      title: 'read',
      summary: 'Reads a bounded slice of the problem file, Mathlib source, or an existing candidate node.',
      measures: 'Line range bounds and character budget compliance.',
      returns: 'Numbered source lines for the requested file or candidate node ID.'
    },
    diagnose: {
      kind: 'TOOL · PROFILE',
      title: 'diagnose',
      summary: 'Runs per-tactic cost attribution on a compiling candidate to expose token and heartbeat hotspots.',
      measures: 'Per-tactic token weight, heartbeat share (%), and heavy automation calls (aesop, omega, nlinarith, simp).',
      returns: 'Sorted hotspot table pinpointing which subproofs or tactics dominate the score.'
    },
    ideas: {
      kind: 'TOOL · COORDINATION',
      title: 'ideas',
      summary: 'Shared asynchronous idea board used by Sol and the 5 DeepSeek slots to post, claim, and retire hypotheses.',
      measures: 'Idea status (open / claimed / retired), target subgoal, and linked candidate node IDs.',
      returns: 'Current active board entries so islands avoid duplicate search paths.'
    },
    patterns: {
      kind: 'TOOL · PRIORS',
      title: 'patterns',
      summary: 'Retrieves entries from the 27 curated Lean 4 refactoring strategy cards.',
      measures: 'Pattern applicability to tactic families (e.g., simp-only tightening, calc-block compression, lemma factoring).',
      returns: 'Before/after Lean 4 transformation templates and expected token/HB impact.'
    },
    run: {
      kind: 'TOOL · CODE MODE',
      title: 'run',
      summary: 'Executes a short Python/AST script in sandboxed code mode for structural rewrites or batch analysis.',
      measures: 'Script exit status, stdout/stderr, and generated candidate diff.',
      returns: 'Programmatic transformation output or AST inspection summary ready for compile.'
    }
  };

  const TEAM_ITEMS = {
    sol: {
      kind: 'ORCHESTRATOR',
      title: 'GPT-6.1 Sol',
      summary: 'Lead planner and budget controller. Reads the 40k certified packet, dispatches islands, and prunes stale branches.',
      measures: 'Global frontier score, island productivity (4-turn stale-island rule), and 5-turn gap rule.',
      returns: 'Island assignments, idea-board priorities, merge triggers, and direct surgical edits.'
    },
    trim: {
      kind: 'WORKER SLOT 1',
      title: 'trim',
      summary: 'DeepSeek slot focused on low-risk local cleanup: dead hypotheses, unused imports/lets, and simp-only tightening.',
      measures: 'Incremental token reduction without increasing heartbeat count.',
      returns: 'Leaner candidate nodes branched from the current frontier.'
    },
    'token-island': {
      kind: 'WORKER SLOT 2',
      title: 'token island',
      summary: 'DeepSeek slot optimizing proof token length via compact combinators, term-mode proofs, and shorter lemma chains.',
      measures: 'Total AST/lexer token count relative to the frontier node.',
      returns: 'Low-token candidate proofs written to the shared candidate graph.'
    },
    'hb-island': {
      kind: 'WORKER SLOT 3',
      title: 'heartbeat island',
      summary: 'DeepSeek slot replacing expensive automation (aesop, nlinarith, omega, norm_num) with explicit witness steps.',
      measures: 'Elaboration heartbeats (HB) per tactic and total compile time.',
      returns: 'Low-heartbeat candidate proofs that unlock composite score gains.'
    },
    'family-island': {
      kind: 'WORKER SLOT 4',
      title: 'family island',
      summary: 'DeepSeek slot exploring alternative mathematical proof families (e.g., algebraic vs. induction or case split).',
      measures: 'Structural diversity and subproof modularity compared to baseline.',
      returns: 'Distinct proof-family branches for potential splicing.'
    },
    merge: {
      kind: 'WORKER SLOT 5',
      title: 'merge',
      summary: 'DeepSeek slot dedicated to splicing the lowest-cost subproofs from different winning islands into one proof.',
      measures: 'Combined token + heartbeat score across spliced subgoals.',
      returns: 'Hybrid candidate nodes uniting independent improvements from slots 1–4.'
    },
    'lean-service': {
      kind: 'SHARED INFRA',
      title: 'Warm Lean Service',
      summary: 'Single persistent Lean 4 server with Mathlib pre-loaded so every worker avoids cold-start import overhead.',
      measures: 'Exact elaboration heartbeats, token count, and tactic-level diagnostics per compile.',
      returns: 'Deterministic pass/fail + score telemetry in milliseconds to seconds.'
    },
    'candidate-graph': {
      kind: 'SHARED STATE',
      title: 'One Candidate Graph',
      summary: 'Unified DAG storing every compiled node, its parent link, author slot, and exact Lean measurements.',
      measures: 'Frontier rank, lineage depth, and per-island improvement rate.',
      returns: 'Any slot can read or branch from any other slot’s best verified node.'
    },
    ledger: {
      kind: 'SHARED BUDGET',
      title: 'Shared Settled-Cost Ledger',
      summary: 'Single accounting ledger enforcing spend and liveness rules across Sol and all 5 DeepSeek slots.',
      measures: '$2.50 hard settled-cost cap · 5-turn gap rule (pause idle lead) · 4-turn stale-island eviction.',
      returns: 'Real-time remaining budget, active slot permits, and clean run termination.'
    }
  };

  const PIPELINE_CHIPS = [
    { id: 's1', label: '1. Problem' },
    { id: 's2', label: '2. Context + Profile' },
    { id: 's3', label: '3. 40k Packet' },
    { id: 's4', label: '4. arena run' },
    { id: 's5', label: '5. arena submit' },
    { id: 'compile', label: 'compile' },
    { id: 'goal', label: 'goal' },
    { id: 'search', label: 'search' },
    { id: 'read', label: 'read' },
    { id: 'diagnose', label: 'diagnose' },
    { id: 'ideas', label: 'ideas' },
    { id: 'patterns', label: 'patterns' },
    { id: 'run', label: 'run' }
  ];

  const TEAM_CHIPS = [
    { id: 'sol', label: 'GPT-6.1 Sol' },
    { id: 'trim', label: 'trim' },
    { id: 'token-island', label: 'token island' },
    { id: 'hb-island', label: 'heartbeat island' },
    { id: 'family-island', label: 'family island' },
    { id: 'merge', label: 'merge' },
    { id: 'lean-service', label: 'Warm Lean Service' },
    { id: 'candidate-graph', label: 'Candidate Graph' },
    { id: 'ledger', label: 'Settled-Cost Ledger' }
  ];

  const state = {
    view: 'pipeline',
    selectedPipeline: 's4',
    selectedTeam: 'ledger',
    svgCache: {}
  };

  const root = document.documentElement;
  const svgHost = document.getElementById('svg-host');
  const chipBar = document.getElementById('chip-bar');
  const detailEl = document.getElementById('detail');
  const rawLink = document.getElementById('svg-raw-link');
  const tabPipeline = document.getElementById('tab-pipeline');
  const tabTeam = document.getElementById('tab-team');
  const themeBtns = document.querySelectorAll('[data-theme-btn]');
  const crtBtn = document.getElementById('crt-toggle');

  function setTheme(mode) {
    if (mode === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.removeAttribute('data-theme');
    }
    themeBtns.forEach((btn) => {
      const active = btn.getAttribute('data-theme-btn') === mode;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function toggleCrt() {
    const isOn = root.getAttribute('data-crt') === 'on';
    if (isOn) {
      root.removeAttribute('data-crt');
      crtBtn.setAttribute('aria-pressed', 'false');
    } else {
      root.setAttribute('data-crt', 'on');
      crtBtn.setAttribute('aria-pressed', 'true');
    }
  }

  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => setTheme(btn.getAttribute('data-theme-btn')));
  });
  crtBtn.addEventListener('click', toggleCrt);

  function renderDetail(item) {
    if (!item) return;
    detailEl.innerHTML = [
      '<div class="f7-detail-head">',
      '  <h2 class="f7-detail-title">' + escapeHtml(item.title) + '</h2>',
      '  <span class="f7-detail-kind">' + escapeHtml(item.kind) + '</span>',
      '</div>',
      '<p class="f7-detail-summary">' + escapeHtml(item.summary) + '</p>',
      '<div class="f7-detail-grid">',
      '  <div class="f7-kv">',
      '    <span class="f7-kv-k">What it measures / enforces</span>',
      '    <span class="f7-kv-v">' + escapeHtml(item.measures) + '</span>',
      '  </div>',
      '  <div class="f7-kv">',
      '    <span class="f7-kv-k">What it returns / writes</span>',
      '    <span class="f7-kv-v">' + escapeHtml(item.returns) + '</span>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function currentSelectionId() {
    return state.view === 'pipeline' ? state.selectedPipeline : state.selectedTeam;
  }

  function selectItem(id) {
    if (state.view === 'pipeline') {
      if (!PIPELINE_ITEMS[id]) return;
      state.selectedPipeline = id;
      renderDetail(PIPELINE_ITEMS[id]);
    } else {
      if (!TEAM_ITEMS[id]) return;
      state.selectedTeam = id;
      renderDetail(TEAM_ITEMS[id]);
    }
    syncActiveStates();
  }

  function syncActiveStates() {
    const activeId = currentSelectionId();

    chipBar.querySelectorAll('[data-item]').forEach((btn) => {
      const isMatch = btn.getAttribute('data-item') === activeId;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    const svg = svgHost.querySelector('svg');
    if (svg) {
      svg.querySelectorAll('.interactive').forEach((node) => {
        const id = node.getAttribute('data-stage') || node.getAttribute('data-tool') || node.getAttribute('data-slot');
        node.classList.toggle('is-active', id === activeId);
      });
    }
  }

  function renderChipBar() {
    const chips = state.view === 'pipeline' ? PIPELINE_CHIPS : TEAM_CHIPS;
    const lbl = state.view === 'pipeline' ? 'Inspect:' : 'Inspect slot:';
    chipBar.innerHTML = '<span class="ap-lbl">' + lbl + '</span>';
    chips.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ap-chip';
      btn.setAttribute('data-item', c.id);
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = c.label;
      btn.addEventListener('click', () => selectItem(c.id));
      chipBar.appendChild(btn);
    });
  }

  function wireSvgEvents(svg) {
    svg.querySelectorAll('.interactive').forEach((node) => {
      const id = node.getAttribute('data-stage') || node.getAttribute('data-tool') || node.getAttribute('data-slot');
      if (!id) return;
      node.addEventListener('click', () => selectItem(id));
      node.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          selectItem(id);
        }
      });
    });
  }

  async function loadSvgForView(view) {
    const file = view === 'pipeline' ? 'f7-pipeline.svg' : 'f7-team.svg';
    rawLink.setAttribute('href', file);

    if (!state.svgCache[file]) {
      try {
        const res = await fetch(file + '?v=2', { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        state.svgCache[file] = await res.text();
      } catch (_err) {
        svgHost.innerHTML = '<object type="image/svg+xml" data="' + file + '" style="width:100%;min-width:680px;display:block;"></object>';
        syncActiveStates();
        return;
      }
    }

    if (state.view !== view) return;

    const parser = new DOMParser();
    const doc = parser.parseFromString(state.svgCache[file], 'image/svg+xml');
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== 'svg') {
      svgHost.innerHTML = '<p class="f7-loading">Could not parse ' + escapeHtml(file) + '.</p>';
      return;
    }

    svgHost.replaceChildren(document.importNode(svg, true));
    const mounted = svgHost.querySelector('svg');
    if (mounted) wireSvgEvents(mounted);
    syncActiveStates();
  }

  function setView(view) {
    state.view = view;
    const isPipeline = view === 'pipeline';
    tabPipeline.setAttribute('aria-selected', isPipeline ? 'true' : 'false');
    tabPipeline.setAttribute('aria-pressed', isPipeline ? 'true' : 'false');
    tabTeam.setAttribute('aria-selected', !isPipeline ? 'true' : 'false');
    tabTeam.setAttribute('aria-pressed', !isPipeline ? 'true' : 'false');

    renderChipBar();
    selectItem(currentSelectionId());
    loadSvgForView(view);
  }

  tabPipeline.addEventListener('click', () => setView('pipeline'));
  tabTeam.addEventListener('click', () => setView('team'));

  // Initial render
  const initialView = new URLSearchParams(window.location.search).get('view') === 'team' ? 'team' : 'pipeline';
  setView(initialView);
})();
