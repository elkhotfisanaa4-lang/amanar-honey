/* Amanar Honey: the product showcase, filmed like an advertisement.
   Canvas: the honey that flows down from the ingredients, its drops, golden light, dust, leaves, the bowl, the table.
   Page: the two jars (the owner's photographs) float, and the line to each panel follows its jar.
   Runs on its own clock, rests off the screen. Without WebGL, or with reduced motion, the still pictures stay. */
(() => {
  "use strict";
  const section = document.querySelector(".showcase"), stage = document.querySelector(".showcase-stage"), canvas = document.querySelector(".showcase-live");
  if (!canvas) return;
  const scene = document.querySelector(".showcase-scene"), join = document.querySelector(".showcase-join"), falls = [...document.querySelectorAll(".showcase-honey")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const products = [...document.querySelectorAll(".product")].map((el, i) => ({
    body: el.querySelector(".product-float"), shade: el.querySelector(".product-shade"),
    line: el.querySelector(".product-line path"), end: el.querySelector(".product-line .end"), i
  }));
  let gl = null, ready = false, asked = false, near = false, seen = false, open = false;
  let frame = 0, last = 0, clock = 0, dawn = 0, W = 0, H = 0, quality = 1, slow = 0;
  let air, honey, pearl, boxes, unit = 1, arrive = .5, come = 0, push = 0, scrolled = scrollY;

  const NOISE = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) * 2. - 1.;
  }`;
  /* a piece of the owner's picture laid on its place; p counts in points of that picture */
  const VERTEX = `
  attribute vec2 a;
  uniform vec4 box, from;      // place on the canvas (parts of it), piece of the picture (points)
  varying vec2 p;
  void main() { p = from.xy + a * from.zw; vec2 q = box.xy + a * box.zw; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
  const AIR = `
  precision highp float;
  varying vec2 p;
  uniform sampler2D plate, mask;
  uniform float time, dawn, arrive, soft;
  ${NOISE}
  const vec2 SIZE = vec2(1465., 827.);
  float spot(vec2 at, vec2 r) { vec2 d = (p - at) / r; return exp(-dot(d, d)); }
  // dust: one soft grain in some cells of a drifting grid, out of focus
  float dust(float cell, float rise, float seed) {
    vec2 g = p + vec2(sin(time * .13 + seed) * 26. + time * 3., time * rise);
    vec2 i = floor(g / cell), f = g / cell - i;
    float h = hash(i + seed), k = hash(i + seed + 7.3);
    vec2 at = vec2(.25 + .5 * h, .25 + .5 * k) + .12 * vec2(sin(time * .4 + h * 40.), cos(time * .33 + k * 40.));
    float r = (1.1 + 2.6 * k * k) / cell, d = length(f - at);
    return step(.52, h) * smoothstep(r * 1.7, r * .25, d) * (.25 + .75 * pow(.5 + .5 * sin(time * (.35 + k * .5) + h * 50.), 2.)) * (1. - k * .45);
  }
  void main() {
    vec4 m = texture2D(mask, p / SIZE);
    float liquid = m.r, leaf = m.g, open = m.b, bowl = smoothstep(.6, .8, liquid);
    vec2 q = p;
    q += leaf * vec2(sin(time * .62 + p.y * .012) * 3.4 + noise(vec2(p.x * .012 - time * .4, p.y * .012)) * 3.2, sin(time * .81 + p.x * .011) * 2.6 + noise(vec2(p.y * .014, p.x * .014 + time * .45)) * 2.4);
    q += liquid * vec2(noise(vec2(p.x * .024 - time * .34, p.y * .085 - time * .25)) * (3.4 - bowl * 1.6), noise(vec2(p.x * .03 + time * .28, p.y * .06 + 5.)) * (1. + bowl * .5));
    vec3 c = texture2D(plate, q / SIZE).rgb;
    float light = dot(c, vec3(.45, .45, .1));
    // honey light thrown on the wall behind, strongest under the two streams
    float near = exp(-p.y / 210.) * (exp(-p.x / 420.) + exp(-(1465. - p.x) / 460.));
    float n1 = noise(vec2(p.x * .009 - time * .16, p.y * .013 + time * .05)), n2 = noise(vec2(p.x * .015 + time * .11, p.y * .021 - time * .07) + n1);
    c += vec3(1., .52, .10) * open * near * smoothstep(.15, 1.1, n1 + n2 + .55) * .17;
    // the glow behind the jars breathes; a wide beam wanders through the room
    float glow = spot(vec2(905., 400.), vec2(330., 330.)) + .8 * spot(vec2(515., 450.), vec2(250., 270.));
    c += vec3(.95, .46, .08) * open * glow * (.012 + .022 * sin(time * .55) + .022 * arrive);
    float beam = noise(vec2((p.x + p.y * .62) * .0042 - time * .075, time * .03)) * .6 + noise(vec2((p.x + p.y * .62) * .011 - time * .05, 3.)) * .4;
    c += vec3(1., .60, .18) * open * smoothstep(.05, .75, beam) * smoothstep(-80., 260., p.y) * (.026 + light * .20);
    // the lamp at the left and the light far on the right
    float lamp = spot(vec2(18., 381.), vec2(120., 150.)), pulse = .5 + .5 * sin(time * .7);
    c += vec3(1., .62, .22) * (lamp * (.05 + .10 * pulse) + exp(-abs(p.y - 381.) / 3.5) * exp(-p.x / 150.) * .16 * pulse);
    c *= 1. + spot(vec2(1312., 590.), vec2(70., 110.)) * .22 * sin(time * .48 + 2.);
    // honey in the bowl and gold on the table
    float run = noise(vec2(p.x * .026 - time * .42, p.y * .055 + noise(vec2(p.x * .014, time * .22))));
    c += vec3(1., .72, .26) * bowl * smoothstep(.1, .85, run) * (.07 + light * .34) * smoothstep(1., .5, light);
    c *= 1. + (liquid - bowl * liquid) * .55 * run;
    float grains = dust(118., 9., 0.) + dust(74., 14., 31.) * .7 + dust(210., 5., 77.) * 1.2;
    c += vec3(1., .74, .34) * grains * (.14 + .50 * smoothstep(.05, .35, light + glow * .16)) * (1. - bowl) * smoothstep(800., 560., p.y) * (.35 + .65 * open);
    c *= mix(.30, 1., dawn);
    c += (hash(p + fract(time)) - .5) / 200.;                                // keeps the dark gradients smooth
    float a = soft > 0. ? smoothstep(0., 90., p.y) * smoothstep(827., 770., p.y) : 1.;
    gl_FragColor = vec4(clamp(c, 0., 1.) * a, a);
  }`;
  /* honey between the sections: the owner's picture, its masks one under the other (honey, slope, leaves, lower streams alone) */
  const JOIN = `
  precision highp float;
  varying vec2 p;
  uniform sampler2D pic, fields, comb;
  uniform float time, rush, dawn, come, mode, show;   // mode 0: wide, 1: upright screens, 2: only a lower stream
  ${NOISE}
  // dust: one soft grain in some cells of a drifting grid, out of focus
  float dust(float cell, float rise, float seed) {
    vec2 g = p + vec2(sin(time * .13 + seed) * 26. + time * 3., time * rise);
    vec2 i = floor(g / cell), f = g / cell - i;
    float h = hash(i + seed), k = hash(i + seed + 7.3);
    vec2 at = vec2(.25 + .5 * h, .25 + .5 * k) + .12 * vec2(sin(time * .4 + h * 40.), cos(time * .33 + k * 40.));
    float r = (1.1 + 2.6 * k * k) / cell, d = length(f - at);
    return step(.52, h) * smoothstep(r * 1.7, r * .25, d) * (.25 + .75 * pow(.5 + .5 * sin(time * (.35 + k * .5) + h * 50.), 2.)) * (1. - k * .45);
  }
  // the middle has a picture of its own, 3.5 times finer (the owner's honeycomb)
  vec4 at(vec2 q) {
    vec2 u = (q - vec2(640., 135.)) / vec2(580., 290.), e = smoothstep(0., .02, u) * smoothstep(1., .98, u);
    return mix(texture2D(pic, vec2(q.x / 2000., (q.y - 135.) / 505.)), texture2D(comb, u, -.7), e.x * e.y);
  }
  float field(float n, vec2 q) { return texture2D(fields, vec2(q.x / 2000., (clamp((q.y - 135.) / 505. * 252., 1., 251.) + 252. * n) / 1008.)).r; }
  vec2 turn(vec2 q) { return vec2(2000. - abs(2000. - abs(q.x)), clamp(q.y, 136., 638.)); }
  float spot(vec2 a, vec2 r) { vec2 d = (p - a) / r; return exp(-dot(d, d)); }
  void main() {
    float t = time + rush, way = p.x > 1200. && p.y > 385. ? -1. : 1.;
    vec2 q = p;
    // one slow swell carries everything: honey, glow and comb
    q.y -= smoothstep(172., 240., p.y) * (sin(p.x * .0072 - t * .55) * 3.6 + sin(p.x * .0151 - t * .83 + 1.) * 1.7) + (1. - come) * 16. * smoothstep(180., 330., p.y);
    float leaf = field(2., p);
    q += leaf * vec2(sin(time * .62 + p.y * .02) * 3.6 + noise(vec2(p.x * .012 - time * .4, p.y * .012)) * 3., sin(time * .81 + p.x * .014) * 2.6);
    q = turn(q);
    float body = field(0., q);
    vec3 still = at(q).rgb, c = still;
    if (body > .01) {
      // the gloss travels along the stream: two copies take turns, so it never jumps, and neither leaves the honey
      float one = fract(t / 7.5), two = fract(one + .5), w = abs(one * 2. - 1.);
      vec2 v = vec2(1., (field(1., q) - .5) * 2.) * way * 64., s1 = turn(q - v * (one - .5)), s2 = turn(q - v * (two - .5));
      float m1 = field(0., s1) * (1. - w), m2 = field(0., s2) * w, sure = m1 + m2;
      vec3 moving = (at(s1).rgb * m1 + at(s2).rgb * m2) / max(sure, .001);
      float deep = smoothstep(.55, 1., min(field(0., q + vec2(0., 6.)), field(0., q - vec2(0., 5.))));   // the bright rims stay where they are
      c = mix(still, moving, body * deep * smoothstep(.2, .8, sure) * .82);
      float light = dot(c, vec3(.45, .45, .1));
      float gleam = noise(vec2(p.x * .0085 - way * t * .42, q.y * .018 + noise(vec2(p.x * .005, t * .16))));
      c += vec3(1., .78, .34) * body * smoothstep(.18, .9, gleam) * (.05 + light * .42) * smoothstep(1.05, .5, light);
      c *= 1. + body * (.05 * sin(t * .5 + p.x * .003) - (1. - come) * vec3(.10, .24, .42));   // deeper amber until it has arrived
    }
    float light = dot(c, vec3(.45, .45, .1)), open = (1. - body) * (1. - leaf * .8);
    // light from the honey wanders over the wall; the comb catches it
    float n1 = noise(vec2(p.x * .006 - time * .14, p.y * .011 + time * .05)), n2 = noise(vec2(p.x * .011 + time * .10, p.y * .017 - time * .07) + n1);
    c += vec3(1., .54, .12) * open * smoothstep(.1, 1.1, n1 + n2 + .5) * (.035 + light * .05) * (1. - light * .8);
    float beam = noise(vec2((p.x + p.y * .7) * .0034 - time * .085, time * .03));
    c += vec3(1., .62, .20) * open * smoothstep(.05, .75, beam) * (.025 + light * .07) * (1. - light * .6);
    float cells = spot(vec2(930., 290.), vec2(190., 80.)), pass = smoothstep(.0, .6, noise(vec2((p.x + p.y) * .009 - time * .33, 4.)));
    if (cells > .05) c += max(still - .25 * (at(q + vec2(6., 3.)) + at(q - vec2(6., 3.)) + at(q + vec2(-3., 6.)) + at(q - vec2(-3., 6.))).rgb, 0.) * cells * open * pass * 1.5;
    c *= 1. + (spot(vec2(530., 460.), vec2(110., 70.)) * .22 + spot(vec2(780., 385.), vec2(120., 50.)) * .12) * sin(time * .6);
    c += vec3(1., .74, .34) * (dust(150., 8., 11.) + dust(95., 13., 43.) * .7) * open * smoothstep(230., 330., p.y) * .34;
    float a = 1.;
    if (mode < .5) { a = max(field(3., q), smoothstep(556., 482., p.y)); c *= mix(mix(vec3(.40, .31, .20), vec3(1.), dawn), vec3(1.), smoothstep(500., 320., p.y)); }
    else if (mode < 1.5) { c = mix(c, vec3(.165, .078, .016), smoothstep(360., 474., p.y)); a = smoothstep(530., 480., p.y); }
    else a = field(3., q);
    c += (hash(p + fract(time)) - .5) / 200.;
    gl_FragColor = vec4(clamp(c, 0., 1.) * a, a) * show;
  }`;
  const PEARL = `
  precision mediump float;
  varying vec2 p;
  uniform sampler2D pearls;
  uniform float time, show;
  void main() { vec4 d = texture2D(pearls, p / vec2(512., 64.)); gl_FragColor = vec4(min(d.rgb * (1.04 + .14 * sin(time * 1.3)), 1.) * d.a, d.a) * show; }`;

  function build(pixel, names) {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, pixel]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
    }
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn("showcase:", ...gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s))); return null; }
    return { program, at: Object.fromEntries(["box", "from", ...names].map(n => [n, gl.getUniformLocation(program, n)])) };
  }
  const ease = t => t * t * (3 - 2 * t), clamp = v => Math.min(1, Math.max(0, v));

  // drops: each grows under its stream, hangs, sinks on a thread of its own weight, lets go and fades in the dark
  const DROPS = [[9.2, .30], [7.4, .78], [10.4, .66], [8.1, .12], [8.2, .46], [6.6, .05], [9.6, .88], [7.1, .55]];
  const CLOSE = [[640, 369], [565, 342], [1095, 383], [1185, 360]];      // where they hang on upright screens
  const swell = x => { const t = clock + push; return Math.sin(x * .0072 - t * .55) * 3.6 + Math.sin(x * .0151 - t * .83 + 1) * 1.7; };
  function drop(n) {
    const [every, start] = DROPS[n], f = (clock / every + start) % 1, [, y, edge] = window.SHOWCASE_SCENE.drops[n];
    const grow = ease(clamp(f / .26)), sink = ease(clamp((f - .2) / .46)), go = clamp((f - .66) / .34);
    return { y: 4 + grow * 7 + sink * Math.min(y - edge - 6, 46) + go * go * 190, s: .14 + .86 * grow, long: 1 + .10 * Math.sin(sink * 3.14) + .16 * go, show: Math.min(1, f / .04) * (1 - ease(clamp((f - .84) / .15))) };
  }

  function draw() {
    if (!ready || !boxes) return;
    const { scene, join, falls, soft, upright } = boxes;
    gl.viewport(0, 0, W, H);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(air.program);
    gl.uniform4fv(air.at.box, scene); gl.uniform4f(air.at.from, 0, 0, 1465, 827);
    gl.uniform1f(air.at.time, clock); gl.uniform1f(air.at.dawn, ease(dawn)); gl.uniform1f(air.at.arrive, arrive); gl.uniform1f(air.at.soft, soft);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    const j = honey.at, pour = 1 - ease(clamp(dawn * 1.15));
    gl.useProgram(honey.program);
    gl.uniform1f(j.time, clock); gl.uniform1f(j.rush, push); gl.uniform1f(j.dawn, ease(dawn)); gl.uniform1f(j.come, ease(come)); gl.uniform1f(j.show, 1);
    gl.uniform1f(j.mode, upright); gl.uniform4fv(j.box, join); gl.uniform4f(j.from, 0, 135, 2000, 505);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const sides = falls.map((b, i) => [b[0] + (i ? pour : -pour) * b[2], b[1], b[2], b[3]]), cuts = [[0, 430, 520, 210], [1340, 430, 660, 210]];
    if (upright) sides.forEach((b, i) => { gl.uniform1f(j.mode, 2); gl.uniform4fv(j.box, b); gl.uniform4fv(j.from, cuts[i]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });

    gl.useProgram(pearl.program);
    gl.uniform1f(pearl.at.time, clock);
    DROPS.forEach((_, n) => {
      let [x, , edge] = window.SHOWCASE_SCENE.drops[n], box = join, cut = [0, 135, 2000, 505];
      const d = drop(n), low = n > 3;
      if (upright) { if (low) { const i = x > 1000 ? 1 : 0; box = sides[i]; cut = cuts[i]; } else [x, edge] = CLOSE[n]; }
      const kx = box[2] / cut[2], ky = box[3] / cut[3], w = 54.4 * d.s / Math.sqrt(d.long), h = 54.4 * d.s * d.long;
      gl.uniform1f(pearl.at.show, d.show * (low ? 1 - pour : ease(come)));
      gl.uniform4f(pearl.at.box, box[0] + (x - cut[0] - w / 2) * kx, box[1] + (edge + swell(x) + d.y - cut[1] - h / 2) * ky, w * kx, h * ky);
      gl.uniform4f(pearl.at.from, n * 64, 0, 64, 64);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }

  // how far the honey reaches up behind the ingredients: on upright screens that part lies inside the stage
  const rise = () => -canvas.offsetTop || join.offsetHeight;

  // the jars rise and settle a few points above the stone; line and shadow follow them
  function float() {
    const on = ease(clamp(dawn * 1.4 - .4));
    for (const p of products) {
      const t = clock * (p.i ? .78 : .88) + p.i * 2.1;
      const up = on * (3.6 + 2.6 * Math.sin(t) + .9 * Math.sin(t * .53 + 1)), turn = on * .32 * Math.sin(t * .61 + p.i);
      p.body.style.transform = `translate3d(0, ${(-up * unit).toFixed(2)}px, 0) rotate(${turn.toFixed(3)}deg)`;
      p.shade.style.opacity = (1 - up * .055).toFixed(3);
      p.shade.style.transform = `scaleX(${(1 - up * .006).toFixed(4)})`;
      const y = ((p.i ? 58 : 53) - up).toFixed(2);
      p.line.setAttribute("d", p.i ? `M105 6C50 6 62 ${y} -27 ${y}` : `M6 6C62 6 50 ${y} 113 ${y}`);
      p.end.setAttribute("cy", y);
    }
  }

  function fit() {
    const s = canvas.getBoundingClientRect();
    if (!s.width) return;
    const place = e => { const r = e.getBoundingClientRect(); return [(r.left - s.left) / s.width, (r.top - s.top) / s.height, r.width / s.width, r.height / s.height]; };
    unit = scene.offsetWidth / 1465;
    boxes = { scene: place(scene), falls: falls.map(place), soft: scene.offsetWidth > s.width * 1.05 ? 1 : 0, upright: falls[0].offsetWidth ? 1 : 0 };
    const r = place(join);
    boxes.join = [r[0], 0, r[2], r[2] * s.width * 505 / 2000 / s.height];   // the whole picture, also where the page shows a part of it
    if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 2, 2880 / s.width) * quality;
    W = canvas.width = Math.round(s.width * dpr); H = canvas.height = Math.round(s.height * dpr);
    draw();
  }
  function run(now) {
    frame = requestAnimationFrame(run);
    const passed = last ? now - last : 16;
    last = now;
    // a device that cannot keep up gets a smaller drawing, not a jerky one
    slow = slow * .96 + (passed > 24 && passed < 400 ? .04 : 0);
    if (slow > .6 && quality > .5) { quality *= .8; slow = 0; fit(); }
    const dt = Math.min(.04, passed / 1000);
    clock += dt;
    if (open) dawn = Math.min(1, dawn + dt / 2.4);
    // scrolling lends the honey a little of its speed, and the light rises as the section arrives
    const moved = scrollY - scrolled, r = stage.getBoundingClientRect(), high = rise(), top = r.top + high + canvas.offsetTop;
    scrolled = scrollY;
    push += Math.min(.05, Math.abs(moved) * .0012);
    arrive += (clamp(1 - Math.abs(top + (r.bottom - top) / 2 - innerHeight / 2) / (innerHeight * .9)) - arrive) * Math.min(1, dt * 3);
    // the wave rises into its place while it scrolls into view
    come += (clamp((innerHeight - top + high) / (high * .95 + innerHeight * .12)) - come) * Math.min(1, dt * 2.6);
    float();
    draw();
  }
  function decide() {
    const go = seen && !calm.matches && !document.hidden;
    section.classList.toggle("is-held", !go);
    cancelAnimationFrame(frame); frame = 0; last = 0; scrolled = scrollY;
    if (go) frame = requestAnimationFrame(run);
  }

  const picture = src => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });
  async function start() {
    const DATA = window.SHOWCASE_SCENE;
    gl = DATA && canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return;
    air = build(AIR, ["time", "dawn", "arrive", "soft", "plate", "mask"]);
    honey = build(JOIN, ["time", "rush", "dawn", "come", "mode", "show", "pic", "fields", "comb"]);
    pearl = build(PEARL, ["time", "show", "pearls"]);
    if (!air || !honey || !pearl) return;
    const images = await Promise.all(["scene", "mask", "join", "fields", "pearls", "comb"].map(n => picture(DATA[n])));
    images.forEach((image, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      const kind = i === 4 ? gl.RGBA : gl.RGB;
      gl.texImage2D(gl.TEXTURE_2D, 0, kind, kind, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i === 5 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (i === 5) gl.generateMipmap(gl.TEXTURE_2D);   // stays crisp at every size, without shimmer
    });
    gl.useProgram(air.program); gl.uniform1i(air.at.plate, 0); gl.uniform1i(air.at.mask, 1);
    gl.useProgram(honey.program); gl.uniform1i(honey.at.pic, 2); gl.uniform1i(honey.at.fields, 3); gl.uniform1i(honey.at.comb, 5);
    gl.useProgram(pearl.program); gl.uniform1i(pearl.at.pearls, 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ready = true;
    fit();
    section.classList.add("is-live");
  }
  canvas.addEventListener("webglcontextlost", () => { ready = false; section.classList.remove("is-live"); });


  // a jar is as good as its button
  document.querySelectorAll(".product").forEach(p => p.querySelector(".product-jar").addEventListener("click", () => p.querySelector(".button").click()));

  function light() { open = true; section.classList.remove("is-dusk"); }
  function reveal() {
    light();
    if (calm.matches) dawn = 1;
    if (!section.classList.contains("is-waiting")) return;
    section.classList.add("is-entering");
    section.classList.remove("is-waiting");
    setTimeout(() => section.classList.remove("is-entering"), 3200);
  }
  // the entrance is prepared only while nobody can see the section yet
  if (!calm.matches && stage.getBoundingClientRect().top > innerHeight * .8) section.classList.add("is-waiting", "is-dusk");
  else { open = true; dawn = 1; }

  function ask() {
    if (asked || calm.matches) return;
    asked = true;
    const s = document.createElement("script");
    s.src = "assets/js/showcase-scene.js";
    s.onload = () => start().catch(() => { ready = false; });
    document.head.append(s);
  }
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) ask(); }, { rootMargin: "1200px 0px" }).observe(section);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; decide(); }).observe(canvas);
  // the evening lights up as soon as its edge is well in view; jars and panels enter once the section fills half of the screen
  const dusk = new IntersectionObserver(([e]) => { if (e.isIntersecting) { light(); dusk.disconnect(); } }, { rootMargin: "0px 0px -22% 0px" });
  // on upright screens the stage begins behind the ingredients: its title says when the evening is in view
  const edge = canvas.offsetTop ? stage : document.querySelector(".showcase-head");
  dusk.observe(edge);
  const door = new IntersectionObserver(([e]) => { if (e.isIntersecting) { reveal(); door.disconnect(); } }, { rootMargin: "0px 0px -50% 0px" });
  door.observe(edge);
  new ResizeObserver(fit).observe(stage);
  document.addEventListener("visibilitychange", decide);
  calm.addEventListener("change", () => {
    if (calm.matches) { reveal(); section.classList.remove("is-live"); }
    else { if (near) ask(); if (ready) section.classList.add("is-live"); }
    decide();
  });
  fit();
})();
