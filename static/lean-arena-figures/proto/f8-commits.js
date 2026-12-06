/* ==========================================================================
   F8 · 33-day commit timeline & milestones
   D3 v7 interactive timeline + intensity bar chart reading ../data/f8-commits.json
   ========================================================================== */
(function () {
  'use strict';

  const DATA_URL = '../data/f8-commits.json';

  const root = document.documentElement;
  const chartEl = document.getElementById('chart');
  const tipEl = document.getElementById('tip');
  const detailEl = document.getElementById('detail');
  const milestoneBar = document.getElementById('milestone-bar');
  const themeBtns = document.querySelectorAll('[data-theme-btn]');
  const crtBtn = document.getElementById('crt-toggle');

  const state = {
    days: [],
    totalCommits: 893,
    selectedDate: '2026-10-28' // Peak day (v9, 110 commits) selected initially
  };

  function setTheme(mode) {
    if (mode === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.removeAttribute('data-theme');
    }
    themeBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-theme-btn') === mode ? 'true' : 'false');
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

  function intensityFill(commits) {
    if (commits <= 0) return 'var(--bg)';
    if (commits <= 15) return 'var(--amber-faint)';
    if (commits <= 35) return 'var(--amber-muted)';
    if (commits <= 65) return 'var(--amber-mid)';
    return 'var(--accent)';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatShortDate(iso) {
    const parts = iso.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const m = months[Number(parts[1]) - 1] || parts[1];
    return m + ' ' + parts[2];
  }

  function renderDetail(day) {
    if (!day) return;
    const pct = ((day.commits / state.totalCommits) * 100).toFixed(1);
    const badgeHtml = day.milestone
      ? '<span class="f8-detail-badge">' + escapeHtml(day.milestone) + '</span>'
      : '<span class="f8-detail-badge is-plain">build day</span>';
    const noteHtml = day.note
      ? '<p class="f8-note"><b>Milestone note:</b> ' + escapeHtml(day.note) + '</p>'
      : '<p class="f8-note is-empty">No milestone tag recorded on this date.</p>';

    detailEl.innerHTML = [
      '<div class="f8-detail-head">',
      '  <h2 class="f8-detail-date num">' + escapeHtml(day.date) + ' · Day ' + day.dayIndex + ' of ' + state.days.length + '</h2>',
      '  ' + badgeHtml,
      '</div>',
      '<div class="f8-stats num">',
      '  <div class="f8-stat"><span class="f8-stat-k">Commits</span><span class="f8-stat-v">' + day.commits + '</span></div>',
      '  <div class="f8-stat"><span class="f8-stat-k">Share of log</span><span class="f8-stat-v">' + pct + '%</span></div>',
      '  <div class="f8-stat"><span class="f8-stat-k">Cumulative</span><span class="f8-stat-v">' + day.cumulative + ' / ' + state.totalCommits + '</span></div>',
      '  <div class="f8-stat"><span class="f8-stat-k">Campaign total (post-Day 0)</span><span class="f8-stat-v">' + day.campaignCumulative + ' / 888</span></div>',
      '</div>',
      noteHtml
    ].join('\n');
  }

  function showTip(ev, day) {
    const ms = day.milestone ? ' · <b>' + escapeHtml(day.milestone) + '</b>' : '';
    const note = day.note ? '<br>' + escapeHtml(day.note) : '';
    tipEl.innerHTML = '<b>' + escapeHtml(day.date) + '</b>' + ms + '<br>Commits: <b>' + day.commits + '</b> (cum. ' + day.cumulative + ')' + note;
    tipEl.style.display = 'block';
    moveTip(ev);
  }

  function moveTip(ev) {
    const pad = 12;
    const rect = tipEl.getBoundingClientRect();
    let x = ev.clientX + pad;
    let y = ev.clientY - rect.height - pad;
    if (x + rect.width > window.innerWidth - 8) x = ev.clientX - rect.width - pad;
    if (y < 8) y = ev.clientY + pad;
    tipEl.style.left = x + 'px';
    tipEl.style.top = y + 'px';
  }

  function hideTip() {
    tipEl.style.display = 'none';
  }

  function selectDate(dateStr) {
    state.selectedDate = dateStr;
    const day = state.days.find((d) => d.date === dateStr);
    if (day) renderDetail(day);

    d3.select(chartEl).selectAll('.f8-day-col')
      .classed('is-selected', (d) => d.date === dateStr);
    d3.select(chartEl).selectAll('.f8-pin-group')
      .classed('is-selected', (d) => d.date === dateStr);

    milestoneBar.querySelectorAll('[data-date]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-date') === dateStr ? 'true' : 'false');
    });
  }

  function buildMilestoneBar() {
    state.days.filter((d) => d.milestone).forEach((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ap-chip';
      btn.setAttribute('data-date', d.date);
      btn.setAttribute('aria-pressed', d.date === state.selectedDate ? 'true' : 'false');
      btn.textContent = d.milestone;
      btn.title = d.date + ' — ' + d.note;
      btn.addEventListener('click', () => selectDate(d.date));
      milestoneBar.appendChild(btn);
    });
  }

  function renderChart() {
    const width = 940;
    const height = 340;
    const margin = { top: 68, right: 20, bottom: 56, left: 64 };
    const innerW = width - margin.left - margin.right;
    const barH = 176;
    const stripGap = 14;
    const stripH = 22;

    const svg = d3.select(chartEl)
      .append('svg')
      .attr('viewBox', '0 0 ' + width + ' ' + height)
      .attr('width', '100%')
      .attr('height', 'auto');

    const g = svg.append('g')
      .attr('transform', 'translate(' + margin.left + ',' + margin.top + ')');

    const x = d3.scaleBand()
      .domain(state.days.map((d) => d.date))
      .range([0, innerW])
      .paddingInner(0.18)
      .paddingOuter(0.08);

    const maxCommits = d3.max(state.days, (d) => d.commits) || 110;
    const y = d3.scaleLinear()
      .domain([0, Math.ceil(maxCommits / 20) * 20])
      .range([barH, 0]);

    // Horizontal gridlines & Y-axis labels
    const yTicks = [0, 20, 40, 60, 80, 100, 120];
    g.selectAll('.f8-grid')
      .data(yTicks)
      .join('line')
      .attr('class', 'f8-grid')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (t) => y(t))
      .attr('y2', (t) => y(t));

    g.selectAll('.f8-y-lbl')
      .data(yTicks)
      .join('text')
      .attr('class', 'f8-axis-lbl f8-y-lbl')
      .attr('x', -8)
      .attr('y', (t) => y(t) + 3.5)
      .attr('text-anchor', 'end')
      .text((t) => t);

    g.append('text')
      .attr('class', 'f8-axis-lbl')
      .attr('x', -8)
      .attr('y', -12)
      .attr('text-anchor', 'end')
      .text('commits');

    // Baseline
    g.append('line')
      .attr('class', 'f8-axis-line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', barH)
      .attr('y2', barH);

    // Day columns (hit target + bar + intensity calendar cell)
    const dayCols = g.selectAll('.f8-day-col')
      .data(state.days)
      .join('g')
      .attr('class', 'f8-day-col')
      .classed('is-selected', (d) => d.date === state.selectedDate)
      .on('mouseenter', (ev, d) => showTip(ev, d))
      .on('mousemove', (ev) => moveTip(ev))
      .on('mouseleave', hideTip)
      .on('click', (_ev, d) => selectDate(d.date));

    // Invisible full-column hit target so even 0-commit days are easy to hover/click
    dayCols.append('rect')
      .attr('class', 'f8-day-hit')
      .attr('x', (d) => x(d.date))
      .attr('y', 0)
      .attr('width', x.bandwidth())
      .attr('height', barH + stripGap + stripH);

    // Commit bar
    dayCols.append('rect')
      .attr('class', (d) => (d.commits === 0 ? 'f8-bar is-zero' : 'f8-bar'))
      .attr('x', (d) => x(d.date))
      .attr('y', (d) => (d.commits === 0 ? barH - 2 : y(d.commits)))
      .attr('width', x.bandwidth())
      .attr('height', (d) => (d.commits === 0 ? 2 : barH - y(d.commits)))
      .attr('fill', (d) => (d.commits === 0 ? null : intensityFill(d.commits)));

    // Calendar intensity strip cell below the bar chart
    dayCols.append('rect')
      .attr('class', 'f8-cell')
      .attr('x', (d) => x(d.date))
      .attr('y', barH + stripGap)
      .attr('width', x.bandwidth())
      .attr('height', stripH)
      .attr('rx', 2)
      .attr('fill', (d) => intensityFill(d.commits));

    // X-axis date ticks (every ~7 days + first & last)
    const tickDates = ['2026-10-03', '2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31', '2026-11-04'];
    g.selectAll('.f8-x-lbl')
      .data(tickDates)
      .join('text')
      .attr('class', 'f8-axis-lbl f8-x-lbl')
      .attr('x', (dt) => x(dt) + x.bandwidth() / 2)
      .attr('y', barH + stripGap + stripH + 18)
      .attr('text-anchor', 'middle')
      .text(formatShortDate);

    // Milestone pins above the bars, with 2-row stagger for adjacent pins
    const milestones = state.days.filter((d) => d.milestone);
    const staggerRow = {
      'Day 0': 0,
      'v1': 1,
      'v5': 0,
      'v6': 0,
      'v7': 0,
      'v8': 0,
      'v9': 0,
      'v10': 1,
      'Campaign': 0,
      'Submit': 1
    };

    const pinGroups = g.selectAll('.f8-pin-group')
      .data(milestones)
      .join('g')
      .attr('class', 'f8-pin-group')
      .classed('is-selected', (d) => d.date === state.selectedDate)
      .on('mouseenter', (ev, d) => showTip(ev, d))
      .on('mousemove', (ev) => moveTip(ev))
      .on('mouseleave', hideTip)
      .on('click', (_ev, d) => selectDate(d.date));

    pinGroups.each(function (d) {
      const grp = d3.select(this);
      const cx = x(d.date) + x.bandwidth() / 2;
      const barTop = d.commits === 0 ? barH - 2 : y(d.commits);
      const row = staggerRow[d.milestone] || 0;
      const pillY = row === 0 ? -56 : -34;
      const pillW = Math.max(28, d.milestone.length * 7.2 + 12);
      const pillH = 18;

      grp.append('line')
        .attr('class', 'f8-pin-stem')
        .attr('x1', cx)
        .attr('x2', cx)
        .attr('y1', pillY + pillH)
        .attr('y2', barTop);

      grp.append('circle')
        .attr('class', 'f8-pin-dot')
        .attr('cx', cx)
        .attr('cy', barTop)
        .attr('r', 3);

      grp.append('rect')
        .attr('class', 'f8-pin-pill')
        .attr('x', cx - pillW / 2)
        .attr('y', pillY)
        .attr('width', pillW)
        .attr('height', pillH)
        .attr('rx', 2);

      grp.append('text')
        .attr('class', 'f8-pin-text')
        .attr('x', cx)
        .attr('y', pillY + 12.5)
        .attr('text-anchor', 'middle')
        .text(d.milestone);
    });
  }

  async function init() {
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const payload = await res.json();

      let cum = 0;
      let campCum = 0;
      state.totalCommits = payload.total_commits || 893;
      state.days = (payload.days || []).map((d, idx) => {
        cum += d.commits;
        if (idx > 0) campCum += d.commits;
        return {
          date: d.date,
          commits: d.commits,
          milestone: d.milestone,
          note: d.note,
          dayIndex: idx + 1,
          cumulative: cum,
          campaignCumulative: campCum
        };
      });

      buildMilestoneBar();
      renderChart();
      selectDate(state.selectedDate);
    } catch (err) {
      chartEl.innerHTML = '<p style="color:var(--amber-err);padding:1rem;">Failed to load ' + escapeHtml(DATA_URL) + ': ' + escapeHtml(err.message) + '</p>';
    }
  }

  init();
})();
