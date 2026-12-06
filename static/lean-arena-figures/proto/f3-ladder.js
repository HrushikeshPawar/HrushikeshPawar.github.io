(function () {
  'use strict';

  const DATA_URL = '../data/f3-ladder.json';
  const VIEW_W = 920;
  const VIEW_H = 430;
  const MARGIN = { top: 54, right: 36, bottom: 68, left: 56 };
  const INNER_W = VIEW_W - MARGIN.left - MARGIN.right;
  const INNER_H = VIEW_H - MARGIN.top - MARGIN.bottom;

  const REDUCED_MOTION = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DUR_SLIDE = REDUCED_MOTION ? 0 : 420;
  const DUR_TRACE_DELAY = REDUCED_MOTION ? 0 : 200;
  const DUR_TRACE = REDUCED_MOTION ? 0 : 650;
  const DUR_COLLAPSE = REDUCED_MOTION ? 0 : 180;

  const state = {
    mode: 'v5', // 'v5' | 'extended'
    selectedId: null,
    data: null,
    svgReady: false,
    layers: null,
    initsRows: [],
    warmupRows: [],
    allRows: [],
    x: null,
    y: null
  };

  const chartEl = document.getElementById('f3-chart');
  const tipEl = document.getElementById('f3-tip');
  const detailEl = document.getElementById('f3-detail');
  const captionEl = document.getElementById('f3-caption');
  const legendEl = document.getElementById('f3-legend');

  function initThemeControls() {
    const root = document.documentElement;
    const btnDark = document.getElementById('btn-dark');
    const btnLight = document.getElementById('btn-light');
    const btnCrt = document.getElementById('btn-crt');

    function syncButtons() {
      const isLight = root.getAttribute('data-theme') === 'light';
      const isCrt = root.getAttribute('data-crt') === 'on';
      btnDark.setAttribute('aria-pressed', String(!isLight));
      btnLight.setAttribute('aria-pressed', String(isLight));
      btnCrt.setAttribute('aria-pressed', String(isCrt));
    }

    btnDark.addEventListener('click', () => {
      root.setAttribute('data-theme', 'dark');
      syncButtons();
    });

    btnLight.addEventListener('click', () => {
      root.setAttribute('data-theme', 'light');
      syncButtons();
    });

    btnCrt.addEventListener('click', () => {
      if (root.getAttribute('data-crt') === 'on') {
        root.removeAttribute('data-crt');
      } else {
        root.setAttribute('data-crt', 'on');
      }
      syncButtons();
    });

    syncButtons();
  }

  function fmtNum(val, suffix) {
    if (val === null || val === undefined) return 'n/a';
    const s = Number(val).toLocaleString('en-US');
    return suffix ? `${s} ${suffix}` : s;
  }

  function fmtUsd(val) {
    if (val === null || val === undefined) return 'n/a';
    return `$${Number(val).toFixed(val < 0.05 ? 3 : 2)}`;
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showTip(event, html) {
    tipEl.innerHTML = html;
    tipEl.style.display = 'block';
    const pad = 14;
    const rect = tipEl.getBoundingClientRect();
    let x = event.clientX + pad;
    let y = event.clientY - rect.height / 2;
    if (x + rect.width > window.innerWidth - 10) {
      x = event.clientX - rect.width - pad;
    }
    if (y < 8) y = 8;
    if (y + rect.height > window.innerHeight - 8) {
      y = window.innerHeight - rect.height - 8;
    }
    tipEl.style.left = `${x}px`;
    tipEl.style.top = `${y}px`;
  }

  function hideTip() {
    tipEl.style.display = 'none';
  }

  function renderLegend() {
    const items = [
      '<span class="f3-leg-item"><span class="f3-swatch luna"></span>GPT-6 Luna</span>',
      '<span class="f3-leg-item"><span class="f3-swatch qwen"></span>Qwen3.8-flash</span>',
      '<span class="f3-leg-item"><span class="f3-swatch naive"></span>76.72 naive baseline</span>'
    ];
    if (state.mode === 'extended') {
      items.push('<span class="f3-leg-item"><span class="f3-swatch warmup"></span>v6–v8e official warm-up (15 problems)</span>');
    }
    legendEl.innerHTML = items.join('');
  }

  function renderDetail(item) {
    if (!item) {
      detailEl.innerHTML = '<p style="margin:0;color:var(--dim);">Click any point or the 76.72 baseline to inspect its measurements and engineering change.</p>';
      return;
    }

    if (item.kind === 'baseline') {
      detailEl.innerHTML = `
        <div class="f3-detail-head">
          <span class="f3-detail-title">${escHtml(item.label)}</span>
          <span class="f3-detail-meta">baseline · ${escHtml(item.date)}</span>
        </div>
        <div class="f3-metrics">
          <span><span class="f3-metric-k">score: </span><span class="f3-metric-v">${item.score.toFixed(2)}</span></span>
          <span><span class="f3-metric-k">tokens: </span><span class="f3-metric-v">${fmtNum(item.tokens)}</span></span>
          <span><span class="f3-metric-k">HB: </span><span class="f3-metric-v">${fmtNum(item.hb)}</span></span>
          <span><span class="f3-metric-k">spend: </span><span class="f3-metric-v">${fmtUsd(item.spend_usd)}</span></span>
        </div>
        <dl class="f3-kv">
          <dt>setup</dt><dd>${escHtml(item.guess_removed)}</dd>
        </dl>
      `;
      return;
    }

    if (item.kind === 'warmup') {
      detailEl.innerHTML = `
        <div class="f3-detail-head">
          <span class="f3-detail-title">${escHtml(item.version)} · official warm-up</span>
          <span class="f3-detail-meta">rank ${escHtml(item.rank)} · ${item.problems} problems · ${escHtml(item.date)}</span>
        </div>
        <div class="f3-metrics">
          <span><span class="f3-metric-k">score: </span><span class="f3-metric-v">${item.score.toFixed(2)}</span></span>
          <span><span class="f3-metric-k">rank: </span><span class="f3-metric-v">${escHtml(item.rank)}</span></span>
          <span><span class="f3-metric-k">problems: </span><span class="f3-metric-v">${item.problems}</span></span>
        </div>
        <dl class="f3-kv">
          <dt>release note</dt><dd>${escHtml(item.note)}</dd>
        </dl>
      `;
      return;
    }

    detailEl.innerHTML = `
      <div class="f3-detail-head">
        <span class="f3-detail-title">${escHtml(item.label)} (${escHtml(item.version)})</span>
        <span class="f3-detail-meta">${escHtml(item.model)} · ${escHtml(item.date)}</span>
      </div>
      <div class="f3-metrics">
        <span><span class="f3-metric-k">score: </span><span class="f3-metric-v">${item.score.toFixed(2)}</span></span>
        <span><span class="f3-metric-k">tokens: </span><span class="f3-metric-v">${fmtNum(item.tokens)}</span></span>
        <span><span class="f3-metric-k">HB: </span><span class="f3-metric-v">${fmtNum(item.hb)}</span></span>
        <span><span class="f3-metric-k">spend: </span><span class="f3-metric-v">${fmtUsd(item.spend_usd)}</span></span>
      </div>
      <dl class="f3-kv">
        <dt>what changed</dt><dd>${escHtml(item.what_changed)}</dd>
        <dt>still guessing</dt><dd>${escHtml(item.still_guessing)}</dd>
      </dl>
    `;
  }

  function updateCaption() {
    if (state.mode === 'v5') {
      captionEl.textContent =
        'Day 0–v5 on Core.InitsUpdatesComm: removing blind guesses lifted GPT-6 Luna from 33.33 to 74.72 and Qwen3.8-flash from 62.75 (v4) to 81.76 (v5) at a $0.10 cap, clearing the 76.72 naive baseline.';
    } else {
      captionEl.textContent =
        'Extended trace: Day 0–v5 on Core.InitsUpdatesComm bridged (dashed) to the 15-problem official warm-up — v6 (84.41, rank 4 / 27) → v7 (88.45, rank 7) → v8e (90.63, rank 6).';
    }
  }

  function bracketPath(x1, x2, yTop) {
    const tick = 5;
    return `M${x1},${yTop + tick} L${x1},${yTop} L${x2},${yTop} L${x2},${yTop + tick}`;
  }

  function initSvg() {
    chartEl.innerHTML = '';
    const rootSvg = d3.select(chartEl)
      .append('svg')
      .attr('viewBox', `0 0 ${VIEW_W} ${VIEW_H}`);

    const defs = rootSvg.append('defs');

    // Soft phosphor glow for the CRT electron head
    const glowFilter = defs.append('filter')
      .attr('id', 'f3-crt-glow')
      .attr('x', '-80%')
      .attr('y', '-80%')
      .attr('width', '260%')
      .attr('height', '260%');
    glowFilter.append('feGaussianBlur')
      .attr('stdDeviation', '3.5')
      .attr('result', 'blur');
    const merge = glowFilter.append('feMerge');
    merge.append('feMergeNode').attr('in', 'blur');
    merge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Clip path for smooth left-to-right oscilloscope reveal of the extension
    const extClip = defs.append('clipPath')
      .attr('id', 'f3-ext-clip');
    extClip.append('rect')
      .attr('class', 'f3-ext-clip-rect')
      .attr('x', 0)
      .attr('y', -20)
      .attr('width', 0)
      .attr('height', INNER_H + 40);

    const g = rootSvg.append('g')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

    // Fixed Y domain [25, 100] so the chart never jumps vertically
    state.y = d3.scaleLinear().domain([25, 100]).range([INNER_H, 0]);

    state.layers = {
      defs,
      grid: g.append('g').attr('class', 'f3-grid'),
      rails: g.append('g').attr('class', 'f3-rails'),
      baseline: g.append('g').attr('class', 'f3-baseline-layer'),
      paths: g.append('g').attr('class', 'f3-paths'),
      nodes: g.append('g').attr('class', 'f3-nodes'),
      xAxis: g.append('g').attr('class', 'f3-axis').attr('transform', `translate(0,${INNER_H})`),
      yAxis: g.append('g').attr('class', 'f3-axis'),
      beam: g.append('g').attr('class', 'f3-beam-layer').style('pointer-events', 'none')
    };

    // Grid & Y-axis (fixed)
    state.layers.grid.call(
      d3.axisLeft(state.y).tickValues([30, 40, 50, 60, 70, 80, 90, 100]).tickSize(-INNER_W).tickFormat('')
    );
    state.layers.yAxis.call(
      d3.axisLeft(state.y).tickValues([30, 40, 50, 60, 70, 80, 90, 100])
    );

    g.append('text')
      .attr('class', 'f3-axis-title')
      .attr('x', -INNER_H / 2)
      .attr('y', -40)
      .attr('transform', 'rotate(-90)')
      .attr('text-anchor', 'middle')
      .text('Score (0–100)');

    // Top-rail scope brackets (placed cleanly in MARGIN.top, above y = 100)
    state.layers.rails.append('path').attr('class', 'f3-bracket-line is-inits');
    state.layers.rails.append('text').attr('class', 'f3-bracket-lbl is-inits').attr('text-anchor', 'middle');
    state.layers.rails.append('path').attr('class', 'f3-bracket-line is-warmup').attr('opacity', 0);
    state.layers.rails.append('text').attr('class', 'f3-bracket-lbl is-warmup').attr('text-anchor', 'middle').attr('opacity', 0);
    state.layers.rails.append('line').attr('class', 'f3-scope-divider').attr('opacity', 0);
    state.layers.rails.append('text').attr('class', 'f3-v5-tag').attr('text-anchor', 'middle').text('v5 ($0.10 cap)');

    // Naive baseline
    const baseGroup = state.layers.baseline.append('g').style('cursor', 'pointer');
    baseGroup.append('line').attr('class', 'f3-baseline');
    baseGroup.append('line').attr('class', 'f3-baseline-hit').attr('stroke', 'transparent').attr('stroke-width', 14);
    baseGroup.append('text').attr('class', 'f3-baseline-lbl');

    const baseline = state.data.naive_baseline;
    baseGroup
      .on('mousemove', (event) => {
        showTip(event, [
          `<b>${escHtml(baseline.label)}</b>`,
          `score: <b>${baseline.score.toFixed(2)}</b>`,
          `tokens: ${fmtNum(baseline.tokens)} · HB: ${fmtNum(baseline.hb)}`,
          `setup: ${escHtml(baseline.guess_removed)}`
        ].join('<br>'));
      })
      .on('mouseleave', hideTip)
      .on('click', () => {
        state.selectedId = baseline.id;
        syncSelection();
        renderDetail(baseline);
      });

    // Paths: solid inits + clipped extension group (bridge + warmup) + hidden guide path for getPointAtLength
    state.layers.paths.append('path').attr('class', 'f3-path');
    const extPaths = state.layers.paths.append('g')
      .attr('class', 'f3-ext-paths')
      .attr('clip-path', 'url(#f3-ext-clip)');
    extPaths.append('path').attr('class', 'f3-path-bridge');
    extPaths.append('path').attr('class', 'f3-path-warmup');
    state.layers.paths.append('path')
      .attr('class', 'f3-trace-guide')
      .attr('fill', 'none')
      .attr('stroke', 'none');

    // Electron beam head dot
    state.layers.beam.append('circle')
      .attr('class', 'f3-electron-head')
      .attr('r', 4.5)
      .attr('filter', 'url(#f3-crt-glow)')
      .attr('opacity', 0);

    state.svgReady = true;
  }

  function syncSelection() {
    if (!state.layers) return;
    state.layers.nodes.selectAll('.f3-node')
      .classed('is-selected', (d) => d.id === state.selectedId);
  }

  function buildXScale(mode) {
    const activeRows = mode === 'extended' ? state.allRows : state.initsRows;
    const x = d3.scalePoint()
      .domain(activeRows.map((d) => d.id))
      .range([28, INNER_W - 24])
      .padding(0.25);
    return { x, activeRows };
  }

  function bindNodeEvents(sel) {
    sel
      .on('mousemove', (event, d) => {
        if (d.kind === 'warmup') {
          showTip(event, [
            `<b>${escHtml(d.version)}</b> · official warm-up (${escHtml(d.date)})`,
            `score: <b>${d.score.toFixed(2)}</b> · rank <b>${escHtml(d.rank)}</b> (${d.problems} problems)`,
            escHtml(d.note)
          ].join('<br>'));
        } else {
          showTip(event, [
            `<b>${escHtml(d.label)}</b> (${escHtml(d.version)} · ${escHtml(d.model)})`,
            `score: <b>${d.score.toFixed(2)}</b> · spend: ${fmtUsd(d.spend_usd)}`,
            `tokens: ${fmtNum(d.tokens)} · HB: ${fmtNum(d.hb)}`,
            `<span style="color:var(--dim)">changed:</span> ${escHtml(d.what_changed)}`,
            `<span style="color:var(--dim)">guessing:</span> ${escHtml(d.still_guessing)}`
          ].join('<br>'));
        }
      })
      .on('mouseleave', hideTip)
      .on('click', (_, d) => {
        state.selectedId = d.id;
        syncSelection();
        renderDetail(d);
      });
  }

  function drawMark(g, d) {
    if (d.kind === 'warmup') {
      g.append('circle')
        .attr('class', 'f3-mark-outer')
        .attr('r', 10)
        .attr('fill', 'none')
        .attr('stroke', 'var(--amber-bright)')
        .attr('stroke-width', 1.4);
      g.append('circle')
        .attr('class', 'f3-mark')
        .attr('r', 5.8)
        .attr('fill', 'var(--accent)')
        .attr('stroke', 'var(--bg)')
        .attr('stroke-width', 1.5);
      return;
    }

    const isQwen = d.model.toLowerCase().includes('qwen');
    if (isQwen) {
      g.append('rect')
        .attr('class', 'f3-mark')
        .attr('x', -6)
        .attr('y', -6)
        .attr('width', 12)
        .attr('height', 12)
        .attr('rx', 1.5)
        .attr('transform', 'rotate(45)')
        .attr('fill', 'var(--amber-bright)')
        .attr('stroke', 'var(--bg)')
        .attr('stroke-width', 1.5);
    } else {
      g.append('circle')
        .attr('class', 'f3-mark')
        .attr('r', 6.2)
        .attr('fill', 'var(--accent)')
        .attr('stroke', 'var(--bg)')
        .attr('stroke-width', 1.5);
    }
  }

  function updateChart(isInitial) {
    const mode = state.mode;
    const isExt = mode === 'extended';
    const { x, activeRows } = buildXScale(mode);
    const y = state.y;
    state.x = x;

    const L = state.layers;
    const durSlide = isInitial ? 0 : DUR_SLIDE;
    const tSlide = d3.transition().duration(durSlide).ease(d3.easeCubicOut);

    // Cancel any running beam animation cleanly
    L.beam.select('.f3-electron-head').interrupt();
    L.defs.select('.f3-ext-clip-rect').interrupt();

    // Ensure valid selection
    const allSelectable = [...activeRows, state.data.naive_baseline];
    if (!state.selectedId || !allSelectable.some((r) => r.id === state.selectedId)) {
      state.selectedId = isExt ? state.warmupRows[state.warmupRows.length - 1].id : 'qwen38-v5';
    }

    // 1. X-Axis
    const labelMap = new Map(activeRows.map((d) => [d.id, d.label]));
    L.xAxis.transition(tSlide)
      .call(d3.axisBottom(x).tickFormat((id) => labelMap.get(id) || id))
      .on('end', () => {
        L.xAxis.selectAll('text')
          .attr('dy', '0.85em')
          .attr('transform', 'rotate(-16)')
          .style('text-anchor', 'end');
      });

    L.xAxis.selectAll('text')
      .attr('dy', '0.85em')
      .attr('transform', 'rotate(-16)')
      .style('text-anchor', 'end');

    // 2. Top-rail scope brackets & subtle divider
    const xInitsStart = x('luna-blank') - 14;
    const xInitsEnd = x('qwen38-v5') + 14;
    const xFirstWarmup = isExt ? x(state.warmupRows[0].id) : INNER_W;
    const xLastWarmup = isExt ? x(state.warmupRows[state.warmupRows.length - 1].id) + 14 : INNER_W;
    const dividerX = isExt ? (x('qwen38-v5') + xFirstWarmup) / 2 : INNER_W;

    L.rails.select('.f3-bracket-line.is-inits')
      .transition(tSlide)
      .attr('d', bracketPath(xInitsStart, xInitsEnd, -20));

    L.rails.select('.f3-bracket-lbl.is-inits')
      .transition(tSlide)
      .attr('x', (xInitsStart + xInitsEnd) / 2)
      .attr('y', -27)
      .text('Core.InitsUpdatesComm (1 problem)');

    L.rails.select('.f3-v5-tag')
      .transition(tSlide)
      .attr('x', (x('luna-v5') + x('qwen38-v5')) / 2)
      .attr('y', INNER_H - 8);

    // 3. Naive baseline (spans up to dividerX when extended)
    const baseline = state.data.naive_baseline;
    const yBase = y(baseline.score);
    const baseEndX = isExt ? dividerX - 8 : INNER_W;

    L.baseline.select('.f3-baseline')
      .transition(tSlide)
      .attr('x1', 0)
      .attr('x2', baseEndX)
      .attr('y1', yBase)
      .attr('y2', yBase);

    L.baseline.select('.f3-baseline-hit')
      .transition(tSlide)
      .attr('x1', 0)
      .attr('x2', baseEndX)
      .attr('y1', yBase)
      .attr('y2', yBase);

    L.baseline.select('.f3-baseline-lbl')
      .transition(tSlide)
      .attr('x', 8)
      .attr('y', yBase - 7)
      .text(`76.72 naive baseline (${baseline.tokens} tok · ${baseline.hb} HB)`);

    // 4. Solid Inits Path
    const lineGen = d3.line()
      .x((d) => x(d.id))
      .y((d) => y(d.score));

    L.paths.select('.f3-path')
      .datum(state.initsRows)
      .transition(tSlide)
      .attr('d', lineGen);

    // 5. Nodes join
    const nodeJoin = L.nodes.selectAll('.f3-node')
      .data(activeRows, (d) => d.id);

    nodeJoin.exit()
      .transition()
      .duration(DUR_COLLAPSE)
      .style('opacity', 0)
      .remove();

    nodeJoin
      .transition(tSlide)
      .attr('transform', (d) => `translate(${x(d.id)},${y(d.score)})`);

    nodeJoin.select('.f3-stem')
      .transition(tSlide)
      .attr('y2', (d) => INNER_H - y(d.score));

    const entered = nodeJoin.enter()
      .append('g')
      .attr('class', (d) => `f3-node${d.id === state.selectedId ? ' is-selected' : ''}`)
      .attr('transform', (d) => `translate(${x(d.id)},${y(d.score)})`);

    entered.append('line')
      .attr('class', 'f3-stem')
      .attr('x1', 0)
      .attr('x2', 0)
      .attr('y1', 0)
      .attr('y2', (d) => INNER_H - y(d.score));

    entered.append('circle')
      .attr('class', 'f3-halo')
      .attr('r', (d) => (d.kind === 'warmup' ? 14 : 12));

    entered.each(function (d) {
      drawMark(d3.select(this), d);
    });

    entered.append('text')
      .attr('class', 'f3-score-lbl')
      .attr('x', 0)
      .attr('y', (d) => (d.id === 'luna-v4' || d.id === 'luna-v2' ? 20 : -14))
      .attr('text-anchor', 'middle')
      .text((d) => d.score.toFixed(2));

    entered.filter((d) => d.kind === 'warmup')
      .append('text')
      .attr('class', 'f3-rank-lbl')
      .attr('x', 0)
      .attr('y', 22)
      .attr('text-anchor', 'middle')
      .text((d) => `rank ${d.rank}`);

    bindNodeEvents(entered);

    // 6. Extension trace + oscilloscope electron-head animation
    const clipRect = L.defs.select('.f3-ext-clip-rect');
    const beamDot = L.beam.select('.f3-electron-head');
    const dividerLine = L.rails.select('.f3-scope-divider');
    const warmupBracket = L.rails.select('.f3-bracket-line.is-warmup');
    const warmupLabel = L.rails.select('.f3-bracket-lbl.is-warmup');

    if (!isExt) {
      L.paths.select('.f3-ext-paths').transition().duration(DUR_COLLAPSE).style('opacity', 0);
      dividerLine.transition().duration(DUR_COLLAPSE).attr('opacity', 0);
      warmupBracket.transition().duration(DUR_COLLAPSE).attr('opacity', 0);
      warmupLabel.transition().duration(DUR_COLLAPSE).attr('opacity', 0);
      beamDot.attr('opacity', 0);
    } else {
      const lastInits = state.initsRows[state.initsRows.length - 1];
      const bridgeRows = [lastInits, state.warmupRows[0]];
      const traceRows = [lastInits, ...state.warmupRows];

      L.paths.select('.f3-ext-paths').style('opacity', 1);
      L.paths.select('.f3-path-bridge').datum(bridgeRows).attr('d', lineGen);
      L.paths.select('.f3-path-warmup').datum(state.warmupRows).attr('d', lineGen);

      const guidePath = L.paths.select('.f3-trace-guide').datum(traceRows).attr('d', lineGen);
      const pathNode = guidePath.node();
      const totalLen = pathNode ? pathNode.getTotalLength() : 0;

      // Position top-rail warm-up bracket & subtle divider
      dividerLine
        .attr('x1', dividerX)
        .attr('x2', dividerX)
        .attr('y1', -10)
        .attr('y2', INNER_H);

      warmupBracket
        .attr('d', bracketPath(xFirstWarmup - 14, xLastWarmup, -20));

      warmupLabel
        .attr('x', (xFirstWarmup - 14 + xLastWarmup) / 2)
        .attr('y', -27)
        .text('Official warm-up (15 problems)');

      const enteredWarmup = entered.filter((d) => d.kind === 'warmup');

      if (REDUCED_MOTION) {
        clipRect.attr('x', x(lastInits.id)).attr('width', INNER_W);
        dividerLine.attr('opacity', 0.7);
        warmupBracket.attr('opacity', 0.85);
        warmupLabel.attr('opacity', 0.95);
        enteredWarmup.style('opacity', 1);
        beamDot.attr('opacity', 0);
      } else {
        const startX = x(lastInits.id);
        clipRect.attr('x', startX).attr('width', 0);
        enteredWarmup.style('opacity', 0);

        // Precompute exact X thresholds for each warm-up node
        const nodeMeta = [];
        enteredWarmup.each(function (d) {
          nodeMeta.push({
            sel: d3.select(this),
            xPos: x(d.id),
            lit: false
          });
        });

        dividerLine
          .attr('opacity', 0)
          .transition()
          .delay(DUR_TRACE_DELAY)
          .duration(260)
          .attr('opacity', 0.7);

        warmupBracket
          .attr('opacity', 0)
          .transition()
          .delay(DUR_TRACE_DELAY + 160)
          .duration(260)
          .attr('opacity', 0.85);

        warmupLabel
          .attr('opacity', 0)
          .transition()
          .delay(DUR_TRACE_DELAY + 160)
          .duration(260)
          .attr('opacity', 0.95);

        // Single fluid oscilloscope trace driven by pathNode.getPointAtLength
        beamDot
          .attr('cx', startX)
          .attr('cy', y(lastInits.score))
          .attr('opacity', 0)
          .transition()
          .delay(DUR_TRACE_DELAY)
          .duration(50)
          .attr('opacity', 1)
          .transition()
          .duration(DUR_TRACE)
          .ease(d3.easeCubicInOut)
          .tween('oscilloscope', function () {
            return function (t) {
              if (!pathNode || totalLen <= 0) return;
              const pt = pathNode.getPointAtLength(t * totalLen);
              beamDot.attr('cx', pt.x).attr('cy', pt.y);
              clipRect.attr('width', Math.max(0, pt.x - startX));

              for (const m of nodeMeta) {
                if (!m.lit && pt.x >= m.xPos - 2) {
                  m.lit = true;
                  m.sel.transition().duration(160).style('opacity', 1);
                }
              }
            };
          })
          .transition()
          .duration(180)
          .attr('opacity', 0);
      }
    }

    syncSelection();
    renderLegend();
    updateCaption();

    const selected = allSelectable.find((r) => r.id === state.selectedId);
    renderDetail(selected);
  }

  function initModeSwitcher() {
    const btns = document.querySelectorAll('[data-mode]');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-mode');
        if (nextMode === state.mode) return;
        state.mode = nextMode;
        btns.forEach((b) => {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === nextMode));
        });
        hideTip();
        updateChart(false);
      });
    });
  }

  initThemeControls();
  initModeSwitcher();

  fetch(DATA_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      state.data = data;
      data.naive_baseline.kind = 'baseline';
      state.initsRows = data.inits_ladder.map((d) => ({ ...d, kind: 'inits' }));
      state.warmupRows = data.warmup_official.map((d) => ({
        ...d,
        id: d.version,
        label: d.version,
        kind: 'warmup'
      }));
      state.allRows = [...state.initsRows, ...state.warmupRows];
      initSvg();
      updateChart(true);
    })
    .catch((err) => {
      chartEl.innerHTML = `<p style="color:var(--amber-err);margin:0;">Failed to load ${DATA_URL}: ${escHtml(err.message)}</p>`;
    });
})();
