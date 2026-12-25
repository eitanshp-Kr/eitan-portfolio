/* The opening: a man at his home desk in the morning puts his three bots to work. They have other plans.
   One cutscene, "intro" (about 19 seconds, can be skipped). Everything is drawn in code; the room is baked once into canvas textures
   and the life in it (the man, steam, cat, curtain, the bots on the monitor, the dive into the screen) is moved every frame.
   Also here: G.Kit, small helpers the ending uses too (baked textures, a caption that types itself in, a two-bone arm). */
(function (G) {
  "use strict";
  const INK = G.INK, H = 720, E = G.ease, lerp = G.lerp, ramp = G.ramp, TAU = Math.PI * 2;

  // ------------------------------------------------------------------ G.Kit
  const Kit = G.Kit = {
    /* a canvas texture that is painted only once */
    tex(scene, key, w, h, paint) { if (!scene.textures.exists(key)) { const t = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h)); paint(t.context, Math.ceil(w), Math.ceil(h)); t.refresh(); } return key; },
    rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); },
    /* fill and outline the current path */
    fs(c, fill, lw = 3, stroke = INK) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); } },
    poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); },
    /* where the elbow is for a shoulder, a hand and two bone lengths. dir: 1 or -1 picks the side it bends to */
    elbow(sx, sy, hx, hy, l1, l2, dir) { const dx = hx - sx, dy = hy - sy, d0 = Math.hypot(dx, dy) || 1, d = Math.min(d0, l1 + l2 - 1), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / d0, uy = dy / d0; return [sx + ux * a - uy * h * dir, sy + uy * a + ux * h * dir]; },
    /* a thick limb with an ink outline on a Graphics object */
    limb(g, pts, w, color, ink = 0x17203a, edge = 3.5) { for (const [ww, col] of [[w + edge * 2, ink], [w, color]]) { g.lineStyle(ww, col, 1); g.fillStyle(col, 1); for (let i = 0; i < pts.length - 1; i++) g.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); for (const p of pts) g.fillCircle(p[0], p[1], ww / 2); } },
    /* a caption at the bottom that fades in, types itself and fades out before the next one. cap.show("TEXT") · cap.show("") · cap.update(dt) */
    caption(scene, o = {}) {
      const W = scene.scale.width, y = o.y || 662, bar = scene.add.graphics().setDepth((o.depth || 72) - 1).setScrollFactor(0),
        t = scene.add.text(W / 2, y, "", { fontFamily: G.FONT, fontSize: (o.size || 40) + "px", color: o.color || "#ffffff", stroke: INK, strokeThickness: 8, align: "center", padding: { x: 12, y: 8 }, wordWrap: { width: W - 220 } }).setOrigin(0.5).setDepth(o.depth || 72).setScrollFactor(0).setAlpha(0);
      return { t, bar, cur: "", next: "", a: 0, n: 0, show(text) { this.next = text || ""; }, destroy() { t.destroy(); bar.destroy(); },
        update(dt) {
          const want = this.cur === this.next && this.cur ? 1 : 0; this.a = G.approach(this.a, want, want ? 9 : 12, dt);
          if (this.cur !== this.next && this.a < 0.03) { this.cur = this.next; this.n = 0; t.setText(this.cur); this.w = t.width; this.h = t.height; t.setText(""); }
          if (this.cur && this.cur === this.next && this.n < this.cur.length) { const n0 = Math.floor(this.n); this.n = Math.min(this.cur.length, this.n + dt * 34); const n1 = Math.floor(this.n); if (n1 !== n0) { t.setText(this.cur.slice(0, n1)); if (n1 % 2 === 0) G.Sfx.play("tick", 0.5); } }
          const yy = y + (1 - this.a) * 16; t.setAlpha(this.a).setY(yy); bar.clear(); if (this.a > 0.02 && this.cur) { bar.fillStyle(0x0b1026, 0.55 * this.a); bar.fillRoundedRect(W / 2 - this.w / 2 - 26, yy - this.h / 2 - 2, this.w + 52, this.h + 4, 16); }
        } };
    },
  };
  const { tex, rr, fs, poly } = Kit;

  // ------------------------------------------------------------------ painting the room (once per screen width)
  const HAIR = "#141a30", SKIN = "#f3c9a0", HOOD = "#8d93a6", HOOD_D = "#70768a", HOOD_L = "#a9aebf";
  function paintRoom(c, W, mx) {
    const man = mx - 400, wx0 = mx + 205, wx1 = Math.min(W - 26, mx + 455), wy0 = 34, wy1 = 372;
    // wall
    let g = c.createLinearGradient(0, 0, 0, 500); g.addColorStop(0, "#3f6c8c"); g.addColorStop(1, "#5f93ac"); c.fillStyle = g; c.fillRect(0, 0, W, 520);
    c.fillStyle = "rgba(20,40,70,.10)"; for (let x = 0; x < W; x += 46) c.fillRect(x, 0, 2, 500);                 // faint wallpaper stripes
    // morning sun on the wall: the window's light falls left and down
    c.save(); c.globalAlpha = 0.2; c.fillStyle = "#ffe9b0"; poly(c, [[wx0 - 40, 60], [wx0 - 330, 150], [wx0 - 330, 470], [wx0 - 40, 380]]); c.fill(); c.globalAlpha = 0.12; poly(c, [[wx0 - 170, 100], [wx0 - 185, 105], [wx0 - 185, 425], [wx0 - 170, 420]]); c.fillStyle = "#28466a"; c.fill(); c.restore();
    // window: sky, sun, houses of the street outside
    c.save(); rr(c, wx0, wy0, wx1 - wx0, wy1 - wy0, 6); c.clip(); g = c.createLinearGradient(0, wy0, 0, wy1); g.addColorStop(0, "#7cc3f2"); g.addColorStop(0.6, "#cfeaf6"); g.addColorStop(1, "#ffe6b3"); c.fillStyle = g; c.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
    g = c.createRadialGradient(wx1 - 50, wy0 + 70, 6, wx1 - 50, wy0 + 70, 150); g.addColorStop(0, "rgba(255,250,215,1)"); g.addColorStop(0.2, "rgba(255,240,180,.75)"); g.addColorStop(1, "rgba(255,240,180,0)"); c.fillStyle = g; c.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
    for (const [x, w, h, col] of [[0, 70, 120, "#9cb7cf"], [60, 60, 170, "#86a5c3"], [130, 80, 100, "#a9c2d6"], [190, 70, 150, "#90adc8"]]) { c.fillStyle = col; c.fillRect(wx0 + x, wy1 - h, w, h); c.fillStyle = "rgba(255,255,255,.5)"; for (let yy = wy1 - h + 12; yy < wy1 - 10; yy += 22) for (let xx = wx0 + x + 9; xx < wx0 + x + w - 12; xx += 18) c.fillRect(xx, yy, 8, 11); }
    c.strokeStyle = "#5d7e9c"; c.lineWidth = 2; c.beginPath(); c.moveTo(wx0 + 92, wy1 - 170); c.lineTo(wx0 + 92, wy1 - 215); c.moveTo(wx0 + 78, wy1 - 205); c.lineTo(wx0 + 106, wy1 - 205); c.moveTo(wx0 + 82, wy1 - 193); c.lineTo(wx0 + 102, wy1 - 193); c.stroke(); c.restore();
    rr(c, wx0, wy0, wx1 - wx0, wy1 - wy0, 6); fs(c, null, 10, "#f1e7cf"); rr(c, wx0 - 5, wy0 - 5, wx1 - wx0 + 10, wy1 - wy0 + 10, 8); fs(c, null, 3);
    c.fillStyle = "#f1e7cf"; c.fillRect((wx0 + wx1) / 2 - 4, wy0, 8, wy1 - wy0); c.fillRect(wx0, wy0 + 150, wx1 - wx0, 7);
    rr(c, wx0 - 22, wy1 + 2, wx1 - wx0 + 44, 20, 5); fs(c, "#e4d8bb", 3);                                              // the sill
    // on a wide screen there is wall left over on the right: a framed motto hangs there
    if (W - wx1 > 150) { const x = (wx1 + W) / 2 + 8, y = 190; c.save(); c.translate(x, y); c.rotate(0.025); c.fillStyle = "rgba(20,40,70,.25)"; c.fillRect(-56, -70, 120, 152); rr(c, -60, -76, 120, 152, 4); fs(c, "#f1e7cf", 3.5); rr(c, -50, -66, 100, 132, 2); fs(c, "#ffd66b", 2.5); c.fillStyle = INK; c.textAlign = "center"; c.font = `27px ${G.FONT}`; c.fillText("WORK", 0, -26); c.fillText("SMARTER", 0, 4); c.font = `bold 10px ${G.FONT2}`; c.fillText("(let the bots do it)", 0, 24); c.beginPath(); c.arc(0, 44, 9, 0, 7); fs(c, "#f47230", 2.5); c.beginPath(); c.arc(-22, 46, 7, 0, 7); fs(c, "#257de0", 2.5); c.beginPath(); c.arc(22, 46, 7, 0, 7); fs(c, "#00b894", 2.5); c.restore(); c.strokeStyle = "#33415f"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 30, y - 76); c.lineTo(x + 2, y - 104); c.lineTo(x + 34, y - 74); c.stroke(); }
    // wall clock (the hands are drawn live)
    c.beginPath(); c.arc(mx - 95, 98, 56, 0, 7); fs(c, "#f6f1e3", 5); c.beginPath(); c.arc(mx - 95, 98, 56, 0, 7); c.lineWidth = 9; c.strokeStyle = "#33415f"; c.stroke(); c.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.arc(mx - 95 + Math.sin(a) * 42, 98 - Math.cos(a) * 42, i % 3 ? 2 : 3.6, 0, 7); c.fill(); }
    // calendar
    { const x = Math.max(88, man - 262), y = 52; c.save(); c.translate(x, y); c.rotate(-0.03); rr(c, -52, 0, 104, 128, 5); fs(c, "#fbf8ee", 3); c.fillStyle = "#e2463f"; c.fillRect(-50.5, 1.5, 101, 30); c.fillStyle = "#fff"; c.font = `24px ${G.FONT}`; c.textAlign = "center"; c.fillText("MONDAY", 0, 25); c.fillStyle = INK; c.font = `70px ${G.FONT}`; c.fillText("1", 0, 98); c.font = `bold 11px ${G.FONT2}`; c.fillStyle = "#7b849c"; c.fillText("again", 0, 118); c.fillStyle = "#c9ccd6"; c.beginPath(); c.arc(0, 2, 5, 0, 7); c.fill(); c.restore(); }
    // shelf with books, left
    { const x1 = Math.max(120, man - 178); for (const y of [262, 372]) { c.fillStyle = "#8a5a2c"; c.fillRect(0, y, x1, 12); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-4, y, x1 + 4, 12); let x = 10, i = 0; const cols = ["#e2463f", "#f2b84b", "#3fa7a0", "#7a5cc4", "#f08a4b", "#4b8fe0", "#d85a8a"]; while (x < x1 - 34) { const w = 15 + (i * 7) % 14, hh = 62 + (i * 13) % 26; c.save(); const tilt = i % 5 === 4 ? 0.16 : 0; c.translate(x + w / 2, y); c.rotate(tilt); rr(c, -w / 2, -hh, w, hh, 2); fs(c, cols[i % cols.length], 2.5); c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(-w / 2 + 3, -hh + 10, w - 6, 5); c.restore(); x += w + (tilt ? 9 : 2); i++; } } }
    // the desk
    g = c.createLinearGradient(0, 500, 0, H); g.addColorStop(0, "#e7ac57"); g.addColorStop(1, "#c88432"); c.fillStyle = g; c.fillRect(0, 500, W, H - 500); c.fillStyle = "#f4c477"; c.fillRect(0, 500, W, 6); c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, 500); c.lineTo(W, 500); c.stroke();
    c.strokeStyle = "rgba(140,80,20,.28)"; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 528 + i * 22; c.beginPath(); c.moveTo(-10, y); c.bezierCurveTo(W * 0.3, y + 9 - (i % 3) * 7, W * 0.6, y - 8 + (i % 2) * 9, W + 10, y + 3); c.stroke(); }
    c.save(); c.globalAlpha = 0.16; c.fillStyle = "#fff3c8"; poly(c, [[wx0 - 60, 506], [wx1 + 40, 506], [wx1 - 60, H], [wx0 - 330, H]]); c.fill(); c.restore();          // sun on the desk
    // desk lamp, far left
    { const x = Math.max(60, man - 250), y = 500; c.lineWidth = 9; c.strokeStyle = INK; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 26, y - 78); c.lineTo(x - 8, y - 132); c.stroke(); c.lineWidth = 4; c.strokeStyle = "#e2463f"; c.stroke(); c.beginPath(); c.ellipse(x, y + 2, 34, 9, 0, 0, 7); fs(c, "#e2463f", 3); c.save(); c.translate(x - 8, y - 132); c.rotate(-0.5); poly(c, [[-16, -8], [16, -8], [34, 26], [-34, 26]]); fs(c, "#e2463f", 3); c.beginPath(); c.ellipse(0, 26, 34, 7, 0, 0, 7); fs(c, "#fff3c0", 3); c.restore(); }
    // papers, envelopes, a pen
    for (const [x, y, r, col, w, h] of [[mx + 250, 590, 0.2, "#fbf8ee", 92, 62], [mx + 300, 630, -0.25, "#fff7d6", 80, 56], [mx + 215, 655, 0.08, "#cfe3f5", 96, 60], [mx - 320, 548, -0.12, "#fbf8ee", 84, 52]]) { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = "rgba(90,50,10,.22)"; c.fillRect(-w / 2 + 4, -h / 2 + 5, w, h); rr(c, -w / 2, -h / 2, w, h, 3); fs(c, col, 2.5); c.strokeStyle = "rgba(60,80,120,.45)"; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-w / 2 + 9, -h / 2 + 12 + i * 11); c.lineTo(w / 2 - 12 - (i % 2) * 16, -h / 2 + 12 + i * 11); c.stroke(); } c.restore(); }
    c.save(); c.translate(mx + 330, 560); c.rotate(-0.5); rr(c, -34, -4, 68, 8, 4); fs(c, "#2f4fb0", 2.5); c.restore();
  }
  function paintGear(c, W, mx) {   // the monitor, keyboard and mouse: a layer of their own, in front of the curtain
    c.lineJoin = "round"; c.lineCap = "round"; 
    c.fillStyle = "rgba(90,50,10,.25)"; c.beginPath(); c.ellipse(mx + 10, 566, 210, 16, 0, 0, 7); c.fill();
    poly(c, [[mx - 90, 520], [mx + 90, 520], [mx + 120, 562], [mx - 120, 562]]); fs(c, "#cfc6ad", 3.5); rr(c, mx - 56, 498, 112, 30, 6); fs(c, "#bdb399", 3.5);
    rr(c, mx - 250, 178, 500, 334, 26); fs(c, "#e9e1c9", 4); c.save(); rr(c, mx - 250, 178, 500, 334, 26); c.clip(); c.fillStyle = "#d6ccb0"; c.fillRect(mx - 250, 470, 500, 60); c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(mx - 250, 178, 500, 10); c.fillStyle = "rgba(120,100,60,.18)"; c.fillRect(mx - 250, 178, 16, 334); c.restore();
    rr(c, mx - 214, 211, 428, 308 - 44, 18); fs(c, "#bdb399", 3); rr(c, mx - 204, 221, 408, 288 - 44, 12); fs(c, "#0b1430", 3);
    c.fillStyle = "#7d7660"; c.font = `bold 13px ${G.FONT2}`; c.textAlign = "left"; c.fillText("WORKSTATION 85", mx - 210, 497); for (let i = 0; i < 3; i++) { rr(c, mx + 130 + i * 26, 484, 18, 12, 3); fs(c, "#bdb399", 2.5); }
    // sticky note on the monitor's edge
    c.save(); c.translate(mx - 232, 300); c.rotate(-0.08); c.fillStyle = "#ffe66b"; c.fillRect(-20, -22, 40, 44); c.lineWidth = 2; c.strokeStyle = INK; c.strokeRect(-20, -22, 40, 44); c.fillStyle = INK; c.font = `13px ${G.FONT}`; c.textAlign = "center"; c.fillText("GET", 0, -4); c.fillText("JOB", 0, 12); c.restore();
    // keyboard and mouse
    c.fillStyle = "rgba(90,50,10,.25)"; poly(c, [[mx - 178, 590], [mx + 186, 590], [mx + 208, 652], [mx - 196, 652]]); c.fill();
    poly(c, [[mx - 176, 578], [mx + 176, 578], [mx + 196, 640], [mx - 196, 640]]); fs(c, "#e9e1c9", 3.5); poly(c, [[mx - 196, 640], [mx + 196, 640], [mx + 196, 650], [mx - 196, 650]]); fs(c, "#bdb399", 3);
    for (let r = 0; r < 4; r++) { const y = 585 + r * 13, x0 = mx - 166 - r * 5, x1 = mx + 166 + r * 5, n = 15; for (let k = 0; k < n; k++) { if (r === 3 && k > 3 && k < 11) continue; const x = lerp(x0, x1, k / n), w = (x1 - x0) / n - 3; rr(c, x, y, w, 9, 2); c.fillStyle = (k + r) % 7 === 0 ? "#bdb399" : "#fbf6e6"; c.fill(); c.lineWidth = 1.5; c.strokeStyle = "#8f8468"; c.stroke(); } }
    rr(c, lerp(mx - 181, mx + 181, 4 / 15), 624, (362 / 15) * 7 - 3, 9, 2); c.fillStyle = "#fbf6e6"; c.fill(); c.lineWidth = 1.5; c.strokeStyle = "#8f8468"; c.stroke();
    c.lineWidth = 3; c.strokeStyle = "#4a4f63"; c.beginPath(); c.moveTo(mx + 240, 520); c.bezierCurveTo(mx + 250, 575, mx + 225, 570, mx + 236, 600); c.stroke(); c.beginPath(); c.ellipse(mx + 238, 616, 17, 25, 0.1, 0, 7); fs(c, "#f4eeda", 3); c.beginPath(); c.moveTo(mx + 224, 606); c.quadraticCurveTo(mx + 239, 612, mx + 254, 604); c.moveTo(mx + 239, 592); c.lineTo(mx + 239, 609); c.lineWidth = 2; c.stroke();
  }
  function paintTorso(c) {   // 380 x 480, the neck at (190, 40), the seat pivot at (190, 480)
    c.beginPath(); c.moveTo(150, 46); c.bezierCurveTo(90, 56, 46, 76, 30, 132); c.bezierCurveTo(14, 230, 26, 380, 40, 500); c.lineTo(340, 500); c.bezierCurveTo(354, 380, 366, 230, 350, 132); c.bezierCurveTo(334, 76, 290, 56, 230, 46); c.closePath(); fs(c, HOOD, 5);
    c.save(); c.clip(); c.fillStyle = HOOD_D; c.beginPath(); c.moveTo(0, 60); c.bezierCurveTo(70, 200, 60, 380, 90, 500); c.lineTo(0, 500); c.fill(); c.fillStyle = HOOD_L; c.beginPath(); c.moveTo(330, 90); c.bezierCurveTo(346, 220, 344, 380, 322, 500); c.lineTo(380, 500); c.lineTo(380, 60); c.fill();   // shade left, morning light on the right
    c.strokeStyle = "rgba(40,48,80,.4)"; c.lineWidth = 4; c.lineCap = "round"; for (const [x0, y0, x1, y1, x2, y2] of [[120, 250, 150, 300, 140, 380], [250, 240, 232, 320, 252, 400], [190, 200, 186, 300, 192, 420], [70, 170, 90, 190, 86, 230], [306, 168, 290, 196, 296, 232]]) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke(); } c.restore();
    // the hood lying on the back
    c.beginPath(); c.moveTo(96, 62); c.bezierCurveTo(110, 26, 270, 26, 284, 62); c.bezierCurveTo(300, 120, 240, 176, 190, 178); c.bezierCurveTo(140, 176, 80, 120, 96, 62); c.closePath(); fs(c, HOOD_L, 5); c.beginPath(); c.moveTo(126, 70); c.bezierCurveTo(140, 110, 240, 110, 254, 70); c.lineWidth = 4; c.strokeStyle = "rgba(40,48,80,.5)"; c.stroke(); c.beginPath(); c.moveTo(190, 110); c.lineTo(190, 170); c.stroke();
  }
  function paintHead(c) {   // 300 x 290, the neck joint at (150, 262). He looks to the right, away from us: we see hair, an ear, a cheek
    rr(c, 122, 196, 60, 80, 18); fs(c, G.shade(SKIN, -0.12), 4);                                             // neck
    c.beginPath(); c.ellipse(158, 150, 76, 82, 0, 0, 7); fs(c, SKIN, 4.5);                                    // skull
        const ear = () => { c.beginPath(); c.ellipse(204, 168, 14, 21, 0.2, 0, 7); fs(c, G.shade(SKIN, -0.06), 4); c.beginPath(); c.moveTo(200, 158); c.quadraticCurveTo(211, 166, 202, 178); c.lineWidth = 3; c.stroke(); };
    // hair: a dark mop with spikes that stand out to the back and up
    const spikes = [[214, 96], [262, 58], [222, 62], [250, 14], [196, 40], [198, -6], [158, 30], [138, -10], [120, 36], [78, 4], [88, 54], [28, 36], [62, 84], [4, 92], [50, 122], [0, 150], [52, 160], [14, 202], [70, 196], [58, 236], [104, 214], [116, 246], [150, 222], [176, 240], [200, 214], [218, 188], [222, 150], [234, 120]];
    c.beginPath(); spikes.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 12) : c.moveTo(p[0], p[1] + 12))); c.closePath(); fs(c, HAIR, 5, "#0a0e1e"); ear();
    c.strokeStyle = "#3a4a80"; c.lineWidth = 4; c.lineCap = "round"; for (const [x0, y0, x1, y1] of [[120, 70, 96, 40], [160, 66, 170, 30], [84, 110, 50, 96], [90, 150, 50, 150], [200, 92, 232, 60]]) { c.beginPath(); c.moveTo(x0, y0 + 12); c.lineTo(x1, y1 + 14); c.stroke(); }
  }
  function paintChair(c) {   // 380 x 230: the back of an office chair, in front of the man
    rr(c, 44, 14, 292, 260, 60); fs(c, "#22305a", 5); c.save(); rr(c, 44, 14, 292, 260, 60); c.clip(); c.fillStyle = "#2c3d70"; c.fillRect(30, 14, 320, 26); c.fillStyle = "rgba(0,0,20,.25)"; c.fillRect(30, 14, 54, 260); c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(60, 70 + i * 40); c.lineTo(320, 70 + i * 40); c.stroke(); } c.restore();
  }
  function paintMug(c) {   // 90 x 80, standing on (40, 72)
    c.beginPath(); c.ellipse(70, 44, 14, 17, 0, 0, 7); c.lineWidth = 13; c.strokeStyle = INK; c.stroke(); c.lineWidth = 7; c.strokeStyle = "#fbf8ee"; c.stroke();
    rr(c, 12, 16, 56, 56, 9); fs(c, "#fbf8ee", 3.5); c.fillStyle = "#3f6fd8"; c.fillRect(14, 34, 52, 12); c.beginPath(); c.ellipse(40, 18, 26, 7, 0, 0, 7); fs(c, "#5a3418", 3);
  }
  function paintCat(c) {   // 170 x 90: a cat asleep, a loaf with a head, lying on (85, 84)
    c.beginPath(); c.moveTo(18, 84); c.bezierCurveTo(6, 40, 60, 24, 100, 30); c.bezierCurveTo(150, 34, 160, 70, 150, 84); c.closePath(); fs(c, "#f0903c", 3.5);
    c.strokeStyle = "#c76a1e"; c.lineWidth = 5; c.lineCap = "round"; for (const x of [56, 78, 100]) { c.beginPath(); c.moveTo(x, 32); c.quadraticCurveTo(x + 5, 44, x + 1, 54); c.stroke(); }
    c.beginPath(); c.ellipse(132, 58, 27, 23, 0, 0, 7); fs(c, "#f0903c", 3.5); c.fillStyle = "#fff3e0"; c.beginPath(); c.ellipse(138, 66, 12, 8, 0, 0, 7); c.fill();
    c.lineWidth = 2.6; c.strokeStyle = INK; c.beginPath(); c.moveTo(120, 56); c.quadraticCurveTo(125, 60, 130, 56); c.moveTo(138, 56); c.quadraticCurveTo(143, 60, 148, 56); c.stroke(); c.fillStyle = "#e2607a"; c.beginPath(); c.arc(136, 64, 2.4, 0, 7); c.fill();
  }
  function paintCurtain(c, w, h) {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#7a5cc4"); g.addColorStop(0.5, "#9a7fe0"); g.addColorStop(1, "#6f52b4"); c.beginPath(); c.moveTo(4, 4); c.lineTo(w - 4, 4); c.lineTo(w - 10, h - 30); for (let i = 5; i >= 0; i--) c.quadraticCurveTo(4 + (w - 14) * (i + 0.5) / 6, h - 30 + (i % 2 ? 22 : -4), 4 + (w - 14) * i / 6, h - 24); c.closePath(); fs(c, g, 3.5);
    c.strokeStyle = "rgba(40,20,90,.35)"; c.lineWidth = 4; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(w * i / 5, 8); c.quadraticCurveTo(w * i / 5 + 7, h / 2, w * i / 5 - 3, h - 34); c.stroke(); } c.fillStyle = "#f1e7cf"; c.fillRect(0, 0, w, 9); c.lineWidth = 2.5; c.strokeStyle = INK; c.strokeRect(0, 0, w, 9);
  }
  function paintLeaf(c) { c.beginPath(); c.moveTo(12, 78); c.bezierCurveTo(-8, 44, 6, 10, 30, 2); c.bezierCurveTo(40, 30, 36, 60, 12, 78); c.closePath(); fs(c, "#58b368", 3); c.beginPath(); c.moveTo(13, 74); c.quadraticCurveTo(16, 40, 28, 10); c.lineWidth = 2; c.strokeStyle = "#2f7d45"; c.stroke(); }
  function paintWindowFrame(c, col) {   // 124 x 158: a little program window
    c.fillStyle = "rgba(0,10,40,.35)"; rr(c, 6, 8, 116, 150, 8); c.fill(); rr(c, 2, 2, 116, 150, 8); fs(c, "#0f1b3d", 3, "#eaf2ff"); c.save(); rr(c, 2, 2, 116, 150, 8); c.clip(); c.fillStyle = col; c.fillRect(2, 2, 116, 20); c.fillStyle = "rgba(255,255,255,.07)"; for (let y = 28; y < 152; y += 6) c.fillRect(2, y, 116, 2); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(2, 132, 116, 20); c.restore();
    c.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.9 - i * 0.25; c.beginPath(); c.arc(104 - i * 12, 12, 3.4, 0, 7); c.fill(); } c.globalAlpha = 1;
  }
  const GLY = "0123456789:85AMPM$%#OVERTIMEMEMO".split("");
  function paintRain(c, w, h) { c.clearRect(0, 0, w, h); c.font = "bold 22px monospace"; c.textAlign = "center"; for (let x = 12; x < w; x += 26) { let y = Math.random() * 300; const len = 5 + Math.floor(Math.random() * 9); for (let k = 0; k < len; k++) { c.fillStyle = k === len - 1 ? "#f0fff4" : `rgba(70,255,130,${(0.2 + 0.7 * k / len).toFixed(2)})`; c.fillText(G.pick(GLY), x, (y + k * 24) % h); } } }

  // ------------------------------------------------------------------ the cutscene
  G.Cutscenes.intro = {
    music: "intro", base: "#16233f", floorY: 585,
    build(c) {
      const W = c.W, mx = Math.round(W / 2 + 130), man = mx - 400, S = c.S = { t: 0, mx, man, W };
      const room = S.room = c.add.container(0, 0).setDepth(1), add = (o) => { room.add(o); return o; };
      add(c.add.image(0, 0, tex(c, "intro-room-" + W, W, H, (x) => paintRoom(x, W, mx))).setOrigin(0));
      const wx0 = mx + 205, wx1 = Math.min(W - 26, mx + 455);
      // plant on the sill: leaves that sway
      S.leaves = [[-26, -0.75, 0.8], [-10, -0.3, 1], [8, 0.2, 0.95], [22, 0.7, 0.8], [0, -0.05, 0.7]].map(([dx, rot, sc], i) => ({ o: add(c.add.image(wx1 - 62 + dx * 0.4, 348, tex(c, "intro-leaf", 44, 82, paintLeaf)).setOrigin(0.3, 0.96).setScale(sc).setRotation(rot)), rot, i }));
      add(c.add.image(wx1 - 62, 374, tex(c, "intro-pot", 64, 46, (x) => { poly(x, [[6, 6], [58, 6], [50, 44], [14, 44]]); fs(x, "#d9703a", 3); rr(x, 2, 2, 60, 12, 4); fs(x, "#e98a50", 3); })).setOrigin(0.5, 1));
      S.curtain = add(c.add.image(wx0 - 12, 22, tex(c, "intro-curtain", 96, 372, (x, w, h) => paintCurtain(x, w, h))).setOrigin(0.1, 0));
      S.shaft = add(c.add.image(wx0 - 30, 40, tex(c, "intro-shaft", 520, 640, (x) => { const g = x.createLinearGradient(520, 0, 0, 640); g.addColorStop(0, "rgba(255,240,190,.55)"); g.addColorStop(1, "rgba(255,240,190,0)"); x.fillStyle = g; poly(x, [[520, 0], [520, 250], [120, 640], [0, 640], [0, 520], [400, 30]]); x.fill(); })).setOrigin(1, 0).setBlendMode(Phaser.BlendModes.ADD));
      S.clock = add(c.add.graphics());
      add(c.add.image(0, 0, tex(c, "intro-gear-" + W, W, H, (x) => paintGear(x, W, mx))).setOrigin(0));
      // the cat sleeps on the warm monitor; its tail hangs down the side and its side goes up and down
      S.tail = add(c.add.graphics()); S.cat = add(c.add.image(mx + 150, 181, tex(c, "intro-cat", 170, 90, paintCat)).setOrigin(0.5, 0.93)); S.ear = add(c.add.graphics()); S.zz = add(c.add.text(0, 0, "z", { fontFamily: G.FONT, fontSize: "26px", color: "#ffffff", stroke: INK, strokeThickness: 5 }).setOrigin(0.5));
      // the picture on the monitor
      const scr = S.scr = add(c.add.container(mx - 200, 225)); S.sx = mx; S.sy = 225 + 120;
      scr.add(c.add.image(0, 0, tex(c, "intro-screen", 400, 240, (x) => { const g = x.createLinearGradient(0, 0, 0, 240); g.addColorStop(0, "#2f6df0"); g.addColorStop(1, "#1b3fb4"); x.fillStyle = g; x.fillRect(0, 0, 400, 240); x.fillStyle = "rgba(255,255,255,.05)"; for (let i = 0; i < 12; i++) x.fillRect(0, i * 20, 400, 1); })).setOrigin(0));
      S.line = c.add.text(18, 14, "", { fontFamily: "monospace", fontStyle: "bold", fontSize: "25px", color: "#ffffff" }); scr.add(S.line);
      S.status = c.add.text(18, 46, "", { fontFamily: "monospace", fontStyle: "bold", fontSize: "14px", color: "#bfe0ff" }).setAlpha(0); scr.add(S.status);
      S.wins = ["claude", "grok", "muse"].map((kind, i) => {
        const w = c.add.container(72 + i * 128, 154), col = G.BOTS[kind].color; scr.add(w); w.setScale(0);
        w.add(c.add.image(0, 0, tex(c, "intro-win-" + kind, 124, 158, (x) => paintWindowFrame(x, col))).setOrigin(60 / 124, 77 / 158));
        const bar = c.add.graphics(); w.add(bar); const eyes = [-6, 10].map((ex) => { const e = c.add.ellipse(ex, 16, 11, 13, 0xffffff, 1).setAlpha(0); w.add(e); return e; });
        const rig = c.actor(kind, { scale: 1.25, x: 0, y: 58, depth: 5 }); rig.shadowOn = false; rig.alpha = 0; rig.set({ sword: false }); w.add(rig.img); rig.play("calm");
        return { w, bar, eyes, rig, kind, i, x0: 72 + i * 128, y0: 154, k: 1, rot: 0, vy: 0, fall: false, load: 0 };
      });
      S.scan = c.add.tileSprite(0, 0, 400, 240, tex(c, "intro-scan", 4, 4, (x) => { x.fillStyle = "rgba(0,0,30,.5)"; x.fillRect(0, 0, 4, 1.5); })).setOrigin(0).setAlpha(0.35); scr.add(S.scan);
      S.flashScr = c.add.rectangle(200, 120, 400, 240, 0xffffff, 1).setAlpha(0); scr.add(S.flashScr);
      scr.add(c.add.image(0, 0, tex(c, "intro-glare", 400, 240, (x) => { x.fillStyle = "rgba(255,255,255,.10)"; poly(x, [[0, 0], [150, 0], [40, 240], [0, 240]]); x.fill(); x.fillStyle = "rgba(255,255,255,.06)"; poly(x, [[190, 0], [230, 0], [120, 240], [80, 240]]); x.fill(); })).setOrigin(0));
      S.glow = add(c.add.image(mx, 345, tex(c, "intro-glow", 256, 256, (x) => { const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, "rgba(110,170,255,.55)"); g.addColorStop(1, "rgba(110,170,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); })).setScale(3.4, 2.6).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.4));
      // the man: arms (drawn live) under the body, then body, head, chair; the mug and its steam
      S.arms = add(c.add.graphics()); S.mug = add(c.add.image(0, 0, tex(c, "intro-mug", 90, 80, paintMug)).setOrigin(40 / 90, 72 / 80));
      S.hands = add(c.add.graphics());
      S.torso = add(c.add.image(man, 772, tex(c, "intro-torso", 380, 504, paintTorso)).setOrigin(0.5, 1));
      S.head = add(c.add.image(man, 300, tex(c, "intro-head", 300, 290, paintHead)).setOrigin(0.5, 262 / 290));
      S.chair = add(c.add.image(man, 742, tex(c, "intro-chair", 380, 280, paintChair)).setOrigin(0.5, 1));
      S.steam = add(c.add.graphics()); S.dust = add(c.add.graphics().setBlendMode(Phaser.BlendModes.ADD));
      S.motes = Array.from({ length: 16 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 1.5 + Math.random() * 2.5, p: Math.random() * 9 }));
      // pose of the man: where each thing wants to be, and where it is
      S.mugHome = [mx - 186, 704]; S.keyR = [mx - 44, 606]; S.keyL = [mx - 122, 612];
      S.p = { lean: 0, tilt: 0, rx: S.keyR[0], ry: S.keyR[1], lx: S.keyL[0], ly: S.keyL[1] }; S.want = Object.assign({}, S.p); S.rate = 9; S.typing = true; S.held = false; S.mugX = S.mugHome[0]; S.mugY = S.mugHome[1]; S.tap = [0, 0]; S.tapT = 0; S.sway = 0; S.swayV = 0;
      // what the dive needs, in front of the room: light, falling letters, lines of speed, the roof
      S.rain = [0, 1].map((i) => c.add.tileSprite(W / 2, H / 2, W, H, tex(c, "intro-rain", 512, 512, (x, w, h) => paintRain(x, w, h))).setDepth(61 + i).setAlpha(0).setTileScale(1 + i * 0.9).setBlendMode(Phaser.BlendModes.ADD));
      S.light = c.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x8fc4ff, 1).setDepth(60).setAlpha(0);
      S.roofC = c.add.container(0, 0).setDepth(63).setAlpha(0); S.roofBg = null; if (G.Backdrops.roof) { try { S.roofBg = G.Backdrops.roof(c, S.roofC); if (S.roofBg) S.roofBg.thunder = false; } catch (e) { S.roofBg = null; } }
      S.speed = c.add.graphics().setDepth(64); S.lines = Array.from({ length: 64 }, (_, i) => ({ a: Math.random() * TAU, r: Math.random(), v: 0.6 + Math.random() * 1.2, g: i % 3 !== 0 }));
      S.dive = 0; S.diving = false; S.zoom = 1; S.cap = Kit.caption(c, { y: 664 }); S.count = 0; S.counting = false; S.cursor = true; S.text = ""; S.work = false;
    },
    destroy(c) { if (c.S && c.S.cap) c.S.cap.destroy(); c.S = null; },
    /* a point of the room on the screen (the room creeps closer, and at the end it dives into the monitor) */
    update(c, dt) {
      const S = c.S; if (!S) return; S.t += dt; const t = S.t, W = S.W, mx = S.mx, p = S.p, w = S.want;
      // ---- the camera: a slow creep, then the dive
      const d = S.dive, creep = 1 + 0.045 * E.io(ramp(t, 0, 15)), zEnd = (W / 400) * 1.9, z = d > 0 ? creep * Math.exp(Math.log(zEnd / creep) * E.in3(ramp(d, 0, 0.72))) : creep, fx = lerp(W * 0.52, S.sx, Math.min(1, 0.3 + d * 3)), fy = lerp(380, S.sy, Math.min(1, 0.3 + d * 3)), u = E.io(ramp(d, 0, 0.6)), tx = lerp(fx, W / 2, u), ty = lerp(fy, H / 2, u);
      S.zoom = z; S.room.setScale(z).setPosition(tx - fx * z, ty - fy * z);
      // ---- the room lives
      S.curtain.setScale(1 + Math.sin(t * 1.1) * 0.035, 1).setRotation(Math.sin(t * 0.9 + 1) * 0.012); S.shaft.setAlpha(0.62 + Math.sin(t * 0.7) * 0.1 + Math.sin(t * 1.1) * 0.05);
      for (const l of S.leaves) l.o.setRotation(l.rot + Math.sin(t * 1.3 + l.i * 1.7) * 0.07 + Math.sin(t * 2.9 + l.i) * 0.02);
      { const g = S.clock, cx = mx - 95, cy = 98, sec = Math.floor(t) + E.back(Math.min(1, (t % 1) * 7)), a1 = (sec / 60) * TAU, a2 = (0 + (t / 3600)) * TAU, a3 = (8 / 12) * TAU + t * 0.0003; g.clear(); g.lineStyle(6, 0x17203a, 1); g.lineBetween(cx, cy, cx + Math.sin(a3) * 26, cy - Math.cos(a3) * 26); g.lineStyle(4.5, 0x17203a, 1); g.lineBetween(cx, cy, cx + Math.sin(a2) * 38, cy - Math.cos(a2) * 38); g.lineStyle(2, 0xe2463f, 1); g.lineBetween(cx - Math.sin(a1) * 8, cy + Math.cos(a1) * 8, cx + Math.sin(a1) * 42, cy - Math.cos(a1) * 42); g.fillStyle(0x17203a, 1); g.fillCircle(cx, cy, 5); }
      { const br = Math.sin(t * 1.7), cx = mx + 150, g = S.tail, sw = Math.sin(t * 2.1) * 0.5 + Math.sin(t * 0.7) * 0.3; S.cat.setScale(1 + br * 0.012, 1 + br * 0.035); g.clear(); const pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push([cx - 62 - k * 16 + Math.sin(k * 2.2 + t * 2.1) * sw * 22 * k, 168 + k * 86 - Math.abs(sw) * 8 * k]); } Kit.limb(g, pts, 11, 0xf0903c, 0x17203a, 3);
        const e = S.ear, tw = Math.max(0, Math.sin(t * 0.9 + 2) - 0.93) * 60; e.clear(); for (const ex of [cx + 32, cx + 58]) { e.fillStyle(0x17203a, 1); e.fillTriangle(ex - 12, 124 - br, ex + 12, 124 - br, ex + (ex > cx + 40 ? 6 : -4) + tw, 98 - br - tw * 0.4); e.fillStyle(0xf0903c, 1); e.fillTriangle(ex - 8, 124 - br, ex + 8, 124 - br, ex + (ex > cx + 40 ? 5 : -3) + tw, 105 - br - tw * 0.4); }
        const zk = (t * 0.45) % 1; S.zz.setPosition(cx + 76 + zk * 26 + Math.sin(zk * 9) * 5, 112 - zk * 54).setAlpha(Math.sin(zk * Math.PI) * 0.9).setScale(0.6 + zk * 0.7); }
      { const g = S.dust; g.clear(); for (const m of S.motes) { m.y += dt * 0.012 * m.s; m.x -= dt * 0.006; if (m.y > 1) m.y -= 1; if (m.x < 0) m.x += 1; const x = mx + 150 - (1 - m.x) * 420 + m.y * -160 + Math.sin(t * 0.6 + m.p) * 14, y = 90 + m.y * 470; g.fillStyle(0xfff2c4, 0.25 + 0.3 * Math.sin(t * 1.4 + m.p) ** 2); g.fillCircle(x, y, m.s); } }
      // ---- the picture on the monitor
      S.scan.tilePositionY -= dt * 14; S.cursor = (t * 2.2) % 1 < 0.55; S.line.setText(S.text + (S.cursor ? "_" : " ")); S.flashScr.setAlpha(G.approach(S.flashScr.alpha, 0, 7, dt)); S.glow.setAlpha(0.36 + Math.sin(t * 3.1) * 0.03 + S.flashScr.alpha * 0.4);
      if (S.counting) { S.count += dt * (S.work ? 23 : 0); S.status.setText(S.statusText ? S.statusText : "> 3 BOTS WORKING   JOBS FOUND: " + String(Math.floor(S.count)).padStart(3, "0")); }
      for (const o of S.wins) {
        o.w.setRotation(o.rot + (o.shake || 0) * Math.sin(t * 60 + o.i)); o.shake = G.approach(o.shake || 0, 0, 6, dt);
        const g = o.bar; g.clear(); if (o.load > 0 && o.load < 1.3) { const a = 1 - ramp(o.load, 1, 1.3); g.lineStyle(2, 0xffffff, a); g.strokeRect(-40, 44, 80, 9); g.fillStyle(0xffffff, a); g.fillRect(-38, 46, 76 * Math.min(1, o.load), 5); }
        o.rig.img.setScale(o.k); o.rig.x = o.rx || 0;
        if (S.work && o.rig.alpha > 0.9 && Math.random() < dt * 5) { const k = Math.random(); o.shake = Math.max(o.shake, 0.004); if (k < 0.4) G.Sfx.play("tick", 0.25); }
      }
      // ---- the man
      for (const k in p) p[k] = G.approach(p[k], w[k], k === "lean" || k === "tilt" ? 5.5 : S.rate, dt);
      const br = Math.sin(t * 1.9), lean = p.lean + Math.sin(t * 0.8) * 0.006; S.swayV += ((lean - S.sway) * 60 - S.swayV * 7) * dt; S.sway += S.swayV * dt;       // the head follows the body a little late
      const man = S.man, py = 772, ca = Math.cos(lean), sa = Math.sin(lean), at = (lx, ly) => [man + lx * ca - ly * sa, py + lx * sa + ly * ca];
      S.torso.setRotation(lean).setScale(1 + br * 0.006, 1 + br * 0.012); const neck = at(0, -452 * (1 + br * 0.012)); S.head.setPosition(neck[0], neck[1] + 18).setRotation(lean * 0.6 + p.tilt + (S.sway - lean) * 1.6 + Math.sin(t * 0.63) * 0.012);
      // typing: the hands hop over the keys, each finger with its own little beat
      let rx = p.rx, ry = p.ry, lx = p.lx, ly = p.ly; const typ = S.typing ? 1 : 0; S.typeK = G.approach(S.typeK || 0, typ, 10, dt);
      if (typ) { S.tapT -= dt; if (S.tapT <= 0) { S.tapT = 0.07 + Math.random() * 0.09; const hand = Math.random() < 0.5 ? 0 : 1; S.tap[hand] = 1; S.tapX = (Math.random() - 0.5) * 50; if (Math.random() < 0.7) G.Sfx.play("tick", 0.35, 0.8 + Math.random() * 0.3); } }
      S.tap[0] = G.approach(S.tap[0], 0, 16, dt); S.tap[1] = G.approach(S.tap[1], 0, 16, dt); S.wx = G.approach(S.wx || 0, S.tapX || 0, 8, dt);
      rx += S.typeK * (S.wx * 0.8 + Math.sin(t * 2.3) * 14); ry += S.typeK * (-7 + S.tap[0] * 9); lx += S.typeK * (-S.wx * 0.5 + Math.sin(t * 1.9 + 2) * 12); ly += S.typeK * (-7 + S.tap[1] * 9);
      const g = S.arms, sh = at(128, -372), el = Kit.elbow(sh[0], sh[1], rx, ry, 168, 176, 1); g.clear();
      const l0 = at(120, -205); Kit.limb(g, [l0, [lx - 20, ly + 14]], 46, 0x70768a); Kit.limb(g, [sh, el, [rx - 12, ry + 6]], 50, 0x8d93a6);
      // cuffs and hands
      const hg = S.hands; hg.clear(); for (const [hx, hy, tapv, ph] of [[lx, ly, S.tap[1], 0], [rx, ry, S.tap[0], 2]]) { hg.fillStyle(0x17203a, 1); hg.fillCircle(hx, hy, 21.5); for (let f = 0; f < 4; f++) { const fy = hy - 17 - (S.held && ph ? -6 : 0) + Math.max(0, Math.sin(t * 17 + f * 1.9 + ph)) * 5 * S.typeK * (0.4 + tapv), fx2 = hx - 4 + f * 8; hg.fillCircle(fx2, fy, 8.5); } hg.fillStyle(0xf3c9a0, 1); hg.fillCircle(hx, hy, 18); for (let f = 0; f < 4; f++) { const fy = hy - 17 - (S.held && ph ? -6 : 0) + Math.max(0, Math.sin(t * 17 + f * 1.9 + ph)) * 5 * S.typeK * (0.4 + tapv), fx2 = hx - 4 + f * 8; hg.fillCircle(fx2, fy, 5.5); } }
      // the mug rides in the hand when held; steam curls up from it wherever it is
      if (S.held) { S.mugX = rx + 6; S.mugY = ry + 36; } S.mug.setPosition(S.mugX, S.mugY).setRotation(S.held ? p.tilt * -2.2 : 0);
      { const sg = S.steam; sg.clear(); for (let i = 0; i < 6; i++) { const a = (t / 2.4 + i / 6) % 1, x = S.mugX + Math.sin(a * 6 + i * 2.1 + t * 0.5) * (5 + a * 14), y = S.mugY - 62 - a * 86; sg.fillStyle(0xffffff, 0.34 * Math.sin(a * Math.PI) * (1 - a * 0.4)); sg.fillCircle(x, y, 5 + a * 13); } }
      // ---- the dive
      if (S.cap) S.cap.update(dt);
      const sp = S.speed; sp.clear();
      if (d > 0) {
        const a = ramp(d, 0.08, 0.45) * (1 - ramp(d, 0.86, 1)); S.rain[0].setAlpha(a * 0.55); S.rain[1].setAlpha(a * 0.4); S.rain[0].tilePositionY -= dt * 900; S.rain[1].tilePositionY -= dt * 1500; S.rain[1].tilePositionX += dt * 60;
        S.light.setAlpha(ramp(d, 0.3, 0.62) * 0.9 * (1 - ramp(d, 0.66, 0.9)));
        const R = Math.hypot(W, H) * 0.6; for (const l of S.lines) { l.r += dt * l.v * (0.6 + d * 2.6); if (l.r > 1) { l.r -= 1; l.a = Math.random() * TAU; } const r0 = 60 + l.r * l.r * R, r1 = r0 + 30 + l.r * 240 * (0.4 + d), cs = Math.cos(l.a), sn = Math.sin(l.a); sp.lineStyle(1.5 + l.r * 4, l.g ? 0x7dffa0 : 0xffffff, a * (0.25 + l.r * 0.6)); sp.lineBetween(W / 2 + cs * r0, H / 2 + sn * r0, W / 2 + cs * r1, H / 2 + sn * r1); }
        const ra = ramp(d, 0.6, 0.84), rz = lerp(1.9, 1, E.out3(ramp(d, 0.58, 1))); S.roofC.setAlpha(ra).setScale(rz).setPosition(W / 2 * (1 - rz), H * 0.42 * (1 - rz)); if (S.roofBg && ra > 0) S.roofBg.update(dt);
      }
    },
    *run(c) {
      const S = c.S, W = c.W, mx = S.mx, w = S.want, at = (who) => ({ get x() { return S.room.x + (S.scr.x + who.w.x) * S.zoom; }, get y() { return S.room.y + (S.scr.y + who.w.y - 60) * S.zoom; } });
      // he types what he wants
      yield 0.7; for (const ch of "FIND ME A JOB") { S.text += ch; yield ch === " " ? 0.13 : 0.085; } yield 0.35;
      // ...and hits ENTER: the hand goes up first, then comes down hard
      S.typing = false; S.rate = 13; w.rx = mx + 96; w.ry = 548; w.lean = 0.015; yield 0.3; S.rate = 30; w.ry = 618; w.rx = mx + 126; w.lean = 0.035; yield 0.09; G.Sfx.play("select"); G.Sfx.play("thud", 0.25); S.flashScr.setAlpha(0.85); S.text = "> FIND ME A JOB"; c.shake(0.003, 120);
      yield 0.25; S.rate = 6; w.rx = S.keyR[0] + 30; w.ry = S.keyR[1]; w.lean = 0; S.counting = true; S.statusText = "> WAKING 3 BOTS..."; c.tweens.add({ targets: S.status, alpha: 1, duration: 300 });
      // the three bots wake up, one window after another
      const words = ["ONLINE.", "YO.", "READY!"];
      for (const o of S.wins) {
        G.Sfx.play("pop", 1, 0.8 + o.i * 0.15); for (let t = 0; t < 0.3; t += G.dt) { o.w.setScale(E.back(Math.min(1, t / 0.3))); yield; } o.w.setScale(1);
        for (let t = 0; t < 0.4; t += G.dt) { o.load = t / 0.4; yield; } o.load = 1;
        for (let k = 0; k < 2; k++) { for (let t = 0; t < 0.11; t += G.dt) { for (const e of o.eyes) e.setAlpha(E.out(t / 0.11)).setScale(1, 0.2 + 0.8 * E.out(t / 0.11)); o.load = 1 + t; yield; } if (k === 0) { G.Sfx.play("tick", 0.8, 1.6); for (let t = 0; t < 0.08; t += G.dt) { for (const e of o.eyes) e.setScale(1, 1 - 0.85 * (t / 0.08)); yield; } } }
        G.Sfx.play("bot", o.i); o.rig.play("land", { restart: true, next: "calm" }); o.load = 1.31; for (let t = 0; t < 0.22; t += G.dt) { const u = t / 0.22; o.rig.alpha = u; for (const e of o.eyes) e.setAlpha(1 - u); yield; } o.rig.alpha = 1; for (const e of o.eyes) e.setAlpha(0);
        o.rig.set({ sword: false, face: "happy" }); c.say(at(o), words[o.i], 1.0); yield 0.62; o.rig.set({ sword: false });
      }
      // to work. He leans back and has his coffee
      S.statusText = ""; S.work = true; for (const o of S.wins) { o.rig.play("run"); o.rig.set({ sword: false, face: "calm" }); }
      yield 0.25; S.cap.show("8:00 AM. HE PUT HIS BOTS TO WORK.");
      S.rate = 7; w.rx = S.mugHome[0] + 2; w.ry = S.mugHome[1] - 40; w.lx = S.keyL[0] - 30; w.ly = S.keyL[1] + 26; w.lean = 0.03; yield 0.45; S.held = true; G.Sfx.play("tick", 0.6, 0.5);
      w.lean = -0.115; w.rx = S.man + 172; w.ry = 520; yield 0.55; G.Sfx.play("paper");                     // the chair creaks
      w.rx = S.man + 124; w.ry = 318; w.tilt = -0.16; S.rate = 5; yield 1.25; w.tilt = -0.05; w.ry = 392; w.rx = S.man + 168; yield 0.9;
      // they had other plans
      S.cap.show("THEY HAD OTHER PLANS."); S.work = false; S.statusText = "> ERROR: BOTS NOT RESPONDING";
      for (const o of S.wins) { o.rig.play("idle"); o.rig.set({ sword: false, face: "oh", lookX: o.i === 0 ? 1 : o.i === 2 ? -1 : 0 }); yield 0.16; }
      yield 0.5; for (const o of S.wins) { o.rig.set({ face: "mad", swordGlow: 1 }); o.rig.play("parry", { restart: true, next: "idle" }); G.Sfx.play("shing", 0.5 + o.i * 0.1); o.shake = 0.05; yield 0.2; }
      yield 0.35; for (const o of S.wins) o.rig.set({ face: "mad" });
      w.tilt = -0.2; w.ry = 322; w.rx = S.man + 124;                                                         // another sip: he sees nothing
      // each cuts at its own window
      for (const o of S.wins) { o.rig.play(o.i === 1 ? "slashbig" : "a1", { restart: true, next: "idle" }); G.Sfx.play("swoosh", 0.7); yield 0.12; G.Sfx.play("clang", 0.5, 1 + o.i * 0.2); S.flashScr.setAlpha(0.5); o.shake = 0.12; yield 0.1; }
      yield 0.2; S.statusText = "> BOTS HAVE LEFT THE CHAT";
      // they jump into the picture and we go after them
      S.cap.show(""); S.diving = true; G.Sfx.play("whoosh", 1); G.Sfx.play("special");
      const D = 3.3; for (let t = 0; t < D; t += G.dt) {
        S.dive = t / D;
        for (const o of S.wins) { const u = ramp(t, 0.05 + o.i * 0.09, 0.75 + o.i * 0.09); if (u > 0 && !o.jumped) { o.jumped = true; o.rig.play("jump"); G.Sfx.play("jump"); } const e = E.io(u); o.rx = lerp(0, (200 - o.x0) * 0.9, e); o.rig.y = 58 - Math.sin(u * Math.PI) * 70 - e * 36; o.k = lerp(1, 0.12, E.in(u)); o.rig.alpha = 1 - ramp(u, 0.75, 1); }
        if (t > 2.0 && !S.thun) { S.thun = true; G.Sfx.play("boom", 0.35); c.flash(0xc4d0ff, 0.35, 300); }
        yield;
      }
      S.dive = 1; yield 0.25;
    },
  };
  G.Flow.register({ id: "intro", order: 0, name: "8:00 AM", steps: [{ scene: "Cutscene", data: { name: "intro" }, checkpoint: false, label: "opening" }] });
})(window.G);
