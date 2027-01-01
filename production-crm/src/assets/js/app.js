/* Application shell: sign-in, activation of an invitation, menu, search, addresses (#/page?filters), refresh and sign-out. */
(function () {
  "use strict";
  const AMH = window.AMH, U = AMH.ui, { esc, $, $$ } = U, api = AMH.api;
  const NAV = [
    ["tableau-de-bord", "Tableau de bord", "dashboard"], ["commandes", "Commandes", "orders", c => c.requests], ["clients", "Clients", "users"], ["relances", "Suivi des relances", "chat", c => c.due],
    ["analyses", "Analyses", "chart"], ["journal", "Journal", "clock"], ["parametres", "Paramètres", "gear"], ["equipe", "Équipe", "team"]];
  const DRAWERS = ["commande", "client", "relance"];
  AMH.pages = {}; AMH.drawers = {}; AMH.start = null;
  let shown = null, seq = 0, built = false, poll = 0, lastMove = Date.now();

  /* Addresses ------------------------------------------------------------------------------------------------ */
  function route() { const [p, q] = (location.hash.replace(/^#\/?/, "") || NAV[0][0]).split("?"); return { path: p, params: Object.fromEntries(new URLSearchParams(q || "")) }; }
  function address(path, params) { const q = new URLSearchParams(Object.entries(params || {}).filter(([, v]) => v != null && v !== "")).toString(); return "#/" + path + (q ? "?" + q : ""); }
  AMH.route = route;
  AMH.go = (path, params) => { location.hash = address(path, params); };
  /** Changes filters of the current page. Any new filter starts again at page 1. */
  AMH.nav = p => { const r = route(), n = Object.assign({}, r.params, "page" in p ? {} : { page: "" }, p); history.replaceState(null, "", address(r.path, n)); load(); };
  AMH.open = (kind, id) => { const r = route(), n = Object.assign({}, r.params); DRAWERS.forEach(k => delete n[k]); n[kind] = id; location.hash = address(r.path, n); };
  AMH.closeDrawer = () => { const r = route(); if (!DRAWERS.some(k => r.params[k])) return; DRAWERS.forEach(k => delete r.params[k]); history.replaceState(null, "", address(r.path, r.params)); };
  const filtersOf = r => { const p = Object.assign({}, r.params); DRAWERS.forEach(k => delete p[k]); return address(r.path, p); };
  AMH.isOwner = () => !!AMH.start && AMH.start.me.role === "owner";
  AMH.product = id => AMH.start.products.find(p => p.id === id);

  /* Page ------------------------------------------------------------------------------------------------------ */
  async function show() {
    const r = route();
    if (r.path === "activation") return AMH.activation(r.params.code || "");
    if (!api.session()) return signIn();
    if (!AMH.start) { splash(); try { AMH.start = await api.rpc("crm_start"); } catch (e) { if (e.code === "SIGNED_OUT" || e.code === "NOT_ALLOWED") return; return offline(e); } }
    if (!NAV.some(n => n[0] === r.path)) return AMH.go(NAV[0][0]);
    shell();
    if (!shown || shown.path !== r.path) {
      const old = $("#view"), view = old.cloneNode(false); old.replaceWith(view);                 // new element: no listeners left from the previous page
      const title = NAV.find(n => n[0] === r.path)[1]; $("#page-title").textContent = title; document.title = title + " · AMANAR HONEY CRM";
      document.body.classList.remove("nav-open"); window.scrollTo(0, 0); AMH.pages[r.path].render(view); if (shown) view.focus({ preventScroll: true });
      shown = r; marks(); load();
    } else if (filtersOf(shown) !== filtersOf(r)) load(); else shown = r;
    drawer(r);
  }
  async function load() {
    const r = route(), n = ++seq, view = $("#view"); if (!view || !AMH.pages[r.path]) return; shown = r; view.setAttribute("aria-busy", "true");
    try { await AMH.pages[r.path].load(view, r.params, () => n === seq && document.contains(view)); }
    catch (e) { if (n === seq && e.code !== "SIGNED_OUT" && e.code !== "NOT_ALLOWED") { if (!e.code) console.error(e); const box = $("[data-body]", view) || view; box.innerHTML = '<div class="card">' + U.empty(AMH.txt.err(e), "alert") + '<p class="c"><button class="btn ghost" type="button" data-retry>Réessayer</button></p></div>'; } }
    if (n === seq) view.removeAttribute("aria-busy");
  }
  let openNow = "";
  async function drawer(r, again) {
    const k = DRAWERS.find(x => r.params[x]), id = k && r.params[k], key = k ? k + ":" + id : "";
    if (!k) { openNow = ""; U.close("drawer"); return; } if (key === openNow && !again) return; openNow = key;
    const closed = () => { openNow = ""; AMH.closeDrawer(); };
    if (!again) U.open("drawer", '<div class="loading"><span class="spin"></span></div>', { onClose: closed });
    try { const paint = await AMH.drawers[k](id); if (openNow !== key) return; const y = again && $(".layer.drawer .drawer-body") ? $(".layer.drawer .drawer-body").scrollTop : 0; const p = U.open("drawer", paint.html, { onClose: closed }); if (paint.wire) paint.wire(p); const b = $(".drawer-body", p); if (b) b.scrollTop = y; }
    catch (e) { if (openNow === key) { U.close("drawer"); closed(); } U.fail(e); }
  }
  /** After any change: counters, page and open details are read again from the database. */
  AMH.refresh = async () => { const [s] = await Promise.all([api.rpc("crm_start").catch(() => null), load(), drawer(route(), true)]); if (s) { AMH.start = s; marks(); } };
  AMH.done = (msg, tone) => { U.toast(msg, tone); return AMH.refresh(); };

  /* Shell ------------------------------------------------------------------------------------------------------- */
  const logo = s => '<img src="assets/img/logo.webp" alt="" width="' + s + '" height="' + s + '">';
  function shell() {
    if (built) return; built = true; shown = null; document.body.className = "";
    const me = AMH.start.me, dev = AMH.start.settings.environment === "development";
    document.body.innerHTML = '<a class="skip" href="#view">Aller au contenu</a><div class="app"><aside class="sidebar" id="sidebar"><div class="brand">' + logo(42) + '<div><b>AMANAR HONEY</b><span>CRM</span></div><button class="icon-btn nav-close" type="button" aria-label="Fermer le menu">' + AMH.icon("close") + '</button></div><nav id="nav" aria-label="Menu principal">' +
      NAV.map(n => '<a class="nav-link" href="#/' + n[0] + '">' + AMH.icon(n[2], 19) + "<span>" + esc(n[1]) + "</span><em class=\"nav-badge\" hidden></em></a>").join("") + '</nav><div class="side-foot"><div class="me"><span class="avatar">' + esc(U.initials(me.name)) + "</span><div><b>" + esc(me.name) + "</b><span>" + AMH.txt.role(me.role) + '</span></div></div><div class="side-btns"><button class="link-btn" type="button" id="my-password">' + AMH.icon("lock", 15) + 'Mot de passe</button><button class="link-btn" type="button" id="sign-out">' + AMH.icon("logout", 15) + "Se déconnecter</button></div></div></aside><div class=\"scrim-nav\"></div>" +
      '<div class="main"><header class="topbar"><button class="icon-btn menu-btn" type="button" aria-label="Ouvrir le menu" aria-controls="sidebar">' + AMH.icon("menu") + '</button><h1 id="page-title" class="page-title"></h1>' + (dev ? '<span class="env" title="Base de développement : aucune donnée de production">Développement</span>' : "") + '<div class="search" role="search"><span class="search-ic">' + AMH.icon("search", 18) + '</span><input id="q" type="search" autocomplete="off" placeholder="Commande, client, téléphone…" aria-label="Rechercher" role="combobox" aria-expanded="false" aria-controls="q-list"><div class="search-results" id="q-list" role="listbox" hidden></div></div><button class="btn primary" type="button" id="new-order">' + AMH.icon("plus", 18) + '<span class="hide-xs">Nouvelle commande</span></button></header><main id="view" class="view" tabindex="-1"></main></div></div>';
    const nav = on => document.body.classList.toggle("nav-open", on);
    $(".menu-btn").onclick = () => { nav(true); $(".nav-close").focus(); }; $(".nav-close").onclick = $(".scrim-nav").onclick = () => nav(false);
    $("#new-order").onclick = () => AMH.newOrder(); $("#sign-out").onclick = () => leave(); $("#my-password").onclick = () => AMH.changePassword(); search();
    clearInterval(poll); poll = setInterval(check, 60000);
  }
  function marks() {
    const p = route().path, c = AMH.start.counts;
    $$(".nav-link").forEach((a, i) => { const n = NAV[i], v = n[3] ? n[3](c) : 0, b = $(".nav-badge", a); if (n[0] === p) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); b.hidden = !v; b.textContent = v; });
  }
  /** Once a minute: new orders appear by themselves, unless a form is open. */
  async function check() {
    if (document.hidden || !api.session() || !AMH.start) return;
    if (idle()) return leave("IDLE");
    try { const s = await api.rpc("crm_start"), fresh = s.last_order && s.last_order !== AMH.start.last_order, moved = JSON.stringify(s.counts) !== JSON.stringify(AMH.start.counts); AMH.start = s; marks(); if (fresh) U.toast("Nouvelle commande reçue.", "info"); if ((fresh || moved) && !$(".layer") && !/input|select|textarea/i.test(document.activeElement.tagName)) load(); } catch (e) { /* next minute */ }
  }
  function idle() { const s = api.session(), m = AMH.start && +AMH.start.settings.session_idle_minutes; return s && !s.keep && m && Date.now() - lastMove > m * 60000; }

  function search() {
    const input = $("#q"), box = $("#q-list"); let list = [], at = -1, timer = 0, n = 0;
    const shut = () => { box.hidden = true; at = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
    const pick = i => { const x = list[i]; if (!x) return; input.value = ""; shut(); input.blur(); AMH.open(x[0], x[1]); };
    async function find() {
      const q = input.value.trim(), me = ++n; if (q.length < 2) return shut();
      let r; try { r = await api.rpc("crm_search", { p_q: q }); } catch (e) { return; } if (me !== n || !document.contains(input)) return;
      list = r.orders.map(o => ["commande", o.id, "orders", o.id, o.name, U.fmt.dh(o.total)]).concat(r.customers.map(c => ["client", c.id, "users", c.name, "", U.fmt.phone(c.phone)]), r.followups.map(f => ["relance", f.id, "chat", f.name, "relance", AMH.txt.STAGE[f.stage]]));
      box.innerHTML = list.length ? list.map((x, i) => '<button type="button" class="sr-item" role="option" id="sr-' + i + '" data-i="' + i + '" tabindex="-1">' + AMH.icon(x[2], 16) + "<span><b>" + esc(x[3]) + "</b> " + esc(x[4]) + "</span><small>" + esc(x[5]) + "</small></button>").join("") : '<p class="sr-empty">Aucun résultat</p>'; box.hidden = false; at = -1; input.setAttribute("aria-expanded", "true");
    }
    input.oninput = () => { clearTimeout(timer); timer = setTimeout(find, 220); };
    input.onkeydown = e => { if (/^Arrow(Up|Down)$/.test(e.key) && list.length && !box.hidden) { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length; $$(".sr-item", box).forEach((b, i) => { b.classList.toggle("active", i === at); b.setAttribute("aria-selected", i === at); }); input.setAttribute("aria-activedescendant", "sr-" + at); } else if (e.key === "Enter") pick(Math.max(0, at)); else if (e.key === "Escape") shut(); };
    box.onpointerdown = e => { const b = e.target.closest(".sr-item"); if (b) { e.preventDefault(); pick(+b.dataset.i); } }; input.onblur = () => setTimeout(shut, 150);
  }

  /* Signed out --------------------------------------------------------------------------------------------------- */
  const door = html => { clearInterval(poll); built = false; shown = null; openNow = ""; document.body.className = "signin"; document.title = "AMANAR HONEY CRM"; document.body.innerHTML = '<main class="signin-wrap"><section class="signin-card">' + '<img class="signin-logo" src="assets/img/logo.webp" alt="AMANAR HONEY" width="84" height="84">' + html + '</section><p class="signin-legal">Accès réservé à l’équipe AMANAR HONEY</p></main>'; return $(".signin-card"); };
  const splash = () => { if (!built) door('<div class="loading"><span class="spin"></span><p class="muted">Ouverture du CRM…</p></div>'); };
  function offline(e) { const p = door("<h1>Le CRM ne répond pas</h1><p class=\"muted\">" + esc(AMH.txt.err(e)) + '</p><div class="signin-actions"><button class="btn primary lg" type="button">Réessayer</button><button class="btn ghost lg" type="button" data-out>Se déconnecter</button></div>'); $(".primary", p).onclick = show; $("[data-out]", p).onclick = () => leave(); }
  const WHY = { EXPIRED: "Votre session est terminée. Connectez-vous de nouveau.", IDLE: "Vous avez été déconnecté après une période sans activité.", NO_ACCESS: "Ce compte n’a pas accès au CRM, ou son accès a été désactivé.", READY: "Votre compte est prêt. Connectez-vous avec votre nouveau mot de passe." };
  const pass = (name, label, auto, hint) => '<div class="field"><label for="f-' + name + '">' + label + '</label><span class="pass"><input id="f-' + name + '" name="' + name + '" type="password" autocomplete="' + auto + '" maxlength="72" required><button type="button" class="icon-btn" data-eye aria-label="Afficher le mot de passe" aria-pressed="false">' + AMH.icon("eye", 18) + "</button></span>" + (hint ? '<small class="hint">' + hint + "</small>" : "") + "</div>";
  const eyes = p => $$("[data-eye]", p).forEach(b => { b.onclick = () => { const i = b.previousElementSibling, on = i.type === "password"; i.type = on ? "text" : "password"; b.setAttribute("aria-pressed", on); }; });
  function signIn(why, email) {
    AMH.start = null;
    const p = door("<h1>Connexion</h1>" + (WHY[why] ? '<p class="signin-note ' + (why === "READY" ? "ok" : "") + '" role="status">' + WHY[why] + "</p>" : '<p class="muted">Gérez les commandes, les clients et les relances.</p>') + '<form novalidate><div class="field"><label for="f-email">Adresse e-mail</label><input id="f-email" name="email" type="email" autocomplete="username" inputmode="email" maxlength="120" required value="' + esc(email || "") + '"></div>' + pass("password", "Mot de passe", "current-password") + '<label class="check"><input type="checkbox" name="keep"><span>Rester connecté<small>Seulement sur un appareil personnel</small></span></label><p class="form-error" role="alert" hidden></p><button class="btn primary lg" type="submit">Se connecter</button></form><p class="signin-help">Mot de passe oublié ? Demandez un nouveau lien au propriétaire du CRM.</p>');
    eyes(p); const f = $("form", p), er = $(".form-error", f); (email ? f.password : f.email).focus();
    f.onsubmit = async e => {
      e.preventDefault(); er.hidden = true; if (!f.email.value.trim() || !f.password.value) { er.textContent = "Saisissez votre e-mail et votre mot de passe."; er.hidden = false; return; }
      const b = $("[type=submit]", f); b.disabled = true; b.textContent = "Connexion…";
      try { await api.signIn(f.email.value.trim(), f.password.value, f.keep.checked); lastMove = Date.now(); if (route().path === "activation") history.replaceState(null, "", "#/"); show(); }
      catch (x) { if (!document.contains(f)) return; f.password.value = ""; b.disabled = false; b.textContent = "Se connecter"; er.textContent = AMH.txt.err(x); er.hidden = false; f.password.focus(); }
    };
  }
  AMH.onSignedOut = why => { if (document.body.classList.contains("signin") && $("form")) return; AMH.start = null; if (why === "NO_ACCESS") api.signOut(); signIn(why); };
  async function leave(why) { AMH.start = null; await api.signOut(); if (!why) history.replaceState(null, "", "#/"); signIn(why); }

  /** One-time link from the owner: the person chooses a password. The code leaves the address bar at once. */
  AMH.activation = async code => {
    history.replaceState(null, "", "#/activation"); door('<div class="loading"><span class="spin"></span></div>'); let i;
    try { i = await api.invite({ action: "check", code }); } catch (e) { const p = door('<h1>Lien non valable</h1><p class="muted">' + esc(AMH.txt.err(e)) + '</p><div class="signin-actions"><button class="btn primary lg" type="button">Aller à la connexion</button></div>'); $("button", p).onclick = () => { history.replaceState(null, "", "#/"); show(); }; return; }
    const reset = i.kind === "reset", p = door("<h1>" + (reset ? "Nouveau mot de passe" : "Bienvenue") + '</h1><p class="muted">' + (reset ? "Choisissez votre nouveau mot de passe." : "Activez votre accès au CRM AMANAR HONEY (" + AMH.txt.role(i.role).toLowerCase() + ").") + '</p><form novalidate>' + (reset ? "" : '<div class="field"><label for="f-name">Votre nom</label><input id="f-name" name="name" autocomplete="name" maxlength="80" required value="' + esc(i.name || "") + '"></div>') + '<div class="field"><label for="f-email">Adresse e-mail</label><input id="f-email" name="email" type="email" autocomplete="username" maxlength="120" required value="' + esc(i.email || "") + '"' + (i.email ? " readonly" : "") + "></div>" + pass("password", "Mot de passe", "new-password", "Au moins 10 caractères. Une phrase courte est un bon choix.") + pass("again", "Confirmer le mot de passe", "new-password") + '<p class="form-error" role="alert" hidden></p><button class="btn primary lg" type="submit">' + (reset ? "Enregistrer le mot de passe" : "Activer mon compte") + "</button></form>");
    eyes(p); const f = $("form", p), er = $(".form-error", f), say = m => { er.textContent = m; er.hidden = false; };
    f.onsubmit = async e => {
      e.preventDefault(); er.hidden = true; if (f.name && f.elements.name && !f.elements.name.value.trim()) return say("Indiquez votre nom."); if (!f.email.value.trim()) return say("Indiquez votre adresse e-mail."); if (f.password.value.length < 10) return say("Le mot de passe doit avoir au moins 10 caractères."); if (f.password.value !== f.again.value) return say("Les deux mots de passe sont différents.");
      const b = $("[type=submit]", f); b.disabled = true;
      try { const r = await api.invite({ action: "accept", code, password: f.password.value, name: f.elements.name ? f.elements.name.value.trim() : undefined, email: f.email.value.trim() }); await api.signOut(); history.replaceState(null, "", "#/"); signIn("READY", r.email); } catch (x) { b.disabled = false; say(AMH.txt.err(x)); }
    };
  };
  AMH.changePassword = () => U.form("Changer mon mot de passe", [{ name: "now", label: "Mot de passe actuel", type: "password", required: true, auto: "current-password", max: 72 }, { name: "next", label: "Nouveau mot de passe", type: "password", required: true, auto: "new-password", max: 72, hint: "Au moins 10 caractères." }, { name: "again", label: "Confirmer", type: "password", required: true, auto: "new-password", max: 72 }],
    { check: v => v.next.length < 10 ? "Le nouveau mot de passe doit avoir au moins 10 caractères." : v.next !== v.again ? "Les deux mots de passe sont différents." : "", save: v => api.changePassword(v.now, v.next) }).then(r => { if (r) U.toast("Mot de passe changé. Vos autres appareils sont déconnectés."); });

  /* Start ----------------------------------------------------------------------------------------------------------- */
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(t => addEventListener(t, () => { if (idle()) { leave("IDLE"); return; } lastMove = Date.now(); }, { passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
  document.addEventListener("click", e => {
    const o = e.target.closest("[data-open]"); if (o && !(e.target.closest("a,button") && e.target.closest("a,button") !== o)) { e.preventDefault(); const [k, ...id] = o.dataset.open.split(":"); AMH.open(k, id.join(":")); return; }
    if (e.target.closest("[data-retry]")) { AMH.refresh(); return; }
    const c = e.target.closest("[data-copy]"); if (c) U.copy(c.dataset.copy).then(ok => U.toast(ok ? "Copié." : "Copie impossible.", ok ? "ok" : "error"));
  });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("tr[data-open]")) e.target.click(); if (e.key === "Escape") document.body.classList.remove("nav-open"); });
  /* A preview without a database: nothing to sign in to, and it says so. */
  const start = AMH.config.url ? show : () => door('<h1>CRM en préparation</h1><p class="muted">La base de données de production n’est pas encore connectée. La connexion sera ouverte au lancement.</p>');
  addEventListener("hashchange", start); addEventListener("storage", e => { if (e.key === "amh-crm-session" && !e.newValue && AMH.start && !api.session()) { AMH.start = null; signIn(); } });
  addEventListener("DOMContentLoaded", start);
})();
