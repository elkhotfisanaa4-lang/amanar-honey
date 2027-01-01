/* Commandes: list, details, manual order, corrections. */
(function () {
  "use strict";
  const AMH = window.AMH, U = AMH.ui, { esc, $, $$, fmt } = U, T = AMH.txt, rpc = AMH.api.rpc;
  const who = r => "<b>" + esc(r.name) + '</b><small class="sub">' + esc(fmt.phone(r.phone)) + "</small>";
  const place = r => esc(r.city) + '<small class="sub clip" title="' + esc(r.address) + '">' + esc(r.address) + "</small>";
  const state = r => r.cancelled ? '<span class="chip">Annulée</span>' : "";
  const rowAttr = r => 'class="clickable" tabindex="0" data-open="commande:' + esc(r.id) + '"';
  let timer = 0; const later = f => { clearTimeout(timer); timer = setTimeout(f, 280); };
  /** Shared by the list pages: filter fields named like the address parameters, sorting, paging. */
  AMH.wireList = (view, defaults) => {
    view.addEventListener("input", e => { if (e.target.matches("[data-f][type=search]")) later(() => AMH.nav({ [e.target.dataset.f]: e.target.value.trim() })); });
    view.addEventListener("change", e => { if (e.target.matches("select[data-f],input[type=date][data-f]")) AMH.nav({ [e.target.dataset.f]: e.target.value }); });
    view.addEventListener("click", e => {
      const s = e.target.closest("[data-sort]"), p = e.target.closest("[data-page]"), t = e.target.closest("[data-tab]"), c = e.target.closest("[data-clear]"), q = AMH.route().params;
      if (s) { const cur = q.sort || defaults.sort, dir = q.dir || "desc"; AMH.nav({ sort: s.dataset.sort, dir: cur === s.dataset.sort && dir === "desc" ? "asc" : "desc" }); }
      else if (p && !p.disabled) { AMH.nav({ page: p.dataset.page === "1" ? "" : p.dataset.page }); view.scrollIntoView(); }
      else if (t) AMH.nav({ [t.dataset.tab]: t.dataset.v }); else if (c) { AMH.nav(Object.fromEntries($$("[data-f]", view).map(x => [x.dataset.f, ""]))); }
      else if (e.target.closest("[data-more]")) { const b = e.target.closest("[data-more]"), on = $(".filters", view).classList.toggle("open"); b.setAttribute("aria-expanded", on); }
    });
  };
  AMH.syncFilters = (view, q) => { let n = 0; $$("[data-f]", view).forEach(x => { const v = q[x.dataset.f] || ""; if (document.activeElement !== x && x.value !== v) x.value = v; if (v && x.type !== "search") n++; }); const c = $("[data-clear]", view); if (c) c.hidden = !$$("[data-f]", view).some(x => q[x.dataset.f]); const m = $("[data-more] em", view); if (m) { m.hidden = !n; m.textContent = n; } };
  AMH.filterBar = (hint, extra, more) => '<div class="filters"><label class="f-search">' + AMH.icon("search", 16) + '<input type="search" data-f="q" placeholder="' + hint + '" aria-label="' + hint + '"></label><button class="btn ghost sm f-more" type="button" data-more aria-expanded="false">' + AMH.icon("filter", 15) + "Filtres<em hidden></em></button>" + extra + '<button class="btn ghost sm f-extra" type="button" data-clear hidden>Effacer</button>' + (more || "") + "</div>";
  const sel = (f, label, opts) => '<select class="f-extra" data-f="' + f + '" aria-label="' + label + '"><option value="">' + label + "</option>" + opts.map(o => '<option value="' + esc(o[0]) + '">' + esc(o[1]) + "</option>").join("") + "</select>";
  const dates = '<label class="date-in f-extra">Du <input type="date" data-f="from"></label><label class="date-in f-extra">au <input type="date" data-f="to"></label>';
  AMH.sel = sel; AMH.dates = dates;
  const fill = (view, f, list, label) => { const s = $('[data-f="' + f + '"]', view), v = AMH.route().params[f] || ""; s.innerHTML = '<option value="">' + label + "</option>" + list.map(c => "<option>" + esc(c) + "</option>").join(""); s.value = v; };
  AMH.fillSelect = fill;
  AMH.tabs = (key, cur, list) => '<div class="tabs" role="group">' + list.map(([v, l, n]) => '<button type="button" class="tab" data-tab="' + key + '" data-v="' + v + '" aria-pressed="' + ((cur || "") === v) + '">' + esc(l) + (n == null ? "" : "<em>" + fmt.num(n) + "</em>") + "</button>").join("") + "</div>";
  /** Every row of a filtered list, page by page, for the CSV file. */
  AMH.all = async (fn, p) => { const out = []; for (let page = 1; page <= 50; page++) { const r = await rpc(fn, { p: Object.assign({}, p, { page, size_page: 1000 }) }); out.push(...r.rows); if (out.length >= r.n || !r.rows.length) break; } return out; };
  const itemText = l => l.map(i => i.quantity + " × " + U.size(i.size)).join(" + ");
  async function exportOrders(p) {
    try { const rows = await AMH.all("crm_orders", p); U.csv("commandes", [["Commande", "Reçue le", "Origine", "Client", "Téléphone", "Ville", "Adresse", "Produits", "Pots", "Total DH", "Annulée"]].concat(rows.map(r => [r.id, fmt.dateTime(r.at), T.SOURCE[r.source], r.name, fmt.phone(r.phone), r.city, r.address, itemText(r.items), r.jars, r.total, r.cancelled ? "oui" : ""]))); } catch (e) { U.fail(e); }
  }

  AMH.pages.commandes = {
    render(view) {
      view.innerHTML = '<div data-requests></div><section class="card list-card"><div data-tabs></div>' + AMH.filterBar("Nom, téléphone, n° de commande…", sel("size", "Format : tous", [["850g", "850 g seul"], ["1200g", "1200 g seul"], ["mixed", "Les deux formats"]]) + '<select class="f-extra" data-f="city" aria-label="Ville"></select>' + dates, '<button class="btn ghost sm push" type="button" data-export>' + AMH.icon("download", 15) + "Exporter</button>") + '<div data-body><div class="loading"><span class="spin"></span></div></div></section>';
      AMH.wireList(view, { sort: "date" });
      view.addEventListener("click", async e => {
        if (e.target.closest("[data-export]")) exportOrders(AMH.route().params);
        if (e.target.closest("[data-view]")) AMH.nav({ view: AMH.route().params.view ? "" : "all" });
        const b = e.target.closest("[data-req]"); if (!b) return; const q = this.requests.find(x => String(x.id) === b.dataset.id);
        if (b.dataset.req === "order") AMH.newOrder({ name: q.customer && q.customer.name, phone: q.customer && q.customer.phone, city: q.customer && q.customer.city, address: q.customer && q.customer.address, items: q.items, language: q.language, note: "Demande WhatsApp traitée par une personne", after: id => rpc("crm_resolve_intervention", { p_id: q.id, p_resolution: "Commande créée : " + id }) });
        else U.form("Marquer comme traité", [{ name: "how", label: "Ce qui a été fait", type: "textarea", required: true, max: 300 }], { save: v => rpc("crm_resolve_intervention", { p_id: q.id, p_resolution: v.how }) }).then(r => r && AMH.done("Demande traitée."));
      });
    },
    async load(view, q, live) {
      const r = await rpc("crm_orders", { p: q }); if (!live()) return; this.requests = r.requests;
      $("[data-tabs]", view).innerHTML = AMH.tabs("source", q.source, [["", "Toutes", r.counts.all], ["website", "Site web", r.counts.website], ["whatsapp", "WhatsApp", r.counts.whatsapp], ["manual", "Manuelles", r.counts.manual]]);
      fill(view, "city", r.cities, "Ville : toutes"); AMH.syncFilters(view, q);
      const show = r.requests.length && (!q.source || q.source === "whatsapp");
      $("[data-requests]", view).innerHTML = show ? '<section class="card req"><div class="card-head"><h2>Demandes WhatsApp à traiter <em class="count">' + r.requests.length + '</em></h2></div><p class="card-intro">Au-delà de ' + U.jars(AMH.start.settings.auto_order_max_jars) + ', le chatbot transmet la demande à une personne. Ce ne sont pas encore des commandes.</p><ul class="req-list">' + r.requests.map(x => "<li><div><b>" + esc((x.customer && x.customer.name) || "Client WhatsApp") + "</b> <span class=\"muted\">" + esc(fmt.phone(x.customer && x.customer.phone)) + " · " + esc(x.problem === "large_order" ? "grande commande" : "demande incomplète") + " · " + esc(fmt.ago(x.at)) + '</span><p class="req-items">' + U.items(Array.isArray(x.items) ? x.items : []) + '</p></div><div class="row-actions">' + (x.customer && x.customer.phone ? '<a class="btn ghost sm" target="_blank" rel="noopener noreferrer" href="' + esc(U.wa(x.customer.phone)) + '">WhatsApp</a>' : "") + '<button class="btn primary sm" type="button" data-req="order" data-id="' + x.id + '">Créer la commande</button><button class="btn ghost sm" type="button" data-req="done" data-id="' + x.id + '">Marquer comme traité</button></div></li>').join("") + "</ul></section>" : "";
      $("[data-body]", view).innerHTML = U.table([
        { label: "Commande", sort: "date", html: x => '<b class="mono">' + esc(x.id) + '</b><small class="sub">' + esc(fmt.dateTime(x.at)) + "</small>" }, { label: "Client", sort: "name", html: who }, { label: "Ville et adresse", sort: "city", html: place, cls: "w-place" },
        { label: "Format et quantité", sort: "jars", html: x => U.items(x.items) + (x.items.length > 1 ? '<small class="sub">' + U.jars(x.jars) + "</small>" : "") }, { label: "Total", sort: "total", cls: "num", html: x => "<b>" + fmt.dh(x.total) + "</b>" }, { label: "Origine", sort: "source", html: x => '<span class="chips">' + U.source(x.source) + state(x) + "</span>" }
      ], r.rows, { sort: q.sort || "date", dir: q.dir || "desc", n: r.n, page: r.page, row: rowAttr, emptyIcon: "orders", empty: Object.keys(q).some(k => k !== "commande") ? "Aucune commande ne correspond à ces filtres." : "Aucune commande enregistrée." }) + '<p class="list-sum">Total affiché : <b>' + fmt.dh(r.sum) + "</b>" + (r.cancelled ? '<button class="link" type="button" data-view>' + (q.view ? "Masquer les annulées" : "Afficher aussi les annulées") + "</button>" : "") + "</p>";
    }
  };

  /* Order details -------------------------------------------------------------------------------------------------- */
  const orderText = o => [o.name, fmt.phone(o.phone), o.city, o.address, itemText(o.items), "Total : " + o.total + " DH", "Commande : " + o.id].join("\n");
  AMH.drawers.commande = async id => {
    const o = await rpc("crm_order", { p_id: id });
    const field = (l, v, copy) => '<div class="cp"><dt>' + l + "</dt><dd>" + esc(v) + '</dd><button class="icon-btn" type="button" data-copy="' + esc(copy || v) + '" aria-label="Copier : ' + l.toLowerCase() + '">' + AMH.icon("copy", 16) + "</button></div>";
    const html = '<header class="panel-head drawer-head"><div><p class="eyebrow">Commande reçue le ' + esc(fmt.dateTime(o.at)) + '</p><h2 id="drawer-title" class="mono">' + esc(o.id) + '</h2><div class="chips">' + U.source(o.source) + state(o) + '</div></div><button class="icon-btn" type="button" data-close aria-label="Fermer">' + AMH.icon("close") + '</button></header><div class="drawer-body">' +
      '<section class="d-sec"><div class="sec-head"><h3>Client</h3><div class="row-actions">' + (o.cancelled ? "" : '<button class="btn primary sm" type="button" data-do="edit">' + AMH.icon("pen", 15) + "Corriger</button>") + '<button class="btn ghost sm" type="button" data-copy="' + esc(orderText(o)) + '">' + AMH.icon("copy", 15) + 'Tout copier</button></div></div><dl class="copy-list">' + field("Nom", o.name) + field("Téléphone", fmt.phone(o.phone), fmt.phone(o.phone).replace(/ /g, "")) + field("Ville", o.city) + field("Adresse", o.address) + "</dl></section>" +
      '<section class="d-sec"><h3>Produits</h3><table class="items"><tbody>' + o.lines.map(l => '<tr><td class="pic"><img src="assets/img/jar-' + esc(l.size) + '-340.webp" alt="" width="46" height="46"></td><td><b>AMANAR HONEY ' + esc(U.size(l.size)) + '</b><small class="sub">' + fmt.num(l.quantity) + " × · " + esc(U.priceRule(l)) + '</small></td><td class="num"><b>' + fmt.dh(l.total) + "</b></td></tr>").join("") + '</tbody><tfoot><tr><td colspan="2">Total · ' + U.jars(o.jars) + '</td><td class="num"><b>' + fmt.dh(o.total) + "</b></td></tr></tfoot></table></section>" +
      '<section class="d-sec"><h3>Fiche client</h3><button class="link-row" type="button" data-open="client:' + o.customer.id + '"><span class="avatar sm">' + esc(U.initials(o.customer.name)) + "</span><span><b>" + esc(o.customer.name) + "</b><small>" + T.n(o.customer.orders, "commande") + "</small></span>" + AMH.icon("chevron", 16) + '</button><div class="row-actions">' + (o.followup ? '<button class="btn ghost sm" type="button" data-open="relance:' + o.followup + '">Voir la relance</button>' : o.blocked ? '<span class="chip">Ne plus contacter</span>' : '<button class="btn gold sm" type="button" data-do="follow">' + AMH.icon("plus", 14) + "Ajouter au suivi</button>") + "</div></section>" +
      '<section class="d-sec"><h3>Notes</h3>' + (o.notes ? '<pre class="notes">' + esc(o.notes) + "</pre>" : "") + '<form class="note-form"><input name="t" maxlength="500" placeholder="Ajouter une note" aria-label="Ajouter une note"><button class="btn ghost sm" type="submit">Ajouter</button></form></section>' +
      '<section class="d-sec"><h3>Historique</h3>' + U.timeline(o.history.map(h => ({ text: T.action(h.action, h.detail), at: h.at, who: T.actor(h.actor) }))) + "</section>" +
      (AMH.isOwner() && !o.cancelled ? '<section class="d-sec"><button class="btn danger sm" type="button" data-do="cancel">Annuler la commande</button></section>' : "") + "</div>";
    const ACT = {
      edit: () => AMH.editOrder(o),
      cancel: () => U.form("Annuler la commande " + o.id, [{ name: "why", label: "Raison de l’annulation", type: "textarea", required: true, max: 300 }], { danger: true, submit: "Confirmer l’annulation", intro: "Elle sort des listes et des chiffres, mais reste dans l’historique. C’est définitif.", save: v => rpc("crm_cancel_order", { p_order: o.id, p_reason: v.why }) }).then(r => r && AMH.done("Commande annulée.")),
      follow: () => AMH.newFollowup({ type: "client", name: o.name, phone: o.phone, city: o.city, language: o.language, source_order_id: o.id, customer_id: o.customer_id })
    };
    return { html, wire(p) {
      p.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b) ACT[b.dataset.do](); });
      $(".note-form", p).onsubmit = e => { e.preventDefault(); const t = e.target.t.value.trim(); if (t) rpc("crm_add_order_note", { p_order: id, p_text: t }).then(() => AMH.done("Note ajoutée.")).catch(U.fail); };
    } };
  };
  const langs = () => ["darija_ar", "darija_lat", "ar", "fr", "en"].map(l => [l, T.LANG[l]]);
  const contact = v => [{ name: "name", label: "Nom complet", required: true, value: v.name, max: 80 }, { name: "phone", label: "Téléphone", type: "tel", required: true, value: fmt.phone(v.phone), max: 20 }, { name: "city", label: "Ville", required: true, value: v.city, list: "cities", max: 60 }, { name: "address", label: "Adresse détaillée", required: true, value: v.address, max: 200 }];
  const cities = el => el.insertAdjacentHTML("beforeend", '<datalist id="cities">' + AMH.cities.map(c => '<option value="' + esc(c.fr) + '">' + esc(c.ar) + "</option>").join("") + "</datalist>");
  AMH.contactFields = contact; AMH.addCities = cities; AMH.languages = langs;

  /* One form for a manual order and for a correction: no limit on the total, 1 to 9999 jars per size.
     The price shown is recalculated by the database. In a correction, a size already ordered keeps its price list. ------ */
  AMH.editOrder = o => AMH.newOrder(Object.assign({}, o, { edit: o }));
  AMH.newOrder = pre => {
    pre = pre || {}; const was = pre.edit, own = was ? Object.fromEntries(was.lines.map(l => [l.size, l])) : {}, req = crypto.randomUUID();
    const products = AMH.start.products.filter(p => p.active || own[p.id]).map(p => own[p.id] ? { id: p.id, jar_prices: own[p.id].jar_prices, price_extra: own[p.id].price_extra } : p), q = Object.fromEntries(products.map(p => [p.id, 0])); (Array.isArray(pre.items) ? pre.items : []).forEach(i => { if (i.size in q) q[i.size] += Math.trunc(+i.quantity) || 0; });
    const f = x => U.field(x), c = contact({ name: pre.name, phone: pre.phone, city: pre.city, address: pre.address });
    const p = U.open("dialog", U.head(was ? "Corriger la commande " + was.id : "Nouvelle commande") + '<form class="dialog-form order-form" novalidate><div class="of-grid"><section class="of-col"><h3>Client</h3>' + f(c[1]) + '<div data-known aria-live="polite"></div>' + f(c[0]) + f(c[2]) + f(c[3]) + '</section><section class="of-col"><h3>Pots</h3>' + products.map(x => '<div class="qty-row"><img src="assets/img/jar-' + esc(x.id) + '-340.webp" alt="" width="52" height="52"><div><b>' + esc(U.size(x.id)) + '</b><small class="sub">' + esc(U.priceRule(x)) + "</small></div><div class=\"stepper\"><button class=\"icon-btn\" type=\"button\" data-step=\"-1\" data-size=\"" + esc(x.id) + '" aria-label="Un pot de moins, ' + esc(U.size(x.id)) + '">' + AMH.icon("minus", 16) + '</button><input inputmode="numeric" maxlength="4" data-q="' + esc(x.id) + '" aria-label="Nombre de pots de ' + esc(U.size(x.id)) + '" value="' + q[x.id] + '"><button class="icon-btn" type="button" data-step="1" data-size="' + esc(x.id) + '" aria-label="Un pot de plus, ' + esc(U.size(x.id)) + '">' + AMH.icon("plus", 16) + "</button></div></div>").join("") + '<div class="price-box" aria-live="polite"></div>' + f({ name: "language", label: "Langue du client", type: "select", value: pre.language || AMH.start.settings.default_order_language, options: langs() }) + (was ? "" : f({ name: "note", label: "Note", max: 500, value: pre.note })) + '</section></div><p class="form-error" role="alert" hidden></p><footer class="panel-foot"><button type="button" class="btn ghost" data-close>Annuler</button><button class="btn primary" type="submit">' + (was ? "Enregistrer la correction" : "Enregistrer la commande") + '</button></footer></form>', { wide: true });
    const el = $("form", p), err = $(".form-error", el); cities(el); el.addEventListener("input", () => { err.hidden = true; });
    const sum = () => { const on = products.filter(x => q[x.id] > 0); $(".price-box", el).innerHTML = (on.length ? on.map(x => '<div class="pb-line"><span>' + fmt.num(q[x.id]) + " × " + esc(U.size(x.id)) + "</span><b>" + fmt.dh(U.lineTotal(x, q[x.id])) + "</b></div>").join("") : '<p class="muted">Choisissez les quantités.</p>') + '<div class="pb-total"><span>Total</span><b>' + fmt.dh(on.reduce((a, x) => a + U.lineTotal(x, q[x.id]), 0)) + "</b></div>"; };
    const known = async () => { const v = el.phone.value; if (v.replace(/\D/g, "").length < 9) { $("[data-known]", el).innerHTML = ""; return; } try { const r = await rpc("crm_phone", { p_phone: v }); if (v !== el.phone.value) return; const k = r.customer; $("[data-known]", el).innerHTML = k ? '<p class="known">' + AMH.icon("check", 15) + "<span>Client connu : <b>" + esc(k.name) + "</b>, " + T.n(k.orders, "commande") + "</span></p>" : ""; if (k) { if (!el.elements.name.value) el.elements.name.value = k.name || ""; if (!el.city.value) el.city.value = k.city || ""; if (!el.address.value) el.address.value = k.address || ""; } } catch (e) { /* only a help */ } };
    let t = 0; el.phone.addEventListener("input", () => { clearTimeout(t); t = setTimeout(known, 350); }); if (pre.phone) known();
    el.addEventListener("click", e => { const b = e.target.closest("[data-step]"); if (!b) return; const s = b.dataset.size; q[s] = Math.min(9999, Math.max(0, q[s] + +b.dataset.step)); $('[data-q="' + s + '"]', el).value = q[s]; sum(); });
    el.addEventListener("input", e => { const s = e.target.dataset.q; if (!s) return; e.target.value = e.target.value.replace(/\D/g, ""); q[s] = +e.target.value || 0; sum(); }); sum();
    el.addEventListener("submit", async e => {
      e.preventDefault(); const say = m => { err.textContent = m; err.hidden = false; }; err.hidden = true;
      const bad = [["phone", "le téléphone"], ["name", "le nom"], ["city", "la ville"], ["address", "l’adresse"]].find(x => !el.elements[x[0]].value.trim()); if (bad) { say("Indiquez " + bad[1] + "."); el.elements[bad[0]].focus(); return; }
      const items = products.filter(x => q[x.id] > 0).map(x => ({ size: x.id, quantity: q[x.id] })); if (!items.length) return say("Ajoutez au moins un pot.");
      const b = $("[type=submit]", el); b.disabled = true; p.parentNode.classList.add("busy");
      const who = { name: el.elements.name.value.trim(), phone: el.phone.value.trim(), city: el.city.value.trim(), address: el.address.value.trim() };
      try {
        if (was) { await rpc("crm_update_order", { p_order: was.id, p: Object.assign(who, { language: el.language.value, items }) }); U.close("dialog"); AMH.done("Commande corrigée."); return; }
        const r = await rpc("crm_create_manual_order", { p: { client_request_id: req, language: el.language.value, note: el.note.value.trim(), items, customer: who } });
        if (!r || !r.order_id) throw new AMH.api.ApiError(r && r.reason === "INVALID" ? "INVALID_ORDER" : "SERVER");
        if (pre.after) await pre.after(r.order_id).catch(U.fail);
        U.close("dialog"); AMH.done("Commande " + r.order_id + " enregistrée."); AMH.open("commande", r.order_id);
      } catch (x) { b.disabled = false; p.parentNode.classList.remove("busy"); say(T.err(x)); }
    });
  };
})();
