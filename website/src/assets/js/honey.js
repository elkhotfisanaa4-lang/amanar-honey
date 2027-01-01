/* Amanar Honey: the living honey of the ingredients section.
   Honey runs from the dipper in an unbroken stream, behind the glass cards, into a river that flows away to both sides.
   Beside it a small drop gathers now and then, stretches, lets go and falls.
   Everything runs on its own clock, never on the scroll. Without WebGL a still picture of the river stays in place. */
(() => {
  "use strict";
  const RIVER = window.HONEY_RIVER;
  const stage = document.querySelector(".pot-stage"), canvas = document.querySelector(".pot-liquid"), dipper = document.querySelector(".pot-dipper");
  const gl = RIVER && canvas && canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const FALL = 1560;        // where the stream meets the river, in river units
  const FLOOR = 667;        // the river unit that lies on the lower edge of the stage
  const COLUMNS = 240;

  const NOISE = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) * 2. - 1.;
  }`;

  /* the river: a strip of real honey surface that is carried along inside two moving edges */
  const RIVER_VERTEX = `
  attribute vec4 a;            // x, y, upper edge, lower edge
  uniform vec4 view;           // river unit in px, x of unit 0, y of unit 0, -
  uniform vec2 size;
  varying vec4 at;
  void main() {
    at = a;
    vec2 px = a.xy * view.x + view.yz;
    gl_Position = vec4(px.x / size.x * 2. - 1., 1. - px.y / size.y * 2., 0., 1.);
  }`;
  const RIVER_PIXEL = `
  precision highp float;
  varying vec4 at;
  uniform sampler2D skin;
  uniform vec4 view;
  uniform float time, fall;
  uniform vec4 rings[3];       // ripples of fallen drops: x, y, age, strength
  ${NOISE}
  void main() {
    vec2 p = at.xy;
    float thick = at.w - at.z, v = (p.y - at.z) / thick;
    float cover = clamp(min(p.y - at.z, at.w - p.y) * view.x + .5, 0., 1.);
    float low = max(p.y - at.w, 0.);
    vec4 c = vec4(.42, .19, .03, 1.) * .42 * exp(-low / 7.) * step(at.w - 2., p.y) * smoothstep(34., 22., low);   // soft shadow on the ground
    c.rgb += vec3(1., .62, .16) * .10 * exp(-low * low / 160.) * step(at.w - 2., p.y) * smoothstep(34., 22., low); // light that has passed through the honey
    if (cover > 0.) {
      float side = p.x - fall, far = abs(side), away = sign(side) * smoothstep(40., 380., far), inside = sin(clamp(v, 0., 1.) * 3.14159);
      // rings spread from the place where the stream lands, and from every drop
      vec2 q = (p - vec2(fall, 478.)) * vec2(1., 3.1);
      float r = length(q), wave = sin(r * .17 - time * 3.) * exp(-r * r / 6400.) * smoothstep(6., 26., r) * .62;
      for (int i = 0; i < 3; i++) {
        vec4 g = rings[i]; if (g.w <= 0.) continue;
        float s = length((p - g.xy) * vec2(1., 3.1)), front = g.z * 42.;
        wave += g.w * sin((s - front) * .26) * exp(-pow((s - front) / 18., 2.)) * exp(-g.z * 1.5) * .9;
      }
      // the surface bends slowly, stays fastened to its edges
      vec2 bend = vec2(noise(vec2(far * .010 - time * .22, v * 1.6 + time * .10)) * 16. + wave * 3.5,
                       (noise(vec2(far * .012 - time * .30, v * 2. - time * .08) + 31.) * .075 + wave * .045) * inside);
      // two copies of the surface travel downstream and take turns, so the current never ends and never jumps
      float one = fract(time * .085), two = fract(one + .5), w = abs(one * 2. - 1.);
      vec2 base = vec2(p.x, v) + bend;
      vec3 k = mix(texture2D(skin, vec2((base.x - away * 130. * (one - .5)) / 2000., base.y)).rgb,
                   texture2D(skin, vec2((base.x - away * 130. * (two - .5)) / 2000., base.y)).rgb, w);
      float light = dot(k, vec3(.3, .6, .1));
      float gleam = noise(vec2(far * .009 - time * .42, v * 2.4 + noise(vec2(p.x * .004, time * .12)) * 1.5));
      k *= 1. + gleam * .13 * inside + wave * .20;
      k += vec3(1., .88, .62) * smoothstep(.42, .95, gleam) * light * .30 * inside;
      k += vec3(1., .86, .55) * max(wave, 0.) * .16;
      c = vec4(min(k, 1.), 1.) * cover + c * (1. - cover);
    }
    gl_FragColor = c;
  }`;

  /* the stream and the small drops, drawn as round threads of honey */
  const PLAIN_VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }";
  const STREAM_PIXEL = `
  precision highp float;
  uniform float high, time, unit;              // canvas height, seconds, device px per dipper unit
  uniform vec3 neck, side;                     // x, y, length of the stream / x, y, root radius of the small drip
  uniform vec4 beads[4];                       // thicker places that run down the stream: y, radius, length, -
  uniform vec4 tip;                            // small drip: length, tip radius, neck radius, pinch
  uniform vec4 drops[3];                       // x, y, radius, stretch
  ${NOISE}
  float smax(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }

  // a warm room with one window at the upper left and a thin light at the right
  vec3 room(vec2 r) { return mix(vec3(.34, .15, .02), vec3(1., .90, .70), smoothstep(-.5, .9, r.y)); }
  float window(vec2 r) {
    float a = smoothstep(.30, -.10, max(abs(r.x + .16 + r.y * .12) - .16, abs(r.y - .12) - .6));
    float b = smoothstep(.07, -.02, max(abs(r.x - .7) - .035, abs(r.y - .05) - .55));
    return a + b * .25;
  }
  vec3 honey(vec3 n, float thick, float glow) {
    vec3 through = exp(-thick * vec3(.003, .030, .17)) * vec3(1.12, .98, .80);
    through *= .78 + .56 * smoothstep(-.35, .95, dot(n.xy, vec2(.62, -.55))) + glow;
    vec2 r = 2. * n.z * n.xy;
    float f = .04 + .5 * pow(1. - n.z, 4.);
    through *= 1. - .34 * smoothstep(.50, .08, n.z);                                    // darker rim, as in real honey
    return through * (1. - f * .7) + room(r) * f * .7 + vec3(1., .97, .86) * window(r) * smoothstep(.3, .6, n.z) * .62;
  }
  float stream(float y) {
    float L = neck.z, up = L - y;
    if (up < 0.) return 0.;
    float R = 4. + 6.8 * exp(-y / 62.) + 3. * exp(-y / 9.);
    R *= 1. + .10 * noise(vec2(y * .030 - time * 1.5, 3.)) + .05 * noise(vec2(y * .085 - time * 3.1, 9.));
    for (int i = 0; i < 4; i++) { vec4 b = beads[i]; float t = (y - b.x) / b.z; if (t > 0.) t *= 1.5; R += b.y * exp(-t * t); }
    float swell = (up - 33. - 3. * noise(vec2(time * .7, 2.))) / 15.;
    R += (7.6 + 1.2 * noise(vec2(time * .9, 6.))) * exp(-swell * swell);                 // honey gathers just above the river
    return R + 15. * exp(-up / 10.);                                                     // and spreads where it lands
  }
  float hanging(float y) {
    float L = tip.x, rb = tip.y, c = L - rb;
    if (y > L) return 0.;
    float body = mix(side.z, tip.z, pow(smoothstep(0., L * .62, y), .62));
    body *= 1. + .08 * noise(vec2(y * .12 - time * 1.1, 3.));
    float at = (y - (c - rb * 1.7)) / (rb * 1.5);
    body *= 1. - tip.w * exp(-at * at);
    body *= smoothstep(c + rb * .25, c - rb * .75, y);
    float d = y - c; if (d < 0.) d *= .62;
    return smax(body, sqrt(max(rb * rb - d * d, 0.)), rb * .5);
  }
  float falling(float y, vec4 d) {
    float v = (y - d.y) / d.z;
    if (v > 0.) return v < 1. ? d.z * sqrt(1. - v * v) : 0.;
    float u = -v / (1. + d.w);
    return u < 1. ? d.z * sqrt(1. - u * u) * mix(1., 1. - u, min(.75, d.w * .6)) : 0.;
  }
  vec4 thread(float x, float R, float slope, float y, float root) {
    float cover = clamp((R - abs(x)) / sqrt(1. + slope * slope) * unit + .5, 0., 1.) * smoothstep(0., .9, R * unit);
    float z = sqrt(max(R * R - x * x, 0.));
    vec3 n = normalize(vec3(x, R * clamp(slope, -1.2, 1.2), z + .02));
    n.x += .09 * noise(vec2(x * .22, y * .05 - time * 1.6)); n = normalize(n);
    return vec4(honey(n, min(2. * z, 20.) * smoothstep(-16., 26., root), .10), 1.) * cover;
  }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, high - gl_FragCoord.y) / unit;
    vec4 c = vec4(0.);
    float y = p.y - neck.y;
    if (y > 0.) {
      float sway = (noise(vec2(time * .21, 1.)) * 1.5 + noise(vec2(y * .012 - time * .4, 5.)) * 1.2) * smoothstep(0., 90., y) * smoothstep(0., 60., neck.z - y);
      float R = stream(y), x = p.x - neck.x - sway;
      // the foot is round, like a ring lying on the surface
      float foot = neck.z - 5. * (1. - sqrt(max(1. - x * x / max(R * R, 1.), 0.)));
      if (R > 0.) c = thread(x, R, stream(y - .5) - stream(y + .5), y, y) * smoothstep(0., 9., y) * clamp((foot - y) * unit + .5, 0., 1.);
    }
    y = p.y - side.y;
    if (y > 0.) {
      float R = hanging(y);
      if (R > 0.) { vec4 f = thread(p.x - side.x, R, hanging(y - .5) - hanging(y + .5), y, y + 4.) * smoothstep(0., 8., y); c = f + c * (1. - f.a); }
    }
    for (int i = 0; i < 3; i++) {
      vec4 d = drops[i]; if (d.z <= 0.) continue;
      float R = falling(p.y, d); if (R <= 0.) continue;
      vec4 f = thread(p.x - d.x, R, falling(p.y - .5, d) - falling(p.y + .5, d), p.y, 100.);
      c = f + c * (1. - f.a);
    }
    gl_FragColor = c;
  }`;

  function build(vertex, pixel, names) {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn("honey:", gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s))); return null; }
    return { program, at: Object.fromEntries(names.map(n => [n, gl.getUniformLocation(program, n)])) };
  }
  const river = build(RIVER_VERTEX, RIVER_PIXEL, ["view", "size", "time", "fall", "rings", "skin"]);
  const thread = build(PLAIN_VERTEX, STREAM_PIXEL, ["high", "time", "unit", "neck", "side", "beads", "tip", "drops"]);
  if (!river || !thread) return;

  const sheet = gl.createBuffer(), strip = gl.createBuffer(), mesh = new Float32Array((COLUMNS + 1) * 8);
  gl.bindBuffer(gl.ARRAY_BUFFER, sheet);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* a smooth line through the points of an edge */
  function edge(points) {
    const d = points.map((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
    return x => {
      x = Math.abs(x); if (x > 2000) x = 4000 - x;          // beyond its ends the river is mirrored
      let i = 0; while (i < points.length - 2 && x > points[i + 1][0]) i++;
      const [x0, y0] = points[i], [x1, y1] = points[i + 1], h = x1 - x0, t = (x - x0) / h, u = 1 - t;
      return y0 * (1 + 2 * t) * u * u + d[i] * h * t * u * u + y1 * t * t * (3 - 2 * t) + d[i + 1] * h * t * t * (t - 1);
    };
  }
  const upper = edge(RIVER.top), lower = edge(RIVER.bottom);
  let banks = [];

  const rand = (a, b) => a + Math.random() * (b - a);
  let dpr = 1, unit = 1, u = 1, W = 0, H = 0, neckX = 0, neckY = 0, sideX = 0, sideY = 0, landY = 0;
  let clock = rand(0, 60), last = 0, frame = 0, seen = false, ready = false;

  /* the small drip: how full the tip is, where it ends, how thin its neck has become */
  const tip = { full: .3, end: 12, speed: 0, round: 3, thin: 3, pinch: 0, letGo: 1, giving: false };
  const beads = [0, 1, 2, 3].map(i => ({ y: -400 - i * 150, v: 0, r: 0, l: 10 }));
  const drops = [0, 1, 2].map(() => ({ x: 0, y: 0, v: 0, r: 0 }));
  const rings = [0, 1, 2].map(() => ({ x: 0, y: 0, age: 9, power: 0 }));
  const ring = (x, power) => {
    const g = rings.reduce((a, b) => (a.age > b.age ? a : b)), at = FALL + (x - neckX) / u;
    Object.assign(g, { x: at, y: upper(at) + 9, age: 0, power });
  };
  function release(r, y, v) {
    const d = drops.find(d => d.r === 0);
    if (d) Object.assign(d, { x: sideX / unit, y, v, r });
  }
  function live(dt) {
    clock += dt;
    const long = (landY - neckY) / unit;
    // honey comes down unevenly: thicker places form under the dipper, stretch and hurry along the stream
    for (const b of beads) {
      if (b.r) {
        b.v += (190 - b.v * .55) * dt; b.y += b.v * dt; b.l += b.v * dt * .055;
        if (b.y > long - 14) { b.r = 0; b.y = -1; b.wait = rand(.2, 2.4); }
      } else if ((b.wait = (b.wait ?? rand(0, 2.5)) - dt) < 0) {
        Object.assign(b, { y: 22, v: rand(16, 34), r: rand(1.2, 3.1), l: rand(8, 13) });
      }
    }
    // the small drip gathers slowly; no two drops take the same time
    tip.full += dt * (.17 + .07 * Math.sin(clock * .61) + .04 * Math.sin(clock * 1.73 + 2)) * (tip.giving ? .35 : 1);
    if (!tip.giving && tip.full > tip.letGo) tip.giving = true;
    if (tip.giving) {
      tip.speed += dt * (22 + Math.max(0, tip.end - 22) * 5.5);
      tip.speed *= Math.exp(-dt * 1.1);
      tip.pinch += dt * (.25 + tip.pinch * 2.6);
    } else {
      const goal = 7 + 19 * Math.pow(Math.min(tip.full, 1.2), 1.4);
      tip.speed += dt * ((goal - tip.end) * 15 - tip.speed * 6.4);
      tip.pinch *= Math.exp(-dt * 7);
    }
    tip.end += tip.speed * dt;
    tip.round += (3 + 3.2 * Math.min(1.2, tip.full) - tip.round) * (1 - Math.exp(-dt * 3.2));
    tip.thin += ((tip.giving ? 1.6 : 3.6 - .9 * tip.full) - tip.thin) * (1 - Math.exp(-dt * 2.4));
    if (tip.pinch > .965) {
      release(tip.round, sideY / unit + tip.end - tip.round, tip.speed);
      tip.end = Math.max(6, tip.end - tip.round * 2.9);
      tip.round = 1.5; tip.full = rand(.02, .14); tip.letGo = rand(.8, 1.3);
      tip.speed = -rand(14, 26); tip.pinch = 0; tip.giving = false;
    }
    for (const d of drops) {
      if (!d.r) continue;
      d.v += 1250 * dt; d.y += d.v * dt;
      if (d.y > landY / unit) { ring(d.x * unit, Math.min(1, d.r / 5)); d.r = 0; }
    }
    for (const g of rings) g.age += dt;
  }

  function draw() {
    if (!ready) return;
    gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT);
    // the two banks breathe while the honey passes
    banks.forEach(([x, top, bottom], i) => {
      const away = x < FALL ? -1 : 1, calmer = Math.min(1, Math.abs(x - FALL) / 160);
      const a = top + (Math.sin(x * .0105 - away * clock * .75) * 1.6 + Math.sin(x * .023 + clock * .5) * .8) * calmer;
      const b = bottom + Math.sin(x * .0088 - away * clock * .62 + 1.4) * 1.5 * calmer;
      mesh.set([x, a - 2, a, b, x, b + 34, a, b], i * 8);
    });
    gl.useProgram(river.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, strip);
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.uniform4f(river.at.view, u, neckX - FALL * u, H - FLOOR * u, 0);
    gl.uniform2f(river.at.size, W, H);
    gl.uniform1f(river.at.time, clock);
    gl.uniform1f(river.at.fall, FALL);
    gl.uniform4fv(river.at.rings, rings.flatMap(g => [g.x, g.y, g.age, g.age < 5 ? g.power : 0]));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);

    gl.useProgram(thread.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, sheet);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(thread.at.high, H); gl.uniform1f(thread.at.time, clock); gl.uniform1f(thread.at.unit, unit);
    gl.uniform3f(thread.at.neck, neckX / unit, neckY / unit, (landY - neckY) / unit);
    gl.uniform3f(thread.at.side, sideX / unit, sideY / unit, 3);
    gl.uniform4fv(thread.at.beads, beads.flatMap(b => [b.y, b.r, b.l, 0]));
    gl.uniform4f(thread.at.tip, tip.end, tip.round, tip.thin, Math.min(1, tip.pinch));
    gl.uniform4fv(thread.at.drops, drops.flatMap(d => [d.x, d.y, d.r, Math.min(1.6, d.v / 420)]));
    const from = Math.floor(Math.min(neckX - 34 * unit, sideX - 10 * unit)), to = Math.ceil(Math.max(neckX + 34 * unit, sideX + 10 * unit)), low = Math.floor(H - landY) - 2;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(from, low, to - from, Math.ceil(H - Math.min(neckY, sideY)) - low);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.width = Math.round(w * dpr); H = canvas.height = Math.round(h * dpr);
    // the blossom is 222 river units wide, the style sheet decides how large that is
    u = document.querySelector(".pot-blossom").offsetWidth / 222 * dpr;
    unit = dipper.offsetWidth / 680 * dpr;
    neckX = (dipper.offsetLeft + dipper.offsetWidth * 110 / 680) * dpr;
    neckY = (dipper.offsetTop + dipper.offsetHeight * 298 / 325) * dpr;
    sideX = (dipper.offsetLeft + dipper.offsetWidth * 154 / 680) * dpr;
    sideY = (dipper.offsetTop + dipper.offsetHeight * 271 / 325) * dpr;
    landY = H - (FLOOR - upper(FALL) - 10) * u;
    const first = FALL - neckX / u - 4, wide = W / u + 8;
    banks = Array.from({ length: COLUMNS + 1 }, (_, i) => { const x = first + wide * i / COLUMNS; return [x, upper(x), lower(x)]; });
    draw();
  }
  function run(now) {
    frame = requestAnimationFrame(run);
    const dt = Math.min(.034, (now - last) / 1000 || .016);
    last = now;
    live(dt);
    draw();
  }
  function decide() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (ready && seen && !calm.matches && !document.hidden) { last = 0; frame = requestAnimationFrame(run); }
  }
  canvas.addEventListener("webglcontextlost", () => { ready = false; decide(); stage.classList.remove("is-liquid"); });

  const skin = new Image();
  skin.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, skin);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    ready = true;
    for (let i = 0; i < 240; i++) live(.016);          // begin in the middle of things, not with an empty stream
    stage.classList.add("is-liquid");
    fit();
    decide();
  };
  fit();
  skin.src = RIVER.skin;
  new ResizeObserver(fit).observe(stage);
  if (!dipper.complete) dipper.addEventListener("load", fit);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; decide(); }).observe(stage);
  document.addEventListener("visibilitychange", decide);
  calm.addEventListener("change", decide);
})();
