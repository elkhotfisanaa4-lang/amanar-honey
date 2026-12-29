/* Amanar Honey: the order section comes to life: its parts open once, its frames glow; it rests off the screen.
   Choices, prices and sending are in main.js; the honey above and below is in join.js. */
(() => {
  "use strict";
  const section = document.querySelector(".order");
  if (!section) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let seen = false;
  const decide = () => section.classList.toggle("is-held", !seen || calm.matches || document.hidden);

  /* each part opens once, as it comes into view */
  const parts = [...section.querySelectorAll(".order-head, .ledger, .details")];
  function open(part) {
    if (!part.classList.contains("is-waiting")) return;
    part.classList.add("is-entering");
    part.classList.remove("is-waiting");
    setTimeout(() => part.classList.remove("is-entering"), 1600);
  }
  if (!calm.matches && "IntersectionObserver" in window) {
    const soon = window.requestIdleCallback || (f => setTimeout(f, 60));   // not while the browser is busy preparing pictures
    const watch = new IntersectionObserver(all => all.forEach(e => {
      if (e.isIntersecting || e.boundingClientRect.top < 0) { soon(() => open(e.target), { timeout: 700 }); watch.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    parts.forEach(part => { part.classList.add("is-waiting"); watch.observe(part); });
    section.addEventListener("focusin", () => parts.forEach(open));
  }


  new IntersectionObserver(([e]) => { seen = e.isIntersecting; decide(); }).observe(section);
  document.addEventListener("visibilitychange", decide);
  calm.addEventListener("change", () => {
    if (calm.matches) parts.forEach(open);
    decide();
  });
})();
