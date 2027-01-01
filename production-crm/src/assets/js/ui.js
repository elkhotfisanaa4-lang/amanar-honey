/* Interface toolkit: formatting, tables, drawer, dialogs, messages. No libraries. */
(function () {
  "use strict";
  const AMH = window.AMH, TZ = "Africa/Casablanca";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const nf = new Intl.NumberFormat("fr-FR"), df = o => { const f = new Intl.DateTimeFormat("fr-FR", Object.assign({ timeZone: TZ }, o)); return d => d ? f.format(new Date(d)) : "—"; };
  const fmt = {
    num: x => nf.format(x || 0), dh: x => nf.format(Math.round(x || 0)) + " DH", pct: x => (isFinite(x) ? nf.format(Math.round(x * 1000) / 10) : "0") + " %",
    date: df({ day: "2-digit", month: "short", year: "numeric" }), dateTime: df({ day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }), time: df({ hour: "2-digit", minute: "2-digit" }), day: df({ day: "numeric", month: "short" }),
    phone(p) { const m = /^\+212(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/.exec(p || ""); return m ? "0" + m[1] + " " + m.slice(2).join(" ") : /^0\d{9}$/.test(p || "") ? p.replace(/(\d\d)(?=\d)/g, "$1 ") : String(p || ""); },
    ago(d) { const s = (Date.now() - new Date(d)) / 1000, r = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" }); if (s < 60) return "à l’instant"; if (s < 3600) return r.format(-Math.round(s / 60), "minute"); if (s < 86400) return r.format(-Math.round(s / 3600), "hour"); if (s < 2592000) return r.format(-Math.round(s / 86400), "day"); return fmt.date(d); }
  };
  const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  /** Date and time typed as Moroccan time -> exact instant. Works whatever the time zone of the device. */
  function instant(day, time) {
    const guess = new Date(day + "T" + (time || "10:00") + ":00Z"), p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(guess).map(x => [x.type, x.value]));
    return new Date(2 * guess - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)).toISOString();
  }
  const size = s => String(s || "").replace(/^(\d+)g$/, "$1 g");
  const jars = x => AMH.txt.n(x, "pot");
  const initials = s => String(s || "?").replace(/\(.*\)/, "").trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
  const items = l => (l || []).map(i => '<span class="size-tag s' + esc(i.size) + '">' + fmt.num(i.quantity) + " × " + esc(size(i.size)) + "</span>").join(" ");
  const source = s => '<span class="chip src-' + esc(s) + '">' + AMH.icon({ website: "globe", whatsapp: "chat", manual: "pen" }[s] || "orders", 14) + esc(AMH.txt.SOURCE[s] || s) + "</span>";
  const warn = t => '<span class="chip warn">' + AMH.icon("alert", 13) + esc(t) + "</span>";
  const stage = s => '<span class="badge fs-' + esc(s) + '"><i></i>' + esc(AMH.txt.STAGE[s] || s) + "</span>";
  const empty = (t, ic) => '<div class="empty">' + AMH.icon(ic || "search", 26) + "<p>" + esc(t) + "</p></div>";
  const wa = p => { const d = String(p || "").replace(/\D/g, "").replace(/^0(?=\d{9}$)/, "212"); return "https://wa.me/" + d; };

  function toast(msg, tone) {
    let box = $(".toasts"); if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    const el = document.createElement("div"); el.className = "toast " + (tone || "ok"); el.innerHTML = AMH.icon(tone === "error" ? "alert" : tone === "info" ? "info" : "check", 18) + "<span>" + esc(msg) + "</span>"; box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, tone === "error" ? 6500 : 4000);
  }
  const fail = e => { if (e && e.code === "SIGNED_OUT") return; if (!(e && e.code)) console.error(e); toast(AMH.txt.err(e), "error"); };

  /* Layers: "drawer" (details) and "dialog" (forms) ------------------------------------------------------------ */
  const focusBack = {};
  function trap(e, root) {
    if (e.key !== "Tab") return;
    const f = $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,summary,[tabindex="0"]', root).filter(x => x.offsetParent !== null); if (!f.length) return;
    if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === root)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  function open(kind, html, opts) {
    opts = opts || {}; const was = $(".layer." + kind); if (was) was.remove(); else focusBack[kind] = document.activeElement;
    const w = document.createElement("div"); w.className = "layer " + kind + (opts.wide ? " wide" : "") + (was ? " in" : "");
    w.innerHTML = '<div class="scrim" data-close></div><section class="panel" role="dialog" aria-modal="true" aria-labelledby="' + kind + '-title" tabindex="-1">' + html + "</section>";
    document.body.appendChild(w); document.body.classList.add("has-layer"); const panel = $(".panel", w);
    const shut = () => { close(kind); if (opts.onClose) opts.onClose(); };
    w.addEventListener("click", e => { if (e.target.closest("[data-close]") && !w.classList.contains("busy")) shut(); });
    w.addEventListener("keydown", e => { if (e.key === "Escape" && !w.classList.contains("busy")) { e.stopPropagation(); shut(); } trap(e, panel); });
    requestAnimationFrame(() => w.classList.add("in")); (kind === "dialog" && $("input:not([type=hidden]),select,textarea", panel) || panel).focus();
    return panel;
  }
  function close(kind) { const w = $(".layer." + kind); if (!w) return; w.remove(); if (!$(".layer")) document.body.classList.remove("has-layer"); const b = focusBack[kind]; if (b && document.contains(b)) b.focus(); }
  const head = (title, extra) => '<header class="panel-head"><h2 id="dialog-title">' + esc(title) + "</h2>" + (extra || "") + '<button class="icon-btn" type="button" data-close aria-label="Fermer">' + AMH.icon("close") + "</button></header>";

  function control(f) {
    const a = ' id="f-' + f.name + '" name="' + f.name + '"' + (f.required ? " required" : "") + (f.auto ? ' autocomplete="' + f.auto + '"' : ' autocomplete="off"') + (f.list ? ' list="' + f.list + '"' : "") + (f.max ? (f.type === "number" || f.type === "date" ? ' max="' : ' maxlength="') + f.max + '"' : "") + (f.min != null ? ' min="' + f.min + '"' : "") + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "") + (f.mode ? ' inputmode="' + f.mode + '"' : "");
    if (f.type === "select") return "<select" + a + ">" + f.options.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(f.value == null ? "" : f.value) ? " selected" : "") + ">" + esc(o[1]) + "</option>").join("") + "</select>";
    if (f.type === "textarea") return "<textarea" + a + ' rows="3">' + esc(f.value || "") + "</textarea>";
    return "<input" + a + ' type="' + (f.type || "text") + '" value="' + esc(f.value == null ? "" : f.value) + '">';
  }
  const field = f => f.type === "check" ? '<label class="check"><input type="checkbox" name="' + f.name + '"' + (f.value ? " checked" : "") + "><span>" + esc(f.label) + (f.hint ? "<small>" + esc(f.hint) + "</small>" : "") + "</span></label>"
    : '<label class="field' + (f.half ? " half" : "") + '"><span>' + esc(f.label) + (f.required ? ' <b aria-hidden="true">*</b>' : "") + "</span>" + control(f) + (f.hint ? '<small class="hint">' + esc(f.hint) + "</small>" : "") + "</label>";

  /** Form in a dialog. The dialog stays open, with its message, until save(values) succeeds. Resolves with save's result (true when the server returns nothing), or null when closed. */
  function form(title, fields, opts) {
    return new Promise(done => {
      const p = open("dialog", head(title) + '<form class="dialog-form" novalidate>' + (opts.intro ? '<p class="dialog-intro">' + opts.intro + "</p>" : "") + '<div class="fields">' + fields.map(field).join("") + '</div><p class="form-error" role="alert" hidden></p><footer class="panel-foot"><button type="button" class="btn ghost" data-close>Annuler</button><button class="btn ' + (opts.danger ? "danger" : "primary") + '" type="submit">' + esc(opts.submit || "Enregistrer") + "</button></footer></form>", { onClose: () => done(null) });
      const el = $("form", p), err = $(".form-error", el), say = m => { err.hidden = !m; err.textContent = m || ""; };
      el.addEventListener("input", () => say(""));
      if (opts.ready) opts.ready(el);
      el.addEventListener("submit", async e => {
        e.preventDefault(); const v = Object.fromEntries(new FormData(el)); fields.forEach(f => { if (f.type === "check") v[f.name] = !!el.elements[f.name].checked; else v[f.name] = String(v[f.name] || "").trim(); });
        const miss = fields.find(f => f.required && !v[f.name] && !el.elements[f.name].closest("[hidden]")); if (miss) { say("À remplir : " + miss.label); el.elements[miss.name].focus(); return; }
        const bad = opts.check && opts.check(v); if (bad) { say(bad); return; }
        const b = $("[type=submit]", el); b.disabled = true; p.parentNode.classList.add("busy"); say("");
        try { const r = await opts.save(v); close("dialog"); done(r == null ? true : r); }
        catch (x) { b.disabled = false; p.parentNode.classList.remove("busy"); if (!x.code) console.error(x); say(AMH.txt.err(x)); }
      });
    });
  }
  const confirm = (title, text, save, opts) => form(title, [], Object.assign({ intro: esc(text), submit: "Confirmer", save }, opts));

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* older browsers below */ }
    const t = document.createElement("textarea"); t.value = text; t.className = "off-screen"; (($(".layer.dialog .panel") || $(".layer .panel")) || document.body).appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; } t.remove(); return ok;
  }

  /** Table drawn from one page of server rows. cols: { key, label, sort, cls, html(row) } */
  function table(cols, rows, o) {
    return '<div class="table-wrap"><table class="data"><thead><tr>' + cols.map(c => '<th scope="col" class="' + (c.cls || "") + '"' + (c.sort && o.sort === c.sort ? ' aria-sort="' + (o.dir === "asc" ? "ascending" : "descending") + '"' : "") + ">" + (c.sort ? '<button class="th-sort" type="button" data-sort="' + c.sort + '">' + esc(c.label) + '<span class="sort-ic" aria-hidden="true">' + (o.sort === c.sort ? (o.dir === "asc" ? "▲" : "▼") : "") + "</span></button>" : esc(c.label)) + "</th>").join("") + "</tr></thead><tbody>" +
      (rows.length ? rows.map(r => "<tr" + (o.row ? " " + o.row(r) : "") + ">" + cols.map(c => '<td data-label="' + esc(c.label) + '" class="' + (c.cls || "") + '">' + c.html(r) + "</td>").join("") + "</tr>").join("") : '<tr class="empty-row"><td colspan="' + cols.length + '">' + empty(o.empty || "Aucun résultat pour ces filtres.", o.emptyIcon) + "</td></tr>") + "</tbody></table></div>" + (o.n == null ? "" : pager(o));
  }
  function pager(o) { const s = o.size || 20, a = o.n ? (o.page - 1) * s + 1 : 0; return '<div class="pager"><span>' + fmt.num(a) + "–" + fmt.num(Math.min(o.n, o.page * s)) + " sur " + fmt.num(o.n) + '</span><span class="pager-btns"><button class="btn ghost sm" type="button" data-page="' + (o.page - 1) + '"' + (o.page <= 1 ? " disabled" : "") + '>Précédent</button><button class="btn ghost sm" type="button" data-page="' + (o.page + 1) + '"' + (o.page * s >= o.n ? " disabled" : "") + ">Suivant</button></span></div>"; }

  /* CSV: a value that a spreadsheet would run as a formula is neutralised */
  function csv(name, rows) {
    const cell = v => { let s = String(v == null ? "" : v); if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = name + "-" + today() + ".csv"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  /** Price list in words: [250,220,180,160,160] + 160 -> "1er pot 250 DH · 2e 220 DH · … · à partir du 4e 160 DH" */
  function priceRule(p) {
    const a = p.jar_prices.slice(); while (a.length > 1 && a[a.length - 1] === p.price_extra) a.pop(); const nth = i => i === 1 ? "1er" : i + "e";
    if (a.length === 1 && a[0] === p.price_extra) return fmt.dh(a[0]) + " par pot";
    return a.map((x, i) => nth(i + 1) + (i ? "" : " pot") + " " + fmt.dh(x)).join(" · ") + " · à partir du " + nth(a.length + 1) + " " + fmt.dh(p.price_extra);
  }
  const lineTotal = (p, q) => { let s = 0; for (let i = 0; i < Math.min(q, p.jar_prices.length); i++) s += p.jar_prices[i]; return s + Math.max(0, q - p.jar_prices.length) * p.price_extra; };
  const facts = l => '<dl class="facts two">' + l.filter(Boolean).map(([k, v, wide]) => "<div" + (wide ? ' class="wide"' : "") + "><dt>" + esc(k) + "</dt><dd>" + v + "</dd></div>").join("") + "</dl>";
  const timeline = l => l.length ? '<ul class="timeline">' + l.map(h => "<li><b>" + esc(h.text) + "</b><small>" + esc(fmt.dateTime(h.at)) + (h.who ? " · " + esc(h.who) : "") + "</small></li>").join("") + "</ul>" : '<p class="muted small">Aucun événement.</p>';
  const PERIODS = [["7", "7 jours"], ["30", "30 jours"], ["90", "90 jours"], ["month", "Ce mois"], ["year", "Cette année"], ["custom", "Dates"]];
  function period(p) {
    const t = today(), k = p.period || "30";
    if (k === "custom" && /^\d{4}-\d\d-\d\d$/.test(p.from || "") && /^\d{4}-\d\d-\d\d$/.test(p.to || "") && p.from <= p.to) return { k, from: p.from, to: p.to };
    if (k === "month") return { k, from: t.slice(0, 8) + "01", to: t }; if (k === "year") return { k, from: t.slice(0, 5) + "01-01", to: t };
    const d = +k || 30; return { k: k === "custom" ? k : String(d), from: addDays(t, 1 - d), to: t };
  }
  const periodBar = p => '<div class="period"><div class="seg" role="group" aria-label="Période">' + PERIODS.map(([k, l]) => '<button type="button" class="seg-btn" data-period="' + k + '" aria-pressed="' + (p.k === k) + '">' + l + "</button>").join("") + "</div>" + (p.k === "custom" ? '<label class="date-in">Du <input type="date" data-from value="' + p.from + '" max="' + today() + '"></label><label class="date-in">au <input type="date" data-to value="' + p.to + '" max="' + today() + '"></label>' : "") + "</div>";
  function wirePeriod(view) {
    view.addEventListener("click", e => { const b = e.target.closest("[data-period]"); if (!b) return; const c = period(AMH.route().params); AMH.nav(b.dataset.period === "custom" ? { period: "custom", from: c.from, to: c.to } : { period: b.dataset.period, from: "", to: "" }); });
    view.addEventListener("change", e => { if (!e.target.matches("[data-from],[data-to]")) return; const f = $("[data-from]", view).value, t = $("[data-to]", view).value; if (f && t && f <= t) AMH.nav({ from: f, to: t }); else if (f && t) toast("La date de début doit précéder la date de fin.", "error"); });
  }
  AMH.ui = { esc, $, $$, fmt, today, addDays, instant, size, jars, initials, items, source, warn, stage, empty, wa, toast, fail, open, close, head, field, form, confirm, copy, table, pager, csv, priceRule, lineTotal, facts, timeline, period, periodBar, wirePeriod };
})();
