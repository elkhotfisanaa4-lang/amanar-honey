/* Amanar Honey: the footer, last scene of the evening.
   The wave and the dripping thread above the nuts belong to the honey of the delivery section (delivery.js).
   Here: clouds, palms, lights of the town, the gleam along the hills, leaves and honey of the nuts.
   Runs on its own clock, rests off the screen. Without WebGL, or with reduced motion, the still pictures stay. */
(() => {
  "use strict";
  const footer = document.querySelector(".site-footer"), stage = document.querySelector(".footer-stage"), canvas = document.querySelector(".footer-live");
  if (!canvas) return;
  const evening = document.querySelector(".footer-evening"), nuts = document.querySelector(".footer-nuts");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gl = null, ready = false, asked = false, near = false, seen = false;
  let frame = 0, last = 0, clock = 0, fallen = 9, W = 0, H = 0, quality = 1, slow = 0;
  let sky, heap, boxes;

  const NOISE = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) * 2. - 1.;
  }`;
  /* a picture laid on its place in the footer; p counts in points of the owner's picture */
  const VERTEX = `
  attribute vec2 a;
  uniform vec4 box;            // left, top, width, height: parts of the canvas
  uniform vec2 size;
  varying vec2 p;
  void main() { p = a * size; vec2 q = box.xy + a * box.zw; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
  const SKY = `
  precision highp float;
  varying vec2 p;
  uniform sampler2D plate, mask, ridge;
  uniform float time, soft;
  ${NOISE}
  vec3 land(vec2 q) { return texture2D(plate, q / vec2(1774., 887.)).rgb; }
  void main() {
    vec4 m = texture2D(mask, p / vec2(1774., 887.));
    float clouds = m.r, palm = m.g, lights = m.b;
    vec2 q = p;
    q += palm * vec2(noise(vec2(p.x * .035 - time * .9, p.y * .035)) * 2.6 + sin(time * .8 + p.x * .01) * 1.5, noise(vec2(p.y * .03 + 9., p.x * .03 - time * 1.1)) * 2.2) * smoothstep(838., 770., p.y);
    vec3 c = land(q);
    if (clouds > .01) {                                                       // two copies take turns: the clouds drift and never jump
      float one = fract(time / 13.), two = fract(one + .5);
      vec2 v = vec2(-30., -1.5);
      c = mix(c, mix(land(q - v * (one - .5)), land(q - v * (two - .5)), abs(one * 2. - 1.)), clouds);
      c *= 1. + clouds * .16 * noise(vec2(p.x * .006 - time * .10, p.y * .022 + time * .03));
    }
    // the sun low behind the palms: the glow breathes
    vec2 sun = (p - vec2(1765., 722.)) / vec2(430., 190.);
    float glow = exp(-dot(sun, sun) * 1.9) * (1. - palm * .8);
    c += vec3(1., .52, .14) * glow * (.045 + .045 * sin(time * .5) + .04 * noise(vec2(p.x * .008 + time * .16, p.y * .012)));
    // haze in front of the mountains
    float haze = smoothstep(690., 752., p.y) * smoothstep(806., 768., p.y) * smoothstep(850., 1120., p.x) * (1. - palm);
    c += vec3(.85, .42, .13) * haze * max(0., noise(vec2(p.x * .0075 - time * .13, p.y * .02)) + .25) * .10;
    // windows and lanterns
    float bright = dot(c, vec3(.5, .4, .1));
    c += vec3(1., .58, .18) * lights * smoothstep(.32, .70, bright) * (.10 + .30 * noise(vec2(p.x * .13 + time * .23, p.y * .17 - time * .9)));
    vec2 tower = (p - vec2(1513., 700.)) / vec2(40., 110.);
    c *= 1. + exp(-dot(tower, tower)) * .10 * sin(time * .7 + p.y * .012);
    // a gleam runs along the golden line of the hills
    if (p.x < 900. && p.y > 660. && p.y < 820.) {
      vec4 r = texture2D(ridge, vec2((p.x / 12. + .5) / 71., .5));
      float d = p.y - (660. + r.r * 127.5), at = mod(time * 120., 1500.) - 200.;
      float run = exp(-pow((p.x - at) / 85., 2.)) + .55 * exp(-pow((p.x - at + 620.) / 130., 2.));
      c += vec3(1., .66, .20) * (exp(-d * d * .45) * .80 + exp(-abs(d) / 7.) * .20) * run * smoothstep(850., 760., p.x);
    }
    c += (hash(p + fract(time)) - .5) / 200.;                                // keeps the dark gradients smooth
    float a = soft > 0. ? smoothstep(soft, soft + 170., p.y) : 1.;
    gl_FragColor = vec4(clamp(c, 0., 1.) * a, a);
  }`;
  const HEAP = `
  precision highp float;
  varying vec2 p;
  uniform sampler2D pile, parts;
  uniform float time, fallen;  // seconds since the last drop landed
  ${NOISE}
  const vec2 SIZE = vec2(392., 244.), HIT = vec2(202., 56.);
  void main() {
    vec4 m = texture2D(parts, p / SIZE);
    float pool = m.r, leaf = m.g, thing = m.b;
    vec2 q = p;
    // leaves move in the evening air, more at the tips
    vec2 arm = p - vec2(232., 106.);
    float bend = (sin(time * .85) * .020 + sin(time * 1.9 + 1.) * .008) * (arm.x > 45. ? 1.2 : 1.) * leaf * smoothstep(6., 70., length(arm));
    q += vec2(-arm.y, arm.x) * bend;
    // the honey on the ground keeps settling; a landed drop sends a ring through it
    float since = fallen - .75, ring = length((p - vec2(200., 170.)) * vec2(1., 2.6)) - since * 95.;
    float wave = since > 0. ? sin(ring * .16) * exp(-pow(ring / 34., 2.)) * exp(-since * .9) : 0.;
    q += pool * vec2(noise(vec2(p.x * .035 - time * .5, p.y * .07)) * 2.2, noise(vec2(p.x * .03 + time * .35, p.y * .06 + 9.)) * 1.2 + wave * 2.2);
    vec4 k = texture2D(pile, q / SIZE);
    vec3 c = k.rgb;
    float light = dot(c, vec3(.4, .5, .1));
    float gleam = noise(vec2(p.x * .022 - time * .55, p.y * .05 + noise(vec2(p.x * .012, time * .2))));
    c += vec3(1., .80, .36) * pool * (smoothstep(.25, .85, gleam) * (.05 + light * .42) * smoothstep(.95, .45, light) + max(0., wave) * .34);
    // evening light passes over the nuts
    float band = (p.x + p.y * .55 - mod(time * 74., 900.) + 150.) / 46.;
    c *= 1. + (thing * .30 + leaf * .12) * exp(-band * band) + .035 * sin(time * .6) * thing;
    // the drop spreads over the walnut and runs down into the pool
    if (fallen < 2.2) {
      vec2 h = (p - HIT - vec2(0., 5.)) / vec2(9. + fallen * 16., 4. + fallen * 5.);
      float spread = exp(-dot(h, h)) * exp(-fallen * 2.3);
      float path = HIT.y + 4. + fallen * 120., x = HIT.x - 5. * sin((p.y - HIT.y) * .035);
      float down = exp(-pow((p.x - x) / 3.2, 2.)) * smoothstep(path - 34., path, p.y) * smoothstep(path + 6., path, p.y) * smoothstep(HIT.y - 2., HIT.y + 6., p.y) * smoothstep(172., 155., p.y) * smoothstep(1.1, .7, fallen);
      c += vec3(1., .70, .20) * (spread * .75 + down * .42) * thing;
    }
    gl_FragColor = vec4(min(c, 1.) * k.a, k.a);
  }`;

  function build(pixel, names) {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, pixel]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
    }
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn("footer:", ...gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s))); return null; }
    return { program, at: Object.fromEntries(names.map(n => [n, gl.getUniformLocation(program, n)])) };
  }

  function draw() {
    if (!ready || !boxes) return;
    gl.viewport(0, 0, W, H);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(sky.program);
    gl.uniform4fv(sky.at.box, boxes.evening); gl.uniform2f(sky.at.size, 1774, 887);
    gl.uniform1f(sky.at.time, clock); gl.uniform1f(sky.at.soft, boxes.soft);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.useProgram(heap.program);
    gl.uniform4fv(heap.at.box, boxes.nuts); gl.uniform2f(heap.at.size, 392, 244);
    gl.uniform1f(heap.at.time, clock); gl.uniform1f(heap.at.fallen, fallen);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function fit() {
    if (!gl) return;
    const s = stage.getBoundingClientRect();
    if (!s.width) return;
    const place = e => { const r = e.getBoundingClientRect(); return [(r.left - s.left) / s.width, (r.top - s.top) / s.height, r.width / s.width, r.height / s.height]; };
    boxes = { evening: place(evening), nuts: place(nuts), soft: evening.offsetWidth > s.width * 1.05 ? 470 : 0 };
    const dpr = Math.min(devicePixelRatio || 1, 1.75, 2400 / s.width) * quality;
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
    clock += dt; fallen += dt;
    draw();
  }
  function decide() {
    const go = seen && !calm.matches && !document.hidden;
    if (seen && !calm.matches) footer.classList.add("is-running");
    footer.classList.toggle("is-held", !go);
    cancelAnimationFrame(frame); frame = 0; last = 0;
    if (go && ready) frame = requestAnimationFrame(run);
  }

  const picture = src => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });
  async function start() {
    const DATA = window.FOOTER_SCENE;
    gl = DATA && canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return;
    sky = build(SKY, ["box", "size", "time", "soft", "plate", "mask", "ridge"]);
    heap = build(HEAP, ["box", "size", "time", "fallen", "pile", "parts"]);
    if (!sky || !heap) return;
    const images = await Promise.all(["plate", "mask", "nuts", "parts"].map(n => picture(DATA[n])));
    const texture = (unit, fill) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      fill();
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    };
    images.forEach((image, i) => texture(i, () => { const kind = i === 2 ? gl.RGBA : gl.RGB; gl.texImage2D(gl.TEXTURE_2D, 0, kind, kind, gl.UNSIGNED_BYTE, image); }));
    // the line of the hills as heights, half a point exact
    const hills = new Uint8Array(DATA.ridge.length * 4);
    DATA.ridge.forEach((y, i) => hills.set([Math.round((y - 660) * 2), 0, 0, 255], i * 4));
    texture(4, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, DATA.ridge.length, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, hills));
    gl.useProgram(sky.program); gl.uniform1i(sky.at.plate, 0); gl.uniform1i(sky.at.mask, 1); gl.uniform1i(sky.at.ridge, 4);
    gl.useProgram(heap.program); gl.uniform1i(heap.at.pile, 2); gl.uniform1i(heap.at.parts, 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ready = true;
    fit();
    footer.classList.add("is-live");
    new ResizeObserver(fit).observe(stage);
    decide();
  }
  canvas.addEventListener("webglcontextlost", () => { ready = false; footer.classList.remove("is-live"); decide(); });
  document.addEventListener("honey-drop", () => { fallen = 0; });


  function ask() {
    if (asked || calm.matches) return;
    asked = true;
    const s = document.createElement("script");
    s.src = "assets/js/footer-scene.js";
    s.onload = () => start().catch(() => { ready = false; });
    document.head.append(s);
  }
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) ask(); }, { rootMargin: "900px 0px" }).observe(footer);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; decide(); }).observe(footer);
  document.addEventListener("visibilitychange", decide);
  calm.addEventListener("change", () => {
    if (calm.matches) footer.classList.remove("is-live", "is-running");
    else { if (near) ask(); if (ready) footer.classList.add("is-live"); }
    decide();
  });
})();
