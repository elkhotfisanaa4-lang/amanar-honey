/* Amanar Honey: the one price list. Every price on the page (cards, showcase, basket, total) comes from here.
   `jars`: the price in DH of the first jar, the second jar, and so on.
   `more`: the price of every jar after those, without a limit; null when a size ends with its list.
   Sizes never influence each other. Plain arithmetic; nothing else may decide a price. */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.AmanarPricing = make();
})(this, () => {
  "use strict";
  const PRICES = Object.freeze({
    850: Object.freeze({ jars: Object.freeze([200, 150, 150, 150, 150]), more: null }),
    1200: Object.freeze({ jars: Object.freeze([250, 220, 180, 160, 160]), more: 160 })
  });
  const max = size => { const p = PRICES[size]; return p ? (p.more === null ? p.jars.length : Infinity) : 0; };
  function jar(size, k) {   // the price of the k-th jar alone
    if (!Number.isInteger(k) || k < 1 || k > max(size)) throw new RangeError(`No price for jar ${k} of ${size} g`);
    const p = PRICES[size];
    return k <= p.jars.length ? p.jars[k - 1] : p.more;
  }
  function total(size, n) {   // n jars of one size: the sum of their own prices
    let sum = 0;
    jar(size, n);
    for (let k = 1; k <= n; k++) sum += jar(size, k);
    return sum;
  }
  const saving = (size, n) => n * jar(size, 1) - total(size, n);   // against n times the first jar
  const order = lines => lines.reduce((sum, l) => sum + total(l.size, l.quantity), 0);   // [{ size, quantity }]
  return Object.freeze({ PRICES, max, jar, total, saving, order });
});
