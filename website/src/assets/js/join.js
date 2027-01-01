/* Amanar Honey: the two honey waves that join the sections: products to order, and order to the sunset of the delivery.
   Each is the owner's picture. The third, between opening and ingredients, has glowing lines instead of honey: their light travels and shimmers.
   In the honey ones, honey runs inside the outline of the wave, drops swell, let go and fall, bubbles float,
   light travels along, rings spread under the dipper and the clouds drift; the sky follows the scroll a little.
   Runs on its own clock and rests off the screen. Without WebGL, or with reduced motion, the still pictures stay. */
(() => {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), WIDE = 2000;
  /* bubbles: x, y, radius. drop: the hanging one: x, where it begins, its tip, half its width.
     bead: the part of the picture that shows a falling drop: x, y, half width, half height; fall: where it starts and fades */
  const PARTS = {
    1: { bubbles: [152, 262, 22, 361, 206, 18, 1247, 196, 16, 1815, 212, 22, 531, 214, 20], drop: [1630, 243, 370, 30], bead: [1653, 411, 13, 23], lifted: 1, fall: [1631, 376, 470], every: 4.6 },
    2: { bubbles: [364, 237, 23, 432, 262, 20, 838, 348, 25, 1573, 255, 23, 1797, 368, 25], drop: [1042, 350, 447, 36], bead: [1042, 426, 18, 19], lifted: 0, fall: [1042, 440, 600], every: 5.8 },
    3: { bubbles: [-9e3, -9e3, 1, -9e3, -9e3, 1, -9e3, -9e3, 1, -9e3, -9e3, 1, -9e3, -9e3, 1], drop: [-9e3, 9e3, 9e3, 1], bead: [0, 0, 1, 1], lifted: 0, fall: [0, 0, -1], every: 99, lines: 1 }   // no honey: light runs along the lines
  };

  const VERTEX = `
  attribute vec2 a;
  uniform vec4 area;           // the visible part of the picture, in its points
  varying vec2 p;
  void main() { p = area.xy + a * area.zw; gl_Position = vec4(a.x * 2. - 1., 1. - a.y * 2., 0., 1.); }`;
  const PIXEL = `
  precision highp float;
  varying vec2 p;
  uniform sampler2D picture, outline;
  uniform vec2 size;
  uniform float time, second, swell, lifted, deep, lines;   // lines: the picture of glowing lines, whose light travels instead of honey   // second: 1 for the sunset picture; deep: how far the section is from the middle of the screen
  uniform vec3 bubbles[5];
  uniform vec4 drop, bead;
  uniform vec4 fall;           // where the falling drop is now, its size and its strength
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) * 2. - 1.;
  }
  vec4 look(vec2 q) { return texture2D(picture, q / size); }
  vec2 edge(float i) { vec4 e = texture2D(outline, vec2((i + .5) / 256., .5)) * 255.; return vec2(e.r + e.g / 256., e.b + e.a / 256.) * 2. - 20.; }
  vec2 edges(float x) { float i = clamp(x / 1999. * 255., 0., 254.99); return mix(edge(floor(i)), edge(floor(i) + 1.), fract(i)); }
  // the same place in the honey, a little further up the stream
  vec2 stream(vec2 q, float v, float back) { vec2 e = edges(q.x - back); return vec2(q.x - back, e.x + v * (e.y - e.x)); }
  void main() {
    vec2 q = p, e = edges(p.x);
    float inside = max(e.x - p.y, p.y - e.y);                                // below zero: in the honey
    float rim = smoothstep(0., 60., p.x) * smoothstep(2000., 1940., p.x);
    // the dipper and its pool stand still; the wave starts beside them
    float still = second * smoothstep(470., 330., p.x) * smoothstep(350., 310., p.y);
    float hang = smoothstep(drop.y - 4., drop.y + 12., p.y) * smoothstep(drop.w + 14., drop.w, abs(p.x - drop.x)) * smoothstep(drop.z + 56., drop.z + 18., p.y);

    // the whole wave rolls
    float sway = sin(p.x * .0062 - time * 1.05) * 4.6 + sin(p.x * .0137 - time * 1.5 + 1.7) * 2.2;
    float top = sin(p.x * .0105 - time * 1.3) * 1.8;
    float held = smoothstep(95., 15., inside) * (1. - still);
    float anchor = second * smoothstep(520., 300., p.x);                      // calmer under the dipper
    q.y += (sway + top * smoothstep(e.y, e.x, p.y)) * held * (1. - anchor * .75);

    for (int i = 0; i < 5; i++) {                                            // bubbles rise and sink, each at its own pace
      vec3 b = bubbles[i]; float n = float(i);
      float near = smoothstep(b.z * 1.9, b.z * .95, length(p - b.xy));
      q -= near * vec2(sin(time * .5 + n * 2.1) * 2.4, sin(time * .8 + n * 1.7) * b.z * .24);
    }
    if (hang > 0.) {                                                         // the hanging drop fills and stretches
      float s = 1. + swell * .13, sideways = sin(time * .9 - p.y * .02) * (p.y - drop.y) * .014;
      q.y = mix(q.y, drop.y + (q.y - drop.y) / s, hang);
      q.x += hang * sideways;
    }
    if (second > .5) {
      vec2 d = (p - vec2(190., 272.)) * vec2(1., 3.2);                        // rings spread from the dipper
      float r = length(d), pool = smoothstep(205., 150., r) * smoothstep(236., 252., p.y);
      q += pool * normalize(d + .01) * vec2(1., .32) * sin(r * .19 - time * 3.) * 2.2 * exp(-r * .006);
      vec2 arm = p - vec2(38., 236.);                                         // leaves in the evening air
      float leaf = smoothstep(96., 84., p.x) * smoothstep(140., 156., p.y - max(0., p.x - 62.) * 2.) * smoothstep(268., 246., p.y);
      q += leaf * vec2(-arm.y, arm.x) * (sin(time * .9) * .022 + sin(time * 2.1) * .008) * smoothstep(4., 50., length(arm));
      float sky = smoothstep(24., 130., p.y - e.y);                           // clouds drift, and lie deeper than the honey
      q += sky * vec2(noise(vec2(p.x * .0032 - time * .06, p.y * .007)) * 15. + sin(time * .13) * 9. * rim, deep * 15. + noise(vec2(p.x * .004 + 7., time * .09)) * 3.);
    }

    vec4 c = look(q);
    float into = smoothstep(1.5, -7., inside) * (1. - hang) * rim;
    float move = into * (1. - still) * (1. - lines) * mix(1., smoothstep(300., 560., p.x), second);
    if (move > .001) {                                                       // honey runs along the wave: two samples take turns, so it never jumps back
      vec2 f = edges(q.x);
      float v = clamp((q.y - f.x) / max(8., f.y - f.x), 0., 1.), one = fract(time * .21), two = fract(one + .5);
      float reach = 92. * (.55 + .45 * sin(v * 3.1416));
      vec4 a = look(stream(q, v, (one - .5) * reach)), b = look(stream(q, v, (two - .5) * reach));
      c = mix(c, mix(a, b, abs(one * 2. - 1.)), move);
    }
    if (lifted > .5) {                                                       // the drop of the picture that falls: its place is empty while it is on its way
      float gone = smoothstep(1.6, 1.3, length((q - bead.xy) / bead.zw));
      c = mix(c, look(vec2(bead.x + 46., q.y)), gone);
    }

    // light travels with the honey
    float bright = dot(c.rgb, vec3(.4, .5, .1));
    float run = noise(vec2(p.x * .0075 - time * .62, (p.y - e.x) * .028 + noise(vec2(p.x * .005, time * .14)) * 1.6));
    float shine = smoothstep(4., -12., inside) * (1. - hang);
    c.rgb += c.a * vec3(1., .72, .26) * shine * (smoothstep(.05, .75, run) * (.05 + bright * .40) * (1. - bright * .62) - smoothstep(.15, .85, -run) * .05);
    float gleam = exp(-pow((fract(time * .085) * 2700. - 350. - p.x - (p.y - e.x) * .8) / 95., 2.));
    c.rgb += c.a * vec3(1., .85, .5) * shine * gleam * bright * .30;
    if (lines > .5) {                                                        // gold of the lines: light travels along them, from left to right, and they shimmer
      float gold = smoothstep(.30, .58, c.r - c.b) * smoothstep(.25, .6, bright) * rim;
      float pass = exp(-pow((fract(time * .07) * 2800. - 400. - p.x) / 150., 2.)) + .55 * exp(-pow((fract(time * .07 + .5) * 2800. - 400. - p.x) / 110., 2.));
      float glint = smoothstep(.35, .9, noise(vec2(p.x * .011 - time * .9, p.y * .02)));
      c.rgb += c.a * vec3(1., .82, .5) * gold * (pass * .55 + glint * .16) * (1.15 - bright * .5);
    }
    float breath = .5 + .5 * sin(time * .55 + p.x * .003);                    // the glow around the wave breathes
    c.rgb *= 1. + smoothstep(120., 10., inside) * smoothstep(0., 10., inside) * breath * .22 * (1. - smoothstep(.3, .6, bright));
    if (second > .5) {
      float head = smoothstep(1.2, .8, length((p - vec2(165., 205.)) / vec2(78., 82.)));
      c.rgb += c.a * vec3(1., .66, .24) * head * smoothstep(.1, .8, noise(vec2(p.x * .03 + 4., p.y * .035 - time * .7))) * (.05 + bright * .34);
    }

    if (fall.w > 0.) {                                                       // the falling drop, seen through the picture's own
      vec2 l = (p - fall.xy) / (bead.zw * fall.z);
      float m = smoothstep(1.02, .84, length(l * vec2(1. + max(0., -l.y) * .5, 1.))) * fall.w;
      vec4 d = look(bead.xy + l * bead.zw * .94);
      if (lifted > .5) m *= smoothstep(.15, .30, dot(d.rgb, vec3(.4, .5, .1)));   // only the honey, not the dark beside its pointed top
      c = mix(c, vec4(d.rgb / max(d.a, .01), 1.), m);
    }
    gl_FragColor = vec4(min(c.rgb, c.a), c.a);
  }`;

  function scene(box) {
    const n = +box.dataset.join, parts = PARTS[n], view = box.querySelector(".join-view"), picture = view.querySelector("img"), canvas = document.createElement("canvas");
    let gl = null, at, ready = false, asked = false, near = false, seen = false, high = 1;
    let frame = 0, last = 0, clock = n * 3, quality = 1, slow = 0, t = 1.2, speed = 0, fallen = 0, deep = 0;
    view.append(canvas);

    async function build() {
      const aside = gl.getExtension("KHR_parallel_shader_compile"), program = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
      }
      gl.bindAttribLocation(program, 0, "a");
      gl.linkProgram(program);
      // the graphics card prepares in the background: the page does not stop for it
      for (let i = 0; aside && i < 400 && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR); i++) await new Promise(r => setTimeout(r, 25));
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn("join:", ...gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s))); return false; }
      gl.useProgram(program);
      at = Object.fromEntries(["area", "picture", "outline", "size", "time", "second", "swell", "lifted", "deep", "bubbles", "drop", "bead", "fall", "lines"].map(u => [u, gl.getUniformLocation(program, u)]));
      return true;
    }
    function draw() {
      if (!ready) return;
      const { fall, every } = parts, fill = t / every, size = (.45 + .55 * Math.min(1, t / .5)) * (n === 2 ? .62 : 1);
      gl.uniform1f(at.time, clock);
      gl.uniform1f(at.deep, deep);
      gl.uniform1f(at.swell, t < .9 ? 1 - .9 * Math.min(1, t / .9) ** .5 : .1 + .9 * fill * fill);
      const y = fall[1] + fallen;
      gl.uniform4f(at.fall, fall[0], y, size, y < fall[2] ? Math.min(1, (t / .45) ** 2, (fall[2] - y) / 45) : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function fit() {
      if (!ready) return;
      const w = view.clientWidth, h = view.clientHeight;
      if (!w) return;
      const unit = picture.offsetWidth / WIDE, dpr = Math.min(devicePixelRatio || 1, 1.75, 2200 / w) * quality;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(at.area, -picture.offsetLeft / unit, 0, w / unit, high);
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
      clock += dt; t += dt;
      if (t > parts.every) t = speed = fallen = 0;
      if (t > .45) { speed = Math.min(520, speed + 620 * dt); fallen += speed * dt; }
      if (n === 2) {
        const r = view.getBoundingClientRect(), want = Math.max(-1, Math.min(1, (r.top + r.height / 2) / innerHeight * 2 - 1));
        deep += (want - deep) * Math.min(1, dt * 6);
      }
      draw();
    }
    function decide() {
      const go = ready && seen && !calm.matches && !document.hidden;
      box.classList.toggle("is-held", !go);
      cancelAnimationFrame(frame); frame = 0; last = 0;
      if (go) frame = requestAnimationFrame(run);
    }
    function texture(unit, filter) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    async function start() {
      await new Promise((done, fail) => { const s = document.createElement("script"); s.src = `assets/js/join-scene-${n}.js`; s.onload = done; s.onerror = fail; document.head.append(s); });
      const data = window.JOIN_SCENES[n], image = new Image();
      image.src = data.picture;
      await image.decode();
      gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
      if (!gl || !(await build())) return;
      high = data.high;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      // the outline, with a fraction so that the edge is smooth: top and bottom in two bytes each
      const line = new Uint8Array(1024);
      data.top.forEach((top, i) => [top, data.low[i]].forEach((y, k) => { const v = (y + 20) / 2; line[i * 4 + k * 2] = v; line[i * 4 + k * 2 + 1] = (v % 1) * 256; }));
      texture(1, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, line);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      texture(0, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.uniform1i(at.picture, 0); gl.uniform1i(at.outline, 1);
      gl.uniform2f(at.size, WIDE, high);
      gl.uniform1f(at.second, n === 2 ? 1 : 0); gl.uniform1f(at.lifted, parts.lifted); gl.uniform1f(at.lines, parts.lines || 0);
      gl.uniform3fv(at.bubbles, parts.bubbles);
      gl.uniform4fv(at.drop, parts.drop); gl.uniform4fv(at.bead, parts.bead);
      ready = true;
      fit();
      if (!calm.matches) box.classList.add("is-live");
      decide();
      new ResizeObserver(fit).observe(view);
    }
    function ask() {
      if (asked || calm.matches) return;
      asked = true;
      start().catch(() => { ready = false; });
    }
    canvas.addEventListener("webglcontextlost", () => { ready = false; box.classList.remove("is-live"); decide(); });
    document.addEventListener("visibilitychange", decide);
    new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) ask(); }, { rootMargin: "900px 0px" }).observe(view);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; decide(); }).observe(view);
    calm.addEventListener("change", () => {
      if (calm.matches) box.classList.remove("is-live");
      else { if (near) ask(); if (ready) box.classList.add("is-live"); }
      decide();
    });
  }
  document.querySelectorAll(".join").forEach(scene);
})();
