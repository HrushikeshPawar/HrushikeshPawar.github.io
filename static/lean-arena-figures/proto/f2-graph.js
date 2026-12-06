// F2: one run's candidate graph. Requires d3 v7 (vendor/d3.v7.9.0.min.js).
(function () {
  "use strict";

  const DATA_URL = "../data/putnam_1988_a2/f2-graph.json";
  const REPLAY_MS = 8000;
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Pure Amber Phosphor actor groups: CSS colour token + distinct SVG shape.
  const GROUPS = [
    { key: "sol", label: "Sol", sym: d3.symbolCircle, css: "--accent", op: 1.0 },
    { key: "trim", label: "trim · job1", sym: d3.symbolSquare, css: "--amber-bright", op: 0.92 },
    { key: "island-job4", label: "token · job4", sym: d3.symbolTriangle, css: "--amber-mid", op: 0.88 },
    { key: "island-job3", label: "hb · job3", sym: d3.symbolCross, css: "--ink", op: 0.82 },
    { key: "island-job2", label: "family · job2", sym: "ring", css: "--amber-muted", op: 0.95 },
    { key: "job5", label: "merge/follow · job5", sym: d3.symbolWye, css: "--amber-mid", op: 0.85 },
    { key: "reference", label: "n1 reference", sym: "target", css: "--ink", op: 1.0 },
  ];
  const GROUP_BY_KEY = Object.fromEntries(GROUPS.map((g) => [g.key, g]));

  const METRICS = {
    tokens: { label: "tokens ↓ fewer is better (log)", shortLabel: "tokens ↓ (log)", key: "tokens", log: true },
    score: { label: "score ↑ higher is better", shortLabel: "score ↑", key: "score", log: false },
    hb: { label: "heartbeats ↓ fewer is better (log)", shortLabel: "heartbeats ↓ (log)", key: "hb", log: true },
  };

  const fmtInt = d3.format(",");
  const state = {
    metric: "tokens",
    fullScoreRange: false,
    hidden: new Set(),
    sel: null,
    hover: null,
    revealSec: Infinity,
  };

  let D = null;
  let nodeById = {};
  let nonPortableBestIds = new Set();
  let maxSec = 0;
  let replayTimer = null;
  let lastWidth = 0;

  // Cached per-draw references for fast hover lineage updates
  let currentEdgeLayer = null;
  let currentPos = null;
  let currentVisIds = null;

  const $ = (sel) => document.querySelector(sel);
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const signed = (v) => (v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "±") + fmtInt(Math.abs(v)));
  const mmss = (s) => {
    const m = Math.floor(s / 60);
    const r = Math.round(s - m * 60);
    return `${m}:${String(r).padStart(2, "0")}`;
  };
  const groupColour = (key) => cssVar(GROUP_BY_KEY[key].css);

  function el(tag, text, cls) {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function metricValue(n) {
    return state.metric === "tokens" ? n.tokens : n.hb;
  }

  // ---------- setup ----------
  function init(data) {
    D = data;
    nodeById = Object.fromEntries(D.nodes.map((n) => [n.id, n]));
    maxSec = d3.max(D.nodes, (n) => n.t);

    // Identify non-portable bests (nodes that beat running portable max score but lack new_best === true)
    nonPortableBestIds = new Set();
    let runningPortableMax = -Infinity;
    const sorted = D.nodes.slice().sort((a, b) => a.t - b.t);
    for (const n of sorted) {
      if (!n.closed || n.score == null) continue;
      if (n.new_best === true) {
        if (n.score > runningPortableMax) runningPortableMax = n.score;
      } else if (n.score > runningPortableMax) {
        nonPortableBestIds.add(n.id);
      }
    }

    buildLegend();
    buildCaption();
    bindControls();
    new ResizeObserver(() => {
      const w = $("#figure").clientWidth;
      if (w !== lastWidth) {
        lastWidth = w;
        draw();
      }
    }).observe($("#figure"));
    draw();
  }

  function drawActorGlyph(svg, g, size) {
    const colour = groupColour(g.key);
    if (g.sym === "target") {
      svg.append("circle").attr("r", 4).attr("fill", "none").attr("stroke", colour).attr("stroke-width", 1.6);
      svg.append("circle").attr("r", 1.4).attr("fill", colour);
    } else if (g.sym === "ring") {
      svg.append("circle").attr("r", 3.6).attr("fill", cssVar("--bg")).attr("stroke", colour).attr("stroke-width", 1.8);
    } else {
      svg.append("path")
        .attr("d", d3.symbol().type(g.sym).size(size)())
        .attr("fill", colour)
        .attr("opacity", g.op);
    }
  }

  function buildLegend() {
    const box = $("#legend");
    box.textContent = "";
    for (const g of GROUPS) {
      const info = D.jobs[g.key];
      if (!info) continue;
      const btn = el("button", null, "ap-chip");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(!state.hidden.has(g.key)));
      btn.dataset.group = g.key;
      const svg = d3.create("svg").attr("class", "glyph").attr("width", 12).attr("height", 12).attr("viewBox", "-6 -6 12 12");
      drawActorGlyph(svg, g, 24);
      btn.appendChild(svg.node());
      btn.appendChild(el("span", `${g.label} ${info.count}`));
      btn.addEventListener("click", () => {
        if (state.hidden.has(g.key)) state.hidden.delete(g.key);
        else state.hidden.add(g.key);
        btn.setAttribute("aria-pressed", String(!state.hidden.has(g.key)));
        draw();
      });
      box.appendChild(btn);
    }
  }

  function buildCaption() {
    const c = D.counts;
    const mins = (D.run.duration_s / 60).toFixed(1);
    $("#caption").textContent =
      `Every mark is a proof attempt (${c.closed_agent} closed, ${c.not_closed} did not close along the baseline). ` +
      `Diamond halo = portable new_best; dashed hollow ring = non-portable best (e.g. n39, n62). ` +
      `Hover or click any mark to reveal its parent→child lineage. ${mins} min, $${D.run.spent_usd.toFixed(2)}.`;
  }

  function syncScoreRangeButton() {
    const btn = $("#score-range");
    btn.hidden = state.metric !== "score";
    btn.setAttribute("aria-pressed", String(state.fullScoreRange));
  }

  function bindControls() {
    document.querySelectorAll("[data-metric]").forEach((b) => {
      b.addEventListener("click", () => {
        state.metric = b.dataset.metric;
        document.querySelectorAll("[data-metric]").forEach((x) =>
          x.setAttribute("aria-pressed", String(x === b)));
        syncScoreRangeButton();
        draw();
      });
    });

    $("#score-range").addEventListener("click", () => {
      state.fullScoreRange = !state.fullScoreRange;
      syncScoreRangeButton();
      draw();
    });

    $("#replay").addEventListener("click", replay);

    const root = document.documentElement;
    const refreshTheme = () => {
      buildLegend();
      draw();
    };

    $("#theme-dark").addEventListener("click", () => {
      delete root.dataset.theme;
      $("#theme-dark").setAttribute("aria-pressed", "true");
      $("#theme-light").setAttribute("aria-pressed", "false");
      refreshTheme();
    });

    $("#theme-light").addEventListener("click", () => {
      root.dataset.theme = "light";
      $("#theme-dark").setAttribute("aria-pressed", "false");
      $("#theme-light").setAttribute("aria-pressed", "true");
      refreshTheme();
    });

    $("#crt-toggle").addEventListener("click", () => {
      const nextOn = root.dataset.crt !== "on";
      if (nextOn) root.dataset.crt = "on";
      else delete root.dataset.crt;
      $("#crt-toggle").setAttribute("aria-pressed", String(nextOn));
      refreshTheme();
    });

    syncScoreRangeButton();
  }

  function replay() {
    if (replayTimer) replayTimer.stop();
    if (REDUCED) {
      state.revealSec = Infinity;
      draw();
      return;
    }
    const btn = $("#replay");
    btn.disabled = true;
    replayTimer = d3.timer((elapsed) => {
      const f = Math.min(1, elapsed / REPLAY_MS);
      state.revealSec = f * maxSec;
      draw();
      if (f >= 1) {
        replayTimer.stop();
        replayTimer = null;
        state.revealSec = Infinity;
        btn.disabled = false;
        draw();
      }
    });
  }

  // ---------- lineage helpers ----------
  function ancestorChain(id) {
    const chain = [];
    for (let cur = id; cur && nodeById[cur]; cur = nodeById[cur].parent) {
      chain.push(cur);
    }
    return chain;
  }

  function lineageEdgesFor(id) {
    if (!id || !nodeById[id]) return { edges: [], pathKeys: new Set() };
    const chain = ancestorChain(id);
    const pathKeys = new Set();
    for (let i = 0; i + 1 < chain.length; i++) {
      pathKeys.add(chain[i + 1] + ">" + chain[i]);
    }
    const chainSet = new Set(chain);
    const edges = D.edges.filter((e) => {
      if (!currentVisIds.has(e.source) || !currentVisIds.has(e.target)) return false;
      const isAncestorEdge = pathKeys.has(e.source + ">" + e.target);
      const isMergeIntoChain = e.kind === "merge" && chainSet.has(e.target);
      const isDirectChild = e.source === id;
      return isAncestorEdge || isMergeIntoChain || isDirectChild;
    });
    return { edges, pathKeys };
  }

  function renderLineageEdges() {
    if (!currentEdgeLayer || !currentPos || !currentVisIds) return;
    currentEdgeLayer.selectAll("path.edge").remove();

    const selLin = state.sel ? lineageEdgesFor(state.sel) : { edges: [], pathKeys: new Set() };
    const hovLin = state.hover && state.hover !== state.sel
      ? lineageEdgesFor(state.hover)
      : { edges: [], pathKeys: new Set() };

    const seen = new Set();
    const combined = [];
    for (const e of selLin.edges) {
      const k = e.source + ">" + e.target + ":" + e.kind;
      if (!seen.has(k)) {
        seen.add(k);
        combined.push({ edge: e, mode: "path" });
      }
    }
    for (const e of hovLin.edges) {
      const k = e.source + ">" + e.target + ":" + e.kind;
      if (!seen.has(k)) {
        seen.add(k);
        combined.push({ edge: e, mode: "hover" });
      }
    }

    currentEdgeLayer.selectAll("path.edge")
      .data(combined)
      .join("path")
      .attr("class", (d) => `edge ${d.mode}${d.edge.kind === "merge" ? " merge" : ""}`)
      .attr("d", (d) => {
        const a = currentPos(nodeById[d.edge.source]);
        const b = currentPos(nodeById[d.edge.target]);
        const xm = (a.x + b.x) / 2;
        return `M${a.x},${a.y}C${xm},${a.y} ${xm},${b.y} ${b.x},${b.y}`;
      });
  }

  // ---------- drawing ----------
  function draw() {
    const figure = $("#figure");
    const W = Math.max(280, figure.clientWidth - 16);
    const small = W < 480;
    const m = { top: 22, right: small ? 10 : 16, bottom: 28, left: small ? 42 : 58 };
    const h = small ? 225 : 295;
    const baselineY = h + 18;
    const axisY = baselineY + 14;
    const H = axisY + m.bottom;
    const innerW = W - m.left - m.right;

    const xS = d3.scaleLinear().domain([0, 15]).range([m.left, m.left + innerW]);
    const metric = METRICS[state.metric];
    const closed = D.nodes.filter((n) => n.closed);

    let yS;
    let yTicks;
    if (state.metric === "score") {
      const dom = state.fullScoreRange ? [30, 100] : [80, 95];
      yS = d3.scaleLinear().domain(dom).range([h, m.top + 14]).clamp(true);
      if (state.fullScoreRange) {
        yTicks = small ? [40, 60, 80, 100] : [30, 40, 50, 60, 70, 80, 90, 100];
      } else {
        yTicks = [80, 85, 90, 95];
      }
    } else {
      const vals = closed.map((n) => n[metric.key]);
      const lo = d3.min(vals) * 0.85;
      const hi = d3.max(vals) * 1.15;
      yS = d3.scaleLog().domain([lo, hi]).range([h, m.top]).clamp(true);
      yTicks = (state.metric === "tokens" ? [200, 500, 1000, 2000] : [5000, 10000, 20000, 50000])
        .filter((v) => v >= lo && v <= hi);
    }

    const pos = (n) => {
      const x = xS(n.t / 60);
      if (!n.closed) return { x, y: baselineY };
      if (state.metric === "score") {
        return { x, y: n.score == null ? m.top + 4 : yS(n.score) };
      }
      return { x, y: yS(metricValue(n)) };
    };

    const visible = (n) => !state.hidden.has(n.actor_group) && n.t <= state.revealSec;
    const vis = D.nodes.filter(visible);
    const visIds = new Set(vis.map((n) => n.id));
    currentPos = pos;
    currentVisIds = visIds;

    const chain = state.sel ? ancestorChain(state.sel) : [];
    const chainSet = new Set(chain);

    const svg = d3.select("#chart").html("").append("svg")
      .attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);
    const defs = svg.append("defs");
    const glow = defs.append("filter").attr("id", "glow")
      .attr("x", "-30%").attr("y", "-30%").attr("width", "160%").attr("height", "160%");
    glow.append("feGaussianBlur").attr("stdDeviation", 2.2).attr("result", "b");
    const feMerge = glow.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "b");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    // Gridlines and y-axis
    const grid = svg.append("g");
    yTicks.forEach((v) => grid.append("line")
      .attr("x1", m.left).attr("x2", m.left + innerW)
      .attr("y1", yS(v)).attr("y2", yS(v))
      .attr("stroke", cssVar("--rule")).attr("stroke-opacity", 0.65));

    const yAxis = d3.axisLeft(yS).tickValues(yTicks).tickSize(0)
      .tickFormat(state.metric === "score" ? d3.format("d") : d3.format("~s"));
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`)
      .call(yAxis).call((g) => g.select(".domain").remove());
    svg.append("text").attr("class", "axis-label").attr("x", m.left).attr("y", 12)
      .text(small ? metric.shortLabel : metric.label);

    if (state.metric === "score") {
      svg.append("line").attr("class", "unscored-rule")
        .attr("x1", m.left).attr("x2", m.left + innerW)
        .attr("y1", m.top + 4).attr("y2", m.top + 4);
      svg.append("text").attr("class", "lane-label").attr("text-anchor", "end")
        .attr("x", m.left + innerW - 2).attr("y", m.top + 14).text("unscored");
    }

    // Baseline strip for failed attempts (label sits inside empty 0..1.8m zone so it never clips)
    svg.append("line").attr("class", "lane-rule")
      .attr("x1", m.left).attr("x2", m.left + innerW)
      .attr("y1", baselineY).attr("y2", baselineY);
    svg.append("text").attr("class", "lane-label").attr("text-anchor", "start")
      .attr("x", m.left + 2).attr("y", baselineY - 5).text("did not close");

    // X axis
    const xTicks = small ? [0, 5, 10, 15] : [0, 2, 4, 6, 8, 10, 12, 14];
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${axisY})`)
      .call(d3.axisBottom(xS).tickValues(xTicks).tickSize(3).tickFormat((d) => d + "m"))
      .call((g) => g.select(".domain").attr("stroke", cssVar("--rule")));
    svg.append("text").attr("class", "axis-label").attr("text-anchor", "end")
      .attr("x", m.left + innerW).attr("y", axisY + 24).text("minutes into run");

    // Lineage edges layer (populated ONLY on hover or click)
    currentEdgeLayer = svg.append("g").attr("class", "edges");
    renderLineageEdges();

    // Portable-best staircase (strictly d.new_best === true)
    const portableBest = D.nodes
      .filter((n) => n.closed && n.new_best === true && n.t <= state.revealSec)
      .sort((a, b) => a.t - b.t);
    if (portableBest.length) {
      const pts = portableBest.map((n) => {
        const p = pos(n);
        return [p.x, p.y];
      });
      const endSec = Math.min(state.revealSec, maxSec);
      pts.push([xS(endSec / 60), pts[pts.length - 1][1]]);
      svg.append("path").attr("class", "stair")
        .attr("d", d3.line().curve(d3.curveStepAfter)(pts));
    }

    // Nodes
    const nodeLayer = svg.append("g");
    for (const n of vis) {
      const p = pos(n);
      const isNonPortable = nonPortableBestIds.has(n.id);
      const cls = "node" + (n.closed ? "" : " fail") + (isNonPortable ? " non-portable" : "") + (state.sel === n.id ? " sel" : "");
      const g = nodeLayer.append("g")
        .attr("class", cls)
        .attr("transform", `translate(${p.x},${p.y})`)
        .attr("tabindex", 0);

      const colour = groupColour(n.actor_group);
      const grp = GROUP_BY_KEY[n.actor_group];

      if (!n.closed) {
        // Crisp baseline tick for failed attempt
        g.append("line")
          .attr("class", "fail-tick")
          .attr("x1", 0).attr("x2", 0)
          .attr("y1", -5).attr("y2", 5)
          .attr("stroke", colour);
        g.append("rect").attr("x", -5).attr("y", -9).attr("width", 10).attr("height", 18).attr("fill", "transparent");
      } else if (n.actor_group === "reference") {
        g.append("circle").attr("r", 5.5).attr("fill", cssVar("--bg")).attr("stroke", colour).attr("stroke-width", 2);
        g.append("circle").attr("r", 1.8).attr("fill", colour);
      } else if (isNonPortable) {
        // Hollow/dashed mark for non-portable bests (beat running max without new_best === true)
        if (grp.sym === "ring") {
          g.append("circle").attr("r", 4.2).attr("fill", cssVar("--bg"))
            .attr("stroke", colour).attr("stroke-width", 1.6).attr("stroke-dasharray", "2 1.5");
        } else {
          g.append("path").attr("d", d3.symbol().type(grp.sym).size(30)())
            .attr("fill", cssVar("--bg")).attr("stroke", colour)
            .attr("stroke-width", 1.5).attr("stroke-dasharray", "2 1.5");
        }
        g.append("circle").attr("class", "non-portable-ring").attr("r", 8.2);
      } else if (grp.sym === "ring") {
        g.append("circle").attr("r", 4.2).attr("fill", cssVar("--bg"))
          .attr("stroke", colour).attr("stroke-width", 1.8).attr("opacity", grp.op);
      } else {
        g.append("path")
          .attr("d", d3.symbol().type(grp.sym).size(n.actor_group === "sol" ? 36 : 28)())
          .attr("fill", colour).attr("opacity", grp.op)
          .attr("stroke", cssVar("--bg")).attr("stroke-width", 0.9);
      }

      if (n.new_best === true) {
        g.append("path")
          .attr("class", "best-halo")
          .attr("d", d3.symbol().type(d3.symbolDiamond).size(135)());
      }
      if (chainSet.has(n.id) && state.sel) {
        g.append("circle").attr("class", "path-node").attr("r", 11);
      }
      if (state.sel === n.id) {
        g.append("circle").attr("class", "halo").attr("r", 13.5);
      }
      if (n.closed) {
        g.append("circle").attr("r", 11).attr("fill", "transparent");
      }

      g.on("mouseenter", (ev) => { state.hover = n.id; renderLineageEdges(); hover(ev, n, true); })
        .on("mousemove", (ev) => hover(ev, n, true))
        .on("mouseleave", () => { state.hover = null; renderLineageEdges(); hover(null, null, false); })
        .on("click", (ev) => { ev.stopPropagation(); select(n.id === state.sel ? null : n.id); })
        .on("focus", () => {
          state.hover = n.id;
          renderLineageEdges();
          const r = g.node().getBoundingClientRect();
          hover({ clientX: r.left + r.width / 2, clientY: r.top }, n, true);
        })
        .on("blur", () => { state.hover = null; renderLineageEdges(); hover(null, null, false); })
        .on("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            select(n.id === state.sel ? null : n.id);
          }
        });
    }

    // Metric-aware, responsive annotations (no phone-width overlaps or clipping)
    const annSpec = getAnnotations(small, m, h);
    const annLayer = svg.append("g");
    for (const [id, a] of Object.entries(annSpec)) {
      const n = nodeById[id];
      if (!n || !visIds.has(id)) continue;
      const p = pos(n);
      const tx = Math.max(m.left + 2, Math.min(m.left + innerW - 2, p.x + a.dx));
      const ty = Math.max(m.top + 10, Math.min(h - 4, p.y + a.dy));
      annLayer.append("line").attr("class", "ann-leader")
        .attr("x1", p.x).attr("y1", p.y)
        .attr("x2", p.x + (tx - p.x) * 0.65).attr("y2", p.y + (ty - p.y) * 0.65);
      annLayer.append("text").attr("class", "ann")
        .attr("x", tx).attr("y", ty)
        .attr("text-anchor", a.anchor)
        .text(annotationText(n, small));
    }

    svg.on("click", (ev) => { if (ev.target === svg.node()) select(null); });
    renderDetail(chain);
  }

  function getAnnotations(small) {
    if (state.metric === "score") {
      return {
        n1: { dx: 8, dy: 14, anchor: "start" },
        n14: { dx: 8, dy: -8, anchor: "start" },
        n80: { dx: -8, dy: small ? 14 : 15, anchor: "end" },
        n107: { dx: -8, dy: -10, anchor: "end" },
      };
    }
    return {
      n1: { dx: 9, dy: 4, anchor: "start" },
      n14: { dx: 8, dy: -8, anchor: "start" },
      n80: { dx: -8, dy: small ? -18 : -14, anchor: "end" },
      n107: { dx: -8, dy: -8, anchor: "end" },
    };
  }

  function annotationText(n, small) {
    if (n.actor_group === "reference") {
      return small ? `n1 ref · ${fmtInt(n.tokens)} tok` : `n1 ref · ${fmtInt(n.tokens)} tok · ${fmtInt(n.hb)} HB`;
    }
    if (n.id === "n107") return small ? `n107 best` : `n107 best · ${n.tokens} tok, ${n.score}`;
    if (n.id === "n14") return small ? `n14 · hb` : `n14 · hb · ${n.tokens} tok, ${n.score}`;
    if (n.id === "n80") return small ? `n80 · trim` : `n80 · trim · ${n.tokens} tok`;
    return n.id;
  }

  // ---------- tooltip ----------
  function hover(ev, n, on) {
    const tip = $("#tip");
    if (!on || !n) { tip.classList.remove("on"); return; }
    tip.textContent = "";
    const head = el("div", null);
    head.appendChild(el("b", n.id));
    const badge = n.new_best === true ? " · portable best" : (nonPortableBestIds.has(n.id) ? " · non-portable best" : "");
    head.appendChild(document.createTextNode("  " + actorName(n) + badge));
    tip.appendChild(head);
    if (n.actor_group === "reference") {
      tip.appendChild(el("div", `tokens ${fmtInt(n.tokens)} · HB ${fmtInt(n.hb)} · unscored reference`));
    } else if (n.closed) {
      tip.appendChild(el("div", `tokens ${fmtInt(n.tokens)} · HB ${fmtInt(n.hb)} · score ${n.score}`));
      tip.appendChild(el("div", `Δ vs parent: tokens ${signed(n.d_tokens)} · HB ${signed(n.d_hb)}`, "k"));
    } else {
      tip.appendChild(el("div", `did not close · tokens ${fmtInt(n.tokens)} · HB ${fmtInt(n.hb)}`));
    }
    if (n.move) tip.appendChild(el("div", n.move, "mv"));
    tip.classList.add("on");
    const fig = $("#figure").getBoundingClientRect();
    const tw = tip.offsetWidth;
    let left = ev.clientX - fig.left + 14;
    if (left + tw > fig.width - 4) left = ev.clientX - fig.left - tw - 14;
    tip.style.left = Math.max(4, left) + "px";
    tip.style.top = (ev.clientY - fig.top + 14) + "px";
  }

  function actorName(n) {
    switch (n.actor_group) {
      case "sol": return "Sol (orchestrator)";
      case "trim": return "trim · job1";
      case "island-job2": return "family · job2";
      case "island-job3": return "hb · job3";
      case "island-job4": return "token · job4";
      case "job5": return "merge/follow · job5";
      default: return "reference";
    }
  }

  // ---------- selection and detail panel ----------
  function select(id) {
    state.sel = id;
    draw();
  }

  function renderDetail(chain) {
    const box = $("#detail");
    box.textContent = "";
    if (!state.sel) {
      box.appendChild(el("p", "Click a mark to see its proof, its measurements and the path back to n1. Hover to reveal lineage edges and a quick read.", "empty"));
      return;
    }
    const n = nodeById[state.sel];
    const tag = n.new_best === true ? " · portable new best" : (nonPortableBestIds.has(n.id) ? " · non-portable best" : "");
    box.appendChild(el("h2", `${n.id} · ${actorName(n)}${tag}`));
    const dl = document.createElement("dl");
    const row = (k, v) => { dl.appendChild(el("dt", k)); dl.appendChild(el("dd", v)); };
    row("time", `${mmss(n.t)} into run`);
    row("tokens", n.actor_group === "reference" ? fmtInt(n.tokens) : `${fmtInt(n.tokens)}  (Δ ${signed(n.d_tokens)})`);
    row("heartbeats", n.actor_group === "reference" ? fmtInt(n.hb) : `${fmtInt(n.hb)}  (Δ ${signed(n.d_hb)})`);
    row("score", n.score == null ? (n.closed ? "none (reference)" : "none (did not close)") : String(n.score));
    row("outcome", n.outcome || "—");
    row("parent", n.parent || "—");
    const merged = D.edges.filter((e) => e.kind === "merge" && e.target === n.id).map((e) => e.source);
    if (merged.length) row("merged from", merged.join(", "));
    row("move", n.move || "—");
    row("path to n1", chain.slice().reverse().join(" → "));
    box.appendChild(dl);
    box.appendChild(el("pre", n.proof_text || "(no proof text recorded)"));
    if (n.proof_text_truncated) box.appendChild(el("p", "Proof text is truncated in the source record.", "note"));
    const btn = el("button", "clear selection", "ap-btn");
    btn.type = "button";
    btn.style.marginTop = "8px";
    btn.addEventListener("click", () => select(null));
    box.appendChild(btn);
  }

  // ---------- boot ----------
  fetch(DATA_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${DATA_URL}`);
      return r.json();
    })
    .then(init)
    .catch((err) => {
      const box = $("#detail");
      box.textContent = "";
      box.appendChild(el("p", "Could not load data: " + err.message, "empty"));
    });
})();
