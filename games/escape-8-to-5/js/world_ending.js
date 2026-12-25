/* The ending: 5:00 PM, the beach. The three bots on sunbeds with sunglasses and cocktails, the boss on the phone (briefly),
   the man from the opening on his yacht, then the score.
   Parts: G.Backdrops.beach (sky, sea, yacht, sand, palms; it can turn to sunset), the cutscene "beach", the scene "Score".
   Uses G.Kit from world_intro.js (baked textures, captions). Everything is drawn in code. */
(function (G) {
  "use strict";
  const INK = G.INK, H = 720, E = G.ease, lerp = G.lerp, ramp = G.ramp, TAU = Math.PI * 2, HOR = 312, SHORE = 468, GROUND = 614;
  const Kit = G.Kit, tex = Kit.tex, rr = Kit.rr, fs = Kit.fs, poly = Kit.poly;
  const grad = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(s[0] === undefined ? i / (stops.length - 1) : s[0], s[1])); return g; };

  // ------------------------------------------------------------------ painting
  function paintSky(c, W, h, set) { c.fillStyle = grad(c, 0, 0, 0, h, set ? [[0, "#2c2560"], [0.45, "#a8457c"], [0.78, "#ff8f52"], [1, "#ffd884"]] : [[0, "#2f95e6"], [0.6, "#8fd3f7"], [1, "#e3f6fb"]]); c.fillRect(0, 0, W, h); }
  function paintSea(c, W, h, set) { c.fillStyle = grad(c, 0, 0, 0, h, set ? [[0, "#6a3f86"], [0.4, "#c2607c"], [1, "#ffa46a"]] : [[0, "#1583c9"], [0.45, "#2bb0da"], [1, "#86e6dc"]]); c.fillRect(0, 0, W, h); c.fillStyle = set ? "rgba(255,230,170,.5)" : "rgba(255,255,255,.55)"; c.fillRect(0, 0, W, 2); }
  function paintSand(c, W, h) {
    c.fillStyle = grad(c, 0, 0, 0, h, [[0, "#f8e4ad"], [1, "#e8c27a"]]); c.fillRect(0, 0, W, h); let s = 11; const rnd = () => { s = s * 16807 % 2147483647; return s / 2147483647; };
    for (let i = 0; i < W * 0.5; i++) { c.fillStyle = rnd() > 0.5 ? "rgba(190,140,70,.25)" : "rgba(255,250,225,.5)"; c.fillRect(rnd() * W, 16 + rnd() * (h - 16), 2 + rnd() * 2, 2); }
    c.strokeStyle = "rgba(190,140,70,.28)"; c.lineWidth = 3; c.lineCap = "round"; for (let i = 0; i < 9; i++) { const x = rnd() * W, y = 60 + rnd() * (h - 80), w = 60 + rnd() * 120; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 10, x + w, y); c.stroke(); }
    // a starfish and two shells
    const star = (x, y, r, col) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - 1.3, rr2 = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.7); } c.closePath(); fs(c, col, 3); };
    star(W * 0.07 + 30, h - 60, 22, "#ff8a5c"); for (const [x, y] of [[W * 0.46, h - 34], [W * 0.93, 96]]) { c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x, y - 26, x + 14, y); c.closePath(); fs(c, "#fff1e0", 3); c.lineWidth = 2; for (const d of [-6, 0, 6]) { c.beginPath(); c.moveTo(x + d, y); c.lineTo(x + d * 0.4, y - 13); c.stroke(); } }
  }
  function paintCloud(c) { c.fillStyle = "#ffffff"; for (const [x, y, r] of [[60, 70, 38], [110, 52, 46], [170, 60, 42], [220, 74, 32], [140, 82, 40], [90, 84, 34]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillRect(50, 80, 190, 28); c.fillStyle = "rgba(120,170,220,.25)"; c.fillRect(40, 96, 220, 14); c.clearRect(0, 108, 300, 40); }
  function paintFrond(c) {   // 300 x 110, the stem starts at (0, 55)
    c.lineJoin = "round"; for (let i = 0; i < 13; i++) { const k = i / 12, x = 18 + k * 250, y = 55 - Math.sin(k * 2.6) * 26 + k * k * 42, len = (1 - Math.abs(k - 0.4) * 0.9) * 46 + 12; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x - 9, y); c.quadraticCurveTo(x + 10, y + d * len * 0.6, x + 30, y + d * len + (d > 0 ? 12 : 0)); c.quadraticCurveTo(x + 22, y + d * len * 0.3, x + 11, y); c.closePath(); fs(c, d > 0 ? "#2f9950" : "#48b865", 3); } }
    c.beginPath(); c.moveTo(0, 55); for (let i = 1; i <= 12; i++) { const k = i / 12; c.lineTo(18 + k * 262, 55 - Math.sin(k * 2.6) * 26 + k * k * 42); } c.lineWidth = 9; c.strokeStyle = INK; c.lineCap = "round"; c.stroke(); c.lineWidth = 4; c.strokeStyle = "#2f7d45"; c.stroke();
  }
  function paintBall(c) { const cols = ["#ff5a5a", "#ffffff", "#ffd23f", "#ffffff", "#3fa9f5", "#ffffff"]; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(40, 40); c.arc(40, 40, 36, i / 6 * TAU, (i + 1) / 6 * TAU); c.closePath(); c.fillStyle = cols[i]; c.fill(); } c.beginPath(); c.arc(40, 40, 36, 0, 7); fs(c, null, 3.5); c.beginPath(); c.arc(40, 40, 7, 0, 7); fs(c, "#fff", 2.5); c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.ellipse(28, 24, 12, 7, -0.6, 0, 7); c.fill(); }
  function paintYacht(c) {   // painted at 2x. Units: x -240..240, the waterline at y = 0 (up is negative)
    c.translate(480, 500); c.scale(2, 2); c.lineJoin = "round";
    // radar mast and flag
    c.lineWidth = 5; c.strokeStyle = INK; c.beginPath(); c.moveTo(34, -134); c.lineTo(34, -196); c.moveTo(18, -172); c.lineTo(50, -172); c.stroke(); c.lineWidth = 2; c.strokeStyle = "#fff"; c.stroke(); c.beginPath(); c.ellipse(34, -164, 16, 5, 0, 0, 7); fs(c, "#e8eef7", 2.5);
    // two decks of cabin
    rr(c, -18, -136, 112, 42, 12); fs(c, "#ffffff", 3); rr(c, -6, -126, 88, 18, 7); fs(c, "#23406e", 2.5); c.fillStyle = "rgba(255,255,255,.35)"; poly(c, [[10, -126], [30, -126], [22, -108], [2, -108]]); c.fill();
    poly(c, [[-62, -52], [-52, -98], [150, -98], [176, -52]]); fs(c, "#f4f7fb", 3); for (let i = 0; i < 5; i++) { rr(c, -34 + i * 36, -86, 26, 16, 5); fs(c, "#23406e", 2.5); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-30 + i * 36, -84, 7, 12); }
    c.fillStyle = "#ffb347"; c.fillRect(-56, -60, 226, 5);
    // hull
    c.beginPath(); c.moveTo(-222, -52); c.lineTo(-208, -4); c.quadraticCurveTo(-204, 2, -190, 2); c.lineTo(150, 2); c.quadraticCurveTo(200, -10, 236, -64); c.lineTo(180, -52); c.closePath(); fs(c, "#ffffff", 3.5);
    c.save(); c.clip(); c.fillStyle = "#1f4f9a"; c.fillRect(-240, -16, 500, 8); c.fillStyle = "#e2463f"; c.fillRect(-240, -5, 500, 10); c.fillStyle = "rgba(40,80,140,.12)"; c.fillRect(-240, -30, 500, 40); c.restore();
    c.fillStyle = "#23406e"; c.font = `bold 11px ${G.FONT2}`; c.textAlign = "center"; c.fillText("S.S. PASSIVE INCOME", -80, -26); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(120 + i * 20, -34, 4.5, 0, 7); fs(c, "#23406e", 2); }
    // stern rail
    c.lineWidth = 2.5; c.strokeStyle = INK; c.beginPath(); c.moveTo(-220, -52); c.lineTo(-220, -76); c.lineTo(-64, -76); for (let x = -200; x < -70; x += 26) { c.moveTo(x, -76); c.lineTo(x, -52); } c.stroke();
  }
  function paintMan(c) {   // 2x; units: he sits with the deck at y = 0, x 0 = the middle of his chair. He looks at us through sunglasses
    c.translate(120, 190); c.scale(2, 2); c.lineJoin = "round"; c.lineCap = "round";
    // deck chair
    poly(c, [[-26, -58], [22, -58], [26, -6], [-30, -6]]); fs(c, "#ffd23f", 2.5); c.fillStyle = "#fff"; for (let i = 0; i < 3; i++) c.fillRect(-25 + i * 17, -56, 8, 48); c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); c.moveTo(-30, -6); c.lineTo(-34, 0); c.moveTo(26, -6); c.lineTo(30, 0); c.stroke();
    // legs and slippers
    c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); c.moveTo(-8, -10); c.lineTo(-12, -2); c.moveTo(8, -10); c.lineTo(13, -2); c.stroke(); c.lineWidth = 5.5; c.strokeStyle = "#f3c9a0"; c.stroke(); for (const x of [-14, 14]) { c.beginPath(); c.ellipse(x, 0, 8, 4, 0, 0, 7); fs(c, "#e2463f", 2); }
    // bathrobe
    c.beginPath(); c.moveTo(-20, -48); c.quadraticCurveTo(-26, -24, -20, -8); c.lineTo(20, -8); c.quadraticCurveTo(26, -24, 20, -48); c.quadraticCurveTo(0, -56, -20, -48); c.closePath(); fs(c, "#ffffff", 2.5); poly(c, [[-7, -51], [7, -51], [0, -32]]); fs(c, "#f3c9a0", 2); c.strokeStyle = "#7fc4ee"; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -51); c.lineTo(0, -31); c.lineTo(8, -51); c.stroke(); c.fillStyle = "#7fc4ee"; c.fillRect(-21, -24, 42, 5);
    c.lineWidth = 10; c.strokeStyle = INK; c.beginPath(); c.moveTo(-20, -44); c.lineTo(-27, -26); c.lineTo(-18, -18); c.stroke(); c.lineWidth = 6.5; c.strokeStyle = "#fff"; c.stroke(); c.beginPath(); c.arc(-17, -17, 4.2, 0, 7); fs(c, "#f3c9a0", 2);   // the arm that rests
    // head, sunglasses, a small smile, the hair of the opening
    c.beginPath(); c.ellipse(0, -66, 13, 14.5, 0, 0, 7); fs(c, "#f3c9a0", 2.5);
    const sp = [[-15, -64], [-22, -70], [-15, -73], [-24, -84], [-12, -81], [-14, -96], [-4, -85], [2, -100], [6, -85], [16, -95], [13, -80], [25, -83], [15, -73], [22, -68], [14, -66], [10, -76], [-9, -76]]; poly(c, sp); fs(c, "#141a30", 2.5, "#0a0e1e");
    rr(c, -12, -70, 10.5, 7.5, 3); fs(c, "#17203a", 1.5); rr(c, 1.5, -70, 10.5, 7.5, 3); fs(c, "#17203a", 1.5); c.fillStyle = "rgba(255,255,255,.7)"; c.fillRect(-10, -69, 3, 2); c.fillRect(3.5, -69, 3, 2); c.lineWidth = 1.6; c.strokeStyle = INK; c.beginPath(); c.moveTo(-1.5, -67); c.lineTo(1.5, -67); c.moveTo(-5, -58); c.quadraticCurveTo(0, -54, 5, -58); c.stroke();
  }
  function paintManArm(c) {   // 2x; the shoulder at (20, 100) of the texture, the arm points up, a glass in the hand
    c.translate(20, 100); c.scale(2, 2); c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 10; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, 0); c.lineTo(2, -24); c.stroke(); c.lineWidth = 6.5; c.strokeStyle = "#fff"; c.stroke(); c.beginPath(); c.arc(2, -27, 4.4, 0, 7); fs(c, "#f3c9a0", 2);
    poly(c, [[-5, -44], [10, -44], [2.5, -34]]); fs(c, "#ffb347", 1.8); c.lineWidth = 1.8; c.beginPath(); c.moveTo(2.5, -34); c.lineTo(2.5, -27); c.stroke(); c.beginPath(); c.arc(9, -45, 2.6, 0, 7); fs(c, "#e2463f", 1.5);
  }
  function paintLaptop(c) {   // 2x; a low table with a laptop; the screen (62 x 40 units, its picture is live) starts at unit (-31, -66)
    c.translate(80, 150); c.scale(2, 2); c.lineJoin = "round"; c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); c.moveTo(-22, -18); c.lineTo(-26, 0); c.moveTo(22, -18); c.lineTo(26, 0); c.stroke(); rr(c, -32, -22, 64, 5, 2); fs(c, "#b9793a", 2.5);
    poly(c, [[-30, -24], [30, -24], [35, -22], [-35, -22]]); fs(c, "#c9d2e0", 2); rr(c, -34, -69, 68, 46, 5); fs(c, "#dfe6f0", 2.5); rr(c, -31, -66, 62, 40, 3); fs(c, "#0f1b3d", 2);
  }
  function paintBed(c, col) {   // 360 x 180; the bot's pivot (its feet) is at (210, 112); the sand is at y = 150
    const px = 210, py = 112, seat = py - 4, a = [px - 77, seat], b = [px - 192, seat - 100], e = [px + 122, seat]; c.lineCap = "round"; c.lineJoin = "round";
    c.fillStyle = "rgba(120,80,30,.25)"; c.beginPath(); c.ellipse(px - 20, 152, 170, 13, 0, 0, 7); c.fill();
    const wood = (pts, w) => { for (const [lw, col2] of [[w + 6, INK], [w, "#c98a45"]]) { c.lineWidth = lw; c.strokeStyle = col2; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } };
    wood([[a[0] + 16, seat + 10], [a[0] + 4, 150]], 7); wood([[e[0] - 18, seat + 10], [e[0] - 8, 150]], 7); wood([[b[0] + 30, b[1] + 34], [a[0] - 40, 150]], 7); wood([b, a, e], 9);
    // the cloth: stripes along the back and the seat
    const band = (p0, p1, n) => { const dx = (p1[0] - p0[0]) / n, dy = (p1[1] - p0[1]) / n, L = Math.hypot(dx, dy), nx = -dy / L * 9, ny = dx / L * 9; for (let i = 0; i < n; i++) { const x = p0[0] + dx * i, y = p0[1] + dy * i; poly(c, [[x + nx, y + ny], [x + dx + nx, y + dy + ny], [x + dx - nx, y + dy - ny], [x - nx, y - ny]]); c.fillStyle = i % 2 ? "#ffffff" : col; c.fill(); } poly(c, [[p0[0] + nx, p0[1] + ny], [p1[0] + nx, p1[1] + ny], [p1[0] - nx, p1[1] - ny], [p0[0] - nx, p0[1] - ny]]); fs(c, null, 3); };
    band([b[0] + 6, b[1] - 3], [a[0] + 3, seat - 7], 8); band([a[0] + 3, seat - 7], [e[0] - 4, seat - 7], 11);
    rr(c, b[0] - 8, b[1] - 16, 46, 22, 10); c.save(); c.translate(b[0] + 15, b[1] - 5); c.rotate(0.72); rr(c, -24, -11, 48, 22, 10); fs(c, "#fff7e0", 3); c.restore();   // a little pillow
  }
  function paintSwordInSand(c, kind) {   // 90 x 210, stuck in the sand at (45, 196)
    const col = G.BOTS[kind].color; c.lineJoin = "round"; c.save(); c.translate(45, 0); c.rotate(kind === "grok" ? 0.07 : kind === "muse" ? -0.09 : 0.03);
    poly(c, [[-7, 52], [7, 52], [7, 190], [0, 200], [-7, 190]]); fs(c, "#eef3fb", 3); c.strokeStyle = "#a9b7d0"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 58); c.lineTo(0, 186); c.stroke(); c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(-5, 60, 2.5, 110);
    rr(c, -5, 16, 10, 34, 4); fs(c, "#3a2a1e", 2.5); c.beginPath(); c.arc(0, 14, 7, 0, 7); fs(c, col, 2.5); rr(c, -22, 44, 44, 10, 5); fs(c, col, 3); c.restore();
    c.fillStyle = "#e3bb72"; c.beginPath(); c.ellipse(45, 200, 26, 8, 0, 0, 7); c.fill(); c.strokeStyle = "rgba(150,100,40,.5)"; c.lineWidth = 2; c.beginPath(); c.ellipse(45, 200, 26, 8, 0, Math.PI, TAU); c.stroke();
  }
  function paintTowel(c, col) {   // 100 x 150: hangs over the guard of the sword, the fold at (50, 10)
    c.lineJoin = "round"; c.beginPath(); c.moveTo(22, 8); c.quadraticCurveTo(50, -2, 78, 8); c.quadraticCurveTo(88, 70, 82, 132); c.quadraticCurveTo(72, 140, 62, 132); c.quadraticCurveTo(56, 80, 54, 30); c.lineTo(46, 30); c.quadraticCurveTo(44, 70, 38, 112); c.quadraticCurveTo(28, 120, 18, 112); c.quadraticCurveTo(12, 60, 22, 8); c.closePath(); fs(c, "#ffffff", 3); c.save(); c.clip(); c.fillStyle = col; for (let y = 20; y < 150; y += 26) c.fillRect(0, y, 100, 12); c.fillStyle = "rgba(20,30,60,.12)"; c.fillRect(46, 0, 12, 150); c.restore(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  }
  function paintGlass(c) {   // 64 x 96, its foot stands at (32, 92)
    c.lineJoin = "round"; c.lineCap = "round"; c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(38, 44); c.lineTo(54, 4); c.stroke(); c.lineWidth = 3; c.strokeStyle = "#ff5a8a"; c.stroke(); c.strokeStyle = "#fff"; c.setLineDash([4, 5]); c.stroke(); c.setLineDash([]);
    poly(c, [[8, 26], [56, 26], [34, 58], [30, 58]]); fs(c, "rgba(255,255,255,.55)", 3); poly(c, [[14, 33], [50, 33], [33.5, 56], [30.5, 56]]); c.fillStyle = grad(c, 0, 33, 0, 56, [[0, "#ffb347"], [1, "#ff5a8a"]]); c.fill();
    c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); c.moveTo(32, 58); c.lineTo(32, 86); c.stroke(); c.beginPath(); c.ellipse(32, 88, 14, 4.5, 0, 0, 7); fs(c, "rgba(255,255,255,.8)", 3);
    c.beginPath(); c.arc(13, 26, 9, 0, 7); fs(c, "#ffe14d", 2.5); c.beginPath(); c.arc(13, 26, 4.5, 0, 7); fs(c, "#fff6b0", 0);
  }
  function paintUmbrella(c) {   // 60 x 60, the foot of its stick at (30, 58)
    c.lineJoin = "round"; c.lineWidth = 5; c.strokeStyle = INK; c.beginPath(); c.moveTo(30, 56); c.lineTo(30, 16); c.stroke(); c.lineWidth = 2; c.strokeStyle = "#f3e2b0"; c.stroke();
    c.beginPath(); c.moveTo(3, 26); c.quadraticCurveTo(30, -12, 57, 26); c.closePath(); fs(c, "#ff5a8a", 3); c.save(); c.clip(); c.fillStyle = "#ffe14d"; poly(c, [[30, 0], [20, 28], [10, 28]]); c.fill(); poly(c, [[30, 0], [40, 28], [50, 28]]); c.fill(); c.restore(); c.beginPath(); c.arc(30, 5, 3, 0, 7); fs(c, "#fff", 2);
  }
  function paintShades(c) {   // 70 x 30, the bridge at (35, 12)
    c.lineJoin = "round"; c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); c.moveTo(4, 10); c.lineTo(66, 10); c.stroke();
    for (const x of [6, 38]) { c.beginPath(); c.moveTo(x, 5); c.lineTo(x + 27, 5); c.quadraticCurveTo(x + 27, 26, x + 13, 26); c.quadraticCurveTo(x, 26, x, 5); c.closePath(); fs(c, "#141a30", 3, "#05070f"); c.fillStyle = "rgba(255,255,255,.55)"; poly(c, [[x + 5, 8], [x + 11, 8], [x + 7, 16], [x + 3, 14]]); c.fill(); c.fillStyle = "rgba(120,200,255,.35)"; poly(c, [[x + 15, 8], [x + 19, 8], [x + 13, 20], [x + 10, 19]]); c.fill(); }
  }
  function paintMirror(c) {   // 150 x 96: a folding sun reflector seen a little from above; it is held at (60, 62)
    c.lineJoin = "round"; const silver = (pts, a, b) => { poly(c, pts); fs(c, grad(c, pts[0][0], pts[0][1], pts[2][0], pts[2][1], [[0, a], [0.5, "#ffffff"], [1, b]]), 3); };
    silver([[30, 30], [104, 14], [118, 58], [44, 74]], "#cfd8e6", "#aebbd0"); silver([[30, 30], [44, 74], [10, 66], [4, 22]], "#aebbd0", "#dfe6f2"); silver([[104, 14], [118, 58], [146, 36], [136, 2]], "#dfe6f2", "#aebbd0");
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3; c.beginPath(); c.moveTo(52, 36); c.lineTo(96, 26); c.moveTo(58, 52); c.lineTo(82, 47); c.stroke();
  }
  function paintPhone(c) {   // 2x: 120 x 200
    c.scale(2, 2); c.lineJoin = "round"; rr(c, 4, 4, 52, 92, 9); fs(c, "#1b2238", 3); rr(c, 8, 12, 44, 72, 4); c.fillStyle = grad(c, 0, 12, 0, 84, [[0, "#5a1420"], [1, "#b3262f"]]); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `11px ${G.FONT}`; c.fillText("THE BOSS", 30, 30); c.font = `bold 6px ${G.FONT2}`; c.fillText("calling...", 30, 39);
    c.beginPath(); c.arc(30, 53, 9, 0, 7); c.fillStyle = "#f3c9a0"; c.fill(); c.fillStyle = "#17203a"; c.fillRect(21, 55, 18, 8);   // a tiny fist in a cuff
    c.beginPath(); c.arc(19, 74, 6, 0, 7); c.fillStyle = "#35c26a"; c.fill(); c.beginPath(); c.arc(41, 74, 6, 0, 7); c.fillStyle = "#ff4b4b"; c.fill();
  }
  function paintTable(c) { c.lineJoin = "round"; c.lineWidth = 9; c.strokeStyle = INK; c.lineCap = "round"; c.beginPath(); c.moveTo(35, 14); c.lineTo(35, 56); c.stroke(); c.lineWidth = 4; c.strokeStyle = "#c98a45"; c.stroke(); c.beginPath(); c.ellipse(35, 58, 20, 6, 0, 0, 7); fs(c, "#c98a45", 3); c.beginPath(); c.ellipse(35, 12, 32, 9, 0, 0, 7); fs(c, "#e3a65c", 3); }

  /* a crab on a Graphics object. k: size, lift: 0..1 one claw raised, hold: draws nothing itself, returns where the raised claw is */
  function drawCrab(g, x, y, t, k, lift, walk) {
    const INKN = 0x17203a, RED = 0xe2463f, w = walk === undefined ? 1 : walk;
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const ph = Math.sin(t * 20 + i * 2.1 + (d > 0 ? 1.5 : 0)) * w, kx = x + d * (17 + i * 4) * k, ky = y - (13 - i * 3) * k + ph * 2 * k, fx = x + d * (23 + i * 6) * k + ph * 3 * k, fy = y; g.lineStyle(4.5 * k, INKN, 1); g.lineBetween(x + d * 10 * k, y - 9 * k, kx, ky); g.lineBetween(kx, ky, fx, fy); g.lineStyle(2.2 * k, RED, 1); g.lineBetween(x + d * 10 * k, y - 9 * k, kx, ky); g.lineBetween(kx, ky, fx, fy); }
    const by = y - 13 * k + Math.abs(Math.sin(t * 20)) * 1.5 * k * w; let claw = null;
    for (const d of [-1, 1]) { const up = d > 0 ? lift || 0 : 0, cx = x + d * (24 - up * 10) * k, cy = by - (6 + up * 26) * k + Math.sin(t * 5 + d) * 1.5 * k; g.lineStyle(6 * k, INKN, 1); g.lineBetween(x + d * 13 * k, by - 2 * k, cx, cy); g.lineStyle(3 * k, RED, 1); g.lineBetween(x + d * 13 * k, by - 2 * k, cx, cy); g.fillStyle(INKN, 1); g.fillCircle(cx, cy, 8.5 * k); g.fillStyle(RED, 1); g.fillCircle(cx, cy, 6.5 * k); g.fillStyle(INKN, 1); g.fillTriangle(cx, cy, cx + d * 3 * k, cy - 9 * k, cx + d * 9 * k, cy - 5 * k); if (d > 0) claw = [cx, cy]; }
    g.fillStyle(INKN, 1); g.fillEllipse(x, by, 40 * k, 26 * k); g.fillStyle(RED, 1); g.fillEllipse(x, by, 35 * k, 21 * k); g.fillStyle(0xff7a70, 1); g.fillEllipse(x - 4 * k, by - 4 * k, 16 * k, 7 * k);
    for (const d of [-1, 1]) { const ex = x + d * 6 * k, ey = by - 17 * k + Math.sin(t * 3 + d) * k; g.lineStyle(3 * k, INKN, 1); g.lineBetween(x + d * 5 * k, by - 8 * k, ex, ey); g.fillStyle(INKN, 1); g.fillCircle(ex, ey, 5 * k); g.fillStyle(0xffffff, 1); g.fillCircle(ex, ey, 3.6 * k); g.fillStyle(INKN, 1); g.fillCircle(ex + 1 * k, ey, 1.7 * k); }
    return claw;
  }

  // ------------------------------------------------------------------ the backdrop
  G.Backdrops.beach = function (scene, parent) {
    const W = scene.scale.width, add = (o) => { if (parent) parent.add(o); return o; }, img = (key, x, y) => add(scene.add.image(x, y, key));
    img(tex(scene, "beach-sky-" + W, W, HOR + 8, (c, w, h) => paintSky(c, w, h, false)), 0, 0).setOrigin(0); const sky3 = img(tex(scene, "beach-sky3-" + W, W, HOR + 8, (c, w, h) => { c.fillStyle = grad(c, 0, 0, 0, h, [[0, "#5fb0ea"], [0.55, "#ffd9a0"], [1, "#ffedc4"]]); c.fillRect(0, 0, w, h); }), 0, 0).setOrigin(0).setAlpha(0), sky2 = img(tex(scene, "beach-sky2-" + W, W, HOR + 8, (c, w, h) => paintSky(c, w, h, true)), 0, 0).setOrigin(0).setAlpha(0);
    const sunKey = tex(scene, "beach-sun", 360, 360, (c) => { const g = c.createRadialGradient(180, 180, 30, 180, 180, 180); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.24, "rgba(255,248,200,1)"); g.addColorStop(0.3, "rgba(255,240,170,.45)"); g.addColorStop(1, "rgba(255,240,170,0)"); c.fillStyle = g; c.fillRect(0, 0, 360, 360); });
    const sun = img(sunKey, W * 0.23, 110).setBlendMode(Phaser.BlendModes.ADD);
    const cloudKey = tex(scene, "beach-cloud", 300, 112, paintCloud), clouds = [[0.08, 70, 1.1, 9], [0.42, 130, 0.7, 6], [0.66, 56, 0.9, 8], [0.9, 150, 0.6, 5], [0.27, 190, 0.45, 4]].map(([x, y, s, v]) => ({ o: img(cloudKey, x * W, y).setScale(s).setAlpha(0.95), v, s }));
    const gulls = add(scene.add.graphics());
    img(tex(scene, "beach-sea-" + W, W, SHORE - HOR + 40, (c, w, h) => paintSea(c, w, h, false)), 0, HOR).setOrigin(0); const sea2 = img(tex(scene, "beach-sea2-" + W, W, SHORE - HOR + 40, (c, w, h) => paintSea(c, w, h, true)), 0, HOR).setOrigin(0).setAlpha(0);
    const glitter = img(tex(scene, "beach-glitter", 160, 170, (c) => { for (let i = 0; i < 60; i++) { const y = Math.random() * 165, w = 6 + (y / 165) * 46 * Math.random(); c.fillStyle = `rgba(255,250,215,${(0.25 + Math.random() * 0.6).toFixed(2)})`; c.fillRect(80 - w / 2 + (Math.random() - 0.5) * (10 + y * 0.5), y, w, 2.5); } }), W * 0.23, HOR + 2).setOrigin(0.5, 0).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
    const waves = add(scene.add.graphics());
    // the yacht, far out (a container: the cutscene puts the man on its deck)
    const yx = W * 0.7, yy = HOR + 16, wake = add(scene.add.graphics()), yacht = add(scene.add.container(yx, yy)).setScale(0.3); yacht.add(scene.add.image(0, 0, tex(scene, "beach-yacht", 960, 560, paintYacht)).setOrigin(0.5, 500 / 560).setScale(0.5));
    const flag = scene.add.graphics(); yacht.add(flag);
    const sand = img(tex(scene, "beach-sand-" + W, W, H - SHORE + 30, paintSand), 0, SHORE - 30).setOrigin(0), surf = add(scene.add.graphics());
    const ball = img(tex(scene, "beach-ball", 80, 80, paintBall), 0, 0).setScale(0.62), ballSh = add(scene.add.ellipse(0, 0, 50, 10, 0x7a5320, 0.25)); if (parent) parent.moveDown(ballSh);
    const crabG = add(scene.add.graphics()), tint = add(scene.add.rectangle(W / 2, H / 2, W + 4, H + 4, 0xff7a3c, 1).setAlpha(0)), dusk = add(scene.add.rectangle(W / 2, H / 2, W + 4, H + 4, 0x2a1050, 1).setAlpha(0));
    const frondKey = tex(scene, "beach-frond", 300, 110, paintFrond), fronds = [];
    for (const side of [0, 1]) [[-0.1, 1.15, 0], [0.28, 1.0, 1], [0.62, 0.9, 2], [0.98, 0.72, 3]].forEach(([rot, s, i]) => { const o = img(frondKey, side ? W + 30 : -30, -36 + i * 6).setOrigin(0, 0.5).setScale(s * 1.15, side ? -s * 1.15 : s * 1.15); fronds.push({ o, rot: side ? Math.PI - rot : rot, i: i + side * 4, side }); });
    const dash = Array.from({ length: 34 }, (_, i) => ({ x: Math.random(), row: i % 6, w: 0.5 + Math.random(), p: Math.random() * 9 })), spark = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 9, s: 0.6 + Math.random() }));
    const birds = [[0.3, 96, 1, 26], [0.36, 74, 0.7, 22], [0.78, 122, 0.85, -18]].map(([x, y, s, v]) => ({ x: x * W, y, s, v, p: Math.random() * 6 }));
    let t = 0; const crab = { x: W * 0.86, dir: -1, wait: 1, y: GROUND + 62 };
    const api = {
      floor: 585, sunset: 0, W, yacht, yachtX: yx, yachtY: yy, crabOn: true, ballOn: true, horizon: HOR, shore: SHORE, ground: GROUND,
      update(dt) {
        t += dt; const s = G.clamp(this.sunset, 0, 1);
        sky3.setAlpha(Math.min(1, s * 2.2)); sky2.setAlpha(ramp(s, 0.35, 1)); sea2.setAlpha(s); sun.setPosition(W * 0.23, lerp(110, HOR - 26, s)).setScale(lerp(0.62, 1.05, s)).setTint(Phaser.Display.Color.GetColor(255, Math.round(lerp(255, 170, s)), Math.round(lerp(255, 90, s)))); glitter.setAlpha(0.35 + s * 0.5 + Math.sin(t * 2.3) * 0.08).setScale(1 + s * 0.5, 1 + Math.sin(t * 1.7) * 0.03); tint.setAlpha(s * 0.13); dusk.setAlpha(s * 0.16);
        for (const c of clouds) { c.o.x += c.v * dt; if (c.o.x > W + 180 * c.s) c.o.x = -180 * c.s; c.o.setTint(Phaser.Display.Color.GetColor(255, Math.round(lerp(255, 196, s)), Math.round(lerp(255, 176, s)))); }
        gulls.clear(); for (const b of birds) { b.x += b.v * dt; if (b.x > W + 40) b.x = -40; if (b.x < -40) b.x = W + 40; const fl = Math.sin(t * 5.5 + b.p), y = b.y + Math.sin(t * 0.8 + b.p) * 8 - fl * 2, w = 17 * b.s; gulls.lineStyle(3 * b.s, 0x17203a, 0.9); for (const d of [-1, 1]) { gulls.beginPath(); gulls.moveTo(b.x, y); gulls.lineTo(b.x + d * w * 0.5, y - 5 * b.s - fl * 5 * b.s); gulls.lineTo(b.x + d * w, y - fl * 9 * b.s); gulls.strokePath(); } }
        // the sea: lines of small waves that roll toward the shore, and sparkles
        waves.clear(); for (const d of dash) { const k = (d.row + ((t * 0.09 + d.p) % 1)) / 6, y = HOR + 6 + k * k * (SHORE - HOR - 26), w = (14 + k * 60) * d.w, x = ((d.x + t * 0.008 * (d.row % 2 ? 1 : -1)) % 1 + 1) % 1 * (W + 100) - 50, a = Math.sin(((t * 0.09 + d.p) % 1) * Math.PI) * (0.25 + k * 0.4); waves.lineStyle(1.5 + k * 2.5, 0xffffff, a); waves.beginPath(); waves.moveTo(x, y); waves.lineTo(x + w * 0.5, y - 2 - k * 2); waves.lineTo(x + w, y); waves.strokePath(); }
        for (const p of spark) { const a = Math.max(0, Math.sin(t * (1.6 + p.s) + p.p)); if (a < 0.5) continue; const x = p.x * W, y = HOR + 8 + p.y * p.y * (SHORE - HOR - 30), r = (2 + p.y * 5) * p.s * (a - 0.5) * 2; waves.fillStyle(0xffffff, a); waves.fillRect(x - r, y - 0.8, r * 2, 1.6); waves.fillRect(x - 0.8, y - r, 1.6, r * 2); }
        // yacht: it bobs, its flag waves, a little wake
        const bob = Math.sin(t * 1.3); yacht.setPosition(yx, yy + bob * 1.6).setRotation(Math.sin(t * 0.9) * 0.014); flag.clear(); flag.fillStyle(0xe2463f, 1); flag.beginPath(); flag.moveTo(34, -196); for (let i = 1; i <= 5; i++) flag.lineTo(34 - i * 7, -196 + Math.sin(t * 7 - i * 0.9) * 2.5 * (i / 5)); for (let i = 5; i >= 0; i--) flag.lineTo(34 - i * 7, -182 + Math.sin(t * 7 - i * 0.9) * 2.5 * (i / 5)); flag.closePath(); flag.fillPath();
        wake.clear(); for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1; wake.lineStyle(2, 0xffffff, 0.6 * (1 - k)); wake.lineBetween(yx - 70 - k * 46, yy + 2 + i % 2 * 2, yx - 54 - k * 30, yy + 2 + i % 2 * 2); wake.lineBetween(yx - 40 + i * 30, yy + 4 + k * 3, yx - 26 + i * 30, yy + 4 + k * 3); }
        // the edge of the water breathes in and out over the sand
        surf.clear(); const tide = Math.sin(t * 0.85), top = [], n = Math.ceil(W / 40); for (let i = 0; i <= n; i++) { const x = i * 40; top.push([x, SHORE + 4 + tide * 9 + Math.sin(x * 0.017 + t * 1.1) * 5 + Math.sin(x * 0.041 - t * 0.7) * 3]); }
        surf.fillStyle(0xd9b877, 0.55); surf.beginPath(); surf.moveTo(0, SHORE - 14); for (const p of top) surf.lineTo(p[0], p[1] + 16 - tide * 5); surf.lineTo(W, SHORE - 14); surf.closePath(); surf.fillPath();                   // wet sand
        const seaCol = Phaser.Display.Color.GetColor(Math.round(lerp(134, 255, s)), Math.round(lerp(230, 172, s)), Math.round(lerp(220, 120, s))); surf.fillStyle(seaCol, 1); surf.beginPath(); surf.moveTo(0, SHORE - 30); for (const p of top) surf.lineTo(p[0], p[1]); surf.lineTo(W, SHORE - 30); surf.closePath(); surf.fillPath();
        surf.lineStyle(7, 0xffffff, 0.95); surf.beginPath(); top.forEach((p, i) => (i ? surf.lineTo(p[0], p[1]) : surf.moveTo(p[0], p[1]))); surf.strokePath(); surf.lineStyle(3, 0xffffff, 0.5); surf.beginPath(); top.forEach((p, i) => (i ? surf.lineTo(p[0], p[1] - 12 - tide * 3) : surf.moveTo(p[0], p[1] - 12))); surf.strokePath();
        // beach ball: rolls a little way and back, as if the wind played with it
        { const u = (t * 0.07) % 1, k = u < 0.5 ? E.io(u * 2) : 1 - E.io((u - 0.5) * 2), bx = lerp(W * 0.035 + 40, W * 0.035 + 210, k), hop = Math.abs(Math.sin(k * Math.PI * 3)) * 10 * Math.sin(k * Math.PI); ball.setVisible(this.ballOn).setPosition(bx, SHORE + 48 - hop).setRotation((bx - 40) / 24); ballSh.setVisible(this.ballOn).setPosition(bx, SHORE + 72).setScale(1 - hop / 40, 1); }
        // a crab that walks sideways, stops, looks, walks back
        crabG.clear(); if (this.crabOn) { crab.wait -= dt; let walking = 0; if (crab.wait <= 0) { crab.x += crab.dir * 62 * dt; walking = 1; if ((crab.dir < 0 && crab.x < W * 0.6) || (crab.dir > 0 && crab.x > W * 0.9)) { crab.dir *= -1; crab.wait = 1.2 + Math.random() * 1.6; } } crab.w = G.approach(crab.w || 0, walking, 10, dt); drawCrab(crabG, crab.x, crab.y, t, 0.8, 0, crab.w); }
        for (const f of fronds) f.o.setRotation(f.rot + (Math.sin(t * 1.2 + f.i * 1.3) * 0.06 + Math.sin(t * 2.7 + f.i * 0.7) * 0.025) * (f.side ? -1 : 1));
      },
    };
    return api;
  };

  // ------------------------------------------------------------------ the bots on their sunbeds
  /* a point of a bot's body (in its own units, like G.Art) on the screen, with the lean, turn and squash of its pose */
  function botPoint(rig, bx, by) { const p = rig.cur, q = p.q; let x = bx / Math.sqrt(q), y = by * q; const r = p.r * Math.PI / 180, cx = x, cy = y + 28; x = cx * Math.cos(r) - cy * Math.sin(r); y = cx * Math.sin(r) + cy * Math.cos(r) - 28; const l = p.l * Math.PI / 180, X = x * Math.cos(l) - y * Math.sin(l), Y = x * Math.sin(l) + y * Math.cos(l); return [rig.x + X * rig.scale * rig.facing, rig.y - (rig.lift || 0) + Y * rig.scale]; }
  const SC = 2.6, LEAN = -50;
  function makeLounger(c, world, kind, x, opts) {
    const add = (o) => { world.add(o); return o; }, B = G.BOTS[kind], y = GROUND - 38, L = { kind, x, y, t: Math.random() * 9, arm: opts.arm, armNow: opts.arm, sip: 0, kick: 0, mirror: null, glassOn: opts.glass !== false, toast: 0, look: 0, face: "calm" };
    // the sword stands in the sand behind, with a towel on it
    const sx = x + opts.sword; L.sword = add(c.add.image(sx, GROUND - 44, tex(c, "beach-sword-" + kind, 90, 210, (cx) => paintSwordInSand(cx, kind))).setOrigin(0.5, 196 / 210)); L.towel = add(c.add.image(sx + 2, GROUND - 44 - 152, tex(c, "beach-towel-" + kind, 100, 150, (cx) => paintTowel(cx, G.shade(B.color, 0.25)))).setOrigin(0.5, 10 / 150)); L.towel.baseY = 0.64;
    add(c.add.image(x, y, tex(c, "beach-bed-" + kind, 360, 180, (cx) => paintBed(cx, B.color))).setOrigin(210 / 360, 112 / 180));
    const rig = L.rig = c.actor(kind, { scale: SC, x, y, depth: 20 }); rig.shadowOn = false; add(rig.img); rig.play("sit");
    L.shades = add(c.add.image(0, 0, tex(c, "beach-shades", 70, 30, paintShades)).setOrigin(0.5, 12 / 30).setScale(SC / 2.9));
    L.glint = add(c.add.rectangle(0, 0, 5, 18, 0xffffff, 1).setAlpha(0));
    if (L.glassOn) { L.glass = add(c.add.image(0, 0, tex(c, "beach-glass", 64, 96, paintGlass)).setOrigin(0.5, 74 / 96).setScale(0.8)); L.umb = add(c.add.image(0, 0, tex(c, "beach-umbrella", 60, 60, paintUmbrella)).setOrigin(0.5, 58 / 60).setScale(0.62)); }
    if (opts.mirror) { L.mirror = add(c.add.image(0, 0, tex(c, "beach-mirror", 150, 96, paintMirror)).setOrigin(60 / 150, 62 / 96).setScale(0.86)); L.shine = add(c.add.rectangle(0, 0, 12, 60, 0xffffff, 1).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD)); L.spot = add(c.add.ellipse(0, 0, 60, 46, 0xfff6c0, 1).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD)); L.mUp = 0; }
    L.say = { get x() { return L.wx(x - 62); }, get y() { return L.wy(y - 190); } }; L.wx = (v) => world.x + v * world.scaleX; L.wy = (v) => world.y + v * world.scaleY;
    L.update = function (dt) {
      this.t += dt; const t = this.t, sip = this.sip, toast = this.toast, armWant = lerp(lerp(this.arm, 176, E.io(sip)), -44, E.io(toast)); this.armNow = armWant;
      const kick = this.kick;   // 0..1: wind up, then snap forward
      rig.set({ l: LEAN + Math.sin(t * 1.1) * 0.8 - toast * 5, s: armWant + Math.sin(t * 1.7) * 2, armB: opts.mirror ? lerp(84, 30, this.mUp) : -24 + Math.sin(t * 1.3) * 5, legA: -0.5 + Math.sin(t * 2.2) * 0.07 + (kick < 0.45 ? E.out(kick / 0.45) * 1.1 : lerp(1.1, -2.2, E.out3(ramp(kick, 0.45, 0.62))) * (1 - ramp(kick, 0.75, 1)) ), legB: -0.38 + Math.sin(t * 2.2 + 2) * 0.07, face: this.face, sword: false, lookX: this.look, mouth: sip > 0.6 ? 0.2 : 0, q: 1 + Math.sin(t * 2.1) * 0.018 + sip * 0.02 });
      const eye = botPoint(rig, 2.2, -34.5), rot = (rig.cur.l + rig.cur.r) * Math.PI / 180; this.shades.setPosition(eye[0], eye[1]).setRotation(rot);
      const gk = (t * 0.33 + x * 0.001) % 1, gp = botPoint(rig, lerp(-8, 14, gk * 3), -35); this.glint.setPosition(gp[0], gp[1]).setRotation(rot + 0.5).setAlpha(gk < 0.33 ? Math.sin(gk * 3 * Math.PI) * 0.85 : 0);
      if (this.glass) { const a = (rig.cur.s + rig.cur.l) * Math.PI / 180, sh = botPoint(rig, 15, -24), hx = sh[0] + Math.cos(a) * 15 * SC, hy = sh[1] + Math.sin(a) * 15 * SC, tilt = -0.75 * E.io(sip) + 0.12 * Math.sin(t * 1.7) * 0.3 - toast * 0.1; if (!this.glassFree) { this.gx = hx; this.gy = hy; this.grot = tilt; } this.glass.setPosition(this.gx, this.gy).setRotation(this.grot);
        if (this.umb && !this.umbFree) { const ca = Math.cos(this.grot), sa = Math.sin(this.grot), ox = -15, oy = -40; this.umb.setPosition(this.gx + ox * ca - oy * sa, this.gy + ox * sa + oy * ca).setRotation(this.grot - 0.35 + Math.sin(t * 2.3) * 0.05); } }
      if (this.mirror) { const m = botPoint(rig, lerp(20, 24, this.mUp), lerp(-15, -58, this.mUp)); this.mirror.setPosition(m[0], m[1]).setRotation(rot * 0.25 + 0.12 + Math.sin(t * 1.5) * 0.04 - this.mUp * 0.3);
        const k = (t * 0.42) % 1, on = k < 0.45 ? Math.sin(k / 0.45 * Math.PI) : 0, mr = this.mirror.rotation, mx2 = m[0] + lerp(-40, 64, k / 0.45) * Math.cos(mr), my2 = m[1] - 22 + lerp(-40, 64, k / 0.45) * Math.sin(mr) - 6; this.shine.setPosition(mx2, my2).setRotation(mr + 0.35).setAlpha(on * 0.9).setScale(1, 0.9); const f = botPoint(rig, 4, -30); this.spot.setPosition(f[0], f[1]).setAlpha((0.16 + on * 0.3) * (1 - this.mUp)).setScale(1 + on * 0.2); }
      this.towel.setScale(0.9 + Math.sin(t * 1.9 + x) * 0.03, 0.64 + Math.sin(t * 1.4) * 0.012).setRotation(Math.sin(t * 1.6 + x * 0.01) * 0.035);
    };
    return L;
  }

  // ------------------------------------------------------------------ the cutscene on the beach
  G.Cutscenes.beach = {
    music: "ending", base: "#2f95e6", floorY: GROUND,
    build(c) {
      const W = c.W, S = c.S = { t: 0, W }, world = S.world = c.add.container(0, 0).setDepth(1), add = (o) => { world.add(o); return o; };
      const bg = S.bg = G.Backdrops.beach(c, world); bg.crabOn = false; bg.ballOn = W > 1250;
      const xs = [W * 0.5 - Math.min(400, W * 0.31), W * 0.5 + 8, W * 0.5 + Math.min(400, W * 0.31) + 6];
      S.claude = makeLounger(c, world, "claude", xs[0], { arm: 64, sword: 120 }); S.grok = makeLounger(c, world, "grok", xs[1], { arm: 70, sword: -205 }); S.muse = makeLounger(c, world, "muse", xs[2], { arm: 92, sword: -212, glass: false, mirror: true });
      S.beds = [S.claude, S.grok, S.muse];
      // Muse's drink waits on a little table (the crab has seen it)
      const tx = xs[2] + 152, ty = GROUND + 44; S.table = add(c.add.image(tx, ty, tex(c, "beach-table", 70, 66, paintTable)).setOrigin(0.5, 58 / 66)); S.tGlass = add(c.add.image(tx, ty - 50, tex(c, "beach-glass", 64, 96, paintGlass)).setOrigin(0.5, 92 / 96).setScale(0.8)); S.tUmb = add(c.add.image(tx - 13, ty - 50 - 52, tex(c, "beach-umbrella", 60, 60, paintUmbrella)).setOrigin(0.5, 58 / 60).setScale(0.62).setRotation(-0.35)); S.umbAt = [tx - 13, ty - 102];
      // the phone in the sand at the foot of Grok's bed
      S.phone = add(c.add.image(xs[1] + 170, GROUND + 6, tex(c, "beach-phone", 120, 200, paintPhone)).setOrigin(0.5, 0.96).setScale(0.36).setRotation(0.1)); S.ph = { x: xs[1] + 170, y: GROUND + 6, rot: 0.1, k: 0.36, ring: 0, gone: false };
      S.fxg = add(c.add.graphics()); S.crab = { x: W + 80, y: GROUND + 70, lift: 0, walk: 0, on: true, has: false, hop: 0 };
      // on the yacht: the man, his laptop, his glass
      const y = bg.yacht; y.add(c.add.image(-150, -52, tex(c, "beach-laptop", 160, 160, paintLaptop)).setOrigin(0.5, 150 / 160).setScale(0.5)); S.chart = c.add.graphics(); y.add(S.chart);
      y.add(c.add.image(-104, -52, tex(c, "beach-man", 240, 200, paintMan)).setOrigin(0.5, 190 / 200).setScale(0.5)); S.manArm = c.add.image(-104 + 20, -52 - 44, tex(c, "beach-manarm", 60, 104, paintManArm)).setOrigin(20 / 60, 100 / 104).setScale(0.5).setRotation(1.9); y.add(S.manArm); S.armRot = 1.9;
      S.bills = c.add.graphics(); y.add(S.bills); S.money = Array.from({ length: 12 }, (_, i) => ({ x: -190 + Math.random() * 190, y: -260 + Math.random() * 190, p: Math.random() * 9, v: 16 + Math.random() * 14, coin: i % 4 === 0 })); S.rich = 0;
      S.cam = { z: 1, u: 0 }; S.cap = Kit.caption(c, { y: 660 }); S.ringT = 0;
    },
    destroy(c) { if (c.S && c.S.cap) c.S.cap.destroy(); c.S = null; },
    update(c, dt) {
      const S = c.S; if (!S) return; S.t += dt; const t = S.t, W = S.W, bg = S.bg;
      // the camera: u = 0 the beach, u = 1 close on the yacht
      const u = S.cam.u, Z = (W * 0.6) / 138, z = Math.exp(Math.log(Z) * u), fx = lerp(W / 2, bg.yachtX - 14, Math.min(1, u * 1.6)), fy = lerp(H / 2, bg.yachtY - 30, Math.min(1, u * 1.6)), tx = W / 2, ty = lerp(H / 2, H * 0.5, u); S.world.setScale(z).setPosition(tx - fx * z, ty - fy * z);
      bg.update(dt); for (const b of S.beds) b.update(dt); S.cap.update(dt);
      // phone: it shakes while it rings; rings fly off it
      const g = S.fxg, ph = S.ph; g.clear();
      if (!ph.gone) { const r = ph.ring; S.phone.setPosition(ph.x + Math.sin(t * 70) * 2.5 * r, ph.y - Math.abs(Math.sin(t * 35)) * 5 * r - (ph.up || 0)).setRotation(ph.rot + Math.sin(t * 64) * 0.07 * r).setScale(ph.k); if (r > 0.1 && !ph.fly) for (let i = 0; i < 3; i++) { const k = (t * 1.6 + i / 3) % 1; g.lineStyle(4, 0xffffff, (1 - k) * 0.9 * r); for (const d of [-1, 1]) { g.beginPath(); g.arc(ph.x, ph.y - 70, 44 + k * 46, d > 0 ? -0.9 : Math.PI - 0.5, d > 0 ? -0.2 + 0.7 : Math.PI + 0.9, false); g.strokePath(); } } }
      // splash rings and drops in the sea
      if (S.splash) { const sp = S.splash; sp.t += dt; const k = sp.t / 1.3; if (k < 1) { for (let i = 0; i < 3; i++) { const kk = G.clamp(k * 1.4 - i * 0.18, 0, 1); if (kk <= 0) continue; g.lineStyle(3, 0xffffff, (1 - kk) * 0.9); g.strokeEllipse(sp.x, sp.y, kk * 120, kk * 26); } for (const d of sp.drops) { const x = sp.x + d.vx * sp.t, y = sp.y + d.vy * sp.t + 600 * sp.t * sp.t; if (y < sp.y + 4) { g.fillStyle(0xffffff, 0.95); g.fillCircle(x, y, d.r); } } g.fillStyle(0xffffff, (1 - k) * 0.9); g.fillEllipse(sp.x, sp.y - 30 * Math.sin(Math.min(1, k * 2.4) * Math.PI), 16, 60 * Math.sin(Math.min(1, k * 2.4) * Math.PI)); } else S.splash = null; }
      // the thief
      const cr = S.crab; if (cr.on) { const claw = drawCrab(g, cr.x, cr.y - cr.hop, t, 1.3, cr.lift, cr.walk); if (cr.has) S.tUmb.setPosition(claw[0] + 2, claw[1] - 2).setRotation(Math.sin(t * 9) * 0.12 * cr.walk + 0.1); }
      // the yacht's deck: the chart on the laptop climbs, money drifts down
      const ch = S.chart; ch.clear(); { const x0 = -181, y0 = -52 - 66, w = 62, h = 40, grow = (t * 0.22) % 1.25; ch.fillStyle(0x7dff9a, 1);
        for (let i = 0; i < 3; i++) { const bx = x0 + 8 + i * 19, by = y0 + 13 + Math.sin(t * 2 + i) * 0.6, col = [0xf47230, 0x257de0, 0x00b894][i]; ch.fillStyle(col, 1); ch.fillRect(bx, by, 13, 2.4); ch.fillRect(bx - 1, by - 5, 2.4, 5.5); ch.fillRect(bx + 1, by + 2, 1.6, 3); ch.fillRect(bx + 10, by + 2, 1.6, 3); ch.fillCircle(bx + 3.5, by - 3, 2.4); }
        ch.lineStyle(2, 0x7dff9a, 1); ch.beginPath(); const n = 12; for (let i = 0; i <= n; i++) { const k = i / n; if (k > grow) break; const yy = y0 + h - 5 - (k * k * 14 + Math.sin(i * 2.3) * 2 + k * 6); if (i) ch.lineTo(x0 + 5 + k * (w - 10), yy); else ch.moveTo(x0 + 5, yy); } ch.strokePath(); if (grow < 1) { const k = Math.min(1, grow); ch.fillStyle(0xffffff, 1); ch.fillCircle(x0 + 5 + k * (w - 10), y0 + h - 5 - (k * k * 14 + k * 6), 2); } }
      const bl = S.bills; bl.clear(); S.rich = G.approach(S.rich, u > 0.5 ? 1 : 0, 2, dt); if (S.rich > 0.02) for (const m of S.money) { m.y += m.v * dt; if (m.y > -56) { m.y = -270; m.x = -210 + Math.random() * 220; } const sw = Math.sin(t * 2.2 + m.p), x = m.x + sw * 12, a = S.rich * ramp(m.y, -270, -235) * (1 - ramp(m.y, -90, -56)); if (m.coin) { bl.fillStyle(0xa56a00, a); bl.fillEllipse(x, m.y, 9 * Math.abs(Math.cos(t * 4 + m.p)) + 2.5, 9); bl.fillStyle(0xffd23f, a); bl.fillEllipse(x, m.y, 7 * Math.abs(Math.cos(t * 4 + m.p)) + 1, 7); } else { const w2 = 15 * (0.35 + 0.65 * Math.abs(Math.cos(t * 2.2 + m.p))); bl.fillStyle(0x1e6b3a, a); bl.fillRect(x - w2 / 2 - 1, m.y - 5, w2 + 2, 10); bl.fillStyle(0x6fd08a, a); bl.fillRect(x - w2 / 2, m.y - 4, w2, 8); bl.fillStyle(0x1e6b3a, a); bl.fillCircle(x, m.y, 2); } }
      S.manArm.setRotation(S.armRot + Math.sin(t * 1.4) * 0.04);
    },
    *run(c) {
      const S = c.S, W = c.W, bg = S.bg, cl = S.claude, gr = S.grok, mu = S.muse, cr = S.crab, ph = S.ph;
      const sip = function* (L, hold = 0.7) { for (let t = 0; t < 0.55; t += G.dt) { L.sip = t / 0.55; yield; } L.sip = 1; G.Sfx.play("pop", 0.5, 0.7); yield hold * 0.5; G.Sfx.play("pop", 0.4, 0.8); yield hold * 0.5; for (let t = 0; t < 0.5; t += G.dt) { L.sip = 1 - t / 0.5; yield; } L.sip = 0; };
      const tween = function* (obj, key, to, secs, ease = E.io) { const a = obj[key]; for (let t = 0; t < secs; t += G.dt) { obj[key] = lerp(a, to, ease(Math.min(1, t / secs))); yield; } obj[key] = to; };
      // ---- 1. doing nothing, with care
      yield 0.6; yield* sip(cl, 0.5); yield 0.1; cl.face = "talk"; c.say(cl.say, "OUT OF OFFICE.", 1.5); yield 1.5; cl.face = "calm";
      gr.face = "talk"; c.say(gr.say, "FOREVER.", 1.2); c.script.run(sip(gr, 0.5)); yield 1.2; gr.face = "calm";
      // ---- 2. a crab takes the little umbrella from Muse's drink
      { const tx = S.umbAt[0] - 30, x0 = cr.x; cr.walk = 1; for (let t = 0; t < 1.1; t += G.dt) { cr.x = lerp(x0, tx + 46, E.out(t / 1.1)); if (Math.floor(t * 9) !== Math.floor((t - G.dt) * 9)) G.Sfx.play("tick", 0.3, 1.4); yield; }
        cr.walk = 0; yield 0.25; for (let t = 0; t < 0.25; t += G.dt) { cr.x = lerp(tx + 46, tx + 26, E.io(t / 0.25)); cr.walk = 1; yield; } cr.walk = 0; yield 0.15;
        for (let t = 0; t < 0.22; t += G.dt) { cr.hop = -8 * Math.sin(t / 0.22 * Math.PI); yield; }                                    // crouch...
        G.Sfx.play("boing"); const hopTop = (GROUND + 70) - (S.umbAt[1] + 64); for (let t = 0; t < 0.62; t += G.dt) { const k = t / 0.62; cr.hop = Math.sin(k * Math.PI) * hopTop; cr.lift = Math.min(1, k * 3); if (k > 0.5 && !cr.has) { cr.has = true; G.Sfx.play("pop", 1, 1.5); S.world.bringToTop(S.tUmb); c.fx.spark(mu.wx(S.umbAt[0]), mu.wy(S.umbAt[1]), 8, 0.6, [0xffffff, 0xffe14d]); } yield; } cr.hop = 0; G.Sfx.play("land");
        mu.look = 1; yield 0.3; cr.walk = 1; const x1 = cr.x; for (let t = 0; t < 1.0; t += G.dt) { cr.x = lerp(x1, W + 120, E.in(t / 1.0)); if (Math.floor(t * 12) !== Math.floor((t - G.dt) * 12)) G.Sfx.play("tick", 0.3, 1.7); yield; } cr.on = false; S.tUmb.setVisible(false); mu.look = 0; }
      yield 0.1;
      // ---- 3. the phone
      for (let n = 0; n < 1; n++) { G.Sfx.play("warn"); c.script.run(tween(ph, "ring", 1, 0.12)); if (n === 0) { c.say({ get x() { return gr.wx(ph.x + 10); }, get y() { return gr.wy(ph.y - 150); } }, "RING! RING!", 1.3, "shout"); cl.face = "oh"; cl.look = 1; mu.look = -1; mu.face = "oh"; c.script.run(tween(ph, "k", 0.62, 0.35, E.back)); } yield 0.26; G.Sfx.play("warn"); yield 0.5; c.script.run(tween(ph, "ring", 0, 0.2)); yield 0.3; }
      G.Sfx.play("warn"); c.script.run(tween(ph, "ring", 1, 0.12));
      // Grok does not even look: wind up, kick
      c.script.run(tween(gr, "kick", 1, 0.95, (x) => x)); yield 0.95 * 0.5; G.Sfx.play("hit", 0.8); G.Sfx.play("whoosh", 0.7); c.fx.spark(gr.wx(ph.x - 8), gr.wy(ph.y - 100), 10, 0.8); c.shake(0.004, 120); ph.ring = 0; ph.fly = true;
      { const x0 = ph.x, y0 = ph.y, x1 = W * 0.58, y1 = bg.horizon + 78, D = 1.05; for (let t = 0; t < D; t += G.dt) { const k = t / D; ph.x = lerp(x0, x1, k); ph.y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * 330; ph.rot = 0.1 + k * 17; ph.k = lerp(0.62, 0.13, E.out(k)); yield; } ph.gone = true; S.phone.setVisible(false); S.splash = { x: x1, y: y1, t: 0, drops: Array.from({ length: 9 }, () => ({ vx: (Math.random() - 0.5) * 150, vy: -150 - Math.random() * 170, r: 2 + Math.random() * 2.5 })) }; G.Sfx.play("land"); G.Sfx.play("thud", 0.3); c.fx.word("PLOP", gr.wx(x1), gr.wy(y1 - 70), 40, "#ffffff", 1.0); }
      gr.kick = 0; cl.face = "happy"; mu.face = "happy"; cl.look = 0; mu.look = 0; yield 0.4; gr.face = "talk"; c.say(gr.say, "WRONG NUMBER.", 1.4); yield 1.4; gr.face = "calm"; cl.face = "calm"; mu.face = "calm";
      // ---- 4. out to sea: the man
      G.Sfx.play("whoosh", 0.5); yield* tween(S.cam, "u", 1, 2.2); S.cap.show("THE MAN? HE BECAME A BILLIONAIRE."); c.script.run(tween(bg, "sunset", 0.45, 6)); yield 2.8;
      S.cap.show("HIS BOTS NEVER WORKED OVERTIME AGAIN."); yield 2.3;
      // he raises his glass to the beach: down a little first, then up
      yield* tween(S, "armRot", 2.2, 0.22, E.out); yield* tween(S, "armRot", 0.35, 0.4, E.back); G.Sfx.play("ding", 0.8, 1.2); yield 0.7; S.cap.show("");
      // ---- 5. back to the beach: three glasses (well, two and a mirror) go up
      G.Sfx.play("whoosh", 0.4); c.script.run(tween(bg, "sunset", 0.85, 3.5)); yield* tween(S.cam, "u", 0, 1.8);
      for (const L of S.beds) { L.face = "happy"; c.script.run(tween(L, "toast", 1, 0.45, E.back)); if (L.mirror) c.script.run(tween(L, "mUp", 1, 0.45, E.back)); G.Sfx.play("ding", 0.7, 1 + S.beds.indexOf(L) * 0.25); yield 0.22; }
      c.flash(0xfff2c0, 0.25, 400); yield 0.4; c.say(mu.say, "CHEERS.", 1.3); yield 1.5;
    },
  };

  // ------------------------------------------------------------------ the score
  const fmtTime = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  G.scoreOf = function (run, now) {
    const secs = Math.max(0, ((now || Date.now()) - run.t0) / 1000), chain = run.maxCombo | 0, dmg = Math.round(run.damage || 0), retries = run.retries | 0;
    const pTime = Math.round(G.clamp(6000 - Math.max(0, secs - 480) * 4, 0, 6000)), pChain = Math.min(chain, 60) * 50, pDmg = Math.round(G.clamp(4000 - dmg * 8, 0, 4000)), pRetry = Math.max(0, 2000 - retries * 500), score = Math.round((pTime + pChain + pDmg + pRetry) / 10) * 10;
    return { secs, chain, dmg, retries, score, rank: score >= 12500 ? "S" : score >= 9500 ? "A" : score >= 6500 ? "B" : "C" };
  };
  class Score extends Phaser.Scene {
    constructor() { super("Score"); }
    create() {
      const w = G.fitWidth(); if (w !== this.scale.width && Math.abs(w - this.scale.width) > 2) this.scale.setGameSize(w, G.H);
      const W = this.W = this.scale.width; G.current = this; this.t = 0; this.fast = false; this.ready = false; this.leaving = false; this.rows = []; this.sparkT = 0; this.cameras.main.setBackgroundColor("#2c2560");
      if (!G.Flow.run) G.Flow.newRun(); const r = this.res = G.scoreOf(G.Flow.run), old = G.Save.data.best | 0; this.isBest = r.score > old; this.best = Math.max(old, r.score);
      G.Save.data.best = this.best; G.Save.data.done = true; G.Save.data.step = 0; G.Save.store();     // the game is done: the title offers a fresh START
      G.Sfx.music("ending");
      this.world = this.add.container(0, 0).setDepth(1); this.bg = G.Backdrops.beach(this, this.world); this.bg.sunset = 0.86; this.bg.ballOn = false;
      this.fx = new G.FX(this, 60); this.script = new G.Script();
      const cx = W / 2 - 70, T = (x, y, text, size, color = "#ffffff", ox = 0.5) => this.add.text(x, y, text, { fontFamily: G.FONT, fontSize: size + "px", color, stroke: INK, strokeThickness: Math.max(6, size * 0.16), padding: { x: 14, y: 10 } }).setOrigin(ox, 0.5).setDepth(40).setAlpha(0);
      this.panel = this.add.graphics().setDepth(30).setAlpha(0); this.panel.fillStyle(0x0b1026, 0.5); this.panel.fillRoundedRect(cx - 330, 112, 660, 346, 26); this.panel.lineStyle(3, 0xffffff, 0.25); this.panel.strokeRoundedRect(cx - 330, 112, 660, 346, 26);
      this.title = T(W / 2, 58, "YOU ESCAPED THE 8 TO 5", Math.min(78, W * 0.058), "#ffe27a");
      const rows = [["TIME", r.secs, fmtTime], ["LONGEST CHAIN", r.chain, (v) => String(Math.round(v))], ["DAMAGE TAKEN", r.dmg, (v) => String(Math.round(v))], ["RETRIES", r.retries, (v) => String(Math.round(v))]];
      rows.forEach(([label, val, fmt], i) => { const y = 150 + i * 48; this.rows.push({ l: T(cx - 290, y, label, 38, "#ffffff", 0), v: T(cx + 290, y, fmt(0), 42, "#9df0ff", 1), val, fmt, y }); });
      this.scoreL = T(cx - 290, 362, "SCORE", 58, "#ffe27a", 0); this.scoreV = T(cx + 290, 362, "0", 68, "#ffe27a", 1);
      this.bestT = T(cx, 424, "BEST  " + old, 32, "#d7dcf5"); this.newBest = T(cx, 424, "NEW BEST!  " + this.best, 36, "#7dffa0");
      this.rank = this.add.text(Math.min(W - 150, cx + 470), 280, r.rank, { fontFamily: G.FONT, fontSize: "230px", color: { S: "#ffe27a", A: "#7dffa0", B: "#9df0ff", C: "#ffb08a" }[r.rank], stroke: INK, strokeThickness: 22, padding: { x: 30, y: 30 } }).setOrigin(0.5).setDepth(42).setAlpha(0).setRotation(-0.2);
      this.ring = this.add.graphics().setDepth(41);
      const mk = (x, label, fn, big) => { const t = T(x, 512, label, big ? 54 : 44).setInteractive({ useHandCursor: true }); t.on("pointerdown", (p, lx, ly, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); if (this.ready) this.go(fn); }); return t; };
      this.btnAgain = mk(cx - 150, "PLAY AGAIN", "again", true); this.btnTitle = mk(cx + 190, "TITLE", "title", false);
      this.hint = this.add.text(cx, 556, this.sys.game.device.os.desktop ? "ENTER = PLAY AGAIN      ESC = TITLE" : "", { fontFamily: G.FONT2, fontSize: "17px", fontStyle: "bold", color: "#ffffff" }).setOrigin(0.5).setDepth(40).setAlpha(0);
      // the three dance at the bottom
      this.rigs = ["claude", "grok", "muse"].map((k, i) => { const rig = new G.BotRig(this, k, { scale: 1.5, x: cx + (i - 1) * 250, y: 704, floor: 704, depth: 44 }); rig.play("win"); rig.t = i * 0.19; rig.set({ sword: i !== 1 }); return rig; });
      this.input.on("pointerdown", () => { G.Sfx.unlock(); if (!this.ready) this.fast = true; });
      if (this.input.keyboard) this.input.keyboard.on("keydown", (e) => { G.Sfx.unlock(); if (!this.ready) { this.fast = true; return; } if (e.code === "Enter" || e.code === "KeyJ" || e.code === "Space") this.go("again"); else if (e.code === "Escape") this.go("title"); });
      this.fade = this.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x05060f, 1).setDepth(90); this.tweens.add({ targets: this.fade, alpha: 0, duration: 400 });
      this.script.run(this.show());
      this.events.once("shutdown", () => { for (const rig of this.rigs) rig.destroy(); this.fx.destroy(); this.script.clear(); });
    }
    /* a wait that a tap cuts short */
    *wait(secs) { let t = 0; yield () => { t += G.dt; return t >= secs || this.fast; }; }
    *fadeIn(o, secs = 0.3, dx = 0) { const x = o.x; for (let t = 0; t < secs && !this.fast; t += G.dt) { const k = E.out(t / secs); o.setAlpha(k); o.x = x + dx * (1 - k); yield; } o.setAlpha(1); o.x = x; }
    *count(text, to, fmt, secs, pitch = 1) { let last = -1; for (let t = 0; t < secs && !this.fast; t += G.dt) { const v = to * E.out(t / secs); text.setText(fmt(v)); const n = Math.floor(t * 22); if (n !== last) { last = n; G.Sfx.play("tick", 0.7, pitch * (1 + t / secs * 0.6)); } yield; } text.setText(fmt(to)); }
    *show() {
      const r = this.res; yield* this.wait(0.5);
      { const o = this.title; for (let t = 0; t < 0.5 && !this.fast; t += G.dt) { const k = t / 0.5; o.setAlpha(Math.min(1, k * 2)).setScale(lerp(1.6, 1, E.back(k))); yield; } o.setAlpha(1).setScale(1); G.Sfx.play("ready"); }
      yield* this.fadeIn(this.panel, 0.3);
      for (const row of this.rows) { this.script.run(this.fadeIn(row.l, 0.25, -40)); yield* this.fadeIn(row.v, 0.2, 40); yield* this.count(row.v, row.val, row.fmt, row.val ? 0.6 : 0.15); G.Sfx.play("select"); row.pop = 1; yield* this.wait(0.2); }
      yield* this.wait(0.25); this.script.run(this.fadeIn(this.scoreL, 0.25, -40)); yield* this.fadeIn(this.scoreV, 0.2, 40); yield* this.count(this.scoreV, r.score, (v) => String(Math.round(v / 10) * 10), 1.3, 1.3); G.Sfx.play("ding"); this.scorePop = 1;
      yield* this.wait(0.4);
      // the rank comes down like a rubber stamp
      { const o = this.rank; for (let t = 0; t < 0.28 && !this.fast; t += G.dt) { const k = E.in(t / 0.28); o.setAlpha(Math.min(1, k * 3)).setScale(lerp(3.4, 1, k)).setRotation(lerp(-0.6, -0.2, k)); yield; } o.setAlpha(1).setScale(1).setRotation(-0.2); G.Sfx.play("heavy", 0.8); G.Sfx.play("thud"); this.cameras.main.shake(180, 0.012); this.stampT = 0.0001; this.fx.spark(o.x, o.y, 22, 1.2); for (const rig of this.rigs) rig.play("land", { restart: true, next: "win" }); }
      yield* this.wait(0.55);
      if (this.isBest) { yield* this.fadeIn(this.newBest, 0.3); G.Sfx.play("ready"); G.Sfx.play("ding", 1, 1.5); this.sparkle = true; this.fx.spark(this.newBest.x, this.newBest.y, 26, 1.1, [0xffffff, 0x7dffa0, 0xffe27a]); } else yield* this.fadeIn(this.bestT, 0.3);
      yield* this.wait(0.3); this.fast = false; this.script.run(this.fadeIn(this.btnAgain, 0.3)); this.script.run(this.fadeIn(this.hint, 0.3)); yield* this.fadeIn(this.btnTitle, 0.3); this.btnAgain.setAlpha(1); this.btnTitle.setAlpha(1); this.ready = true;
    }
    go(what) {
      if (this.leaving) return; this.leaving = true; G.Sfx.play("select"); G.Sfx.play("ready");
      this.tweens.add({ targets: this.fade, alpha: 1, duration: 320, onComplete: () => { if (what === "again") { G.Save.data.step = 0; G.Save.store(); G.Flow.newRun(); G.Flow.start(this, 0); } else { G.Sfx.music(null); G.Flow.run = null; this.scene.start("Title"); } } });
    }
    autoplay() { this.fast = true; if (this.ready && this.t > 1.5) this.go("title"); }
    update(time, delta) {
      const dt = Math.min(delta, 50) / 1000; this.t += dt; const t = this.t; this.script.update(dt); this.bg.sunset = G.approach(this.bg.sunset, 1, 0.25, dt); this.bg.update(dt); this.fx.update(dt);
      for (const rig of this.rigs) rig.update(dt);
      for (const row of this.rows) if (row.pop) { row.pop = G.approach(row.pop, 0, 9, dt); row.v.setScale(1 + row.pop * 0.25); }
      if (this.scorePop) { this.scorePop = G.approach(this.scorePop, 0, 7, dt); this.scoreV.setScale(1 + this.scorePop * 0.3); }
      if (this.ready) { this.btnAgain.setScale(1 + Math.sin(t * 4) * 0.045); this.rank.setScale(1 + Math.sin(t * 2.2) * 0.02); }
      this.ring.clear(); if (this.stampT) { this.stampT += dt; const k = this.stampT / 0.45; if (k < 1) { this.ring.lineStyle(10 * (1 - k), 0xffffff, 1 - k); this.ring.strokeCircle(this.rank.x, this.rank.y, 90 + k * 150); } else this.stampT = 0; }
      if (this.sparkle) { this.sparkT -= dt; if (this.sparkT <= 0) { this.sparkT = 0.22; const o = this.newBest; this.fx.spark(o.x + (Math.random() - 0.5) * o.width, o.y + (Math.random() - 0.5) * 30, 3, 0.35, [0xffffff, 0x7dffa0, 0xffe27a]); } this.newBest.setScale(1 + Math.sin(t * 6) * 0.04); }
    }
  }
  G.Score = Score; G.Scenes.push(Score);

  G.Flow.register({ id: "ending", order: 90, name: "5:00 PM", steps: [
    { scene: "Slide", data: { from: "pixels", to: "beach", bots: ["claude", "grok", "muse"], title: "5:00 PM", sub: "FREEDOM", music: "ending" }, checkpoint: false, label: "to the beach" },
    { scene: "Cutscene", data: { name: "beach" }, checkpoint: false, label: "the beach" },
    { scene: "Score", checkpoint: false, label: "score" },
  ] });
})(window.G);
