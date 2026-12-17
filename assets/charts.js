/* Small chart helpers used on every project page. No libraries needed.

   Charts.line("#id", { labels, series:[{name,color,values}], min, max, fmt, refs, height })
   Charts.columns("#id", { labels, series:[{name,color,values}], fmt })   (series are stacked)
   Charts.bars("#id", { rows:[{label,value,color}], fmt })
   Charts.diverging("#id", { rows:[{label,value}], fmt, up, down })
   Charts.stack("#id", { parts:[{name,color,text}], rows:[{label,values}], fmt })
   Charts.dumbbell("#id", { rows:[{label,a,b}], max, names, colors, fmt })

   line() and columns() return an object with set({...}) to update the chart. */
const Charts = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const $ = q => typeof q === "string" ? document.querySelector(q) : q;
  const svg = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };
  const el = (tag, cls, text, parent) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.append(e);
    return e;
  };
  const plain = v => String(v);

  const ticks = (min, max, count) => {
    const raw = (max - min) / count, pow = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(m => m * pow).find(s => s >= raw);
    const out = [];
    for (let t = Math.ceil(min / step) * step; t <= max + step * 1e-6; t += step) out.push(+t.toFixed(6));
    return out;
  };

  const legend = (box, items) => {
    const l = el("div", "lg", null, box);
    items.forEach(s => {
      const span = el("span", "", null, l);
      el("i", "", null, span).style.background = s.color;
      span.append(s.name);
    });
  };

  const tableView = (box, head, rows) => {
    const d = el("details", "data", null, box);
    el("summary", "", "View as table", d);
    const t = el("table", "", null, el("div", "scroll", null, d));
    const hr = el("tr", "", null, el("thead", "", null, t));
    head.forEach((h, i) => { const th = el("th", i ? "n" : "", h, hr); th.scope = "col"; });
    const b = el("tbody", "", null, t);
    rows.forEach(r => { const tr = el("tr", "", null, b); r.forEach((c, i) => el("td", i ? "n" : "", c, tr)); });
  };

  /* Shared frame for line and column charts: axes, hover, keyboard, resize */
  const xy = (kind, target, options) => {
    const box = $(target);
    let o = { height: 300, fmt: plain, refs: [], table: true, ...options }, width = 0, active = -1;
    box.classList.add("ch");

    const render = () => {
      if (!width) return;
      const open = box.querySelector("details.data")?.open;
      box.textContent = "";
      const n = o.labels.length, many = o.series.length > 1;
      const endNames = kind === "line" && many && width > 620 && o.endLabels !== false;
      if (many) legend(box, o.series);
      const wrap = el("div", "ch", null, box);
      const M = { t: 16, r: endNames ? 112 : 12, b: 30, l: 46 }, H = o.height, W = width;
      const totals = o.labels.map((_, i) => o.series.reduce((a, s) => a + s.values[i], 0));
      const min = o.min ?? 0, max = o.max ?? Math.max(...(kind === "line" ? o.series.flatMap(s => s.values) : totals)) * 1.08;
      const iw = W - M.l - M.r, ih = H - M.t - M.b;
      const x = kind === "line" ? i => M.l + iw * i / (n - 1) : i => M.l + iw * (i + .5) / n;
      const y = v => M.t + ih * (1 - (v - min) / (max - min));
      const g = svg("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "img", tabindex: 0, "aria-label": o.title || "Chart. Use the arrow keys to read values, or open the table below." }, wrap);

      ticks(min, max, 5).forEach(t => {
        svg("line", { class: "grid", x1: M.l, x2: W - M.r, y1: y(t), y2: y(t) }, g);
        svg("text", { class: "ax", x: M.l - 10, y: y(t) + 4, "text-anchor": "end" }, g).textContent = o.fmt(t, true);
      });
      const every = o.every || Math.ceil(n / Math.max(3, Math.floor(iw / 62)));
      o.labels.forEach((l, i) => {
        if ((i - (o.from || 0)) % every) return;
        svg("text", { class: "ax", x: x(i), y: H - 8, "text-anchor": "middle" }, g).textContent = o.short ? o.short(l, i) : l;
      });
      const guide = svg("line", { y1: M.t, y2: H - M.b, stroke: "currentColor", "stroke-width": 1, opacity: 0 }, g);

      if (kind === "columns") {
        const bw = Math.min(46, iw / n * .68);
        o.labels.forEach((_, i) => {
          let base = 0;
          o.series.forEach(s => {
            const v = s.values[i], top = y(base + v), hgt = y(base) - top;
            svg("rect", { x: x(i) - bw / 2, y: top, width: bw, height: Math.max(0, hgt), fill: s.colors ? s.colors[i] : s.color, rx: 2 }, g);
            base += v;
          });
          if (o.showValues) svg("text", { x: x(i), y: y(base) - 7, "text-anchor": "middle", "font-weight": 600 }, g).textContent = o.fmt(base);
        });
      } else {
        const ends = o.series.map((s, k) => ({ k, y: y(s.values[n - 1]) })).sort((a, b) => a.y - b.y);
        ends.forEach((e, i) => { if (i) e.y = Math.max(e.y, ends[i - 1].y + 17); });
        o.series.forEach((s, k) => {
          const d = s.values.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join("");
          svg("path", { d, fill: "none", stroke: s.color, "stroke-width": s.width || 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
          if (endNames) svg("text", { x: W - M.r + 12, y: ends.find(e => e.k === k).y + 4, "font-weight": 600 }, g).textContent = s.name;
        });
      }
      o.refs.forEach(r => {
        svg("line", { x1: M.l, x2: W - M.r, y1: y(r.y), y2: y(r.y), stroke: "currentColor", "stroke-width": 1.5, "stroke-dasharray": "5 5" }, g);
        svg("text", { x: M.l + 8, y: y(r.y) + (r.below ? 17 : -7), "font-weight": 600 }, g).textContent = r.label;
      });
      (o.marks || []).forEach(m => {
        const v = o.series[m.s || 0].values[m.i];
        svg("circle", { cx: x(m.i), cy: y(v), r: 5.5, fill: "currentColor" }, g);
        svg("text", { x: x(m.i) + (m.dx || 0), y: y(v) + (m.dy || -14), "text-anchor": m.anchor || "middle", "font-weight": 700, style: "font-size:15px" }, g).textContent = m.label;
      });

      const dots = o.series.map(s => svg("circle", { r: 5, fill: s.color, stroke: "#fff", "stroke-width": 2, opacity: 0 }, g));
      const tip = el("div", "tip", null, wrap);
      const show = i => {
        active = i;
        if (i < 0) { tip.style.opacity = 0; guide.setAttribute("opacity", 0); dots.forEach(d => d.setAttribute("opacity", 0)); return; }
        tip.textContent = "";
        el("b", "", o.labels[i], tip);
        o.series.forEach(s => { const r = el("div", "", null, tip); el("span", "", s.name, r); el("em", "", o.fmt(s.values[i]), r); });
        if (o.extra) { const t = o.extra(i); if (t) el("span", "", t, tip); }
        guide.setAttribute("x1", x(i)); guide.setAttribute("x2", x(i)); guide.setAttribute("opacity", kind === "line" ? .5 : 0);
        if (kind === "line") dots.forEach((d, k) => { d.setAttribute("cx", x(i)); d.setAttribute("cy", y(o.series[k].values[i])); d.setAttribute("opacity", 1); });
        const w = tip.offsetWidth, left = x(i) + 14 + w > W ? x(i) - w - 14 : x(i) + 14;
        tip.style.transform = `translate(${Math.max(0, left)}px, ${M.t}px)`;
        tip.style.opacity = 1;
      };
      const at = e => {
        const px = e.clientX - g.getBoundingClientRect().left;
        const i = kind === "line" ? Math.round((px - M.l) / iw * (n - 1)) : Math.floor((px - M.l) / iw * n);
        show(Math.max(0, Math.min(n - 1, i)));
      };
      g.addEventListener("pointermove", at);
      g.addEventListener("pointerdown", at);
      g.addEventListener("pointerleave", () => show(-1));
      g.addEventListener("blur", () => show(-1));
      g.addEventListener("keydown", e => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        show(Math.max(0, Math.min(n - 1, active + step)));
      });
      if (o.table) {
        tableView(box, ["", ...o.series.map(s => s.name)], o.labels.map((l, i) => [l, ...o.series.map(s => o.fmt(s.values[i]))]));
        if (open) box.querySelector("details.data").open = true;
      }
    };
    const fit = () => { const w = box.clientWidth; if (w !== width) { width = w; render(); } };
    fit();
    new ResizeObserver(fit).observe(box);
    return { set(next) { o = { ...o, ...next }; render(); } };
  };

  const bars = (target, { rows, fmt = plain, max }) => {
    const box = $(target), top = max || Math.max(...rows.map(r => r.value));
    box.textContent = ""; box.classList.add("rows");
    rows.forEach(r => {
      const row = el("div", "row", null, box);
      el("span", "", r.label, row);
      const t = el("div", "track", null, row), b = el("span", "bar", null, t);
      b.style.width = `calc((100% - 76px) * ${r.value / top})`;
      b.style.background = r.color || "var(--ink)";
      el("span", "val", fmt(r.value), t);
    });
  };

  const diverging = (target, { rows, fmt = plain, up = "var(--orange)", down = "var(--cobalt)" }) => {
    const box = $(target), hi = Math.max(0, ...rows.map(r => r.value)), lo = Math.min(0, ...rows.map(r => r.value));
    const pad = 23, span = 100 - 2 * pad, z = pad + span * -lo / (hi - lo);
    box.textContent = ""; box.classList.add("rows", "div");
    rows.forEach(r => {
      const row = el("div", "row", null, box);
      el("span", "", r.label, row);
      const t = el("div", "track", null, row), w = span * Math.abs(r.value) / (hi - lo), neg = r.value < 0;
      el("span", "zero", null, t).style.left = z + "%";
      const b = el("span", "bar", null, t), v = el("span", "val", fmt(r.value), t);
      Object.assign(b.style, { width: w + "%", left: (neg ? z - w : z) + "%", background: neg ? down : up, borderRadius: neg ? "4px 0 0 4px" : "0 4px 4px 0" });
      if (neg) v.style.right = 100 - z + w + "%"; else v.style.left = z + w + "%";
    });
  };

  const stack = (target, { parts, rows, fmt = plain, showLegend = true }) => {
    const box = $(target), top = Math.max(...rows.map(r => r.values.reduce((a, b) => a + b, 0)));
    box.textContent = "";
    if (showLegend) legend(box, parts);
    const list = el("div", "rows", null, box);
    rows.forEach(r => {
      const row = el("div", "row", null, list), sum = r.values.reduce((a, b) => a + b, 0);
      el("span", "", r.label, row);
      const seg = el("div", "seg", null, row);
      r.values.forEach((v, i) => {
        const share = v / top * 100, s = el("span", "", share > 9 ? fmt(v) : "", seg);
        s.style.cssText = `width:${share}%;background:${parts[i].color};color:${parts[i].text || "#fff"}`;
        s.title = `${parts[i].name}: ${fmt(v)} (total ${fmt(sum)})`;
      });
    });
  };

  const dumbbell = (target, { rows, max, names, colors, fmt = plain, change }) => {
    const box = $(target);
    box.textContent = ""; box.classList.add("db");
    legend(box, names.map((name, i) => ({ name, color: colors[i] })));
    const list = el("div", "rows", null, box);
    rows.forEach(r => {
      const row = el("div", "row", null, list);
      el("span", "", r.label, row);
      const t = el("div", "track", null, row), p = v => v / max * 100;
      const l = el("span", "link", null, t);
      l.style.left = p(Math.min(r.a, r.b)) + "%"; l.style.width = Math.abs(p(r.a) - p(r.b)) + "%";
      [r.a, r.b].forEach((v, i) => { const d = el("span", "dot", null, t); d.style.left = p(v) + "%"; d.style.background = colors[i]; d.title = `${names[i]}: ${fmt(v)}`; });
      el("span", "", change(r), row);
    });
    tableView(box, ["", ...names], rows.map(r => [r.label, fmt(r.a), fmt(r.b)]));
  };

  return {
    line: (t, o) => xy("line", t, o),
    columns: (t, o) => xy("columns", t, o),
    bars, diverging, stack, dumbbell
  };
})();

/* Colour the keywords in SQL and Python samples */
document.querySelectorAll("pre code").forEach(c => {
  const safe = c.textContent.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  c.innerHTML = safe.replace(/(--.*|#.*)|\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|LEFT JOIN|JOIN|ON|AS|WITH|CASE|WHEN|THEN|ELSE|END|OVER|PARTITION BY|DESC|AND|SUM|AVG|COUNT|ROUND|MAX|DISTINCT|TIMESTAMPDIFF|MINUTE)\b/g,
    (m, note, word) => note ? `<i>${note}</i>` : `<b>${word}</b>`);
});

/* Highlight the current section in the sticky menu */
const menu = [...document.querySelectorAll(".toc a")];
if (menu.length) {
  const watch = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    menu.forEach(a => {
      const on = a.hash === "#" + e.target.id;
      a.classList.toggle("on", on);
      if (on) a.closest(".toc").scrollTo({ left: a.offsetLeft - 60 });
    });
  }), { rootMargin: "-25% 0px -70% 0px" });
  menu.forEach(a => { const s = document.querySelector(a.hash); if (s) watch.observe(s); });
}
