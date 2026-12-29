/* Amanar Honey. Plain JavaScript, no libraries.
   1 Opening story  2 Header  3 Menu  4 Ingredients  5 Order form  6 Cities */
(() => {
  "use strict";

  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const lang = root.lang;
  const rtl = root.dir === "rtl";
  const STORY_END = .8;   // the opening's motion is complete at this share of its story (the gold line ends last)
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  /* 1 Opening story ---------------------------------------------------- */
  // One continuous scene. Each ingredient holds two photographs of itself, one lit by golden honey
  // and one by the dark room; it changes from the first to the second while it travels.
  // gold / dark: centre in the two 1774 x 887 pictures. tall: centre on upright screens, as fractions.
  // turn / grow: how much the piece rotates and grows between the two. back: travels under the walnut, not over it.
  const NUTS = {
    pumpkin:   { gold: [793, 79], tall: [0.15, 0.085], dark: [1533, 660], turn: -41.5, grow: 1.173 },
    cashew:    { gold: [1086, 186], tall: [0.33, 0.235], dark: [1302, 194], turn: -11.5, grow: 1.152 },
    pistachio: { gold: [1370, 87], tall: [0.79, 0.095], dark: [1007, 539], turn: 52.2, grow: 1.097 },
    almond:    { gold: [1538, 251], tall: [0.79, 0.285], dark: [1059, 332], turn: 5.1, grow: 1.076 },
    walnut:    { gold: [1250, 444], tall: [0.385, 0.47], dark: [1272, 455], turn: 0, grow: 0.945 },
    brazil:    { gold: [1647, 434], tall: [0.83, 0.49], dark: [1338, 699], turn: -4.4, grow: 1.229 },
    hazelnut:  { gold: [1539, 631], tall: [0.79, 0.69], dark: [1544, 472], turn: 0, grow: 1.078 },
    pecan:     { gold: [1254, 767], tall: [0.42, 0.845], dark: [1100, 692], turn: 0.6, grow: 1.036 },
    goji:      { gold: [966, 636], tall: [0.14, 0.685], dark: [1488, 283], turn: 8.2, grow: 1.03, back: true }
  };
  const PIC = { w: 1774, h: 887 };
  const GROUP = { x: 1281, y: 447, w: 742, h: 690 };
  const opening = $(".opening"), scene = $(".scene"), intro = $(".brand-intro"), deep = $(".deep"), ember = $(".ember");
  const header = $(".site-header");

  if (!calm) {
    root.classList.add("story");
    const nuts = $$(".nut").map((el, i) => {
      const [gold, dark] = el.children;
      const n = { ...NUTS[el.dataset.nut], el, i, gold, dark };
      gold.style.transform = "translate(-50%, -50%)";
      dark.style.transform = `translate(-50%, -50%) rotate(${-n.turn}deg) scale(${1 / n.grow})`;
      n.from = {}; n.to = {};
      n.begin = .07 + (i * 4 % 9) * .009;
      return n;
    });
    const lines = [...$$("h1 span", intro), $("p", intro)];
    const rule = $(".gold-line");
    let W = 0, H = 0;

    function measure() {
      W = scene.clientWidth;
      H = scene.clientHeight;
      const tall = W / H <= 1.1;
      // the golden picture covers the screen and is held on its right side, where the ingredients are
      const cover = Math.max(W / PIC.w, H / PIC.h);
      const wide = W / H > 2;
      const s1 = tall ? Math.min(W * .00152, H * .00072) : H / PIC.h;
      let s2 = Math.min(H / PIC.h, W / PIC.w * 1.1), cx = W * GROUP.x / PIC.w, cy = H * GROUP.y / PIC.h;
      if (tall) {
        const top = header.offsetHeight, room = $("h1", intro).offsetTop - top - H * .02;
        s2 = Math.min(W * .92 / GROUP.w, room / GROUP.h);
        cx = W / 2;
        cy = top + room / 2;
      } else {
        // low screens: the group stays clear of the header
        const top = header.offsetHeight;
        s2 = Math.min(s2, (H - top - 12) / GROUP.h);
        cy = Math.max(cy, top + s2 * GROUP.h / 2);
      }
      for (const n of nuts) {
        const g = NUTS[n.el.dataset.nut];
        n.from.x = tall ? g.tall[0] * W : wide ? g.gold[0] / PIC.w * W : W - (PIC.w - g.gold[0]) * cover;
        n.from.y = tall ? g.tall[1] * H : g.gold[1] / PIC.h * H;
        n.from.s = s1;
        n.to.x = cx + (g.dark[0] - GROUP.x) * s2;
        n.to.y = cy + (g.dark[1] - GROUP.y) * s2;
        n.to.s = s2 * g.grow;
        n.el.classList.add("is-placed");
      }
      // the walnut is the still point: the others travel round it, as if the honey were stirred
      const core = nuts.find(n => n.el.dataset.nut === "walnut");
      for (const n of nuts) {
        for (const end of ["from", "to"]) {
          const dx = n[end].x - core[end].x, dy = n[end].y - core[end].y;
          n[end].r = Math.hypot(dx, dy);
          n[end].a = Math.atan2(dy, dx);
        }
        let turn = n.to.a - n.from.a;
        turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
        if (n.back && turn > 0) turn -= 2 * Math.PI;
        n.swing = turn;
      }
      measure.core = core;
    }

    let p = 0, target = 0, px = 0, py = 0, tx = 0, ty = 0, running = false, start = 0, last = 0;
    // the motion is complete at 0.8 of the story; the opening is exactly that long (style.css), so the page moves on at once
    const progress = () => clamp(-opening.getBoundingClientRect().top / ((opening.offsetHeight - H) / STORY_END));

    function frame(now) {
      if (!running) return;
      const dt = Math.min(.05, (now - last) / 1000 || .016);
      last = now;
      start ||= now;
      const time = (now - start) / 1000;
      const ease = 1 - Math.exp(-dt * 7);
      p = Math.abs(target - p) < .0004 ? target : mix(p, target, ease);
      px = mix(px, tx, ease * .5);
      py = mix(py, ty, ease * .5);

      deep.style.opacity = smooth(.14, .60, p);
      ember.style.opacity = smooth(.06, .32, p) * (1 - smooth(.60, .70, p)) * .62;
      const hub = measure.core, ht = smooth(.10, .66, p);
      const hx = mix(hub.from.x, hub.to.x, ht), hy = mix(hub.from.y, hub.to.y, ht);

      const shown = p > .42;
      intro.style.visibility = shown ? "visible" : "hidden";
      if (shown) {
        lines.forEach((el, i) => {
          const t = smooth(.43 + i * .05, .66 + i * .05, p);
          el.style.opacity = t;
          el.style.transform = `translateY(${(1 - t) * 2.2}rem)`;
        });
        const t = smooth(.60, .80, p);
        rule.style.opacity = t;
        rule.style.transform = `scaleX(${t})`;
      }

      for (const n of nuts) {
        const t = smooth(n.begin, n.begin + .56, p);
        // a slow drift in the honey that settles completely once the group is formed
        const float = (1 - smooth(0, .85, t)) * Math.min(1, time / 2.5);
        const angle = n.from.a + n.swing * t;
        const reach = mix(n.from.r, n.to.r, smooth(0, .8, t)) + (n === hub ? 0 : Math.sin(t * Math.PI) * Math.min(W, H) * (n.i % 2 ? .04 : 0));
        const x = clamp(hx + Math.cos(angle) * reach, W * .1, W * .93) + px * (8 + n.i % 3 * 5) * float;
        const y = clamp(hy + Math.sin(angle) * reach, H * .085, H * .9) + (Math.sin(time * .55 + n.i * 1.9) * H * .005 + py * 10) * float;
        const rot = n.turn * t + Math.sin(time * .4 + n.i) * 1.4 * float;
        n.el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${mix(n.from.s, n.to.s, t)})`;
        // the dark photograph covers the golden one before that one leaves, so a piece is never see-through
        n.dark.style.opacity = smooth(.15, .75, t);
        n.gold.style.opacity = 1 - smooth(.75, .97, t);
      }
      requestAnimationFrame(frame);
    }
    const run = on => {
      if (on === running) return;
      running = on;
      if (on) { last = 0; requestAnimationFrame(frame); }
    };
    let inView = true;
    new IntersectionObserver(([e]) => run((inView = e.isIntersecting) && !document.hidden)).observe(opening);
    document.addEventListener("visibilitychange", () => run(inView && !document.hidden));
    addEventListener("scroll", () => { target = progress(); }, { passive: true });
    const refit = () => { measure(); target = progress(); };
    addEventListener("resize", refit);
    if (document.fonts) document.fonts.ready.then(refit);
    if (matchMedia("(hover: hover)").matches) {
      opening.addEventListener("pointermove", e => { tx = .5 - e.clientX / W; ty = .5 - e.clientY / H; });
    }
    measure();
    p = target = progress();
    run(true);
  }

  /* 2 Header ----------------------------------------------------------- */
  function tone() {
    const end = opening.getBoundingClientRect();
    const line = header.offsetHeight / 2;
    let t = "solid";
    if (end.bottom > line) {
      const gone = -end.top / Math.max(1, (opening.offsetHeight - innerHeight) / STORY_END);
      t = calm && intro.getBoundingClientRect().top >= line ? "ink" : "light";
      header.classList.toggle("is-away", !calm && gone < .38);
    } else {
      header.classList.remove("is-away");
    }
    if (header.dataset.tone !== t) header.dataset.tone = t;
  }
  addEventListener("scroll", tone, { passive: true });
  addEventListener("resize", tone);
  tone();

  /* 3 Menu ------------------------------------------------------------- */
  const menu = $(".menu");
  $(".menu-button").addEventListener("click", () => menu.showModal());
  $(".menu-close").addEventListener("click", () => menu.close());
  $$(".menu a").forEach(a => a.addEventListener("click", () => menu.close()));
  matchMedia("(min-width: 761px)").addEventListener("change", e => { if (e.matches && menu.open) menu.close(); });

  /* 4 Ingredients -------------------------------------------------- */
  if (!calm && "IntersectionObserver" in window) {
    // the nine cards travel from right to left without end. One speed governs everything:
    // the row cruises, a hand or a dot may change its speed, and it always eases back to the cruise.
    const pot = $(".ingredients"), view = $(".pot-view"), track = $(".pot-track"), names = $$(".ingredient figcaption").map(n => n.textContent);
    const COUNT = names.length, SECONDS = 1.9;   // seconds for one card to take the place of the next
    let cards = [], step = 1, loop = 1, start = 0, cardW = 0, vw = 0, pos = 0, speed = 0, last = 0, frame = 0, seen = false, held = null, aim = null, current = -1;
    pot.classList.add("is-moving");
    ["tabindex", "role", "aria-label"].forEach(a => view.removeAttribute(a));

    const dots = document.createElement("div");
    dots.className = "pot-dots";
    names.forEach((name, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.go = i;
      b.setAttribute("aria-label", name);
      b.addEventListener("click", () => {
        // the shorter way round
        let d = (i * step - pos) % loop;
        if (d > loop / 2) d -= loop;
        if (d < -loop / 2) d += loop;
        aim = { at: pos + d, rest: 1.6 };
        wake();
      });
      dots.append(b);
    });
    view.after(dots);

    function fit() {
      const part = pos / step;
      vw = view.clientWidth;
      const list = track.children;
      cardW = parseFloat(getComputedStyle(list[0]).width);
      step = cardW + parseFloat(getComputedStyle(track).columnGap);
      loop = step * COUNT;
      // very wide, low screens need the row more than once to stay filled
      const sets = Math.max(1, Math.ceil((vw + step * 2) / loop));
      while (track.children.length > sets * COUNT) track.lastElementChild.remove();
      while (track.children.length < sets * COUNT) {
        const twin = track.children[track.children.length % COUNT].cloneNode(true);
        twin.setAttribute("aria-hidden", "true");
        track.append(twin);
      }
      loop = step * COUNT * sets;
      cards = [...track.children].map((el, i) => ({ el, i }));
      start = list[0].offsetLeft;
      pos = part * step;
      draw();
    }
    function draw() {
      for (const c of cards) {
        // where the card stands now; once it has left on the left it waits beyond the right edge
        let x = start + c.i * step - pos;
        x = ((x + step * 1.5) % loop + loop) % loop - step * 1.5;
        c.el.style.transform = `translate3d(${(x - start - c.i * step).toFixed(2)}px, 0, 0)`;
      }
      const now = ((Math.round(pos / step) % COUNT) + COUNT) % COUNT;
      if (now !== current) {
        dots.children[current]?.removeAttribute("aria-current");
        dots.children[now].setAttribute("aria-current", "true");
        current = now;
      }
    }
    function run(now) {
      frame = requestAnimationFrame(run);
      const dt = Math.min(.05, (now - last) / 1000 || .016);
      last = now;
      if (!held) {
        if (aim) {
          // glide to the chosen ingredient, rest on it for a moment, then travel on
          const left = aim.at - pos;
          speed = mix(speed, left * 3.4, 1 - Math.exp(-dt * 7));
          if (Math.abs(left) < .6 && (aim.rest -= dt) < 0) aim = null;
        } else {
          speed = mix(speed, step / SECONDS, 1 - Math.exp(-dt * 1.5));
        }
        pos += speed * dt;
      }
      draw();
    }
    function wake() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (seen && !document.hidden) { last = 0; frame = requestAnimationFrame(run); }
      pot.classList.toggle("is-resting", !seen);
    }

    // the row can be pulled by hand and keeps its swing
    view.addEventListener("pointerdown", e => {
      if (e.button || held) return;
      held = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
      aim = null;
      speed = 0;
      view.setPointerCapture(e.pointerId);
      view.classList.add("is-held");
    });
    view.addEventListener("pointermove", e => {
      if (!held || e.pointerId !== held.id) return;
      const dx = held.x - e.clientX, dt = Math.max(1, e.timeStamp - held.t) / 1000;
      pos += dx;
      speed = mix(speed, clamp(dx / dt, -2600, 2600), .35);
      held.x = e.clientX;
      held.t = e.timeStamp;
    });
    const drop = e => {
      if (!held || e.pointerId !== held.id) return;
      if (e.timeStamp - held.t > 90) speed = 0;
      held = null;
      view.classList.remove("is-held");
    };
    view.addEventListener("pointerup", drop);
    view.addEventListener("pointercancel", drop);
    view.addEventListener("dragstart", e => e.preventDefault());

    // all nine photographs load together, shortly before the section arrives
    const near = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { $$("img", track).forEach(i => { i.loading = "eager"; i.decode().catch(() => {}); }); near.disconnect(); }
    }, { rootMargin: "200% 0px" });
    near.observe(pot);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { threshold: .01 }).observe($(".pot-stage"));
    document.addEventListener("visibilitychange", wake);
    addEventListener("resize", fit);
    fit();
  }

  /* 5 Order form ------------------------------------------------------- */
  const T = {
    ar: {
      required: { name: "اكتب اسمك الكامل.", phone: "اكتب رقم هاتفك.", city: "اكتب اسم مدينتك.", address: "اكتب عنوانك." },
      phone: "اكتب رقماً مغربياً من 10 أرقام، مثل 06 12 34 56 78.",
      empty: "اختر برطماناً واحداً على الأقل.", nothing: "طلبك فارغ",
      sending: "لحظة من فضلك…", comma: "، ",
      saving: n => `توفير ${n} ${n % 100 > 10 ? "درهماً" : "درهم"}`,
      failed: "تعذّر تسجيل الطلب. معلوماتك ما زالت هنا، حاول مرة أخرى.",
      done: "النموذج يعمل كما يجب", doneText: "هذه نسخة للمعاينة، لذلك لم يُرسَل أي طلب.", again: "تعديل الطلب",
      long: "النص طويل جداً، اختصره من فضلك.",
      saved: "تم تسجيل طلبك", number: "رقم الطلب:", waiting: "يبقى توفّر هذه الكمية قيد التأكيد.", another: "طلب جديد",
      trial: "موقع تجريبي: يُسجَّل الطلب في قاعدة بيانات تجريبية ولن يتم توصيله.",
      unsure: "لم نتمكن من التأكد من تسجيل الطلب. اضغط مرة أخرى دون تغيير أي شيء: لن يُسجَّل الطلب مرتين.",
      prices: "تغيّرت الأسعار ولم يُسجَّل الطلب. أعد تحميل الصفحة ثم حاول مرة أخرى.",
      often: "محاولات كثيرة، ولم يُسجَّل الطلب. حاول لاحقاً أو راسلنا على واتساب: \u206606 09 00 64 32\u2069"
    },
    fr: {
      required: { name: "Indiquez votre nom complet.", phone: "Indiquez votre numéro de téléphone.", city: "Indiquez votre ville.", address: "Indiquez votre adresse." },
      phone: "Indiquez un numéro marocain à 10 chiffres, par exemple 06 12 34 56 78.",
      empty: "Choisissez au moins un pot.", nothing: "Votre commande est vide",
      sending: "Un instant…", comma: ", ",
      saving: n => `Économie ${n} DH`,
      failed: "La commande n’a pas pu être enregistrée. Vos informations sont conservées, réessayez.",
      done: "Le formulaire fonctionne", doneText: "Ceci est une version de démonstration\u00a0: aucune commande n’a été envoyée.", again: "Modifier la commande",
      long: "Ce texte est trop long, raccourcissez-le.",
      saved: "Votre commande est enregistrée", number: "Commande n°", waiting: "La disponibilité de cette quantité reste à confirmer.", another: "Nouvelle commande",
      trial: "Site de test\u00a0: la commande est enregistrée dans une base de test et ne sera pas livrée.",
      unsure: "Nous n’avons pas pu vérifier l’enregistrement. Appuyez de nouveau sans rien changer\u00a0: la commande ne sera pas enregistrée deux fois.",
      prices: "Les prix ont changé et la commande n’est pas enregistrée. Rechargez la page, puis réessayez.",
      often: "Trop de tentatives\u00a0: la commande n’est pas enregistrée. Réessayez plus tard ou écrivez-nous sur WhatsApp\u00a0: 06 09 00 64 32"
    }
  }[lang];

  // Orders are sent only from the addresses listed here, each to its own database. On any other address the form
  // is a demonstration: nothing leaves the page, and it says so (?order=error shows the failure message).
  // The key is Supabase's public one, made to be seen in a browser; it opens nothing by itself.
  const SERVICE = {
    "amanar-honey-dev.vercel.app": { url: "https://dvspyilfdradsbbkomrr.supabase.co/functions/v1/website-order", key: "sb_publishable_blRyZBVTErNmQraJwmsLGA_YBFjyR3S" }
  }[location.hostname];
  const refusal = (reason, fields) => Object.assign(new Error(reason), { reason, fields });
  const pause = ms => new Promise(ok => setTimeout(ok, ms));

  /* The same order keeps the same number of request until it is saved, also after a reload: however often it is
     sent, the database registers it once. Any change to the order makes it a new request. Only a fingerprint is kept. */
  const KEEP = "amanar-order";
  let request = null;
  async function requestFor(content) {
    const sum = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
    const print = [...new Uint8Array(sum)].map(x => x.toString(16).padStart(2, "0")).join("");
    if (!request) try { request = JSON.parse(sessionStorage.getItem(KEEP)); } catch { /* storage closed: memory is enough */ }
    if (!request || request.print !== print) request = { print, id: "web-" + crypto.randomUUID() };
    try { sessionStorage.setItem(KEEP, JSON.stringify(request)); } catch { /* same */ }
    return request.id;
  }
  function requestSaved() {
    request = null;
    try { sessionStorage.removeItem(KEEP); } catch { /* same */ }
  }

  // Resolves only once the database has answered that the order is saved, with the total shown here.
  // The order holds name, phone, city, address and, for each size taken, its offer: "offer-850": "850-2" means two jars of 850 g.
  async function sendOrder(order) {
    if (!SERVICE) {
      await pause(900);
      if (/order=error/.test(location.search)) throw refusal("SERVER");
      return null;
    }
    const lines = Object.keys(order).filter(k => k.startsWith("offer-")).map(k => { const [size, n] = order[k].split("-"); return { size, quantity: +n }; });
    const content = {
      language: lang, shown_total: price.order(lines),
      customer: { name: order.name.trim(), phone: western(order.phone.trim()), city: order.city.trim(), address: order.address.trim() },
      items: lines.map(l => ({ size: l.size + "g", quantity: l.quantity }))
    };
    const text = JSON.stringify({ client_request_id: await requestFor(JSON.stringify(content)), ...content });
    for (let attempt = 1; ; attempt++) {
      let status = 0, answer = null;
      const stop = new AbortController(), clock = setTimeout(() => stop.abort(), 20000);
      try {
        const res = await fetch(SERVICE.url, { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json", apikey: SERVICE.key, Authorization: "Bearer " + SERVICE.key }, body: text });
        status = res.status;
        answer = await res.json();
      } catch { /* no connection, no answer in time, or an unreadable one */ }
      clearTimeout(clock);
      if (status === 200 && answer?.ok === true && answer.order_number && answer.total === content.shown_total) { requestSaved(); return answer; }
      if (status >= 400 && status < 500 && answer?.ok === false) throw refusal(answer.reason, answer.fields);   // refused: nothing was saved
      if (attempt === 2) throw refusal("UNSURE");
      await pause(1500);
    }
  }

  const form = $(".order-form"), body = $(".form-body"), done = $(".done"), status = $(".status");
  const submit = $("[type=submit]", form), submitLabel = $("span", submit), submitText = submitLabel.textContent;
  const fields = $$(".field input", form), noOffer = $("#e-offer"), voice = $(".order-voice");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  /* One group of quantities for each size, so both sizes can be ordered together.
     The chosen inputs are the whole order: every price on screen is worked out by pricing.js,
     the only place where prices are set. The figures written in the page are what it shows without JavaScript. */
  const chosen = size => $(`[name="offer-${size}"]:checked`, form);
  const offer = (size, n) => $(`[name="offer-${size}"][value="${size}-${n}"]`, form) || beyond(size, n);
  const price = window.AmanarPricing;
  /* The cards stop at five; the basket goes on for a size whose prices do. One more choice in the same group,
     never seen, holds any larger number, so the order keeps its form: "offer-1200": "1200-12". */
  function beyond(size, n) {
    if (n < 1 || n > price.max(size)) return null;
    let more = $(`.offer-more[name="offer-${size}"]`, form);
    if (!more) {
      more = document.createElement("input");
      Object.assign(more, { type: "radio", name: `offer-${size}`, className: "offer-more", hidden: true });
      $(`.ledger-${size}`, form).append(more);
    }
    more.value = `${size}-${n}`;
    return more;
  }
  $$(".row input", form).forEach(r => {
    const [size, n] = r.value.split("-"), save = $(".row-save", r.parentElement);
    $(".row-price b", r.parentElement).textContent = price.total(size, +n);
    if (save) save.textContent = T.saving(price.saving(size, +n));
  });
  $$(".steps li", form).forEach(li => { $("b", li).textContent = price.jar(1200, +li.dataset.jar); });
  $$(".product a").forEach(a => { $("p b", a.parentElement).textContent = price.total(a.dataset.size, 1); });
  let touched = false;   // false while the order is still the one shown at the start

  // a figure changes: the old one leaves, the new one comes in
  function put(el, text) {
    const old = el.textContent;
    if (old === String(text)) return;
    el.textContent = text;
    if (still.matches || !el.animate || !el.offsetParent) return;
    const way = +text > +old ? 1 : -1, time = { duration: 420, easing: "cubic-bezier(.22,.8,.24,1)" };
    el.dataset.old = old;
    el.animate([{ transform: `translateY(${way * 70}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], time);
    el.animate([{ transform: `translateY(${-way * 60}%)`, opacity: .8 }, { transform: `translateY(${-way * 150}%)`, opacity: 0 }], { ...time, duration: 260, pseudoElement: "::after" });
  }
  function summary() {
    const said = [], lines = [];
    $$(".line", form).forEach(line => {
      const size = line.dataset.size, c = chosen(size), add = $(".line-add", line);
      $$(".line-offer, .line-price, .stepper, .line-remove", line).forEach(e => { e.hidden = !c; });
      if (c && !add.hidden) { line.classList.add("is-new"); line.addEventListener("animationend", () => line.classList.remove("is-new"), { once: true }); }
      add.hidden = !!c;
      line.classList.remove("is-large");
      if (!c) return;
      const n = c.value.split("-")[1];
      line.classList.toggle("is-large", price.total(size, +n) >= 1000);
      lines.push({ size, quantity: +n });
      put($(".line-offer b", line), n);
      put($(".stepper b", line), n);
      put($(".line-price b", line), price.total(size, +n));
      $$("[data-step]", line).forEach(b => b.setAttribute("aria-disabled", String(+n + +b.dataset.step < 1 || +n + +b.dataset.step > price.max(size))));
      said.push($(".line-offer", line).textContent.trim());
    });
    put($(".summary-total b"), price.order(lines));
    if (said.length) noOffer.hidden = true;
    return said.length ? said.join(T.comma) + T.comma + $(".summary-total").textContent.trim() : T.nothing;
  }
  function choose(input, on = true) {
    touched = true;
    input.checked = on;
    voice.textContent = summary();
  }
  $$(".row input", form).forEach(r => r.addEventListener("change", () => choose(r)));
  $$(".line", form).forEach(line => {
    const size = line.dataset.size;
    $$("[data-step]", line).forEach(b => b.addEventListener("click", () => {
      const next = offer(size, +chosen(size).value.split("-")[1] + +b.dataset.step);
      if (next) choose(next);
    }));
    $(".line-remove", line).addEventListener("click", () => { choose(chosen(size), false); $(".line-add", line).focus(); });
    $(".line-add", line).addEventListener("click", () => { choose(offer(size, 1)); $("[data-step='1']", line).focus(); });
  });
  summary();
  addEventListener("pageshow", summary);   // the browser may bring back an earlier choice

  // a jar in the showcase puts its size in the order: the first choice replaces the jar shown at the start, a later one is added
  $$(".product a").forEach(a => a.addEventListener("click", () => {
    const size = a.dataset.size, now = chosen(size) || offer(size, 1);
    if (!touched) $$("[name^=offer-]:checked", form).forEach(r => { r.checked = false; });
    choose(now);
  }));

  const LONGEST = { name: 80, phone: 30, city: 60, address: 200 };   // as in the database
  if (SERVICE) $(".proto", form).textContent = T.trial;
  const western = s => s.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  function check(input) {
    const v = input.value.trim();
    let msg = "";
    if (!v) msg = T.required[input.name];
    else if (input.name === "phone" && !/^(?:\+212|00212|0)[5-7]\d{8}$/.test(western(v).replace(/[\s.\-()]/g, ""))) msg = T.phone;
    else if (v.length > LONGEST[input.name]) msg = T.long;
    return mark(input, msg);
  }
  function mark(input, msg) {
    const out = $("#e-" + input.name);
    out.textContent = msg;
    out.hidden = !msg;
    input.setAttribute("aria-invalid", String(!!msg));
    return !msg;
  }
  fields.forEach(f => {
    f.addEventListener("blur", () => { if (f.value) check(f); });
    f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true") check(f); });
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (submit.getAttribute("aria-busy") === "true") return;
    status.hidden = true;
    const bad = fields.filter(f => !check(f)), empty = !$("[name^=offer-]:checked", form);
    noOffer.textContent = empty ? T.empty : "";
    noOffer.hidden = !empty;
    if (empty) { $(".line-add", form).focus(); return; }
    if (bad.length) { bad[0].focus(); return; }
    submit.setAttribute("aria-busy", "true");
    submitLabel.textContent = T.sending;
    try {
      const saved = await sendOrder(Object.fromEntries(new FormData(form)));   // null: demonstration
      const h = document.createElement("h3"), a = document.createElement("p"), b = document.createElement("p"), again = document.createElement("button");
      h.textContent = saved ? T.saved : T.done;
      a.textContent = summary();
      b.textContent = saved ? T.trial : T.doneText;
      again.type = "button";
      again.className = "button";
      again.textContent = saved ? T.another : T.again;
      again.addEventListener("click", () => {
        if (saved) { form.reset(); touched = false; summary(); }
        done.hidden = true;
        body.hidden = false;
        fields[0].focus();
      });
      done.replaceChildren(h, a, b, again);
      if (saved) {
        const n = document.createElement("p"), no = document.createElement("bdi");
        no.textContent = saved.order_number;
        n.append(T.number + " ", no);
        a.after(n);
        if (saved.result === "stock_short") { const w = document.createElement("p"); w.textContent = T.waiting; n.after(w); }
      }
      body.hidden = true;
      done.hidden = false;
      done.focus();
    } catch (e) {
      const wrong = fields.filter(f => e.fields?.[f.name]);
      wrong.forEach(f => mark(f, e.fields[f.name] === "TOO_LONG" ? T.long : f.name === "phone" ? T.phone : T.required[f.name]));
      status.textContent = { UNSURE: T.unsure, PRICE_MISMATCH: T.prices, RATE_LIMIT: T.often }[e.reason] || T.failed;
      status.hidden = false;
      wrong[0]?.focus();
    } finally {
      submit.removeAttribute("aria-busy");
      submitLabel.textContent = submitText;
    }
  });

  /* 6 Cities ----------------------------------------------------------- */
  // A list to choose from, found by either name. Any other town can still be typed: delivery covers all of Morocco.
  const CITIES = ("Agadir|أكادير,Aït Melloul|آيت ملول,Al Hoceïma|الحسيمة,Asilah|أصيلة,Azemmour|أزمور,Azilal|أزيلال,Azrou|أزرو,Ben Guerir|ابن جرير,Béni Mellal|بني ملال,Benslimane|بنسليمان,"
    + "Berkane|بركان,Berrechid|برشيد,Boujdour|بوجدور,Bouskoura|بوسكورة,Bouznika|بوزنيقة,Casablanca|الدار البيضاء,Chefchaouen|شفشاون,Chichaoua|شيشاوة,Dakhla|الداخلة,El Jadida|الجديدة,"
    + "Errachidia|الرشيدية,Essaouira|الصويرة,Fès|فاس,Figuig|فكيك,Fnideq|الفنيدق,Fquih Ben Salah|الفقيه بن صالح,Guelmim|كلميم,Guercif|جرسيف,Ifrane|إفران,Inezgane|إنزكان,Jerada|جرادة,"
    + "Kasba Tadla|قصبة تادلة,Kelâat Sraghna|قلعة السراغنة,Kénitra|القنيطرة,Khémisset|الخميسات,Khénifra|خنيفرة,Khouribga|خريبكة,Ksar El Kébir|القصر الكبير,Laâyoune|العيون,Larache|العرائش,"
    + "Marrakech|مراكش,Martil|مرتيل,M’diq|المضيق,Meknès|مكناس,Midelt|ميدلت,Mohammédia|المحمدية,Nador|الناظور,Ouarzazate|ورزازات,Ouazzane|وزان,Oued Zem|وادي زم,Oujda|وجدة,Rabat|الرباط,"
    + "Safi|آسفي,Salé|سلا,Sefrou|صفرو,Settat|سطات,Sidi Bennour|سيدي بنور,Sidi Ifni|سيدي إفني,Sidi Kacem|سيدي قاسم,Sidi Slimane|سيدي سليمان,Skhirat|الصخيرات,Smara|السمارة,Tan-Tan|طانطان,"
    + "Tanger|طنجة,Taounate|تاونات,Taourirt|تاوريرت,Taroudant|تارودانت,Tata|طاطا,Taza|تازة,Témara|تمارة,Tétouan|تطوان,Tinghir|تنغير,Tiznit|تيزنيت,Youssoufia|اليوسفية,Zagora|زاكورة")
    .split(",").map(c => c.split("|"));
  const own = lang === "ar" ? 1 : 0;
  // accents, hamza and the article do not matter when searching
  const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0655]/g, "").replace(/[’'\-\s]+/g, " ").replace(/ة/g, "ه").trim().toLowerCase().replace(/^ال/, "");
  CITIES.sort((a, b) => a[own].localeCompare(b[own], lang));
  const city = $("#f-city"), box = city.parentElement, opener = $(".city-open", box), list = document.createElement("ul");
  let on = -1;
  list.className = list.id = "cities";
  list.hidden = true;
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", opener.getAttribute("aria-label"));
  box.append(list);
  for (const [k, v] of Object.entries({ role: "combobox", "aria-expanded": "false", "aria-controls": "cities", "aria-autocomplete": "list", autocomplete: "off" })) city.setAttribute(k, v);

  const options = () => $$("[role=option]", list);
  function light(i) {
    const all = options();
    all.forEach((o, k) => o.classList.toggle("is-on", k === i));
    on = i;
    if (!all[i]) { city.removeAttribute("aria-activedescendant"); return; }
    city.setAttribute("aria-activedescendant", all[i].id);
    list.scrollTop = all[i].offsetTop - (list.clientHeight - all[i].offsetHeight) / 2;
  }
  function shut() {
    list.hidden = true;
    city.setAttribute("aria-expanded", "false");
    light(-1);
  }
  function take(name) {
    city.value = name;
    city.dispatchEvent(new Event("input", { bubbles: true }));
    shut();
  }
  function show(all) {
    const q = all ? "" : plain(city.value);
    const found = CITIES.filter(c => c.some(n => plain(n).startsWith(q)));
    if (q) found.push(...CITIES.filter(c => !found.includes(c) && c.some(n => plain(n).includes(q))));
    list.replaceChildren(...found.map((c, i) => {
      const o = document.createElement("li");
      o.id = "city-" + i;
      o.setAttribute("role", "option");
      o.setAttribute("aria-selected", String(c[own] === city.value));
      o.textContent = c[own];
      o.addEventListener("click", () => take(c[own]));
      return o;
    }));
    if (!found.length) { shut(); return; }   // a town that is not in the list: what is typed counts
    const r = box.getBoundingClientRect();
    list.classList.toggle("is-above", innerHeight - r.bottom < 200 && r.top > 280);
    list.hidden = false;
    city.setAttribute("aria-expanded", "true");
    light(-1);
    const now = $("[aria-selected=true]", list);
    list.scrollTop = now ? now.offsetTop - 80 : 0;
    list.scrollIntoView({ block: "nearest" });
  }
  city.addEventListener("input", e => { if (e.isTrusted) show(); });
  city.addEventListener("click", () => { if (list.hidden) show(true); });
  [list, opener].forEach(e => e.addEventListener("mousedown", m => m.preventDefault()));   // the field keeps the focus
  opener.addEventListener("click", () => {
    if (!list.hidden) { shut(); return; }
    if (matchMedia("(pointer: fine)").matches) city.focus();   // on a phone the list opens without the keyboard
    show(true);
  });
  city.addEventListener("keydown", e => {
    const n = options().length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) show(!city.value);
      else light(e.key === "ArrowDown" ? (on + 1) % n : (on <= 0 ? n : on) - 1);
    } else if (e.key === "Enter" && !list.hidden && on >= 0) { e.preventDefault(); take(options()[on].textContent); }
    else if (e.key === "Escape" && !list.hidden) { e.preventDefault(); shut(); }
  });
  city.addEventListener("blur", shut);
  document.addEventListener("pointerdown", e => { if (!list.hidden && !box.contains(e.target)) shut(); });
})();
