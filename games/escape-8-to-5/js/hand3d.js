/* The boss's hand as a real 3D hand that is drawn live, so every finger can move: G.Hand3D.
   One small WebGL canvas (shared by the whole game) is drawn each frame and used as a texture.
   Three looks from the same hand: "toon" (flat anime colours with an ink line, the office), "real" (soft light, New York), "pixel" (toon at low resolution).

   const h = G.Hand3D.get();            // the shared hand
   h.look = "toon";                     // or "real" | "pixel"
   h.pose = { curl: [thumb, index, middle, ring, pinky] (0 open .. 1 closed), spread: -1..1, thumbIn: 0..1 };
   h.wristBend = 0;                     // radians: the forearm bends back (+) or forward (-) at the wrist
   h.rot = [rx, ry, rz];                // turn of the whole hand, radians (see ORIENT below for ready-made ones)
   h.render();                          // draw it; h.canvas is 512x512 (pixel look: only the bottom-left 128x128 is used)
   h.arm → { x, y, dx, dy, r }          // after render: where the sleeve leaves the picture (canvas pixels, y down) and its direction and half width
   G.Hand3D.POSES.fist, .open, .point … ready-made poses; G.Hand3D.mix(a, b, t) blends two poses. */
(function (G) {
  "use strict";
  const D = G.HAND_DATA, SIZE = 512, PIX = 128;
  const b64 = (s, T) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
  const POS = b64(D.pos, Float32Array), NOR = b64(D.nor, Float32Array), JN = b64(D.jn, Uint8Array), WT = b64(D.wt, Float32Array), IDX = b64(D.idx, Uint16Array), NV = D.nv, P = D.P, J = {}; D.names.forEach((n, i) => { J[n] = i; });
  const CENTER = [0.031, -0.028, 0.012], SCALE = 1 / 0.2;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // a 3x4 matrix (12 numbers, rows) that turns by `ang` around `axis` through `pivot`
  function turn(axis, ang, pivot) { const [x, y, z] = axis, c = Math.cos(ang), s = Math.sin(ang), t = 1 - c, m = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, 0, t * x * y + s * z, t * y * y + c, t * y * z - s * x, 0, t * x * z - s * y, t * y * z + s * x, t * z * z + c, 0]; m[3] = pivot[0] - (m[0] * pivot[0] + m[1] * pivot[1] + m[2] * pivot[2]); m[7] = pivot[1] - (m[4] * pivot[0] + m[5] * pivot[1] + m[6] * pivot[2]); m[11] = pivot[2] - (m[8] * pivot[0] + m[9] * pivot[1] + m[10] * pivot[2]); return m; }
  function mul(a, b) { const o = new Array(12); for (let r = 0; r < 3; r++) { const a0 = a[r * 4], a1 = a[r * 4 + 1], a2 = a[r * 4 + 2]; o[r * 4] = a0 * b[0] + a1 * b[4] + a2 * b[8]; o[r * 4 + 1] = a0 * b[1] + a1 * b[5] + a2 * b[9]; o[r * 4 + 2] = a0 * b[2] + a1 * b[6] + a2 * b[10]; o[r * 4 + 3] = a0 * b[3] + a1 * b[7] + a2 * b[11] + a[r * 4 + 3]; } return o; }
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], NORMAL = [1, 0, 0];   // the palm's normal in the model
  const FINGERS = ["index", "middle", "ring", "pinky"].map((f) => ["metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal", "tip"].map((x) => J[f + "-finger-" + x]));
  const THUMB = ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"].map((n) => J[n]);
  const FLEX = FINGERS.map((c) => norm(cross(norm(sub(P[c[2]], P[c[1]])), NORMAL)));
  const TDIR = norm(sub(P[THUMB[2]], P[THUMB[1]])), TFLEX = norm(cross(TDIR, [0.75, 0.3, -0.58])), TIN = norm([0.2, -1, 0.1]);
  const SIGN = { flex: 1, thumb: 1, tin: 1, spread: 1 };   // set once by eye, see tools/hand-test

  const POSES = {
    open: { curl: [0, 0, 0, 0, 0], spread: 0.6, thumbIn: 0 },
    flat: { curl: [0.05, 0, 0, 0, 0], spread: 0.05, thumbIn: 0.15 },
    relax: { curl: [0.2, 0.22, 0.28, 0.32, 0.36], spread: 0.25, thumbIn: 0.2 },
    fist: { curl: [0.75, 1, 1, 1, 1], spread: 0, thumbIn: 0.85 },
    point: { curl: [0.8, 0, 1, 1, 1], spread: 0, thumbIn: 0.8 },
    flickA: { curl: [0.7, 1.05, 0.25, 0.2, 0.2], spread: 0.3, thumbIn: 0.75 },
    flickB: { curl: [0.3, -0.12, 0.2, 0.2, 0.25], spread: 0.4, thumbIn: 0.3 },
    claw: { curl: [0.35, 0.5, 0.5, 0.5, 0.5], spread: 0.8, thumbIn: 0.1 },
    grab: { curl: [0.55, 0.8, 0.8, 0.8, 0.8], spread: 0.3, thumbIn: 0.6 },
    walkA: { curl: [0.8, 0.05, 0.5, 1, 1], spread: 0.5, thumbIn: 0.8 },
    walkB: { curl: [0.8, 0.5, 0.05, 1, 1], spread: 0.5, thumbIn: 0.8 },
    thumbDown: { curl: [-0.1, 1, 1, 1, 1], spread: 0, thumbIn: -0.3 },
    two: { curl: [0.8, 0, 0, 1, 1], spread: 0.7, thumbIn: 0.8 },
    limp: { curl: [0.3, 0.4, 0.45, 0.5, 0.55], spread: 0.1, thumbIn: 0.3 },
  };
  const mix = (a, b, t) => ({ curl: a.curl.map((v, i) => v + (b.curl[i] - v) * t), spread: a.spread + (b.spread - a.spread) * t, thumbIn: a.thumbIn + (b.thumbIn - a.thumbIn) * t });

  const VS = `attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; uniform mat4 uM; uniform float uOut; uniform float uZoom; varying vec3 vN; varying vec3 vC; varying vec3 vP;
  void main(){ vec3 p = aPos + aNor * uOut; vec4 w = uM * vec4(p, 1.0); vN = mat3(uM) * aNor; vC = aCol; vP = w.xyz; gl_Position = vec4(w.x * uZoom, w.y * uZoom, -w.z * 0.3, 1.0); }`;
  const FS = `precision mediump float; varying vec3 vN; varying vec3 vC; varying vec3 vP; uniform int uMode; uniform vec3 uInk; uniform vec3 uKey; uniform vec3 uKeyCol; uniform vec3 uFill; uniform float uBands;
  void main(){
    if (uMode == 2) { gl_FragColor = vec4(uInk, 1.0); return; }
    vec3 n = normalize(vN); float d = dot(n, normalize(uKey));
    if (uMode == 0) { float l = d * 0.5 + 0.5; float b = floor(l * uBands + 0.35) / uBands; vec3 c = vC * mix(0.58, 1.06, clamp(b, 0.0, 1.0)); float sp = step(0.93, l) * 0.12; gl_FragColor = vec4(c + sp, 1.0); return; }
    float wrap = clamp((d + 0.45) / 1.45, 0.0, 1.0); vec3 sub = vec3(1.0, 0.35, 0.25) * pow(1.0 - abs(d), 3.0) * 0.22;
    vec3 h = normalize(normalize(uKey) + vec3(0.0, 0.0, 1.0)); float sp = pow(max(dot(n, h), 0.0), 28.0) * 0.22; float rim = pow(1.0 - max(n.z, 0.0), 3.0);
    float ao = 0.82 + 0.18 * n.y;
    vec3 c = vC * (uFill * ao + uKeyCol * wrap * wrap) + vC * sub + uKeyCol * sp + uKeyCol * rim * 0.28 * step(0.0, d + 0.3);
    gl_FragColor = vec4(c, 1.0); }`;

  class Hand {
    constructor() {
      const cv = this.canvas = document.createElement("canvas"); cv.width = cv.height = SIZE;
      const gl = this.gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); this.ok = !!gl; this.look = "toon"; this.pose = mix(POSES.relax, POSES.relax, 0); this.rot = [0, 0, 0]; this.arm = { x: 0, y: 0, dx: 0, dy: -1, r: 40 }; this.skin = [0.96, 0.69, 0.56]; this.sleeve = [0.11, 0.12, 0.2]; this.cuff = [0.96, 0.96, 1];
      // sleeve and cuff: rings around the forearm, in the same model space as the hand (before the turn)
      const ring = 20, rows = [[-0.34, 0.185, 0.125, 1], [-0.36, 0.2, 0.14, 1], [-0.5, 0.205, 0.145, 1], [-0.51, 0.225, 0.165, 2], [-0.75, 0.245, 0.18, 2], [-1.0, 0.255, 0.188, 2]], sp = [], sn = [], sc = [], si = [];
      rows.forEach(([y, rx, rz, kind]) => { for (let i = 0; i < ring; i++) { const a = i / ring * 6.2832; sp.push(Math.cos(a) * rx + 0.02, y, Math.sin(a) * rz - 0.01); sn.push(Math.cos(a) * rz, 0, Math.sin(a) * rx); sc.push(kind); } });
      for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < ring; i++) { const a = r * ring + i, b = r * ring + (i + 1) % ring, c = a + ring, d = b + ring; si.push(a, b, c, b, d, c); }
      this.nS = sp.length / 3; this.total = NV + this.nS; this.posA = new Float32Array(this.total * 3); this.norA = new Float32Array(this.total * 3); this.colA = new Float32Array(this.total * 3); this.sleevePos = sp; this.sleeveNor = sn; this.sleeveKind = sc;
      const idx = new Uint16Array(IDX.length + si.length); idx.set(IDX); for (let i = 0; i < si.length; i++) idx[IDX.length + i] = si[i] + NV; this.nIdx = idx.length;
      if (!gl) return;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }, pr = this.pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      this.u = {}; for (const n of ["uM", "uOut", "uZoom", "uMode", "uInk", "uKey", "uKeyCol", "uFill", "uBands"]) this.u[n] = gl.getUniformLocation(pr, n);
      this.bP = gl.createBuffer(); this.bN = gl.createBuffer(); this.bC = gl.createBuffer(); this.bI = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      this.aP = gl.getAttribLocation(pr, "aPos"); this.aN = gl.getAttribLocation(pr, "aNor"); this.aC = gl.getAttribLocation(pr, "aCol"); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
      this.setColors();
    }
    /* colours: [r,g,b] 0..1 each */
    setColors(skin, sleeve, cuff) { if (skin) this.skin = skin; if (sleeve) this.sleeve = sleeve; if (cuff) this.cuff = cuff; const c = this.colA; for (let i = 0; i < NV; i++) { c[i * 3] = this.skin[0]; c[i * 3 + 1] = this.skin[1]; c[i * 3 + 2] = this.skin[2]; } for (let i = 0; i < this.nS; i++) { const k = this.sleeveKind[i] === 1 ? this.cuff : this.sleeve, o = (NV + i) * 3; c[o] = k[0]; c[o + 1] = k[1]; c[o + 2] = k[2]; } if (this.gl) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.bC); gl.bufferData(gl.ARRAY_BUFFER, c, gl.STATIC_DRAW); } }
    skinning() {
      const p = this.pose, d = new Array(25).fill(ID), DEG = Math.PI / 180;
      FINGERS.forEach((c, f) => { const k = p.curl[f + 1] * SIGN.flex, sprd = (f - 1.5) * p.spread * 9 * DEG * SIGN.spread; let m = mul(turn(NORMAL, sprd, P[c[1]]), turn(FLEX[f], k * 86 * DEG, P[c[1]])); d[c[1]] = m; m = mul(m, turn(FLEX[f], k * 100 * DEG, P[c[2]])); d[c[2]] = m; m = mul(m, turn(FLEX[f], k * 72 * DEG, P[c[3]])); d[c[3]] = m; d[c[4]] = m; });
      { const k = p.curl[0] * SIGN.thumb, t = p.thumbIn * SIGN.tin; let m = mul(turn(TIN, t * 55 * DEG, P[THUMB[0]]), turn(TFLEX, k * 22 * DEG, P[THUMB[0]])); d[THUMB[0]] = m; m = mul(m, turn(TFLEX, k * 48 * DEG, P[THUMB[1]])); d[THUMB[1]] = m; m = mul(m, turn(TFLEX, k * 70 * DEG, P[THUMB[2]])); d[THUMB[2]] = m; d[THUMB[3]] = m; }
      const out = this.posA, on = this.norA;
      for (let i = 0; i < NV; i++) {
        const x = POS[i * 3], y = POS[i * 3 + 1], z = POS[i * 3 + 2], nx = NOR[i * 3], ny = NOR[i * 3 + 1], nz = NOR[i * 3 + 2]; let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
        for (let k = 0; k < 4; k++) { const w = WT[i * 4 + k]; if (w <= 0) continue; const m = d[JN[i * 4 + k]]; px += w * (m[0] * x + m[1] * y + m[2] * z + m[3]); py += w * (m[4] * x + m[5] * y + m[6] * z + m[7]); pz += w * (m[8] * x + m[9] * y + m[10] * z + m[11]); qx += w * (m[0] * nx + m[1] * ny + m[2] * nz); qy += w * (m[4] * nx + m[5] * ny + m[6] * nz); qz += w * (m[8] * nx + m[9] * ny + m[10] * nz); }
        // to the model's own frame: fingers up (+y), palm toward the viewer (+z), thumb to the right (+x)
        out[i * 3] = -(pz - CENTER[2]) * SCALE; out[i * 3 + 1] = -(py - CENTER[1]) * SCALE; out[i * 3 + 2] = -(px - CENTER[0]) * SCALE; on[i * 3] = -qz; on[i * 3 + 1] = -qy; on[i * 3 + 2] = -qx;
      }
      { const wa = this.wristBend || 0, wc = Math.cos(wa), ws = Math.sin(wa), sp = this.sleevePos, sn = this.sleeveNor; for (let i = 0; i < this.nS; i++) { const o = (NV + i) * 3, x = sp[i * 3], y = sp[i * 3 + 1] + 0.36, z = sp[i * 3 + 2] + 0.01, k = Math.min(1, Math.max(0, -y / 0.12)), c = 1 + (wc - 1) * k, sN = ws * k; out[o] = x; out[o + 1] = -0.36 + y * c - z * sN; out[o + 2] = -0.01 + y * sN + z * c; on[o] = sn[i * 3]; on[o + 1] = -sn[i * 3 + 2] * sN; on[o + 2] = sn[i * 3 + 2] * c; } }
    }
    render() {
      const gl = this.gl; if (!gl) return; this.skinning();
      const [rx, ry, rz] = this.rot, cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
      // R = Rz * Ry * Rx (column-major for WebGL)
      const m = new Float32Array([cz * cy, sz * cy, -sy, 0, cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx, 0, cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx, 0, 0, 0, 0, 1]);
      const px = this.look === "pixel", S = px ? PIX : SIZE, zoom = 1 / 1.06;
      gl.viewport(0, 0, S, S); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(this.pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bP); gl.bufferData(gl.ARRAY_BUFFER, this.posA, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(this.aP); gl.vertexAttribPointer(this.aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bN); gl.bufferData(gl.ARRAY_BUFFER, this.norA, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(this.aN); gl.vertexAttribPointer(this.aN, 3, gl.FLOAT, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bC); gl.enableVertexAttribArray(this.aC); gl.vertexAttribPointer(this.aC, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bI);
      gl.uniformMatrix4fv(this.u.uM, false, m); gl.uniform1f(this.u.uZoom, zoom); const real = this.look === "real";
      gl.uniform3fv(this.u.uKey, this.key || (real ? [-0.55, 0.5, 0.65] : [-0.4, 0.75, 0.55])); gl.uniform3fv(this.u.uKeyCol, this.keyCol || [1.0, 0.8, 0.62]); gl.uniform3fv(this.u.uFill, this.fill || [0.34, 0.3, 0.36]); gl.uniform1f(this.u.uBands, px ? 2 : 3);
      if (!real) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1i(this.u.uMode, 2); gl.uniform3fv(this.u.uInk, this.ink || [0.2, 0.09, 0.1]); gl.uniform1f(this.u.uOut, px ? 0.05 : 0.022); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_SHORT, 0); gl.cullFace(gl.BACK); } else gl.disable(gl.CULL_FACE);
      gl.uniform1i(this.u.uMode, real ? 1 : 0); gl.uniform1f(this.u.uOut, 0); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_SHORT, 0);
      // where the sleeve ends on the picture
      const pt = (x, y, z) => [(m[0] * x + m[4] * y + m[8] * z) * zoom, (m[1] * x + m[5] * y + m[9] * z) * zoom], wa = this.wristBend || 0, wc = Math.cos(wa), ws = Math.sin(wa), arm = (y) => { const yy = y + 0.36; return pt(0.02, -0.36 + yy * wc, -0.01 + yy * ws); }, a = arm(-0.75), b = arm(-1.0), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      this.arm = { x: (b[0] * 0.5 + 0.5) * SIZE, y: (0.5 - b[1] * 0.5) * SIZE, dx: (b[0] - a[0]) / L, dy: -(b[1] - a[1]) / L, r: 0.26 * zoom * 0.5 * SIZE, len: L };
    }
  }
  let one = null;
  G.Hand3D = { POSES, mix, SIZE, PIX, SIGN, get() { if (!one) one = new Hand(); return one; },
    /* ready-made turns of the whole hand [rx, ry, rz]. The stage is seen from the side; the arm comes from the top right. */
    ORIENT: {} };
})(window.G);
