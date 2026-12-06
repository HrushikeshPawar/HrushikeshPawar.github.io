(function () {
  'use strict';

  const DATA_URL = '../data/f4-exchange.json';
  const VIEW_W = 920;
  const VIEW_H = 500;
  const MARGIN = { top: 28, right: 34, bottom: 52, left: 68 };
  const ISO_RATES = [10, 25, 50, 100];

  const PROJECT_STYLE = {
    strata: { symbol: d3.symbolCircle, fill: 'var(--amber-bright)', size: 60 },
    cslib: { symbol: d3.symbolSquare, fill: 'var(--accent)', size: 58 },
    physlib: { symbol: d3.symbolDiamond, fill: 'var(--amber-mid)', size: 64 },
    putnambench: { symbol: d3.symbolTriangle, fill: 'var(--amber-err)', size: 64 },
    arklib: { symbol: d3.symbolCross, fill: 'var(--ink)', size: 62 },
    leanpool: { symbol: d3.symbolStar, fill: 'var(--amber-muted)', size: 68 }
  };

  const state = {
    problems: [],
    project: 'all',
    selected: null,
    dTok: 0,
    dHb: 0
  };

  const chartEl = document.getElementById('f4-chart');
  const tipEl = document.getElementById('f4-tip');
  const countEl = document.getElementById('f4-count');

  const simNameEl = document.getElementById('sim-name');
  const simMetaEl = document.getElementById('sim-meta');
  const simDTokRange = document.getElementById('sim-dtok-range');
  const simDTokNum = document.getElementById('sim-dtok-num');
  const simDHbRange = document.getElementById('sim-dhb-range');
  const simDHbNum = document.getElementById('sim-dhb-num');
  const simTokTermEl = document.getElementById('sim-tok-term');
  const simHbTermEl = document.getElementById('sim-hb-term');
  const simDeltaEl = document.getElementById('sim-delta');
  const simRateEl = document.getElementById('sim-rate');
  const simResetBtn = document.getElementById('sim-reset');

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

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtCompact(v) {
    if (v >= 1e6) return `${(v / 1e6).toFixed(v % 1e6 === 0 ? 0 : 1)}M`;
    if (v >= 1e3) return `${(v / 1e3).toFixed(v % 1e3 === 0 ? 0 : 1)}k`;
    return String(v);
  }

  function fmtSigned(v, decimals) {
    const sign = v > 0 ? '+' : v < 0 ? '−' : '+';
    return `${sign}${Math.abs(v).toFixed(decimals)}`;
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

  function updateSimulatorUI() {
    const p = state.selected;
    if (!p) return;

    const tokTerm = (-state.dTok / p.ref_tokens) * (100 / 3);
    const hbTerm = (-state.dHb / p.ref_hb) * (100 / 3);
    const delta = tokTerm + hbTerm;

    simTokTermEl.textContent = `token term: ${fmtSigned(tokTerm, 3)} pts`;
    simHbTermEl.textContent = `HB term: ${fmtSigned(hbTerm, 3)} pts`;
    simDeltaEl.textContent = `${fmtSigned(delta, 3)} pts`;

    simDeltaEl.classList.remove('is-pos', 'is-neg');
    if (delta > 0.0005) simDeltaEl.classList.add('is-pos');
    else if (delta < -0.0005) simDeltaEl.classList.add('is-neg');

    simRateEl.textContent =
      `1 tok = ${p.hb_per_token.toLocaleString('en-US')} HB · 1k HB = ${p.tok_per_1k_hb.toLocaleString('en-US')} tok`;
  }

  function selectProblem(p) {
    state.selected = p;
    state.dTok = 0;
    state.dHb = 0;

    simNameEl.textContent = p.name;
    simMetaEl.textContent =
      `${p.project} · ref_tokens = ${p.ref_tokens.toLocaleString('en-US')} · ref_hb = ${p.ref_hb.toLocaleString('en-US')}`;

    const tokBound = Math.max(10, p.ref_tokens);
    simDTokRange.min = String(-p.ref_tokens);
    simDTokRange.max = String(tokBound);
    simDTokRange.step = '1';
    simDTokRange.value = '0';
    simDTokNum.value = '0';

    const hbStep = Math.max(1, Math.round(p.ref_hb / 200));
    simDHbRange.min = String(-p.ref_hb);
    simDHbRange.max = String(p.ref_hb);
    simDHbRange.step = String(hbStep);
    simDHbRange.value = '0';
    simDHbNum.value = '0';

    d3.select(chartEl)
      .selectAll('.f4-dot')
      .classed('is-selected', (d) => d.name === p.name);

    updateSimulatorUI();
  }

  function initSimulatorControls() {
    simDTokRange.addEventListener('input', () => {
      state.dTok = Number(simDTokRange.value) || 0;
      simDTokNum.value = String(state.dTok);
      updateSimulatorUI();
    });

    simDTokNum.addEventListener('input', () => {
      state.dTok = Number(simDTokNum.value) || 0;
      const min = Number(simDTokRange.min);
      const max = Number(simDTokRange.max);
      simDTokRange.value = String(Math.max(min, Math.min(max, state.dTok)));
      updateSimulatorUI();
    });

    simDHbRange.addEventListener('input', () => {
      state.dHb = Number(simDHbRange.value) || 0;
      simDHbNum.value = String(state.dHb);
      updateSimulatorUI();
    });

    simDHbNum.addEventListener('input', () => {
      state.dHb = Number(simDHbNum.value) || 0;
      const min = Number(simDHbRange.min);
      const max = Number(simDHbRange.max);
      simDHbRange.value = String(Math.max(min, Math.min(max, state.dHb)));
      updateSimulatorUI();
    });

    simResetBtn.addEventListener('click', () => {
      state.dTok = 0;
      state.dHb = 0;
      simDTokRange.value = '0';
      simDTokNum.value = '0';
      simDHbRange.value = '0';
      simDHbNum.value = '0';
      updateSimulatorUI();
    });
  }

  function resolveHeroLabels(heroes, xScale, yScale, innerW, innerH) {
    const padX = 6;
    const padY = 4;
    const boxH = 18;

    const nodes = heroes.map((d) => {
      const px = xScale(d.ref_tokens);
      const py = yScale(d.ref_hb);
      const w = Math.max(76, d.hero.length * 6.3 + 12);
      // Initial placement: offset away from edges
      let x = px > innerW * 0.65 ? px - w - 16 : px + 14;
      let y = py < innerH * 0.22 ? py + 16 : py - 24;
      x = Math.max(6, Math.min(innerW - w - 6, x));
      y = Math.max(6, Math.min(innerH - boxH - 6, y));
      return { d, px, py, x, y, w, h: boxH };
    });

    // Iterative collision resolution against other labels and anchor points
    for (let iter = 0; iter < 120; iter++) {
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const overlapX = Math.min(a.x + a.w + padX, b.x + b.w + padX) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.y + a.h + padY, b.y + b.h + padY) - Math.max(a.y, b.y);
          if (overlapX > 0 && overlapY > 0) {
            if (overlapY <= overlapX) {
              const push = overlapY * 0.55;
              if (a.y <= b.y) {
                a.y -= push;
                b.y += push;
              } else {
                a.y += push;
                b.y -= push;
              }
            } else {
              const push = overlapX * 0.55;
              if (a.x <= b.x) {
                a.x -= push;
                b.x += push;
              } else {
                a.x += push;
                b.x -= push;
              }
            }
          }
        }

        // Gentle repulsion from own and other hero anchor dots
        for (let k = 0; k < nodes.length; k++) {
          const pt = nodes[k];
          const cx = a.x + a.w / 2;
          const cy = a.y + a.h / 2;
          if (pt.px >= a.x - 8 && pt.px <= a.x + a.w + 8 && pt.py >= a.y - 8 && pt.py <= a.y + a.h + 8) {
            a.y += cy >= pt.py ? 4 : -4;
            a.x += cx >= pt.px ? 3 : -3;
          }
        }

        a.x = Math.max(6, Math.min(innerW - a.w - 6, a.x));
        a.y = Math.max(6, Math.min(innerH - a.h - 6, a.y));
      }
    }

    return nodes;
  }

  function render() {
    const problems = state.problems;
    if (!problems.length) return;

    const activeCount = state.project === 'all'
      ? problems.length
      : problems.filter((d) => d.project === state.project).length;
    countEl.textContent = `showing ${activeCount} / ${problems.length} problems`;

    chartEl.innerHTML = '';

    const innerW = VIEW_W - MARGIN.left - MARGIN.right;
    const innerH = VIEW_H - MARGIN.top - MARGIN.bottom;

    const rootSvg = d3.select(chartEl)
      .append('svg')
      .attr('viewBox', `0 0 ${VIEW_W} ${VIEW_H}`);

    const defs = rootSvg.append('defs');
    defs.append('clipPath')
      .attr('id', 'f4-plot-clip')
      .append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', innerW)
      .attr('height', innerH);

    const svg = rootSvg.append('g')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

    const x = d3.scaleLog()
      .domain([2.5, 9500])
      .range([0, innerW]);

    const y = d3.scaleLog()
      .domain([800, 6500000])
      .range([innerH, 0]);

    // Log gridlines
    svg.append('g')
      .attr('class', 'f4-grid')
      .attr('transform', `translate(0,${innerH})`)
      .call(d3.axisBottom(x).tickValues([10, 100, 1000, 5000]).tickSize(-innerH).tickFormat(''));

    svg.append('g')
      .attr('class', 'f4-grid')
      .call(d3.axisLeft(y).tickValues([1000, 10000, 100000, 1000000]).tickSize(-innerW).tickFormat(''));

    // Axes
    svg.append('g')
      .attr('class', 'f4-axis')
      .attr('transform', `translate(0,${innerH})`)
      .call(d3.axisBottom(x).tickValues([4, 10, 100, 1000, 5000]).tickFormat(fmtCompact));

    svg.append('g')
      .attr('class', 'f4-axis')
      .call(d3.axisLeft(y).tickValues([1000, 10000, 100000, 1000000, 5000000]).tickFormat(fmtCompact));

    svg.append('text')
      .attr('class', 'f4-axis-title')
      .attr('x', innerW / 2)
      .attr('y', innerH + 38)
      .attr('text-anchor', 'middle')
      .text('ref_tokens (log scale)');

    svg.append('text')
      .attr('class', 'f4-axis-title')
      .attr('x', -innerH / 2)
      .attr('y', -50)
      .attr('transform', 'rotate(-90)')
      .attr('text-anchor', 'middle')
      .text('ref_hb (log scale)');

    // Diagonal iso-exchange-rate lines (y = rate * x)
    const plotG = svg.append('g').attr('clip-path', 'url(#f4-plot-clip)');
    const [xMin, xMax] = x.domain();
    const [yMin, yMax] = y.domain();

    ISO_RATES.forEach((rate) => {
      const x1 = Math.max(xMin, yMin / rate);
      const x2 = Math.min(xMax, yMax / rate);
      if (x2 <= x1) return;

      plotG.append('line')
        .attr('class', 'f4-iso-line')
        .attr('x1', x(x1))
        .attr('y1', y(rate * x1))
        .attr('x2', x(x2))
        .attr('y2', y(rate * x2));

      // Place label near the right/top end inside the plot
      const lx = x(x2) - 6;
      const ly = y(rate * x2) + 12;
      plotG.append('text')
        .attr('class', 'f4-iso-lbl')
        .attr('x', Math.min(innerW - 6, lx))
        .attr('y', Math.max(12, Math.min(innerH - 6, ly)))
        .attr('text-anchor', 'end')
        .text(`${rate} HB/tok`);
    });

    // Scatter points
    const symGen = d3.symbol();
    const dots = plotG.selectAll('.f4-dot')
      .data(problems, (d) => d.name)
      .join('g')
      .attr('class', (d) => {
        const dimmed = state.project !== 'all' && d.project !== state.project;
        const selected = state.selected && state.selected.name === d.name;
        return `f4-dot${dimmed ? ' is-dimmed' : ''}${selected ? ' is-selected' : ''}`;
      })
      .attr('transform', (d) => `translate(${x(d.ref_tokens)},${y(d.ref_hb)})`);

    dots.append('circle')
      .attr('class', 'f4-dot-halo')
      .attr('r', 10);

    dots.append('path')
      .attr('d', (d) => {
        const st = PROJECT_STYLE[d.project] || PROJECT_STYLE.strata;
        return symGen.type(st.symbol).size(d.hero ? st.size * 1.45 : st.size)();
      })
      .attr('fill', (d) => (PROJECT_STYLE[d.project] || PROJECT_STYLE.strata).fill)
      .attr('stroke', 'var(--bg)')
      .attr('stroke-width', 1.1);

    dots
      .on('mousemove', (event, d) => {
        showTip(event, [
          `<b>${escHtml(d.short)}</b> (${escHtml(d.project)})`,
          `ref_tokens: <b>${d.ref_tokens.toLocaleString('en-US')}</b> · ref_hb: <b>${d.ref_hb.toLocaleString('en-US')}</b>`,
          `1 tok = <b>${d.hb_per_token.toLocaleString('en-US')} HB</b> · 1k HB = ${d.tok_per_1k_hb.toLocaleString('en-US')} tok`,
          d.hero ? `<span style="color:var(--amber-bright)">${escHtml(d.hero)}</span>` : ''
        ].filter(Boolean).join('<br>'));
      })
      .on('mouseleave', hideTip)
      .on('click', (_, d) => {
        selectProblem(d);
      });

    // Hero callouts with collision-free placement
    const heroes = problems.filter((d) => d.hero);
    const placed = resolveHeroLabels(heroes, x, y, innerW, innerH);

    const heroLayer = svg.append('g').attr('class', 'f4-heroes');
    const heroGroups = heroLayer.selectAll('.f4-hero-group')
      .data(placed, (n) => n.d.name)
      .join('g')
      .attr('class', (n) => {
        const dimmed = state.project !== 'all' && n.d.project !== state.project;
        return `f4-hero-group${dimmed ? ' is-dimmed' : ''}`;
      });

    heroGroups.append('line')
      .attr('class', 'f4-hero-leader')
      .attr('x1', (n) => n.px)
      .attr('y1', (n) => n.py)
      .attr('x2', (n) => Math.max(n.x, Math.min(n.x + n.w, n.px)))
      .attr('y2', (n) => Math.max(n.y, Math.min(n.y + n.h, n.py)));

    heroGroups.append('rect')
      .attr('class', 'f4-hero-box')
      .attr('x', (n) => n.x)
      .attr('y', (n) => n.y)
      .attr('width', (n) => n.w)
      .attr('height', (n) => n.h)
      .attr('rx', 2);

    heroGroups.append('text')
      .attr('class', 'f4-hero-text')
      .attr('x', (n) => n.x + n.w / 2)
      .attr('y', (n) => n.y + 12.5)
      .attr('text-anchor', 'middle')
      .text((n) => n.d.hero);
  }

  function initProjectFilters() {
    const chips = document.querySelectorAll('#f4-filters [data-project]');
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const proj = chip.getAttribute('data-project');
        if (proj === state.project) return;
        state.project = proj;
        chips.forEach((c) => {
          c.setAttribute('aria-pressed', String(c.getAttribute('data-project') === proj));
        });
        hideTip();
        render();
      });
    });
  }

  initThemeControls();
  initProjectFilters();
  initSimulatorControls();

  fetch(DATA_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      state.problems = data.problems || [];
      const defaultProb =
        state.problems.find((p) => p.name === 'putnam_1988_a2') || state.problems[0];
      render();
      if (defaultProb) selectProblem(defaultProb);
    })
    .catch((err) => {
      chartEl.innerHTML = `<p style="color:var(--amber-err);margin:0;">Failed to load ${DATA_URL}: ${escHtml(err.message)}</p>`;
    });
})();
