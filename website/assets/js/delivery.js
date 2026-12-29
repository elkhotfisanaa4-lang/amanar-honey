/* Amanar Honey: the delivery scene.
   The truck stays in view as if filmed from a car beside it: the road, the verge and the light run past, its wheels turn,
   its body moves on the springs. Below, the honey flows from left to right.
   The same honey is the top of the footer: the drawing hangs over the edge of the section, and a thread drips from it onto the nuts.
   Everything runs on its own clock, never on the scroll, and rests while the section is off the screen.
   Without WebGL, or with reduced motion, the still picture stays. */
(() => {
  "use strict";
  const section = document.querySelector(".delivery"), stage = document.querySelector(".delivery-stage");
  const scene = document.querySelector(".delivery-scene"), canvas = document.querySelector(".delivery-live");
  if (!canvas) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const COLUMNS = 200, WIDE = 2000, HIGH = 667, GLOW = 740;
  const nuts = document.querySelector(".footer-nuts");

  let gl = null, ready = false, asked = false, seen = false;
  let frame = 0, last = 0, clock = 0, W = 0, H = 0, unit = 1, fromX = 0, quality = 1, slow = 0;
  let paint, honey, bubbles, thread, sheet, strip, dots, line;
  let deep = GLOW, land = null;          // how far the drawing reaches down; where the drops fall
  let upper, lower;
  const mesh = new Float32Array((COLUMNS + 1) * 8);

  const NOISE = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) * 2. - 1.;
  }`;

  /* scenery, road and truck; p is a point of the owner's picture */
  const SCENE_VERTEX = `
  attribute vec2 a;
  uniform vec4 view;           // picture units across and down the canvas, first unit, -
  varying vec2 p;
  void main() { p = vec2(view.z, 0.) + (a * vec2(.5, -.5) + .5) * view.xy; gl_Position = vec4(a, 0., 1.); }`;
  const SCENE_PIXEL = `
  precision highp float;
  varying vec2 p;
  uniform sampler2D plate, truck, mask;
  uniform float time;
  uniform vec4 ride;           // truck: forward, up, nod, squeeze of the springs
  uniform vec4 lamp;           // tail lights, headlight, passing light, its strength
  ${NOISE}
  const vec2 AWAY = vec2(1513., 441.);             // where the lines of the road meet
  vec3 land(vec2 q) { return texture2D(plate, q / vec2(2000., 667.)).rgb; }
  // a part of the picture that streams past: two copies take turns, so it never ends and never jumps
  vec3 pass(vec2 q, vec2 speed, float turn) {
    float one = fract(time / turn), two = fract(one + .5);
    return mix(land(q - speed * turn * (one - .5)), land(q - speed * turn * (two - .5)), abs(one * 2. - 1.));
  }
  // a turning wheel, seen at an angle
  vec4 wheel(vec4 c, vec2 q, vec2 at, vec2 tyre, float hub, float turn) {
    vec2 e = (q - at) / tyre;
    float r = length(e);
    if (r > 1.) return c;
    float angle = atan(e.y, e.x);
    vec3 sum = vec3(0.);
    for (int i = 0; i < 3; i++) {                  // a short exposure
      float b = turn + (float(i) - 1.) * .07, s = sin(-b), k = cos(b);
      vec2 o = vec2(e.x * k - e.y * s, e.x * s + e.y * k) * tyre + at;
      sum += texture2D(truck, (o - vec2(870., 190.)) / vec2(420., 340.)).rgb;
    }
    float rim = smoothstep(hub + .03, hub - .03, r);
    vec3 k = mix(c.rgb, sum / 3., .62 * smoothstep(1., .86, r));
    float holes = smoothstep(.15, .75, cos((angle - turn) * 6.)) * smoothstep(hub * .42, hub * .52, r) * smoothstep(hub * .86, hub * .74, r);
    k *= 1. - holes * .36;
    k += vec3(.55, .40, .26) * rim * .16 * pow(max(0., cos(angle - turn - .6)), 6.);                       // the catch of light goes round with the rim
    float wall = smoothstep(hub + .10, hub + .18, r) * smoothstep(.90, .80, r);
    k += vec3(.42, .27, .14) * wall * .26 * smoothstep(.55, .95, cos((angle - turn) * 3. + 1.));            // marks on the side of the tyre
    return vec4(k, c.a);
  }
  void main() {
    vec4 m = texture2D(mask, p / vec2(2000., 667.));
    float road = m.r, plants = m.g, palm = m.b;
    vec2 shake = vec2(noise(vec2(time * 1.7, 1.)), noise(vec2(time * 2.3, 7.))) * vec2(.5, .7);
    // distance: the nearer, the more the view drifts
    float near = smoothstep(90., 460., p.y);
    vec2 q = p + shake * near;
    q.x += sin(time * .16) * (1.5 + 5. * smoothstep(120., 330., p.y)) * (1. - road) * (1. - plants) * smoothstep(660., 900., p.x);
    // palms: the crown bends, the outer leaves tremble
    vec2 crown = p.x < 985. ? vec2(942., 172.) : vec2(1117., 148.);
    float leaf = clamp(length(p - crown) / 120., 0., 1.);
    q.x += palm * (sin(time * .9 + crown.x) * 2.4 * smoothstep(250., 60., p.y) + noise(vec2(p.x * .03 - time * 1.1, p.y * .03)) * 3.2 * leaf);
    q.y += palm * noise(vec2(p.y * .025 + 9., p.x * .025 - time * 1.3)) * 3.4 * leaf;

    vec3 c = land(q);
    // clouds
    float sky = smoothstep(105., 45., p.y) * (1. - palm) * smoothstep(760., 900., p.x);
    if (sky > 0.) c = mix(c, pass(q, vec2(-2.6, 0.), 14.), sky);
    // plants and verge run past; the far left is already blurred by speed
    if (plants > .01) {
      vec2 v = p.x > 1400. ? (p - vec2(1470., 415.)) * vec2(.34, .30) : vec2(-190., 10.);
      c = mix(c, pass(q, v * smoothstep(0., .6, plants), p.x > 1400. ? .9 : 1.3), smoothstep(0., .35, plants));
    }

    // the gravel at the bend comes towards the camera
    float bend = road * (1. - plants) * smoothstep(1400., 1500., p.x) * smoothstep(436., 460., p.y);
    if (bend > .01) c = mix(c, pass(q, (p - vec2(1480., 425.)) * vec2(.42, .50) * bend, .8), smoothstep(0., .5, bend));

    float deep = p.y - AWAY.y;
    if (road > .01 && deep > 2.) {
      // the road as a plane: x across it, w along it, moving towards the camera
      float x = (p.x - AWAY.x) / deep, w = 1000. / deep + time * 8.5, clear = smoothstep(9., 34., deep) * road * smoothstep(1520., 1330., p.x);
      // the middle line is broken: gaps run backwards
      float line = smoothstep(.62, .30, abs(x + 5.80 - .25 * smoothstep(60., 35., deep)));
      float gap = smoothstep(.40, .46, fract(w * .17)) * smoothstep(1., .94, fract(w * .17));
      vec3 beside = min(land(q + vec2(0., 11.)), land(q - vec2(0., 11.)));
      c = mix(c, min(c, beside * 1.04), line * gap * smoothstep(14., 30., deep) * .86);
      // grain, seams and wet patches of the asphalt
      float coarse = noise(vec2(x * 1.3, w * .30)), fine = noise(vec2(x * 7., w * .34 + 9.)), grain = noise(vec2(x * 21., w * .62));
      coarse *= smoothstep(20., 46., deep); fine *= smoothstep(34., 66., deep); grain *= smoothstep(52., 92., deep);   // too small to see further away
      float light = dot(c, vec3(.35, .5, .15));
      c *= 1. + clear * (coarse * .13 + fine * .12 + grain * .10);
      c += vec3(1., .66, .28) * clear * smoothstep(.2, .9, fine + coarse * .5) * light * light * .9;       // glints where the evening light lies
      c += vec3(1., .72, .40) * clear * smoothstep(.78, .96, noise(vec2(x * 3., w * .40 + 40.))) * .07 * smoothstep(30., 60., deep);
    }
    // light that streams behind the truck
    float trail = smoothstep(560., 840., p.x) * smoothstep(905., 880., p.x) * smoothstep(385., 415., p.y) * smoothstep(505., 470., p.y);
    if (trail > 0.) {
      float s = noise(vec2(p.x * .011 + time * 2.1, floor(p.y * .22) * 7.3)) * .5 + noise(vec2(p.x * .004 + time * 1.3, p.y * .16)) * .5;
      c *= 1. + trail * s * .42;
      c += vec3(1., .60, .16) * trail * smoothstep(.30, .85, s) * .30;
    }
    // town: windows flicker; sun: the haze breathes
    float town = smoothstep(170., 190., p.y) * smoothstep(300., 250., p.y) * smoothstep(1210., 1240., p.x) * (1. - palm) * (1. - plants);
    c += vec3(1., .62, .22) * town * smoothstep(.62, .86, dot(c, vec3(.5, .4, .1))) * (.10 + .16 * noise(vec2(hash(floor(p / 5.)) * 60., time * 1.2)));
    vec2 sun = (p - vec2(1985., 150.)) / vec2(560., 190.);
    c += vec3(1., .55, .18) * exp(-dot(sun, sun) * 2.2) * (.035 + .035 * sin(time * .42));

    // the truck's shadow goes with it, its lamps colour the road
    vec2 t = p - vec2(ride.x, -ride.x * .09);
    float red = exp(-pow((t.x - 900.) / 46., 2.)) * smoothstep(496., 515., p.y) * smoothstep(600., 520., p.y);
    c += vec3(1., .20, .04) * red * lamp.x * .13 * (1. + .5 * noise(vec2(p.x * .02, p.y * .12 - time * 5.)));
    vec2 beam = (t - vec2(1268., 455.)) / vec2(150., 15.);
    c += vec3(1., .78, .42) * smoothstep(-.05, .12, beam.x) * exp(-beam.x * 2.3) * exp(-pow(beam.y - beam.x * -.5, 2.) * 2.) * lamp.y * .24;

    // the truck: wheels stay on the road, the body rides on its springs
    float body = smoothstep(500., 446., t.y);
    vec2 s = t;
    s.y += (ride.y + (t.x - 1090.) * ride.z) * body;
    s.x += (t.y - 470.) * ride.z * body;
    vec2 at = (s - vec2(870., 190.)) / vec2(420., 340.);
    if (at.x > 0. && at.x < 1. && at.y > 0. && at.y < 1.) {
      vec4 k = texture2D(truck, at);
      float turn = time * 10.5;
      k = wheel(k, s, vec2(1094.5, 470.), vec2(18.6, 32.4), .60, turn);
      k = wheel(k, s, vec2(1242.5, 456.8), vec2(10.8, 25.4), .58, turn + 1.3);
      // evening light and the shadows of trees glide over the side, front to back
      float side = smoothstep(1027., 1031., s.x) * smoothstep(1300., 1290., s.x) * smoothstep(430., 424., s.y);
      float band = (s.x - lamp.z) / 46. + (s.y - 330.) * .006;
      k.rgb *= 1. + side * lamp.w * exp(-band * band) * .20 - side * exp(-pow(band - 2.6, 2.) * .55) * .10 * lamp.w;
      float rear = smoothstep(1031., 1027., s.x) * smoothstep(430., 424., s.y);
      k.rgb *= 1. + rear * .05 * noise(vec2(time * 1.3, s.y * .01));
      float lens = exp(-pow(length((s - vec2(907., 441.)) / vec2(13., 8.)), 4.)) + exp(-pow(length((s - vec2(1003.5, 445.)) / vec2(14., 8.)), 4.));
      k.rgb *= 1. + lens * (lamp.x - .5) * .8;
      c = mix(c, k.rgb, k.a);
    }
    vec2 l1 = (t - vec2(907., 441.)) / 25., l2 = (t - vec2(1003.5, 445.)) / 25., l3 = (t - vec2(1264., 414.)) / vec2(26., 20.);
    c += vec3(1., .16, .03) * (exp(-dot(l1, l1)) + exp(-dot(l2, l2))) * lamp.x * .42;
    c += vec3(1., .80, .48) * exp(-dot(l3, l3)) * lamp.y * .34;
    gl_FragColor = vec4(min(c, 1.), 1.);
  }`;

  /* the honey: its real surface carried to the right between two moving edges */
  const HONEY_VERTEX = `
  attribute vec4 a;            // x, y, upper edge, lower edge
  uniform vec4 view;
  varying vec4 at;
  void main() { at = a; gl_Position = vec4((a.x - view.z) / view.x * 2. - 1., 1. - a.y / view.y * 2., 0., 1.); }`;
  const HONEY_PIXEL = `
  precision highp float;
  varying vec4 at;
  uniform sampler2D skin;
  uniform vec4 view;
  uniform float time, unit, middle;
  ${NOISE}
  const vec3 NIGHT = vec3(36., 15., 3.) / 255.;                                            // the footer's chocolate brown
  vec3 surface(float x, float v) { return texture2D(skin, vec2(x / 2000., (clamp(v, .06, 1.) + .04) / 1.08)).rgb; }
  void main() {
    vec2 p = at.xy;
    float thick = at.w - at.z, v = (p.y - at.z) / thick;
    float cover = clamp((p.y - at.z) * unit + .5, 0., 1.);
    if (cover <= 0.) {                                                                   // a warm gleam on what lies just above
      float g = exp((p.y - at.z) / 9.);
      gl_FragColor = vec4(vec3(1., .58, .12) * g * .16, 0.); return;
    }
    // below: the light of the honey dies away into the footer
    float drift = noise(vec2(p.x * .0042 - time * .20, p.y * .010 + time * .05)), veil = noise(vec2(p.x * .010 - time * .34, p.y * .030 - drift));
    float core = exp(-pow((p.x - middle) / 270., 2.)), from = p.y - at.w;
    float glow = smoothstep(724., 580., p.y + drift * 12.) * (.54 + .58 * core) * (1. + drift * .22 + veil * .10) + exp(-max(from, 0.) / 12.) * (.20 + .06 * veil);
    glow *= smoothstep(740., 700., p.y);
    float solid = max(smoothstep(735., 668., p.y), min(1., glow * .62));
    vec3 low = NIGHT * solid + vec3(.62, .30, .0) * glow;
    vec3 c = low;
    if (v < 1.2) {
      float inside = sin(clamp(v, 0., 1.) * 3.14159);
      vec2 bend = vec2(noise(vec2(p.x * .008 - time * .42, v * 1.7 + time * .12)) * 24.,
                       (noise(vec2(p.x * .010 - time * .55, v * 2. - time * .10) + 31.) * .10 + noise(vec2(p.x * .026 - time * .9, v * 3.) + 7.) * .03) * inside);
      float one = fract(time * .19), two = fract(one + .5), w = abs(one * 2. - 1.);
      vec2 b = vec2(p.x, v) + bend;
      vec3 k = mix(surface(b.x - 330. * (one - .5), b.y), surface(b.x - 330. * (two - .5), b.y), w);
      float light = dot(k, vec3(.3, .6, .1));
      // long reflections stretch and shrink while they travel
      float gleam = noise(vec2(p.x * .0062 - time * .62, v * 2.2 + noise(vec2(p.x * .004 - time * .2, time * .13)) * 1.6));
      k = mix(vec3(.30), k, 1.06) * (1. + gleam * .16 * inside);
      k += vec3(1., .90, .62) * smoothstep(.34, .92, gleam) * (.10 + light * .42) * inside;
      k = mix(k, vec3(1., .80, .30), exp(-v * v * 520.) * .55);                              // the thin bright upper edge
      k += vec3(1., .70, .20) * exp(-pow((v - .93) / .05, 2.)) * .16 * (1. + veil);
      c = mix(k, low, smoothstep(.90, 1.10, v + drift * .05));
    }
    gl_FragColor = vec4(min(c, 1.), max(solid, smoothstep(1.12, 1.08, v))) * cover;
  }`;

  /* the thread: its real surface laid on a moving outline */
  const THREAD_VERTEX = `
  attribute vec4 a;            // x, y, across (-1 to 1 is honey), down (0 to 1)
  attribute float b;           // half width
  uniform vec4 view;
  varying vec3 at;
  varying vec2 p;
  void main() { at = vec3(a.zw, b); p = a.xy; gl_Position = vec4((a.x - view.z) / view.x * 2. - 1., 1. - a.y / view.y * 2., 0., 1.); }`;
  const THREAD_PIXEL = `
  precision highp float;
  varying vec3 at;
  varying vec2 p;
  uniform sampler2D drip;
  uniform float time, unit;
  ${NOISE}
  void main() {
    float s = at.x, t = at.y, free = smoothstep(.22, .42, t);
    float cover = clamp((1. - abs(s)) * at.z * unit + .5, 0., 1.) * smoothstep(0., .09, t);
    if (cover <= 0.) discard;
    float run = noise(vec2(s * .9 + 3., t * 7. - time * 1.5)), slow = noise(vec2(s * 1.4, t * 3. - time * .7 + 20.));
    vec3 c = texture2D(drip, vec2(clamp(s, -1., 1.) * .49 + .5 + slow * .03, clamp(t + run * .018 * free, .004, .996))).rgb;
    c *= 1. + run * .20;
    c += vec3(1., .86, .50) * smoothstep(.25, .85, run) * (1. - s * s) * .26;
    gl_FragColor = vec4(min(c, 1.), 1.) * cover;
  }`;

  /* bubbles and drops: small spheres of clear honey */
  const DOT_VERTEX = `
  attribute vec4 a;            // x, y, radius, strength
  uniform vec4 view;
  uniform float unit;
  varying float strength, size;
  void main() {
    strength = a.w; size = a.z * 2. * unit + 2.;
    gl_PointSize = size;
    gl_Position = vec4((a.x - view.z) / view.x * 2. - 1., 1. - a.y / view.y * 2., 0., 1.);
  }`;
  const DOT_PIXEL = `
  precision highp float;
  varying float strength, size;
  void main() {
    vec2 q = (gl_PointCoord * 2. - 1.) * size / (size - 2.);
    float r = length(q), cover = clamp((1. - r) * size * .5 + .5, 0., 1.);
    if (cover <= 0.) discard;
    float z = sqrt(max(1. - r * r, 0.)), rim = pow(1. - z, 1.6);
    vec3 c = mix(vec3(.62, .30, .03), vec3(1., .66, .12), rim);
    c += vec3(1., .78, .34) * smoothstep(.45, .95, r) * smoothstep(.1, .9, dot(q, vec2(.45, .75))) * .8;      // light gathers at the far side
    c += vec3(1., .95, .78) * exp(-dot(q - vec2(-.36, -.46), q - vec2(-.36, -.46)) * 26.) * .95;
    float a = cover * strength * mix(.34, .95, smoothstep(.25, .95, r));
    a = max(a, cover * strength * exp(-dot(q - vec2(-.36, -.46), q - vec2(-.36, -.46)) * 22.) * .9);
    gl_FragColor = vec4(min(c, 1.) * a, a);
  }`;

  function build(vertex, pixel, names) {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.bindAttribLocation(program, 0, "a"); gl.bindAttribLocation(program, 1, "b");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn("delivery:", gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s))); return null; }
    return { program, at: Object.fromEntries(names.map(n => [n, gl.getUniformLocation(program, n)])) };
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const noise = t => Math.sin(t * 1.31 + 1.7) * .5 + Math.sin(t * 2.17 + .4) * .3 + Math.sin(t * 3.73 + 2.9) * .2;

  /* the small bubbles of the picture, each with its own slow life */
  const floats = [[368, 557, 6], [409, 551, 16], [1753, 563, 4], [1781, 546, 11], [1812, 552, 6], [1192, 631, 6], [1238, 626, 18], [1282, 617, 8]]
    .map(([x, y, r], i) => ({ x, y, r, age: .3 + (i * 29 % 10) * .04, life: 9 + (i * 37 % 7), sway: i * 1.9 }));
  /* now and then a drop leaves a crest, rises slowly and falls back */
  const drops = [0, 1, 2].map(i => ({ r: 0, wait: 1 + i * 2.2 }));

  const ride = { y: 0, v: 0, nod: 0, nv: 0, bump: 1.2 };
  const gleam = { x: 1400, wait: 0, power: 1 };

  const edge = list => x => {
    const s = Math.max(0, Math.min(list.length - 1.001, x / 25)), i = Math.floor(s), t = s - i;
    const a = list[Math.max(0, i - 1)], b = list[i], c = list[i + 1], d = list[Math.min(list.length - 1, i + 2)];
    return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
  const top = x => upper(x) + Math.sin(x * .0074 - clock * .78) * 7 + Math.sin(x * .0158 - clock * 1.22 + 1) * 3.2 + Math.sin(x * .0031 - clock * .41 + 2) * 4;
  const bottom = x => lower(x) + Math.sin(x * .0074 - clock * .78 - .5) * 7.5 + Math.sin(x * .0121 - clock * .96 + 2.4) * 4.2 + Math.sin(x * .0031 - clock * .41 + 2) * 4;

  /* the outline of the thread, measured on the owner's picture: how far down, half width */
  const OUTLINE = [[0, 103.7], [.058, 90.2], [.146, 67.6], [.204, 47.4], [.241, 37.2], [.277, 30.4], [.314, 23.7], [.343, 20.3], [.387, 15.2], [.445, 10.7], [.533, 7.9], [.606, 6.8], [.65, 6.5], [.73, 7.4], [.788, 8.8], [.861, 9.7], [1, 9.7]];
  const outline = t => {
    let i = 1;
    while (i < OUTLINE.length - 1 && OUTLINE[i][0] < t) i++;
    const [a, p] = OUTLINE[i - 1], [b, q] = OUTLINE[i], round = Math.max(0, (t - .93) / .07);
    return (p + (q - p) * Math.max(0, Math.min(1, (t - a) / (b - a)))) * Math.sqrt(Math.max(0, 1 - round * round));
  };
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const drip = { age: .25, long: .9, pull: 0, full: 0, fall: null };
  /* it fills, stretches, lets a drop go and springs back */
  function pour(dt) {
    drip.age += dt / 4.6;
    if (drip.age >= 1) {
      drip.age = 0; drip.pull = -1.5;
      if (land) drip.fall = { y: 0, v: 30 };
    }
    drip.full = smooth((drip.age - .25) / .75);
    const goal = .80 + .20 * smooth(drip.age * 1.05);
    drip.pull += ((goal - drip.long) * 60 - drip.pull * 9) * dt;
    drip.long += drip.pull * dt;
    if (drip.fall) {
      drip.fall.v += 620 * dt; drip.fall.y += drip.fall.v * dt;
      if (land && drip.fall.y > land.gap) { drip.fall = null; document.dispatchEvent(new CustomEvent("honey-drop")); }
    }
  }
  function drawThread(view) {
    const x = land.x, edgeY = bottom(x), y0 = edgeY - 9, whole = land.y - land.gap - y0, size = land.size, list = [];
    const row = (cx, y, w, t, hug) => {
      const pad = 1.2 / unit, far = w + pad, k = far / Math.max(w, .01);
      for (const s of [-1, 1]) { const px = cx + s * far; list.push(px, y + (hug ? (bottom(px) - edgeY) * hug : 0), s * k, t, w); }
    };
    const long = whole * drip.long, sway = Math.sin(clock * .7) * 1.6;
    for (let i = 0; i <= 80; i++) {
      const t = i < 60 ? i / 60 * .93 : .93 + .07 * Math.sin((i - 60) / 20 * Math.PI / 2), low = smooth((t - .35) / .4);
      let w = outline(t) * size;
      w *= 1 + low * (.10 * Math.sin(t * 13 - clock * 3.1) + (drip.full - .55) * .30 * smooth((t - .72) / .12)) - (1 - Math.abs(t - .62) / .3 > 0 ? (1 - Math.abs(t - .62) / .3) * .26 * smooth((drip.age - .8) / .2) : 0);
      row(x + 3 * smooth(t * 2) + sway * t * t, y0 + long * t, Math.max(w, .01), t, (1 - t) * (1 - t));
    }
    const still = list.length / 5;
    if (drip.fall) {
      const tip = land.y - land.gap - 14 * size + drip.fall.y, high = (27 + Math.min(8, drip.fall.v * .02)) * size;
      for (let i = 0; i <= 18; i++) { const t = i / 18; row(x + 3 + sway, tip + high * (t - .5), Math.max(.01, 10.4 * size * Math.sin(Math.PI * Math.pow(t, 1.5)) * (.55 + .45 * t)), .76 + .24 * t, 0); }
    }
    gl.useProgram(thread.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, line);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.uniform4fv(thread.at.view, view); gl.uniform1f(thread.at.time, clock); gl.uniform1f(thread.at.unit, unit);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, still);
    if (drip.fall) gl.drawArrays(gl.TRIANGLE_STRIP, still, list.length / 5 - still);
    gl.disableVertexAttribArray(1);
  }

  function live(dt) {
    clock += dt;
    pour(dt);
    // springs: the road pushes a little all the time and now and then a joint gives a knock
    ride.bump -= dt;
    if (ride.bump < 0) { ride.bump = rand(1.1, 3.4); ride.v += rand(7, 15); ride.nv += rand(-.02, .024); }
    ride.v += (-ride.y * 130 - ride.v * 5.2 + noise(clock * 5.1) * 70) * dt; ride.y += ride.v * dt;
    ride.nv += (-ride.nod * 95 - ride.nv * 5 + noise(clock * 2.3 + 9) * .16) * dt; ride.nod += ride.nv * dt;
    // evening light passes over the side of the truck, at uneven distances like the trees beside the road
    gleam.x -= dt * 250;
    if (gleam.x < 900 && (gleam.wait -= dt) < 0) { gleam.x = 1330; gleam.wait = rand(.2, 1.9); gleam.power = rand(.55, 1.1); }
    for (const f of floats) { f.age += dt / f.life; if (f.age > 1) f.age = 0; }
    for (const d of drops) {
      if (d.r) {
        d.v += 62 * dt; d.y += d.v * dt; d.x += d.vx * dt;
        if (d.v > 0 && d.y > top(d.x) + d.r) { d.r = 0; d.wait = rand(1.2, 5); }
      } else if ((d.wait -= dt) < 0) {
        const x = Math.random() < .5 ? rand(120, 330) : rand(1330, 1560);
        Object.assign(d, { x, y: top(x) + 5, v: -rand(52, 74), vx: rand(14, 34), r: rand(3, 6.5) });
      }
    }
  }

  function draw() {
    if (!ready) return;
    const view = [W / unit, H / unit, fromX, 0];
    gl.viewport(0, 0, W, H);
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    const floor = Math.round(HIGH * unit);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, H - floor, W, floor);
    gl.useProgram(paint.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, sheet);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4fv(paint.at.view, view);
    gl.uniform1f(paint.at.time, clock);
    const forward = Math.sin(clock * .43) * 6 + Math.sin(clock * .91 + 1) * 2.5;
    gl.uniform4f(paint.at.ride, forward, ride.y, ride.nod, 0);
    gl.uniform4f(paint.at.lamp, .62 + .16 * noise(clock * .9) + Math.max(0, ride.v) * .006, .8 + .12 * noise(clock * 3.1), gleam.x, gleam.power);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);

    for (let i = 0; i <= COLUMNS; i++) {
      const x = fromX - 4 + (view[0] + 8) * i / COLUMNS, a = top(x), b = Math.max(a + 14, bottom(x));
      mesh.set([x, a - 34, a, b, x, GLOW + 2, a, b], i * 8);
    }
    gl.enable(gl.BLEND);
    gl.useProgram(honey.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, strip);
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.uniform4fv(honey.at.view, view);
    gl.uniform1f(honey.at.time, clock);
    gl.uniform1f(honey.at.unit, unit);
    gl.uniform1f(honey.at.middle, land ? land.x : fromX + view[0] / 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
    if (land) drawThread(view);

    const list = [];
    for (const f of floats) {
      const s = Math.sin(Math.PI * f.age);
      list.push(f.x + (f.age - .5) * 34 + Math.sin(clock * .8 + f.sway) * 2.5, f.y - (f.age - .5) * 26 + Math.sin(clock * 1.1 + f.sway) * 1.5, f.r * (.72 + .28 * s), Math.min(1, s * 2.2));
    }
    for (const d of drops) if (d.r) list.push(d.x, d.y, d.r, 1);
    gl.useProgram(bubbles.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, dots);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.uniform4fv(bubbles.at.view, view);
    gl.uniform1f(bubbles.at.unit, unit);
    gl.drawArrays(gl.POINTS, 0, list.length / 4);
  }

  /* only the part of the picture that is on the screen is drawn */
  function fit() {
    const u = scene.offsetWidth / WIDE, w = stage.clientWidth, box = stage.getBoundingClientRect();
    if (!u || !gl) return;
    fromX = -scene.offsetLeft / u;
    // the footer decides where the drops land: on top of the walnut
    const n = nuts && nuts.getBoundingClientRect(), zero = scene.getBoundingClientRect().top;
    const size = w / u > 1500 ? 1 : 1.1;
    land = n && n.width ? { x: fromX + (n.left + n.width * .515 - box.left) / u, y: (n.top + n.height * .225 - zero) / u, gap: 26 * size, size } : null;
    deep = land ? Math.max(GLOW, land.y + 30) : GLOW;
    const h = deep * u;
    canvas.style.left = `${-scene.offsetLeft}px`; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    const dpr = Math.min(devicePixelRatio || 1, 1.75, 2400 / w) * quality;
    W = canvas.width = Math.round(w * dpr); H = canvas.height = Math.round(h * dpr);
    unit = u * W / w;
    draw();
  }
  function run(now) {
    frame = requestAnimationFrame(run);
    const passed = last ? now - last : 16;
    last = now;
    // a device that cannot keep up gets a smaller drawing, not a jerky one
    slow = slow * .96 + (passed > 24 && passed < 400 ? .04 : 0);
    if (slow > .6 && quality > .5) { quality *= .8; slow = 0; fit(); }
    live(Math.min(.04, passed / 1000));
    draw();
  }
  function decide() {
    const go = seen && !calm.matches && !document.hidden;
    if (!calm.matches && seen) section.classList.add("is-running");
    section.classList.toggle("is-held", !go);
    cancelAnimationFrame(frame); frame = 0; last = 0;
    if (go && ready) frame = requestAnimationFrame(run);
  }

  function picture(name) {
    return new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = window.DELIVERY_SCENE[name]; });
  }
  async function start() {
    const DATA = window.DELIVERY_SCENE;
    gl = DATA && canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return;
    upper = edge(DATA.top); lower = edge(DATA.bottom);
    paint = build(SCENE_VERTEX, SCENE_PIXEL, ["view", "time", "ride", "lamp", "plate", "truck", "mask"]);
    honey = build(HONEY_VERTEX, HONEY_PIXEL, ["view", "time", "unit", "middle", "skin"]);
    thread = build(THREAD_VERTEX, THREAD_PIXEL, ["view", "time", "unit", "drip"]);
    bubbles = build(DOT_VERTEX, DOT_PIXEL, ["view", "unit"]);
    if (!paint || !honey || !bubbles || !thread) return;
    const names = ["plate", "truck", "mask", "skin", "drip"], images = await Promise.all(names.map(picture));
    images.forEach((image, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      const kind = names[i] === "truck" ? gl.RGBA : gl.RGB;
      gl.texImage2D(gl.TEXTURE_2D, 0, kind, kind, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    });
    gl.useProgram(paint.program); ["plate", "truck", "mask"].forEach((n, i) => gl.uniform1i(paint.at[n], i));
    gl.useProgram(honey.program); gl.uniform1i(honey.at.skin, 3);
    gl.useProgram(thread.program); gl.uniform1i(thread.at.drip, 4);
    sheet = gl.createBuffer(); strip = gl.createBuffer(); dots = gl.createBuffer(); line = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sheet);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ready = true;
    for (let i = 0; i < 120; i++) live(.016);
    fit();
    section.classList.add("is-live");
    const watch = new ResizeObserver(fit);
    watch.observe(stage); if (nuts) watch.observe(nuts);
    decide();
  }
  canvas.addEventListener("webglcontextlost", () => { ready = false; section.classList.remove("is-live"); decide(); });


  function ask() {
    if (asked || calm.matches) return;
    asked = true;
    const s = document.createElement("script");
    s.src = "assets/js/delivery-scene.js";
    s.onload = () => start().catch(() => { ready = false; });
    document.head.append(s);
  }
  let close = false;
  new IntersectionObserver(([e]) => { close = e.isIntersecting; if (close) ask(); }, { rootMargin: "900px 0px" }).observe(section);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; decide(); }).observe(canvas);
  document.addEventListener("visibilitychange", decide);
  calm.addEventListener("change", () => {
    if (calm.matches) section.classList.remove("is-live", "is-running");
    else { if (close) ask(); if (ready) section.classList.add("is-live"); }
    decide();
  });
})();
