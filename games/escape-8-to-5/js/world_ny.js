/* World 3: NEW YORK, played by Muse. Realistic city in moving layers (photographs + layers drawn in code), the drawn bots stay drawn.
   Flow: slide in · THE FALL (scene "NYFall": down along the glass tower) · THE RUN (scene "NYRun": the avenue, the hand behind her)
   · the hand fight (stage "ny", the dead end). Pictures and the street loop are in assets/ny/. */
(function (G) {
  "use strict";
  const E = G.ease, lerp = G.lerp, clamp = G.clamp, ramp = G.ramp, rnd = G.rnd, H = G.H, TAU = Math.PI * 2;
  G.Preload.push((scene) => {
    scene.load.image("ny-sky", "assets/ny/sky.jpg"); scene.load.image("ny-fronts", "assets/ny/fronts.jpg"); scene.load.image("ny-block", "assets/ny/block.webp");
    scene.load.image("ny-glass", "assets/ny/glass.jpg"); scene.load.image("ny-street", "assets/ny/street.jpg");
    try { scene.load.video("ny-loop", "assets/ny/street.mp4", true); } catch (e) { /* no video: the still picture stays */ }
  });
  G.Sfx.load("scream-muse", "assets/voice/scream-muse.wav");
  G.Sfx.load("scream-claude", "assets/voice/scream-claude.wav"); G.Sfx.load("scream-grok", "assets/voice/scream-grok.wav");
  /* a stretch of a film recording, played as it is (same speed and pitch), with a short fade at its end */
  function sayPart(name, from, secs, volume) {
    const S = G.Sfx, buf = S.samples[name]; if (!S.ctx || !S.on || !buf) return;
    try { const n = S.ctx.createBufferSource(), g = S.ctx.createGain(), t = S.ctx.currentTime + 0.01; n.buffer = buf; g.gain.setValueAtTime(volume, t); g.gain.setValueAtTime(volume, t + secs - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + secs); n.connect(g); g.connect(S.voiceBus); n.start(t, from, secs + 0.05); } catch (e) { /* no sound: the game goes on */ }
  }
  let screamAt = -1e9;   // the scream is played once per visit, not again on every retry while it still sounds

  // ------------------------------------------------------------------ things drawn in code (made once, kept by the game)
  const T = {};
  function need(scene, key) { if (!scene.textures.exists(key)) { const d = T[key], t = scene.textures.createCanvas(key, d[0], d[1]); d[2](t.context, d[0], d[1]); t.refresh(); } return key; }
  const lg = (c, x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; };
  const rg = (c, x, y, r, ...st) => { const g = c.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; };
  const box = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
  const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
  const poly = (c, pts, fill) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); };
  const seeded = (s) => () => { s = s * 16807 % 2147483647; return s / 2147483647; };
  T["ny-puff"] = [128, 128, (c) => { c.fillStyle = rg(c, 64, 64, 64, 0, "rgba(255,255,255,.85)", 0.45, "rgba(255,255,255,.32)", 1, "rgba(255,255,255,0)"); c.fillRect(0, 0, 128, 128); }];
  T["ny-glow"] = [256, 256, (c) => { c.fillStyle = rg(c, 128, 128, 128, 0, "rgba(255,214,150,1)", 0.35, "rgba(255,170,90,.45)", 1, "rgba(255,140,60,0)"); c.fillRect(0, 0, 256, 256); }];
  T["ny-shade"] = [64, 4, (c) => { c.fillStyle = lg(c, 0, 0, 64, 0, 0, "rgba(8,8,16,.92)", 1, "rgba(8,8,16,0)"); c.fillRect(0, 0, 64, 4); }];
  T["ny-bar"] = [64, 4, (c) => { c.fillStyle = lg(c, 0, 0, 64, 0, 0, "rgba(10,8,12,0)", 0.28, "rgba(10,8,12,0)", 0.44, "rgba(10,8,12,.96)", 0.56, "rgba(10,8,12,.96)", 0.72, "rgba(10,8,12,0)", 1, "rgba(10,8,12,0)"); c.fillRect(0, 0, 64, 4); }];
  T["ny-rim"] = [64, 4, (c) => { c.fillStyle = lg(c, 0, 0, 64, 0, 0, "rgba(255,190,120,0)", 0.8, "rgba(255,190,120,.12)", 1, "rgba(255,214,160,.75)"); c.fillRect(0, 0, 64, 4); }];
  T["ny-cloud"] = [512, 220, (c) => { const r = seeded(11); for (let i = 0; i < 26; i++) { const x = 70 + r() * 372, y = 70 + r() * 90, s = 34 + r() * 56; c.fillStyle = rg(c, x, y, s, 0, "rgba(255,236,214,.5)", 1, "rgba(255,236,214,0)"); c.fillRect(0, 0, 512, 220); } c.globalCompositeOperation = "source-atop"; c.fillStyle = lg(c, 0, 40, 0, 200, 0, "rgba(255,225,190,0)", 1, "rgba(150,96,110,.55)"); c.fillRect(0, 0, 512, 220); }];
  T["ny-road"] = [512, 170, (c, w, h) => {
    c.fillStyle = lg(c, 0, 0, 0, h, 0, "#4a3f3a", 0.2, "#383233", 1, "#17161c"); c.fillRect(0, 0, w, h); const r = seeded(3);
    for (let i = 0; i < 3200; i++) { const v = r(); c.fillStyle = v < 0.5 ? "rgba(0,0,0," + (0.1 + r() * 0.16).toFixed(2) + ")" : "rgba(255,214,170," + (0.03 + r() * 0.07).toFixed(2) + ")"; c.fillRect(r() * w, 12 + r() * (h - 12), 1 + r() * 2.2, 1 + r()); }
    for (let i = 0; i < 7; i++) { c.fillStyle = "rgba(0,0,0,.1)"; c.fillRect(0, 30 + r() * 130, w, 2 + r() * 5); }
    c.fillStyle = lg(c, 0, 0, 0, 13, 0, "#b39c84", 0.6, "#86735f", 1, "#3b302b"); c.fillRect(0, 0, w, 13); c.fillStyle = "rgba(255,226,180,.35)"; c.fillRect(0, 0, w, 2); for (let x = 0; x < w; x += 128) { c.fillStyle = "rgba(30,22,18,.5)"; c.fillRect(x, 0, 2, 11); }
    c.fillStyle = "rgba(222,205,170,.62)"; c.fillRect(40, 66, 150, 6); c.fillRect(296, 66, 150, 6); c.fillStyle = "rgba(226,188,90,.5)"; c.fillRect(0, 24, w, 4);
  }];
  // a yellow cab from the side, nose to the left
  T["ny-cab"] = [290, 120, (c) => {
    oval(c, 145, 108, 138, 9, "rgba(0,0,0,.4)");
    c.beginPath(); c.moveTo(78, 46); c.quadraticCurveTo(96, 12, 128, 10); c.lineTo(196, 10); c.quadraticCurveTo(226, 14, 246, 46); c.closePath(); c.fillStyle = lg(c, 0, 8, 0, 48, 0, "#ffe06a", 1, "#f2ae1c"); c.fill();
    box(c, 6, 44, 278, 48, 16, lg(c, 0, 44, 0, 92, 0, "#ffd23c", 0.55, "#f3a814", 1, "#a8660a"));
    c.beginPath(); c.moveTo(92, 44); c.quadraticCurveTo(104, 19, 130, 17); c.lineTo(156, 17); c.lineTo(156, 44); c.closePath(); c.fillStyle = lg(c, 0, 17, 0, 44, 0, "#2c3a52", 1, "#101622"); c.fill();
    c.beginPath(); c.moveTo(164, 17); c.lineTo(194, 17); c.quadraticCurveTo(216, 21, 230, 44); c.lineTo(164, 44); c.closePath(); c.fill(); c.fillStyle = "rgba(255,220,170,.28)"; poly(c, [100, 40, 112, 21, 126, 19, 112, 40], "rgba(255,226,180,.3)");
    for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? "#1a1a1e" : "#f6f0de"; c.fillRect(26 + i * 9, 62, 9, 5); c.fillStyle = i % 2 ? "#f6f0de" : "#1a1a1e"; c.fillRect(26 + i * 9, 67, 9, 5); }
    box(c, 132, 0, 34, 11, 3, "#fff2b8"); c.fillStyle = "#2a2118"; c.font = "bold 9px Arial"; c.fillText("TAXI", 137, 9);
    box(c, 4, 56, 12, 10, 3, "#fff6d0"); box(c, 276, 54, 9, 12, 3, "#ff4a3a"); c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(20, 47, 250, 2);
    for (const x of [64, 226]) { oval(c, x, 92, 23, 23, "#131317"); oval(c, x, 92, 12, 12, lg(c, 0, 80, 0, 104, 0, "#c9c5bf", 1, "#6b6862")); oval(c, x, 92, 4, 4, "#2a2a2e"); }
  }];
  T["ny-chair"] = [130, 160, (c) => {
    c.strokeStyle = "#25262c"; c.lineWidth = 7; c.lineCap = "round"; for (const a of [-1, -0.45, 0.45, 1]) { c.beginPath(); c.moveTo(65, 128); c.lineTo(65 + a * 48, 146); c.stroke(); oval(c, 65 + a * 48, 150, 7, 7, "#0e0f12"); }
    c.fillStyle = lg(c, 58, 0, 72, 0, 0, "#8d9198", 1, "#43464d"); c.fillRect(59, 92, 12, 38);
    box(c, 18, 74, 94, 24, 10, lg(c, 0, 74, 0, 98, 0, "#3d4a66", 1, "#1c2233")); box(c, 28, 6, 74, 62, 16, lg(c, 0, 6, 0, 68, 0, "#465679", 1, "#222a40")); c.fillStyle = "rgba(255,210,160,.22)"; c.beginPath(); c.roundRect(34, 10, 30, 50, 12); c.fill();
    box(c, 8, 58, 14, 22, 5, "#17181d"); box(c, 108, 58, 14, 22, 5, "#17181d"); c.fillStyle = "#2a2d36"; c.fillRect(58, 66, 14, 10);
  }];
  T["ny-monitor"] = [130, 110, (c) => {
    box(c, 4, 4, 122, 78, 8, lg(c, 0, 4, 0, 82, 0, "#33363f", 1, "#121318")); box(c, 11, 11, 108, 62, 3, lg(c, 0, 11, 108, 73, 0, "#7fd0ff", 0.5, "#2f78c8", 1, "#173a78"));
    c.fillStyle = "rgba(255,255,255,.75)"; for (let i = 0; i < 5; i++) c.fillRect(18, 19 + i * 10, 40 + (i * 37) % 50, 3); c.fillStyle = "rgba(255,255,255,.2)"; poly(c, [70, 11, 119, 11, 119, 50], "rgba(255,255,255,.16)");
    c.fillStyle = lg(c, 0, 82, 0, 100, 0, "#3a3d46", 1, "#17181d"); c.fillRect(54, 82, 22, 16); box(c, 34, 96, 62, 10, 4, "#24262d");
  }];
  T["ny-box"] = [124, 112, (c) => {
    poly(c, [20, 22, 58, 4, 70, 30], "#fbf6ea"); poly(c, [52, 26, 96, 8, 104, 32], "#efe6d2"); poly(c, [36, 26, 70, 12, 82, 30], "#ffffff");
    box(c, 6, 26, 112, 82, 5, lg(c, 0, 26, 112, 108, 0, "#d8ab72", 0.6, "#b58349", 1, "#7c5730")); c.fillStyle = "rgba(60,36,14,.35)"; c.fillRect(6, 26, 112, 6); c.fillStyle = "rgba(236,214,170,.8)"; c.fillRect(52, 26, 20, 82);
    c.fillStyle = "rgba(40,24,10,.55)"; c.font = "bold 15px Arial"; c.fillText("FORMS", 12, 92); c.fillStyle = "rgba(255,230,190,.25)"; c.fillRect(8, 32, 4, 74);
  }];
  T["ny-cone"] = [70, 92, (c) => {
    oval(c, 35, 86, 32, 5, "rgba(0,0,0,.35)"); box(c, 4, 74, 62, 12, 4, lg(c, 0, 74, 0, 86, 0, "#ff8a2a", 1, "#a8440c")); poly(c, [27, 6, 43, 6, 58, 76, 12, 76], lg(c, 12, 0, 58, 0, 0, "#ffb05a", 0.45, "#ff7a1c", 1, "#b84a0a"));
    poly(c, [23, 26, 47, 26, 51, 42, 19, 42], "rgba(255,250,240,.92)"); poly(c, [17, 54, 53, 54, 55, 64, 15, 64], "rgba(255,250,240,.85)");
  }];
  T["ny-papers"] = [116, 132, (c) => {
    oval(c, 58, 126, 54, 6, "rgba(0,0,0,.35)"); const r = seeded(9);
    for (let i = 0; i < 13; i++) { const y = 116 - i * 8.6, o = (r() - 0.5) * 8; box(c, 8 + o, y, 100, 9, 2, i % 2 ? "#e9e2d2" : "#f7f2e6"); c.fillStyle = "rgba(60,60,70,.35)"; c.fillRect(14 + o, y + 6, 88, 1.5); }
    c.fillStyle = "#1e1e24"; c.fillRect(18, 16, 80, 6); c.fillStyle = "rgba(40,40,50,.6)"; for (let i = 0; i < 3; i++) c.fillRect(18, 4 + i * 4, 50 + i * 12, 2); c.strokeStyle = "#8a6a3a"; c.lineWidth = 3; c.beginPath(); c.moveTo(58, 10); c.lineTo(58, 124); c.stroke();
  }];
  T["ny-cart"] = [220, 250, (c) => {
    oval(c, 110, 243, 100, 7, "rgba(0,0,0,.4)"); c.fillStyle = lg(c, 104, 0, 116, 0, 0, "#d9d9de", 1, "#6d6f78"); c.fillRect(106, 40, 8, 100);
    for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(110, 6); c.quadraticCurveTo(110 + (i - 4) * 27 + 6, 14, 110 + (i - 4) * 27, 62); c.lineTo(110 + (i - 3) * 27, 62); c.quadraticCurveTo(110 + (i - 3) * 27 - 6, 14, 110, 6); c.fillStyle = i % 2 ? lg(c, 0, 6, 0, 62, 0, "#ffe28a", 1, "#e0a41e") : lg(c, 0, 6, 0, 62, 0, "#ff6a4a", 1, "#b52a1a"); c.fill(); }
    c.fillStyle = "rgba(60,20,10,.35)"; c.fillRect(2, 58, 216, 5); for (let i = 0; i < 8; i++) oval(c, 15.5 + i * 27, 63, 13.5, 6, i % 2 ? "#d89a18" : "#a82416");
    box(c, 22, 136, 176, 78, 8, lg(c, 0, 136, 0, 214, 0, "#eef0f4", 0.5, "#b9bdc6", 1, "#6f737d")); box(c, 34, 150, 152, 34, 5, lg(c, 0, 150, 0, 184, 0, "#e23a2a", 1, "#96180e")); c.fillStyle = "#fff4d6"; c.font = "bold 22px Arial"; c.fillText("HOT DOGS", 46, 175);
    c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(26, 138, 168, 3); box(c, 60, 126, 60, 12, 3, "#8b8f99"); box(c, 132, 122, 44, 16, 3, "#a3a7b0");
    for (const x of [58, 162]) { oval(c, x, 220, 23, 23, "#17171b"); oval(c, x, 220, 13, 13, "#8a8d95"); oval(c, x, 220, 4, 4, "#222"); }
  }];
  T["ny-bags"] = [260, 130, (c) => {
    oval(c, 130, 122, 124, 8, "rgba(0,0,0,.4)"); const bag = (x, y, rx, ry, rot) => { oval(c, x, y, rx, ry, rg(c, x - rx * 0.3, y - ry * 0.4, rx * 1.4, 0, "#4a4d58", 0.5, "#1d1f26", 1, "#08090c"), rot); c.strokeStyle = "rgba(255,226,190,.28)"; c.lineWidth = 3; c.beginPath(); c.ellipse(x - rx * 0.2, y - ry * 0.25, rx * 0.5, ry * 0.5, rot - 0.6, 3.4, 4.6); c.stroke(); poly(c, [x - 7, y - ry + 3, x, y - ry - 13, x + 8, y - ry + 3], "#15161b"); };
    bag(64, 82, 56, 40, 0.1); bag(196, 86, 54, 36, -0.15); bag(130, 66, 62, 46, 0); bag(100, 100, 44, 24, 0.2); bag(170, 104, 40, 20, -0.1);
  }];
  T["ny-awning"] = [64, 64, (c) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? "#f4ead6" : "#b93a2c"; c.fillRect(i * 16, 0, 16, 64); } c.fillStyle = lg(c, 0, 0, 0, 64, 0, "rgba(255,220,170,.25)", 1, "rgba(40,10,10,.35)"); c.fillRect(0, 0, 64, 64); }];
  T["ny-tyre"] = [96, 96, (c) => { oval(c, 48, 48, 46, 46, rg(c, 40, 36, 60, 0, "#3b3b41", 1, "#0c0c0f")); c.strokeStyle = "rgba(0,0,0,.6)"; c.lineWidth = 4; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; c.beginPath(); c.moveTo(48 + Math.cos(a) * 38, 48 + Math.sin(a) * 38); c.lineTo(48 + Math.cos(a + 0.12) * 46, 48 + Math.sin(a + 0.12) * 46); c.stroke(); } oval(c, 48, 48, 24, 24, rg(c, 42, 40, 30, 0, "#e3e3e8", 1, "#6e7078")); oval(c, 48, 48, 8, 8, "#24252a"); for (let i = 0; i < 5; i++) oval(c, 48 + Math.cos(i * 1.2566) * 15, 48 + Math.sin(i * 1.2566) * 15, 3, 3, "#33343a"); }];
  T["ny-bin"] = [90, 110, (c) => { box(c, 10, 14, 70, 92, 8, lg(c, 10, 0, 80, 0, 0, "#3f5a4a", 0.4, "#2b4034", 1, "#101a14")); c.strokeStyle = "rgba(180,210,190,.3)"; c.lineWidth = 2; for (let i = -6; i < 8; i++) { c.beginPath(); c.moveTo(10 + i * 12, 106); c.lineTo(10 + i * 12 + 40, 14); c.moveTo(10 + i * 12 + 40, 106); c.lineTo(10 + i * 12, 14); c.stroke(); } c.clearRect(0, 0, 10, 110); c.clearRect(80, 0, 10, 110); box(c, 5, 6, 80, 14, 6, lg(c, 0, 6, 0, 20, 0, "#6f8a78", 1, "#27382e")); }];
  T["ny-cap"] = [56, 56, (c) => { oval(c, 28, 28, 26, 26, rg(c, 22, 20, 34, 0, "#ff6a52", 0.6, "#c0281a", 1, "#5e0e08")); c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(28 + Math.cos(i * 1.2566 - 1.57) * 13, 28 + Math.sin(i * 1.2566 - 1.57) * 13); c.closePath(); c.fillStyle = "#8a1a10"; c.fill(); c.strokeStyle = "rgba(255,200,180,.5)"; c.lineWidth = 2; c.stroke(); }];
  T["ny-manhole"] = [140, 30, (c) => { oval(c, 70, 15, 68, 13, "#131216"); oval(c, 70, 14, 62, 10.5, lg(c, 0, 4, 0, 26, 0, "#5a5049", 1, "#28242a")); c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 1.5; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(70 + i * 11, 5); c.lineTo(70 + i * 11, 23); c.stroke(); } c.strokeStyle = "rgba(255,214,170,.35)"; c.beginPath(); c.ellipse(70, 14, 62, 10.5, 0, 3.3, 6.1); c.stroke(); }];
  T["ny-bird"] = [56, 34, (c) => { oval(c, 26, 20, 17, 9, lg(c, 0, 10, 0, 30, 0, "#9aa0ae", 1, "#4d525f")); oval(c, 41, 13, 7.5, 7, "#6d7382"); oval(c, 37, 17, 6, 4, "#5aa890"); poly(c, [48, 12, 55, 14, 48, 16], "#e0a040"); oval(c, 43, 11, 1.6, 1.6, "#f6b23a"); poly(c, [10, 18, 0, 14, 2, 24], "#4a4e5a"); }];
  T["ny-wing"] = [46, 30, (c) => { c.beginPath(); c.moveTo(4, 28); c.quadraticCurveTo(10, 2, 44, 2); c.quadraticCurveTo(34, 14, 26, 28); c.closePath(); c.fillStyle = lg(c, 0, 0, 0, 30, 0, "#d9dde6", 1, "#666b78"); c.fill(); c.strokeStyle = "rgba(40,44,54,.5)"; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(10 + i * 5, 26); c.lineTo(22 + i * 6, 6 + i * 2); c.stroke(); } }];
  T["ny-lamp"] = [150, 540, (c) => {
    c.fillStyle = rg(c, 112, 52, 60, 0, "rgba(255,220,150,.75)", 0.4, "rgba(255,190,110,.25)", 1, "rgba(255,170,90,0)"); c.fillRect(40, 0, 110, 120);
    c.strokeStyle = "#191c1c"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(40, 530); c.lineTo(40, 70); c.quadraticCurveTo(42, 30, 96, 34); c.stroke(); c.strokeStyle = "rgba(255,205,150,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(43, 520); c.lineTo(43, 80); c.stroke();
    box(c, 88, 28, 50, 16, 7, "#1d2020"); oval(c, 113, 46, 20, 7, "#fff0c2"); poly(c, [30, 538, 34, 470, 46, 470, 50, 538], "#15181a"); box(c, 32, 462, 16, 10, 3, "#22262a");
  }];
  T["ny-hydrant"] = [60, 82, (c) => { oval(c, 30, 78, 26, 4, "rgba(0,0,0,.4)"); box(c, 16, 22, 28, 54, 5, lg(c, 16, 0, 44, 0, 0, "#ff5a40", 0.5, "#c42a18", 1, "#5e1008")); oval(c, 30, 22, 15, 13, lg(c, 0, 9, 0, 35, 0, "#ff7a5a", 1, "#a02012")); box(c, 25, 4, 10, 10, 3, "#8a1a10"); box(c, 10, 70, 40, 8, 3, "#7a160c"); box(c, 6, 38, 12, 14, 3, "#9a2012"); box(c, 42, 38, 12, 14, 3, "#6a120a"); oval(c, 30, 46, 7, 7, "#8a1a10"); c.fillStyle = "rgba(255,220,190,.35)"; c.fillRect(20, 26, 4, 44); }];
  T["ny-tree"] = [300, 470, (c) => {
    c.strokeStyle = "#3a2a22"; c.lineCap = "round"; c.lineWidth = 13; c.beginPath(); c.moveTo(150, 468); c.quadraticCurveTo(144, 360, 152, 250); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(150, 320); c.quadraticCurveTo(110, 270, 96, 220); c.moveTo(150, 300); c.quadraticCurveTo(190, 250, 210, 210); c.stroke();
    const r = seeded(21), blobs = Array.from({ length: 150 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * 112; return [150 + Math.cos(a) * d * 1.2, 150 + Math.sin(a) * d * 0.92, 15 + r() * 20, r()]; }).sort((p, q) => q[1] - p[1] + (p[0] - q[0]) * 0.3);
    for (const [x, y, s, v] of blobs) { const k = clamp((x - 40) / 230 * 0.6 + (250 - y) / 230 * 0.5 + v * 0.25 - 0.15, 0, 1), col = `${lerp(92, 255, k) | 0},${lerp(46, 190, k) | 0},${lerp(24, 70, k) | 0}`; c.fillStyle = rg(c, x + 3, y - 4, s, 0, `rgba(${col},1)`, 0.7, `rgba(${col},.95)`, 1, `rgba(${col},0)`); c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
  }];
  T["ny-scaffold"] = [480, 430, (c) => {
    for (const x of [18, 462]) { c.fillStyle = lg(c, x - 6, 0, x + 6, 0, 0, "#b9bcc4", 0.5, "#7b7f8a", 1, "#33363e"); c.fillRect(x - 6, 0, 12, 430); box(c, x - 12, 418, 24, 12, 2, "#2b2d33"); }
    c.strokeStyle = "rgba(120,124,134,.9)"; c.lineWidth = 5; c.beginPath(); c.moveTo(18, 20); c.lineTo(462, 150); c.moveTo(462, 20); c.lineTo(18, 150); c.stroke();
    c.fillStyle = lg(c, 0, 150, 0, 176, 0, "#d2a86a", 1, "#7e5a2e"); c.fillRect(0, 150, 480, 24); c.fillStyle = "rgba(50,30,10,.4)"; for (let x = 0; x < 480; x += 96) c.fillRect(x, 150, 2, 24); c.fillStyle = lg(c, 0, 174, 0, 196, 0, "#2f6a52", 1, "#1c4234"); c.fillRect(0, 174, 480, 24); c.fillStyle = "#f2ead6"; c.font = "bold 15px Arial"; c.fillText("WORK IN PROGRESS  ·  SINCE 8 AM", 116, 191);
    c.fillStyle = "rgba(36,92,70,.78)"; c.beginPath(); c.moveTo(4, 198); for (let x = 4; x <= 476; x += 59) { c.lineTo(x, 322); c.quadraticCurveTo(x + 29, 346, x + 59, 322); } c.lineTo(476, 198); c.closePath(); c.fill(); c.strokeStyle = "rgba(190,230,210,.16)"; c.lineWidth = 1; for (let x = 10; x < 476; x += 12) { c.beginPath(); c.moveTo(x, 198); c.lineTo(x, 330); c.stroke(); } for (let y = 206; y < 330; y += 12) { c.beginPath(); c.moveTo(4, y); c.lineTo(476, y); c.stroke(); }
    c.fillStyle = lg(c, 0, 198, 0, 214, 0, "rgba(0,0,0,.4)", 1, "rgba(0,0,0,0)"); c.fillRect(0, 198, 480, 16);
  }];
  T["ny-cradle"] = [280, 330, (c) => {
    c.strokeStyle = "#1c1d22"; c.lineWidth = 4; for (const x of [26, 254]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 250); c.stroke(); }
    box(c, 6, 240, 268, 78, 5, lg(c, 0, 240, 0, 318, 0, "#9aa0aa", 1, "#3f434c")); c.clearRect(18, 252, 244, 36); c.fillStyle = "#6d727c"; for (let x = 18; x < 262; x += 34) c.fillRect(x, 252, 5, 36); box(c, 6, 288, 268, 30, 4, lg(c, 0, 288, 0, 318, 0, "#ffd23c", 1, "#b9820c")); c.fillStyle = "#1a1a1e"; for (let x = 14; x < 262; x += 44) poly(c, [x, 318, x + 18, 288, x + 34, 288, x + 16, 318], "#1a1a1e");
    box(c, 170, 256, 40, 34, 4, lg(c, 0, 256, 0, 290, 0, "#58b6ea", 1, "#1f5e98")); c.strokeStyle = "#d8dde6"; c.lineWidth = 3; c.beginPath(); c.arc(190, 258, 18, 3.3, 6.1); c.stroke();
  }];
  T["ny-wall"] = [240, 540, (c, w, h) => {
    c.fillStyle = "#5b3226"; c.fillRect(0, 0, w, h); const r = seeded(31); for (let y = 0, row = 0; y < h; y += 18, row++) for (let x = row % 2 ? -22 : 0; x < w; x += 44) { const v = r(); c.fillStyle = `rgb(${130 + v * 46 | 0},${62 + v * 30 | 0},${44 + v * 22 | 0})`; c.fillRect(x + 1.5, y + 1.5, 41, 15); if (r() < 0.14) { c.fillStyle = "rgba(30,14,10,.35)"; c.fillRect(x + 1.5, y + 1.5, 41, 15); } }
    c.fillStyle = lg(c, 0, 0, w, 0, 0, "rgba(255,196,130,.36)", 0.12, "rgba(255,190,120,.08)", 1, "rgba(20,8,14,.5)"); c.fillRect(0, 0, w, h); c.fillStyle = lg(c, 0, 0, 0, h, 0, "rgba(255,200,140,.18)", 0.6, "rgba(0,0,0,0)", 1, "rgba(0,0,0,.45)"); c.fillRect(0, 0, w, h);
    c.fillStyle = lg(c, 0, 0, 0, 22, 0, "#cbbba6", 1, "#75685a"); c.fillRect(0, 0, w, 20); c.fillStyle = "rgba(0,0,0,.4)"; c.fillRect(0, 20, w, 6); c.fillStyle = "rgba(255,226,180,.7)"; c.fillRect(0, 0, 5, h);
    c.save(); c.translate(120, 250); c.rotate(Math.PI / 4); box(c, -62, -62, 124, 124, 12, "#1a1a1e"); box(c, -56, -56, 112, 112, 9, lg(c, -56, -56, 56, 56, 0, "#ffe04a", 1, "#e0a010")); c.restore(); c.fillStyle = "#1a1a1e"; c.textAlign = "center"; c.font = "bold 34px Impact, Arial"; c.fillText("DEAD", 120, 246); c.fillText("END", 120, 280); c.textAlign = "left";
    for (let i = 0; i < 2; i++) { const y = 420 + i * 52; c.fillStyle = "#e9e4d8"; c.fillRect(0, y, w, 30); for (let x = -30; x < w; x += 48) poly(c, [x, y + 30, x + 22, y, x + 46, y, x + 24, y + 30], "#f0741c"); c.fillStyle = "rgba(0,0,0,.3)"; c.fillRect(0, y + 28, w, 4); }
    c.fillStyle = "#33363c"; c.fillRect(30, 410, 10, 130); c.fillRect(196, 410, 10, 130);
  }];
  T["ny-tlight"] = [84, 210, (c) => { c.fillStyle = "#2a2c30"; c.fillRect(36, 0, 12, 30); box(c, 12, 22, 60, 168, 12, lg(c, 12, 0, 72, 0, 0, "#f3c22e", 0.5, "#d09a12", 1, "#7a560a")); [["#ff3b2a", 1], ["#5a4a10", 0], ["#24401c", 0]].forEach(([col, on], i) => { const y = 54 + i * 50; oval(c, 42, y, 19, 19, "#141416"); oval(c, 42, y, 15, 15, on ? rg(c, 38, y - 4, 18, 0, "#ffd0b0", 0.4, col, 1, "#8a1208") : col); c.fillStyle = "#141416"; c.beginPath(); c.arc(42, y, 21, 3.3, 6.12); c.lineTo(66, y - 10); c.arc(42, y - 4, 22, 6.0, 3.4, true); c.fill(); }); c.fillStyle = "rgba(255,240,200,.3)"; c.fillRect(16, 28, 4, 156); }];
  T["ny-tank"] = [230, 270, (c) => {
    c.strokeStyle = "#2a2420"; c.lineWidth = 8; for (const x of [50, 115, 180]) { c.beginPath(); c.moveTo(x, 196); c.lineTo(x + (x - 115) * 0.25, 268); c.stroke(); } c.lineWidth = 4; c.beginPath(); c.moveTo(40, 250); c.lineTo(180, 205); c.moveTo(190, 250); c.lineTo(50, 205); c.stroke();
    box(c, 24, 66, 182, 136, 6, lg(c, 24, 0, 206, 0, 0, "#c48a52", 0.35, "#8d5a30", 1, "#3a2212")); c.strokeStyle = "rgba(40,20,8,.45)"; c.lineWidth = 2; for (let x = 36; x < 206; x += 13) { c.beginPath(); c.moveTo(x, 66); c.lineTo(x, 202); c.stroke(); } for (const y of [86, 132, 180]) { c.fillStyle = lg(c, 24, 0, 206, 0, 0, "#8d9098", 1, "#2e3036"); c.fillRect(22, y, 186, 7); }
    poly(c, [14, 68, 115, 6, 216, 68], lg(c, 14, 0, 216, 0, 0, "#6b6058", 0.4, "#4a4039", 1, "#1c1714")); c.fillStyle = "rgba(255,206,150,.3)"; poly(c, [14, 68, 115, 6, 60, 68], "rgba(255,206,150,.22)");
  }];

  // ------------------------------------------------------------------ the street at sunset (slide and fight): the film's street, alive
  /* One real picture of the street (and, when the device can play it, the film's short loop over it), with moving layers in front:
     steam, cabs passing in the far lane, drifting leaves, the low sun. o.wall: the dead-end wall on the right (the fight). */
  function makeStreet(scene, parent, o = {}) {
    const W = scene.scale.width, add = (ob) => { if (parent) parent.add(ob); return ob; }, s = Math.max(W / 1280, 1), tx = (px) => W / 2 + (px - 640) * s, ty = (py) => H - (720 - py) * s;
    for (const k of ["ny-puff", "ny-glow", "ny-cab", "ny-shade", "ny-wall"]) need(scene, k);
    add(scene.add.image(W / 2, H, "ny-street").setOrigin(0.5, 1).setScale(s).setDepth(0));
    let vid = null, vidOn = false;
    try { if (scene.cache.video && scene.cache.video.exists("ny-loop")) { vid = add(scene.add.video(W / 2, H, "ny-loop").setOrigin(0.5, 1).setDepth(0.1).setAlpha(0)); vid.on("created", () => { vid.setDisplaySize(1280 * s, 720 * s); vidOn = true; }); vid.on("error", () => { vidOn = false; vid.setVisible(false); }); vid.setMute(true); vid.play(true); } } catch (e) { vid = null; }
    const cars = [0, 1].map((i) => ({ img: add(scene.add.image(-400, 0, "ny-cab").setOrigin(0.5, 1).setDepth(1).setTint(0xe0c0a0)), wait: 1.5 + i * 4.5, dir: 0, x: 0, v: 0 }));
    const src = [[310, 523, 1], [955, 432, 1.5], [420, 436, 1.2]], puffs = Array.from({ length: 12 }, (_, i) => ({ img: add(scene.add.image(0, 0, "ny-puff").setDepth(2).setTint(0xffd2a0)), a: i / 12 * 3.1 + (i % 3) * 0.37, src: src[i % 3], sp: 0.2 + (i % 4) * 0.03 }));
    const sun = add(scene.add.image(tx(1210), ty(210), "ny-glow").setDepth(3).setScale(5 * s).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.2));
    const g = add(scene.add.graphics().setDepth(4)), bits = Array.from({ length: 7 }, (_, i) => ({ x: Math.random() * W, y: ty(470 + i * 34), v: 60 + Math.random() * 90, a: Math.random() * 6, c: [0xd98a3a, 0xf1e9d6, 0xb5622a][i % 3] }));
    let wall = null;
    if (o.wall) {
      const wx = W - 200, hx = wx + 108, hy = 356; add(scene.add.image(wx, 612, "ny-shade").setOrigin(1, 1).setFlipX(true).setDisplaySize(190, 110).setAlpha(0.5).setDepth(6));
      add(scene.add.image(wx, 612, "ny-wall").setOrigin(0, 1).setDepth(7).setTint(0xc4b2a8)); const gp = add(scene.add.graphics().setDepth(7.2)), gc = add(scene.add.graphics().setDepth(7.4)), glow = add(scene.add.image(hx, hy, "ny-glow").setDepth(7.6).setBlendMode(Phaser.BlendModes.ADD).setTint(0x66f0ff).setScale(2.6).setAlpha(0));
      const r = seeded(77), hole = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, k = 0.78 + r() * 0.4; return [Math.cos(a) * 78 * k, Math.sin(a) * 150 * k]; }), cracks = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + r(), pts = [[0, 0]]; let x = 0, y = 0; for (let n = 0; n < 6; n++) { x += Math.cos(a + (r() - 0.5) * 1.3) * (22 + r() * 22); y += Math.sin(a + (r() - 0.5) * 1.3) * (30 + r() * 30); pts.push([x, y]); } return pts; });
      wall = { x: wx, hx, hy, crack: 0, open: 0, t: 0,
        draw(dt) {
          this.t += dt; gp.clear(); gc.clear(); glow.setAlpha(this.open * (0.5 + 0.12 * Math.sin(this.t * 5)));
          if (this.open > 0.01) { const k = E.out(this.open); gp.fillStyle(0x070414, 1); gp.beginPath(); hole.forEach(([x, y]) => gp.lineTo(hx + x * k, hy + y * k)); gp.closePath(); gp.fillPath();
            const cols = [0x35e6ff, 0xff4fd8, 0x7dff5a, 0xffe14a, 0x6a7bff]; for (let cy = -9; cy <= 9; cy++) for (let cx = -5; cx <= 5; cx++) { const px = cx * 17, py = cy * 17; if ((px * px) / (62 * 62 * k * k) + (py * py) / (128 * 128 * k * k) > 1) continue; const n = Math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453, h = n - Math.floor(n), a = 0.35 + 0.65 * Math.abs(Math.sin(this.t * (1.5 + h * 3) + h * 20)); gp.fillStyle(cols[Math.floor(h * 5 + this.t * 0.6) % 5], a * this.open); gp.fillRect(hx + px - 7.5, hy + py - 7.5, 15, 15); } }
          if (this.crack > 0.01) { for (const [w, col, a] of [[7, 0x140a0c, 0.9], [2, 0x7dfcff, 0.5 * this.open]]) { if (a <= 0) continue; gc.lineStyle(w, col, a); for (const pts of cracks) { const n = this.crack * (pts.length - 1); gc.beginPath(); for (let i = 0; i < pts.length; i++) { if (i > n + 1) break; const f = clamp(n - (i - 1), 0, 1), p = pts[i], q = pts[Math.max(0, i - 1)]; gc.lineTo(clamp(hx + q[0] + (p[0] - q[0]) * f, wx + 4, W), hy + q[1] + (p[1] - q[1]) * f); } gc.strokePath(); } } }
        } };
    }
    let t = 0;
    return {
      floor: 585, wall,
      update(dt) {
        t += dt; if (vid && vidOn) { let ok = false; try { ok = vid.isPlaying(); } catch (e) { ok = false; } vid.setAlpha(G.approach(vid.alpha, ok ? 1 : 0, 3, dt)); }
        for (const c of cars) { if (c.dir === 0) { c.wait -= dt; if (c.wait <= 0) { c.dir = Math.random() < 0.5 ? 1 : -1; c.x = c.dir > 0 ? -220 : W + 220; c.v = 300 + Math.random() * 160; c.img.setFlipX(c.dir > 0).setScale((c.dir > 0 ? 0.6 : 0.52) * s); c.y = ty(c.dir > 0 ? 470 : 452); } continue; } c.x += c.dir * c.v * dt; c.img.setPosition(c.x, c.y + Math.sin(t * 9 + c.v) * 1.2); if (c.x < -260 || c.x > W + 260) { c.dir = 0; c.wait = 3 + Math.random() * 6; } }
        for (const p of puffs) { const u = (t * p.sp + p.a) % 1, k = p.src[2]; p.img.setPosition(tx(p.src[0]) + (u * 70 + Math.sin(u * 5 + p.a * 7) * 16) * s * k, ty(p.src[1]) - u * 170 * s * k).setScale((0.5 + u * 2.2) * s * k).setAlpha(Math.sin(u * Math.PI) * 0.3); }
        sun.setAlpha(0.18 + 0.05 * Math.sin(t * 0.8)); g.clear();
        for (const b of bits) { b.x += b.v * dt; b.a += dt * (2 + b.v * 0.03); if (b.x > W + 30) { b.x = -30; b.v = 60 + Math.random() * 90; } const y = b.y + Math.sin(b.a * 0.7) * 10, w = 9 * Math.abs(Math.cos(b.a)) + 2; g.fillStyle(b.c, 0.8); g.fillRect(b.x - w / 2, y - 3, w, 6); }
        if (wall) wall.draw(dt);
      },
    };
  }
  G.Backdrops.ny = (scene, parent) => makeStreet(scene, parent, {});

  // ------------------------------------------------------------------ what the two custom scenes share: bot, life bar, pause, losing
  class NYBase extends Phaser.Scene {
    begin(base) {
      const W = this.W = this.scale.width; G.current = this; this.clock = 0; this.paused = false; this.over = false; this.won = false; this.loseReady = false; this.onAny = null; this.pauseUI = null; this.auto = null; this.timeScale = 1; this.hitstop = 0; this.mercy = 0; this.left = false; this.hold = false; this.enemies = [];
      this.script = new G.Script(); this.fx = new G.FX(this); this.player = { kind: "muse", B: G.BOTS.muse, hp: G.BOTS.muse.hp, hpMax: G.BOTS.muse.hp }; this.cameras.main.setBackgroundColor(base);
      this.inp = new G.Input(this, { attack: () => { if (this.live()) this.slash(); }, swipe: (d) => { if (this.live()) this.swiped(d); }, block: (on) => { this.hold = on; }, special() {}, triple() {}, swap() {}, pause: () => this.togglePause(), any: () => { G.Sfx.unlock(); if (this.onAny) this.onAny(); } });
      // HUD in the fight's style: portrait, slanted life bar, pause
      const key = "hud-face-muse"; if (!this.textures.exists(key)) { const t = this.textures.createCanvas(key, 88, 88); G.Art.portrait(t.context, "muse", 88); t.refresh(); }
      this.hg = this.add.graphics().setDepth(80); this.add.image(66, 54, key).setDepth(81); this.add.text(118, 84, "MUSE", { fontFamily: G.FONT, fontSize: "22px", color: "#fff", stroke: G.INK, strokeThickness: 4 }).setOrigin(0, 0.5).setDepth(82); this.hpShown = 1; this.hpLag = 1;
      this.add.rectangle(W / 2, 40, 64, 56, 0, 0.001).setDepth(83).setInteractive({ useHandCursor: true }).on("pointerdown", () => this.togglePause());
      this.tipT = this.add.text(W / 2, H - 64, "", { fontFamily: G.FONT, fontSize: "32px", color: "#fff", stroke: G.INK, strokeThickness: 6, align: "center" }).setOrigin(0.5).setDepth(84).setAlpha(0); this.tipLife = 0;
      this.fade = this.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x05060f, 1).setDepth(90); this.tweens.add({ targets: this.fade, alpha: 0, duration: 350 });
      G.Sfx.music("ny"); this.events.once("shutdown", () => { this.fx.destroy(); if (this.rig) this.rig.destroy(); if (this.hand) this.hand.destroy(); this.script.clear(); });
    }
    live() { return !this.paused && !this.over && !this.won; }
    keys() { return this.sys.game.device.os.desktop && !this.inp.usedTouch; }
    tip(touch, keys, secs = 5) { this.tipT.setText(this.keys() ? keys : touch); this.tipLife = secs; }
    shake(amount = 0.008, ms = 150) { this.cameras.main.shake(ms, amount, true); }
    /* the bot is hit: life down, a short mercy time. Returns true when it counted. */
    hurt(dmg) {
      if (this.mercy > 0 || this.over || this.won) return false; const p = this.player; p.hp = Math.max(0, p.hp - dmg); if (G.Flow.run) G.Flow.run.damage += dmg; this.mercy = 1.15; this.rig.flash = 1; this.hitstop = 0.07; this.shake(0.014, 180); G.Sfx.play("hurt", 1); G.Sfx.play("bot", 2, true);
      this.fx.spark(this.rig.x, this.rig.y - 70, 12, 1.1, [0xffffff, 0xff7a7a, 0xffd0d0]);
      if (p.hp <= 0) { this.over = true; this.inp.enabled = false; this.tipLife = 0; G.Sfx.play("ko"); this.script.clear(); this.script.run(this.loseSeq()); } else this.onHurt();
      return true;
    }
    *loseScreen(title) {
      yield 0.9; const W = this.W; G.Sfx.music(null);
      const dim = this.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x05060f, 0).setDepth(86); this.tweens.add({ targets: dim, alpha: 0.72, duration: 400 });
      const t1 = this.add.text(W / 2, 250, title, { fontFamily: G.FONT, fontSize: "110px", color: "#ff4b5a", stroke: "#fff", strokeThickness: 8 }).setOrigin(0.5).setDepth(87).setScale(3).setAlpha(0); this.tweens.add({ targets: t1, alpha: 1, scale: 1, duration: 350, ease: "Back.easeOut" });
      const t2 = this.add.text(W / 2, 400, "", { fontFamily: G.FONT, fontSize: "44px", color: "#fff", stroke: G.INK, strokeThickness: 7 }).setOrigin(0.5).setDepth(87);
      yield 0.6; t2.setText(this.keys() ? "PRESS ANY KEY TO RETRY" : "TAP TO RETRY"); this.tweens.add({ targets: t2, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
      this.loseReady = true; let go = false; this.onAny = () => { go = true; }; yield () => go; this.onAny = null; G.Sfx.play("select"); this.leave(() => G.Flow.retry(this));
    }
    leave(fn) { if (this.left) return; this.left = true; this.tweens.add({ targets: this.fade, alpha: 1, duration: 280, onComplete: fn }); }
    togglePause() {
      if ((this.over || this.left) && !this.paused) return; this.paused = !this.paused; G.Sfx.play("select");
      if (this.paused) {
        const W = this.W, mk = (y, label, fn) => { const t = this.add.text(W / 2, y, label, { fontFamily: G.FONT, fontSize: "46px", color: "#fff", stroke: G.INK, strokeThickness: 7 }).setOrigin(0.5).setDepth(96).setInteractive({ useHandCursor: true }); t.on("pointerdown", fn); return t; };
        this.pauseUI = [this.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x05060f, 0.82).setDepth(95).setInteractive(), this.add.text(W / 2, 120, "PAUSED", { fontFamily: G.FONT, fontSize: "90px", color: "#7dfcff", stroke: G.INK, strokeThickness: 8 }).setOrigin(0.5).setDepth(96),
          mk(250, "RESUME", () => this.togglePause()), mk(330, G.Sfx.on ? "SOUND: ON" : "SOUND: OFF", function () { G.Sfx.setOn(!G.Sfx.on); this.setText(G.Sfx.on ? "SOUND: ON" : "SOUND: OFF"); }), mk(410, "RESTART THIS PART", () => { this.paused = false; G.Flow.retry(this); }), mk(490, "QUIT TO TITLE", () => { this.paused = false; this.scene.start("Title"); }),
          this.add.text(W / 2, 610, this.help, { fontFamily: G.FONT2, fontSize: "19px", color: "#cfd6ff", align: "center" }).setOrigin(0.5).setDepth(96)];
        if (G.Sfx.ctx) G.Sfx.musicBus.gain.setTargetAtTime(0.12, G.Sfx.now, 0.05);
      } else { for (const o of this.pauseUI || []) o.destroy(); this.pauseUI = null; this.inp.reset(); this.hold = false; if (G.Sfx.ctx) G.Sfx.musicBus.gain.setTargetAtTime(0.42, G.Sfx.now, 0.05); }
    }
    /* the test player (tools/play.mjs) calls this about nine times a second; the playing itself is done every frame in tick() */
    autoplay(mode) { this.auto = mode; if (this.loseReady && this.onAny) { if (window.__log) window.__log.push("lost " + this.scene.key); if (mode === "lose") window.__lost = true; this.onAny(); } }
    update(time, delta) {
      const real = Math.min(delta, 50) / 1000; if (this.paused) return; this.inp.update(real); let dt = real * this.timeScale; if (this.hitstop > 0) { this.hitstop -= real; dt = 0; }
      this.clock += dt; this.mercy = Math.max(0, this.mercy - dt); this.script.update(dt); this.tick(dt, real); this.fx.update(dt > 0 ? dt : real * 0.12);
      // HUD
      const g = this.hg, p = this.player, hp = clamp(p.hp / p.hpMax, 0, 1); g.clear(); this.hpShown = G.approach(this.hpShown, hp, 14, real); this.hpLag = this.hpLag > hp ? Math.max(hp, this.hpLag - real * 0.35) : hp;
      G.HUD.prototype.bar.call(null, g, 114, 30, Math.min(400, this.W * 0.3), 26, this.hpShown, this.hpLag, [hp < 0.3 ? 0xff4b4b : 0xffc531], false); g.fillStyle(0xffffff, 0.75); g.fillRect(this.W / 2 - 11, 28, 8, 26); g.fillRect(this.W / 2 + 3, 28, 8, 26);
      this.tipLife -= real; this.tipT.setAlpha(G.approach(this.tipT.alpha, this.tipLife > 0 ? 1 : 0, 6, real)); this.drawHud(g, real);
    }
  }
  /* a column of one picture repeated downward; set(off) scrolls it */
  function vstrip(scene, key, x, scale, depth, ox) { const th = scene.textures.get(key).getSourceImage().height * scale, n = Math.ceil(H / th) + 2, imgs = []; for (let i = 0; i < n; i++) imgs.push(scene.add.image(x, 0, key).setOrigin(ox, 0).setScale(scale).setDepth(depth)); return { imgs, set(off) { const o = ((off % th) + th) % th; imgs.forEach((im, i) => { im.y = Math.round(i * th - o); }); } }; }

  // ------------------------------------------------------------------ 1. THE FALL
  const FALL_T = 40, FALL_DMG = 17, TOWER = 170;
  class NYFall extends NYBase {
    constructor() { super("NYFall"); }
    create() {
      this.begin("#3a2230"); const W = this.W; this.help = "DRAG or HOLD A SIDE: steer   ·   TAP: cut what is right in front of her\nKEYS  A / D or arrows steer · J cut · P pause";
      for (const k of ["ny-puff", "ny-cloud", "ny-shade", "ny-rim", "ny-chair", "ny-monitor", "ny-box", "ny-bird", "ny-wing", "ny-cradle", "ny-bags", "ny-awning", "ny-road", "ny-glow", "ny-bar"]) need(this, k);
      this.laneL = TOWER + 70; this.laneR = W - TOWER - 70; this.mx = W / 2; this.my = 245; this.tx = W / 2; this.vx = 0; this.S = 0; this.k = 1; this.nearV = 1300; this.t = 0; this.floorN = 88; this.obs = []; this.halves = []; this.zone = null; this.cd = 0; this.tumble = 0; this.landing = false; this.drag = null; this.midS = 0; this.tilt = 0; this.started = false;
      // far: the real skyline, slowly rising as she comes down
      this.sky = this.add.image(W / 2, 0, "ny-sky").setOrigin(0.5, 0).setScale(1500 / 951).setDepth(0);
      this.clouds = Array.from({ length: 5 }, (_, i) => ({ img: this.add.image(0, 0, "ny-cloud").setDepth(i < 4 ? 1 : 26).setAlpha(i < 4 ? 0.75 : 0.3).setScale(i < 4 ? 0.9 + i * 0.25 : 2.6), x: TOWER + Math.random() * (W - TOWER * 2), y: Math.random() * H * 1.6, v: i < 4 ? 150 + i * 70 : 1500 + i * 200, front: i >= 4 }));
      this.midL = vstrip(this, "ny-glass", TOWER - 70, 0.36, 2, 0); this.midR = vstrip(this, "ny-glass", W - TOWER + 90, 0.42, 2, 1); for (const im of this.midL.imgs.concat(this.midR.imgs)) im.setTint(0xd8b8a8).setAlpha(0.62);
      this.add.rectangle(W / 2, H / 2, W, H, 0xffb27a, 0.16).setDepth(3);
      this.nearL = vstrip(this, "ny-glass", TOWER, 0.7, 5, 1); this.nearR = vstrip(this, "ny-glass", W - TOWER, 0.7, 5, 0);
      this.add.image(0, 0, "ny-shade").setOrigin(0, 0).setDisplaySize(TOWER, H).setDepth(5.5).setAlpha(0.8); this.add.image(W, 0, "ny-shade").setOrigin(0, 0).setFlipX(true).setDisplaySize(TOWER, H).setDepth(5.5).setAlpha(0.8).setX(W - TOWER);
      this.add.image(TOWER - 40, 0, "ny-rim").setOrigin(0, 0).setDisplaySize(40, H).setDepth(5.6); this.add.image(W - TOWER, 0, "ny-rim").setOrigin(0, 0).setFlipX(true).setDisplaySize(40, H).setDepth(5.6);
      this.glowR = this.add.rectangle(0, 0, TOWER - 30, 120, 0xffd27a, 1).setDepth(5.7).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
      this.go = this.add.graphics().setDepth(14); this.wind = this.add.graphics().setDepth(27); this.gw = this.add.graphics().setDepth(79);
      this.streaks = Array.from({ length: 16 }, () => ({ x: Math.random(), y: Math.random(), l: 70 + Math.random() * 150, v: 1900 + Math.random() * 1300 }));
      this.rig = new G.BotRig(this, "muse", { scale: 2.9, x: this.mx, y: -200, depth: 20 }); this.rig.shadowOn = false; this.rig.play("knock"); this.fx.follow(this.rig, 0xffffff);
      this.hand = new G.HandRig(this, { look: "real", scale: 1.35, floor: 3000, depth: 21 }); this.hand.shadowOn = false; this.hand.visible = false;
      this.floorT = this.add.text(W - 96, 118, "", { fontFamily: G.FONT, fontSize: "30px", color: "#fff", stroke: G.INK, strokeThickness: 6, align: "center" }).setOrigin(0.5).setDepth(82);
      this.input.on("pointerdown", (p, over) => { if (over && over.length) return; this.drag = { id: p.id, x0: p.x, base: this.tx, moved: false }; });
      this.input.on("pointermove", (p) => { const d = this.drag; if (!d || d.id !== p.id || !p.isDown || !this.live()) return; const dx = p.x - d.x0; if (!d.moved && Math.abs(dx) > 12) { d.moved = true; d.base = this.tx - dx * 1.5; } if (d.moved) this.tx = clamp(d.base + dx * 1.5, this.laneL, this.laneR); });
      const up = (p) => { if (this.drag && this.drag.id === p.id) this.drag = null; }; this.input.on("pointerup", up); this.input.on("pointerupoutside", up);
      this.script.run(this.story());
    }
    swiped() { /* steering is done by dragging */ }
    onHurt() { this.rig.play("knock", { restart: true }); this.tumble = 0.55; this.vx += (this.mx < this.W / 2 ? 1 : -1) * 260; }
    // ---------- the things that come up
    put(kind, x, o = {}) {
      const W = this.W, y0 = H + 70 + this.rise * 0.35, ob = Object.assign({ kind, x, y: y0, vx: 0, vy: -this.rise, hw: 40, hh: 40, cut: false, rot: 0, vr: 0, imgs: [], age: 0 }, o);
      const img = (key, ox = 0.5, oy = 0.5) => { const im = this.add.image(x, y0, key).setOrigin(ox, oy).setDepth(15); ob.imgs.push(im); return im; };
      if (kind === "chair") { img("ny-chair"); ob.hw = 44; ob.hh = 54; ob.vr = rnd(-1.6, 1.6); ob.vx = rnd(-40, 40); }
      else if (kind === "monitor") { img("ny-monitor"); ob.hw = 50; ob.hh = 42; ob.cut = true; ob.vr = rnd(-2.2, 2.2); ob.debris = "chip"; }
      else if (kind === "box") { img("ny-box"); ob.hw = 48; ob.hh = 44; ob.cut = true; ob.vr = rnd(-1.2, 1.2); ob.debris = "paper"; }
      else if (kind === "pole") { ob.side = o.side; ob.len = o.len; ob.x0 = o.side < 0 ? TOWER : W - TOWER - o.len; ob.x1 = o.side < 0 ? TOWER + o.len : W - TOWER; ob.hh = 14; ob.x = (ob.x0 + ob.x1) / 2; }
      else if (kind === "cradle") { ob.side = o.side; const cx = o.side < 0 ? TOWER + 150 : W - TOWER - 150; ob.x = cx; img("ny-cradle", 0.5, 280 / 330).setX(cx); ob.x0 = cx - 132; ob.x1 = cx + 132; ob.hh = 34; }
      else if (kind === "birds") { ob.hw = 0; ob.hh = 0; ob.birds = Array.from({ length: 5 }, (_, i) => ({ dx: (i - 2) * 58 + rnd(-10, 10), dy: Math.abs(i - 2) * 26 + rnd(-8, 8), ph: Math.random() * 6, body: img("ny-bird"), wing: img("ny-wing", 0.1, 0.95), gone: 0, fx: 0, fy: 0 })); ob.vx = o.vx || 0; for (const b of ob.birds) { b.body.setFlipX(ob.vx < 0); b.wing.setFlipX(ob.vx < 0).setOrigin(ob.vx < 0 ? 0.9 : 0.1, 0.95); } ob.x0 = x - 150; ob.x1 = x + 150; }
      if (ob.x0 === undefined) { ob.x0 = ob.x - ob.hw; ob.x1 = ob.x + ob.hw; }
      this.obs.push(ob); return ob;
    }
    cutIt(o) {
      o.dead = true; const im = o.imgs[0], w = im.width, h = im.height; for (const s of [-1, 1]) { const half = this.add.image(im.x, im.y, im.texture.key).setDepth(15).setRotation(im.rotation); half.setCrop(s < 0 ? 0 : w / 2, 0, w / 2, h); this.halves.push({ img: half, vx: s * rnd(240, 340), vy: o.vy - rnd(60, 200), vr: s * rnd(4, 8), age: 0, life: 0.7 }); }
      this.fx.spark(o.x, o.y, 14, 1.2); this.fx.debris(o.x, o.y, 9, o.debris, 1); this.fx.word("CUT!", o.x, o.y - 40, 40, "#fff"); G.Sfx.play("clang", 0.7, 1.4); G.Sfx.play("paper"); if (G.Flow.run) G.Flow.run.hits++; this.hitstop = 0.04;
    }
    slash() {
      if (this.cd > 0 || this.tumble > 0 || !this.started) return; this.cd = 0.3; this.rig.play("air", { restart: true, next: "fall" }); G.Sfx.play("swoosh", 0.9); this.fx.slash(this.mx, this.my + 50, rnd(-0.5, 0.5), 280, 0xffffff, 0.18); this.fx.slash(this.mx, this.my + 20, rnd(2.6, 3.6), 220, 0x9dffe0, 0.14);
      for (const o of this.obs) { if (o.dead || this.mx < o.x0 - 95 || this.mx > o.x1 + 95 || o.y - this.my < -130 || o.y - this.my > 240) continue; if (o.cut) this.cutIt(o); else if (o.kind === "birds") { for (const b of o.birds) if (!b.gone) { b.gone = 0.001; b.fx = (b.dx + o.x < this.mx ? -1 : 1) * rnd(500, 800); b.fy = rnd(-200, 200); } this.fx.debris(o.x, o.y, 8, "paper", 0.7, [0xdfe3ea, 0x9aa0ae]); G.Sfx.play("paper"); this.fx.word("SHOO!", o.x, o.y - 40, 38, "#fff"); o.hw = -999; } }
    }
    touching(o) { if (o.kind === "birds") { if (o.hw === -999) return false; return o.birds.some((b) => !b.gone && Math.abs(o.x + b.dx - this.mx) < 46 && Math.abs(o.y + b.dy - (this.my - 55)) < 62); } return this.mx > o.x0 - 26 && this.mx < o.x1 + 26 && Math.abs(o.y - (this.my - 55)) < o.hh + 50; }
    // ---------- the hand reaches out of a window
    *swat(side) {
      const W = this.W, h = this.hand, reach = (W - TOWER * 2) * 0.57, y = this.my - 62, L = 120 * h.scale, z = this.zone = { side, y, x0: side < 0 ? TOWER : W - TOWER - reach, x1: side < 0 ? TOWER + reach : W - TOWER, t: 0, life: 1.0 };
      G.Sfx.play("warn"); yield 1.0; this.zone = null; h.visible = true; h.flip = side < 0 ? -1 : 1; h.setPose("open"); h.pitch = 0.04; h.y = y; const out = side < 0 ? -L - 40 : W + L + 40, end = side < 0 ? z.x1 - L : z.x0 + L; h.x = out;
      G.Sfx.play("whoosh", 1); yield* h.to({ x: end }, 0.15, E.out); h.setPose("grab", 40); if (this.mx > z.x0 - 20 && this.mx < z.x1 + 20) { if (this.hurt(FALL_DMG)) this.fx.word("SWAT!", this.mx, this.my - 150, 50, "#ff9d5c"); } else if (!this.over) this.fx.word("MISSED!", side < 0 ? z.x1 : z.x0, y - 90, 40, "#9df");
      this.shake(0.01, 160); yield 0.38; h.setPose("relax"); yield* h.to({ x: out }, 0.45, E.in); h.visible = false;
    }
    // ---------- the way down
    *story() {
      const W = this.W, r = this.rig, mid = () => this.laneL + Math.random() * (this.laneR - this.laneL), aim = () => clamp(this.mx + rnd(-30, 30), this.laneL, this.laneR);
      // she comes tumbling out of the window, glass around her
      this.rise = 520; const x0 = TOWER + 30; G.Sfx.play("boom", 0.6); for (let t = 0; t < 0.9; t += G.dt) { const u = t / 0.9; this.mx = lerp(x0, W / 2, E.out(u)); this.my = lerp(-120, 245, E.out(u)) - Math.sin(u * Math.PI) * 40; if (Math.random() < 0.5) this.fx.debris(this.mx - 40, this.my - 60, 1, "chip", 0.5, [0xd8f4ff, 0xffffff, 0xffd9a0]); yield; }
      this.mx = this.tx = W / 2; this.my = 245; r.play("fall"); this.started = true; this.tip("DRAG LEFT / RIGHT TO STEER   ·   TAP TO CUT", "A / D  TO STEER   ·   J  TO CUT", 6);
      if (performance.now() - screamAt > 27000) { screamAt = performance.now(); G.Sfx.say("scream-muse", { volume: 0.5 }); } this.fx.word("AAAAAH!", this.mx + 120, this.my - 120, 56, "#9dffe0", 1.4);
      yield 1.1;
      // waves: the pace rises gently; every second or third thing is aimed at her
      let n = 0, lastSide = 1; const swatAt = [11, 22, 31, 34.2]; let sw = 0;
      while (this.t < FALL_T - 2.2) {
        const u = this.t / FALL_T; this.rise = lerp(520, 690, u);
        if (sw < swatAt.length && this.t >= swatAt[sw]) { sw++; lastSide = sw === 4 ? -lastSide : (this.mx < W / 2 ? -1 : 1); yield* this.swat(lastSide); yield 0.5; continue; }
        const roll = Math.random(), x = n % 2 === 0 ? aim() : mid(); n++;
        if (roll < 0.24) this.put("chair", x); else if (roll < 0.44) this.put("monitor", x); else if (roll < 0.58) this.put("box", x);
        else if (roll < 0.76) { const side = this.mx < W / 2 ? -1 : 1; this.put("pole", 0, { side, len: (W - TOWER * 2) * rnd(0.42, 0.55) }); }
        else if (roll < 0.88) this.put("cradle", 0, { side: this.mx < W / 2 ? -1 : 1 });
        else { const d = Math.random() < 0.5 ? 1 : -1; this.put("birds", d > 0 ? this.laneL + 60 : this.laneR - 60, { vx: d * rnd(120, 190) }); }
        if (u > 0.45 && Math.random() < 0.45) { yield 0.42; this.put(Math.random() < 0.5 ? "monitor" : "chair", mid()); }
        yield lerp(1.5, 1.0, u) + rnd(0, 0.25);
      }
      yield () => this.t >= FALL_T - 0.4 && !this.obs.length;
      yield* this.land();
    }
    *land() {
      const W = this.W, r = this.rig, T = 1.25, D0 = this.nearV * T / 2, FY = 628, ax = clamp(this.mx, 350, W - 620), x0 = this.mx, y0 = this.my; this.won = true; this.landing = true; this.tipLife = 0; this.tilt = 0;
      // the street comes up: the house fronts, the pavement, an awning, a heap of rubbish bags
      const gr = this.gr = this.add.container(0, D0).setDepth(4), front = this.add.image(W / 2, -36, "ny-fronts").setOrigin(0.5, 0).setScale(1.1); gr.add(front); gr.add(this.add.rectangle(W / 2, -36, W, 30, 0x1a1210).setOrigin(0.5, 1)); gr.add(this.add.rectangle(W / 2, -64, W, 5, 0xd6b48a));
      for (let x = 0; x < W + 512; x += 512) gr.add(this.add.image(x, 638, "ny-road").setOrigin(0, 0)); const ag = this.add.graphics(); gr.add(ag); const bags = this.add.image(ax + 250, FY + 8, "ny-bags").setOrigin(0.5, 1); gr.add(bags); let sag = 0;
      const awning = () => { ag.clear(); const n = 12, bw = 300, fw = 336, by = 396, fy = 446; ag.fillStyle(0x000000, 0.25); ag.fillEllipse(ax, FY + 4, 300, 20); for (let i = 0; i < n; i++) { const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, f0 = fy + sag * (1 - u0 * u0), f1 = fy + sag * (1 - u1 * u1); ag.fillStyle(i % 2 ? 0xf1e6d2 : 0xb3382b, 1); ag.beginPath(); ag.moveTo(ax + u0 * bw / 2, by); ag.lineTo(ax + u1 * bw / 2, by); ag.lineTo(ax + u1 * fw / 2, f1); ag.lineTo(ax + u0 * fw / 2, f0); ag.closePath(); ag.fillPath(); ag.fillStyle(i % 2 ? 0xd9ccb4 : 0x8a261c, 1); ag.beginPath(); ag.moveTo(ax + u0 * fw / 2, f0); ag.lineTo(ax + u1 * fw / 2, f1); ag.lineTo(ax + u1 * fw / 2, f1 + 16); ag.arc(ax + (u0 + u1) / 2 * fw / 2, (f0 + f1) / 2 + 16, fw / n / 2, 0, Math.PI, false); ag.closePath(); ag.fillPath(); } ag.fillStyle(0xffffff, 0.14); ag.fillRect(ax - bw / 2, by, bw, 5); ag.lineStyle(4, 0x2a2420, 1); ag.lineBetween(ax - fw / 2, fy + 2, ax - bw / 2, by + 60); ag.lineBetween(ax + fw / 2, fy + 2, ax + bw / 2, by + 60); };
      for (let t = 0; t < T; t += G.dt) { const u = Math.min(1, t / T), d = D0 * (1 - u) * (1 - u); this.S += gr.y - d; gr.y = d; this.k = 1 - u; this.mx = lerp(x0, ax, E.io(u)); this.my = lerp(y0, 440, E.in(u)); awning(); yield; }
      gr.y = 0; this.k = 0; this.my = 440; G.Sfx.play("boing"); G.Sfx.play("thud", 0.8); this.shake(0.012, 200); r.set({ q: 0.55, face: "hurt" }); this.fx.puff(ax, 440, 10, 1.4, 0xf1e6d2);
      for (let t = 0; t < 0.16; t += G.dt) { sag = 74 * E.out(t / 0.16); this.my = 440 + sag * 0.85; awning(); yield; }
      // thrown up again, over to the rubbish bags
      r.set(null); r.play("knock", { restart: true }); let vy = -900, vx = 307, tt = 0; const bagTop = FY - 62;
      while (!(vy > 0 && this.my >= bagTop)) { tt += G.dt; vy += 2700 * G.dt; this.my += vy * G.dt; this.mx += vx * G.dt; sag = 74 * (1 - E.elastic(Math.min(1, tt / 0.6))); awning(); yield; }
      this.my = bagTop; r.play("fall"); r.set({ q: 0.6, face: "oh" }); G.Sfx.play("thud"); G.Sfx.play("paper"); this.fx.puff(this.mx, FY - 40, 12, 1.5, 0x8a8f9c); this.fx.debris(this.mx, FY - 60, 10, "paper", 0.9); this.shake(0.01, 160); vy = -560; vx = 255; tt = 0; let off = false;
      while (!(vy > 0 && this.my >= FY)) { tt += G.dt; if (tt > 0.09) { if (!off) { off = true; r.set(null); } vy += 2700 * G.dt; this.my += vy * G.dt; this.mx += vx * G.dt; } else this.my = bagTop + 26 * E.out(tt / 0.09); bags.setScale(1 + 0.14 * (1 - E.elastic(Math.min(1, tt / 0.7))), 1 - 0.42 * (1 - E.elastic(Math.min(1, tt / 0.7)))); sag = 0; awning(); yield; }
      this.my = FY; r.floor = FY; r.shadowOn = true; r.play("land", { restart: true }); G.Sfx.play("land"); this.fx.puff(this.mx, FY, 8);
      yield 0.25; for (let t = 0; t < 0.75; t += G.dt) { r.set({ r: Math.sin(t * 26) * 13 * (1 - t / 0.75), face: "hurt", lookX: Math.sin(t * 26) }); bags.setScale(1, 1); yield; } r.set(null); this.fx.word("PHEW!", this.mx, FY - 200, 44, "#9dffe0", 0.9);
      yield 0.3; r.facing = 1; r.play("run"); G.Sfx.play("dash"); const sx = this.mx; let gone = false; for (let t = 0; t < 0.9; t += G.dt) { this.mx = lerp(sx, W + 140, E.in(t / 0.9)); if (Math.random() < 0.4) this.fx.puff(this.mx - 30, FY, 1, 1); if (t > 0.55 && !gone) { gone = true; this.leave(() => G.Flow.next(this)); } yield; }
    }
    *loseSeq() {
      // a window-cleaner's cradle comes up under her: splat
      const r = this.rig, y0 = H + 300, hd = this.hand; this.zone = null; if (hd.visible) this.script.run((function* () { hd.setPose("relax"); yield* hd.to({ x: hd.flip < 0 ? -420 : hd.scene.scale.width + 420 }, 0.35, E.in); hd.visible = false; })()); const cr = this.add.image(this.mx, y0, "ny-cradle").setOrigin(0.5, 246 / 330).setDepth(19).setScale(1.25);
      for (let t = 0; t < 0.5; t += G.dt) { const u = E.out(Math.min(1, t / 0.5)); this.k = 1 - u; cr.y = lerp(y0, this.my + 4, u); yield; } this.k = 0; cr.y = this.my + 4; this.tilt = 0;
      r.play("squash", { restart: true }); G.Sfx.play("slam", 0.8); this.shake(0.02, 260); this.fx.puff(this.mx, this.my, 12, 1.6); this.fx.ring(this.mx, this.my - 10, 240); for (let t = 0; t < 0.4; t += G.dt) { cr.y = this.my + 4 + Math.sin(t * 22) * 9 * (1 - t / 0.4); yield; }
      yield* this.loseScreen("SPLAT!");
    }
    drawHud(g) {
      const W = this.W, x = W - 96, y0 = 150, y1 = 590, u = clamp(this.t / FALL_T, 0, 1), y = lerp(y0, y1, u); g.fillStyle(0x0a0d24, 0.7); g.fillRoundedRect(x - 9, y0 - 10, 18, y1 - y0 + 20, 9); g.fillStyle(0xffffff, 0.5); for (let i = 0; i <= 8; i++) g.fillRect(x - 5, lerp(y0, y1, i / 8) - 1, 10, 2);
      g.fillStyle(0x00b894, 1); g.fillRoundedRect(x - 5, y0 - 6, 10, y - y0 + 6, 5); g.fillStyle(0xffffff, 1); g.fillCircle(x, y, 13); g.fillStyle(0x00b894, 1); g.fillCircle(x, y, 9); g.fillStyle(0xffe27a, 1); g.fillRect(x - 16, y1 + 10, 32, 6);
      this.floorT.setText("FLOOR\n" + this.floorN);
    }
    tick(dt, real) {
      const W = this.W, r = this.rig, inp = this.inp; this.cd -= dt;
      if (this.started && !this.landing && !this.over) {
        this.t += dt; this.floorN = Math.max(1, Math.round(lerp(88, 1, clamp(this.t / FALL_T, 0, 1))));
        if (this.auto === "win") this.robot(); else { if (inp.moveX) this.tx += inp.moveX * 780 * dt; if (this.hold && this.drag && !this.drag.moved) this.tx += (this.input.activePointer.x < W / 2 ? -1 : 1) * 780 * dt; }
        this.tx = clamp(this.tx, this.laneL, this.laneR); const want = clamp((this.tx - this.mx) * 9, -980, 980); this.vx = G.approach(this.vx, this.tumble > 0 ? 0 : want, 10, dt); this.mx = clamp(this.mx + this.vx * dt, this.laneL - 20, this.laneR + 20);
        if (this.tumble > 0) { this.tumble -= dt; if (this.tumble <= 0) r.play("fall"); } r.set(r.is("fall") ? { face: "oh", mouth: 0.75, wind: -0.5 } : null);
        this.tilt = G.approach(this.tilt, clamp(this.vx / 1100, -0.5, 0.5), 8, dt);
      }
      // layers
      if (!this.landing) this.S += this.nearV * this.k * dt; this.midS += this.nearV * 0.42 * this.k * dt; const u = clamp(this.t / FALL_T, 0, 1);
      this.sky.y = -lerp(0, 780, u * u * 0.4 + u * 0.6); this.nearL.set(this.S); this.nearR.set(this.S + 190); this.midL.set(this.midS); this.midR.set(this.midS * 1.25 + 90);
      for (const c of this.clouds) { c.y -= c.v * this.k * dt; if (c.y < -260 * c.img.scaleY) { if (this.landing || this.t > FALL_T - 3) c.img.setVisible(c.y > -400 * c.img.scaleY); else { c.y = H + 200 * c.img.scaleY + Math.random() * (c.front ? 2600 : 300); c.x = TOWER + Math.random() * (W - TOWER * 2); } } c.img.setPosition(c.x, c.y); }
      const wg = this.wind; wg.clear(); if (this.k > 0.05) { wg.lineStyle(2, 0xffffff, 0.22 * this.k); wg.beginPath(); for (const s of this.streaks) { s.y -= s.v * dt * this.k / H; if (s.y < -0.3) { s.y = 1.1; s.x = Math.random(); } const x = TOWER + 20 + s.x * (W - TOWER * 2 - 40), y = s.y * H; wg.moveTo(x, y); wg.lineTo(x, y + s.l); } wg.strokePath(); }
      // things
      const go = this.go, gw = this.gw; go.clear(); gw.clear();
      for (let i = this.obs.length - 1; i >= 0; i--) {
        const o = this.obs[i]; o.age += dt; o.y += o.vy * dt * (this.over ? this.k : 1); o.x += o.vx * dt; if (o.vx) { o.x0 += o.vx * dt; o.x1 += o.vx * dt; } o.rot += o.vr * dt;
        if (o.dead || o.y < -260) { for (const im of o.imgs) im.destroy(); this.obs.splice(i, 1); continue; }
        if (o.kind === "birds") { for (const b of o.birds) { if (b.gone) { b.gone += dt; b.dx += b.fx * dt; b.dy += b.fy * dt; } const bx = o.x + b.dx, by = o.y + b.dy + Math.sin(o.age * 7 + b.ph) * 6, fl = Math.sin(o.age * (b.gone ? 30 : 17) + b.ph); b.body.setPosition(bx, by).setAlpha(b.gone ? Math.max(0, 1 - b.gone * 1.6) : 1); b.wing.setPosition(bx + (o.vx < 0 ? 4 : -4), by - 2).setScale(1, fl).setAlpha(b.body.alpha); } }
        else if (o.kind === "pole") { const wx = o.side < 0 ? TOWER : W - TOWER, tipX = o.side < 0 ? o.x1 : o.x0, d = o.side < 0 ? 1 : -1; go.fillStyle(0x1b1d22, 1); go.fillRect(wx - (d > 0 ? 0 : 16), o.y - 20, 16, 40); go.lineStyle(11, 0x2e3138, 1); go.lineBetween(wx, o.y, tipX, o.y); go.lineStyle(4, 0xd8dbe2, 1); go.lineBetween(wx, o.y - 3, tipX, o.y - 3); go.fillStyle(0xe7c35a, 1); go.fillCircle(tipX, o.y, 10); go.fillStyle(0xfff2c2, 1); go.fillCircle(tipX - 3, o.y - 3, 4);
          const fx0 = tipX - d * 22, fw = Math.min(210, o.len - 60), n = 8; for (let s = 0; s < 2; s++) { go.fillStyle(s ? 0xf3ecdc : 0xe0662a, 1); go.beginPath(); for (let j = 0; j <= n; j++) { const xx = fx0 - d * fw * j / n; go.lineTo(xx, o.y + 6 + s * 44 + Math.sin(o.age * 6 + j * 0.9) * 5 * (s ? 1.2 : 0.5)); } for (let j = n; j >= 0; j--) { const xx = fx0 - d * fw * j / n; go.lineTo(xx, o.y + 6 + (s + 1) * 44 + Math.sin(o.age * 6 + j * 0.9 + 0.5) * 5 * (s ? 2 : 1.2)); } go.closePath(); go.fillPath(); } }
        else for (const im of o.imgs) im.setPosition(o.x, o.y).setRotation(o.rot);
        if (o.y > H + 10 && !this.over) { const a = 0.5 + 0.5 * Math.sin(o.age * 22), cx = clamp((o.x0 + o.x1) / 2, TOWER + 30, W - TOWER - 30); gw.fillStyle(0xff3b4a, 0.25 + 0.5 * a); if (o.x1 - o.x0 > 180) gw.fillRect(o.x0, H - 14, o.x1 - o.x0, 10); gw.fillTriangle(cx - 22, H - 18, cx + 22, H - 18, cx, H - 52); gw.fillStyle(0xffffff, 0.9); gw.fillRect(cx - 3, H - 42, 6, 13); gw.fillRect(cx - 3, H - 26, 6, 5); }
        if (!this.over && !this.won && this.touching(o) && this.hurt(FALL_DMG)) { G.log("fall hit by", o.kind, "t", this.t.toFixed(1)); if (o.cut || o.kind === "chair") { o.vx = (o.x < this.mx ? -1 : 1) * 260; o.vr *= 3; } }
      }
      for (let i = this.halves.length - 1; i >= 0; i--) { const h = this.halves[i]; h.age += dt; if (h.age >= h.life) { h.img.destroy(); this.halves.splice(i, 1); continue; } h.img.x += h.vx * dt; h.img.y += h.vy * dt; h.img.rotation += h.vr * dt; h.img.setAlpha(Math.min(1, (1 - h.age / h.life) * 2.5)); }
      // the window that glows before the hand comes, and the reach it will have
      const z = this.zone; if (z) { z.t += dt; const a = 0.4 + 0.5 * Math.abs(Math.sin(z.t * (7 + z.t * 9))), uu = z.t / z.life; this.glowR.setPosition(z.side < 0 ? (TOWER - 30) / 2 : W - (TOWER - 30) / 2, z.y).setAlpha(a * 0.8); if (!this.handWarn || !this.handWarn.scene) { this.handWarn = this.add.text(0, 0, "", { fontFamily: G.FONT, fontSize: "46px", color: "#fff", stroke: G.INK, strokeThickness: 9, align: "center" }).setOrigin(0.5).setDepth(79); }
        /* a written alert in place of the red box: where the hand comes from and where to go */
        const left = z.side < 0, k = E.out(Math.min(1, z.t / 0.18)), cx = clamp((z.x0 + z.x1) / 2, 300, W - 300), nudge = Math.sin(z.t * 16) * 10 * (left ? 1 : -1);
        this.handWarn.setText(left ? "THE HAND!\nMOVE RIGHT  >>" : "THE HAND!\n<<  MOVE LEFT").setPosition(cx + nudge, clamp(z.y - 150, 150, H - 200)).setScale(0.6 + 0.4 * k + 0.04 * Math.sin(z.t * 12)).setAlpha(Math.min(1, z.t / 0.12)).setVisible(true).setTint(a > 0.65 ? 0xffe27a : 0xffffff); } else { this.glowR.setAlpha(G.approach(this.glowR.alpha, 0, 10, dt)); if (this.handWarn && this.handWarn.scene) this.handWarn.setVisible(false); }
      // Muse: wobble and lean in the wind
      r.x = this.mx; r.y = this.my; r.alpha = this.mercy > 0 && !this.over ? 0.6 + 0.4 * Math.sin(this.clock * 40) : 1; r.update(dt); r.img.setRotation(this.landing || this.over ? 0 : this.tilt + Math.sin(this.clock * 5.3) * 0.07); if (!this.landing && !this.over && this.started) { r.img.y += Math.sin(this.clock * 3.1) * 7; r.img.x += Math.sin(this.clock * 2.3) * 4; }
      this.hand.update(dt);
    }
    /* the test player: stay out of the way of what comes, cut what can be cut */
    robot() {
      const horizon = this.rise * 1.05 + 90, bad = (x) => (this.zone && x > this.zone.x0 - 80 && x < this.zone.x1 + 80) || this.obs.some((o) => !o.dead && o.hw !== -999 && o.y - this.my > -110 && o.y - this.my < horizon && x > o.x0 - 85 + Math.min(0, o.vx) && x < o.x1 + 85 + Math.max(0, o.vx));
      if (bad(this.tx) || bad(this.mx)) { let best = null, bd = 1e9; for (let i = 0; i <= 20; i++) { const x = lerp(this.laneL, this.laneR, i / 20); if (bad(x)) continue; const d = Math.abs(x - this.mx) + Math.abs(x - this.W / 2) * 0.15; if (d < bd) { bd = d; best = x; } } if (best !== null) this.tx = best; }
      else this.tx = G.approach(this.tx, this.W / 2, 0.6, 0.016);
      if (this.obs.some((o) => !o.dead && (o.cut || (o.kind === "birds" && o.hw !== -999)) && this.mx > o.x0 - 80 && this.mx < o.x1 + 80 && o.y - this.my > 10 && o.y - this.my < 210)) this.slash();
    }
  }
  G.Scenes.push(NYFall);

  // ------------------------------------------------------------------ 2. THE RUN
  T["ny-cross"] = [620, 64, (c, w, h) => { c.fillStyle = lg(c, 0, 0, 0, h, 0, "#5a4a40", 0.3, "#3a3232", 1, "#2a2628"); c.fillRect(0, 0, w, h); c.fillStyle = "rgba(255,214,160,.2)"; c.fillRect(0, 0, w, 3); for (let x = 30; x < w - 40; x += 74) poly(c, [x + 8, 14, x + 44, 14, x + 50, h - 4, x, h - 4], "rgba(232,220,196,.34)"); }];
  const RUN_T = 50, RUN_DMG = 21, V0 = 640, V1 = 900, RUN_LEN = (V0 + V1) / 2 * RUN_T, FY = 585, GAP = 620, BLOCK = 2048;
  const KINDS = {
    cone: { key: "ny-cone", w: 46, y1: 66, cut: true, need: "cut", debris: "chip" }, boxes: { key: "ny-box", w: 96, y1: 196, cut: true, need: "cut", debris: "paper" }, papers: { key: "ny-papers", w: 88, y1: 112, cut: true, need: "cut", debris: "paper" },
    manhole: { key: "ny-manhole", w: 66, y1: 112, need: "jump" }, cab: { key: "ny-cab", w: 232, y1: 90, vx: -260, need: "jump" }, cart: { key: "ny-cart", w: 140, y1: 110, need: "jump" }, scaffold: { key: "ny-scaffold", w: 288, y0: 60, y1: 165, need: "slide" },
    birds: { w: 170, y0: 76, y1: 170, vx: -150, need: "slide" }, tyre: { key: "ny-tyre", w: 70, y1: 84, cut: true, need: "cut", vx: -170, debris: "chip", roll: true }, bin: { key: "ny-bin", w: 70, y1: 100, cut: true, need: "cut", vx: -60, debris: "paper" }, cap: { key: "ny-cap", w: 44, y1: 52, cut: true, need: "cut", vx: -260, debris: "chip", roll: true },
    wave: { w: 56, y1: 56, vx: -380, need: "jump" },
  };
  class NYRun extends NYBase {
    constructor() { super("NYRun"); }
    create() {
      this.begin("#2a1a18"); const W = this.W; this.help = "SWIPE UP: jump (again in the air: higher)   ·   SWIPE DOWN or HOLD: slide   ·   TAP: cut boxes, cones, papers and what the hand throws\nKEYS  W / Space jump · S slide · J cut · P pause";
      for (const k of ["ny-puff", "ny-glow", "ny-shade", "ny-bar", "ny-road", "ny-cross", "ny-cab", "ny-box", "ny-cone", "ny-papers", "ny-cart", "ny-tyre", "ny-bin", "ny-cap", "ny-manhole", "ny-bird", "ny-wing", "ny-lamp", "ny-hydrant", "ny-tree", "ny-scaffold", "ny-wall"]) need(this, k);
      this.mx = Math.max(250, W * 0.3); this.y = FY; this.vy = 0; this.jumps = 0; this.dist = 0; this.v = V0; this.t = 0; this.obs = []; this.halves = []; this.cd = 0; this.slideT = 0; this.sliding = false; this.autoSlide = false; this.stopped = false; this.ending = false; this.handMode = "walk"; this.stepT = 0; this.stepN = 0; this.slow = 1; this.taught = {}; this.shadowX = null; this.hold2 = 0; this.handIn = false; this.sweep = null;
      // far: the skyline in the sunset; then a hazy block; then the house fronts, block after block with cross streets between
      this.sky = [0, 1, 2].map(() => this.add.image(0, -30, "ny-sky").setOrigin(0, 0).setScale(620 / 951).setDepth(0)); this.skyW = 2048 * 620 / 951;
      this.mid = Array.from({ length: Math.ceil(W / 980) + 2 }, () => this.add.image(0, 548, "ny-block").setOrigin(0, 1).setScale(0.62).setDepth(1).setTint(0xcfae9c)); this.haze = this.add.rectangle(W / 2, 290, W, 580, 0xffb070, 0.2).setDepth(1.5);
      this.blocks = [0, 1].map(() => ({ img: this.add.image(0, -59, "ny-fronts").setOrigin(0, 0).setDepth(3), a: this.add.image(0, 0, "ny-shade").setOrigin(0, 0).setDisplaySize(70, 560).setDepth(3.1).setAlpha(0.75), b: this.add.image(0, 0, "ny-shade").setOrigin(0, 0).setFlipX(true).setDisplaySize(70, 560).setDepth(3.1).setAlpha(0.75), cross: this.add.image(0, 496, "ny-cross").setOrigin(0, 0).setDepth(2.5), sun: this.add.image(0, 380, "ny-glow").setDepth(2.6).setScale(4.4, 3.2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.4), patch: this.add.image(0, 640, "ny-glow").setDepth(4.5).setDisplaySize(900, 190).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.22) }));
      this.road = Array.from({ length: Math.ceil(W / 512) + 2 }, () => this.add.image(0, 554, "ny-road").setOrigin(0, 0).setDepth(4));
      const pool = (key, per, off, y, n) => ({ per, off, imgs: Array.from({ length: n || Math.ceil(W / per) + 2 }, () => this.add.image(0, y, key).setOrigin(key === "ny-lamp" ? 40 / 150 : 0.5, 1).setDepth(8)) });
      this.decor = [pool("ny-lamp", 780, 300, 566), pool("ny-hydrant", 1330, 760, 566)];
      this.fg = [0].map(() => this.add.image(0, -20, "ny-bar").setOrigin(0.5, 0).setDisplaySize(170, H + 40).setDepth(60).setAlpha(0));   // the dark foreground post read as a glitch line: hidden
      this.wall = this.add.image(0, 612, "ny-wall").setOrigin(0, 1).setDepth(9).setTint(0xc4b2a8); this.wallSh = this.add.image(0, 612, "ny-shade").setOrigin(1, 1).setFlipX(true).setDisplaySize(190, 110).setAlpha(0.5).setDepth(8.9);
      this.go = this.add.graphics().setDepth(14); this.gs = this.add.graphics().setDepth(7);
      this.rig = new G.BotRig(this, "muse", { scale: 2.8, x: this.mx, y: FY, floor: FY, depth: 20 }); this.rig.play("run"); this.fx.follow(this.rig, 0xffffff);
      this.hand = new G.HandRig(this, { look: "real", scale: 1.3, floor: FY, depth: 21 }); const h = this.hand; h.flip = -1; h.x = -420; h.y = FY - 150; h.pitch = 1.25; h.setPose("walkA");
      this.endT = this.add.text(W - 74, 84, "DEAD END", { fontFamily: G.FONT, fontSize: "20px", color: "#ffe27a", stroke: G.INK, strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(82);
      this.sStory = this.script.run(this.story()); this.sHand = this.script.run(this.handBrain());
    }
    get alt() { return FY - this.y; }
    get onGround() { return this.y >= FY - 0.5; }
    jump() {
      if (!this.live()) return; if (this.onGround) { this.vy = -1000; this.y = FY - 1; this.jumps = 1; this.slideT = 0; this.rig.play("jump"); G.Sfx.play("jump"); this.fx.puff(this.mx, FY, 5); }
      else if (this.jumps < 2) { this.jumps = 2; this.vy = -820; this.rig.play("air", { restart: true, next: "jump" }); G.Sfx.play("jump", 1, 1.3); this.fx.ring(this.mx, this.y - 20, 110, 0x9dffe0, 0.3); }
    }
    swiped(d) { if (d === "up") this.jump(); else if (d === "down") { if (this.onGround) { this.slideT = 0.6; G.Sfx.play("dash"); } else { this.vy = Math.max(this.vy, 1300); this.slideT = 0.5; } } }
    slash() {
      if (this.cd > 0) return; this.cd = 0.26; if (this.onGround) { this.rig.play("a1", { restart: true, next: "run" }); this.slideT = 0; } else this.rig.play("air", { restart: true, next: "jump" }); G.Sfx.play("swoosh", 0.9); this.fx.slash(this.mx + 110, this.y - 80, rnd(-0.9, -0.3), 230, 0xffffff, 0.16);
      for (const o of this.obs) { if (o.dead || o.hit || o.fly > 0 && o.flyU < 0.75) continue; const sx = o.fly > 0 ? o.sx : o.wx - this.dist, front = sx - o.w / 2 - this.mx; if (front > 215 || sx + o.w / 2 < this.mx - 50) continue; const a0 = (o.y0 || 0) + (o.h || 0), a1 = o.y1 + (o.h || 0); if (a0 > this.alt + 190 || a1 < this.alt - 30) continue;
        if (o.cut) this.cutIt(o, sx); else if (o.kind === "birds" && !o.shoo) { o.shoo = true; o.hit = true; for (const b of o.birds) { b.gone = 0.001; b.fx = rnd(200, 500); b.fy = -rnd(300, 700); } this.fx.debris(sx, FY - 120, 8, "paper", 0.7, [0xdfe3ea, 0x9aa0ae]); this.fx.word("SHOO!", sx, FY - 200, 38, "#fff"); G.Sfx.play("paper"); } }
    }
    cutIt(o, sx) {
      o.dead = true; for (const im of o.imgs) { const w = im.width, hh = im.height; for (const s of [-1, 1]) { const half = this.add.image(im.x, im.y, im.texture.key).setOrigin(im.originX, im.originY).setDepth(15).setRotation(im.rotation).setScale(im.scaleX, im.scaleY); half.setCrop(0, s < 0 ? 0 : hh / 2, w, hh / 2); this.halves.push({ img: half, vx: rnd(60, 260) - this.v * 0.4, vy: s < 0 ? -rnd(380, 620) : -rnd(60, 200), vr: s * rnd(3, 7), g: 1900, age: 0, life: 0.75 }); } }
      const y = FY - (o.h || 0) - o.y1 / 2; this.fx.spark(sx, y, 14, 1.2); this.fx.debris(sx, y, o.kind === "papers" ? 16 : 9, o.debris, 1); this.fx.word("CUT!", sx, y - 70, 40, "#fff"); G.Sfx.play("clang", 0.7, 1.4); if (o.debris === "paper") G.Sfx.play("paper"); if (G.Flow.run) G.Flow.run.hits++; this.hitstop = 0.04;
    }
    onHurt() { this.rig.play("hurt", { restart: true, next: "run" }); this.slow = 0.55; this.slideT = 0; }
    put(kind, o = {}) {
      const K = KINDS[kind], ob = Object.assign({ kind, wx: this.dist + this.W + 180, w: K.w, y0: K.y0 || 0, y1: K.y1, cut: !!K.cut, need: K.need, vx: K.vx || 0, debris: K.debris, imgs: [], age: 0, h: 0, fly: 0, rot: 0 }, o), add = (key, oy = 1, d = 15) => { const im = this.add.image(-500, FY, key).setOrigin(0.5, oy).setDepth(d); ob.imgs.push(im); return im; };
      if (kind === "boxes") { add("ny-box"); add("ny-box").setScale(0.9); } else if (kind === "manhole") add("ny-manhole", 0.5, 5); else if (kind === "birds") ob.birds = Array.from({ length: 6 }, (_, i) => ({ dx: (i - 2.5) * 34 + rnd(-8, 8), dy: -86 - (i % 3) * 30 + rnd(-6, 6), ph: Math.random() * 6, body: add("ny-bird", 0.5).setFlipX(true), wing: add("ny-wing", 0.95).setFlipX(true).setOrigin(0.9, 0.95), gone: 0, fx: 0, fy: 0 }));
      else if (kind === "wave") { /* drawn */ } else if (K.roll) add(K.key, 0.5); else if (kind === "scaffold") add(K.key).setCrop(0, 150, 480, 280).setScale(0.6); /* low enough to jump over with a second jump, or slide under */ else add(K.key); if (kind === "cab") { ob.glow = this.add.image(0, 0, "ny-glow").setDepth(15.1).setScale(0.55).setBlendMode(Phaser.BlendModes.ADD); ob.imgs.push(ob.glow); G.Sfx.play("warn", 0.6, 0.7); }
      this.obs.push(ob); return ob;
    }
    teach(k, touch, keys) { if (this.taught[k]) return; this.taught[k] = true; this.tip(touch, keys, 3.6); }
    *story() {
      const h = this.hand; yield 0.3; for (let t = 0; t < 0.9; t += G.dt) { h.x = lerp(-420, 80, E.out(t / 0.9)); yield; } this.handIn = true; this.fx.word("RUN!", this.mx + 60, FY - 250, 64, "#ffe27a", 1.1); yield 0.9;
      this.put("cone"); this.teach("cut", "TAP TO CUT WHAT IS IN HER WAY", "PRESS  J  TO CUT WHAT IS IN HER WAY"); yield 2.0; this.put("manhole"); this.teach("jump", "SWIPE UP TO JUMP", "PRESS  W  TO JUMP"); yield 2.1; this.put("scaffold"); this.teach("slide", "SWIPE DOWN (OR HOLD) TO SLIDE UNDER  ·  OR JUMP TWICE OVER IT", "HOLD  S  TO SLIDE UNDER  ·  OR  W  TWICE TO JUMP OVER"); yield 2.4;
      const bag = ["cone", "boxes", "papers", "manhole", "cab", "cart", "scaffold", "birds", "boxes", "manhole", "papers", "cab"]; let i = 0, last = "";
      while (this.dist < RUN_LEN - this.W - 700) {
        const u = this.t / RUN_T; if (this.hold2 > 0) { yield 0.2; continue; }
        let k = bag[(i++ * 5 + Math.floor(Math.random() * 3)) % bag.length]; if (k === last) k = bag[(i++) % bag.length]; last = k; this.put(k);
        if (k === "cone" && Math.random() < 0.6) { yield 0.22; this.put("cone"); if (u > 0.4) { yield 0.22; this.put("cone"); } }
        yield lerp(1.5, 1.02, u) + (k === "scaffold" ? 0.5 : 0) + rnd(0, 0.2);
      }
    }
    /* the hand behind her: it walks on two fingers, and now and then throws something or flies ahead and slams */
    *handBrain() {
      const h = this.hand, W = this.W; yield () => this.handIn; const plan = [["throw", "tyre", 13], ["slam", 0, 21], ["throw", "bin", 28], ["slam", 0, 34.5], ["throw", "cap", 40], ["throw", "tyre", 44.5]];
      for (const [what, arg, at] of plan) {
        yield () => this.t >= at; if (this.dist > RUN_LEN - W - 900) break; this.handMode = "act"; this.hold2 = 1;
        if (what === "throw") {
          yield* h.to({ x: 170, y: FY - 240, pitch: 0.42, pose: "flickA" }, 0.4, E.out); G.Sfx.play("tick"); for (let t = 0; t < 0.5; t += G.dt) { const tp = h.tip(); if (Math.random() < 0.3) this.fx.ring(tp[0], tp[1] + 16, 50, 0xffe27a, 0.25); yield; }
          h.setPose("flickB", 60); G.Sfx.play("swoosh", 0.9); G.Sfx.play("pop"); const tp = h.tip(), o = this.put(arg, { fly: 0.8, flyU: 0, fx0: tp[0], fy0: tp[1] }); o.need = "cut"; yield 0.35;
        } else {
          h.setPose("fist"); yield* h.to({ x: this.mx + 300, y: 110, pitch: 0.95 }, 0.55, E.io); const sx = Math.min(W - 150, this.mx + 520); this.shadowX = sx; this.shadowT = 0; G.Sfx.play("warn"); yield* h.to({ x: sx + 60, y: 70 }, 0.75, E.out);
          G.Sfx.play("whoosh", 0.9); yield* h.to({ x: sx + 40, y: FY - 96, pitch: 0.75 }, 0.1, E.in); this.shadowX = null; G.Sfx.play("slam"); this.shake(0.02, 280); this.fx.ring(sx, FY - 8, 300); this.fx.puff(sx - 60, FY, 8, 1.6); this.fx.puff(sx + 60, FY, 8, 1.6); this.fx.debris(sx, FY - 10, 8, "chip");
          this.put("wave", { wx: this.dist + sx - 80 }); this.teach("wave", "JUMP THE SHOCK WAVE!", "JUMP THE SHOCK WAVE!  ( W )"); for (let t = 0; t < 0.22; t += G.dt) { h.x -= this.v * G.dt; yield; }
        }
        h.setPose("walkA"); yield* h.to({ x: this.homeX(), y: FY - 150, pitch: 1.25 }, 0.55, E.io); this.handMode = "walk"; this.hold2 = 0;
      }
    }
    homeX() { return 78 + (1 - this.player.hp / this.player.hpMax) * 120; }
    *finale() {
      const W = this.W, h = this.hand, r = this.rig; this.won = true; this.tipLife = 0; this.script.stop(this.sStory); this.script.stop(this.sHand); this.shadowX = null; this.handMode = "act"; this.sliding = false;
      this.script.run((function* () { h.setPose("open"); yield* h.to({ x: -380, y: -260, pitch: 0.9 }, 0.5, E.in); h.visible = false; })());
      r.play("slide"); G.Sfx.play("dash"); yield () => this.stopped; r.play("idle"); this.fx.puff(this.mx + 30, FY, 10, 1.4); yield 0.3;
      r.set({ q: 0.84 }); yield 0.09; r.facing = -1; r.set({ face: "oh" }); yield 0.45; this.fx.word("?", this.mx - 20, FY - 230, 60, "#fff", 0.7);
      // its shadow comes over her head, then it lands between her and the wall
      this.sweep = 0; G.Sfx.play("whoosh", 1.1); for (let t = 0; t < 0.6; t += G.dt) { this.sweep = t / 0.6; if (t > 0.3 && r.facing < 0) { r.facing = 1; r.play("scared"); } yield; } this.sweep = null;
      h.flip = 1; h.x = W + 420; h.y = -240; h.pitch = 1.0; h.setPose("open"); h.visible = true; yield* h.to({ x: W * 0.78, y: 215, pitch: 0.5 }, 0.65, E.out3); h.setPose("fist"); h.shakeAmt = 5; this.shake(0.02, 350); G.Sfx.play("boom", 0.8); this.fx.ring(h.x, h.y, 360, 0xffffff, 0.5); this.fx.word("!!!", h.x - 60, h.y - 150, 70, "#ff5a6a", 0.9);
      yield 0.5; r.set(null); r.play("idle"); yield 0.45; this.leave(() => G.Flow.next(this));
    }
    *loseSeq() {
      const h = this.hand, r = this.rig; this.shadowX = null; this.handMode = "act"; r.play("ko", { restart: true }); h.visible = true; h.flip = -1; h.setPose("flat");
      yield* h.to({ x: this.mx - 200, y: FY - 450, pitch: 0.4 }, 0.5, E.out); yield 0.12; G.Sfx.play("whoosh", 0.8); yield* h.to({ y: FY - 48, pitch: 0.03 }, 0.1, E.in); r.play("squash", { restart: true }); this.y = FY; G.Sfx.play("slam"); this.shake(0.024, 320); this.fx.ring(this.mx, FY - 10, 320); this.fx.puff(this.mx - 100, FY, 8, 1.6); this.fx.puff(this.mx + 100, FY, 8, 1.6);
      yield 0.45; h.setPose("relax"); yield* h.to({ x: this.mx - 330, y: FY - 300, pitch: 0.5 }, 0.5, E.io); h.drum = 1; yield* this.loseScreen("CAUGHT!");
    }
    drawHud(g) {
      const W = this.W, x0 = W / 2 + 80, x1 = W - 190, y = 84, u = clamp(this.dist / RUN_LEN, 0, 1), x = lerp(x0, x1, u); g.fillStyle(0x0a0d24, 0.7); g.fillRoundedRect(x0 - 10, y - 8, x1 - x0 + 20, 16, 8); g.fillStyle(0x00b894, 1); g.fillRoundedRect(x0 - 6, y - 4, x - x0 + 6, 8, 4);
      g.fillStyle(0xe9b08c, 1); g.fillCircle(Math.max(x0 - 4, x - 26 + (this.player.hp / this.player.hpMax) * -8), y, 7); g.fillStyle(0xffffff, 1); g.fillCircle(x, y, 12); g.fillStyle(0x00b894, 1); g.fillCircle(x, y, 8); g.fillStyle(0xb3382b, 1); g.fillRect(x1 + 8, y - 14, 8, 28);
    }
    tick(dt, real) {
      const W = this.W, r = this.rig, h = this.hand; this.cd -= dt;
      // speed and the way
      if (!this.over && !this.won) { this.t += dt; this.slow = G.approach(this.slow, 1, 2.2, dt); this.v = lerp(V0, V1, clamp(this.t / RUN_T, 0, 1)) * this.slow; if (this.dist > RUN_LEN - 380 && !this.ending) { this.ending = true; this.script.run(this.finale()); } }
      else if (this.over) this.v = G.approach(this.v, 0, 5, dt);
      if (this.ending) { this.v = Math.min(this.v, (RUN_LEN - this.dist) * 2.9 + 30); if (RUN_LEN - this.dist < 3) { this.dist = RUN_LEN; this.v = 0; this.stopped = true; } else if (Math.random() < 0.6) this.fx.puff(this.mx + 40, FY, 1, 1.5); }
      this.dist = Math.min(RUN_LEN, this.dist + this.v * dt); const d = this.dist;
      // Muse
      if (this.live()) {
        if (this.auto === "win") this.robot();
        this.slideT -= dt; const wantSlide = this.hold || this.autoSlide || this.slideT > 0;
        if (!this.onGround) { this.vy += 2700 * dt; this.y += this.vy * dt; if (this.y >= FY) { this.y = FY; this.vy = 0; this.jumps = 0; G.Sfx.play("land", 0.7); this.fx.puff(this.mx, FY, 4); if (!wantSlide) r.play("land", { restart: true, next: "run" }); } }
        if (this.onGround) { if (wantSlide) { if (!this.sliding) G.Sfx.play("dash", 0.7); r.play("slide"); if (Math.random() < 0.5) this.fx.puff(this.mx - 30, FY, 1, 1.2); } else if (r.is("slide") || r.is("idle") || r.is("jump")) r.play("run"); this.sliding = wantSlide; } else this.sliding = false;
      } else if (this.over && !this.onGround) { this.vy += 2700 * dt; this.y = Math.min(FY, this.y + this.vy * dt); }
      // layers
      this.sky.forEach((im, i) => { im.x = Math.round(i * this.skyW - (d * 0.03) % this.skyW); });
      { const P = 980, n = this.mid.length; this.mid.forEach((im, i) => { im.x = ((i * P - d * 0.3) % (n * P) + n * P) % (n * P) - P; }); }
      { const P = BLOCK + GAP, n = this.blocks.length; this.blocks.forEach((b, i) => { const x = ((i * P + 300 - d * 0.86) % (n * P) + n * P) % (n * P) - P; b.img.x = x; b.a.x = x; b.b.x = x + BLOCK - 70; b.cross.x = x + BLOCK; b.sun.x = x + BLOCK + GAP / 2; b.patch.x = x + BLOCK + GAP / 2 - 60; }); }
      { const far = this.blocks.some((b) => (b.img.x > 0 && b.img.x < W) || (b.img.x + BLOCK < W && b.img.x + BLOCK + GAP > 0)); for (const im of this.sky) im.setVisible(far); for (const im of this.mid) im.setVisible(far && im.x < W && im.x + 660 > 0); this.haze.setVisible(far); for (const b of this.blocks) { const on = b.img.x + BLOCK - 300 < W && b.img.x + BLOCK + GAP + 300 > 0; b.sun.setVisible(on); b.patch.setVisible(on); b.cross.setVisible(on); b.img.setVisible(b.img.x < W && b.img.x + BLOCK > 0); } }
      this.road.forEach((im, i) => { im.x = Math.round(i * 512 - d % 512); });
      for (const p of this.decor) { const n = p.imgs.length; p.imgs.forEach((im, i) => { im.x = ((i * p.per + p.off - d) % (n * p.per) + n * p.per) % (n * p.per) - 200; }); }
      this.fg.forEach((im, i) => { const P = 2600; im.x = ((i * P * 0.5 + 900 - d * 1.75) % P + P) % P - 300; });
      const wsx = RUN_LEN + W - 200 - d; this.wall.x = wsx; this.wallSh.x = wsx; this.wall.setVisible(wsx < W + 50); this.wallSh.setVisible(wsx < W + 50);
      // obstacles
      const go = this.go, gs = this.gs; go.clear(); gs.clear(); const a0 = this.alt, a1 = a0 + (this.sliding ? 58 : 118);
      for (let i = this.obs.length - 1; i >= 0; i--) {
        const o = this.obs[i]; o.age += dt; let sx, lift = 0;
        if (o.fly > 0) { o.flyU = Math.min(1, o.flyU + dt / o.fly); const u = o.flyU, tx = this.mx + 470; sx = lerp(o.fx0, tx, u); lift = lerp(FY - o.fy0, 0, u) + Math.sin(u * Math.PI) * 250; o.rot -= 9 * dt; gs.fillStyle(0x000000, 0.12 + 0.2 * u); gs.fillEllipse(sx, FY + 6, 50 + 40 * u, 12); if (u >= 1) { o.fly = 0; o.wx = d + tx; G.Sfx.play("thud", 0.7); this.fx.puff(tx, FY, 6); this.teach("thrown", "CUT WHAT THE HAND THROWS!", "CUT WHAT THE HAND THROWS!  ( J )"); } }
        else { o.wx += o.vx * dt; sx = o.wx - d; if (KINDS[o.kind].roll) o.rot += (o.vx - this.v) / 44 * dt; }
        o.sx = sx; if (o.dead || sx < -400) { for (const im of o.imgs) im.destroy(); this.obs.splice(i, 1); continue; }
        if (o.knock) { o.knock += dt; o.h += (420 - o.knock * 1900) * dt; o.wx += 420 * dt; o.rot += 9 * dt; if (o.h < -40) o.dead = true; lift = o.h; }
        if (o.kind === "boxes") { o.imgs[0].setPosition(sx, FY - lift).setRotation(o.rot); o.imgs[1].setPosition(sx + 5, FY - 100 - lift).setRotation(o.rot + 0.05); }
        else if (o.kind === "manhole") { o.imgs[0].setPosition(sx, FY + 16); for (let j = 0; j < 8; j++) { const u = (o.age * 0.9 + j / 8) % 1; go.fillStyle(0xffe6cc, 0.34 * (1 - u)); go.fillCircle(sx + Math.sin(u * 6 + j * 2) * 12 * u, FY + 6 - u * 150, 14 + u * 30); } }
        else if (o.kind === "birds") { for (const b of o.birds) { if (b.gone) { b.gone += dt; b.dx += b.fx * dt; b.dy += b.fy * dt; } const bx = sx + b.dx, by = FY + b.dy + Math.sin(o.age * 7 + b.ph) * 6, fl = Math.sin(o.age * (b.gone ? 30 : 17) + b.ph); b.body.setPosition(bx, by).setAlpha(b.gone ? Math.max(0, 1 - b.gone * 1.5) : 1); b.wing.setPosition(bx + 4, by - 2).setScale(1, fl).setAlpha(b.body.alpha); } }
        else if (o.kind === "wave") { const k = clamp(1 - o.age / 2.2, 0, 1); go.lineStyle(9 * k + 2, 0xffffff, 0.9 * k); go.beginPath(); go.arc(sx, FY, 36 + Math.sin(o.age * 20) * 4, Math.PI, 0, false); go.strokePath(); go.fillStyle(0xffe6cc, 0.3 * k); go.fillRect(sx - 34, FY - 10, 68, 10); if (Math.random() < 0.5) this.fx.puff(sx + 20, FY, 1, 1); }
        else { const im = o.imgs[0], roll = KINDS[o.kind].roll; im.setPosition(sx, FY - lift - (roll ? o.y1 / 2 : 0) + (o.kind === "cab" ? Math.sin(o.age * 14) * 1.5 : 0)).setRotation(o.rot); if (o.glow) o.glow.setPosition(sx - 128, FY - 52).setRotation(0); if (o.kind === "cart" && o.bounce) { o.bounce += dt; im.setScale(1 + 0.08 * (1 - E.elastic(Math.min(1, o.bounce / 0.6))), 1 - 0.14 * (1 - E.elastic(Math.min(1, o.bounce / 0.6)))); } }
        if (o.fly > 0 || o.hit || this.over || this.won) continue; const dx = Math.abs(sx - this.mx);
        if (o.kind === "cart" && dx < 92 && a0 > 112 && a0 < 240 && this.vy > -150) { this.vy = -860; this.jumps = 1; o.bounce = 0.001; G.Sfx.play("boing"); this.fx.ring(sx, FY - 200, 150, 0xffe27a, 0.3); this.fx.word("BOING!", sx, FY - 290, 40, "#ffe27a"); r.play("air", { restart: true, next: "jump" }); continue; }
        if (dx < o.w / 2 + 20 && a1 > o.y0 + lift && a0 < o.y1 + lift) { if (this.hurt(RUN_DMG)) { G.log("run hit by", o.kind, "alt", Math.round(a0), "t", this.t.toFixed(1)); o.hit = true; if (o.cut) o.knock = 0.001; } }
      }
      for (let i = this.halves.length - 1; i >= 0; i--) { const q = this.halves[i]; q.age += dt; if (q.age >= q.life) { q.img.destroy(); this.halves.splice(i, 1); continue; } q.vy += q.g * dt; q.img.x += q.vx * dt; q.img.y += q.vy * dt; q.img.rotation += q.vr * dt; q.img.setAlpha(Math.min(1, (1 - q.age / q.life) * 2.5)); }
      // where the fist will land; and the shadow that passes over her at the end
      if (this.shadowX !== null) { this.shadowT += dt; const a = 0.4 + 0.4 * Math.abs(Math.sin(this.shadowT * (8 + this.shadowT * 10))), k = clamp(this.shadowT / 0.75, 0, 1); gs.fillStyle(0xff3b4a, 0.2 + 0.3 * a); gs.fillEllipse(this.shadowX, FY + 8, 150 + 130 * k, 22 + 14 * k); gs.fillStyle(0x000000, 0.25 + 0.2 * k); gs.fillEllipse(this.shadowX, FY + 8, 110 + 90 * k, 14 + 10 * k); }
      if (this.sweep !== null && this.sweep !== undefined) { const x = lerp(-200, W * 0.74, E.io(this.sweep)); gs.fillStyle(0x000000, 0.34 * Math.sin(this.sweep * Math.PI) + 0.05); gs.fillEllipse(x, FY + 14, 520, 60); }
      // the hand walks on two fingers behind her
      if (this.handMode === "walk" && this.handIn) { this.stepT += dt * (this.v / 700); const ph = this.stepT / 0.17, n = Math.floor(ph); if (n !== this.stepN) { this.stepN = n; h.setPose(n % 2 ? "walkB" : "walkA", 26); if (h.x > -100) { this.fx.puff(h.x + 70, FY, 1, 0.9); G.Sfx.play("tick", 0.35, 0.7); } } h.x = G.approach(h.x, this.homeX() + Math.sin(this.clock * 1.3) * 18, 4, dt); h.y = FY - 150 - Math.abs(Math.sin(ph * Math.PI)) * 16; h.pitch = 1.25 + Math.sin(ph * Math.PI) * 0.05; }
      if (this.live()) r.set(r.is("run") || r.is("jump") || r.is("slide") ? { face: "oh", sweat: 1 } : null);
      r.x = this.mx; r.y = this.y; r.alpha = this.mercy > 0 && !this.over ? 0.6 + 0.4 * Math.sin(this.clock * 40) : 1; r.update(dt); h.update(dt);
    }
    /* the test player: jump, slide or cut, each just in time */
    robot() {
      let slide = false;
      for (const o of this.obs) { if (o.dead || o.hit || o.fly > 0) continue; const sx = o.wx - this.dist, rel = this.v - o.vx, front = sx - o.w / 2 - this.mx - 20, back = sx + o.w / 2 - this.mx + 20; if (back < 0 || front > 700) continue; const t0 = front / rel;
        if (o.need === "cut") { if (front < 150) this.slash(); } else if (o.need === "slide") { if (t0 < 0.15) slide = true; } else if (t0 < 0.2 && t0 > -0.05 && this.onGround) this.jump(); }
      this.autoSlide = slide;
    }
  }
  G.Scenes.push(NYRun);

  // ------------------------------------------------------------------ 3. THE HAND FIGHT at the dead end
  function drawCab(g, s) {
    const d = s.vx < 0 ? -1 : 1, k = 1.4, x = s.x, y = s.y + 26, hop = Math.abs(Math.sin(s.age * 16)) * 5, R = (px, py, w, h, r, col) => { g.fillStyle(col, 1); g.fillRoundedRect(x + px * k, y + py * k - hop, w * k, h * k, r * k); }; g.fillStyle(0x000000, 0.25); g.fillEllipse(x, y + 24 * k, 104 * k, 11 * k);
    R(-26, -34, 52, 24, 8, 0xf2ae1c); R(-50, -16, 100, 30, 9, 0xffd23c); R(-20, -30, 18, 14, 3, 0x1c2434); R(2, -30, 18, 14, 3, 0x1c2434); for (let i = 0; i < 10; i++) R(-40 + i * 8, -4, 8, 5, 0, i % 2 ? 0x1a1a1e : 0xf6f0de); R(-8, -40, 16, 6, 2, 0xfff2b8); g.fillStyle(0xfff6d0, 1); g.fillCircle(x + d * 47 * k, y - 6 * k - hop, 5 * k);
    for (const wx of [-28, 28]) { const cx = x + wx * k, cy = y + 14 * k; g.fillStyle(0x131317, 1); g.fillCircle(cx, cy, 12 * k); g.fillStyle(0xc9c5bf, 1); g.fillCircle(cx, cy, 5 * k); g.lineStyle(3, 0x131317, 1); g.lineBetween(cx - Math.cos(s.a) * 6 * k, cy - Math.sin(s.a) * 6 * k, cx + Math.cos(s.a) * 6 * k, cy + Math.sin(s.a) * 6 * k); }
  }
  function* cab(b, n) { yield* b.flick({ count: n, dmg: 10, gap: 0.78, speed: 760, r: 30, arc: false, draw: drawCab, rest: 0.9 }); }
  /* the hand fetches something heavy from above the picture and lets it fall on her: a traffic light, or a water tower */
  function* drop(b, kind) {
    const f = b.f, h = b.hand, fy = f.floorY, p = f.player, tele = 0.72 / b.speed, big = kind === "tank", w = big ? 130 : 84, tx = () => clamp(p.x + 10, 150, f.W - 330); h.setPose("grab");
    yield* h.to({ x: tx(), y: -330, pitch: 1.2 }, 0.36 / b.speed, E.in); const img = f.add.image(h.x, -400, big ? "ny-tank" : "ny-tlight").setOrigin(0.5, 1).setDepth(20.5), ih = img.height, prop = { img, keep: f.clock, vy: 0 }; f.nyProps.push(prop);
    const hold = () => { const t = h.tip(); img.setPosition(t[0] + 10, t[1] - 30 + ih).setRotation(Math.sin(f.clock * 5) * 0.05); prop.keep = f.clock; };
    for (let t = 0; t < 0.45; t += G.dt) { h.y = lerp(-330, fy - (big ? 590 : 560), E.out(Math.min(1, t / 0.45))); hold(); yield; }
    for (let t = 0; t < 0.4; t += G.dt) { h.x += (tx() - h.x) * Math.min(1, G.dt * 7); hold(); yield; }
    const x = img.x; b.warn(x - w, x + w, tele, { high: true }); h.tremble = 0.7; for (let t = 0; t < tele; t += G.dt) { hold(); yield; } h.tremble = 0; h.setPose("open", 40); G.Sfx.play("whoosh", 0.8);
    let vy = 500; while (img.y < fy) { prop.keep = f.clock; vy += 6200 * G.dt; img.y = Math.min(fy, img.y + vy * G.dt); img.rotation *= 0.85; yield; }
    const res = f.strike({ x0: x - w, x1: x + w, dmg: b.dmg(big ? 15 : 12), heavy: true, knock: big ? 460 : 340, up: 380, squash: true, from: b }); G.Sfx.play("slam"); f.shake(big ? 0.026 : 0.018, 300); f.fx.ring(x, fy - 10, big ? 360 : 240); f.fx.puff(x - 70, fy, 8, 1.6); f.fx.puff(x + 70, fy, 8, 1.6); f.fx.debris(x, fy - 60, big ? 14 : 8, "chip", 1.1, big ? [0xc48a52, 0x8d5a30, 0xbfe6ff] : [0xf3c22e, 0x2a2c30, 0xffffff]);
    if (big) f.fx.spark(x, fy - 80, 26, 1.5, [0xffffff, 0xbfe6ff, 0x7dc8ff]); prop.broken = 0.001; if (res !== "parry") { yield* h.to({ y: fy - 300, pitch: 0.45, pose: "relax" }, 0.35, E.out); yield 0.9; }
  }
  /* the finger stabs through the road into the water main: a fountain stands there for a while and throws her off */
  function* hydrant(b) {
    const f = b.f, h = b.hand, fy = f.floorY, tele = 0.7 / b.speed, x = clamp(f.player.x, 110, f.W - 330); h.setPose("point");
    yield* h.to({ x: x + 14, y: fy - 420, pitch: 1.5 }, 0.4 / b.speed, E.out); b.warn(x - 66, x + 66, tele, { high: true, color: 0x4ab8ff }); yield* h.to({ y: fy - 470 }, tele, E.out);
    yield* h.to({ y: fy - 232 }, 0.07, E.in); const r = f.strike({ x0: x - 62, x1: x + 62, dmg: b.dmg(9), knock: 220, from: b }); G.Sfx.play("thud", 0.9); f.shake(0.012, 140); f.fx.ring(x, fy - 6, 130); f.fx.debris(x, fy - 10, 5, "chip"); if (r === "parry") return;
    yield 0.14; yield* h.to({ y: fy - 430 }, 0.16, E.out); f.nyFountains.push({ x, t: 0, life: 2.3, dmg: b.dmg(6), z: f.warn(x - 64, x + 64, 2.3, { color: 0x4ab8ff, quiet: true }) }); G.Sfx.play("whoosh", 1.1); G.Sfx.play("pop"); f.fx.word("SPLASH!", x, fy - 380, 50, "#9fd8ff", 0.9);
    h.setPose("relax"); yield* h.to({ x: b.homeX, y: fy - 300, pitch: 0.5 }, 0.4, E.out); yield 0.5;
  }
  G.Stages.ny = {
    bot: "muse", floorY: 585, music: "ny", base: "#1a1210", loseTitle: "OVERTIME",
    build(f) { for (const k of ["ny-tlight", "ny-tank"]) need(f, k); f.bg = makeStreet(f, null, { wall: true }); f.nyProps = []; f.nyFountains = []; f.nyRigs = []; f.nyG = f.add.graphics().setDepth(23); f.right = f.W - 190; },
    destroy(f) { for (const r of f.nyRigs) r.destroy(); },
    update(f, dt, real) {
      f.bg.update(real); const g = f.nyG, fy = f.floorY, p = f.player; g.clear();
      // things the hand let go of (also when it was interrupted): they fall, break and fade
      for (let i = f.nyProps.length - 1; i >= 0; i--) { const o = f.nyProps[i], im = o.img; if (o.broken) { o.broken += dt; const u = Math.min(1, o.broken / 0.4); im.setScale(1 + 0.3 * E.out(u), 1 - 0.6 * E.out(u)).setAlpha(1 - u * u); if (u >= 1) { im.destroy(); f.nyProps.splice(i, 1); } } else if (f.clock - o.keep > 0.08) { o.vy += 5200 * dt; im.y = Math.min(fy, im.y + o.vy * dt); if (im.y >= fy) { o.broken = 0.001; f.fx.puff(im.x, fy, 10, 1.4); G.Sfx.play("thud", 0.7); } } }
      for (let i = f.nyFountains.length - 1; i >= 0; i--) {
        const o = f.nyFountains[i]; o.t += dt; if (o.t >= o.life || f.won) { if (o.z) o.z.dead = true; f.nyFountains.splice(i, 1); continue; } const up = E.out(Math.min(1, o.t / 0.18)) * (1 - E.in(ramp(o.t, o.life - 0.35, o.life))), hh = 340 * up, x = o.x;
        for (let s = 0; s < 5; s++) { const ox = (s - 2) * 13, wv = Math.sin(o.t * 30 + s * 1.7) * 6; g.lineStyle(s === 2 ? 26 : 16, s % 2 ? 0xdff3ff : 0x9fd8ff, s === 2 ? 0.75 : 0.5); g.beginPath(); g.moveTo(x + ox * 0.5, fy); g.lineTo(x + ox + wv, fy - hh * 0.5); g.lineTo(x + ox * 1.6 - wv, fy - hh * (0.88 + 0.12 * Math.sin(o.t * 22 + s))); g.strokePath(); }
        for (let s = 0; s < 7; s++) { const a = (o.t * 2.4 + s / 7) % 1, ang = (s - 3) * 0.36; g.fillStyle(0xeaf7ff, 0.55 * (1 - a)); g.fillCircle(x + Math.sin(ang) * a * 150, fy - hh + 20 - Math.cos(ang) * a * 70 + a * a * 150, 13 * (1 - a) + 5); } g.fillStyle(0xdff3ff, 0.55); g.fillEllipse(x, fy + 2, 150 * up, 18);
        if (up > 0.5 && Math.random() < 0.4) f.fx.spark(x + rnd(-30, 30), fy - hh, 2, 0.7, [0xffffff, 0x9fd8ff]);
        if (up > 0.6 && Math.abs(p.x - x) < 70) f.strike({ x0: x - 64, x1: x + 64, y1: 340, dmg: o.dmg, knock: 560, up: 460, dir: p.x < x ? -1 : 1 });
      }
      for (const r of f.nyRigs) r.update(dt);
    },
    *run(f) {
      const p = f.player, W = f.W, hud = f.hud, fy = f.floorY, wall = f.bg.wall; p.x = W * 0.3; f.lock(true); let turn = 0;
      const boss = f.spawn(new G.HandBoss(f, { hp: 760, look: "real", debris: "chip", name: "THE BOSS", marks: [0.66, 0.33],
        onDie: function* (b) {
          // thrown back into the dead-end wall: it cracks, and behind it everything is made of glowing squares
          const h = b.hand; h.setPose("limp"); h.tremble = 0; h.shakeAmt = 0; h.flip = 1; G.Sfx.play("whoosh", 1.2); yield* h.to({ x: wall.x + 40, y: wall.hy - 30, pitch: 0.9 }, 0.36, E.in);
          G.Sfx.play("slam"); G.Sfx.play("boom", 0.8); f.shake(0.03, 420); f.flash(0xffffff, 0.5, 200); f.fx.ring(wall.hx, wall.hy, 420, 0xffffff, 0.5); f.fx.debris(wall.hx - 60, wall.hy, 22, "chip", 1.4, [0x8b4a35, 0xb3623f, 0x5b3226, 0xcbbba6]); f.fx.puff(wall.x, wall.hy, 16, 2, 0xb39a8a);
          for (let t = 0; t < 0.3; t += G.dt) { wall.crack = t / 0.3; yield; } wall.crack = 1; G.Sfx.play("zap", 0.7);
          f.script.run((function* () { for (let t = 0; t < 0.6; t += G.dt) { wall.open = t / 0.6; if (Math.random() < 0.3) f.fx.debris(wall.hx + rnd(-50, 50), wall.hy + rnd(-100, 100), 1, "chip", 0.6, [0x35e6ff, 0xff4fd8, 0x7dff5a]); yield; } wall.open = 1; })());
          h.tremble = 1; yield* h.to({ y: fy - 70, pitch: 0.2, x: wall.x - 40 }, 0.42, E.in); h.tremble = 0; G.Sfx.play("thud"); f.fx.puff(h.x, fy, 12, 1.6); f.shake(0.012, 200);
        } }));
      const h = boss.hand; h.x = boss.homeX; h.y = boss.homeY - 30; h.pitch = 0.5; h.setPose("fist");
      boss.onPhase = function* (a, c) { const n = typeof a === "number" ? a : c; G.Sfx.play("boom", 0.7); f.fx.word(n === 1 ? "OVERTIME!" : "NO BREAKS!", h.x, h.y - 150, 60, "#ff5a6a", 1.2); boss.speed = n === 1 ? 1.05 : 1.12; if (n === 2) boss.dmgK = 1.08; yield 0.8; };
      boss.brain = function* (b) {
        const i = turn++;
        if (b.phase === 0) { const a = i % 3; if (a === 0) yield* b.slam({ dmg: 12, tele: 0.8, rest: 1.25 }); else if (a === 1) yield* cab(b, 2); else yield* b.poke({ count: 2, dmg: 9, tele: 0.66, rest: 1.15 }); yield* b.idle(1.0); }
        else if (b.phase === 1) { const a = i % 5; if (a === 0) yield* drop(b, "light"); else if (a === 1) yield* hydrant(b); else if (a === 2) yield* b.wipe({ dmg: 12, tele: 0.85 }); else if (a === 3) yield* cab(b, 3); else yield* b.grab({ tele: 0.78 }); yield* b.idle(0.85); }
        else { const a = i % 4;   // two blows in a row
          if (a === 0) { yield* b.slam({ dmg: 13, tele: 0.72, rest: 0.15 }); yield* b.poke({ count: 2, dmg: 9, tele: 0.64, rest: 1.15 }); }
          else if (a === 1) { yield* hydrant(b); yield* cab(b, 3); }
          else if (a === 2) { yield* drop(b, "tank"); yield* b.wipe({ dmg: 12, tele: 0.78 }); }
          else { yield* b.pound({ count: 2, dmg: 11, tele: 0.65, rest: 0.3 }); yield* b.grab({ tele: 0.75 }); }
          yield* b.idle(0.75); }
      };
      yield 0.55; yield* boss.shout("hand3", "COME BACK HERE!!!", { wait: 0.34, min: 1.9 }); for (const bb of f.bubbles) if (bb.live && bb.style === "shout") bb.life = Math.min(bb.life, bb.age + 0.5);
      hud.banner("DEAD END", "MUSE  VS  THE BOSS", 1.2); G.Sfx.play("ding"); yield 1.1; hud.banner("FIGHT!", "", 0.8, "#ffe27a"); G.Sfx.play("ready"); f.lock(false); boss.start();
      hud.showTip("MUSE IS LIGHT AND FAST:  SWIPE SIDEWAYS TO DASH OUT OF EVERY BLOW", "MUSE IS LIGHT AND FAST:  K  DASHES OUT OF EVERY BLOW", "side"); f.script.run((function* () { yield 6.5; if (!f.over && !f.won) hud.showTip(null); })());
      yield () => boss.dead;
      // Muse looks at the gap; Claude and Grok, who fell too, drop in beside her
      f.lock(true); { let t = 0; yield () => { t += G.dt; return (p.onGround && !p.busy && p.state !== "dash") || t > 1.2; }; } p.set("special"); p.y = fy; p.faceLock = true; p.facing = 1; const x0 = p.x, x1 = clamp(p.x, 470, wall.x - 330);
      if (Math.abs(x1 - x0) > 8) { p.facing = G.sign(x1 - x0); p.rig.play("run"); for (let t = 0; t < 0.35; t += G.dt) { p.x = lerp(x0, x1, E.io(t / 0.35)); yield; } p.x = x1; p.facing = 1; } p.rig.play("idle"); p.rig.set({ face: "oh" });
      const pals = ["claude", "grok"].map((k, i) => { const r = new G.BotRig(f, k, { scale: 3, x: x1 - 170 - i * 165, y: -260 - i * 260, floor: fy, depth: 20 - i * 0.1 }); r.play("fall"); r.vyy = 300; f.nyRigs.push(r); return r; });
      G.Sfx.play("whoosh", 0.7); sayPart("scream-claude", 7.39, 1.9, 0.5); sayPart("scream-grok", 7.72, 1.9, 0.45); yield () => { let all = true; for (const r of pals) { if (r.y < fy) { all = false; r.vyy += 2700 * G.dt; r.y = Math.min(fy, r.y + r.vyy * G.dt); if (r.y >= fy) { r.play("land", { restart: true }); r.set({ face: "oh" }); f.fx.puff(r.x, fy, 10, 1.4); f.fx.ring(r.x, fy - 8, 180); f.shake(0.01, 160); G.Sfx.play("thud", 0.8); } } } return all; };
      yield 0.35; f.say(p.rig, "...PIXELS?", 1.3); yield 1.1; f.finish();
    },
  };

  G.Flow.register({ id: "ny", order: 30, name: "NEW YORK", steps: [
    { scene: "Slide", data: { from: "office", to: "ny", bots: ["muse"], title: "NEW YORK", sub: "WORLD 3", music: "ny" }, checkpoint: false },
    { scene: "NYFall", label: "the fall" }, { scene: "NYRun", label: "the run" }, { scene: "Fight", data: { stage: "ny" }, label: "ny fight" },
  ] });
})(window.G);
