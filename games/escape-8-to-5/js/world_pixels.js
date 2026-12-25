/* World 4: THE PIXEL WORLD. Behind the cracked wall everything is an old video game.
   For the first time all three bots fight together: four waves of the boss's office minions, then the last fight with the hand.
   Everything is drawn in code on small canvases that are scaled up without smoothing (no picture files).
   Parts: the backdrop (G.Backdrops.pixels), the minions (Mini), the stage "pixels_waves", the cutscene "pixels_boss_intro",
   the stage "pixels_final" with its own attacks (bullets, falling blocks, bouncing fist, laser grid, helpers) and the finishing show. */
(function (G) {
  "use strict";
  const E = G.ease, lerp = G.lerp, clamp = G.clamp, ramp = G.ramp, rnd = G.rnd;
  const U = 4, SC = 4, FLOOR = 585, INK = "#17203a", INKN = 0x17203a;
  const NEAREST = Phaser.Textures.FilterMode.NEAREST;
  const seeded = (s) => () => { s = s * 16807 % 2147483647; return s / 2147483647; };
  const R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const mix = (a, b, t) => { const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255; return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t); };

  // ------------------------------------------------------------------ small textures
  function canvasTex(scene, key, w, h, draw, smooth) {
    if (scene.textures.exists(key)) return key;
    const t = scene.textures.createCanvas(key, w, h); draw(t.context, w, h); t.refresh(); if (!smooth) t.setFilter(NEAREST); return key;
  }
  /* a row of frames, named 0..n-1 */
  function sheet(scene, key, fw, fh, n, draw) {
    if (scene.textures.exists(key)) return key;
    const t = scene.textures.createCanvas(key, fw * n, fh), c = t.context;
    for (let i = 0; i < n; i++) { c.save(); c.translate(i * fw, 0); draw(c, i); c.restore(); t.add(i, 0, i * fw, 0, fw, fh); }
    t.refresh(); t.setFilter(NEAREST); return key;
  }
  const FONT35 = { 0: ["111", "101", "101", "101", "111"], 4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "111", "001", "111"], 9: ["111", "101", "111", "001", "111"], ":": ["0", "1", "0", "1", "0"], " ": ["0", "0", "0", "0", "0"] };
  function digits(c, str, x, y, col, k = 1) { for (const ch of str) { const g = FONT35[ch]; for (let r = 0; r < 5; r++) for (let q = 0; q < g[r].length; q++) if (g[r][q] === "1") R(c, col, x + q * k, y + r * k, k, k); x += (g[0].length + 1) * k; } }

  // ------------------------------------------------------------------ the sprites of the minions (all look to the left)
  function drawStapler(c, i) {
    const lift = [0, 3, 6][i], RED = "#e8364a", HI = "#ff8a94", DK = "#a81f33", ay = (x) => 10 - Math.round(lift * (19 - x) / 18);
    R(c, INK, 4, 19, 3, 1); R(c, INK, 17, 19, 3, 1);
    R(c, INK, 1, 15, 22, 4); R(c, "#9aa4c2", 2, 16, 20, 2); R(c, "#6a7596", 2, 17, 20, 1);
    if (lift) for (const x of [3, 5, 7]) R(c, "#ffffff", x, 15, 1, 1);
    R(c, INK, 18, 9, 5, 7); R(c, DK, 19, 10, 3, 5);
    for (let x = 1; x <= 19; x++) { const y = ay(x); R(c, INK, x, y - 1, 1, 6); if (x > 1) { R(c, RED, x, y, 1, 4); R(c, HI, x, y, 1, 1); R(c, DK, x, y + 3, 1, 1); } }
    if (lift) { R(c, "#ffffff", 2, ay(2) + 5, 1, 1); R(c, "#ffffff", 4, ay(4) + 5, 1, 1); R(c, "#ffffff", 6, ay(6) + 5, 1, 1); }
    const ey = ay(9); R(c, "#ffffff", 8, ey + 1, 3, 2); R(c, INK, 8, ey + 1, 1, 2); R(c, INK, 8, ey, 4, 1);
  }
  function drawMail(c, i) {
    const wy = [1, 6, 10][i], BL = "#8fdcfb";
    R(c, INK, 0, wy, 5, 6); R(c, BL, 1, wy + 1, 3, 4); R(c, "#ffffff", 1, wy + 1, 3, 1);
    R(c, INK, 19, wy, 5, 6); R(c, BL, 20, wy + 1, 3, 4); R(c, "#ffffff", 20, wy + 1, 3, 1);
    R(c, INK, 4, 4, 16, 12); R(c, "#fff6dd", 5, 5, 14, 10); R(c, "#e6d7ad", 5, 13, 14, 2);
    for (let k = 0; k < 7; k++) { R(c, "#b9a878", 5 + k, 5 + Math.round(k * 0.7), 1, 1); R(c, "#b9a878", 18 - k, 5 + Math.round(k * 0.7), 1, 1); }
    R(c, "#e8364a", 11, 10, 2, 2);
    R(c, INK, 7, 7, 2, 2); R(c, INK, 15, 7, 2, 2); R(c, INK, 6, 6, 3, 1); R(c, INK, 15, 6, 3, 1); R(c, "#ffffff", 7, 7, 1, 1); R(c, "#ffffff", 15, 7, 1, 1);
  }
  function drawMug(c, i) {
    R(c, INK, 6, 19, 3, 1); R(c, INK, 11, 19, 3, 1);
    R(c, INK, 16, 8, 4, 8); R(c, "#f4f7ff", 16, 9, 3, 6); R(c, INK, 16, 10, 2, 4);
    R(c, INK, 3, 4, 14, 15); R(c, "#f4f7ff", 4, 5, 12, 13); R(c, "#cfd8ee", 13, 5, 3, 13);
    R(c, "#6b3b1f", 4, 5, 12, 2); R(c, "#b0744a", i === 1 ? 9 : 5, 5, 4, 1);
    R(c, "#3fa7f5", 4, 15, 12, 2);
    R(c, INK, 5, 9, 2, 2); R(c, INK, 10, 9, 2, 2); R(c, INK, 4, 8, 3, 1); R(c, INK, 10, 8, 3, 1);
    if (i === 2) { R(c, INK, 6, 11, 5, 3); R(c, "#e8364a", 7, 12, 3, 2); } else R(c, INK, 7, 12, 3, 1);
  }
  function drawAlarm(c, i) {
    const ring = i >= 2, sh = ring ? (i === 2 ? -1 : 1) : 0, RED = "#ff4b5a", step = i % 2;
    R(c, INK, 6, 21 + step, 2, 3 - step); R(c, INK, 14, 21 + (1 - step), 2, 2 + step);
    R(c, INK, 4 + sh, 2, 5, 5); R(c, "#ffd23a", 5 + sh, 3, 3, 3); R(c, INK, 13 + sh, 2, 5, 5); R(c, "#ffd23a", 14 + sh, 3, 3, 3); R(c, INK, 10 - sh, 1, 2, 5);
    R(c, INK, 5, 7, 12, 14); R(c, INK, 4, 9, 14, 10); R(c, INK, 3, 11, 16, 6);
    R(c, RED, 6, 8, 10, 12); R(c, RED, 5, 10, 12, 8); R(c, RED, 4, 12, 14, 4);
    R(c, "#ffffff", 7, 10, 8, 9); R(c, "#ffffff", 6, 11, 10, 7);
    R(c, INK, 8, 12, 2, ring ? 3 : 2); R(c, INK, 12, 12, 2, ring ? 3 : 2); if (ring) { R(c, INK, 7, 11, 3, 1); R(c, INK, 12, 11, 3, 1); R(c, INK, 9, 16, 4, 2); R(c, RED, 10, 17, 2, 1); } else R(c, INK, 10, 16, 2, 1);
    if (ring) { R(c, "#ffe27a", 1 + (i === 2 ? 0 : 1), 1, 2, 1); R(c, "#ffe27a", 19 - (i === 2 ? 0 : 1), 1, 2, 1); R(c, "#ffe27a", 0, 5, 2, 1); R(c, "#ffe27a", 20, 5, 2, 1); }
  }
  function drawCopier(c, i) {
    const lift = [0, 5, 5][i];
    R(c, INK, 6, 38, 5, 2); R(c, INK, 33, 38, 5, 2);
    R(c, INK, 2, 12, 40, 27); R(c, "#e3e8f4", 3, 13, 38, 25); R(c, "#b9c2d8", 3, 30, 38, 8); R(c, "#f7f9ff", 3, 13, 38, 1);
    if (lift) { R(c, i === 2 ? "#ffffff" : "#7dff5a", 4, 10, 34, 3); if (i === 2) R(c, "#d8ffd0", 3, 7, 36, 3); }
    for (let x = 2; x <= 41; x++) { const y = 8 - Math.round(lift * (41 - x) / 39); R(c, INK, x, y - 1, 1, 5); if (x > 2 && x < 41) { R(c, "#8d97b5", x, y, 1, 3); R(c, "#b4bdd6", x, y, 1, 1); } }
    R(c, INK, 28, 16, 12, 7); R(c, "#22304f", 29, 17, 10, 5); R(c, "#7dff5a", 30, 18, 2, 2); R(c, i ? "#ff4b5a" : "#7a2030", 34, 18, 2, 2); R(c, "#ffd23a", 37, 18, 1, 2);
    R(c, INK, 9, 16, 5, 5); R(c, "#ffffff", 10, 17, 3, 3); R(c, INK, 10, 18, 2, 2); R(c, INK, 18, 16, 5, 5); R(c, "#ffffff", 19, 17, 3, 3); R(c, INK, 19, 18, 2, 2); R(c, INK, 8, 15, 7, 1); R(c, INK, 17, 15, 7, 1);
    R(c, INK, 3, 25, 16, 4); R(c, "#101728", 4, 26, 14, 2); R(c, "#ffffff", 4, 26, i === 2 ? 14 : 8, 1);
    R(c, INK, 0, 29, 9, 2); R(c, "#ffffff", 0, 28, 8, 1);
  }
  const KINDS = {
    stapler: { key: "px-stapler", fw: 24, fh: 20, n: 3, draw: drawStapler, hp: 34, halfW: 40, h: 60, tele: 0.55, dmg: 7, rest: [0.9, 1.7], speed: 190, cols: [0xe8364a, 0x9aa4c2, 0xffffff], name: "STAPLER" },
    mail: { key: "px-mail", fw: 24, fh: 18, n: 3, draw: drawMail, hp: 26, halfW: 40, h: 60, tele: 0.6, dmg: 8, rest: [1.0, 1.9], speed: 1, fly: 225, cols: [0xfff6dd, 0x8fdcfb, 0xe8364a], name: "E-MAIL" },
    mug: { key: "px-mug", fw: 20, fh: 20, n: 3, draw: drawMug, hp: 58, halfW: 34, h: 76, tele: 0.6, dmg: 10, rest: [1.2, 2.1], speed: 1, cols: [0xf4f7ff, 0x6b3b1f, 0x3fa7f5], name: "COFFEE MUG" },
    alarm: { key: "px-alarm", fw: 22, fh: 24, n: 4, draw: drawAlarm, hp: 32, halfW: 36, h: 90, tele: 1.0, dmg: 14, rest: [9, 9], speed: 125, fuse: 5.2, cols: [0xff4b5a, 0xffd23a, 0xffffff], name: "ALARM CLOCK" },
    copier: { key: "px-copier", fw: 44, fh: 40, n: 3, draw: drawCopier, hp: 300, halfW: 74, h: 150, tele: 0.65, dmg: 10, rest: [1.5, 2.3], speed: 70, heavy: true, cols: [0xe3e8f4, 0x8d97b5, 0x7dff5a, 0xffffff], name: "PHOTOCOPIER" },
  };
  function sprites(scene) {
    for (const k in KINDS) { const K = KINDS[k]; sheet(scene, K.key, K.fw, K.fh, K.n, K.draw); }
    canvasTex(scene, "px-bang", 5, 11, (c) => { R(c, INK, 0, 0, 5, 11); R(c, "#ff3b4a", 1, 1, 3, 6); R(c, "#ff3b4a", 1, 8, 3, 2); R(c, "#ffffff", 1, 1, 1, 2); });
    canvasTex(scene, "px-arrow", 9, 9, (c) => { for (let r = 0; r < 5; r++) { R(c, INK, r, 4 + r, 9 - r * 2, 1); } R(c, INK, 2, 0, 5, 5); for (let r = 0; r < 4; r++) R(c, "#ffe27a", r + 1, 4 + r, 7 - r * 2, 1); R(c, "#ffe27a", 3, 1, 3, 4); });
    canvasTex(scene, "px-coin", 12, 12, (c) => { R(c, INK, 3, 0, 6, 12); R(c, INK, 1, 1, 10, 10); R(c, INK, 0, 3, 12, 6); R(c, "#ffcf3a", 3, 1, 6, 10); R(c, "#ffcf3a", 1, 3, 10, 6); R(c, "#ffcf3a", 2, 2, 8, 8); R(c, "#fff3a0", 3, 3, 6, 6); R(c, "#ffffff", 4, 2, 4, 1); R(c, INK, 6, 3, 1, 4); R(c, INK, 7, 7, 1, 1); R(c, INK, 8, 8, 1, 1); R(c, "#d99a1f", 3, 10, 6, 1); });
    canvasTex(scene, "px-block-a", 16, 16, (c) => { R(c, INK, 0, 0, 16, 16); R(c, "#e8944a", 1, 1, 14, 14); R(c, "#ffc078", 1, 1, 14, 1); R(c, "#a9562a", 1, 7, 14, 1); R(c, "#a9562a", 1, 14, 14, 1); R(c, "#a9562a", 7, 1, 1, 6); R(c, "#a9562a", 3, 8, 1, 6); R(c, "#a9562a", 11, 8, 1, 6); });
    canvasTex(scene, "px-block-b", 16, 16, (c) => { R(c, INK, 0, 0, 16, 16); R(c, "#ffcf3a", 1, 1, 14, 14); R(c, "#fff3a0", 1, 1, 14, 1); R(c, "#fff3a0", 1, 1, 1, 14); R(c, "#d99a1f", 1, 14, 14, 1); R(c, "#d99a1f", 14, 1, 1, 14); for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) R(c, INK, x, y, 1, 1); digits(c, "5", 5, 3, INK, 2); });
    // the falling pieces of the last fight
    const TET = { O: [["XX", "XX"], "#ffd23a"], L: [["X.", "XX"], "#ff8a3c"], J: [[".X", "XX"], "#4f8dff"], T: [[".X.", "XXX"], "#c45cff"], I: [["XXX"], "#35e6ff"] };
    for (const k in TET) { const [rows, col] = TET[k], w = rows[0].length, hh = rows.length; canvasTex(scene, "px-tet-" + k, w * 11, hh * 11, (c) => { rows.forEach((row, r) => { for (let q = 0; q < w; q++) if (row[q] === "X") { const x = q * 11, y = r * 11; R(c, INK, x, y, 11, 11); R(c, col, x + 1, y + 1, 9, 9); R(c, G.shade(col, 0.5), x + 1, y + 1, 9, 2); R(c, G.shade(col, 0.5), x + 1, y + 1, 2, 9); R(c, G.shade(col, -0.35), x + 1, y + 8, 9, 2); R(c, G.shade(col, -0.35), x + 8, y + 1, 2, 9); } }); }); }
    return TET;
  }
  const TETS = { O: [2, 2], L: [2, 2], J: [2, 2], T: [3, 2], I: [3, 1] };

  // ------------------------------------------------------------------ the backdrop
  const PALS = {
    day: { sky: ["#2463d6", "#2f7fe8", "#45a2f4", "#6ac4f8", "#9be0f8", "#cdf2f2", "#fff1c4"], far: ["#86b9ee", "#6fa2e2", "#e2f6ff", "#fff3a0"], ridge: ["#5ad6b2", "#3fba98", "#a6f0d6"], hill: ["#3fcf6e", "#9af58e", "#2aa858"], grass: ["#a4f57e", "#3ecb5c", "#249a4a"], brick: ["#e8944a", "#ffc078", "#8f4a26", "#c9743a"] },
    dusk: { sky: ["#2e2277", "#51309c", "#8c3cab", "#cf4f98", "#fb7572", "#ffa45e", "#ffd67a"], far: ["#8a3f9c", "#73358c", "#ffd67a", "#ff9ac0"], ridge: ["#5d3fa0", "#4c338a", "#8a62c8"], hill: ["#2c8f8a", "#5fd0ae", "#1f6f74"], grass: ["#86e6b6", "#2c9c8c", "#1c6c70"], brick: ["#c85a78", "#f08a92", "#6e2a52", "#a8446a"] },
  };
  function drawSky(c, w, h, cols) {
    const n = cols.length, bh = h / n;
    for (let i = 0; i < n; i++) R(c, cols[i], 0, Math.round(i * bh), w, Math.ceil(bh) + 1);
    for (let i = 1; i < n; i++) { const y = Math.round(i * bh); c.fillStyle = cols[i]; for (let x = 0; x < w; x++) { if ((x + i) % 2 === 0) c.fillRect(x, y - 1, 1, 1); if ((x + i) % 4 === 0) c.fillRect(x, y - 3, 1, 1); } c.fillStyle = cols[i - 1]; for (let x = 0; x < w; x++) if ((x + i) % 4 === 2) c.fillRect(x, y + 1, 1, 1); }
  }
  function drawCity(c, P) {
    const r = seeded(11); let x = 0;
    while (x < 256) { const w = 10 + Math.floor(r() * 14), h = 20 + Math.floor(r() * 48), ww = Math.min(w, 256 - x); R(c, P.far[0], x, 72 - h, ww, h); R(c, P.far[1], x + ww - 3, 72 - h, 3, h); if (r() > 0.55) R(c, P.far[1], x + (w >> 1), 72 - h - 6, 1, 6);
      for (let wy = 72 - h + 3; wy < 70; wy += 4) for (let wx = x + 2; wx < x + ww - 5; wx += 3) if (r() < 0.5) R(c, r() < 0.22 ? P.far[3] : P.far[2], wx, wy, 2, 2); x += w + Math.floor(r() * 3); }
  }
  function drawHills(c, P) {
    const r = seeded(5);
    // far ridge: blocky mountains in steps of four, lit from the left
    const hs = []; for (let x = 0; x < 256; x += 4) { const a = x / 256 * 6.2832; hs.push(36 + Math.round((Math.sin(a * 2 + 1) * 13 + Math.sin(a * 5) * 7 + Math.sin(a * 3 + 2) * 5) / 4) * 4); }
    hs.forEach((h, i) => { const x = i * 4, prev = hs[(i + 63) % 64]; R(c, P.ridge[0], x, 96 - h, 4, h); if (h < prev) { R(c, P.ridge[1], x, 96 - h, 4, h); } else if (h === prev && hs[(i + 62) % 64] > h) R(c, P.ridge[1], x, 96 - h + 4, 4, h); R(c, P.ridge[2], x, 96 - h, 4, 1); if (h >= 52) R(c, "#ffffff", x, 96 - h, 4, 2); });
    for (let x = 0; x < 256; x += 2) { const a = x / 256 * 6.2832, h = 22 + Math.round((Math.sin(a * 3) * 9 + Math.sin(a * 7 + 1) * 4) / 2) * 2; R(c, P.hill[0], x, 96 - h, 2, h); R(c, P.hill[1], x, 96 - h, 2, 2); }
    for (let i = 0; i < 70; i++) { const x = Math.floor(r() * 126) * 2, y = 80 + Math.floor(r() * 14); R(c, P.hill[2], x, y, 2, 1); R(c, P.hill[2], x + 1, y - 1, 1, 1); }
  }
  function drawFloor(c, w, h, P) {
    R(c, P.brick[2], 0, 0, w, h); R(c, P.grass[0], 0, 0, w, 2); R(c, P.grass[1], 0, 2, w, 3); R(c, P.grass[2], 0, 5, w, 1);
    for (let x = 0; x < w; x += 4) R(c, P.grass[1], x, 5, 2, 2);
    for (let row = 0, y = 8; y < h; row++, y += 7) for (let bx = row % 2 ? -8 : 0; bx < w; bx += 16) { R(c, P.brick[0], bx + 1, y, 14, 6); R(c, P.brick[1], bx + 1, y, 14, 1); R(c, P.brick[3], bx + 1, y + 5, 14, 1); }
  }
  function drawCloud(c, i) {
    const W = "#ffffff", S = "#c4e8fb";
    if (i === 0) { R(c, W, 8, 5, 24, 8); R(c, W, 3, 9, 34, 5); R(c, W, 12, 2, 10, 4); R(c, W, 22, 3, 8, 3); R(c, S, 3, 13, 34, 2); R(c, S, 8, 15, 22, 1); }
    else if (i === 1) { R(c, W, 6, 6, 18, 6); R(c, W, 2, 9, 28, 4); R(c, W, 10, 3, 8, 4); R(c, S, 2, 12, 28, 2); }
    else { R(c, W, 4, 7, 30, 5); R(c, W, 10, 4, 14, 4); R(c, W, 0, 10, 38, 3); R(c, S, 0, 12, 38, 2); R(c, S, 6, 14, 24, 1); }
  }
  function drawSun(c, t) {
    c.clearRect(0, 0, 72, 72);
    const cols = ["#fff9b8", "#ffe866", "#ffcb47", "#ffa53f", "#ff7b55", "#ff5587"];
    for (let y = 1; y < 71; y++) {
      let gap = false; for (let k = 0; k < 5; k++) { const p = (t * 0.11 + k / 5) % 1, gy = 30 + p * 42, th = 0.6 + p * 3.4; if (y >= gy && y < gy + th) gap = true; }
      if (gap) continue; const dy = y - 35.5, half = Math.floor(Math.sqrt(34.5 * 34.5 - dy * dy)); R(c, cols[Math.min(5, Math.floor(y / 12))], 36 - half, y, half * 2, 1);
    }
  }
  function makeWorld(scene, parent, o) {
    o = o || {}; const W = scene.scale.width, H = G.H, LW = Math.ceil(W / U) + 2, TET = sprites(scene);
    const add = (ob, depth) => { if (parent) parent.add(ob); else ob.setDepth(depth); return ob; };
    const moods = ["day", "dusk"]; let mood = o.mood ? 1 : 0, moodTo = mood, moodRate = 1, t = 0, fx = 0, litT = -1, gOn = false, gT = 0.5;
    const sky = moods.map((m, i) => add(scene.add.image(0, 0, canvasTex(scene, "px-sky-" + m + "-" + LW, LW, 147, (c, w, h) => drawSky(c, w, h, PALS[m].sky))).setOrigin(0).setScale(U), i * 0.01));
    const glow = add(scene.add.graphics(), 0.2);
    // the clock in the sky: one minute to five, until the hand is beaten
    for (const [k, s] of [["a", "4:59"], ["b", "4 59"], ["c", "5:00"]]) canvasTex(scene, "px-ck-" + k, 13, 5, (c) => digits(c, s, 0, 0, "#ffffff"));
    const ckX = W / 2, ckY = 128, ckS = add(scene.add.image(ckX + 8, ckY + 8, "px-ck-a").setScale(16).setTint(INKN).setAlpha(0), 0.3), ck = add(scene.add.image(ckX, ckY, "px-ck-a").setScale(16).setAlpha(0.3), 0.31);
    const sunKey = canvasTex(scene, "px-sun", 72, 72, (c) => drawSun(c, 0)), sunTex = scene.textures.get(sunKey), sun = add(scene.add.image(W * 0.72, 262, sunKey).setScale(U), 1);
    const strip = (name, tw, th, draw, yBottom, depth) => moods.map((m, mi) => { const key = canvasTex(scene, "px-" + name + "-" + m, tw, th, (c) => draw(c, PALS[m])), n = Math.ceil(LW / tw) + 1, list = []; for (let i = 0; i < n; i++) list.push(add(scene.add.image(0, yBottom, key).setOrigin(0, 1).setScale(U), depth + mi * 0.01)); return { list, set(off) { const w = tw * U, m2 = ((off % w) + w) % w; list.forEach((im, i) => { im.x = Math.round(i * w - m2); }); }, alpha(a) { for (const im of list) im.setAlpha(a); } }; });
    const city = strip("city", 256, 72, drawCity, FLOOR - 56, 2);
    const clouds = []; for (let i = 0; i < 6; i++) { const key = canvasTex(scene, "px-cloud-" + (i % 3), 40, 16, (c) => drawCloud(c, i % 3)); clouds.push({ im: add(scene.add.image(0, 0, key).setOrigin(0).setScale(U), 3), x: (i * 0.19 + 0.04) * (W + 200), y: [96, 172, 232, 122, 300, 204][i], v: 7 + (i % 3) * 5 }); }
    const hills = strip("hills", 256, 96, drawHills, FLOOR + 4, 4);
    // floating blocks with clock coins over them (they belong to the picture, nobody stands on them)
    const deco = []; for (const [gx, gy, list, sp] of [[W * 0.2 + 30, 392, "aba", 1.3], [W * 0.9, 372, "ab", 1.7], [W * 0.3, 214, "b", 1.1]]) { const n = list.length; for (let i = 0; i < n; i++) deco.push({ im: add(scene.add.image(0, 0, "px-block-" + list[i]).setScale(U), 5), x: gx + (i - (n - 1) / 2) * 64, y: gy, sp, ph: gx, coin: false }); for (let i = 0; i < n; i++) if (list[i] === "b" || n === 2) deco.push({ im: add(scene.add.image(0, 0, "px-coin").setScale(U), 5.1), x: gx + (i - (n - 1) / 2) * 64, y: gy - 84, sp, ph: gx + i * 1.7, coin: true }); }
    const floor = moods.map((m, i) => add(scene.add.image(0, FLOOR, canvasTex(scene, "px-floor-" + m + "-" + LW, LW, 35, (c, w, h) => drawFloor(c, w, h, PALS[m]))).setOrigin(0).setScale(U), 6 + i * 0.01));
    const gl = [0, 1, 2].map(() => add(scene.add.image(0, 0, sky[1].texture.key).setOrigin(0).setScale(U).setVisible(false), 7)), bars = add(scene.add.graphics(), 8);
    add(scene.add.image(0, 0, canvasTex(scene, "px-scan", 4, 720, (c) => { for (let y = 0; y < 720; y += 6) R(c, "rgba(10,13,36,0.13)", 0, y + 4, 4, 2); }, true)).setOrigin(0).setScale(W / 4 + 1, 1), 57);
    const rs = seeded(3), stars = Array.from({ length: 16 }, () => ({ x: Math.round(rs() * W / U) * U, y: Math.round((70 + rs() * 190) / U) * U, p: rs() * 6 }));
    const applyMood = () => { sky[1].setAlpha(mood); city[1].alpha(mood); hills[1].alpha(mood); floor[1].setAlpha(mood); const ct = mix(0xffffff, 0xffb4d2, mood), dt2 = mix(0xdde6ff, 0xd9a8e8, mood); for (const cl of clouds) cl.im.setTint(ct); for (const d of deco) d.im.setTint(dt2); };
    applyMood();
    return {
      floor: FLOOR, focus: 0, glitch: 0, clock: { x: ckX, y: ckY },
      /* 0 = day, 1 = the red evening of the last fight; secs: how long the change takes */
      setMood(m, secs) { moodTo = m; moodRate = secs ? 1 / secs : 1e6; },
      /* five o'clock at last */
      lightClock() { if (litT < 0) litT = 0; },
      update(dt) {
        t += dt;
        if (mood !== moodTo) { mood = moodTo > mood ? Math.min(moodTo, mood + dt * moodRate) : Math.max(moodTo, mood - dt * moodRate); applyMood(); }
        drawSun(sunTex.context, t); sunTex.refresh(); sun.y = 262 + Math.sin(t * 0.5) * 4;
        fx = G.approach(fx, this.focus, 3, dt); for (const s of city) s.set(fx * 10); for (const s of hills) s.set(fx * 24); sun.x = W * 0.72 - fx * 4;
        for (const cl of clouds) { cl.x -= cl.v * dt; if (cl.x < -180) cl.x += W + 380; cl.im.setPosition(cl.x - fx * 6, cl.y + Math.sin(t * 0.6 + cl.y) * 3); }
        for (const d of deco) { const by = Math.sin(t * d.sp + d.ph) * 7; if (d.coin) { const sx = Math.cos(t * 3.2 + d.ph); d.im.setPosition(d.x - fx * 16, d.y + by + Math.sin(t * 2.6 + d.ph) * 5).setScale(U * (Math.abs(sx) < 0.14 ? 0.14 : sx), U); } else d.im.setPosition(d.x - fx * 16, d.y + by); }
        // twinkles, and the light of five o'clock
        const g = glow; g.clear();
        for (const s of stars) { const a = Math.max(0, Math.sin(t * 1.7 + s.p)); if (a > 0.55) { g.fillStyle(0xffffff, (a - 0.55) * 1.6); g.fillRect(s.x, s.y, U, U); if (a > 0.85) { g.fillRect(s.x - U, s.y, U * 3, U); g.fillRect(s.x, s.y - U, U, U * 3); } } }
        if (litT < 0) { ck.setTexture(Math.floor(t * 2) % 2 ? "px-ck-b" : "px-ck-a"); ck.setTint(0xffffff).setAlpha(0.26 + mood * 0.12); }
        else {
          litT += dt; const u1 = ramp(litT, 0, 0.16), u2 = ramp(litT, 0.16, 0.5);
          if (u1 < 1) ck.setScale(16, 16 * (1 - u1)); else { ck.setTexture("px-ck-c").setTint(0xfff7a8).setAlpha(1).setScale(16 * (1 + 0.25 * Math.sin(Math.min(1, u2) * Math.PI)), 16 * E.back(u2)); ckS.setTexture("px-ck-c").setAlpha(0.45 * u2).setScale(16, 16 * E.back(u2)); }
          if (u1 >= 1) { const k = Math.min(1, u2), pulse = 1 + Math.sin(t * 3) * 0.08; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + t * 0.35, r1 = 620 * k * pulse; g.fillStyle(i % 2 ? 0xfff7a8 : 0xffffff, 0.13 * k); g.beginPath(); g.moveTo(ckX, ckY); g.lineTo(ckX + Math.cos(a - 0.09) * r1, ckY + Math.sin(a - 0.09) * r1); g.lineTo(ckX + Math.cos(a + 0.09) * r1, ckY + Math.sin(a + 0.09) * r1); g.closePath(); g.fillPath(); }
            for (let i = 0; i < 10; i++) { const p = (t * 0.5 + i / 10) % 1, a = i * 2.4 + 1, d = 120 + p * 190; g.fillStyle(0xffffff, (1 - p) * k); g.fillRect(Math.round((ckX + Math.cos(a) * d * 1.4) / U) * U, Math.round((ckY + Math.sin(a) * d * 0.6) / U) * U, U * 2, U * 2); } }
        }
        // the picture breaks up (last phase of the last fight)
        bars.clear();
        if (this.glitch > 0) { gT -= dt; if (gT <= 0) { gOn = !gOn; gT = gOn ? rnd(0.06, 0.15) : rnd(0.35, 1.1) / this.glitch; for (const s of gl) { if (gOn && Math.random() < 0.85) { const y = Math.floor(rnd(8, 128)), hh = 2 + Math.floor(rnd(0, 9)); s.setCrop(0, y, LW, hh).setPosition(Math.round(rnd(-12, 12)) * U, 0).setVisible(true); s.gy = y * U; s.gh = hh * U; } else s.setVisible(false); } }
          if (gOn) for (const s of gl) if (s.visible) { bars.fillStyle(s.gy % 3 ? 0xff4fd8 : 0x35e6ff, 0.35); bars.fillRect(0, s.gy + s.gh, W, U); bars.fillRect(Math.abs(s.x) * 9 % W, FLOOR + (s.gy % 120), 160, U * 2); } }
        else if (gOn) { gOn = false; for (const s of gl) s.setVisible(false); }
      },
    };
  }
  G.Backdrops.pixels = (scene, parent) => makeWorld(scene, parent, { mood: 0 });

  /* big words with a hard drop shadow, the way an old cartridge would print them */
  function chunky(scene, x, y, str, size, color, depth) {
    const st = { fontFamily: G.FONT, fontSize: size + "px", color: INK, stroke: INK, strokeThickness: Math.max(8, size / 10), padding: { x: 20, y: 20 } }, off = Math.max(6, size * 0.055);
    const sh = scene.add.text(x, y, str, st).setOrigin(0.5).setDepth(depth), t = scene.add.text(x, y, str, Object.assign({}, st, { color })).setOrigin(0.5).setDepth(depth + 0.1);
    return { put(px, py, s, a) { sh.setPosition(px + off * s, py + off * s).setScale(s).setAlpha(a); t.setPosition(px, py).setScale(s).setAlpha(a); }, destroy() { sh.destroy(); t.destroy(); } };
  }

  // ------------------------------------------------------------------ the minions
  /* One class for all of them; what a kind does while it is free to act is its think function below.
     States: enter, idle, tele (the warning: at least half a second), attack, recover, hurt, air, down, stun, dead. */
  class Mini extends G.Enemy {
    constructor(f, kind, o) {
      const K = KINDS[kind], S = f.PX; super(f, { x: o.x, y: K.fly ? f.floorY - K.fly : f.floorY, hp: K.hp, halfW: K.halfW, h: K.h, name: K.name });
      this.kind = kind; this.K = K; this.S = S; this.noBar = true; this.k = o.k || 1; this.o = { tele: K.tele, dmg: K.dmg };
      this.state = "enter"; this.st = 0; this.life = rnd(0, 3); this.vx = 0; this.vy = 0; this.spin = 0; this.facing = o.x > f.player.x ? -1 : 1; this.sx = 1; this.sy = 1; this.ox = 0; this.rot = 0; this.grow = K.fly ? 1 : 0; this.frame = 0; this.flashT = 0; this.zone = null; this.hop = null; this.wait = 0.3; this.hit = false; this.jam = 0;
      this.timer = rnd(0.35, 1.0) / this.k; this.fuse = K.fuse || 0; this.count = 9; this.side = Math.random() < 0.5 ? -1 : 1; this.off = rnd(150, 250);
      this.x0 = o.x; this.x1 = K.fly ? clamp(f.player.x - this.facing * rnd(200, 300), 90, f.W - 90) : o.x;
      this.sh = f.add.rectangle(this.x, f.floorY + 5, K.halfW * 1.7, 8, 0x000000, 0.28).setDepth(10);
      this.img = f.add.image(this.x, this.y, K.key, 0).setDepth(K.heavy ? 14 : 15).setScale(0);
      this.mark = f.add.image(0, 0, "px-bang").setDepth(45).setScale(5).setVisible(false);
      if (K.fly) G.Sfx.play("whoosh", 0.4, 1.5); else { G.Sfx.play("pop"); f.fx.ring(this.x, f.floorY - 30, 120, K.cols[0], 0.35); f.fx.spark(this.x, f.floorY - 20, 8, 0.7, K.cols); }
    }
    set(s) { this.state = s; this.st = 0; }
    hittable() { return this.alive && this.state !== "enter"; }
    cancel() { if (this.zone) { this.zone.dead = true; this.zone = null; } this.hop = null; }
    onHit(dmg, o) {
      const f = this.f, fy = f.floorY, dir = o.dir || 1; this.flashT = 0.1; this.sx = 1.25; this.sy = 0.78;
      if (this.hp <= 0) return;
      if (this.K.heavy) { this.ox = dir * 12; if (this.stun <= 0 && ++this.jam >= 8) { this.jam = 0; this.stunFor(1.7); } return; }   // the copier does not flinch, but it jams
      if (this.kind === "alarm" && this.state === "tele") { this.cancel(); this.set("idle"); this.fuse = this.o.tele + 0.35; }   // a hit buys a little time
      // office supplies are stubborn: a light hit shakes them but does not stop what they are doing. The heavy third hit, a launch or a special does.
      if (this.y >= fy - 6 && !(o.heavy || o.launch || o.special || o.reflected)) { if (this.state !== "attack") this.x += dir * 14; this.ox = dir * 8; return; }
      this.cancel();
      if (o.launch) { this.set("air"); this.vy = -900; this.vx = dir * 40; this.spin = dir * 5; this.y -= 2; }
      else if (this.y < fy - 6) { this.set("air"); this.vy = this.K.fly && !o.air ? -260 : -400; this.vx = dir * 90; this.spin = dir * 4; }
      else { this.set("hurt"); this.vx = dir * (o.heavy ? 470 : 170); }
    }
    onStun() { if (!this.alive) return; this.cancel(); this.set("stun"); this.f.fx.word(this.K.heavy ? "PAPER JAM!" : "STUNNED!", this.x, this.y - this.K.h - 60, 40, "#ffe27a"); if (this.K.heavy) this.f.fx.debris(this.x, this.y - 90, 8, "paper", 0.9); }
    die(o) {
      const f = this.f, dir = (o && o.dir) || 1; this.cancel(); this.set("dead"); this.vx = dir * 460; this.vy = -540; this.spin = dir * 13; if (this.y >= f.floorY) this.y -= 2; this.S.kills++;
      if (this.kind === "alarm") f.fx.word("SNOOZED!", this.x, this.y - 130, 38, "#7dfcff");
      if (this.K.heavy) { f.slowmo(0.3, 0.6); f.shake(0.018, 300); G.Sfx.play("ko"); f.fx.ring(this.x, this.y - 80, 300); f.fx.debris(this.x, this.y - 80, 18, "paper", 1.3); }
    }
    burst() { const f = this.f, K = this.K; f.fx.debris(this.x, this.y - K.h * 0.4, K.heavy ? 34 : 14, "chip", K.heavy ? 1.5 : 1, K.cols); f.fx.spark(this.x, this.y - K.h * 0.4, 10, 1, K.cols); f.fx.ring(this.x, this.y - K.h * 0.4, K.heavy ? 240 : 110, K.cols[0], 0.3); G.Sfx.play("pop"); G.Sfx.play("tick", 1, 0.7); this.gone = true; }
    update(dt) {
      super.update(dt); const f = this.f, p = f.player, fy = f.floorY, K = this.K; this.st += dt; this.life += dt; this.flashT -= dt;
      this.sx = G.approach(this.sx, 1, 11, dt); this.sy = G.approach(this.sy, 1, 11, dt); this.ox = G.approach(this.ox, 0, 12, dt);
      switch (this.state) {
        case "enter": {
          const T = K.fly ? 0.7 : 0.42, u = Math.min(1, this.st / T);
          if (K.fly) { this.x = lerp(this.x0, this.x1, E.out(u)); this.y = fy - K.fly + Math.sin(this.life * 5) * 10; this.frame = [0, 1, 2, 1][Math.floor(this.life * 12) % 4]; this.facing = G.sign(p.x - this.x) || this.facing; }
          else { this.grow = E.back(u); this.y = fy - (1 - E.out(u)) * 70; }
          if (u >= 1) { this.grow = 1; if (!K.fly) { this.y = fy; this.sy = 0.72; this.sx = 1.22; f.fx.puff(this.x, fy, 3); } this.set("idle"); }
          break; }
        case "hurt": this.timer -= dt; this.x += this.vx * dt; this.vx *= Math.exp(-9 * dt); if (this.st > 0.26) { this.set("idle"); this.timer = Math.max(this.timer, 0.1); } break;
        case "air": this.timer -= dt; this.vy += 2300 * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.rot += this.spin * dt; if (this.y >= fy && this.vy > 0) { this.y = fy; this.rot = 0; this.sy = 0.6; this.sx = 1.3; this.set("down"); f.fx.puff(this.x, fy, 4); G.Sfx.play("thud", 0.4, 1.4); } break;
        case "down": this.frame = K.fly ? 1 : 0; this.timer -= dt; if (this.st > 0.42) { this.set("idle"); this.timer = Math.max(this.timer, 0.2); } break;
        case "stun": this.ox = Math.sin(this.st * 40) * 3; this.rot = Math.sin(this.st * 9) * 0.05; if (K.fly) this.y = G.approach(this.y, fy, 9, dt); if (this.stun <= 0) { this.rot = 0; this.set("idle"); this.timer = 0.6; } break;
        case "dead": this.vy += 2300 * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.rot += this.spin * dt; if (this.st > 0.34 || this.y > fy) this.burst(); break;
        default: THINK[this.kind].call(this, dt, p); break;
      }
      if (this.state !== "enter") this.x = clamp(this.x, K.heavy ? 90 : 46, f.W - (K.fly ? 46 : K.heavy ? 250 : 196));   // floor minions stay out from under the buttons at the bottom right
      const s = SC * this.grow, dh = K.fh * s * this.sy, im = this.img, tele = this.state === "tele";
      im.setFrame(this.frame).setPosition(this.x + this.ox, this.y - dh / 2).setScale(s * this.sx * (this.facing > 0 ? -1 : 1), s * this.sy).setRotation(this.rot).setAlpha(this.state === "dead" && Math.floor(this.st * 30) % 2 ? 0.45 : 1);
      if (this.flashT > 0) im.setTintFill(0xffffff); else if (tele && Math.floor(this.st * 14) % 2) im.setTint(0xff7070); else im.clearTint();
      const kk = clamp(1 - Math.max(0, fy - this.y) / 420, 0.35, 1); this.sh.setPosition(this.x, fy + 5).setScale(kk * this.grow, 1).setAlpha(0.28 * kk);
      this.mark.setVisible(tele); if (tele) this.mark.setPosition(this.x, this.y - K.fh * SC - 30 + Math.sin(this.st * 28) * 4).setScale(5 + Math.sin(this.st * 20) * 0.5);
    }
    /* may I start an attack now? (the stage lets only a few wind up at the same time) */
    ask() { const f = this.f, S = this.S; if (f.won || f.over || !f.controllable || f.player.state === "ko" || S.atkGap > 0) return false; if (S.minis.filter((m) => m.alive && (m.state === "tele" || m.state === "attack")).length >= S.maxTele) return false; S.atkGap = S.gapTime; return true; }
    rest() { return rnd(this.K.rest[0], this.K.rest[1]) / this.k; }
    destroy() { this.cancel(); this.img.destroy(); this.sh.destroy(); this.mark.destroy(); }
  }
  const THINK = {
    // walks up on two small feet, rears back with its mouth wide open, then bites forward
    stapler(dt, p) {
      const f = this.f, dx = p.x - this.x, dist = Math.abs(dx), o = this.o;
      if (this.state === "idle") {
        this.facing = G.sign(dx) || this.facing;
        if (dist > 150) { this.x += this.facing * this.K.speed * this.k * dt; const w = Math.sin(this.life * 13); this.y = f.floorY - Math.abs(w) * 9; this.frame = w > 0 ? 1 : 0; this.sy = 1 + Math.abs(w) * 0.06; }
        else { this.y = f.floorY; this.frame = Math.floor(this.life * 3) % 3 === 0 ? 1 : 0; }
        this.timer -= dt;
        if (this.timer <= 0 && dist < 250 && this.ask()) { this.y = f.floorY; this.set("tele"); this.frame = 2; G.Sfx.play("warn"); this.zone = f.warn(Math.min(this.x, this.x + this.facing * 250), Math.max(this.x, this.x + this.facing * 250), o.tele, { quiet: true }); }
      } else if (this.state === "tele") {
        this.frame = 2; this.ox = -this.facing * 16 * E.out(Math.min(1, this.st / 0.2)) + Math.sin(this.st * 55) * 1.5; this.sy = 1 + 0.14 * E.out(Math.min(1, this.st / 0.25)); this.sx = 0.92;
        if (this.st >= o.tele) { this.set("attack"); this.x0 = this.x; this.hit = false; this.zone = null; G.Sfx.play("swoosh", 0.7, 1.3); }
      } else if (this.state === "attack") {
        const T = 0.2, u = Math.min(1, this.st / T); this.x = this.x0 + this.facing * 215 * E.out(u); this.y = f.floorY - Math.sin(u * Math.PI) * 30; this.frame = u > 0.55 ? 0 : 2; this.sx = 1.18; this.sy = 0.88;
        if (!this.hit && u >= 0.55) { this.hit = true; f.strike({ x0: Math.min(this.x0, this.x + this.facing * 60), x1: Math.max(this.x0, this.x + this.facing * 60), y1: 130, dmg: o.dmg, from: this }); G.Sfx.play("clang", 0.5, 1.7); f.fx.spark(this.x + this.facing * 46, this.y - 34, 5, 0.6); }
        if (this.st >= T + 0.1) { this.y = f.floorY; this.sy = 0.8; this.set("recover"); this.timer = 0.75; }
      } else { this.frame = Math.floor(this.st * 7) % 2; this.timer -= dt; if (this.timer <= 0) { this.set("idle"); this.timer = this.rest(); } }
    },
    // flies on two small wings, shakes over your head, dives, and sits dazed on the floor when it missed
    mail(dt, p) {
      const f = this.f, fy = f.floorY, dx = p.x - this.x, o = this.o, hover = fy - this.K.fly + Math.sin(this.life * 3.2) * 16;
      if (this.state === "idle") {
        this.facing = G.sign(dx) || this.facing; this.frame = [0, 1, 2, 1][Math.floor(this.life * 11) % 4]; this.rot = G.approach(this.rot, 0, 10, dt);
        this.x = G.approach(this.x, clamp(p.x + this.side * this.off, 70, f.W - 70), 1.5 * this.k, dt); this.y = G.approach(this.y, hover, 4.5, dt);
        this.timer -= dt; if (this.timer <= 0 && Math.abs(this.y - hover) < 60 && this.ask()) { this.set("tele"); this.tx = clamp(p.x, 60, f.W - 60); G.Sfx.play("warn"); this.zone = f.warn(this.tx - 78, this.tx + 78, o.tele, { quiet: true }); if (Math.random() < 0.5) this.side = -this.side; }
      } else if (this.state === "tele") {
        this.frame = Math.floor(this.st * 24) % 2 ? 0 : 1; this.ox = Math.sin(this.st * 60) * 2.5; this.facing = G.sign(this.tx - this.x) || this.facing;
        this.x = G.approach(this.x, this.tx - this.facing * 150, 5, dt); this.y = G.approach(this.y, fy - this.K.fly - 34, 5, dt); this.rot = G.approach(this.rot, this.facing * 0.35, 8, dt);
        if (this.st >= o.tele) { this.set("attack"); this.x0 = this.x; this.y0 = this.y; this.zone = null; G.Sfx.play("swoosh", 0.8, 1.5); }
      } else if (this.state === "attack") {
        const u = Math.min(1, this.st / 0.24), e = E.in(u); this.x = lerp(this.x0, this.tx, e); this.y = lerp(this.y0, fy, e); this.frame = 2; this.rot = this.facing * 0.6; this.sx = 1.15;
        if (u >= 1) { f.strike({ x0: this.tx - 78, x1: this.tx + 78, y1: 150, dmg: o.dmg, from: this }); this.y = fy; this.rot = 0; this.sy = 0.6; this.sx = 1.3; f.fx.puff(this.x, fy, 5); G.Sfx.play("thud", 0.5, 1.5); this.set("recover"); this.timer = 1.0; }
      } else { this.frame = 1; this.rot = Math.sin(this.st * 16) * 0.09 * Math.max(0, 1 - this.st); this.timer -= dt; if (this.timer <= 0) { this.set("idle"); this.timer = this.rest(); } }
    },
    // hops along; for its attack it crouches, steams, jumps high and lands with a splash to both sides (jump over the splash)
    mug(dt, p) {
      const f = this.f, fy = f.floorY, dx = p.x - this.x, dist = Math.abs(dx), o = this.o;
      if (this.state === "idle") {
        this.timer -= dt;
        if (!this.hop) {
          this.facing = G.sign(dx) || this.facing; this.y = fy; this.wait -= dt; this.frame = Math.floor(this.life * 2.5) % 2; if (this.wait < 0.14) { this.sy = 0.8; this.sx = 1.14; }
          if (this.wait <= 0) {
            if (this.timer <= 0 && dist < 330 && this.ask()) { this.set("tele"); this.tx = clamp(p.x, 70, f.W - 196); G.Sfx.play("warn"); this.zone = f.warn(this.tx - 118, this.tx + 118, o.tele, { quiet: true }); }
            else if (dist > 170) { this.hop = { x0: this.x, x1: this.x + this.facing * Math.min(130, dist - 120), t: 0 }; G.Sfx.play("boing", 0.3); this.sy = 1.2; this.sx = 0.86; } else this.wait = 0.3;
          }
        } else { const h = this.hop; h.t += dt * this.k; const u = Math.min(1, h.t / 0.4); this.x = lerp(h.x0, h.x1, u); this.y = fy - Math.sin(u * Math.PI) * 66; if (u >= 1) { this.hop = null; this.y = fy; this.wait = 0.26 / this.k; this.sy = 0.72; this.sx = 1.24; f.fx.puff(this.x, fy, 2); } }
      } else if (this.state === "tele") {
        this.frame = 2; this.sy = 0.7 + Math.sin(this.st * 45) * 0.03; this.sx = 1.26; this.ox = Math.sin(this.st * 50) * 2; if (Math.random() < dt * 14) f.fx.puff(this.x + rnd(-14, 14), this.y - 66, 1, 0.5, 0xffffff);
        if (this.st >= o.tele) { this.set("attack"); this.x0 = this.x; this.zone = null; G.Sfx.play("boing", 0.6); G.Sfx.play("jump", 0.5); this.sy = 1.3; this.sx = 0.8; }
      } else if (this.state === "attack") {
        const u = Math.min(1, this.st / 0.46); this.x = lerp(this.x0, this.tx, u); this.y = fy - Math.sin(u * Math.PI) * 200; this.frame = 2; this.rot = Math.sin(u * Math.PI) * this.facing * 0.25;
        if (u >= 1) { this.y = fy; this.rot = 0; f.strike({ x0: this.tx - 118, x1: this.tx + 118, y1: 90, dmg: o.dmg, knock: 300, from: this }); this.sy = 0.55; this.sx = 1.4; f.fx.debris(this.x, fy - 12, 12, "chip", 0.9, [0x6b3b1f, 0xb0744a, 0x8a4d28]); f.fx.ring(this.x, fy - 8, 150, 0xb0744a, 0.3); f.fx.puff(this.x - 70, fy, 3, 1.2, 0xb0744a); f.fx.puff(this.x + 70, fy, 3, 1.2, 0xb0744a); f.shake(0.008, 140); G.Sfx.play("thud", 0.8); this.set("recover"); this.timer = 0.85; }
      } else { this.frame = 1; this.timer -= dt; if (this.timer <= 0) { this.set("idle"); this.wait = 0.2; this.timer = this.rest(); } }
    },
    // walks up counting down, rings for a second and goes off. Kill it in time.
    alarm(dt, p) {
      const f = this.f, fy = f.floorY, dx = p.x - this.x, dist = Math.abs(dx), o = this.o, RAD = 170;
      if (this.state === "idle" || this.state === "recover") {
        this.state = "idle"; this.y = fy; this.facing = G.sign(dx) || this.facing; this.fuse -= dt;
        if (dist > 150) { this.x += this.facing * this.K.speed * this.k * dt; this.frame = Math.floor(this.life * 9) % 2; this.sy = 1 + Math.abs(Math.sin(this.life * 14)) * 0.05; } else this.frame = 0;
        const n = Math.ceil(this.fuse - o.tele); if (n < this.count && n >= 1 && n <= 3) { this.count = n; f.fx.word(String(n), this.x, this.y - 140, 44, "#ffe27a", 0.6); G.Sfx.play("tick", 1, 1.2); this.sy = 1.2; }
        if (this.fuse <= o.tele && !f.won && !f.over) { this.set("tele"); G.Sfx.play("warn"); G.Sfx.play("ding", 0.7, 1.8); this.zone = f.warn(this.x - RAD, this.x + RAD, o.tele, { high: true, y0: 230, quiet: true }); }
      } else if (this.state === "tele") {
        this.frame = 2 + (Math.floor(this.st * 26) % 2); this.ox = Math.sin(this.st * 70) * 3; const g = 1 + 0.25 * (this.st / o.tele); this.sx = g; this.sy = g + Math.sin(this.st * 40) * 0.04; if (Math.floor(this.st * 9) !== Math.floor((this.st - dt) * 9)) G.Sfx.play("tick", 0.8, 1.9);
        if (this.st >= o.tele) { this.zone = null; f.strike({ x0: this.x - RAD, x1: this.x + RAD, y1: 230, dmg: o.dmg, heavy: true, knock: 460, from: this }); f.fx.ring(this.x, this.y - 50, 340, 0xffd23a, 0.45); f.fx.ring(this.x, this.y - 50, 220, 0xffffff, 0.3); f.fx.spark(this.x, this.y - 50, 26, 1.6, [0xffd23a, 0xff4b5a, 0xffffff]); f.fx.word("RIIING!", this.x, this.y - 170, 54, "#ffd23a"); f.flash(0xffe27a, 0.25, 160); f.shake(0.016, 240); G.Sfx.play("boom", 0.8); this.alive = false; this.hp = 0; this.S.kills++; this.burst(); }
      }
    },
    // the mini-boss: rolls slowly, shoots three sheets of paper (cut them, or block at the last moment to send one back), slams its lid when you stand close
    copier(dt, p) {
      const f = this.f, fy = f.floorY, dx = p.x - this.x, dist = Math.abs(dx), o = this.o;
      if (this.state === "idle") {
        this.facing = G.sign(dx) || this.facing; this.frame = 0; this.rot = G.approach(this.rot, Math.sin(this.life * 7) * 0.02, 8, dt);
        if (dist > 430) this.x += this.facing * this.K.speed * dt; else if (dist < 190) this.x -= this.facing * 40 * dt;
        this.timer -= dt; if (this.timer <= 0 && this.ask()) { this.move = dist < 270 ? "slam" : "paper"; this.set("tele"); G.Sfx.play("warn"); if (this.move === "slam") this.zone = f.warn(Math.min(this.x, this.x + this.facing * 290), Math.max(this.x, this.x + this.facing * 290), o.tele, { quiet: true }); else G.Sfx.play("paper"); }
      } else if (this.state === "tele") {
        const u = Math.min(1, this.st / o.tele);
        if (this.move === "slam") { this.frame = 1; this.rot = -this.facing * 0.16 * E.out(u); this.sy = 1 + 0.1 * E.out(u); this.ox = Math.sin(this.st * 50) * 2; }
        else { this.frame = 1 + (Math.floor(this.st * 10) % 2); this.ox = Math.sin(this.st * 60) * 2; }
        if (this.st >= o.tele) { this.set("attack"); this.n = 0; this.hit = false; this.zone = null; this.x0 = this.x; }
      } else if (this.state === "attack") {
        if (this.move === "paper") {
          this.frame = 1; if (this.n < 3 && this.st >= this.n * 0.3) { const i = this.n++; this.ox = this.facing * -14; this.frame = 2; G.Sfx.play("paper"); G.Sfx.play("pop"); f.shot({ x: this.x + this.facing * 86, y: fy - (i === 1 ? 110 : 52), vx: this.facing * 640, vy: i === 1 ? -170 : 0, g: i === 1 ? 520 : 0, r: 20, dmg: o.dmg, life: 3, from: this, draw: drawPaper }); }
          if (this.st >= 1.0) { this.set("recover"); this.timer = 1.0; }
        } else {
          const u = Math.min(1, this.st / 0.15); this.rot = this.facing * (-0.16 + 0.34 * E.in(u)); this.x = this.x0 + this.facing * 70 * E.in(u);
          if (!this.hit && u >= 1) { this.hit = true; f.strike({ x0: Math.min(this.x, this.x + this.facing * 250), x1: Math.max(this.x, this.x + this.facing * 250), y1: 170, dmg: o.dmg * 1.3, heavy: true, knock: 420, from: this }); f.shake(0.016, 220); f.fx.ring(this.x + this.facing * 130, fy - 10, 240); f.fx.puff(this.x + this.facing * 130, fy, 8, 1.5); G.Sfx.play("slam", 0.8); this.sy = 0.8; this.sx = 1.15; }
          if (this.st >= 0.3) { this.set("recover"); this.timer = 1.15; }
        }
      } else { this.frame = 0; this.rot = G.approach(this.rot, 0, 6, dt); this.timer -= dt; if (this.timer <= 0) { this.set("idle"); this.timer = this.rest(); } }
    },
  };
  function drawPaper(g, s) { const hh = 26 * (0.5 + 0.5 * Math.abs(Math.cos(s.age * 13))), w = 36; g.fillStyle(INKN, 1); g.fillRect(s.x - w / 2 - 4, s.y - hh / 2 - 4, w + 8, hh + 8); g.fillStyle(0xffffff, 1); g.fillRect(s.x - w / 2, s.y - hh / 2, w, hh); g.fillStyle(0xaab4d0, 1); if (hh > 14) { g.fillRect(s.x - w / 2 + 6, s.y - 5, w - 12, 3); g.fillRect(s.x - w / 2 + 6, s.y + 3, w - 18, 3); } const d = s.vx > 0 ? -1 : 1; for (let i = 1; i < 4; i++) { g.fillStyle(0xffffff, 0.4 - i * 0.1); g.fillRect(s.x + d * (w / 2 + i * 14), s.y - 4 + (i % 2) * 6, 8, 8); } }
  function drawBullet(g, s) { const d = s.vx > 0 ? -1 : 1, fl = Math.floor(s.age * 22) % 2; for (let i = 1; i <= 4; i++) { g.fillStyle(i % 2 ? 0x35e6ff : 0xff4fd8, 0.55 - i * 0.11); g.fillRect(s.x + d * (18 + i * 17) - 7, s.y - 7 + ((i + fl) % 2) * 10 - 5, 14, 14); } g.fillStyle(INKN, 1); g.fillRect(s.x - 26, s.y - 20, 52, 40); g.fillStyle(0x35e6ff, 1); g.fillRect(s.x - 20, s.y - 14, 40, 28); g.fillStyle(0xffffff, 1); g.fillRect(s.x - 14 - d * 6, s.y - 8, 20, 16); }
  function spawnMini(f, S, kind, o) {
    const K = KINDS[kind], p = f.player, W = f.W; let x = 0;
    if (K.fly) x = p.x < W / 2 ? W + 70 : -70;
    else for (let i = 0; i < 14; i++) { x = rnd(120, W - (K.heavy ? 260 : 210)); if (Math.abs(x - p.x) > (K.heavy ? 420 : 280) && !S.minis.some((m) => m.alive && Math.abs(m.x - x) < 100)) break; }
    const m = new Mini(f, kind, Object.assign({ x }, o)); f.spawn(m); S.minis.push(m); return m;
  }
  /* what the life bar at the top right shows during the waves: how much of the wave is left */
  class Tracker extends G.Enemy { constructor(f) { super(f, { x: -999, y: -999, hp: 1, name: "", boss: true }); } hittable() { return false; } takeHit() { return false; } }

  // ------------------------------------------------------------------ what both fights share
  function setup(f, mood) {
    const S = f.PX = { t: 0, minis: [], blocks: [], rigs: [], parts: [], coins: [], atkGap: 0, maxTele: 1, gapTime: 0.8, kills: 0, cur: null, swapped: false, readySeen: false, tripleUsed: false, arrowOn: false, boss: null, glitch: 0, gOn: false, gT: 0.6, beams: null, charge: null, cracks: 0, crackLines: null, sleeve: null, lastPhase: -1, n: 0, rainT: -1, ko: null, stars: null };
    S.bg = makeWorld(f, null, { mood });
    S.gb = f.add.graphics().setDepth(20.8); S.g = f.add.graphics().setDepth(23.5); S.pg = f.add.graphics().setDepth(47);
    S.arrow = f.add.image(176, G.H - 160, "px-arrow").setScale(6).setDepth(64).setScrollFactor(0).setVisible(false);
    // the two who wait fill their glasses too, more slowly: that is how a triple comes together
    f.onEnemyHit = (e, dmg, o) => { if (o.special) return; for (const q of f.team) if (q !== f.player && q.hp > 0) q.meter = Math.min(100, q.meter + (o.heavy ? 3.4 : 2.1)); };
    return S;
  }
  function teardown(f) { const S = f.PX; if (!S) return; for (const r of S.rigs) r.destroy(); for (const c of S.coins) c.im.destroy(); if (S.ko) S.ko.destroy(); f.PX = null; }
  function tick(f, dt, real) {
    const S = f.PX; if (!S) return; const p = f.player, W = f.W, fy = f.floorY, g = S.g; S.t += real; S.atkGap -= dt;
    S.bg.focus = clamp((p.x - W / 2) / (W / 2), -1, 1); S.bg.update(real);
    // a bot that leaves does not just vanish: its picture fades in its colour
    if (!S.cur) S.cur = p;
    if (S.cur !== p) { const old = S.cur, col = G.hex(old.B.color); S.cur = p; S.swapped = true; f.fx.ghost(old.rig, col, 0.45); f.fx.spark(old.x, old.y - 70, 14, 0.8, [col, 0xffffff]); f.fx.ring(old.x, old.y - 70, 130, col, 0.3); }
    if (f.tripleReady()) S.readySeen = true; else if (S.readySeen && f.specialOn && f.team.every((q) => q.meter === 0)) S.tripleUsed = true;
    S.arrow.setVisible(S.arrowOn); if (S.arrowOn) S.arrow.setY(G.H - 156 - Math.abs(Math.sin(S.t * 5)) * 16);
    for (let i = S.minis.length - 1; i >= 0; i--) if (S.minis[i].gone) S.minis.splice(i, 1);
    for (const r of S.rigs) r.update(dt);
    g.clear(); S.gb.clear();
    // ---- the pieces the hand drops: they stay on the floor for a while and are in the way
    for (let i = S.blocks.length - 1; i >= 0; i--) {
      const b = S.blocks[i]; b.t += dt;
      if (b.state === 0) { b.y = lerp(-70, 100, E.out(Math.min(1, b.t / 0.3))) + Math.sin(b.t * 26) * 3; b.im.setAlpha(Math.floor(b.t * 16) % 2 ? 0.65 : 1); if (b.t >= b.tele) { b.state = 1; b.t = 0; b.y0 = b.y; b.im.setAlpha(1); G.Sfx.play("whoosh", 0.5, 1.4); } }
      else if (b.state === 1) { const u = Math.min(1, b.t / 0.15); b.y = lerp(b.y0, fy, u * u); S.gb.fillStyle(0xffffff, 0.35); S.gb.fillRect(b.x - b.w / 2, b.y - b.h - 90 * u, b.w, 90 * u);
        if (u >= 1) { b.state = 2; b.t = 0; b.sq = 1; f.strike({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, dmg: b.dmg, heavy: true, knock: 380, up: 380, squash: true, dir: p.x < b.x ? -1 : 1 }); G.Sfx.play("slam", 0.7, 1.2); f.shake(0.014, 180); f.fx.ring(b.x, fy - 8, 190, b.col, 0.35); f.fx.puff(b.x - b.w / 2, fy, 4, 1.3); f.fx.puff(b.x + b.w / 2, fy, 4, 1.3); f.fx.debris(b.x, fy - 20, 5, "chip", 0.8, [b.col, 0xffffff]); } }
      else {
        b.sq = G.approach(b.sq, 0, 9, dt); const left = b.stay - b.t;
        if (left <= 0 || f.won) { f.fx.debris(b.x, fy - b.h / 2, 12, "chip", 0.8, [b.col, 0xffffff, mix(b.col, 0, 0.3)]); f.fx.puff(b.x, fy - 10, 5, 1.2, b.col); G.Sfx.play("pop"); b.im.destroy(); S.blocks.splice(i, 1); continue; }
        b.im.setAlpha(left < 0.9 && Math.floor(left * 14) % 2 ? 0.4 : 1);
        const half = b.w / 2 + 34; if (p.active && !["dash", "ko", "special", "frozen", "knock"].includes(p.state) && p.y > fy - b.h + 8 && Math.abs(p.x - b.x) < half) { const d = p.x >= b.x ? 1 : -1; let nx = b.x + d * half; if (nx < 60 || nx > W - 60) nx = b.x - d * half; p.x += (nx - p.x) * Math.min(1, real * 22); }
      }
      b.im.setPosition(b.x, b.y).setScale(U * (1 + (b.sq || 0) * 0.16), U * (1 - (b.sq || 0) * 0.24));
    }
    const boss = S.boss;
    if (boss) {
      const h = boss.hand; if ((S.beams || S.charge) && (!boss.alive || boss.stun > 0 || boss.untouchable)) { S.beams = null; S.charge = null; }
      // the finger gathers light before it shoots
      if (S.charge) { const c = S.charge; c.t += dt; const u = Math.min(1, c.t / c.life); for (let i = 0; i < 10; i++) { const a = i * 0.63 + c.t * 5, d = (1 - ((u * 2 + i / 10) % 1)) * 90; g.fillStyle(i % 2 ? 0x35e6ff : 0xffffff, 0.9); g.fillRect(c.x + Math.cos(a) * d - 5, c.y + Math.sin(a) * d - 5, 10, 10); } const r = 8 + u * 16 + Math.sin(c.t * 40) * 3; g.fillStyle(0x35e6ff, 0.9); g.fillRect(c.x - r, c.y - r, r * 2, r * 2); g.fillStyle(0xffffff, 1); g.fillRect(c.x - r / 2, c.y - r / 2, r, r); }
      // the laser grid: first thin moving dots that show where it will burn, then the beams
      if (S.beams) { const B = S.beams; B.t += dt;
        for (const a of B.rays) { const ca = Math.cos(a), sa = Math.sin(a);
          if (!B.firing) { for (let i = 0; i < 24; i++) { const d = 70 + ((i * 56 + B.t * 260) % 1344), x = B.x + ca * d, y = B.y + sa * d; if (y > fy + 6 || y < -20 || x < -20 || x > W + 20) continue; g.fillStyle(0xff4fd8, 0.3 + 0.5 * Math.min(1, B.t / B.tele)); g.fillRect(x - 5, y - 5, 10, 10); } }
          else { for (let pass = 0; pass < 2; pass++) for (let d = 60; d < 1700; d += 24) { const x = B.x + ca * d, y = B.y + sa * d; if (y > fy + 6 || y < -30 || x < -30 || x > W + 30) break; const s2 = pass ? 14 : 38 + ((d / 24 + Math.floor(B.t * 30)) % 2) * 6; g.fillStyle(pass ? 0xffffff : 0xff4fd8, pass ? 1 : 0.9); g.fillRect(x - s2 / 2, y - s2 / 2, s2, s2); } }
        } }
      // the last phase: the hand flickers in wrong colours and slices of it slip sideways
      if (S.glitch > 0 && boss.alive && h.visible && S.ghosts) { S.gT -= real; if (S.gT <= 0) { S.gOn = !S.gOn; S.gT = S.gOn ? rnd(0.06, 0.16) : rnd(0.3, 1.0); if (S.gOn) { h.tint = G.pick([0x35e6ff, 0xff4fd8, 0x7dff5a, 0xffe27a]); S.ghosts.forEach((q, i) => { q.gy = Math.floor(rnd(18, 96)); q.gh = Math.floor(rnd(10, 30)); q.gx = rnd(20, 60) * (i ? 1 : -1); }); } else h.tint = 0; }
        for (const q of S.ghosts) { q.setVisible(S.gOn); if (S.gOn) q.setPosition(h.img.x + q.gx, h.img.y).setScale(h.img.scaleX, h.img.scaleY).setCrop(0, q.gy, 128, q.gh); } }
      else if (S.ghosts && S.ghosts[0].visible) { for (const q of S.ghosts) q.setVisible(false); S.gOn = false; }
      // cracks that the three cut into it at the very end
      if (S.cracks > 0 && h.visible && S.crackLines) { for (let pass = 0; pass < 2; pass++) { g.lineStyle(pass ? 5 : 12, pass ? 0xffffff : INKN, 1); for (let i = 0; i < Math.min(S.cracks, S.crackLines.length); i++) { const L = S.crackLines[i]; g.beginPath(); L.forEach(([x, y], k) => (k ? g.lineTo(h.img.x + x, h.img.y + y) : g.moveTo(h.img.x + x, h.img.y + y))); g.strokePath(); } } }
    }
    // ---- the end of the hand: the empty sleeve lets its air out, squares fly and rain, coins bounce
    if (S.sleeve) {
      const z = S.sleeve; z.t += dt; const u = Math.min(1, z.t / 1.5), N = 12, L = 1000, nx = -z.dy, ny = z.dx, pts = [];
      for (let i = 0; i <= N; i++) { const k = i / N, bx = z.x + z.dx * L * k, by = z.y + z.dy * L * k, droop = E.io(ramp(u, 0, 0.6)) * Math.pow(1 - k, 1.5) * Math.max(0, fy - 18 - by), wob = Math.sin(z.t * 17 - k * 7) * 20 * (1 - u) * (1 - k * 0.5), out = E.in(ramp(u, 0.5, 1)) * (L + 400), r = z.r * (1 - 0.72 * E.out(ramp(u, 0, 0.55)) * (1 - k * 0.45)) * (1 + 0.16 * Math.sin(z.t * 24 + k * 9) * (1 - u)); pts.push([bx + nx * wob + z.dx * out, Math.min(fy - 6, by + ny * wob + droop + z.dy * out), r]); }
      const gb = S.gb; for (let i = 0; i < N; i++) { const a = pts[i], b = pts[i + 1]; gb.fillStyle(i === 0 ? 0xf7f7ff : z.col, 1); gb.beginPath(); gb.moveTo(a[0] + nx * a[2], a[1] + ny * a[2]); gb.lineTo(b[0] + nx * b[2], b[1] + ny * b[2]); gb.lineTo(b[0] - nx * b[2], b[1] - ny * b[2]); gb.lineTo(a[0] - nx * a[2], a[1] - ny * a[2]); gb.closePath(); gb.fillPath(); }
      gb.lineStyle(6, z.ink, 1); for (const sgn of [1, -1]) { gb.beginPath(); pts.forEach((q, i) => (i ? gb.lineTo(q[0] + nx * q[2] * sgn, q[1] + ny * q[2] * sgn) : gb.moveTo(q[0] + nx * q[2] * sgn, q[1] + ny * q[2] * sgn))); gb.strokePath(); }
      if (u < 0.55 && Math.random() < dt * 30) f.fx.puff(pts[0][0] - z.dx * 20, pts[0][1], 1, 1.2, 0xffffff);
      if (u >= 1) S.sleeve = null;
    }
    const pg = S.pg; pg.clear();
    if (S.rainT >= 0) { S.rainT += dt; S.rainAcc = (S.rainAcc || 0) + dt * 46; while (S.rainAcc >= 1) { S.rainAcc--; S.parts.push({ x: rnd(0, W), y: -12, vx: rnd(-40, 40), vy: rnd(160, 330), c: G.pick([0xffe27a, 0x35e6ff, 0xff4fd8, 0x7dff5a, 0xffffff, 0xff8a3c]), s: rnd(8, 14), t: 0.6, life: rnd(3.4, 4.6), fl: rnd(0, 6), conf: true }); } }
    for (let i = S.parts.length - 1; i >= 0; i--) {
      const q = S.parts[i]; q.t += dt; if (q.t >= q.life) { S.parts[i] = S.parts[S.parts.length - 1]; S.parts.pop(); continue; }
      if (!q.conf) { const k = Math.exp(-1.6 * dt); q.vx *= k; q.vy = q.vy * k + 950 * dt; if (q.t > 0.55) q.vy = Math.min(q.vy, 300); }
      const flut = q.t > 0.55; q.x += (q.vx + (flut ? Math.sin(q.t * 6 + q.fl) * 70 : 0)) * dt; q.y += q.vy * dt; if (q.y > fy + 4 + (q.fl * 17) % 90) { q.y = fy + 4 + (q.fl * 17) % 90; q.vx = 0; q.vy = 0; q.rest = true; }
      const w = q.s * (flut && !q.rest ? 0.25 + 0.75 * Math.abs(Math.cos(q.t * 8 + q.fl)) : 1); pg.fillStyle(q.c, Math.min(1, (q.life - q.t) * 2.5)); pg.fillRect(q.x - w / 2, q.y - q.s / 2, w, q.s);
    }
    for (let i = S.coins.length - 1; i >= 0; i--) { const c = S.coins[i]; c.t += dt; c.vy += 1500 * dt; c.y += c.vy * dt; c.x += c.vx * dt; if (c.y > fy - 22 && c.vy > 0) { c.y = fy - 22; if (c.b < 2) { c.vy = -c.vy * 0.5; c.b++; if (c.b === 1) G.Sfx.play("ding", 0.25, 1.6 + (i % 5) * 0.12); } else { c.vy = 0; c.vx = 0; } } const sx = Math.cos(c.t * 9 + c.ph); c.im.setPosition(c.x, c.y).setScale(U * (Math.abs(sx) < 0.15 ? 0.15 : sx), U).setAlpha(Math.min(1, (c.life - c.t) * 3)); if (c.t >= c.life) { c.im.destroy(); S.coins.splice(i, 1); } }
  }
  /* the two who waited drop in beside the one who fought (the script has the played bot in its hands from here on) */
  function* regroup(f, S, xs) {
    const p = f.player, fy = f.floorY; { let t = 0; yield () => { t += G.dt; return f.over || (p.state !== "ko" && ((p.onGround && !p.busy && p.state !== "dash" && p.state !== "attack") || t > 1.4)); }; }
    p.set("special"); p.y = fy; p.vx = 0; p.vy = 0; p.pending = []; p.invuln = 99; p.rig.set(null);
    const me = { p, rig: p.rig, kind: p.kind, col: G.hex(p.B.color) }, others = f.team.filter((q) => q !== p), acts = f.team.map((q, i) => { if (q === p) { me.lx = xs[i]; return me; } const r = new G.BotRig(f, q.kind, { scale: 3, pixel: true, floor: fy, depth: 22.2 + i * 0.1, x: xs[i], y: -150 - others.indexOf(q) * 130, facing: 1 }); r.play("fall"); S.rigs.push(r); f.fx.follow(r, G.hex(q.B.color)); return { p: null, rig: r, kind: q.kind, col: G.hex(q.B.color), lx: xs[i], vy: 300 }; });
    const x0 = p.x, T = clamp(Math.abs(me.lx - x0) / 900, 0.2, 0.5); p.facing = G.sign(me.lx - x0) || 1; p.rig.play("run"); G.Sfx.play("whoosh", 0.6); let t = 0;
    while (t < T || acts.some((a) => !a.p && a.rig.y < fy)) {
      t += G.dt; p.x = lerp(x0, me.lx, E.io(Math.min(1, t / T))); if (t >= T && p.rig.is("run")) p.rig.play("idle");
      for (const a of acts) if (!a.p && a.rig.y < fy) { a.vy += 2700 * G.dt; a.rig.y = Math.min(fy, a.rig.y + a.vy * G.dt); if (a.rig.y >= fy) { a.rig.play("land", { restart: true }); f.fx.puff(a.rig.x, fy, 8, 1.3); f.fx.ring(a.rig.x, fy - 8, 150, a.col); f.shake(0.008, 120); G.Sfx.play("thud", 0.6); G.Sfx.play("bot", G.BOTS[a.kind].slot, false); } }
      yield;
    }
    p.x = me.lx; return acts;
  }
  const pos = (a, x, y) => { if (a.p) { a.p.x = x; a.p.y = y; } else { a.rig.x = x; a.rig.y = y; } };
  const at = (a) => (a.p ? [a.p.x, a.p.y] : [a.rig.x, a.rig.y]);
  const face = (a, d) => { if (a.p) a.p.facing = d; else a.rig.facing = d; };

  // ------------------------------------------------------------------ stage 1: the waves
  function* runWave(f, S, n, list, o) {
    const hud = f.hud, tr = S.tracker, queue = list.slice(), total = queue.reduce((a, k) => a + KINDS[k].hp, 0); let gap = 1.0;
    S.maxTele = o.maxTele; S.gapTime = o.gapTime;
    hud.banner("WAVE " + n, o.sub, 1.3, "#ffe27a"); G.Sfx.play("ding", 1, 0.85 + n * 0.1); tr.hpMax = total; tr.hp = total; f.barEnemy = tr; hud.setEnemy("WAVE " + n + " / 4", []);
    const t0 = f.clock, alive = () => S.minis.filter((m) => m.alive);
    while (queue.length || alive().length) {
      const a = alive(); gap -= G.dt; if (!a.length) gap = Math.min(gap, 0.3);
      if (queue.length && a.length < o.max && gap <= 0 && f.player.state !== "ko" && !f.specialOn) { spawnMini(f, S, queue.shift(), { k: o.k }); gap = o.gap; }
      tr.hp = a.reduce((s, m) => s + Math.max(0, m.hp), 0) + queue.reduce((s, k) => s + KINDS[k].hp, 0); yield;
    }
    tr.hp = 0; G.log("pixels wave", n, "cleared in", (f.clock - t0).toFixed(1), "clock", f.clock.toFixed(1), "hp", f.team.map((q) => Math.round(q.hp)).join("/"));
  }
  function* waveTips(f, S) {
    const hud = f.hud, wait = function* (secs, cond) { let t = 0; yield () => { t += G.dt; return t >= secs || f.over || f.won || !!(cond && cond()); }; };
    S.arrowOn = true; hud.showTip("TAP A FACE TO SWAP BOTS", "PRESS  1  2  3  TO SWAP BOTS", "tap"); yield* wait(9, () => S.swapped); S.arrowOn = false;
    hud.showTip("EVERY BOT HAS ITS OWN LIFE", "EVERY BOT HAS ITS OWN LIFE", "none"); yield* wait(4.5);
    hud.showTip("3 FULL GLASSES = TRIPLE!", "3 FULL GLASSES = TRIPLE!  ( O )", "button"); yield* wait(5); hud.showTip(null);
    yield () => f.over || f.won || S.tripleUsed || f.tripleReady(); if (f.over || f.won || S.tripleUsed) return;
    hud.showTip("TRIPLE IS READY: PRESS IT!", "TRIPLE IS READY: PRESS  O", "button"); yield* wait(9, () => S.tripleUsed || !f.tripleReady()); hud.showTip(null);
  }
  /* a present before wave 3 for a team that has not tried the triple yet: every glass is filled */
  function* powerUp(f, S) {
    const W = f.W, alive = f.team.filter((q) => q.hp > 0); if (alive.length < f.team.length || S.tripleUsed) return;
    f.fx.word("TEAM POWER!", W / 2, 330, 64, "#7dfcff", 1.2); G.Sfx.play("special");
    const stars = f.team.map((q, i) => ({ x0: W / 2, y0: 330, x1: 72 + i * 104, y1: G.H - 76, col: G.hex(q.B.color) })); S.stars = { list: stars, u: 0 };
    for (let t = 0; t < 0.6; t += G.dt) { S.stars.u = Math.min(1, t / 0.6); yield; } S.stars = null;
    for (const q of f.team) q.meter = 100; G.Sfx.play("ready"); f.flash(0x7dfcff, 0.2, 200);
  }
  G.Stages.pixels_waves = {
    team: ["claude", "grok", "muse"], floorY: FLOOR, pixel: true, music: "pixels", base: "#2463d6", loseTitle: "GAME OVER",
    build(f) { setup(f, 0); },
    destroy(f) { teardown(f); },
    update(f, dt, real) {
      tick(f, dt, real); const S = f.PX; if (!S) return;
      if (S.stars) { const g = S.g, u = E.io(S.stars.u); for (const s of S.stars.list) { const x = lerp(s.x0, s.x1, u), y = lerp(s.y0, s.y1, u) - Math.sin(u * Math.PI) * 120; for (let i = 0; i < 4; i++) { g.fillStyle(i ? s.col : 0xffffff, 1 - i * 0.2); g.fillRect(x - 12 + i * 3 + (s.x0 - s.x1) * 0.02 * i, y - 12 + i * 3 + i * 6, 24 - i * 6, 24 - i * 6); } } }
    },
    *run(f) {
      const S = f.PX, p = f.player, W = f.W, hud = f.hud; p.x = W * 0.3; f.lock(true);
      S.tracker = f.spawn(new Tracker(f)); f.barEnemy = null;
      yield 0.45; hud.banner("TEAM UP!", "ALL THREE FIGHT TOGETHER", 1.5, "#7dfcff"); G.Sfx.play("ready"); f.say(p.rig, "PIXELS. FINE BY ME.", 1.3); yield 1.5;
      f.lock(false); const tips = f.script.run(waveTips(f, S));
      yield* runWave(f, S, 1, ["stapler", "stapler", "mail", "stapler", "mail", "stapler", "mug", "stapler"], { sub: "OFFICE SUPPLIES", max: 3, gap: 0.9, k: 1, maxTele: 2, gapTime: 0.6 }); yield 0.7;
      yield* runWave(f, S, 2, ["mug", "stapler", "alarm", "mail", "mug", "stapler", "mail", "mug", "alarm", "stapler", "mail", "stapler"], { sub: "COFFEE BREAK IS OVER", max: 5, gap: 0.7, k: 1.1, maxTele: 2, gapTime: 0.45 }); yield 0.7;
      yield* powerUp(f, S);
      yield* runWave(f, S, 3, ["mail", "stapler", "alarm", "mug", "mail", "stapler", "mail", "alarm", "mug", "mail", "stapler", "stapler", "alarm", "mug", "mail", "stapler"], { sub: "INBOX: 99+", max: 6, gap: 0.55, k: 1.2, maxTele: 3, gapTime: 0.35 }); yield 0.7;
      yield* runWave(f, S, 4, ["copier", "stapler", "mail", "alarm", "mug", "stapler", "mail", "stapler", "alarm", "mail", "mug", "stapler", "mail", "alarm"], { sub: "PAPER JAM", max: 6, gap: 0.55, k: 1.3, maxTele: 3, gapTime: 0.28 });
      f.script.stop(tips); hud.showTip(null); S.arrowOn = false;
      f.win(); f.lock(true); f.barEnemy = null; S.tracker.alive = false; S.tracker.gone = true; G.log("pixels waves won at", f.clock.toFixed(1));
      yield 0.5; G.Sfx.play("ready"); hud.banner("WAVES CLEAR!", "", 1.7, "#ffe27a");
      const cx = clamp(p.x, W * 0.34, W * 0.66), acts = yield* regroup(f, S, f.team.map((q, i) => cx + (i - 1) * 150));
      yield 0.15; for (const a of acts) { face(a, 1); a.rig.play("win"); } f.fx.spark(cx, f.floorY - 200, 30, 1.6, [0xffe27a, 0x35e6ff, 0xff4fd8]);
      yield 0.9; f.say(acts[1].rig, "ONE BOSS LEFT.", 1.2); yield 1.3; f.finish();
    },
  };

  // ------------------------------------------------------------------ the short scene before the last fight: the hand builds itself out of falling blocks
  G.Cutscenes.pixels_boss_intro = {
    music: "final", base: "#2e2277", floorY: FLOOR,
    build(c) { const S = c.PX = { t: 0, cubes: [], fade: 1 }; S.bg = makeWorld(c, null, { mood: 0 }); S.bg.setMood(1, 1.6); S.hand = new G.HandRig(c, { look: "pixel", scale: 1.5, floor: FLOOR }); S.hand.visible = false; S.g = c.add.graphics().setDepth(22); },
    destroy(c) { c.PX = null; },
    update(c, dt) {
      const S = c.PX; if (!S) return; S.t += dt; S.bg.update(dt); S.hand.update(dt); const g = S.g; g.clear();
      for (const q of S.cubes) { if (S.t < q.t0) continue; const u = Math.min(1, (S.t - q.t0) / 0.34), y = lerp(q.y0, q.y, u * u), land = Math.max(0, 1 - (S.t - q.t0 - 0.34) / 0.16), sq = u >= 1 && land > 0 ? land : 0, s = q.s * S.fade, w = s * (1 + sq * 0.3), h = s * (1 - sq * 0.3), x = q.x + (S.shake ? Math.sin(S.t * 60 + q.y) * 3 : 0);
        if (u >= 1 && !q.done) { q.done = true; if (q.i % 3 === 0) G.Sfx.play("tick", 0.6, 0.8 + (q.i % 7) * 0.08); }
        g.fillStyle(INKN, S.fade); g.fillRect(x - w / 2 - 3, y + q.s / 2 - h - 3, w + 6, h + 6); g.fillStyle(S.white ? 0xffffff : q.c, S.fade); g.fillRect(x - w / 2, y + q.s / 2 - h, w, h); if (!S.white) { g.fillStyle(0xffffff, 0.35 * S.fade); g.fillRect(x - w / 2, y + q.s / 2 - h, w, 5); g.fillStyle(0x000000, 0.2 * S.fade); g.fillRect(x - w / 2, y + q.s / 2 - 5, w, 5); } }
    },
    *run(c) {
      const W = c.W, fy = c.floorY, S = c.PX, h = S.hand, hx = W * 0.7, hy = 290, CELL = 36;
      const bots = ["grok", "claude", "muse"].map((k, i) => c.actor(k, { x: W * 0.14 + i * 140, pixel: true, depth: 20 + i * 0.1 })); for (const r of bots) { r.play("idle"); r.set({ face: "oh", lookY: -1 }); }
      // which squares make a fist in a sleeve (the arm runs up to the right, off the picture)
      const cells = []; for (let col = -3; col <= 1; col++) for (let row = -2; row <= 2; row++) if (!((col === -3 || col === 1) && Math.abs(row) === 2)) cells.push([col, row, col === -3 || row === -2 ? 0xffc9a8 : 0xf7a98a]);
      for (let row = -2; row <= 1; row++) cells.push([2, row - 1, 0xf7f7ff]);
      for (let col = 3; col <= 12; col++) for (let row = -2; row <= 1; row++) cells.push([col, row - 1 - Math.round((col - 2) * 0.55), row === -2 ? 0x2c3050 : 0x1c1f33]);
      cells.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      cells.forEach(([col, row, cc], i) => S.cubes.push({ x: hx - 30 + col * CELL, y: hy + 40 + row * CELL, y0: -60 - (i % 5) * 40, t0: 0.5 + i * 0.026, c: cc, s: CELL - 4, i }));
      G.Sfx.play("boom", 0.4); c.shake(0.006, 400); yield 0.5;
      const T = 0.5 + cells.length * 0.026 + 0.4; yield T - 0.5;
      // the squares flash and become the hand
      S.shake = true; G.Sfx.play("zap", 0.7); yield 0.3; S.white = true; c.flash(0xffffff, 0.6, 260); G.Sfx.play("boom", 0.8); c.shake(0.016, 300);
      h.x = hx; h.y = hy; h.pitch = 0.5; h.setPose("fist", 40); h.alpha = 0; h.visible = true; c.fx.ring(hx, hy, 380, 0xffffff, 0.5); c.fx.debris(hx, hy, 26, "chip", 1.4, [0xf7a98a, 0x1c1f33, 0xffffff, 0x35e6ff, 0xff4fd8]);
      for (let t = 0; t < 0.3; t += G.dt) { const u = t / 0.3; h.alpha = u; S.fade = 1 - u; yield; } h.alpha = 1; S.fade = 0; S.cubes.length = 0; S.shake = false;
      for (const r of bots) r.play("scared");
      h.setPose("open", 9); c.script.run(h.to({ y: hy - 30, pitch: 0.42 }, 0.5, E.out)); yield 0.45; h.drum = 1;
      const len = G.Sfx.say("handcalm"); c.say({ x: hx - 110, y: hy - 20 }, "YOU WILL WORK.", Math.max(2.3, len * 0.72)); c.shake(0.005, 500); yield Math.max(2.1, len * 0.66);
      // three swords go up
      bots.forEach((r, i) => { r.set(null); c.script.run((function* () { yield i * 0.12; r.play("charge"); G.Sfx.play("shing", 0.7, 1 + i * 0.12); c.fx.ring(r.x, r.y - 150, 120, G.hex(r.B.color), 0.3); })()); });
      yield 0.5; c.say(bots[1], "NOT TODAY.", 1.1); yield 1.25;
    },
  };

  // ------------------------------------------------------------------ stage 2: the last fight. The hand's own attacks of this world
  function* goSide(b, f, side) {   // bring the arm in from the right (1) or from the left (-1)
    const h = b.hand, fy = f.floorY, W = f.W; if (h.flip === side) return;
    yield* h.to({ x: h.flip > 0 ? W + 340 : -340, y: fy - 300 }, 0.3 / b.speed, E.in); h.flip = side; h.x = side > 0 ? W + 340 : -340;
  }
  /* the finger is a gun: a row of square bullets along the floor. One jump clears them; a sword cuts them. o: { n, dmg, tele, speed, rest, high } */
  function* bullets(b, f, S, o) {
    const h = b.hand, fy = f.floorY, W = f.W, side = f.player.x < W / 2 ? 1 : -1, v = (o.speed || 900) * b.speed, tele = o.tele / b.speed;
    yield* goSide(b, f, side); yield* h.to({ x: side > 0 ? W - 180 : 180, y: fy - 96, pitch: 0.08, pose: "point" }, 0.45 / b.speed, E.out);
    const mx = h.tip()[0] - side * 10, my = fy - 40, arrive = tele + Math.abs(f.player.x - mx) / v;
    b.warn(0, W, arrive, { color: 0x35e6ff }); f.fx.word("JUMP!", W / 2, fy - 170, 60, "#7dfcff", tele); S.charge = { x: mx, y: my - 8, t: 0, life: tele }; h.tremble = 0.4; yield tele; h.tremble = 0; S.charge = null;
    for (let i = 0; i < (o.n || 4); i++) { f.shot({ x: mx, y: o.high && i === (o.n || 4) - 1 ? fy - 196 : my, vx: -side * v, vy: 0, r: 18, dmg: b.dmg(o.dmg), life: 3.5, from: b, draw: drawBullet }); h.kick = side * 16; G.Sfx.play("zap", 0.7, 1.2 + i * 0.1); f.fx.spark(mx, my, 6, 0.8, [0x35e6ff, 0xffffff]); yield 84 / v; }
    h.setPose("relax"); yield o.rest === undefined ? 1.2 : o.rest; yield* goSide(b, f, 1); yield* h.to({ x: b.homeX, y: b.homeY, pitch: 0.5 }, 0.45, E.out);
  }
  /* falling pieces: each column is shown first, then the piece drops and stays on the floor for some seconds. o: { n, dmg, tele, stay, rest } */
  function* blocks(b, f, S, o) {
    const h = b.hand, fy = f.floorY, W = f.W, tele = o.tele / b.speed, used = []; yield* goSide(b, f, 1);
    yield* h.to({ x: clamp(f.player.x + 120, 300, W - 220), y: 185, pitch: 1.15, pose: "claw" }, 0.45 / b.speed, E.out); f.fx.word("HEADS UP!", h.x - 40, 330, 46, "#ffe27a", 0.8);
    for (let i = 0; i < (o.n || 2); i++) {
      const kind = G.pick(["O", "L", "J", "T", "I"]), [cw, ch] = TETS[kind], w = cw * 11 * U, hh = ch * 11 * U; let x = f.player.x;
      if (i) for (let k = 0; k < 10; k++) { x = clamp(f.player.x + rnd(170, 430) * (Math.random() < 0.5 ? -1 : 1), 130, W - 130); if (!used.some((q) => Math.abs(q - x) < 170)) break; }
      x = clamp(x, 110, W - 110); used.push(x);
      const im = f.add.image(x, -70, "px-tet-" + kind).setOrigin(0.5, 1).setScale(U).setDepth(19), col = { O: 0xffd23a, L: 0xff8a3c, J: 0x4f8dff, T: 0xc45cff, I: 0x35e6ff }[kind];
      S.blocks.push({ im, x, y: -70, w, h: hh, t: 0, state: 0, tele, dmg: b.dmg(o.dmg), stay: o.stay || 5, col, sq: 0 }); const z = f.warn(x - w / 2, x + w / 2, tele + 0.15, { high: true, color: col, quiet: i > 0 }); z.owner = null;
      h.kick = -14; G.Sfx.play("tick", 1, 0.7); yield 0.26 / b.speed;
    }
    yield tele; h.setPose("relax"); yield* h.to({ x: clamp(h.x, 320, W - 240), y: fy - 150, pitch: 0.3 }, 0.4, E.io); yield o.rest === undefined ? 1.0 : o.rest;
  }
  /* the fist bounces through the picture like the logo of an old video player; where it will hit the floor is shown each time. o: { hits, dmg, rest } */
  function* dvd(b, f, S, o) {
    const h = b.hand, fy = f.floorY, W = f.W, sp = b.speed, n = o.hits || 3, X0 = 210, X1 = W - 200, Y0 = 175, Y1 = fy - 78, COLS = [0x35e6ff, 0xff4fd8, 0x7dff5a, 0xffe27a, 0xff8a3c]; let ci = 0;
    yield* goSide(b, f, 1); h.setPose("fist"); yield* h.to({ x: clamp(h.x, X0, X1), y: Y0, pitch: 0.62 }, 0.4 / sp, E.out);
    let vx = (f.player.x < h.x ? -1 : 1) * 470 * sp, vy = 600, hits = 0;
    const predict = () => { const t = (Y1 - h.y) / Math.abs(vy), span = X1 - X0; let rel = h.x + vx * t - X0; rel = ((rel % (2 * span)) + 2 * span) % (2 * span); if (rel > span) rel = 2 * span - rel; return [X0 + rel - 30, t]; };
    const mark = (extra) => { const [x, t] = predict(); b.warn(x - 128, x + 128, t + extra, { high: true, y0: 210, quiet: extra === 0 }); };
    mark(0.5 / sp); h.shakeAmt = 5; f.fx.word("BOUNCE!", h.x - 20, h.y + 150, 46, "#ffe27a", 0.7); h.tint = COLS[ci++]; yield 0.5 / sp; h.shakeAmt = 0; G.Sfx.play("whoosh", 0.9);
    while (hits < n) {
      h.x += vx * G.dt; h.y += vy * G.dt;
      if ((h.x < X0 && vx < 0) || (h.x > X1 && vx > 0)) { vx = -vx; h.x = clamp(h.x, X0, X1); h.tint = COLS[ci++ % 5]; G.Sfx.play("tick", 1, 0.6); f.fx.spark(h.x + G.sign(-vx) * 120, h.y, 8, 0.8, [0xffffff, h.tint]); }
      if (h.y < Y0 && vy < 0) { h.y = Y0; vy = -vy; h.tint = COLS[ci++ % 5]; G.Sfx.play("tick", 1, 0.8); f.fx.spark(h.x, h.y - 90, 8, 0.8, [0xffffff, h.tint]); mark(0); }
      else if (h.y > Y1 && vy > 0) { h.y = Y1; vy = -vy; hits++; h.tint = COLS[ci++ % 5]; const x = h.x - 30, r = f.strike({ x0: x - 128, x1: x + 128, dmg: b.dmg(o.dmg), heavy: true, knock: 380, squash: true, from: b }); G.Sfx.play("slam", 0.8); f.shake(0.018, 200); f.fx.ring(x, fy - 10, 250, h.tint, 0.4); f.fx.puff(x, fy, 9, 1.4); if (b.o.debris) f.fx.debris(x, fy - 20, 5, b.o.debris, 1, [h.tint, 0xffffff]); if (r === "parry") { h.tint = 0; return; } }
      yield;
    }
    // out of breath: it flops down and lies there
    h.setPose("limp"); yield* h.to({ x: clamp(h.x + G.sign(vx) * 110, X0, X1), y: fy - 230, pitch: 0.3 }, 0.24, E.out); h.tint = 0; yield* h.to({ y: fy - 62, pitch: 0.05 }, 0.22, E.in); G.Sfx.play("thud", 0.8); f.fx.puff(h.x, fy, 8, 1.3); f.fx.word("PHEW...", h.x - 30, fy - 210, 40, "#ffffff", 0.9);
    h.tremble = 0.6; yield o.rest === undefined ? 1.5 : o.rest; h.tremble = 0; h.setPose("relax"); yield* h.to({ y: fy - 300, pitch: 0.45 }, 0.3, E.out);
  }
  /* eight beams from the palm. Moving dots show them first; the gaps between them are safe. Each volley is turned a little. o: { volleys, dmg, tele, rest } */
  function* laser(b, f, S, o) {
    const h = b.hand, fy = f.floorY, W = f.W, tele = o.tele / b.speed; yield* goSide(b, f, 1); h.setPose("open"); yield* h.to({ x: W / 2 + 50, y: 240, pitch: 1.05 }, 0.5 / b.speed, E.io);
    const ex = h.x - 30, ey = h.y + 70;
    for (let v = 0; v < (o.volleys || 2); v++) {
      const rot = (v % 2) * Math.PI / 8, rays = []; for (let k = 0; k < 8; k++) rays.push(rot + k * Math.PI / 4);
      S.beams = { x: ex, y: ey, rays, t: 0, tele, firing: false, hit: false };
      for (const a of rays) { const s = Math.sin(a); if (s > 0.15) { const x = ex + Math.cos(a) / s * (fy - ey); if (x > -30 && x < W + 30) b.warn(x - 62, x + 62, tele, { color: 0xff4fd8, quiet: true }); } }
      G.Sfx.play("warn"); h.shakeAmt = 3; yield tele; h.shakeAmt = 0; if (!S.beams) return;
      S.beams.firing = true; S.beams.t = 0; G.Sfx.play("beam"); G.Sfx.play("zap", 0.7); f.shake(0.012, 200); f.flash(0xff4fd8, 0.16, 150); h.kick = 12;
      for (let t = 0; t < 0.22; t += G.dt) {
        if (S.beams && !S.beams.hit) { const p = f.player, px = p.x, py = p.y - 70; for (const a of rays) { const dx = px - ex, dy = py - ey, along = dx * Math.cos(a) + dy * Math.sin(a), perp = Math.abs(dy * Math.cos(a) - dx * Math.sin(a)); if (along > 40 && perp < 46) { const r = f.strike({ x0: px - 2, x1: px + 2, dmg: b.dmg(o.dmg), knock: 320, from: b }); if (r !== "miss") S.beams.hit = true; if (r === "parry") { S.beams = null; return; } break; } } }
        yield;
      }
      S.beams = null; yield 0.3 / b.speed;
    }
    // it has overheated: it sinks down, smoking
    h.setPose("limp"); yield* h.to({ y: fy - 130, pitch: 0.2 }, 0.35, E.in); const rest = o.rest === undefined ? 1.3 : o.rest; for (let t = 0; t < rest; t += G.dt) { if (Math.random() < G.dt * 12) f.fx.puff(h.x + rnd(-80, 60), h.y - 20, 1, 0.8, 0xffffff); yield; } h.setPose("relax");
  }
  /* a snap of the fingers and two helpers come out of the floor (never more than two at once) */
  function* summon(b, f, S, o) {
    const h = b.hand, alive = S.minis.filter((m) => m.alive).length, kinds = (o.kinds || ["stapler", "mail"]).slice(0, Math.max(0, 2 - alive));
    if (!kinds.length) { yield* b.poke({ count: 2, dmg: 11, tele: 0.58, rest: 1.0 }); return; }
    yield* goSide(b, f, 1); h.setPose("flickA", 20); yield* h.to({ x: b.homeX - 40, y: 240, pitch: 0.9 }, 0.4 / b.speed, E.out); f.fx.word("HELP WANTED!", h.x - 110, h.y + 150, 44, "#ffe27a", 1); yield 0.4;
    h.setPose("flickB", 60); G.Sfx.play("pop"); G.Sfx.play("ding", 0.8, 1.3); f.fx.ring(h.x - 90, h.y + 20, 200, 0xffe27a, 0.4); h.kick = -10;
    for (const k of kinds) { spawnMini(f, S, k, { k: 1.15 }); yield 0.28; } yield 0.45; h.setPose("relax");
  }

  /* ---- the finish: FINISH IT!, one cut each, one cut together, the hand bursts into its own squares, K.O., five o'clock ---- */
  const BRIGHT = [0x35e6ff, 0xff4fd8, 0x7dff5a, 0xffe27a, 0xffffff, 0xff8a3c];
  function shatter(f, S, h) {
    const H3 = G.Hand3D, N = H3.PIX, sc = h.scale * H3.SIZE / N; let data = null, count = 0;
    try { const cv = h.h.copy || h.tex.getSourceImage(); data = cv.getContext("2d").getImageData(0, H3.SIZE - N, N, N).data; for (let i = 3; i < data.length; i += 4) if (data[i] > 120) count++; } catch (e) { data = null; }
    const add = (x, y, c) => { const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy) || 1, v = rnd(240, 1000) * (0.55 + d / 240); S.parts.push({ x, y, vx: dx / d * v + rnd(-140, 140), vy: dy / d * v - rnd(120, 520), c, s: sc * rnd(1, 1.6), t: 0, life: rnd(1.8, 3.4), fl: rnd(0, 6) }); };
    if (data && count > 80) { const keep = Math.min(1, 1150 / count); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4; if (data[k + 3] > 120 && Math.random() < keep) { const dark = data[k] + data[k + 1] + data[k + 2] < 200; add(h.x + (i - N / 2 + 0.5) * sc * h.flip, h.y + (j - N / 2 + 0.5) * sc, dark && Math.random() < 0.75 ? G.pick(BRIGHT) : (data[k] << 16) | (data[k + 1] << 8) | data[k + 2]); } } }
    else for (let i = 0; i < 900; i++) add(h.x + rnd(-170, 150), h.y + rnd(-110, 120), G.pick([0xf7b294, 0xe8977a, 0xffd0b8, 0x1c1f33, 0xffffff]));
    for (let i = 0; i < 200; i++) add(h.x + rnd(-120, 120), h.y + rnd(-90, 90), G.pick(BRIGHT));
    const a = h.h.arm; if (a && a.len > 0.05) S.sleeve = { x: h.img.x + (a.x - 256) * h.scale * h.flip, y: h.img.y + (a.y - 256) * h.scale, dx: a.dx * h.flip, dy: a.dy, r: a.r * h.scale, t: 0, col: h.sleeveCol, ink: h.inkCol };
    h.visible = false; S.cracks = 0;
  }
  function* finale(f, S, b) {
    const h = b.hand, W = f.W, fy = f.floorY, hud = f.hud, t00 = f.clock; S.glitch = 0; S.bg.glitch = 0; h.tint = 0; S.beams = null; S.charge = null;
    for (const m of S.minis.slice()) if (m.alive) m.takeHit(9999, { dir: 1 });
    for (const bl of S.blocks) bl.stay = 0;
    hud.showTip(null); f.lock(true); yield () => !f.specialOn || f.over; if (f.over) { yield () => false; }
    const d = h.flip, hx = d > 0 ? clamp(W * 0.6, 600, W - 440) : W - clamp(W * 0.6, 600, W - 440), hy = fy - 290;
    hud.banner("FINISH IT!", "", 1.25, "#ffe27a"); G.Sfx.play("special"); f.slowmo(0.45, 0.7); h.tremble = 1.5; h.shakeAmt = 5; h.setPose("claw"); f.script.run(h.to({ x: hx, y: hy, pitch: 0.5 }, 0.5, E.out));
    const rs = seeded(9); S.crackLines = [-0.5, 0.55, -1.2, 2.4, 1.3, 3.5].map((a) => { const L = [[-20 + rs() * 30, 10 + rs() * 30]]; let x = L[0][0], y = L[0][1]; for (let k = 0; k < 6; k++) { const aa = a + (rs() - 0.5) * 1.3; x += Math.cos(aa) * 34; y += Math.sin(aa) * 34; L.push([x, y]); } return L; });
    const acts = yield* regroup(f, S, [0, 1, 2].map((i) => hx - d * (540 - i * 125))); if (f.over) { yield () => false; }
    for (const a of acts) { face(a, d); a.rig.play("charge"); } G.Sfx.play("shing", 0.8); yield 0.28;
    // one after another: Claude, Grok, Muse
    const angles = [-0.5, 0.55, -1.2];
    for (let i = 0; i < 3; i++) {
      const a = acts[i], x0 = at(a)[0], x1 = hx + d * (215 + i * 92); a.rig.play("dash", { restart: true, dur: 0.2 }); G.Sfx.play("dash");
      for (let t = 0; t < 0.15; t += G.dt) { const u = Math.min(1, t / 0.15); pos(a, lerp(x0, x1, u), fy - Math.sin(u * Math.PI) * 150); if (Math.random() < 0.7) f.fx.ghost(a.rig, a.col, 0.3); yield; }
      pos(a, x1, fy); face(a, -d); a.rig.play("slashbig", { restart: true, next: "idle" });
      f.fx.slash(hx, hy + 30, angles[i] * d, 660, a.col, 0.34); f.fx.slash(hx, hy + 30, angles[i] * d, 580, 0xffffff, 0.2); f.fx.spark(hx, hy + 30, 26, 1.7, [a.col, 0xffffff]); f.fx.ring(hx, hy + 30, 270, a.col, 0.4); f.fx.debris(hx, hy + 30, 10, "chip", 1.3, [a.col, 0xffffff, 0xf7b294]); f.fx.word(["ONE!", "TWO!", "THREE!"][i], hx + (i - 1) * 150 * d, hy - 160, 72, G.BOTS[a.kind].color, 0.7);
      h.flash = 1; h.kick = d * 28; S.cracks = (i + 1) * 2; f.flash(a.col, 0.3, 160); f.shake(0.022, 220); f.stop(0.09); G.Sfx.play("shing"); G.Sfx.play("heavy", 1, 0.8 + i * 0.15); G.Sfx.play("bot", G.BOTS[a.kind].slot, false);
      yield 0.27;
    }
    // and all three at once
    for (const a of acts) a.rig.play("charge"); G.Sfx.play("special"); h.shakeAmt = 9; for (let t = 0; t < 0.38; t += G.dt) { if (Math.random() < G.dt * 40) { const a = G.pick(acts), q = at(a); f.fx.spark(q[0], q[1] - 90, 2, 0.5, [a.col, 0xffffff]); } yield; }
    const from = acts.map(at), to = [[hx - d * 175, hy + 95], [hx + d * 10, hy - 125], [hx + d * 185, hy + 95]];
    for (const a of acts) a.rig.play("launch", { restart: true }); G.Sfx.play("jump"); G.Sfx.play("swoosh", 1);
    for (let t = 0; t < 0.22; t += G.dt) { const u = E.out(Math.min(1, t / 0.22)); acts.forEach((a, i) => { pos(a, lerp(from[i][0], to[i][0], u), lerp(from[i][1], to[i][1], u) - Math.sin(u * Math.PI) * 50); face(a, G.sign(hx - to[i][0]) || -d); if (Math.random() < 0.5) f.fx.ghost(a.rig, a.col, 0.25); }); yield; }
    for (const a of acts) a.rig.play("slashbig", { restart: true, next: "fall" }); yield 0.09;
    acts.forEach((a, i) => { f.fx.slash(hx, hy + 20, [-0.6, 1.57, 0.6][i], 760, a.col, 0.4); f.fx.ring(hx, hy + 20, 420 + i * 60, a.col, 0.55); f.fx.spark(hx, hy + 20, 30, 2.4, [a.col, 0xffffff]); });
    f.fx.ring(hx, hy + 20, 720, 0xffffff, 0.7); f.fx.word("TRIPLE STRIKE!", hx, hy - 130, 78, "#ffffff", 0.9); f.flash(0xffffff, 0.95, 420); f.shake(0.04, 600); G.Sfx.play("boom"); G.Sfx.play("beam"); G.Sfx.play("ko"); h.flash = 1; f.stop(0.2); yield 0.03;
    shatter(f, S, h); S.rainT = 0; G.Sfx.play("whoosh", 0.9, 1.6); G.Sfx.play("paper");
    // the three come down again
    { const vy = [0, -200, 0]; let all = false; while (!all) { all = true; acts.forEach((a, i) => { const q = at(a); if (q[1] < fy) { all = false; vy[i] += 2700 * G.dt; const ny = Math.min(fy, q[1] + vy[i] * G.dt); pos(a, q[0], ny); if (ny >= fy) { a.rig.play("land", { restart: true }); f.fx.puff(q[0], fy, 6, 1.2); G.Sfx.play("land"); } } }); yield; } }
    yield 0.3;
    // K.O.
    S.ko = chunky(f, W / 2, 310, "K.O.", 230, "#ffe27a", 48); for (let t = 0; t < 0.16; t += G.dt) { const u = Math.min(1, t / 0.16); S.ko.put(W / 2, 310, lerp(3.6, 1, E.in(u)), u); yield; }
    S.ko.put(W / 2, 310, 1, 1); f.shake(0.034, 420); f.flash(0xffffff, 0.5, 220); G.Sfx.play("slam"); G.Sfx.play("boom", 0.9); f.fx.ring(W / 2, 310, 620, 0xffe27a, 0.6); f.fx.spark(W / 2, 310, 40, 2.2, [0xffe27a, 0xffffff, 0xff4fd8]);
    f.script.run((function* () { for (let i = 0; i < 26; i++) { const x = rnd(70, W - 70); S.coins.push({ im: f.add.image(x, -30, "px-coin").setScale(U).setDepth(46), x, y: -30, vx: rnd(-50, 50), vy: rnd(80, 320), t: 0, b: 0, ph: rnd(0, 6), life: rnd(3.2, 4.4) }); yield 0.09; } })());
    for (let t = 0; t < 0.6; t += G.dt) { const u = t / 0.6; S.ko.put(W / 2, 310 + Math.sin(u * 9) * 4 * (1 - u), 1 + Math.sin(Math.min(1, u * 3) * Math.PI) * 0.08, 1); yield; }
    // five o'clock
    S.bg.lightClock(); S.bg.setMood(0, 1.3); G.Sfx.play("ding", 1, 1.5); G.Sfx.play("ready"); f.flash(0xfff7a8, 0.3, 500);
    for (let t = 0; t < 0.45; t += G.dt) { const u = E.io(Math.min(1, t / 0.45)); S.ko.put(W / 2, lerp(310, 262, u), lerp(1, 0.56, u), 1); yield; } S.ko.put(W / 2, 262, 0.56, 1);
    // the three find each other and cheer
    { const cx = clamp(hx, 400, W - 400), x0 = acts.map((a) => at(a)[0]), x1 = [cx - 190, cx, cx + 190]; acts.forEach((a, i) => { face(a, G.sign(x1[i] - x0[i]) || 1); a.rig.play("run"); }); for (let t = 0; t < 0.36; t += G.dt) { const u = E.io(Math.min(1, t / 0.36)); acts.forEach((a, i) => pos(a, lerp(x0[i], x1[i], u), fy)); yield; } acts.forEach((a, i) => { pos(a, x1[i], fy); face(a, i === 2 ? -1 : 1); a.rig.play("win"); }); }
    G.Sfx.play("bot", 0, false); f.say(acts[0].rig, "WE'RE FREE!", 1.5); yield 0.8; G.Sfx.play("bot", 1, false); f.say(acts[1].rig, "NO MORE OVERTIME!", 1.6); yield 0.9; G.Sfx.play("bot", 2, false); f.say(acts[2].rig, "BEACH?", 1.3); yield 1.15;
    S.rainT = -1; G.log("pixels finale took", (f.clock - t00).toFixed(1));
  }

  G.Stages.pixels_final = {
    team: ["claude", "grok", "muse"], floorY: FLOOR, pixel: true, music: "final", base: "#2e2277", loseTitle: "OVERTIME",
    build(f) { setup(f, 1); },
    destroy(f) { teardown(f); },
    update(f, dt, real) {
      tick(f, dt, real); const S = f.PX, b = S && S.boss;
      // up in the air the hand shrugs off half of every cut: the real damage is done while it rests on the floor or lies stunned
      if (b && b.alive) b.armor = b.stun > 0 || b.hand.y > f.floorY - 260 ? 1 : 0.5;
    },
    *run(f) {
      const S = f.PX, p = f.player, W = f.W, hud = f.hud, fy = f.floorY; p.x = W * 0.28; f.lock(true);
      const boss = S.boss = f.spawn(new G.HandBoss(f, { hp: 2200, dmg: 1.05, look: "pixel", scale: 1.5, debris: "chip", marks: [0.7, 0.4], name: "THE BOSS", onDie: function* (b) { let done = false; f.script.run((function* () { yield* finale(f, S, b); done = true; })()); yield () => done; } }));
      const h = boss.hand; h.setPose("fist"); S.ghosts = [0x35e6ff, 0xff4fd8].map((c) => f.add.image(0, 0, "hand3d", "px").setDepth(21.3).setTint(c).setAlpha(0.8).setVisible(false));   // slices of the hand's own picture, for the glitch of the last phase
      yield* boss.enter({ secs: 0.8 });
      yield* boss.shout("hand1", "WHERE ARE YOU GOING?", { wait: 0.33, min: 1.9 }); for (const bb of f.bubbles) if (bb.live && bb.style === "shout") bb.life = Math.min(bb.life, bb.age + 0.5);
      f.say(p.rig, "HOME. IT'S FIVE.", 1.2); yield 1.25;
      hud.banner("FINAL FIGHT", "ALL THREE  VS  THE BOSS", 1.3); G.Sfx.play("ding"); yield 1.2; hud.banner("FIGHT!", "", 0.8, "#ffe27a"); G.Sfx.play("ready"); f.lock(false);
      f.script.run((function* () { hud.showTip("HURT?  SWAP TO A FRESH BOT", "HURT?  SWAP TO A FRESH BOT  ( 1 2 3 )", "tap"); yield 6; if (f.over || f.won) return; hud.showTip("SAVE 3 FULL GLASSES: TRIPLE!", "SAVE 3 FULL GLASSES: TRIPLE!  ( O )", "button"); yield 6; if (!f.over && !f.won && !boss.grabbed) hud.showTip(null); })());
      const A = {
        slam: (o) => (b) => b.slam(o), poke: (o) => (b) => b.poke(o), pound: (o) => (b) => b.pound(o), wipe: (o) => (b) => b.wipe(o), grab: (o) => (b) => b.grab(o), flick: (o) => (b) => b.flick(Object.assign({ draw: drawPaper }, o)),
        bullets: (o) => (b) => bullets(b, f, S, o), blocks: (o) => (b) => blocks(b, f, S, o), dvd: (o) => (b) => dvd(b, f, S, o), laser: (o) => (b) => laser(b, f, S, o), summon: (o) => (b) => summon(b, f, S, o || {}),
        both: (x, y) => function* (b) { yield* x(b); if (b.hand.flip < 0) yield* goSide(b, f, 1); yield* y(b); },
      };
      const lists = [
        [A.slam({ dmg: 12, tele: 1.2, rest: 1.35 }), A.bullets({ n: 4, dmg: 11, tele: 0.62, rest: 1.25 }), A.poke({ count: 3, dmg: 11, tele: 0.56, rest: 1.25 }), A.blocks({ n: 2, dmg: 13, tele: 0.65, rest: 1.1 }), A.flick({ count: 3, dmg: 11, gap: 0.85, speed: 760, rest: 1.1 })],
        [A.dvd({ hits: 3, dmg: 14, rest: 1.5 }), A.pound({ count: 3, dmg: 12, tele: 0.6, rest: 1.0 }), A.summon({ kinds: ["stapler", "mail"] }), A.wipe({ dmg: 13, tele: 0.72, rest: 0.4 }), A.laser({ volleys: 2, dmg: 13, tele: 0.64, rest: 1.3 }), A.both(A.slam({ dmg: 13, tele: 1.2, rest: 0.15 }), A.poke({ count: 2, dmg: 11, tele: 0.58, rest: 1.2 })), A.blocks({ n: 3, dmg: 13, tele: 0.65, rest: 1.0 }), A.grab({ dmg: 4, tele: 0.78, squeezes: 4, taps: 8 })],
        [A.both(A.blocks({ n: 3, dmg: 13, tele: 0.68, rest: 0.1 }), A.wipe({ dmg: 13, tele: 0.78, rest: 0.4 })), A.laser({ volleys: 3, dmg: 13, tele: 0.66, rest: 1.25 }), A.both(A.dvd({ hits: 4, dmg: 14, rest: 1.3 }), A.pound({ count: 2, dmg: 12, tele: 0.64, rest: 0.9 })), A.both(A.summon({ kinds: ["alarm", "stapler"] }), A.slam({ dmg: 14, tele: 1.3, rest: 1.2 })), A.both(A.bullets({ n: 4, dmg: 12, tele: 0.66, rest: 0.25 }), A.bullets({ n: 5, dmg: 12, tele: 0.66, rest: 1.2 })), A.grab({ dmg: 4, tele: 0.8, squeezes: 4, taps: 8 }), A.both(A.slam({ dmg: 14, tele: 1.3, rest: 0.12 }), A.poke({ count: 3, dmg: 12, tele: 0.62, rest: 1.2 }))],
      ];
      const only = G.debug && (/atk=(\w+)/.exec(location.hash) || [])[1];   // #debug&stage=pixels_final&atk=laser plays one attack over and over (testing)
      if (only && A[only]) { const o = { bullets: { n: 4, dmg: 11, tele: 0.62 }, blocks: { n: 3, dmg: 13, tele: 0.65 }, dvd: { hits: 3, dmg: 14 }, laser: { volleys: 2, dmg: 13, tele: 0.64 }, summon: {} }[only] || {}; for (const l of lists) { l.length = 0; l.push(A[only](o)); } }
      boss.brain = function* (b) {
        if (!S.gOn) h.tint = 0; S.beams = null; S.charge = null; h.tremble = 0;
        if (h.flip < 0) { yield* goSide(b, f, 1); yield* h.to({ x: b.homeX, y: b.homeY, pitch: 0.5, pose: "relax" }, 0.45, E.out); }
        if (S.lastPhase !== b.phase) { S.lastPhase = b.phase; S.n = 0; }
        const list = lists[b.phase]; yield* list[S.n++ % list.length](b); yield* b.idle([0.65, 0.5, 0.35][b.phase]);
      };
      boss.onPhase = function* (b, n) {
        h.tremble = 0; h.tint = 0; S.beams = null; S.charge = null; G.log("pixels phase", n + 1, "at", f.clock.toFixed(1), "hp", f.team.map((q) => Math.round(q.hp)).join("/"));
        if (h.flip < 0) { yield* goSide(b, f, 1); yield* h.to({ x: b.homeX, y: b.homeY - 40, pitch: 0.5, pose: "fist" }, 0.4, E.out); h.shakeAmt = 5; }
        if (n === 1) { G.Sfx.play("boom", 0.7); f.flash(0xff2a3a, 0.35, 500); yield* b.shout("hand2", "YOU NEED TO WORK\nOVERTIME!!!", { wait: 0.36, min: 2.3 }); b.speed = 1.08; b.dmgK = 1.15; hud.banner("PHASE 2", "OVERTIME", 1.3, "#ff7a86"); G.Sfx.play("ding", 1, 0.8); yield 0.6; }
        else { S.glitch = 1; S.bg.glitch = 1; G.Sfx.play("zap"); G.Sfx.play("boom", 0.9); f.flash(0xff4fd8, 0.4, 400); yield* b.shout("hand3", "YOU WILL WORK!!!", { wait: 0.36, min: 2.2 }); b.speed = 1.18; b.dmgK = 1.28; hud.banner("PHASE 3", "SYSTEM ERROR", 1.3, "#ff4fd8"); G.Sfx.play("ding", 1, 0.7); yield 0.6; }
      };
      boss.start();
      yield () => boss.dead; G.log("pixels final won at", f.clock.toFixed(1), "hp", f.team.map((q) => Math.round(q.hp)).join("/")); f.finish(0.25);
    },
  };

  G.Flow.register({
    id: "pixels", order: 40, name: "PIXEL WORLD", steps: [
      { scene: "Slide", data: { from: "ny", to: "pixels", bots: ["claude", "grok", "muse"], title: "PIXEL WORLD", sub: "FINAL WORLD", music: "pixels" }, checkpoint: false, label: "slide to the pixel world" },
      { scene: "Fight", data: { stage: "pixels_waves" }, label: "pixel waves" },
      { scene: "Cutscene", data: { name: "pixels_boss_intro" }, checkpoint: false, label: "final boss intro" },
      { scene: "Fight", data: { stage: "pixels_final" }, label: "final fight" },
    ],
  });
})(window.G);
