/* Bot3D: the three bots drawn as live 3D figures (the office: "toon", New York: "real"). Everything else keeps the 2D drawing of art.js.
   rig.js calls G.Bot3D.draw(c, kind, pose, look, rig) for every bot every frame; true = drawn, false = draw the 2D bot instead.
   One shared WebGL canvas: each call renders one bot into it and copies it at once into the rig's own 2D canvas.
   The model is built in code (no files): a lathed body per kind, capsule limbs, a bevelled blade per kind, scarf / headphones / propeller cap / crown,
   and the face painted with the 2D face paths on a small texture that is projected onto the front of the body.
   Space: bot units, x right, y DOWN (as in art.js), z toward the viewer. The sword turns in the screen plane around the same pivot as in 2D,
   so G.Art.tip() still gives the blade's place. */
(function (G) {
  "use strict";
  const SIZE = 540, DEG = Math.PI / 180, ZS = 17, D = 0.72, TOP = [-51, -49, -46];
  const P2 = (d) => new Path2D(d);
  let FACE = null;
  const facePaths = () => FACE || (FACE = {
    brows: P2("M-11 -44L-2 -39M15 -44L6 -39"), teeth: P2("M-1.5 -26V-19M2 -26V-19M5.5 -26V-19"),
    happyEyes: P2("M-10 -32Q-5.5 -39 -1 -32M4 -32Q8.5 -39 13 -32"), happyMouth: P2("M-4 -26H8Q7 -18 2 -18T-4 -26Z"),
    sadBrows: P2("M-11 -40L-3 -43M14 -40L6 -43"), sadMouth: P2("M-3 -22Q2 -27 7 -22"), calmMouth: P2("M-2 -24Q2 -21 6 -24"),
    tear: P2("M13 -28Q16 -23 13 -22T13 -28Z"), koEyes: P2("M-8.5 -37L-1.5 -29M-1.5 -37L-8.5 -29M4.5 -37L11.5 -29M11.5 -37L4.5 -29"),
    koMouth: P2("M-4 -21Q-1.5 -24.5 1 -21.5T6 -21.5T10 -22.5"), tongue: P2("M-2 -23Q-8 -25 -13 -23.5Q-17 -21.5 -14.5 -18.5Q-10 -16.5 -1 -19Z"),
    worryBrows: P2("M-11 -41L-3 -44M14 -41L6 -44"), blink: P2("M-10 -33H0M3 -33H13"),
  });

  // ---------------------------------------------------------------- meshes (built once)
  const V = [], MESH = {};
  function grid(nu, nv, f) { const o = [], P = []; for (let i = 0; i <= nu; i++) { P.push([]); for (let j = 0; j <= nv; j++) P[i].push(f(i / nu, j / nv)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) o.push(P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j], P[i + 1][j + 1], P[i][j + 1]); return o; }
  /* tris: vertices [x,y,z,w, hx,hy,hz] (h: which way is out). mode: "exact" (h is the normal) | "smooth" | "flat" (flat light, smooth outline) */
  function add(name, tris, mode) {
    const first = V.length / 10, acc = {}, list = [], key = (v) => Math.round(v[0] * 400) + "," + Math.round(v[1] * 400) + "," + Math.round(v[2] * 400) + "," + v[3];
    for (let i = 0; i < tris.length; i += 3) {
      let a = tris[i], b = tris[i + 1], c = tris[i + 2]; const ay = a[1] + a[3] * 2, by = b[1] + b[3] * 2, cy = c[1] + c[3] * 2;
      let nx = (by - ay) * (c[2] - a[2]) - (b[2] - a[2]) * (cy - ay), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (cy - ay) - (by - ay) * (c[0] - a[0]);
      const L = Math.hypot(nx, ny, nz); if (L < 1e-7) continue;
      if (nx * (a[4] + b[4] + c[4]) + ny * (a[5] + b[5] + c[5]) + nz * (a[6] + b[6] + c[6]) < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
      list.push([a, b, c, nx / L, ny / L, nz / L]);
      if (mode !== "exact") for (const v of [a, b, c]) { const k = key(v), s = acc[k] || (acc[k] = [0, 0, 0]); s[0] += nx; s[1] += ny; s[2] += nz; }
    }
    for (const t of list) for (let k = 0; k < 3; k++) {
      const v = t[k]; let sx, sy, sz; if (mode === "exact") { sx = v[4]; sy = v[5]; sz = v[6]; } else { const s = acc[key(v)]; sx = s[0]; sy = s[1]; sz = s[2]; }
      const L = Math.hypot(sx, sy, sz) || 1; sx /= L; sy /= L; sz /= L;
      if (mode === "flat") V.push(v[0], v[1], v[2], v[3], t[3], t[4], t[5], sx, sy, sz); else V.push(v[0], v[1], v[2], v[3], sx, sy, sz, sx, sy, sz);
    }
    MESH[name] = [first, V.length / 10 - first];
  }
  // a path as a dense list of points; segs: ["L",x,y] | ["Q",cx,cy,x,y] | ["C",c1x,c1y,c2x,c2y,x,y]
  function dense(x, y, segs) { const o = [[x, y]]; for (const s of segs) { const n = s[0] === "L" ? 1 : 14; for (let i = 1; i <= n; i++) { const t = i / n, m = 1 - t; if (s[0] === "L") o.push([s[1], s[2]]); else if (s[0] === "Q") o.push([m * m * x + 2 * m * t * s[1] + t * t * s[3], m * m * y + 2 * m * t * s[2] + t * t * s[4]]); else o.push([m * m * m * x + 3 * m * m * t * s[1] + 3 * m * t * t * s[3] + t * t * t * s[5], m * m * m * y + 3 * m * m * t * s[2] + 3 * m * t * t * s[4] + t * t * t * s[6]]); } x = s[s.length - 2]; y = s[s.length - 1]; } return o; }
  function resample(p, n) { const len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const T = len[len.length - 1], o = []; let k = 1; for (let i = 0; i <= n; i++) { const d = T * i / n; while (k < p.length - 1 && len[k] < d) k++; const f = len[k] === len[k - 1] ? 0 : (d - len[k - 1]) / (len[k] - len[k - 1]); o.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * f, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * f]); } return o; }
  const se = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  // a flat thing with bevelled edges between an upper line T and a lower line B (blades, the scarf's tail)
  function strip(T, B, th, ridge, capEnd) {
    const n = T.length - 1, o = [], sec = (i, s) => { const t = T[i], b = B[i], mx = (t[0] + b[0]) / 2, my = (t[1] + b[1]) / 2, dx = t[0] - mx, dy = t[1] - my; return [[t[0], t[1], 0, 0, dx, dy, s * 0.6], [mx + dx * 0.55, my + dy * 0.55, s * th, 0, dx * 0.4, dy * 0.4, s], [mx, my, s * th * ridge, 0, 0, 0, s], [mx - dx * 0.55, my - dy * 0.55, s * th, 0, -dx * 0.4, -dy * 0.4, s], [b[0], b[1], 0, 0, -dx, -dy, s * 0.6]]; };
    for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = sec(i, s), b = sec(i + 1, s); for (let k = 0; k < 4; k++) o.push(a[k], b[k], b[k + 1], a[k], b[k + 1], a[k + 1]); }
    const cap = (i, j) => { const f = sec(i, 1), bk = sec(i, -1), m = [(T[i][0] + B[i][0]) / 2, (T[i][1] + B[i][1]) / 2], m2 = [(T[j][0] + B[j][0]) / 2, (T[j][1] + B[j][1]) / 2], h = [m[0] - m2[0], m[1] - m2[1], 0], ring = [f[0], f[1], f[2], f[3], f[4], bk[3], bk[2], bk[1]], c = [m[0], m[1], 0, 0, h[0], h[1], 0]; for (let k = 0; k < ring.length; k++) { const a = ring[k].slice(0, 4).concat(h), b = ring[(k + 1) % ring.length].slice(0, 4).concat(h); o.push(c, a, b); } };
    cap(0, 1); if (capEnd) cap(n, n - 1); return o;
  }
  function buildMeshes() {
    const TAU = Math.PI * 2;
    add("sphere", grid(16, 10, (u, v) => { const a = u * TAU, b = v * Math.PI, x = Math.sin(b) * Math.cos(a), y = -Math.cos(b), z = Math.sin(b) * Math.sin(a); return [x, y, z, 0, x, y, z]; }), "exact");
    add("capsule", grid(12, 10, (u, v) => { const a = u * TAU, b = v * Math.PI, x = Math.sin(b) * Math.cos(a), y = -Math.cos(b), z = Math.sin(b) * Math.sin(a); return [x, y, z, v > 0.5 ? 1 : 0, x, y, z]; }), "exact");
    add("rbox", grid(20, 12, (u, v) => { const a = u * TAU, b = v * Math.PI, x = se(Math.sin(b), 0.5) * se(Math.cos(a), 0.5), y = -se(Math.cos(b), 0.5), z = se(Math.sin(b), 0.5) * se(Math.sin(a), 0.5); return [x, y, z, 0, x * x * x, y * y * y, z * z * z]; }), "smooth");
    // bodies: the 2D outline of each kind turned into a solid
    const prof = [
      dense(0, -51, [["C", 10, -51, 17, -44, 17, -30], ["C", 17, -18, 10, -12, 0, -12]]),
      dense(0, -49, [["L", 9, -49], ["Q", 18, -49, 18, -40], ["L", 18, -22], ["Q", 18, -12, 8, -12], ["L", 0, -12]]),
      dense(0, -46, [["L", 5, -46], ["Q", 21, -46, 21, -29], ["Q", 21, -12, 5, -12], ["L", 0, -12]])], ex = [1, 0.62, 0.9];
    prof.forEach((p, k) => { const r = resample(p, 26); add("body" + k, grid(26, 32, (u, v) => { const q = r[Math.round(u * 26)], a = v * TAU, x = q[0] * se(Math.cos(a), ex[k]), z = q[0] * D * se(Math.sin(a), ex[k]); return [x, q[1], z, 0, x, (q[1] + 31) * 0.7, z / D]; }), "smooth"); });
    // blades (BLADES of art.js): straight sword, curved sabre, broad cleaver
    const bl = [
      [dense(17, -3, [["L", 58, -3], ["L", 66, 0]]), dense(17, 3, [["L", 58, 3], ["L", 66, 0]])],
      [dense(17, -2.5, [["Q", 44, -4, 67, -13]]), dense(17, 3.5, [["Q", 50, 5, 67, -13]])],
      [dense(17, -3, [["L", 50, -7], ["Q", 62, -7, 65, -1]]), dense(17, 3, [["L", 46, 6], ["Q", 58, 7, 65, -1]])]];
    bl.forEach((b, k) => add("blade" + k, strip(resample(b[0], 18), resample(b[1], 18), 0.9, 1.7, false), "flat"));
    add("tail", strip(resample(dense(-13, -19, [["Q", -24, -24, -31, -17], ["L", -27.5, -15.5]]), 10), resample(dense(-12, -15, [["Q", -20, -9, -29, -10], ["L", -27.5, -15.5]]), 10), 0.9, 1.2, false), "flat");
    // Claude's scarf: a loose ring that sags in front
    add("scarf", grid(28, 8, (u, v) => { const a = u * TAU, b = v * TAU, cx = Math.cos(a), sz = Math.sin(a), sag = Math.pow(Math.max(0, sz), 1.5), R = 1 - sag * 0.22, y = -18.5 + sag * 6.5, rx = Math.cos(b), ry = Math.sin(b); return [cx * (15 * R + rx * 1.5), y + ry * 3, sz * (11.5 * R + rx * 1.5), 0, cx * rx, ry * 0.5, sz * rx]; }), "smooth");
    // Grok's headphone band
    { const c = resample(dense(-18, -33, [["C", -20, -58, 20, -58, 18, -33]]), 14); add("band", grid(14, 8, (u, v) => { const i = Math.round(u * 14), p = c[i], q = c[Math.min(14, i + 1)], o = c[Math.max(0, i - 1)], tx = q[0] - o[0], ty = q[1] - o[1], L = Math.hypot(tx, ty), nx = -ty / L, ny = tx / L, a = v * TAU, ca = Math.cos(a), sa = Math.sin(a); return [p[0] + nx * ca * 1.7, p[1] + ny * ca * 1.7, sa * 2.4, 0, nx * ca, ny * ca, sa]; }), "smooth"); }
    // crown: a ring with five points
    { const o = [], oi = [], N = 40, pt = (i, r, top) => { const a = i / N * TAU, tri = Math.abs(((i / N * 5) % 1) - 0.5) * 2, h = top ? 4 + 9 * (1 - tri) : 0; return [Math.cos(a) * 10 * r, -h, Math.sin(a) * 8.4 * r, 0]; };
      for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, ha = [Math.cos(a), 0, Math.sin(a)], hb = [Math.cos(b), 0, Math.sin(b)], q = (p1, p2, p3, p4, h1, h2) => { o.push(p1.concat(h1), p2.concat(h2), p3.concat(h2), p1.concat(h1), p3.concat(h2), p4.concat(h1)); };
        q(pt(i, 1, 0), pt(i + 1, 1, 0), pt(i + 1, 1, 1), pt(i, 1, 1), ha, hb); { const h1 = ha.map((v) => -v), h2 = hb.map((v) => -v), p1 = pt(i, 0.84, 0), p2 = pt(i + 1, 0.84, 0), p3 = pt(i + 1, 0.84, 1), p4 = pt(i, 0.84, 1); oi.push(p1.concat(h1), p2.concat(h2), p3.concat(h2), p1.concat(h1), p3.concat(h2), p4.concat(h1)); } q(pt(i, 1, 1), pt(i + 1, 1, 1), pt(i + 1, 0.84, 1), pt(i, 0.84, 1), [0, -1, 0], [0, -1, 0]); q(pt(i, 1, 0), pt(i + 1, 1, 0), pt(i + 1, 0.84, 0), pt(i, 0.84, 0), [0, 1, 0], [0, 1, 0]); }
      add("crown", o, "flat"); add("crownIn", oi, "flat"); }
    add("quad", [[-1, -1, 0, 0, 0, 0, 1], [1, -1, 0, 0, 0, 0, 1], [1, 1, 0, 0, 0, 0, 1], [-1, -1, 0, 0, 0, 0, 1], [1, 1, 0, 0, 0, 0, 1], [-1, 1, 0, 0, 0, 0, 1]], "exact");
  }

  // ---------------------------------------------------------------- shaders
  const VS = `attribute vec4 aPos; attribute vec3 aNor; attribute vec3 aSm; uniform mat4 uM; uniform mat3 uN; uniform float uRad; uniform float uLen; uniform float uOut;
  varying vec3 vN; varying vec3 vP; varying vec3 vL; varying float vFz;
  void main(){ vec3 l = aPos.xyz * uRad + vec3(0.0, aPos.w * uLen, 0.0); vec4 w = uM * vec4(l, 1.0); vec3 n = normalize(uN * aNor);
    if (uOut > 0.0) w.xyz += normalize(uN * aSm) * uOut;
    vN = vec3(n.x, -n.y, n.z); vP = w.xyz; vL = l; vFz = aNor.z;
    gl_Position = vec4(w.x / 90.0, -(w.y + 35.0) / 90.0, -w.z / 300.0, 1.0); }`;
  const FS = `precision mediump float; varying vec3 vN; varying vec3 vP; varying vec3 vL; varying float vFz;
  uniform int uMode; uniform vec3 uCol; uniform vec3 uGlowCol; uniform vec3 uBC; uniform vec4 uPar; uniform float uStreak; uniform float uAo; uniform float uFlip; uniform sampler2D uTex;
  void main(){
    if (uMode == 2) { gl_FragColor = vec4(0.09, 0.125, 0.227, 1.0); return; }
    if (uMode == 3) { gl_FragColor = vec4(uCol, 1.0); return; }
    if (uMode == 4) { float a = max(0.0, 1.0 - length(vL.xy)); a = a * a * uPar.w; gl_FragColor = vec4(uGlowCol * a, a * 0.5); return; }
    vec3 n = normalize(vN); vec3 col = uCol; float fa = 0.0;
    if (uPar.z > 0.5) { vec4 t = texture2D(uTex, vec2((vL.x + 32.0) / 64.0, (vL.y + 70.0) / 64.0)); float m = smoothstep(0.05, 0.3, vFz); fa = t.a * m; col = col * (1.0 - fa) + t.rgb * m; }
    vec3 c;
    if (uMode == 0) {
      vec3 key = normalize(vec3(-0.4 * uFlip, 0.75, 0.55)); float d = dot(n, key), l = d * 0.5 + 0.5, b = floor(l * 3.0 + 0.35) / 3.0;
      c = col * mix(0.64, 1.05, clamp(b, 0.0, 1.0)); c = mix(c, col, fa * 0.75); c += step(0.93, l) * 0.08 * (1.0 - fa);
      vec3 h = normalize(key + vec3(0.0, 0.0, 1.0)); c = mix(c, vec3(1.0), step(0.988, dot(n, h)) * uPar.x * (1.0 - fa));
      float rim = step(0.62, dot(n, normalize(vec3(0.85 * uFlip, 0.25, -0.3)))); c = mix(c, vec3(1.0, 0.98, 0.9), rim * 0.26);
      if (uPar.y > 0.5) c = mix(c, vec3(1.0), step(0.9, sin(vL.x * 0.16 + vL.y * 0.5 - uStreak * 6.0)) * 0.7);
    } else {
      vec3 key = normalize(vec3(-0.6 * uFlip, 0.45, 0.6)), keyCol = vec3(1.0, 0.74, 0.5), fill = vec3(0.44, 0.40, 0.46) + vec3(0.08, 0.12, 0.2) * max(n.y, 0.0);
      float d = dot(n, key), wrap = clamp((d + 0.45) / 1.45, 0.0, 1.0);
      float ao = 1.0;
      if (uAo < 0.5) ao = mix(0.62, 1.0, smoothstep(-12.0, -25.0, vL.y)) * (0.86 + 0.14 * n.y);
      else if (uAo < 1.5) ao = mix(0.45, 1.0, smoothstep(0.8, 1.5, length(vP - uBC) / 19.0)) * (0.86 + 0.14 * n.y);
      if (uPar.z > 0.5) col *= mix(1.1, 0.88, clamp((vL.y + 51.0) / 40.0, 0.0, 1.0));
      vec3 h = normalize(key + vec3(0.0, 0.0, 1.0)); float nh = max(dot(n, h), 0.0), sp = (pow(nh, 46.0) * 0.5 + pow(nh, 9.0) * 0.07) * uPar.x;
      float fr = pow(1.0 - max(n.z, 0.0), 2.6), back = max(dot(n, normalize(vec3(0.8 * uFlip, 0.3, -0.5))) + 0.25, 0.0);
      c = col * (fill * ao + keyCol * 1.12 * wrap * mix(wrap, 1.0, 0.35) * mix(1.0, ao, 0.6)) + keyCol * sp * ao + vec3(1.0, 0.6, 0.28) * fr * back * 0.85 + vec3(0.25, 0.32, 0.45) * fr * 0.12;
      if (uPar.y > 0.5) {
        vec3 r = reflect(vec3(0.0, 0.0, -1.0), n); vec3 env = mix(vec3(0.34, 0.25, 0.22), vec3(0.72, 0.78, 0.9), smoothstep(-0.3, 0.5, r.y));
        float sx = vL.x * 0.022 + vL.y * 0.07 - uStreak, st = exp(-sx * sx * 36.0), br = 0.97 + 0.03 * sin(vL.x * 5.0);
        c = uCol * env * 0.82 * br + keyCol * st * 0.95 + keyCol * pow(nh, 60.0) * 0.7 + vec3(1.0, 0.6, 0.28) * fr * back * 0.5;
      }
    }
    c += uGlowCol * uPar.w * (0.3 + 0.7 * pow(1.0 - max(n.z, 0.0), 2.0));
    gl_FragColor = vec4(c, 1.0); }`;

  // ---------------------------------------------------------------- matrices (no allocations while drawing)
  const m = new Float32Array(16), stack = new Float32Array(16 * 10), n9 = new Float32Array(9), saved = new Float32Array(16); let sp = 0;
  const ident = () => { m.fill(0); m[0] = m[5] = m[10] = m[15] = 1; sp = 0; };
  const push = () => { stack.set(m, sp); sp += 16; }, pop = () => { sp -= 16; for (let i = 0; i < 16; i++) m[i] = stack[sp + i]; };
  const tr = (x, y, z) => { m[12] += m[0] * x + m[4] * y + m[8] * z; m[13] += m[1] * x + m[5] * y + m[9] * z; m[14] += m[2] * x + m[6] * y + m[10] * z; };
  const sc = (x, y, z) => { for (let i = 0; i < 3; i++) { m[i] *= x; m[4 + i] *= y; m[8 + i] *= z; } };
  const rot = (a, p, q) => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const u = m[p + i], v = m[q + i]; m[p + i] = u * c + v * s; m[q + i] = -u * s + v * c; } };
  const rz = (a) => rot(a, 0, 4), rx = (a) => rot(a, 4, 8), ry = (a) => rot(a, 8, 0);

  // ---------------------------------------------------------------- WebGL
  let cv = null, gl = null, U = null, dead = false, lost = false, pass = 1, toon = true, texList = [], faceCv = null, faceC = null, buf = null;
  const texMap = new Map(), colors = {};
  function rgb(css) { let c = colors[css]; if (!c) { const n = G.hex(css); c = colors[css] = new Float32Array([(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]); } return c; }
  function init() {
    if (!cv) {
      cv = document.createElement("canvas"); cv.width = cv.height = SIZE;
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; }); cv.addEventListener("webglcontextrestored", () => { lost = false; texMap.clear(); texList = []; setup(); });
      gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, depth: true }); if (!gl) { dead = true; return false; }
      buildMeshes(); buf = new Float32Array(V);
    }
    return setup();
  }
  function setup() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("bot3d shader", gl.getShaderInfoLog(s)); dead = true; } return s; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, "aPos"); gl.linkProgram(pr); if (dead || !gl.getProgramParameter(pr, gl.LINK_STATUS)) { dead = true; return false; } gl.useProgram(pr);
    U = {}; for (const n of ["uM", "uN", "uRad", "uLen", "uOut", "uMode", "uCol", "uGlowCol", "uBC", "uPar", "uStreak", "uAo", "uFlip", "uTex"]) U[n] = gl.getUniformLocation(pr, n);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    const at = (n, size, off) => { const a = gl.getAttribLocation(pr, n); if (a < 0) return; gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 40, off); }; at("aPos", 4, 0); at("aNor", 3, 16); at("aSm", 3, 28);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.clearColor(0, 0, 0, 0); gl.enable(gl.SCISSOR_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.uniform1i(U.uTex, 0);
    return true;
  }

  // ---------------------------------------------------------------- the face: the 2D face of art.js on a texture, kept per expression
  function faceTex(p, real) {
    const f = p.face, ko = f === "ko", open = !ko && f !== "happy" && !(p.blink > 0.5);
    const key = (real ? "r" : "t") + f + (ko ? (p.tongue ? 1 : 0) : "") + (open ? "o" + Math.round(p.lookX * 4) + "," + Math.round(p.lookY * 4) : (f === "happy" ? "" : "b")) + (f === "oh" || f === "hurt" ? "m" + Math.round(p.mouth * 8) : "") + (f === "talk" ? "k" + Math.round(Math.abs(Math.sin((p.t || 0) * 16)) * 5) : "");
    let e = texMap.get(key); if (e) { e.used = ++faceTex.n; return e.tex; }
    if (!faceCv) { faceCv = document.createElement("canvas"); faceCv.width = faceCv.height = 256; faceC = faceCv.getContext("2d"); }
    const c = faceC, F = facePaths(), INK = G.INK, rr = G.Art.rr, line = (path, w = 2.2, col = INK) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(path); };
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 256, 256); c.setTransform(4, 0, 0, 4, 122, 280);
    const lx = Math.round(p.lookX * 4) / 4 * 1.6, ly = Math.round(p.lookY * 4) / 4 * 1.6, mouth = Math.round(p.mouth * 8) / 8;
    if (ko) { line(F.koEyes, 3); line(F.koMouth, 2.4); if (p.tongue) { c.fillStyle = "#ff7d95"; c.fill(F.tongue); line(F.tongue, 1.4); } }
    else {
      if (f === "happy") line(F.happyEyes);
      else if (p.blink > 0.5) line(F.blink, 2.4);
      else for (const x of [-5, 8]) {
        const big = f === "oh" || f === "hurt" ? 1.18 : 1, R = 5.2 * big, px = x + 1.4 + lx, py = -33 + ly + (f === "sad" ? 1.6 : 0), pr = f === "hurt" ? 1.6 : 2.5;
        if (real) {   // a set-in glossy eye
          c.fillStyle = "rgba(10,14,40,.32)"; c.beginPath(); c.arc(x, -33, R + 1, 0, 7); c.fill();
          const g = c.createRadialGradient(x - 1.2, -34.5, 0.5, x, -33, R); g.addColorStop(0, "#ffffff"); g.addColorStop(0.65, "#f1f3f8"); g.addColorStop(1, "#b9c0d2"); c.fillStyle = g; c.beginPath(); c.arc(x, -33, R, 0, 7); c.fill();
          const g2 = c.createRadialGradient(px, py, 0, px, py, pr + 0.4); g2.addColorStop(0, "#05070f"); g2.addColorStop(0.8, "#17203a"); g2.addColorStop(1, "rgba(23,32,58,0)"); c.fillStyle = g2; c.beginPath(); c.arc(px, py, pr + 0.4, 0, 7); c.fill();
          c.fillStyle = "rgba(255,255,255,.95)"; c.beginPath(); c.arc(px - pr * 0.4, py - pr * 0.42, pr * 0.34, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.arc(x - R * 0.5, -33 - R * 0.5, R * 0.16, 0, 7); c.fill();
        } else {
          c.fillStyle = "#fff"; c.beginPath(); c.arc(x, -33, R, 0, 7); c.fill(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
          c.fillStyle = INK; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(px - pr * 0.38, py - pr * 0.4, pr * 0.3, 0, 7); c.fill();
        }
      }
      if (f === "mad" || f === "block") { line(F.brows, 2.8); c.fillStyle = "#fff"; rr(c, -5, -26, 14, 7, 2.5); c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); line(F.teeth, 1.1); }
      else if (f === "happy") { c.fillStyle = INK; c.fill(F.happyMouth); if (real) { c.fillStyle = "#ff7d95"; c.beginPath(); c.ellipse(2, -20, 3, 1.6, 0, 0, 7); c.fill(); } }
      else if (f === "sad") { line(F.sadBrows, 2); line(F.sadMouth); c.fillStyle = "#7cc4ff"; c.fill(F.tear); }
      else if (f === "oh" || f === "hurt") { line(F.worryBrows, 2); c.fillStyle = INK; c.beginPath(); c.ellipse(2, -22, 3 + mouth * 2, 3.4 + mouth * 3, 0, 0, 7); c.fill(); }
      else if (f === "talk") { c.fillStyle = INK; c.beginPath(); c.ellipse(2, -23, 3.4, 1 + Math.round(Math.abs(Math.sin((p.t || 0) * 16)) * 5) / 5 * 3.2, 0, 0, 7); c.fill(); }
      else line(F.calmMouth);
    }
    if (texMap.size >= 40) { let old = null, ok = null; for (const [k, v] of texMap) if (!old || v.used < old.used) { old = v; ok = k; } texMap.delete(ok); e = old; } else e = { tex: gl.createTexture() };
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, faceCv); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    e.used = ++faceTex.n; texMap.set(key, e); return e.tex;
  }
  faceTex.n = 0;

  // ---------------------------------------------------------------- drawing one part with the matrix of the moment
  let outW = 1;
  /* spec: shine 0..1; kind: 0 body (face on it), 1 limb/accessory, 2 metal blade, 3 plain colour without light; ink: outlined in the toon look */
  function part(name, col, spec, kind, rad, len, glow) {
    const me = MESH[name]; gl.uniformMatrix4fv(U.uM, false, m);
    // normals: the cofactors of the upper 3x3
    n9[0] = m[5] * m[10] - m[6] * m[9]; n9[1] = m[6] * m[8] - m[4] * m[10]; n9[2] = m[4] * m[9] - m[5] * m[8]; n9[3] = m[9] * m[2] - m[10] * m[1]; n9[4] = m[10] * m[0] - m[8] * m[2]; n9[5] = m[8] * m[1] - m[9] * m[0]; n9[6] = m[1] * m[6] - m[2] * m[5]; n9[7] = m[2] * m[4] - m[0] * m[6]; n9[8] = m[0] * m[5] - m[1] * m[4];
    gl.uniformMatrix3fv(U.uN, false, n9); gl.uniform1f(U.uRad, rad || 1); gl.uniform1f(U.uLen, len || 0);
    if (pass === 0) { if (kind === 3) return; gl.drawArrays(gl.TRIANGLES, me[0], me[1]); return; }
    gl.uniform1i(U.uMode, kind === 3 ? 3 : toon ? 0 : 1); gl.uniform3fv(U.uCol, col); gl.uniform4f(U.uPar, spec, kind === 2 ? 1 : 0, kind === 0 ? 1 : 0, glow || 0); gl.uniform1f(U.uAo, kind === 0 ? 0 : kind === 1 ? 1 : 2);
    gl.drawArrays(gl.TRIANGLES, me[0], me[1]);
  }
  const INKC = new Float32Array([0.09, 0.125, 0.227]), STEEL = new Float32Array([0.93, 0.95, 0.985]), SCARF = new Float32Array([0.14, 0.34, 0.79]), CAP = new Float32Array([0.64, 0.29, 0.02]), GOLD = new Float32Array([0.95, 0.72, 0.02]), GOLDIN = new Float32Array([0.62, 0.42, 0.02]), LED = new Float32Array([0.44, 0.82, 1]), SWEAT = new Float32Array([0.66, 0.86, 1]), WHITE = new Float32Array([1, 1, 1]), GRIP = new Float32Array([0.2, 0.17, 0.2]), darkC = new Float32Array(3), glowC = new Float32Array(3), ZERO = new Float32Array(3), bc = new Float32Array(3);
  let haloOn = false;

  function scene(kind, p) {
    const B = G.BOTS[kind], slot = B.slot, col = rgb(p.color || B.color), t = p.t || 0, q = Math.max(0.3, p.q), tuck = p.tuck || 0, real = !toon;
    darkC[0] = col[0] * 0.68; darkC[1] = col[1] * 0.68; darkC[2] = col[2] * 0.68;
    ident(); rz(p.l * DEG); tr(0, -28, 0); rz(p.r * DEG); tr(0, 28, 0); sc(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
    if (pass === 1) { bc[0] = m[4] * -30 + m[12]; bc[1] = m[5] * -30 + m[13]; bc[2] = m[6] * -30 + m[14]; gl.uniform3fv(U.uBC, bc); }
    const yaw = 0.36 + G.clamp(p.l, -30, 30) * 0.006 + Math.sin(t * 1.3) * 0.03;
    // legs: they swing in the screen plane, as the game is seen from the side
    for (let i = 0; i < 2; i++) {
      const a = i ? p.legB : p.legA, len = 11 - tuck * 3; push(); tr(i ? 5 : -7, -14, i ? 3.5 : -3.5); rz((a * 38 - tuck * 55) * DEG);
      part("capsule", INKC, 0.5, 1, 2.1, len); tr(2, len + 0.8, 0); sc(5, 2.7, 3.5); part("sphere", INKC, 0.7, 1); pop();
    }
    // back arm
    push(); tr(-15, -24, 5); rz(p.armB * DEG + 0.661); part("capsule", darkC, 0.5, 1, 2.6, 11.4); tr(0, 11.4, 0); part("sphere", darkC, 0.6, 1, 3.4); pop();
    // body and what sits on it, turned a little toward the camera
    push(); ry(yaw);
    if (pass === 1) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, faceTex(p, real)); }
    part("body" + slot, col, 1, 0);
    if (slot === 0) {
      part("scarf", SCARF, 0.35, 3 - 2 * 1);
      push(); tr(-13, -17, -2); rz(Math.sin(t * 7) * 0.22 + (p.wind || 0)); ry(Math.sin(t * 5.3) * 0.3 - 0.25); tr(13, 17, 0); part("tail", SCARF, 0.35, 1); pop();
    } else if (slot === 1) {
      part("band", INKC, 0.6, 1);
      for (let s = -1; s <= 1; s += 2) { push(); tr(19 * s, -32, 0); sc(4.6, 7, 5.6); part("rbox", INKC, 0.7, 1); pop(); }
      push(); tr(19, -32, 5.6); sc(1, 1, 0.5); part("sphere", LED, 0, 3, 1.7 + Math.sin(t * 9) * 0.5); pop();
      push(); tr(-19, -32, 5.6); sc(1, 1, 0.5); part("sphere", LED, 0, 3, 1.7 + Math.sin(t * 9) * 0.5); pop();
    } else if (p.hat) {
      push(); tr(0, -44.2, 0); sc(10.5, 6.6, 9.6); part("sphere", CAP, 0.5, 1); pop();
      push(); tr(0, -54.5, 0); part("capsule", INKC, 0.5, 1, 1, 4.5); ry(t * (p.spin || 9)); part("sphere", INKC, 0.6, 1, 1.7);
      for (let s = -1; s <= 1; s += 2) { push(); tr(6.5 * s, 0, 0); rx(0.35 * s); sc(6, 0.7, 2.5); part("sphere", INKC, 0.7, 1); pop(); } pop();
    }
    if (p.crown) { push(); tr(0, TOP[slot] + 2.5, 0); part("crown", GOLD, 1, 1); if (pass === 1) part("crownIn", GOLDIN, 0.3, 1); pop(); }
    pop();
    if (p.sweat > 0) for (let i = 0; i < 2; i++) { const a = (t * 1.6 + i * 0.5) % 1; push(); tr(-19 - a * 6, -44 + a * 16 + i * 3, 8); rz(0.4); sc(1.7, 2.7, 1.7); part("sphere", SWEAT, 1, 3 - 2 * (real ? 1 : 0)); pop(); }
    // sword arm: the same pivot and angle as the 2D drawing, in a plane just in front of the body
    push(); tr(15, -24, 0); rz(p.s * DEG);
    push(); tr(0, 0, 3); rz(-Math.PI / 2); rx(Math.atan2(ZS - 3, 13)); part("capsule", col, 0.6, 1, 2.6, Math.hypot(13, ZS - 3)); pop();
    if (p.sword) {
      const k = p.swordScale || 1, glow = Math.max(0, p.swordGlow || 0); push(); tr(13, 0, ZS); sc(k, k, k); tr(-13, 0, 0);
      if (pass === 1) { gl.uniform1f(U.uStreak, 0.95 + Math.sin(p.s * DEG) * 0.45); if (glow > 0) { const g = rgb(p.glowColor && p.glowColor[0] === "#" && p.glowColor.length === 7 ? p.glowColor : "#ffffff"); glowC[0] = g[0]; glowC[1] = g[1]; glowC[2] = g[2]; gl.uniform3fv(U.uGlowCol, glowC); haloOn = true; saved.set(m); } }
      part("blade" + B.blade, STEEL, 1, 2, 1, 0, glow * 0.55);
      if (pass === 1) gl.uniform3fv(U.uGlowCol, ZERO);
      push(); tr(9.5, 0, 0); rz(-Math.PI / 2); part("capsule", GRIP, 0.3, 1, 1.5, 7); pop();
      if (B.blade === 0) { push(); tr(16, 0, 0); sc(2.2, 9, 2.8); part("rbox", col, 0.8, 1); pop(); }
      else if (B.blade === 1) { push(); tr(16, 0, 0); sc(6, 6, 2.6); part("sphere", col, 0.8, 1); pop(); }
      else for (let s = -1; s <= 1; s += 2) { push(); tr(13.6, 0, 0); rz(s > 0 ? -0.42 : Math.PI + 0.45); part("capsule", col, 0.8, 1, 2, 7.6); pop(); }
      pop();
    }
    push(); tr(13, 0, ZS); part("sphere", col, 0.8, 1, 4); pop();
    pop();
  }

  G.Bot3D = {
    /* draws one bot into the rig's canvas context (already in bot units with the feet at the origin). false: not drawn, use the 2D drawing */
    draw(c, kind, pose, look, rig) {
      if (dead || lost || (look !== "toon" && look !== "real") || !G.BOTS[kind]) return false;
      if (!gl && !init()) return false; if (gl.isContextLost()) return false;
      const res = (rig && rig.res) || 3, S = Math.max(48, Math.min(SIZE, Math.ceil(180 * res)));
      toon = look === "toon"; haloOn = false; outW = toon ? (res < 2 ? 1.25 : 1.05) : 0;
      gl.viewport(0, 0, S, S); gl.scissor(0, 0, S, S); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(U.uFlip, rig && rig.facing < 0 ? -1 : 1); gl.uniform3fv(U.uGlowCol, ZERO);
      if (toon) { pass = 0; gl.cullFace(gl.FRONT); gl.uniform1i(U.uMode, 2); gl.uniform1f(U.uOut, outW); scene(kind, pose); }
      pass = 1; gl.cullFace(gl.BACK); gl.uniform1f(U.uOut, 0); scene(kind, pose);
      if (haloOn) {   // the soft light around a glowing blade
        m.set(saved); const g = Math.max(0, pose.swordGlow); gl.uniform3fv(U.uGlowCol, glowC); tr(42, -2, -1); sc(40, 15, 1); gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
        gl.uniformMatrix4fv(U.uM, false, m); gl.uniform1f(U.uRad, 1); gl.uniform1f(U.uLen, 0); gl.uniform1i(U.uMode, 4); gl.uniform4f(U.uPar, 0, 0, 0, Math.min(1.2, g) * 0.8); const me = MESH.quad; gl.drawArrays(gl.TRIANGLES, me[0], me[1]);
        gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE);
      }
      c.drawImage(cv, 0, SIZE - S, S, S, -90, -125, 180, 180);
      return true;
    },
    /* for tests */
    info() { return { ok: !!gl && !dead && !lost, tris: V.length / 30, faces: texMap.size, meshes: Object.keys(MESH).map((k) => k + ":" + MESH[k][1] / 3).join(" ") }; },
  };
})(window.G);
