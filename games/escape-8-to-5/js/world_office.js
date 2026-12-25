/* World 2: THE OFFICE. A drawn open-plan office on a high floor, at five o'clock.
   Claude wants to go home; the hand of THE BOSS pins him to his desk under a tower of paper; Grok drops in through the vent.
   One fight in three phases (PAPERWORK, OVERTIME, DEADLINE). Everything is drawn in code: no picture files.
   Parts: G.Backdrops.office (the room, with moods), the desk Claude is chained to, the cutscene "office_intro", the stage "office". */
(function (G) {
  "use strict";
  const INK = G.INK, INKN = 0x17203a, FLOOR = 585, WALL = 470, CEIL = 70, WIN_TOP = 100;
  const wave = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const seeded = (s) => () => { s = s * 16807 % 2147483647; return s / 2147483647; };
  const E = G.ease, lerp = G.lerp, clamp = G.clamp, ramp = G.ramp;

  // ------------------------------------------------------------ small drawing helpers
  /* canvas: a box with an ink outline */
  function box(c, x, y, w, h, fill, lw = 3, r = 0) { G.Art.rr(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); } }
  /* Phaser graphics: a turned shape. pts: flat list of x,y around (0,0) */
  function poly(g, x, y, a, pts, fill, lw = 3, line = INKN, alpha = 1, sx = 1, sy = 1) {
    const ca = Math.cos(a), sa = Math.sin(a); g.beginPath();
    for (let i = 0; i < pts.length; i += 2) { const px = pts[i] * sx, py = pts[i + 1] * sy, X = x + px * ca - py * sa, Y = y + px * sa + py * ca; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
    g.closePath(); if (fill !== null) { g.fillStyle(fill, alpha); g.fillPath(); } if (lw) { g.lineStyle(lw, line, alpha); g.strokePath(); }
  }
  const rectPts = (w, h) => [-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2, -w / 2, h / 2];
  /* one sheet of paper that turns in the air */
  function sheet(g, x, y, a, flip, s = 1, alpha = 1) {
    const sy = Math.cos(flip); poly(g, x, y, a, rectPts(20 * s, 26 * s), sy < 0 ? 0xe6ebf5 : 0xffffff, 2, INKN, alpha, 1, Math.max(0.12, Math.abs(sy)));
    if (Math.abs(sy) > 0.4) { const ca = Math.cos(a), sa = Math.sin(a); g.lineStyle(1.5, 0x9aa6c0, alpha); for (const o of [-6, -1, 4]) { const oy = o * s * Math.abs(sy); g.beginPath(); g.moveTo(x - 6 * s * ca - oy * sa, y - 6 * s * sa + oy * ca); g.lineTo(x + 6 * s * ca - oy * sa, y + 6 * s * sa + oy * ca); g.strokePath(); } }
  }
  /* a pile of paper standing on baseY. n sheets, each 4*k high; wob bends it sideways toward the top */
  function pile(g, x, baseY, w, n, k, t, wob = 0, squash = 1) {
    const sh = 4 * k * squash;
    for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1), ox = Math.sin(i * 1.7) * 3 * k + Math.sin(t * 7 + i * 0.25) * wob * u * u * 26 * k, y = baseY - (i + 1) * sh; g.fillStyle(i % 3 === 1 ? 0xe9eef7 : 0xffffff, 1); g.fillRect(x - w / 2 + ox, y, w, sh + 0.5); g.lineStyle(Math.max(1, 1.2 * k), INKN, 0.55); g.strokeRect(x - w / 2 + ox, y, w, sh); }
    if (n > 0) { g.lineStyle(Math.max(1.5, 2.4 * k), INKN, 1); const top = baseY - n * sh, ox = Math.sin((n - 1) * 1.7) * 3 * k + Math.sin(t * 7 + (n - 1) * 0.25) * wob * 26 * k; g.beginPath(); g.moveTo(x - w / 2 + ox, top); g.lineTo(x + w / 2 + ox, top); g.strokePath(); }
  }

  // ------------------------------------------------------------ the painted layers (drawn once per screen width)
  function paintSky(c, W, night) {
    const cx = W / 2, rnd = seeded(31), g = c.createLinearGradient(0, 60, 0, WALL);
    for (const [p, col] of night ? [[0, "#0d0826"], [0.5, "#2a1048"], [0.85, "#6b1a4c"], [1, "#a32a48"]] : [[0, "#3b2a78"], [0.4, "#a2437f"], [0.72, "#ff8f5a"], [1, "#ffd884"]]) g.addColorStop(p, col);
    c.fillStyle = g; c.fillRect(0, 0, W, WALL + 10);
    // the sun going down (or the moon)
    const sx = cx + 84, sy = night ? 190 : 372, sr = night ? 34 : 64, gl = c.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 3.4); gl.addColorStop(0, night ? "rgba(220,225,255,.35)" : "rgba(255,240,170,.7)"); gl.addColorStop(1, "rgba(255,240,170,0)"); c.fillStyle = gl; c.fillRect(0, 0, W, WALL);
    c.fillStyle = night ? "#e6ebff" : "#fff3b8"; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
    if (night) { c.fillStyle = "rgba(150,165,215,.5)"; for (const [x, y, s] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.28], [0.3, -0.4, 0.14]]) { c.beginPath(); c.arc(sx + x * sr, sy + y * sr, s * sr, 0, 7); c.fill(); } for (let i = 0; i < 70; i++) { c.fillStyle = "rgba(255,255,255," + (0.3 + rnd() * 0.6).toFixed(2) + ")"; c.fillRect(rnd() * W, 70 + rnd() * 230, 2, 2); } }
    // two rows of towers: we look across the tops, the street is far below
    const rows = night ? [["#3a2360", 150, 0.35], ["#1d1440", 110, 0.6]] : [["#c0567f", 150, 0.1], ["#6a3a78", 110, 0.3]];
    rows.forEach(([col, hi, lit], row) => {
      for (let x = -20; x < W + 20;) {
        const w = 34 + rnd() * 46, h = hi * (0.35 + rnd() * 0.75), top = WALL - h; c.fillStyle = col; c.fillRect(x, top, w + 1, h + 12);
        if (rnd() > 0.6) { c.fillRect(x + w * 0.3, top - 10, w * 0.4, 10); c.fillRect(x + w * 0.48, top - 34, 3, 26); }
        for (let wy = top + 8; wy < WALL - 4; wy += 13) for (let wx = x + 6; wx < x + w - 8; wx += 11) if (rnd() < lit) { c.fillStyle = night ? ["rgba(255,205,110,.85)", "rgba(120,220,255,.7)", "rgba(255,150,205,.7)"][Math.floor(rnd() * 3)] : "rgba(255,236,170,.8)"; c.fillRect(wx, wy, 5, 7); }
        x += w + rnd() * 10;
      }
      if (row === 0) { // two famous-looking tops in the middle window
        c.fillStyle = night ? "#2c1b52" : "#9a4a80";
        let x = cx - 96; for (const [w, h] of [[78, 130], [58, 180], [38, 222], [18, 250]]) c.fillRect(x - w / 2, WALL - h, w, h + 10); c.fillRect(x - 2, WALL - 318, 4, 70);
        x = cx + 150; c.fillRect(x - 30, WALL - 150, 60, 160); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x, WALL - 150 - i * 18, 30 - i * 6, Math.PI, 0); c.fill(); } c.beginPath(); c.moveTo(x - 5, WALL - 228); c.lineTo(x, WALL - 300); c.lineTo(x + 5, WALL - 228); c.fill();
      }
    });
  }
  function paintWall(c, W, info) {
    const cx = W / 2, H = G.H, rnd = seeded(77);
    // wall
    c.fillStyle = "#dfe5ef"; c.fillRect(0, CEIL, W, WALL - CEIL); c.fillStyle = "#cfd7e5"; c.fillRect(0, 392, W, WALL - 392); c.fillStyle = "#b3bfd3"; c.fillRect(0, 388, W, 5);
    { const g = c.createLinearGradient(0, CEIL, 0, 300); g.addColorStop(0, "rgba(255,255,240,.55)"); g.addColorStop(1, "rgba(255,255,240,0)"); c.fillStyle = g; c.fillRect(0, CEIL, W, 230); }
    // ceiling tiles
    c.fillStyle = "#b9c4d6"; c.fillRect(0, 0, W, CEIL); c.strokeStyle = "#9aa7bf"; c.lineWidth = 2; for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(cx + i * 118, CEIL); c.lineTo(cx + i * 205, 0); c.stroke(); } for (const y of [24, 50]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.fillStyle = "#8291ab"; c.fillRect(0, CEIL - 4, W, 6); c.fillStyle = INK; c.fillRect(0, CEIL + 2, W, 3);
    // the vent Grok will come through
    { const x = info.vent.x; box(c, x - 62, 8, 124, 50, "#8f9cb4", 3, 4); c.strokeStyle = INK; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - 50, 19 + i * 10); c.lineTo(x + 50, 19 + i * 10); c.stroke(); } }
    // floor: carpet tiles running to the wall
    { const g = c.createLinearGradient(0, WALL, 0, H); g.addColorStop(0, "#8794ae"); g.addColorStop(1, "#5a6684"); c.fillStyle = g; c.fillRect(0, WALL, W, H - WALL); c.strokeStyle = "rgba(38,48,80,.2)"; c.lineWidth = 2; for (let i = -12; i <= 12; i++) { c.beginPath(); c.moveTo(cx + i * 112, WALL); c.lineTo(cx + i * 300, H); c.stroke(); } for (const y of [18, 46, 86, 142, 214]) { c.beginPath(); c.moveTo(0, WALL + y); c.lineTo(W, WALL + y); c.stroke(); }
      c.fillStyle = "rgba(255,196,140,.13)"; c.beginPath(); c.moveTo(cx - 200, WALL); c.lineTo(cx + 200, WALL); c.lineTo(cx + 470, H); c.lineTo(cx - 470, H); c.fill(); }
    c.fillStyle = "#8c9ab3"; c.fillRect(0, WALL - 9, W, 9); c.fillStyle = INK; c.fillRect(0, WALL - 1, W, 3);
    // tall windows: holes in the wall (the sky is another layer behind)
    const win = (x0, x1, side) => {
      c.clearRect(x0, WIN_TOP, x1 - x0, WALL - WIN_TOP + 2); c.lineWidth = 3; c.strokeStyle = INK;
      for (const [x, y, w, h] of [[x0 - 12, WIN_TOP - 12, x1 - x0 + 24, 12], [x0 - 12, WIN_TOP - 12, 12, WALL - WIN_TOP + 12], [x1, WIN_TOP - 12, 12, WALL - WIN_TOP + 12]]) { c.fillStyle = "#f6f8fc"; c.fillRect(x, y, w, h); c.strokeRect(x, y, w, h); }
      if (side) { for (const [x, y, w, h] of [[(x0 + x1) / 2 - 4, WIN_TOP, 8, WALL - WIN_TOP], [x0, 262, x1 - x0, 8]]) { c.fillStyle = "#f6f8fc"; c.fillRect(x, y, w, h); c.strokeRect(x, y, w, h); } c.fillStyle = "rgba(246,248,252,.9)"; for (let y = WIN_TOP + 3; y < WIN_TOP + 58; y += 9) c.fillRect(x0, y, x1 - x0, 5); c.fillStyle = "#c9d2e0"; c.fillRect(x0, WIN_TOP + 58, x1 - x0, 4); }
    };
    win(cx - 640, cx - 440, true); win(cx + 540, cx + 740, true); win(info.win.x0, info.win.x1, false);
    // the clock (its hands are drawn live), the calendar that stopped on Monday
    { const [x, y] = [info.clock.x, info.clock.y]; c.fillStyle = "rgba(20,30,60,.16)"; c.beginPath(); c.arc(x + 5, y + 7, 54, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 52, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r0 = i % 3 ? 43 : 38; c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * 47, y + Math.sin(a) * 47); c.stroke(); } }
    { const x = info.clock.x - 4, y = 250; box(c, x, y, 68, 64, "#fff", 3, 3); G.Art.rr(c, x, y, 68, 20, 3); c.fillStyle = "#e2483d"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "30px " + G.FONT; c.fillText("MON", x + 34, y + 44); }
    // filing cabinet with a plant pot on top (the leaves are live)
    { const x = info.plant.x - 34, y = 336; box(c, x, y, 68, WALL - y, "#8d9bb3", 3, 3); for (let i = 0; i < 3; i++) { box(c, x + 7, y + 8 + i * 42, 54, 34, "#a6b3c9", 2.5, 2); c.fillStyle = "#5a6885"; c.fillRect(x + 24, y + 21 + i * 42, 20, 6); } box(c, info.plant.x - 17, y - 26, 34, 26, "#c86f42", 3, 3); c.fillStyle = "#a9562f"; c.fillRect(info.plant.x - 20, y - 28, 40, 7); c.strokeRect(info.plant.x - 20, y - 28, 40, 7); }
    // the door with the EXIT sign
    { const x = info.door.x; box(c, x - 58, 244, 116, WALL - 244, "#f6f8fc", 3); box(c, x - 48, 254, 96, WALL - 254, "#c98f4e", 3); box(c, x - 36, 268, 72, 76, "#d9a25f", 2.5, 2); box(c, x - 36, 358, 72, 96, "#d9a25f", 2.5, 2); c.fillStyle = "#f4c531"; c.beginPath(); c.arc(x + 34, 352, 6, 0, 7); c.fill(); c.lineWidth = 2.5; c.stroke(); box(c, x - 42, 202, 84, 32, "#2f9e5b", 3, 3); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "24px " + G.FONT; c.fillText("EXIT", x, 219); }
    // the water cooler (its bubbles are live)
    { const x = info.cooler.x; box(c, x - 24, 398, 48, 72, "#eef2f8", 3, 4); c.fillStyle = "#e2483d"; c.fillRect(x - 12, 414, 8, 10); c.fillStyle = "#257de0"; c.fillRect(x + 4, 414, 8, 10); c.lineWidth = 2; c.strokeRect(x - 12, 414, 8, 10); c.strokeRect(x + 4, 414, 8, 10); G.Art.rr(c, x - 21, 338, 42, 60, 10); c.fillStyle = "#9fd4f7"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(x - 14, 346, 6, 40); }
    // a row of cubicles in front of the wall, left and right of the big window
    const cub = (x) => {
      box(c, x, 446, 150, 62, "#8ea0c2", 3); c.fillStyle = "#6c7da3"; c.fillRect(x, 446, 150, 10); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(x, 446, 150, 10); c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(x + 6, 460, 138, 6);
      for (let i = 0; i < 2; i++) { const nx = x + 14 + rnd() * 110, ny = 466 + rnd() * 18; c.fillStyle = ["#ffe27a", "#ff9ec4", "#9df0b0", "#9fd4f7"][Math.floor(rnd() * 4)]; c.fillRect(nx, ny, 15, 15); c.lineWidth = 1.5; c.strokeRect(nx, ny, 15, 15); }
      const mx = x + 26 + rnd() * 40; c.fillStyle = INK; c.fillRect(mx + 22, 436, 12, 10); c.fillRect(mx + 12, 442, 32, 5); box(c, mx, 396, 56, 42, "#2a3350", 3, 4); info.monitors.push([mx + 5, 401, 46, 30]);
      const k = rnd(), ox = mx + 76; if (k < 0.4) { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#e9eef7" : "#fff"; c.fillRect(ox + Math.sin(i * 2) * 2, 441 - i * 5, 34, 5); c.lineWidth = 1.2; c.strokeRect(ox + Math.sin(i * 2) * 2, 441 - i * 5, 34, 5); } } else if (k < 0.75) { box(c, ox + 6, 426, 18, 20, "#fff", 2.5, 2); c.lineWidth = 2.5; c.beginPath(); c.arc(ox + 26, 436, 6, -1.4, 1.4); c.stroke(); } else { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(ox + 14, 446); c.lineTo(ox + 14, 420); c.lineTo(ox + 30, 408); c.stroke(); c.fillStyle = "#ffe27a"; c.beginPath(); c.moveTo(ox + 22, 400); c.lineTo(ox + 42, 412); c.lineTo(ox + 30, 422); c.closePath(); c.fill(); c.lineWidth = 2.5; c.stroke(); }
    };
    for (let x = cx - 246 - 150; x > -150; x -= 150) cub(x); for (let x = cx + 246; x < W; x += 150) cub(x);
  }
  function paintPoster(c) {
    box(c, 3, 3, 124, 154, "#fff8e6", 4, 3); c.fillStyle = "#bfe3ff"; c.fillRect(11, 11, 108, 98); c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(11, 11, 108, 98);
    c.lineWidth = 6; c.lineCap = "round"; c.strokeStyle = "#8a5a2c"; c.beginPath(); c.moveTo(11, 34); c.quadraticCurveTo(60, 22, 119, 32); c.stroke();
    c.save(); c.translate(64, 76); c.scale(0.78, 0.78); c.lineWidth = 5; c.strokeStyle = "#f47230"; c.beginPath(); c.moveTo(-12, -24); c.lineTo(-10, -58); c.moveTo(12, -24); c.lineTo(8, -60); c.stroke(); G.Art.rr(c, -19, -30, 38, 40, 16); c.fillStyle = "#f47230"; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); for (const x of [-6, 7]) { c.fillStyle = "#fff"; c.beginPath(); c.arc(x, -12, 6, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x + 1, -14, 2.6, 0, 7); c.fill(); } c.lineWidth = 2.4; c.beginPath(); c.arc(1, 2, 4, 3.5, 5.9); c.stroke(); c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); c.moveTo(-8, 10); c.lineTo(-10, 22); c.moveTo(8, 10); c.lineTo(11, 21); c.stroke(); c.restore();
    c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "22px " + G.FONT; c.fillText("HANG IN", 65, 124); c.fillText("THERE", 65, 144);
  }

  // ------------------------------------------------------------ the backdrop
  /* returns { update(dt), setMood(n) 0 evening · 1 overtime (red, late) · 2 wrecked, clockTime (hours), clockSpin, wind 0..1 (papers fly out of the window),
       breakWindow(), openVent(), win {x0,x1,y0,y1}, vent {x,y}, kick(power) (a slam shakes the lamps) } */
  G.Backdrops.office = function (scene, parent) {
    const W = scene.scale.width, H = G.H, cx = W / 2, add = (o, d) => { if (parent) parent.add(o); else o.setDepth(d); return o; };
    const info = { win: { x0: cx - 200, x1: cx + 200, y0: WIN_TOP, y1: WALL }, vent: { x: cx + 150, y: 34 }, clock: { x: cx + 306, y: 168 }, plant: { x: cx + 256, y: 310 }, door: { x: cx + 440 }, cooler: { x: cx - 292 }, poster: { x: cx - 300, y: 212 }, monitors: [] };
    const tex = (key, w, h, paint) => { if (!scene.textures.exists(key)) { const t = scene.textures.createCanvas(key, w, h); paint(t.context); t.refresh(); } return key; };
    const kW = "office-wall-" + W; if (!scene.textures.exists(kW)) { const t = scene.textures.createCanvas(kW, W, H); t.office = info.monitors; paintWall(t.context, W, info); t.refresh(); } else info.monitors = scene.textures.get(kW).office || [];
    add(scene.add.image(0, 0, tex("office-sky-" + W, W, WALL + 10, (c) => paintSky(c, W, false))).setOrigin(0), 0);
    const night = add(scene.add.image(0, 0, tex("office-night-" + W, W, WALL + 10, (c) => paintSky(c, W, true))).setOrigin(0).setAlpha(0), 0.2);
    const sky = add(scene.add.graphics(), 0.5);
    add(scene.add.image(0, 0, kW).setOrigin(0), 1);
    const g = add(scene.add.graphics(), 2);
    const poster = add(scene.add.image(info.poster.x, info.poster.y - 76, tex("office-poster", 130, 160, paintPoster)).setOrigin(0.5, 0.03), 2.5);
    const tint = add(scene.add.rectangle(cx, H / 2, W, H, 0xff2a3a, 0), 9), dark = add(scene.add.rectangle(cx, H / 2, W, H, 0x140a2e, 0), 9);
    const front = add(scene.add.graphics(), 34);
    const rnd = seeded(5), clouds = Array.from({ length: 7 }, (_, i) => ({ x: rnd() * (W + 400) - 200, y: 150 + rnd() * 230, s: 0.7 + rnd() * 0.9, v: 6 + rnd() * 12, n: 3 + Math.floor(rnd() * 3) }));
    const lights = Array.from({ length: 46 }, () => ({ x: rnd() * W, y: WALL - 14 - rnd() * 120, n: rnd() * 99 }));
    const mkPaper = (i, near) => ({ i, near, x: Math.random() * W, y: Math.random() * (near ? H : WALL + 60), ph: Math.random() * 9, v: (near ? 70 : 34) + Math.random() * 40, sp: 1 + Math.random() * 1.6, on: false, s: 1, a: 0 });
    const papers = Array.from({ length: 16 }, (_, i) => mkPaper(i, false)), nearP = Array.from({ length: 9 }, (_, i) => mkPaper(i, true));
    const shards = (() => { const r = seeded(9), out = [], { x0, x1, y0, y1 } = info.win; for (let i = 0; i < 26; i++) { const side = i % 4, u = r(), len = 30 + r() * 80, w = 16 + r() * 34; if (side === 0) out.push([x0 + u * (x1 - x0), y0, 0, 1, len, w]); else if (side === 1) out.push([x0 + u * (x1 - x0), y1 - 8, 0, -1, len * 0.7, w]); else if (side === 2) out.push([x0, y0 + u * (y1 - y0), 1, 0, len * 0.8, w]); else out.push([x1, y0 + u * (y1 - y0), -1, 0, len * 0.8, w]); } return out; })();
    const cracks = [[cx - 400, 130, [[28, 34], [-10, 40], [32, 30], [8, 46]]], [cx + 372, 120, [[-30, 26], [14, 36], [-26, 34]]], [cx - 232, 300, [[-22, 30], [12, 28], [-18, 36]]], [cx + 500, 150, [[20, 40], [-14, 30]]]];
    let t = 0, m = 0, lampA = 0, lampV = 0, plane = -0.2, bubT = 0;
    const o = {
      floor: FLOOR, mood: 0, clockTime: 4.9, clockSpin: 0, clockRun: 1 / 240, wind: 0, broken: 0, ventOpen: 0, win: info.win, vent: info.vent, clock: info.clock, cooler: info.cooler,
      setMood(n) { this.mood = n; }, breakWindow() { if (!this.broken) this.broken = 0.001; }, openVent() { if (!this.ventOpen) this.ventOpen = 0.001; }, kick(p = 1) { lampV += (Math.random() - 0.3) * 1.6 * p; },
      update(dt) {
        t += dt; m = G.approach(m, this.mood, 2.2, dt); const red = clamp(m, 0, 1), wreck = clamp(m - 1, 0, 1), wind = this.wind;
        if (this.broken > 0 && this.broken < 1) this.broken = Math.min(1, this.broken + dt * 3); if (this.ventOpen > 0 && this.ventOpen < 1) this.ventOpen = Math.min(1, this.ventOpen + dt * 5);
        night.setAlpha(red); tint.setFillStyle(0xff2a3a, 1).setAlpha(red * (0.13 + 0.03 * Math.sin(t * 5)) * (1 - wreck * 0.3)); dark.setAlpha(red * 0.2 + wreck * 0.12 * (wave(Math.floor(t * 13)) < 0.22 ? 1.6 : 0.5));
        // ---- outside: clouds drifting at our height, a plane, windows going on and off
        sky.clear();
        for (const c of clouds) { c.x += c.v * dt * (1 + wind * 4); if (c.x > W + 240) c.x = -240; sky.fillStyle(red > 0.5 ? 0x4a2a70 : 0xffc9d8, 0.5 - red * 0.15); for (let i = 0; i < c.n; i++) { const ex = c.x + i * 44 * c.s; if (parent && (ex < 50 * c.s || ex > W - 50 * c.s)) continue; sky.fillEllipse(ex, c.y + Math.sin(i * 2.1) * 9 * c.s, 96 * c.s, 34 * c.s); } }
        plane += dt * 0.035; if (plane > 1.2) plane = -0.2; { const px = plane * W, py = 150 + plane * 40; sky.fillStyle(0x2a2050, 0.9); sky.fillRect(px - 16, py - 2, 32, 5); sky.fillTriangle(px - 16, py - 2, px - 24, py - 12, px - 8, py - 2); sky.fillTriangle(px - 4, py + 2, px + 6, py + 2, px - 10, py + 12); if (Math.floor(t * 2) % 2) { sky.fillStyle(0xff4050, 1); sky.fillCircle(px + 16, py, 3); } }
        for (const l of lights) { const onNow = wave(Math.floor(t * 0.7 + l.n) + l.n) < 0.45 + red * 0.3; if (onNow) { sky.fillStyle(0xffe6a0, 0.85); sky.fillRect(l.x, l.y, 5, 7); } }
        // ---- inside
        g.clear();
        // the big window: glass shine, or what is left of it
        const w = info.win;
        if (this.broken < 1) { const a = 1 - this.broken; g.fillStyle(0xbfe6ff, 0.1 * a); g.fillRect(w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0); const sx = ((t * 26) % 700) - 150; g.fillStyle(0xffffff, 0.13 * a); for (const [dx, ww] of [[0, 46], [70, 18]]) { const x = clamp(w.x0 + sx + dx, w.x0, w.x1 - 1), x2 = clamp(x + ww, w.x0, w.x1); if (x2 - x > 1) poly(g, 0, 0, 0, [x + 40 > w.x1 ? w.x1 : x + 40, w.y0, x2 + 40 > w.x1 ? w.x1 : x2 + 40, w.y0, x2, w.y1, x, w.y1], 0xffffff, 0, 0, 0.13 * a); } }
        if (this.broken > 0) { const u = E.out(this.broken); for (const [x, y, dx, dy, len, ww] of shards) { const nx = -dy, ny = dx; g.fillStyle(0xd8f0ff, 0.75); g.beginPath(); g.moveTo(x + nx * ww / 2, y + ny * ww / 2); g.lineTo(x + dx * len * u, y + dy * len * u); g.lineTo(x - nx * ww / 2, y - ny * ww / 2); g.closePath(); g.fillPath(); g.lineStyle(2, INKN, 0.8); g.strokePath(); } }
        // the vent, once it is open
        if (this.ventOpen > 0) { const v = info.vent, u = E.out(this.ventOpen); g.fillStyle(0x0d1020, 1); g.fillRect(v.x - 56 * u, 12, 112 * u, 42); g.lineStyle(3, INKN, 1); g.strokeRect(v.x - 56 * u, 12, 112 * u, 42); }
        // cracks in the wall when things get wrecked
        if (wreck > 0.01) { g.lineStyle(3, INKN, 0.85); for (const [x0, y0, segs] of cracks) { let x = x0, y = y0, left = wreck * segs.length; g.beginPath(); g.moveTo(x, y); for (const [dx, dy] of segs) { const k = Math.min(1, left); if (k <= 0) break; x += dx * k; y += dy * k; g.lineTo(x, y); left -= 1; } g.strokePath(); } }
        // the clock
        this.clockSpin = G.approach(this.clockSpin, 0, 0.9, dt); this.clockTime += dt * (this.clockRun * (1 + red * 10) + this.clockSpin * 5);
        { const { x, y } = info.clock, hh = this.clockTime / 12 * 6.283 - 1.5708, mm = (this.clockTime % 1) * 6.283 - 1.5708; g.lineStyle(7, INKN, 1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(hh) * 24, y + Math.sin(hh) * 24); g.strokePath(); g.lineStyle(5, INKN, 1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(mm) * 38, y + Math.sin(mm) * 38); g.strokePath(); const ss = t * (1 + red * 5) * 6.283 / 6; g.lineStyle(2, 0xe2483d, 1); g.beginPath(); g.moveTo(x - Math.cos(ss) * 8, y - Math.sin(ss) * 8); g.lineTo(x + Math.cos(ss) * 42, y + Math.sin(ss) * 42); g.strokePath(); g.fillStyle(INKN, 1); g.fillCircle(x, y, 5); if (red > 0.3) { g.lineStyle(4, 0xff3b4a, 0.5 * red * (0.6 + 0.4 * Math.sin(t * 9))); g.strokeCircle(x, y, 60 + Math.sin(t * 9) * 3); } }
        // the plant on the cabinet: leaves sway (and droop when it gets late)
        { const { x, y } = info.plant; for (const [a, len, ph] of [[-1.0, 44, 0], [-0.45, 58, 1], [0.05, 66, 2], [0.5, 54, 3], [0.95, 40, 4]]) { const sw = Math.sin(t * 1.6 + ph) * 0.07 * (1 + wreck * 2 + wind * 3) + wind * -0.5, aa = a * (1 + red * 0.35) + sw, tx = x + Math.sin(aa) * len, ty = y - Math.cos(aa) * len * (1 - red * 0.2), mx = x + Math.sin(aa * 0.4) * len * 0.5, my = y - len * 0.6; g.lineStyle(5, 0x4f8a45, 1); g.beginPath(); g.moveTo(x, y); g.lineTo(mx, my); g.lineTo(tx, ty); g.strokePath(); poly(g, tx, ty, aa, [0, -20, 9, -9, 11, 4, 0, 16, -11, 4, -9, -9], 0x7cc466, 2.5); } }
        // the water cooler: bubbles go up through the bottle
        { const x = info.cooler.x; bubT += dt; for (let i = 0; i < 4; i++) { const u = ((t * (0.45 + i * 0.13) + i * 0.37) % 1), bx = x - 8 + i * 6 + Math.sin(t * 5 + i * 2) * 3, by = 392 - u * 46; g.fillStyle(0xffffff, 0.75 * Math.sin(u * 3.14)); g.fillCircle(bx, by, 2.5 + i % 2 * 1.5); } const glug = (t % 5.2) < 0.5 ? Math.sin((t % 5.2) / 0.5 * 3.14) : 0; if (glug > 0) { g.fillStyle(0xffffff, 0.8 * glug); g.fillCircle(x, 388 - glug * 30, 4 + glug * 5); } }
        // the screens of the cubicles
        info.monitors.forEach(([x, y, ww, hh], i) => {
          const dead = wreck > 0.2 && wave(i * 7.3) < wreck * 0.7, flick = wave(Math.floor(t * 11) + i * 13);
          if (dead) { g.fillStyle(flick < 0.25 ? 0xd8e0f0 : 0x0d1020, 1); g.fillRect(x, y, ww, hh); if (flick < 0.25) { g.fillStyle(0x0d1020, 1); for (let k = 0; k < 4; k++) g.fillRect(x, y + wave(k + Math.floor(t * 20)) * hh * 0.9, ww, 2); } return; }
          const col = red > 0.5 ? (Math.floor(t * 3 + i) % 2 ? 0xff5a5a : 0xb8242e) : [0x7fd0ff, 0x9df0c0, 0xbfd0ff][i % 3]; g.fillStyle(col, flick < 0.04 ? 0.5 : 1); g.fillRect(x, y, ww, hh);
          if (red > 0.5) { g.fillStyle(0xffffff, 0.9); g.fillRect(x + ww / 2 - 2, y + 5, 4, 12); g.fillRect(x + ww / 2 - 2, y + 21, 4, 4); }
          else { g.fillStyle(0xffffff, 0.55); const sc = (t * (6 + i % 3 * 3) + i * 5) % 8; for (let k = 0; k < 4; k++) { const yy = y + 3 + ((k * 8 + sc) % (hh - 4)); g.fillRect(x + 4, yy, (ww - 8) * (0.4 + wave(i + k + Math.floor((t * (6 + i % 3 * 3) + i * 5) / 8)) * 0.6), 2); } }
          g.fillStyle(0xffffff, 0.12); g.fillRect(x, y + ((t * 30 + i * 9) % hh), ww, 3);
        });
        // ceiling lamps: the middle one tears loose on one side when the office is wrecked
        lampV += (-(lampA - wreck * 0.46) * 16 - lampV * 0.7 + Math.sin(t * 2.3) * wreck * 1.5 + wind * 2) * dt; lampA += lampV * dt;
        [cx - 430, cx, cx + 430].forEach((x, i) => {
          const fl = wave(Math.floor(t * 14) + i * 31), L = (red > 0.3 && fl < 0.07 * m) || (wreck > 0.3 && fl < 0.3 + i * 0.1) ? 0.25 : 1, ang = i === 1 ? lampA : Math.sin(t * 1.7 + i) * 0.012 * (1 + m * 2), px = x - 84, py = 88, ca = Math.cos(ang), sa = Math.sin(ang);
          g.lineStyle(3, INKN, 1); g.beginPath(); g.moveTo(px, CEIL); g.lineTo(px, py); g.strokePath();
          if (i === 1 && wreck > 0.05) { const sw = Math.sin(t * 5) * 0.5; g.beginPath(); g.moveTo(x + 84, CEIL); g.lineTo(x + 84 + sw * 8, CEIL + 16); g.strokePath(); if (wave(Math.floor(t * 9)) < 0.3) { g.lineStyle(2, 0xffe27a, 1); for (let k = 0; k < 3; k++) { const a = wave(k + Math.floor(t * 9) * 3) * 3.14; g.beginPath(); g.moveTo(x + 84 + sw * 8, CEIL + 16); g.lineTo(x + 84 + sw * 8 + Math.cos(a) * 16, CEIL + 16 + Math.sin(a) * 16); g.strokePath(); } } }
          else { g.beginPath(); g.moveTo(px + 168 * ca, CEIL); g.lineTo(px + 168 * ca, py + 168 * sa); g.strokePath(); }
          const lx = px + 84 * ca - 9 * -sa, ly = py + 84 * sa + 9 * ca;
          g.fillStyle(red > 0.5 ? 0xffd0c8 : 0xfffbe0, 0.07 * L * (1 - wreck * 0.4)); g.beginPath(); g.moveTo(lx - 96, ly + 8); g.lineTo(lx + 96, ly + 8); g.lineTo(lx + 230 + sa * 300, WALL + 40); g.lineTo(lx - 230 + sa * 300, WALL + 40); g.closePath(); g.fillPath();
          poly(g, px, py, ang, [-16, 0, 184, 0, 184, 18, -16, 18], L > 0.5 ? 0xfffdf0 : 0x8f98ac, 3);
          if (L > 0.5) poly(g, px, py, ang, [-10, 18, 178, 18, 178, 23, -10, 23], 0xfff3a8, 0, 0, 0.9);
        });
        // the poster hangs on one pin and tilts when the walls shake
        poster.setRotation(wreck * 0.3 + Math.sin(t * 2.1) * (0.008 + wreck * 0.05 + wind * 0.08) - wind * 0.25);
        // paper in the air: a few sheets always, a storm of them later; the wind takes them out of the window
        front.clear();
        const wx = (w.x0 + w.x1) / 2, wy = 290;
        for (const set of [papers, nearP]) for (const p of set) {
          const want = p.i < (p.near ? 1 + m * 3.5 : 3 + m * 6) + wind * 9;
          if (!p.on) { if (want && (wind > 0.3 || Math.random() < dt * 1.5)) { p.on = true; p.s = 1; p.a = 0; if (wind > 0.3) { p.x = Math.random() < 0.5 ? -30 : W + 30; p.y = 120 + Math.random() * 500; } else { p.x = Math.random() * W; p.y = -30; } } else continue; }
          p.ph += dt * p.sp; p.a = Math.min(1, p.a + dt * 2);
          if (wind > 0.05) { const dx = wx - p.x, dy = wy - p.y, d = Math.hypot(dx, dy) || 1, pull = wind * (500 + 300 * p.sp); p.x += dx / d * pull * dt + Math.sin(p.ph * 3) * 40 * dt; p.y += dy / d * pull * dt + Math.cos(p.ph * 2.3) * 30 * dt; p.s = clamp(d / 420, 0.25, 1) * (p.near ? 1.5 : 1); if (d < 40) { p.on = false; continue; } }
          else { p.y += p.v * (1 + m * 0.5) * dt; p.x += Math.sin(p.ph) * (50 + m * 30) * dt; p.s = p.near ? 1.7 : 1; if (p.y > (p.near ? H + 40 : WALL + 90)) { p.on = false; continue; } }
          sheet(p.near ? front : g, p.x, p.y, Math.sin(p.ph * 0.9) * 0.9, p.ph * 1.7, p.s, p.a * (p.near ? 0.95 : 0.85));
        }
      },
    };
    return o;
  };

  // ------------------------------------------------------------ Claude's desk (cutscene: big; fight: small, in the corner)
  /* o: { x, y (floor under the desk), k (size: 1 in the cutscene), depth }. Fields you may change: stack (sheets on the left pile), tower (sheets of the big pile),
     towerDrop (pixels the big pile still has to fall), wob, chain (0..1 how much of the chain is there), chainTo [x, y], chair */
  function makeDesk(scene, o) {
    const k = o.k || 1, d = o.depth || 14, back = scene.add.graphics().setDepth(d - 3), g = scene.add.graphics().setDepth(d);
    const plate = scene.add.text(o.x, o.y - 44 * k, "CLAUDE", { fontFamily: G.FONT, fontSize: Math.round(24 * k) + "px", color: INK }).setOrigin(0.5).setDepth(d + 0.1);
    const desk = {
      x: o.x, y: o.y, k, t: 0, stack: 9, tower: 0, towerDrop: 0, towerSquash: 1, wob: 0, chain: 0, chainTo: null, steam: 1,
      top() { return this.y - 100 * k; },
      update(dt) {
        this.t += dt; this.wob *= Math.exp(-2.2 * dt); this.towerSquash = G.approach(this.towerSquash, 1, 14, dt); const x = this.x, y = this.y, t = this.t;
        back.clear(); // the chair behind him
        back.fillStyle(0x2a3350, 1); back.fillRoundedRect(x - 46 * k, y - 196 * k, 92 * k, 120 * k, 14 * k); back.lineStyle(3 * k + 1, INKN, 1); back.strokeRoundedRect(x - 46 * k, y - 196 * k, 92 * k, 120 * k, 14 * k); back.fillStyle(INKN, 1); back.fillRect(x - 5 * k, y - 78 * k, 10 * k, 78 * k);
        g.clear();
        g.fillStyle(0x000000, 0.16); g.fillEllipse(x, y + 3 * k, 330 * k, 22 * k);
        g.fillStyle(0xc98f4e, 1); g.fillRect(x - 140 * k, y - 88 * k, 280 * k, 88 * k); g.lineStyle(3 * k + 1, INKN, 1); g.strokeRect(x - 140 * k, y - 88 * k, 280 * k, 88 * k);
        for (const s of [-1, 1]) { g.fillStyle(0xd9a25f, 1); g.fillRect(x + s * 96 * k - 34 * k, y - 74 * k, 68 * k, 50 * k); g.lineStyle(2.5 * k + 0.5, INKN, 1); g.strokeRect(x + s * 96 * k - 34 * k, y - 74 * k, 68 * k, 50 * k); g.fillStyle(INKN, 1); g.fillRoundedRect(x + s * 96 * k - 14 * k, y - 54 * k, 28 * k, 8 * k, 3 * k); }
        g.fillStyle(0xf4c531, 1); g.fillRect(x - 52 * k, y - 62 * k, 104 * k, 36 * k); g.lineStyle(3 * k + 0.5, INKN, 1); g.strokeRect(x - 52 * k, y - 62 * k, 104 * k, 36 * k);
        g.fillStyle(0xe3b06c, 1); g.fillRect(x - 152 * k, y - 100 * k, 304 * k, 14 * k); g.lineStyle(3 * k + 1, INKN, 1); g.strokeRect(x - 152 * k, y - 100 * k, 304 * k, 14 * k);
        const top = y - 100 * k;
        pile(g, x - 108 * k, top, 62 * k, this.stack, k, t, this.wob * 0.4);
        // the mug and its steam
        g.fillStyle(0xffffff, 1); g.fillRoundedRect(x + 22 * k, top - 24 * k, 20 * k, 24 * k, 3 * k); g.lineStyle(2.5 * k + 0.5, INKN, 1); g.strokeRoundedRect(x + 22 * k, top - 24 * k, 20 * k, 24 * k, 3 * k); g.beginPath(); g.arc(x + 43 * k, top - 12 * k, 6 * k, -1.4, 1.4); g.strokePath(); g.fillStyle(0x7a4a22, 1); g.fillRect(x + 24 * k, top - 22 * k, 16 * k, 4 * k);
        for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; g.fillStyle(0xffffff, 0.4 * Math.sin(u * 3.14) * this.steam); g.fillCircle(x + 32 * k + Math.sin(u * 6 + i * 2) * 5 * k, top - 28 * k - u * 34 * k, (3 + u * 4) * k); }
        // the tower of paper
        if (this.tower > 0) pile(g, x + 98 * k, top - this.towerDrop, 84 * k, this.tower, k, t, this.wob, this.towerSquash);
        // the chain from the desk to his arm
        if (this.chain > 0 && this.chainTo) { const ax = x - 20 * k, ay = top + 6 * k, [bx, by] = this.chainTo, n = 9, show = Math.ceil(this.chain * n); g.fillStyle(0xf4c531, 1); g.fillRoundedRect(ax - 9 * k, ay - 2 * k, 18 * k, 16 * k, 3 * k); g.lineStyle(2.5 * k + 0.5, INKN, 1); g.strokeRoundedRect(ax - 9 * k, ay - 2 * k, 18 * k, 16 * k, 3 * k); for (let i = 0; i < show; i++) { const u = (i + 0.5) / n, lx = lerp(ax, bx, u), ly = lerp(ay - 4 * k, by, u) + Math.sin(u * 3.14) * (16 + Math.sin(t * 3) * 2) * k; g.lineStyle(3 * k + 1, INKN, 1); g.strokeEllipse(lx, ly, (i % 2 ? 9 : 13) * k, (i % 2 ? 13 : 9) * k); g.lineStyle(1.5 * k + 0.5, 0xaeb7c8, 1); g.strokeEllipse(lx, ly, (i % 2 ? 9 : 13) * k, (i % 2 ? 13 : 9) * k); } }
      },
      towerTop() { return this.top() - this.towerDrop - this.tower * 4 * k * this.towerSquash; },
      destroy() { back.destroy(); g.destroy(); plate.destroy(); },
    };
    return desk;
  }
  /* Claude at his desk: typing sadly, frightened, or cheering. mode: "type" | "scared" | "cheer" | "calm" */
  function deskBot(rig, mode, t) {
    if (mode === "scared") { rig.play("scared"); rig.set({ sword: false }); }
    else if (mode === "cheer") { rig.play("win"); rig.set({ sword: false }); }
    else if (mode === "calm") { rig.play("calm"); rig.set({ sword: false, s: 58 + Math.sin(t * 16) * 12, armB: -8 + Math.cos(t * 16) * 12 }); }
    else { rig.play("sad"); rig.set({ sword: false, s: 58 + Math.sin(t * 17) * 13, armB: -8 + Math.cos(t * 17) * 13 }); }
  }

  // ------------------------------------------------------------ the cutscene: five o'clock
  G.Cutscenes.office_intro = {
    music: "office", base: "#cfd6e4", floorY: FLOOR,
    build(c) {
      const W = c.W, S = c.S = { t: 0, mode: "calm", seated: true, grille: null };
      S.bg = G.Backdrops.office(c, null); S.bg.clockTime = 4 + 59.1 / 60; S.bg.clockRun = 1 / 60;
      S.dx = Math.max(330, W * 0.27); S.desk = makeDesk(c, { x: S.dx, y: FLOOR, k: 1, depth: 14 });
      S.claude = c.actor("claude", { x: S.dx, y: FLOOR - 26, depth: 12, facing: 1 }); S.claude.shadowOn = false;
      S.hand = new G.HandRig(c, { look: "toon", scale: 1.5, floor: FLOOR }); S.hand.visible = false;
      S.g = c.add.graphics().setDepth(19);
    },
    update(c, dt) {
      const S = c.S; if (!S) return; S.t += dt; S.bg.update(dt); if (S.seated) deskBot(S.claude, S.mode, S.t);
      S.desk.chainTo = [S.claude.x - 30, S.claude.y - 62]; S.desk.update(dt); S.hand.update(dt);
      const g = S.g; g.clear();
      if (S.grille) { const q = S.grille; q.vy += 1900 * dt; q.y += q.vy * dt; q.x += q.vx * dt; q.a += q.va * dt; if (q.y > FLOOR - 8 && q.vy > 0) { q.y = FLOOR - 8; q.vy *= -0.35; q.va *= 0.4; q.vx *= 0.5; if (Math.abs(q.vy) < 60) { q.vy = 0; q.a = G.approach(q.a, Math.round(q.a / 3.1416) * 3.1416, 12, dt); } else G.Sfx.play("clang", 0.4, 0.8); } poly(g, q.x, q.y, q.a, rectPts(124, 16), 0x8f9cb4, 3); }
    },
    destroy(c) { const S = c.S; if (!S) return; S.hand.destroy(); S.desk.destroy(); c.S = null; },
    *run(c) {
      const S = c.S, W = c.W, bg = S.bg, cl = S.claude, h = S.hand, desk = S.desk, fy = FLOOR, clockAt = { x: bg.clock.x, y: bg.clock.y + 120 };
      // ---- 4:59... 5:00
      yield 0.4; yield () => bg.clockTime >= 5; bg.clockRun = 0; bg.clockTime = 5; G.Sfx.play("ding", 1, 1.3); c.fx.ring(bg.clock.x, bg.clock.y, 150, 0xffe27a, 0.5); c.fx.word("5:00!", clockAt.x, clockAt.y, 60, "#ffe27a", 1.1);
      S.mode = "cheer"; yield 0.25; c.say(cl, "FIVE O'CLOCK! HOME TIME!", 1.2); yield 0.9;
      // ---- he hops over the desk and walks to the door
      S.seated = false; cl.set({ sword: false, face: "happy" }); cl.setDepth(20); cl.shadowOn = true; cl.play("jump"); G.Sfx.play("jump");
      { const x0 = cl.x, y0 = cl.y, x1 = S.dx + 250; for (let t = 0; t < 0.55; t += G.dt) { const u = Math.min(1, t / 0.55); cl.x = lerp(x0, x1, u); cl.y = lerp(y0, fy, u) - Math.sin(u * 3.1416) * 150; yield; } cl.x = x1; cl.y = fy; } cl.play("land", { restart: true }); c.fx.puff(cl.x, fy, 5); G.Sfx.play("land");
      yield 0.15; yield* c.move(cl, W * 0.56, 0.75, "walk", "idle");
      // ---- the hand comes down in his way
      h.visible = true; h.x = W * 0.76; h.y = -420; h.pitch = 1.5; h.setPose("open"); G.Sfx.play("whoosh", 1);
      yield* h.to({ x: W * 0.72, y: fy - 236 }, 0.34, E.in); G.Sfx.play("slam"); c.shake(0.02, 300); c.fx.ring(h.x, fy - 10, 300); c.fx.puff(h.x - 60, fy, 8, 1.6); c.fx.puff(h.x + 60, fy, 8, 1.6); bg.kick(1); desk.wob = 0.5;
      cl.set({ sword: false }); cl.play("backdash", { restart: true, next: "scared" }); { const x0 = cl.x; for (let t = 0; t < 0.3; t += G.dt) { cl.x = lerp(x0, x0 - 110, E.out(Math.min(1, t / 0.3))); yield; } }
      yield* h.to({ y: fy - 250 }, 0.18, E.out);
      h.shakeAmt = 4; G.Sfx.say("hand1"); c.say({ x: clamp(h.x - 120, 320, W - 320), y: 250 }, "WHERE ARE YOU GOING?", 2.2, "shout"); c.shake(0.008, 600); yield 2.1; h.shakeAmt = 0;
      // ---- it rises, points, and roars
      yield* h.to({ x: W * 0.74, y: 230, pitch: 0.85, pose: "point" }, 0.5, E.io);
      h.shakeAmt = 7; G.Sfx.say("hand2"); c.say({ x: clamp(h.x - 150, 340, W - 340), y: 250 }, "YOU NEED TO WORK\nOVERTIME!!!", 2.7, "shout"); c.shake(0.014, 1500); bg.kick(2); desk.wob = 1; c.fx.debris(S.dx - 100, desk.top() - 30, 7, "paper"); 
      { let t = 0; while (t < 2.6) { t += G.dt; if (Math.random() < G.dt * 5) c.fx.debris(G.rnd(80, W - 80), CEIL + 10, 1, "paper", 0.3); yield; } } h.shakeAmt = 0;
      // ---- one flick sends him back into his chair
      yield* h.to({ x: cl.x + 228, y: fy - 96, pitch: 0.1, pose: "flickA" }, 0.42, E.io); yield 0.16; h.setPose("flickB", 60); G.Sfx.play("pop"); G.Sfx.play("swoosh", 1); G.Sfx.play("hurt", 0.7); c.fx.spark(cl.x + 30, cl.y - 80, 12); c.fx.hitWord(cl.x, cl.y - 150, false);
      cl.play("knock", { restart: true }); cl.set({ sword: false });
      { const x0 = cl.x, x1 = S.dx, y1 = fy - 26; for (let t = 0; t < 0.6; t += G.dt) { const u = Math.min(1, t / 0.6); cl.x = lerp(x0, x1, u); cl.y = lerp(fy, y1, u) - Math.sin(u * 3.1416) * 210; yield; } cl.x = x1; cl.y = y1; } cl.setDepth(12); cl.shadowOn = false; S.seated = true; S.mode = "scared"; desk.wob = 0.8; G.Sfx.play("thud", 0.8); c.fx.puff(S.dx, fy - 90, 6); c.shake(0.008, 150);
      // ---- and the hand brings the overtime: a tower of paper
      yield* h.to({ x: W * 0.6, y: -380, pitch: 0.03, pose: "flat" }, 0.4, E.in);
      desk.tower = 46; desk.towerDrop = 800; h.x = desk.x + 98 + 76; G.Sfx.play("whoosh", 0.9);
      { const drop0 = 800; for (let t = 0; t < 0.4; t += G.dt) { desk.towerDrop = drop0 * (1 - E.in(Math.min(1, t / 0.4))); h.y = desk.towerTop() - 44; yield; } desk.towerDrop = 0; }
      desk.towerSquash = 0.72; desk.wob = 1.4; G.Sfx.play("slam"); G.Sfx.play("paper"); c.shake(0.024, 350); bg.kick(2); c.fx.ring(desk.x + 98, desk.top(), 260); c.fx.debris(desk.x + 98, desk.top() - 100, 14, "paper", 1.2); c.fx.puff(desk.x + 98, desk.top(), 8);
      { let t = 0; while (t < 0.5) { t += G.dt; h.y = desk.towerTop() - 44; yield; } }
      { let t = 0; while (t < 0.35) { t += G.dt; desk.chain = Math.min(1, t / 0.3); yield; } } G.Sfx.play("clang", 0.8, 1.3); c.fx.word("CLICK!", S.dx - 30, desk.top() - 20, 40, "#fff", 0.8); S.mode = "type";
      yield* h.to({ x: W * 0.76, y: 215, pitch: 0.5, pose: "relax" }, 0.45, E.io); h.drum = 1; yield 0.25;
      // ---- Grok comes through the vent
      const vx = bg.vent.x; c.shake(0.012, 200); G.Sfx.play("thud", 0.8); c.fx.puff(vx, CEIL, 6, 1.2); yield 0.28;
      bg.openVent(); S.grille = { x: vx, y: 34, vx: -150, vy: -80, a: 0, va: 7 }; G.Sfx.play("boom", 0.6); c.fx.puff(vx, CEIL, 12, 1.6); c.fx.debris(vx, CEIL, 6, "chip");
      const gr = c.actor("grok", { x: vx, y: -60, facing: 1, depth: 20 }); gr.play("fall");
      { let vy = 300; while (gr.y < fy) { vy += 2700 * G.dt; gr.y = Math.min(fy, gr.y + vy * G.dt); yield; } } gr.play("land", { restart: true }); c.fx.ring(vx, fy - 10, 280); c.fx.puff(vx, fy, 14, 1.6); c.shake(0.016, 260); G.Sfx.play("thud"); bg.kick(1); desk.wob = 0.6;
      h.drum = 0; S.mode = "cheer"; c.script.run(h.to({ x: W * 0.8, y: 190, pitch: 0.55, pose: "fist" }, 0.35, E.out));
      yield 0.3; gr.play("talk"); c.say(gr, "NOBODY WORKS OVERTIME\nON MY WATCH.", 2.3); yield 2.0; gr.play("charge"); h.shakeAmt = 5; G.Sfx.play("ready"); yield 0.45; G.log("office intro length", c.clock.toFixed(1));
    },
  };

  // ------------------------------------------------------------ things the hand throws, stamps and drops
  function drawThing(g, s) {
    if (!s.kind) { s.kind = G.pick(["stapler", "mug", "plane"]); if (s.kind === "plane") s.spin = 0; }
    const x = s.x, y = s.y, K = 1.4;
    if (s.kind === "plane") { const a = Math.atan2(s.vy, s.vx) + Math.sin(s.age * 9) * 0.08; g.lineStyle(3, 0xffffff, 0.5); g.beginPath(); g.moveTo(x - Math.cos(a) * 36, y - Math.sin(a) * 36); g.lineTo(x - Math.cos(a) * 96, y - Math.sin(a) * 96); g.strokePath(); poly(g, x, y, a, [30, 0, -24, -15, -13, 0, -24, 15], 0xffffff, 3, INKN, 1, K, K); poly(g, x, y, a, [30, 0, -13, 0, -20, 9], 0xdfe6f3, 2, INKN, 1, K, K); }
    else if (s.kind === "mug") { const a = s.a, ca = Math.cos(a), sa = Math.sin(a); g.lineStyle(6, INKN, 1); g.strokeCircle(x + 17 * K * ca, y + 17 * K * sa, 9 * K); poly(g, x, y, a, rectPts(28, 32), 0xffffff, 3, INKN, 1, K, K); poly(g, x, y, a, [-14, -16, 14, -16, 14, -9, -14, -9], 0x7a4a22, 2, INKN, 1, K, K); poly(g, x, y, a, [-14, 2, 14, 2, 14, 8, -14, 8], 0x257de0, 0, INKN, 1, K, K); }
    else { const a = s.a; poly(g, x, y, a, [-26, 6, 26, 6, 26, 13, -26, 13], 0x6b7488, 3, INKN, 1, K, K); poly(g, x, y, a, [-26, 5, -22, -8, 20, -13, 27, -2, 27, 5], 0xd2342c, 3, INKN, 1, K, K); poly(g, x, y, a, [-16, -4, 16, -8, 17, -5, -15, -1], 0xff7a6e, 0, INKN, 1, K, K); }
  }
  function drawStamp(g, x, y, a = 0) { // y: the rubber face (bottom); a: turn around its middle
    const cy = y - 75, ca = Math.cos(a), sa = Math.sin(a), at = (ox, oy) => [x + ox * ca - oy * sa, cy + ox * sa + oy * ca];
    let q = at(0, -34); poly(g, q[0], q[1], a, rectPts(48, 82), 0x6e4520, 3);
    q = at(0, 33); poly(g, q[0], q[1], a, rectPts(224, 56), 0x8a5a2c, 3); q = at(0, 16); poly(g, q[0], q[1], a, rectPts(208, 10), 0xa9713a, 0);
    q = at(0, 67); poly(g, q[0], q[1], a, rectPts(244, 16), 0xb5262e, 3);
  }
  function drawFalling(g, it, floorY) {
    const x = it.x, y = it.y, a = it.a || 0, al = it.alpha === undefined ? 1 : it.alpha;
    if (it.kind === "stack") { for (let i = 0; i < 9; i++) poly(g, x + Math.sin(i * 1.7) * 3, y - 4 - i * 7, a, rectPts(74, 7), i % 2 ? 0xe9eef7 : 0xffffff, 1.5, INKN, al); poly(g, x, y - 32, a, rectPts(80, 66), null, 3, INKN, al); }
    else if (it.kind === "box") { poly(g, x, y - 34, a, rectPts(84, 68), 0xc99a5b, 3, INKN, al); poly(g, x, y - 34, a, [-42, -34, 42, -34, 42, -16, -42, -16], 0xb07f42, 3, INKN, al); poly(g, x, y - 34, a, rectPts(30, 16), 0xffffff, 2, INKN, al); }
    else { poly(g, x, y - 62, a, rectPts(82, 124), 0x8d9bb3, 3, INKN, al); for (let i = 0; i < 3; i++) { const ca = Math.cos(a), sa = Math.sin(a), oy = -40 + i * 40; poly(g, x - oy * sa, y - 62 + oy * ca, a, rectPts(66, 30), 0xa6b3c9, 2.5, INKN, al); poly(g, x - oy * sa, y - 62 + oy * ca, a, rectPts(22, 6), 0x5a6885, 0, INKN, al); } }
  }

  /* the hand fetches a giant rubber stamp and stamps DENIED on the player. o: { dmg, tele, rest, count } */
  function* stampAttack(b, f, S, o = {}) {
    const h = b.hand, fy = f.floorY, n = o.count || 1, tele = (o.tele || 0.85) / b.speed, w = 128;
    h.setPose("fist"); yield* h.to({ x: clamp(f.player.x + 60, 200, f.W - 160), y: -330, pitch: 1.5 }, 0.42 / b.speed, E.in);
    S.stamp = true; G.Sfx.play("whoosh", 0.7);
    for (let i = 0; i < n; i++) {
      const px = () => clamp(f.player.x, 150, f.W - 150) - 36; yield* h.to({ x: px(), y: fy - 490, pitch: 1.5 }, (i ? 0.3 : 0.45) / b.speed, E.out);
      let t = 0; while (t < 0.4 / b.speed) { t += G.dt; h.x += (px() - h.x) * Math.min(1, G.dt * 8); yield; }
      const x = h.x + 36; b.warn(x - w, x + w, tele, { high: true }); f.fx.word("DENIED?", x, fy - 300, 44, "#ff8a8a", tele * 0.9);
      yield* h.to({ y: fy - 545 }, tele, E.out); G.Sfx.play("whoosh", 0.9);
      yield* h.to({ y: fy - S.stampH }, 0.1, E.in);
      const r = f.strike({ x0: x - w, x1: x + w, dmg: b.dmg(o.dmg || 13), heavy: true, knock: 380, up: 420, squash: true, from: b });
      G.Sfx.play("slam"); G.Sfx.play("thud", 0.8, 0.7); f.shake(0.024, 320); f.fx.ring(x, fy - 10, 340, 0xff5a6a); f.fx.puff(x - 110, fy, 8, 1.6); f.fx.puff(x + 110, fy, 8, 1.6); f.fx.debris(x, fy - 20, 8, "paper"); S.bg.kick(1.5); S.slamT = 0.6; inkMark(f, x, fy);
      if (r === "parry") return;
      if (i < n - 1) yield 0.35;
    }
    yield (o.rest === undefined ? 1.3 : o.rest);
    yield* h.to({ y: -330 }, 0.4, E.in); S.stamp = false; h.setPose("relax"); h.x = f.W + 300; h.y = 0; h.pitch = 0.8; yield* h.to({ x: b.homeX, y: b.homeY, pitch: 0.5 }, 0.5, E.out);
  }
  function inkMark(f, x, fy) {
    const t = f.add.text(x, fy + 34, "DENIED", { fontFamily: G.FONT, fontSize: "64px", color: "#d2242e" }).setOrigin(0.5).setDepth(11).setAlpha(0).setScale(1.5, 0.7).setRotation(-0.05);
    f.tweens.add({ targets: t, alpha: 0.85, scaleX: 1.15, scaleY: 0.5, duration: 140, ease: "Back.easeOut" }); f.tweens.add({ targets: t, alpha: 0, duration: 1400, delay: 1800, onComplete: () => t.destroy() });
  }
  /* the fist punches the ceiling and the office comes down: paper piles, boxes, filing cabinets. Every one is warned on the floor. o: { count, dmg, tele } */
  function* rainAttack(b, f, S, o = {}) {
    const h = b.hand, fy = f.floorY, n = o.count || 6, tele = (o.tele || 0.95) / b.speed, W = f.W;
    h.setPose("fist"); yield* h.to({ x: W * 0.62, y: 260, pitch: 0.55 }, 0.4 / b.speed, E.io); yield* h.to({ y: 320, pitch: 0.7 }, 0.2, E.out); G.Sfx.play("whoosh", 0.8);
    yield* h.to({ y: 92, pitch: 0.25 }, 0.1, E.in); G.Sfx.play("slam"); f.shake(0.03, 450); S.bg.kick(3); S.slamT = 0.8; f.fx.ring(h.x - 40, CEIL + 10, 300); for (let i = 0; i < 6; i++) f.fx.puff(G.rnd(60, W - 60), CEIL + 6, 3, 1.4); f.fx.debris(h.x, CEIL + 10, 10, "paper"); f.fx.word("LOOK UP!", W / 2, 250, 56, "#ffb04a", 1);
    const xs = []; for (let i = 0; i < n; i++) { let x, tries = 0; do { x = i % 3 === 0 ? clamp(f.player.x + G.rnd(-40, 40), 90, W - 90) : G.rnd(90, W - 90); } while (tries++ < 12 && xs.some((q) => Math.abs(q - x) < 150)); xs.push(x); }
    f.script.run((function* () { for (let i = 0; i < n; i++) { if (f.over || f.won) return; const it = { x: xs[i], y: -200, kind: G.pick(["stack", "stack", "box", "cabinet"]), t: 0, tele, a: G.rnd(-0.2, 0.2), va: G.rnd(-1, 1), state: 0, dmg: b.dmg(o.dmg || 10), from: b }; b.warn(it.x - 62, it.x + 62, tele, { high: true }); S.rain.push(it); yield 0.36 / b.speed; } })());
    yield 0.35; h.setPose("limp", 10); yield* h.to({ x: clamp(f.player.x < W / 2 ? W - 330 : 420, 300, W - 240), y: fy - 60, pitch: 0.05 }, 0.55, E.in); G.Sfx.play("thud", 0.6); f.fx.puff(h.x, fy, 8); h.tremble = 0.4;
    yield n * 0.36 / b.speed + tele * 0.6 + (o.rest === undefined ? 0.6 : o.rest); h.tremble = 0; h.setPose("relax"); yield* h.to({ x: b.homeX, y: b.homeY, pitch: 0.5 }, 0.45, E.out);
  }
  function updateRain(f, S, dt) {
    const fy = f.floorY, g = S.g;
    for (let i = S.rain.length - 1; i >= 0; i--) {
      const it = S.rain[i]; it.t += dt;
      if (it.state === 0) { // falling: it arrives exactly when the warning is full
        const fall = 0.42, u = clamp((it.t - (it.tele - fall)) / fall, 0, 1); it.y = lerp(-180, fy, u * u); it.a += it.va * dt; const sh = clamp(it.t / it.tele, 0, 1); g.fillStyle(0x000000, 0.12 + 0.2 * sh); g.fillEllipse(it.x, fy + 6, 40 + 80 * sh, 8 + 12 * sh);
        if (it.t >= it.tele) { it.state = 1; it.t = 0; it.y = fy; if (!f.won && !f.over) f.strike({ x0: it.x - 62, x1: it.x + 62, dmg: it.dmg, heavy: true, knock: 300, up: 380, from: it.from }); G.Sfx.play("thud", 0.9, it.kind === "cabinet" ? 0.7 : 1.1); if (it.kind !== "cabinet") G.Sfx.play("paper", 0.8); f.shake(it.kind === "cabinet" ? 0.016 : 0.009, 180); f.fx.ring(it.x, fy - 8, 170); f.fx.puff(it.x, fy, 6, 1.3); f.fx.debris(it.x, fy - 30, it.kind === "cabinet" ? 4 : 12, "paper", 1.1); if (it.kind === "cabinet") { f.fx.debris(it.x, fy - 40, 6, "chip"); it.vy = -620; it.vx = G.rnd(-140, 140); it.va = G.rnd(-5, 5); } S.bg.kick(0.6); }
      } else if (it.kind === "cabinet") { it.vy += 2400 * dt; it.y += it.vy * dt; it.x += it.vx * dt; it.a += it.va * dt; if (it.y > G.H + 260) { S.rain.splice(i, 1); continue; } }
      else { it.alpha = 1 - it.t / 0.22; it.y = fy + it.t * 60; if (it.t >= 0.22) { S.rain.splice(i, 1); continue; } }
      drawFalling(g, it, fy);
    }
  }

  // ------------------------------------------------------------ the stage
  G.Stages.office = {
    bot: "grok", floorY: FLOOR, music: "office", base: "#cfd6e4", loseTitle: "OVERTIME",
    build(f) {
      const W = f.W, cam = f.cameras.main; cam.setRotation(0); cam.setZoom(1); delete f.shake;
      const S = f.S = { t: 0, rain: [], stamp: false, stampH: 206, slamT: 0, mode: "type", free: false, loose: null, geo: null, claudeAnim: true, n: 0, lastPhase: -1, muse: null, mask: null, tilt: 0, tiltTo: 0, boss: null };
      S.bg = G.Backdrops.office(f, null); S.bg.clockTime = 5; S.bg.clockRun = 1 / 90;
      S.dx = clamp(W / 2 - 440, 176, W); S.dy = 542; S.desk = makeDesk(f, { x: S.dx, y: S.dy, k: 0.6, depth: 8 }); S.desk.tower = 34; S.desk.chain = 1; S.desk.stack = 12;
      S.claude = new G.BotRig(f, "claude", { scale: 1.8, x: S.dx, y: S.dy - 14, depth: 6, floor: S.dy }); S.claude.shadowOn = false;
      S.g = f.add.graphics().setDepth(20.5);
    },
    destroy(f) { const S = f.S, cam = f.cameras && f.cameras.main; if (cam) { cam.setRotation(0); cam.setZoom(1); } delete f.shake; if (!S) return; S.claude.destroy(); S.desk.destroy(); if (S.muse) S.muse.destroy(); if (S.mask) S.mask.destroy(); f.S = null; },
    update(f, dt, real) {
      const S = f.S; if (!S) return; S.t += real; S.bg.update(real);
      // Claude in his corner: afraid when a blow is coming or has just landed, cheering when the hand is stunned
      const b = S.boss, danger = f.zones.some((z) => z.life - z.t < 0.5) || S.slamT > 0; S.slamT -= dt;
      if (!S.free) S.mode = b && b.alive && b.stun > 0 ? "cheer" : danger ? "scared" : "type";
      if (S.claudeAnim !== false) deskBot(S.claude, S.mode, S.t);
      S.desk.chainTo = [S.claude.x - 16, S.claude.y - 36]; S.desk.update(real); S.claude.update(real); if (S.muse) S.muse.update(real);
      // the hand shrugs off half of a blow while it is up in the air: the real damage is done when it rests on the floor or lies stunned
      if (b && b.alive) b.armor = b.stun > 0 || b.hand.y > f.floorY - 260 ? 1 : 0.5;
      // the stamp in the hand, the things that fall from the ceiling
      const g = S.g; g.clear();
      if (S.stamp && b) { // the fist holds it while it points down; when the hand is knocked away the stamp tumbles off
        const h = b.hand; if (h.pitch < 1.3 || b.stun > 0) { S.stamp = false; S.loose = { x: h.x + 36, y: Math.min(f.floorY, h.y + S.stampH), vx: G.rnd(-160, 160), vy: -520, a: 0, va: G.rnd(-4, 4) }; } else drawStamp(g, h.x + 36, h.y + S.stampH); }
      if (S.loose) { const q = S.loose; q.vy += 2400 * dt; q.y += q.vy * dt; q.x += q.vx * dt; q.a += q.va * dt; drawStamp(g, q.x, q.y, q.a); if (q.y > G.H + 300) S.loose = null; }
      updateRain(f, S, dt);
      // the floor tilts at the very end
      if (S.tiltTo || S.tilt) { S.tilt = G.approach(S.tilt, S.tiltTo, 2.5, real); const cam = f.cameras.main; cam.setRotation(S.tilt * 0.035 + Math.sin(S.t * 1.3) * 0.006 * S.tilt); cam.setZoom(1 + S.tilt * 0.075); }
    },
    *run(f) {
      const S = f.S, p = f.player, W = f.W, hud = f.hud, bg = S.bg, fy = f.floorY;
      p.x = W * 0.3; f.lock(true);
      const boss = S.boss = f.spawn(new G.HandBoss(f, { hp: 620, look: "toon", scale: 1.5, debris: "paper", marks: [0.66, 0.33], name: "THE BOSS", onDie: function* (b) { yield* outOfTheWindow(f, S, b); } }));
      boss.hand.setPose("fist");
      // slams shake the lamps and the paper tower, and scare Claude
      const shake0 = f.shake.bind(f); f.shake = (a, ms) => { shake0(a, ms); if (a >= 0.016) { bg.kick(a * 60); S.desk.wob = Math.max(S.desk.wob, a * 40); S.slamT = 0.5; } };
      yield* boss.enter({ secs: 0.8 }); bg.kick(1);
      f.say(p.rig, "LET HIM GO.", 1.2); yield 1.2; boss.hand.shakeAmt = 4; f.say({ x: boss.hand.x - 80, y: boss.hand.y - 30 }, "BACK TO WORK!", 1.2, "shout"); G.Sfx.play("boom", 0.5); f.shake(0.01, 300); yield 1.1; boss.hand.shakeAmt = 0;
      hud.banner("PHASE 1", "PAPERWORK", 1.3); G.Sfx.play("ding"); yield 1.2; hud.banner("FIGHT!", "", 0.8, "#ffe27a"); G.Sfx.play("ready"); f.lock(false);
      f.script.run((function* () { hud.showTip("HIT THE HAND WHEN IT RESTS", "HIT THE HAND WHEN IT RESTS  ( J )", "tap"); yield 8; if (f.over || f.won) return; hud.showTip("BLOCK AT THE LAST MOMENT TO STUN IT", "BLOCK ( L ) AT THE LAST MOMENT TO STUN IT", "hold"); yield 7; if (!f.over && !f.won && !boss.grabbed) hud.showTip(null); })());
      const lists = [
        [(b) => b.slam({ dmg: 12, tele: 1.0, rest: 1.6 }), (b) => b.poke({ count: 2, dmg: 8, tele: 0.62, rest: 1.4 }), (b) => b.flick({ count: 3, dmg: 8, gap: 1.0, speed: 660, draw: drawThing, rest: 1.2 })],
        [(b) => stampAttack(b, f, S, { dmg: 13, tele: 0.9, rest: 1.4 }), (b) => b.wipe({ dmg: 12, tele: 1.05, rest: 0.5 }), (b) => b.pound({ count: 3, dmg: 10, tele: 0.62, rest: 1.2 }), (b) => b.slam({ dmg: 13, tele: 0.95, rest: 1.4 }), (b) => b.flick({ count: 4, dmg: 8, gap: 0.85, speed: 720, draw: drawThing, rest: 1.1 })],
        [(b) => b.grab({ dmg: 3, tele: 0.9, squeezes: 4, taps: 8, crash: 2 }), (b) => rainAttack(b, f, S, { count: 6, dmg: 10, tele: 1.0 }), (b) => stampAttack(b, f, S, { dmg: 13, tele: 0.85, rest: 1.3, count: 2 }), (b) => b.wipe({ dmg: 12, tele: 1.0, rest: 0.5 }), (b) => b.pound({ count: 3, dmg: 10, tele: 0.6, rest: 1.1 }), (b) => b.poke({ count: 3, dmg: 9, tele: 0.5, rest: 1.3 }), (b) => b.slam({ dmg: 14, tele: 0.9, rest: 1.3 })],
      ];
      boss.brain = function* (b) {
        if (b.hand.flip < 0) { yield* b.hand.to({ x: -360, y: fy - 300 }, 0.3, E.in); b.hand.flip = 1; b.hand.x = W + 340; yield* b.hand.to({ x: b.homeX, y: b.homeY, pitch: 0.5, pose: "relax" }, 0.45, E.out); }
        if (S.lastPhase !== b.phase) { S.lastPhase = b.phase; S.n = 0; }
        const list = lists[b.phase]; yield* list[S.n++ % list.length](b); yield* b.idle(b.phase === 0 ? 0.8 : 0.55);
      };
      boss.onPhase = function* (b, n) {
        b.hand.tremble = 0;
        G.log("office phase", n + 1, "at", f.clock.toFixed(1), "hp", Math.round(p.hp));
        if (n === 1) { bg.setMood(1); bg.clockSpin = 1.6; G.Sfx.play("boom", 0.7); f.flash(0xff2a3a, 0.35, 500); yield* b.shout("hand2", "YOU NEED TO WORK\nOVERTIME!!!", { wait: 0.44, min: 2.4 }); b.speed = 1.08; hud.banner("PHASE 2", "OVERTIME", 1.3, "#ff7a86"); G.Sfx.play("ding", 1, 0.8); yield 0.6; }
        else { bg.setMood(2); bg.clockSpin = 2.2; bg.kick(4); G.Sfx.play("boom", 0.9); f.flash(0xffffff, 0.4, 300); f.fx.debris(W / 2, CEIL + 20, 16, "paper", 1.4); yield* b.shout("hand3", "YOU WILL WORK!!!", { wait: 0.42, min: 2.3 }); b.speed = 1.17; hud.banner("PHASE 3", "DEADLINE", 1.3, "#ff4b5a"); G.Sfx.play("ding", 1, 0.7); yield 0.6; }
      };
      boss.start();
      yield () => boss.dead; G.log("office won at", f.clock.toFixed(1), "hp", Math.round(p.hp));
      // ---- Grok frees Claude
      hud.showTip(null); f.lock(true); p.poseLock = true; p.faceLock = true; yield () => p.onGround && (p.state === "idle" || p.state === "walk" || p.state === "block"); p.set("idle");
      { const x0 = p.x, x1 = S.dx + 150, T = clamp(Math.abs(x1 - x0) / 900, 0.25, 0.8); p.facing = x1 < x0 ? -1 : 1; p.rig.play("run"); for (let t = 0; t < T; t += G.dt) { p.x = lerp(x0, x1, E.io(Math.min(1, t / T))); yield; } p.x = x1; }
      p.facing = -1; p.rig.play("slashbig", { restart: true, next: "idle" }); G.Sfx.play("swoosh", 1); yield 0.2;
      S.desk.chain = 0; G.Sfx.play("shing", 1); G.Sfx.play("clang", 0.9, 1.4); f.fx.slash(S.dx + 10, S.dy - 60, -0.6, 220); f.fx.spark(S.dx, S.dy - 60, 22, 1.3); f.fx.debris(S.dx, S.dy - 60, 8, "chip"); f.stop(0.08); f.shake(0.01, 160);
      S.free = true; S.mode = "cheer"; S.claudeAnim = false; S.claude.set({ sword: false }); S.claude.play("jump"); S.claude.setDepth(9);
      { const c = S.claude, x0 = c.x, y0 = c.y, y1 = S.desk.top(); for (let t = 0; t < 0.4; t += G.dt) { const u = Math.min(1, t / 0.4); c.y = lerp(y0, y1, u) - Math.sin(u * 3.1416) * 50; yield; } c.y = y1; c.play("win"); S.desk.wob = 0.8; }
      G.Sfx.play("ready"); hud.banner("GROK WINS!", "", 1.5, "#ffe27a"); p.rig.play("win"); f.say(S.claude, "FREE!", 1.2); yield 1.5;
      // ---- the hook: the wind from the broken window, and Muse
      { const t0 = S.t; yield* windBeat(f, S); G.log("office end beat", (S.t - t0).toFixed(1), "total", f.clock.toFixed(1)); }
      f.finish();
    },
  };

  /* the hand's end: flung back through the big window, it hangs a moment and drops to the street far below */
  function* outOfTheWindow(f, S, b) {
    const h = b.hand, bg = S.bg, w = bg.win, wx = (w.x0 + w.x1) / 2, fy = f.floorY;
    h.tremble = 0; h.shakeAmt = 0; h.flip = 1; h.setPose("limp", 8); bg.setMood(2);
    yield* h.to({ x: wx + 150, y: 250, pitch: 0.25, scale: 1.5 }, 0.3, E.out);
    G.Sfx.play("whoosh", 1.1); yield* h.to({ x: wx + 30, y: 300, pitch: -0.2, scale: 0.7 }, 0.36, E.in);
    // through the glass
    bg.breakWindow(); G.Sfx.play("clang", 1, 0.7); G.Sfx.play("boom", 0.9); G.Sfx.play("shing", 0.8, 1.6); f.shake(0.03, 450); f.flash(0xffffff, 0.5, 220); f.stop(0.1); bg.kick(3);
    f.fx.ring(wx, 290, 420, 0xd8f0ff, 0.5); f.fx.spark(wx, 290, 40, 1.8, [0xffffff, 0xd8f0ff, 0x9fd4f7]); f.fx.debris(wx, 290, 16, "chip", 1.2, [0xffffff, 0xd8f0ff, 0xbfe6ff]);
    S.mask = f.make.graphics(); S.mask.fillStyle(0xffffff, 1); S.mask.fillRect(w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0); const mask = S.mask.createGeometryMask(); h.img.setMask(mask); h.arm.setMask(mask); h.shadowOn = false; S.geo = mask;
    yield* h.to({ x: wx, y: 262, pitch: -0.75, scale: 0.56 }, 0.34, E.out); yield 0.1;
    G.Sfx.play("whoosh", 0.7, 0.7); yield* h.to({ y: 700, pitch: -1.35, scale: 0.42 }, 0.75, E.in); h.visible = false;
    f.fx.word("...", wx, 420, 40, "#fff", 0.6); yield 0.5; G.Sfx.play("thud", 0.5, 0.6); f.shake(0.006, 200); yield 0.25;
  }
  /* under 8 seconds: the wind pulls at everything, Muse runs in late and is blown out over New York */
  function* windBeat(f, S) {
    const p = f.player, W = f.W, bg = S.bg, w = bg.win, wx = (w.x0 + w.x1) / 2, fy = f.floorY, cl = S.claude;
    G.Sfx.play("whoosh", 1.2, 0.6); bg.wind = 0.6; S.tiltTo = 0.5; p.rig.play("idle"); p.facing = 1; cl.play("scared");
    f.fx.word("WHOOOSH", wx, 200, 50, "#dff3ff", 1.2); yield 0.7;
    const m = S.muse = new G.BotRig(f, "muse", { scale: 3, x: W + 90, y: fy, floor: fy, depth: 21, facing: -1 }); m.play("run");
    { const x0 = W + 90, x1 = Math.min(W - 150, wx + 400); for (let t = 0; t < 0.6; t += G.dt) { m.x = lerp(x0, x1, E.out(Math.min(1, t / 0.6))); yield; } } m.play("idle"); f.say(m, "DID I MISS THE FIGHT?", 1.1); yield 1.05;
    // the gust
    bg.wind = 1; S.tiltTo = 1; G.Sfx.play("whoosh", 1.4, 0.8); G.Sfx.play("bot", 2, true); f.shake(0.012, 600); m.play("knock", { restart: true }); p.rig.play("scared"); p.rig.set({ l: 14 }); cl.set({ sword: false, l: 10 });
    { const x0 = m.x, y0 = m.y, T = 0.95; m.shadowOn = false; for (let t = 0; t < T; t += G.dt) { const u = Math.min(1, t / T), e = E.in(u); m.x = lerp(x0, wx + 20, e) + Math.sin(u * 9) * 14 * (1 - u); m.y = lerp(y0, 330, E.out(u)) - Math.sin(u * 3.1416) * 60; m.img.setScale(lerp(1, 0.4, e)); if (Math.random() < G.dt * 20) f.fx.debris(m.x, m.y - 60, 1, "paper", 0.5); yield; } }
    if (S.geo) m.img.setMask(S.geo); f.fx.word("WAAAH!", wx - 10, 250, 64, "#8dffcf", 1.5); f.fx.ring(wx, 300, 200, 0xffffff, 0.4);
    { const y0 = m.y, x0 = m.x; for (let t = 0; t < 0.8; t += G.dt) { const u = Math.min(1, t / 0.8); m.y = lerp(y0, 560, E.in(u)) - Math.sin(u * 3.1416) * 30; m.x = x0 + u * 30; m.img.setScale(lerp(0.4, 0.2, u)); yield; } } m.visible = false;
    f.fx.word("waaah...", wx + 30, 400, 34, "#8dffcf", 1.2); p.rig.set({ face: "oh", l: 10 }); f.say(p.rig, "...MUSE?!", 1.2); yield 0.5; f.say(cl, "AFTER HIM!", 1.0); yield 1.0;
  }

  G.Stages.office.debugDraw = { drawThing, drawFalling };
  G.Flow.register({
    id: "office", order: 20, name: "THE OFFICE", steps: [
      { scene: "Slide", data: { from: "roof", to: "office", bots: ["claude"], title: "THE OFFICE", sub: "WORLD 2", music: "office" }, checkpoint: false, label: "slide to the office" },
      { scene: "Cutscene", data: { name: "office_intro" }, checkpoint: false, label: "office intro" },
      { scene: "Fight", data: { stage: "office" }, label: "office fight" },
    ],
  });
})(window.G);
