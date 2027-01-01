/* Charts drawn as SVG at the real width of their box: thin rounded bars, one scale, a value under the pointer, and the figures
   available as a table. Colours checked for colour-blind readers. */
(function () {
  "use strict";
  const { esc, $, fmt } = AMH.ui, live = new Map();
  function nice(v) { if (v <= 4) return 4; const p = 10 ** Math.floor(Math.log10(v)); for (const m of [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p; return 10 * p; }
  const label = (d, u) => new Intl.DateTimeFormat("fr-FR", u === "month" ? { month: "short", year: "2-digit", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
  const long = (d, u) => u === "month" ? new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")) : (u === "week" ? "Semaine du " : "") + new Intl.DateTimeFormat("fr-FR", { weekday: u === "day" ? "short" : undefined, day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
  function draw(el, o) {
    const W = Math.max(260, el.clientWidth), H = o.height || 230, L = o.money ? 58 : 34, R = 6, T = 12, B = 26, data = o.data, iw = W - L - R, ih = H - T - B, max = nice(Math.max(0, ...data.map(x => x.v))), bw = iw / data.length, w = Math.min(26, Math.max(2, bw * .62)), f = o.money ? fmt.dh : fmt.num;
    let s = ""; for (let i = 0; i <= 4; i++) { const y = T + ih - ih * i / 4; s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text class="axis" x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + esc(o.money && max >= 10000 ? fmt.num(max * i / 4 / 1000) + " k" : fmt.num(max * i / 4)) + "</text>"; }
    const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 62)));
    data.forEach((x, i) => {
      const cx = L + bw * (i + .5), h = x.v ? Math.max(2, ih * x.v / max) : 0, r = Math.min(4, w / 2, h);
      if (h) s += '<path class="' + (o.cls || "c-gold") + '" d="M' + (cx - w / 2) + " " + (T + ih) + "v" + -(h - r) + "q0 " + -r + " " + r + " " + -r + "h" + (w - 2 * r) + "q" + r + " 0 " + r + " " + r + "v" + (h - r) + 'z"/>';
      if (i % every === 0) s += '<text class="axis" x="' + cx + '" y="' + (H - 7) + '" text-anchor="middle">' + esc(label(x.d, o.unit)) + "</text>";
      s += '<rect class="hit" x="' + (L + bw * i) + '" y="' + T + '" width="' + bw + '" height="' + ih + '" data-i="' + i + '"/>';
    });
    $(".plot", el).innerHTML = '<svg width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.title + ", total " + f(data.reduce((a, b) => a + b.v, 0))) + '">' + s + "</svg>";
    const tip = $(".tip", el);
    el.onpointermove = e => { const h = e.target.closest(".hit"); if (!h) { tip.hidden = true; return; } const x = data[+h.dataset.i]; tip.hidden = false; tip.innerHTML = "<small>" + esc(long(x.d, o.unit)) + "</small><b>" + esc(f(x.v)) + "</b>"; const cx = L + bw * (+h.dataset.i + .5); tip.style.left = Math.min(W - tip.offsetWidth - 4, Math.max(4, cx - tip.offsetWidth / 2)) + "px"; tip.style.top = Math.max(0, T + ih - ih * x.v / max - tip.offsetHeight - 8) + "px"; };
    el.onpointerleave = () => { tip.hidden = true; };
  }
  const watch = new ResizeObserver(l => l.forEach(x => { const o = live.get(x.target); if (o && Math.abs(o.w - x.target.clientWidth) > 1) { o.w = x.target.clientWidth; draw(x.target, o); } }));
  /** Columns over time. o: { title, data: [{ d: "2026-12-01", v }], unit, money, cls } */
  function columns(el, o) {
    live.forEach((v, k) => { if (!document.contains(k)) { watch.unobserve(k); live.delete(k); } });
    if (!o.data.some(x => x.v)) { el.innerHTML = AMH.ui.empty("Aucune donnée sur cette période.", "chart"); return; }
    const f = o.money ? fmt.dh : fmt.num;
    el.classList.add("plot-box"); el.innerHTML = '<div class="plot"></div><div class="tip" hidden></div><details class="chart-data"><summary>Voir les chiffres</summary><div class="scroll-box"><table class="mini"><thead><tr><th scope="col">Période</th><th scope="col" class="num">' + esc(o.title) + "</th></tr></thead><tbody>" + o.data.filter(x => x.v).map(x => "<tr><td>" + esc(long(x.d, o.unit)) + '</td><td class="num">' + esc(f(x.v)) + "</td></tr>").join("") + "</tbody></table></div></details>";
    o.w = el.clientWidth; live.set(el, o); draw(el, o); watch.observe(el);
  }
  /** Ranked bars with their value written next to them. items: [{ label, v, cls, note }] */
  function bars(items, money) {
    if (!items.some(x => x.v)) return AMH.ui.empty("Aucune donnée sur cette période.", "chart");
    const max = Math.max(...items.map(x => x.v)), f = money ? fmt.dh : fmt.num;
    return '<ul class="hbars">' + items.map(x => '<li><span class="hb-label"><i class="key ' + (x.cls || "c-gold") + '"></i>' + esc(x.label) + '</span><span class="hb-val"><b>' + esc(f(x.v)) + "</b>" + (x.note ? " <small>" + esc(x.note) + "</small>" : "") + '</span><span class="hb-track"><span class="hb-fill ' + (x.cls || "c-gold") + '" style="width:' + (x.v ? Math.max(1.5, 100 * x.v / max) : 0) + '%"></span></span></li>').join("") + "</ul>";
  }
  AMH.charts = { columns, bars };
})();
