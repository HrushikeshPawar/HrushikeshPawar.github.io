/* F1 "The loop, replayed". Renders data/putnam_1988_a2/f1-loop.json.
   DOM is built with createElement and textContent only: no innerHTML.
   Markdown is a small subset (headings, bullets, **bold**, `code`), parsed into nodes. */
(() => {
  "use strict";

  const DATA_URL = "../data/putnam_1988_a2/f1-loop.json";
  const MINUS = "−";
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PLAY_MS = 3200;
  const CONTEXT = 2;        // unchanged lines kept around each proof change
  const FOLD_AT = 12;       // runs longer than this are folded
  const FOLD_KEEP = 4;      // lines kept at the top of a folded run
  const STATUS_GLYPH = { passed: "✓", proof_error: "✗", pending: "…", not_checked: "–" };

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  let D = null;          // the curated document
  let cur = 0;           // current beat id
  let ret = null;        // beat to return to after a dotted-number jump
  let timer = null;      // play interval
  let proofMode = "changes";  // "changes" | "full"
  const counters = {};   // harness key -> { value, raf }

  // ---- numbers -----------------------------------------------------------

  const fmt = (v, dp) => (v == null ? "—" : Number(v).toFixed(dp));
  const signed = (v, dp) => (v > 0 ? "+" : v < 0 ? MINUS : "") + Math.abs(v).toFixed(dp);

  // Count from the previous shown value to the target (up or down). No motion if reduced.
  function countTo(key, target, dp, node) {
    const prev = counters[key] || { value: null, raf: 0 };
    cancelAnimationFrame(prev.raf);
    if (REDUCED || prev.value == null || target == null || prev.value === target) {
      node.textContent = fmt(target, dp);
      counters[key] = { value: target, raf: 0 };
      return;
    }
    const from = prev.value, t0 = performance.now(), dur = 600;
    const st = { value: target, raf: 0 };
    counters[key] = st;
    const frame = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      node.textContent = fmt(from + (target - from) * e, dp);
      if (p < 1) st.raf = requestAnimationFrame(frame);
      else node.textContent = fmt(target, dp);
    };
    st.raf = requestAnimationFrame(frame);
  }

  // ---- text with dotted links ---------------------------------------------

  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Write text into parent; each token that has a source beat becomes a dotted link.
  function rich(parent, text, links) {
    const map = {};
    (links || []).forEach((l) => { map[l.token] = l.beat; });
    const toks = Object.keys(map).sort((a, b) => b.length - a.length);
    if (!toks.length || !text) { parent.append(text || ""); return; }
    const rx = new RegExp("(?<![\\w.])(" + toks.map(escRe).join("|") + ")(?!\\w)");
    text.split(rx).forEach((part, k) => {
      if (k % 2 === 0) { parent.append(part); return; }
      const b = map[part];
      const a = el("button", "dotlink", part);
      a.type = "button";
      a.title = "Jump to step " + b;
      a.addEventListener("click", () => goTo(b, cur));
      parent.append(a);
    });
  }

  // Inline subset: `code` and **bold**; everything else goes through rich().
  function inline(parent, text, links) {
    text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/).forEach((part, k) => {
      if (!part) return;
      if (k % 2 === 1 && part[0] === "`") { parent.append(el("code", "ic", part.slice(1, -1))); return; }
      if (k % 2 === 1) { const s = el("strong"); rich(s, part.slice(2, -2), links); parent.append(s); return; }
      rich(parent, part, links);
    });
  }

  // Block subset: # headings, - bullets, blank-line paragraphs. Line breaks are kept.
  const BULLET = /^\s*[-*]\s+/;
  const HEAD = /^(#{1,3})\s+(.*)$/;
  function md(parent, text, links) {
    const lines = String(text || "").replace(/\r/g, "").split("\n");
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }
      const h = HEAD.exec(line);
      if (h) {
        const p = el("p", "md-h");
        inline(p, h[2], links);
        parent.append(p);
        i++;
        continue;
      }
      if (BULLET.test(line)) {
        const ul = el("ul", "md-ul");
        while (i < lines.length && BULLET.test(lines[i])) {
          const li = el("li");
          inline(li, lines[i].replace(BULLET, ""), links);
          ul.append(li);
          i++;
        }
        parent.append(ul);
        continue;
      }
      const p = el("p", "txt");
      let first = true;
      while (i < lines.length && lines[i].trim() && !HEAD.test(lines[i]) && !BULLET.test(lines[i])) {
        if (!first) p.append(el("br"));
        inline(p, lines[i], links);
        first = false;
        i++;
      }
      parent.append(p);
    }
  }

  // Long agent text: four lines visible, with a "more" toggle.
  function clamped(parent, text, links) {
    const wrap = el("div", "clamp");
    md(wrap, text, links);
    parent.append(wrap);
    if (text.length > 220 || text.split("\n").length > 4) {
      const more = el("button", "more", "more");
      more.type = "button";
      more.addEventListener("click", () => {
        const open = wrap.classList.toggle("open");
        more.textContent = open ? "less" : "more";
      });
      parent.append(more);
    }
  }

  function sec(parent, text) { parent.append(el("p", "sec", text)); }

  // ---- navigation ----------------------------------------------------------

  function goTo(id, from) {
    if (!D) return;
    const n = D.beats.length;
    if (id < 0 || id >= n) return;
    ret = from == null ? null : from;
    render(id);
  }

  function step(d) {
    stopPlay();
    goTo(Math.max(0, Math.min(D.beats.length - 1, cur + d)), null);
  }

  function stopPlay() {
    if (timer) clearInterval(timer);
    timer = null;
    const b = $("play");
    b.textContent = "Play";
    b.setAttribute("aria-pressed", "false");
  }

  function togglePlay() {
    if (timer) { stopPlay(); return; }
    const b = $("play");
    b.textContent = "Pause";
    b.setAttribute("aria-pressed", "true");
    timer = setInterval(() => {
      if (cur >= D.beats.length - 1) { stopPlay(); return; }
      goTo(cur + 1, null);
    }, PLAY_MS);
  }

  // ---- render: track and harness -------------------------------------------

  function setParam(id) {
    const u = new URL(window.location.href);
    u.searchParams.set("step", String(id));
    history.replaceState(null, "", u);
  }

  function renderTrack() {
    const track = $("track");
    track.replaceChildren();
    D.beats.forEach((b) => {
      const kind = b.actor === "sol" ? "sol" : b.actor === "reference" ? "ref" : "worker";
      const t = el("button", "tick " + kind, String(b.id));
      t.type = "button";
      t.title = b.t_label + " · " + b.label;
      t.dataset.id = String(b.id);
      t.addEventListener("click", () => goTo(b.id, null));
      track.append(t);
    });
  }

  function renderHarness(b) {
    const ref = D.reference;
    const s = b.state;
    const c = s.current, best = s.best;
    countTo("tok", c.tokens, 0, $("v-tok"));
    countTo("hb", c.hb, 0, $("v-hb"));
    countTo("score", c.score, 2, $("v-score"));
    countTo("best", best.score, 2, $("v-best"));
    $("s-tok").textContent = c.node + " · vs ref " + signed(c.tokens - ref.tokens, 0);
    $("s-hb").textContent = c.node + " · vs ref " + signed(c.hb - ref.hb, 0);
    $("s-score").textContent = c.score == null ? "" : c.node + " · ref " + fmt(ref.score, 2);
    $("s-best").textContent = best.node + " · " + best.tokens + " tok · " + best.hb + " HB";
  }

  // ---- render: agent pane --------------------------------------------------

  // Short summary of a code run: what it did, in words. The code itself stays collapsed.
  function actionSummary(parent, act) {
    const dl = el("dl", "act");
    const row = (k, v) => {
      if (v == null || v === "") return;
      dl.append(el("dt", null, k), el("dd", null, v));
    };
    row("tools", act.tools.join(", "));
    row("worked on", act.nodes.join(", "));
    if (act.from.join() !== act.nodes.join()) row("built from", act.from.join(", "));
    if (act.drafts != null) row("new drafts", String(act.drafts));
    row("idea", act.idea);
    row("move", act.move);
    row("when", act.when);
    if (act.edits.length) {
      const n = act.edits.length;
      row("edits", n + (n === 1 ? " replacement" : " replacements"));
    }
    parent.append(dl);
    if (act.edits.length) {
      const ul = el("ul", "edits");
      act.edits.slice(0, 2).forEach((e) => {
        const li = el("li");
        li.append(el("code", "ic", short(e.old)), " → ", el("code", "ic", short(e.new)));
        ul.append(li);
      });
      parent.append(ul);
    }
  }

  // Multi-line text: each line trimmed, non-empty lines joined with "; ".
  function short(s) {
    const one = s.split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("; ");
    return one.length > 60 ? one.slice(0, 57) + "…" : one;
  }

  function renderSaid(b) {
    const body = $("said-b");
    body.replaceChildren();
    $("said-h").textContent = b.label;
    $("said-m").textContent = b.t_label + " · " + b.actor_label;
    body.append(el("p", "src", b.source));
    const said = b.said;
    const links = b.links;
    if (said.rules && said.rules.length) {
      sec(body, "scoring rules");
      const ul = el("ul", "md-ul");
      said.rules.forEach((r) => {
        const li = el("li");
        if (r.label) { const s = el("strong"); s.textContent = r.label; li.append(s, ": "); }
        rich(li, r.text, links);
        ul.append(li);
      });
      body.append(ul);
    } else if (said.text) {
      md(body, said.text, links);
    }
    if (said.after) {
      sec(body, "after the reply");
      md(body, said.after, links);
    }
    if (said.calls.length) {
      sec(body, said.calls.length === 1 ? "task sent" : "tasks sent");
      said.calls.forEach((c) => {
        const box = el("div", "call");
        if (c.label) box.append(el("p", "who", c.label));
        clamped(box, c.text, links);
        body.append(box);
      });
    }
    if (said.code) {
      sec(body, "code run");
      if (said.action) actionSummary(body, said.action);
      const det = el("details", "raw");
      det.append(el("summary", null, "raw code"));
      det.append(el("pre", "code", said.code));
      body.append(det);
    }
    if (!said.text && !said.after && !said.calls.length && !said.code && !(said.rules && said.rules.length)) {
      body.append(el("p", "empty", "No agent text is recorded at this step."));
    }
  }

  // ---- render: harness reply pane ------------------------------------------

  function verdictCard(v) {
    const ok = v.status === "compiles";
    const box = el("div", "verdict " + (ok ? "ok" : "bad"));
    const head = el("p", "vhead");
    head.append(el("span", "vnode", v.node), el("span", "vstatus", v.status || "reported"));
    const score = v.score != null ? v.score : v.metrics ? v.metrics.score : null;
    if (score != null) head.append(el("span", "vscore", "score " + fmt(score, 2)));
    box.append(head);
    if (v.made_from) box.append(el("p", "vline", "made from " + v.made_from));
    if (v.metrics) {
      const m = v.metrics;
      const tok = m.tokens + " tokens" + (m.tokens_note ? " (" + m.tokens_note + ")" : "");
      const hb = m.hb + " heartbeats" + (m.hb_note ? " (" + m.hb_note + ")" : "");
      box.append(el("p", "vline", m.lines + " lines changed · " + tok + " · " + hb + " · versions " + m.versions));
    }
    if (v.error) box.append(el("p", "verr", "Lean error: " + v.error));
    return box;
  }

  // The narrow pane gets short headers; "last gain" is dropped to keep the table in its pane.
  const HEAD_SHORT = { tokens: "tok", heartbeats: "HB" };
  const HEAD_DROP = ["last gain"];

  function searchMap(parent, table, links) {
    const wrap = el("div", "tablewrap");
    const t = el("table", "map");
    const names = table.head.map((h) => h.trim().toLowerCase());
    const keep = names.map((_, i) => i).filter((i) => !HEAD_DROP.includes(names[i]));
    const cls = (i) => "c-" + names[i].replace(/\s+/g, "-");
    const tr = el("tr");
    keep.forEach((i) => tr.append(el("th", cls(i), HEAD_SHORT[names[i]] || names[i])));
    t.append(el("thead"));
    t.querySelector("thead").append(tr);
    const tb = el("tbody");
    table.rows.forEach((r) => {
      const row = el("tr");
      keep.forEach((i) => { const td = el("td", cls(i)); rich(td, r[i], links); row.append(td); });
      tb.append(row);
    });
    t.append(tb);
    wrap.append(t);
    parent.append(wrap);
    if (table.total > table.rows.length) {
      parent.append(el("p", "src", "showing " + table.rows.length + " of " + table.total + " rows"));
    }
  }

  function renderReply(b) {
    const body = $("reply-b");
    body.replaceChildren();
    $("reply-h").textContent = b.reply ? "What the harness said back" : "No harness reply here";
    $("reply-m").textContent = b.reply ? b.reply.source : "";
    if (b.final) {
      const f = b.final, o = f.official, r = f.in_run;
      const box = el("div", "final");
      box.append(el("p", "lab", "Final official number"));
      box.append(el("p", "big", fmt(o.score, 2) + " · " + o.tokens + " tok · " + o.hb + " HB"));
      box.append(el("p", "sub", "candidate " + o.candidate + " · in-run node " + r.node + " measured " +
        fmt(r.score, 2) + " / " + r.hb + " HB"));
      box.append(el("p", "sub", "stopped: " + f.stop_reason + " · $" + f.spent_usd.toFixed(3) +
        " of $" + f.limit_usd.toFixed(2)));
      body.append(box);
    }
    if (b.reply) {
      const p = b.reply.parsed;
      if (p) {
        const prevBest = b.id > 0 ? D.beats[b.id - 1].state.best.node : null;
        if (p.best && p.best !== prevBest) {
          const kind = p.best_label && p.best_label.startsWith("verified") ? "verified" : "provisional";
          body.append(el("p", "badge", "new best · " + p.best + " · " + kind));
        }
        p.verdicts.forEach((v) => body.append(verdictCard(v)));
        if (p.changed.length) {
          sec(body, "changed steps");
          const row = el("div", "chips");
          p.changed.forEach((c) => row.append(el("span", "chip-c", c)));
          body.append(row);
        }
        if (p.checks.length) {
          sec(body, "checks");
          const row = el("div", "checks");
          p.checks.forEach((c) => {
            const st = c.status.replace(/_/g, " ");
            row.append(el("span", "tk tk-" + c.status, (STATUS_GLYPH[c.status] || "·") + " " + c.name + " " + st));
          });
          body.append(row);
        }
        // A map sent before the new best's step profile finished has no step
        // heartbeats yet; the figure shows only fully measured maps.
        const unmeasured = p.table && p.table.rows.some((r) => r.some((c) => String(c).trim() === "pending"));
        if (p.table && !unmeasured) {
          sec(body, "search map");
          searchMap(body, p.table, b.links);
        }
      }
      const full = el("details", "raw");
      full.append(el("summary", null, "full reply"));
      full.append(el("pre", "reply-txt", b.reply.text));
      body.append(full);
    } else {
      body.append(el("p", "empty", "No harness reply is attached to this step. Its workers' replies come at a later step."));
    }
    if (b.also) {
      const a = b.also;
      const blk = el("div", "block");
      sec(blk, "also in this window · " + a.actor + " · " + a.node + " · +" + Math.round(a.t) + " s");
      const det = el("details", "raw");
      det.append(el("summary", null, "full text"));
      det.append(el("pre", "reply-txt", a.text));
      blk.append(det);
      blk.append(el("p", "src", a.source));
      body.append(blk);
    }
    if (b.budget) {
      body.append(el("p", "src", "budget: $" + b.budget.spent.toFixed(2) + " of $" +
        b.budget.cap.toFixed(2) + " spent · " + b.budget.left_pct + "% left"));
    }
  }

  // ---- render: proof pane --------------------------------------------------

  // Changes view: kept lines are changed lines plus CONTEXT lines either side.
  // Gaps report unchanged runs; long add/del runs fold to their first lines.
  function changeItems(lines) {
    const keep = lines.map(() => false);
    lines.forEach(([op], i) => {
      if (op === "eq") return;
      for (let k = Math.max(0, i - CONTEXT); k <= Math.min(lines.length - 1, i + CONTEXT); k++) keep[k] = true;
    });
    const items = [];
    let i = 0;
    while (i < lines.length) {
      if (!keep[i]) {
        let j = i;
        while (j < lines.length && !keep[j]) j++;
        items.push({ kind: "gap", n: j - i });
        i = j;
        continue;
      }
      let j = i;
      while (j < lines.length && keep[j]) j++;
      // inside [i, j): fold long single-op runs
      let k = i;
      while (k < j) {
        const op = lines[k][0];
        let m = k;
        while (m < j && lines[m][0] === op) m++;
        const run = lines.slice(k, m).map(([o, t]) => ({ kind: "row", op: o, text: t }));
        if (op !== "eq" && run.length > FOLD_AT) {
          run.slice(0, FOLD_KEEP).forEach((r) => items.push(r));
          items.push({ kind: "fold", op, rows: run.slice(FOLD_KEEP, run.length - 2) });
          run.slice(run.length - 2).forEach((r) => items.push(r));
        } else {
          run.forEach((r) => items.push(r));
        }
        k = m;
      }
      i = j;
    }
    return items;
  }

  function lineRow(op, text) {
    return el("pre", "ln " + op, text || " ");
  }

  function renderProof(b) {
    const body = $("proof-b");
    body.replaceChildren();
    const p = b.proof;
    const adds = p.lines.filter((x) => x[0] === "add").length;
    const dels = p.lines.filter((x) => x[0] === "del").length;
    $("proof-h").textContent = "Lean proof · " + p.node;
    $("proof-m").textContent = b.id === 0 ? "reference, unchanged" :
      "vs step " + (b.id - 1) + ": +" + adds + " · " + MINUS + dels + " lines";
    // A beat with no changed lines has nothing to fold, so it shows the whole proof.
    const noDiff = p.lines.every(([op]) => op === "eq");
    const items = proofMode === "full" || noDiff
      ? p.lines.map(([op, text]) => ({ kind: "row", op, text }))
      : changeItems(p.lines);
    let first = null;
    items.forEach((it) => {
      if (it.kind === "gap") {
        body.append(el("p", "gap", "… " + it.n + " unchanged " + (it.n === 1 ? "line" : "lines")));
      } else if (it.kind === "fold") {
        const btn = el("button", "fold", "… " + it.rows.length + " more " + (it.op === "add" ? "added" : "removed") + " lines · show");
        btn.type = "button";
        btn.addEventListener("click", () => {
          const frag = document.createDocumentFragment();
          it.rows.forEach((r) => frag.append(lineRow(r.op, r.text)));
          btn.replaceWith(frag);
        });
        body.append(btn);
      } else {
        const row = lineRow(it.op, it.text);
        if (it.op !== "eq" && first == null) first = row;
        body.append(row);
      }
    });
    body.scrollTop = first ? Math.max(0, first.offsetTop - 24) : 0;
  }

  function renderProofToggle() {
    const ph = document.querySelector("#proof .ph");
    const seg = el("div", "seg");
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "Proof view");
    [["changes", "changes"], ["full", "full proof"]].forEach(([mode, text]) => {
      const b = el("button", "btn small", text);
      b.type = "button";
      b.setAttribute("aria-pressed", String(proofMode === mode));
      b.addEventListener("click", () => {
        proofMode = mode;
        seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        renderProof(D.beats[cur]);
      });
      seg.append(b);
    });
    ph.append(seg);
  }

  // ---- chip, render, start -------------------------------------------

  function renderChip() {
    const slot = $("chip-slot");
    slot.replaceChildren();
    if (ret == null) return;
    const c = el("button", "chip", "↩ back to step " + ret);
    c.type = "button";
    const target = ret;
    c.addEventListener("click", () => goTo(target, null));
    slot.append(c);
  }

  function render(id) {
    cur = id;
    const b = D.beats[id];
    setParam(id);
    $("counter").textContent = "step " + id + " of " + (D.beats.length - 1) + " · " + b.t_label;
    document.querySelectorAll(".tick").forEach((t) => {
      if (Number(t.dataset.id) === id) t.setAttribute("aria-current", "step");
      else t.removeAttribute("aria-current");
    });
    renderHarness(b);
    renderSaid(b);
    renderReply(b);
    renderProof(b);
    renderChip();
    $("prev").disabled = id === 0;
    $("next").disabled = id === D.beats.length - 1;
  }

  function init() {
    const q = new URLSearchParams(window.location.search);
    $("prev").addEventListener("click", () => step(-1));
    $("next").addEventListener("click", () => step(1));
    $("play").addEventListener("click", togglePlay);
    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    });
    renderTrack();
    renderProofToggle();
    const s = parseInt(q.get("step") || "0", 10);
    render(Number.isFinite(s) ? Math.max(0, Math.min(D.beats.length - 1, s)) : 0);
  }

  fetch(DATA_URL)
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then((doc) => { D = doc; init(); })
    .catch((err) => {
      const pane = $("said-b");
      pane.replaceChildren(el("p", "empty", "Could not load " + DATA_URL + " (" + err.message +
        "). Serve the repository root over HTTP, for example: uv run -m http.server from the blog repo root."));
    });
})();
