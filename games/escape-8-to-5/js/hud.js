/* HUD of a fight: portrait and slanted life bar top left, the enemy's bar top right, combo counter, the special button
   bottom right that fills like a glass, the two small glasses beside it (sword volley, rage), pause button, and (in a team fight) the three portraits and the triple button.
   Also banners and the small how-to tips. Everything sits on its own camera-fixed layer (depth 60+). */
(function (G) {
  "use strict";
  const D = 60, PAD = 22;
  G.HUD = class {
    constructor(f) {
      const sc = this.scene = f; this.f = f; const W = this.W = sc.scale.width, H = G.H;
      this.g = sc.add.graphics().setDepth(D).setScrollFactor(0);
      this.hpShown = 1; this.hpLag = 1; this.eShown = 1; this.eLag = 1; this.meterShown = 0; this.comboPop = 0; this.comboShown = 0; this.t = 0; this.readyPulse = 0;
      const text = (x, y, s, size, color = "#fff", ox = 0) => sc.add.text(x, y, s, { fontFamily: G.FONT, fontSize: size + "px", color, stroke: G.INK, strokeThickness: Math.max(4, size / 6) }).setOrigin(ox, 0.5).setDepth(D + 2).setScrollFactor(0);
      this.portraits = {}; for (const p of f.team) this.portraits[p.kind] = this.makePortrait(p.kind);
      this.face = sc.add.image(PAD + 44, 54, this.portraits[f.player.kind]).setDepth(D + 1).setScrollFactor(0);
      this.name = text(PAD + 96, 84, f.player.B.name, 22);
      this.eName = text(W - PAD - 12, 84, "", 22, "#fff", 1);
      this.combo = text(PAD + 8, 250, "", 76, "#ffe27a"); this.comboSub = text(PAD + 12, 302, "HITS!", 30, "#fff"); this.combo.setVisible(false); this.comboSub.setVisible(false);
      // on a computer the four moves are a row of keyboard keys instead of round touch buttons
      this.desk = !!f.sys.game.device.os.desktop;
      // special button
      this.sx = W - 104; this.sy = H - 108; this.sr = 62;
      this.sBtn = sc.add.circle(this.sx, this.sy, this.sr + 10, 0, 0.001).setDepth(D + 3).setScrollFactor(0).setInteractive({ useHandCursor: true }); this.sBtn.on("pointerdown", () => f.doSpecial());
      this.sLabel = text(this.sx, this.sy + 4, "SPECIAL", 20, "#fff", 0.5); this.sKey = sc.add.text(this.sx, this.sy + this.sr + 14, "", { fontFamily: G.FONT2, fontSize: "14px", color: "#cfd6ff" }).setOrigin(0.5).setDepth(D + 2).setScrollFactor(0);
      // the two small charged moves, on an arc around the special button: sword volley (up-left of it) and rage (above it)
      this.moves = [{ id: "volley", label: "VOLLEY", key: "U", x: this.sx - 124, y: this.sy - 80, go: () => f.doVolley() }, { id: "rage", label: "RAGE", key: "Y", x: this.sx - 6, y: this.sy - 142, go: () => f.doRage() }];
      for (const m of this.moves) { m.r = 42; m.shown = 0; m.pulse = 0; m.secs = -1; m.btn = sc.add.circle(m.x, m.y, m.r + 8, 0, 0.001).setDepth(D + 3).setScrollFactor(0).setInteractive({ useHandCursor: true }); m.btn.on("pointerdown", m.go); m.t = text(m.x, m.y + 2, m.label, m.id === "rage" ? 23 : 19, "#fff", 0.5); m.k = sc.add.text(m.x - m.r - 12, m.y - m.r + 2, "", { fontFamily: G.FONT2, fontSize: "14px", color: "#cfd6ff" }).setOrigin(0.5).setDepth(D + 2).setScrollFactor(0); }
      // pause
      this.pBtn = sc.add.rectangle(W / 2, 40, 64, 56, 0, 0.001).setDepth(D + 3).setScrollFactor(0).setInteractive({ useHandCursor: true }); this.pBtn.on("pointerdown", () => f.togglePause());
      // team
      this.teamBtns = [];
      if (f.team.length > 1) {
        f.team.forEach((p, i) => { const x = PAD + 50 + i * 104, y = H - 76, im = sc.add.image(x, y, this.portraits[p.kind]).setDepth(D + 1).setScrollFactor(0).setInteractive({ useHandCursor: true }); im.on("pointerdown", () => f.swap(i)); const k = sc.add.text(x, y + 52, String(i + 1), { fontFamily: G.FONT2, fontSize: "14px", color: "#cfd6ff" }).setOrigin(0.5).setDepth(D + 2).setScrollFactor(0); this.teamBtns.push({ im, k, p, x, y }); });
        this.tx = this.sx - 150; this.ty = this.sy + 24;
        this.tBtn = sc.add.circle(this.tx, this.ty, 56, 0, 0.001).setDepth(D + 3).setScrollFactor(0).setInteractive({ useHandCursor: true }); this.tBtn.on("pointerdown", () => f.doTriple());
        this.tLabel = text(this.tx, this.ty + 2, "TRIPLE", 20, "#fff", 0.5);
      }
      if (this.desk) this.makeDesk(text);
      this.bannerT = text(W / 2, 250, "", 96, "#fff", 0.5).setDepth(D + 6).setVisible(false); this.bannerS = text(W / 2, 330, "", 34, "#ffe27a", 0.5).setDepth(D + 6).setVisible(false);
      this.tipBox = sc.add.graphics().setDepth(D + 4).setScrollFactor(0); this.tipT = sc.add.text(W / 2, H - 70, "", { fontFamily: G.FONT, fontSize: "34px", color: "#fff", stroke: G.INK, strokeThickness: 6, align: "center" }).setOrigin(0.5).setDepth(D + 5).setScrollFactor(0).setVisible(false);
      this.tipIcon = sc.add.graphics().setDepth(D + 5).setScrollFactor(0); this.tip = null;
      this.bossMarks = [];
    }
    makePortrait(kind) { const key = "hud-face-" + kind; if (!this.scene.textures.exists(key)) { const t = this.scene.textures.createCanvas(key, 88, 88); G.Art.portrait(t.context, kind, 88); t.refresh(); } return key; }
    setEnemy(name, marks) { this.eName.setText(name || ""); this.bossMarks = marks || []; this.eShown = 1; this.eLag = 1; }
    /* big words in the middle: hud.banner("FIGHT!", "sub line", seconds) */
    banner(title, sub = "", life = 1.4, color = "#fff") { this.bannerT.setText(title).setColor(color).setVisible(true).setScale(2.2).setAlpha(0); this.bannerS.setText(sub).setVisible(!!sub).setAlpha(0); this.bannerLife = life; this.bannerAge = 0; }
    /* a how-to line at the bottom with a small moving icon. icon: tap | up | side | hold | button | keys | none. hud.showTip(null) hides it */
    showTip(textTouch, textKeys, icon) { if (!textTouch) { this.tip = null; this.tipT.setVisible(false); this.tipBox.clear(); this.tipIcon.clear(); return; } this.tip = { touch: textTouch, keys: textKeys || textTouch, icon: icon || "none", age: 0 }; }
    bar(g, x, y, w, h, frac, lag, colors, flip) {
      const sk = h * 0.55, poly = (x0, x1, col, a = 1) => { if (x1 - x0 < 1) return; g.fillStyle(col, a); g.beginPath(); if (!flip) { g.moveTo(x0 + sk, y); g.lineTo(x1 + sk, y); g.lineTo(x1, y + h); g.lineTo(x0, y + h); } else { g.moveTo(x0, y); g.lineTo(x1, y); g.lineTo(x1 + sk, y + h); g.lineTo(x0 + sk, y + h); } g.closePath(); g.fillPath(); };
      poly(x - 4, x + w + 4, 0x0a0d24, 0.85); g.fillStyle(0x0a0d24, 0.85);
      if (!flip) { poly(x, x + w * lag, 0xffffff, 0.9); poly(x, x + w * frac, colors[0]); poly(x, x + w * frac, colors[1], 0.0); g.fillStyle(0xffffff, 0.22); g.fillRect(x + sk, y + 2, Math.max(0, w * frac - sk), h * 0.28); }
      else { poly(x + w * (1 - lag), x + w, 0xffffff, 0.9); poly(x + w * (1 - frac), x + w, colors[0]); g.fillStyle(0xffffff, 0.22); g.fillRect(x + w * (1 - frac) + sk, y + 2, Math.max(0, w * frac - sk), h * 0.28); }
      g.lineStyle(3, 0xffffff, 1); g.beginPath(); if (!flip) { g.moveTo(x - 4 + sk, y - 2); g.lineTo(x + w + 4 + sk, y - 2); g.lineTo(x + w + 4, y + h + 2); g.lineTo(x - 4, y + h + 2); } else { g.moveTo(x - 4, y - 2); g.lineTo(x + w + 4, y - 2); g.lineTo(x + w + 4 + sk, y + h + 2); g.lineTo(x - 4 + sk, y + h + 2); } g.closePath(); g.strokePath();
    }
    update(dt) {
      const f = this.f, p = f.player, g = this.g, W = this.W; this.t += dt; g.clear();
      const barW = Math.min(400, W * 0.3);
      // player
      const hp = G.clamp(p.hp / p.hpMax, 0, 1); this.hpShown = G.approach(this.hpShown, hp, 14, dt); this.hpLag = this.hpLag > hp ? Math.max(hp, this.hpLag - dt * 0.35) : hp;
      this.bar(g, PAD + 92, 30, barW, 26, this.hpShown, this.hpLag, [hp < 0.3 ? 0xff4b4b : 0xffc531], false);
      this.face.setTexture(this.portraits[p.kind]); this.name.setText(p.B.name);
      const m = G.clamp(p.meter / 100, 0, 1); this.meterShown = G.approach(this.meterShown, m, 10, dt);
      g.fillStyle(0x0a0d24, 0.8); g.fillRect(PAD + 190, 76, barW * 0.55, 12); g.fillStyle(m >= 1 ? 0x7dfcff : 0x38a8ff, 1); g.fillRect(PAD + 192, 78, (barW * 0.55 - 4) * this.meterShown, 8);
      // enemy
      const e = f.barEnemy; if (e) { const eh = G.clamp(e.hp / e.hpMax, 0, 1); this.eShown = G.approach(this.eShown, eh, 14, dt); this.eLag = this.eLag > eh ? Math.max(eh, this.eLag - dt * 0.3) : eh; const ex = W - PAD - 12 - barW - 14; this.bar(g, ex, 30, barW, 26, this.eShown, this.eLag, [0xff5a7a], true); for (const mk of this.bossMarks) { const x = ex + barW * (1 - mk); g.lineStyle(3, 0xffffff, 0.9); g.beginPath(); g.moveTo(x + 4, 28); g.lineTo(x + 12, 58); g.strokePath(); } this.eName.setVisible(true); } else this.eName.setVisible(false);
      // combo
      if (f.combo >= 2) { if (f.combo !== this.comboShown) { this.comboShown = f.combo; this.comboPop = 1; } this.comboPop = Math.max(0, this.comboPop - dt * 5); const s = 1 + this.comboPop * 0.45 + Math.min(0.5, f.combo * 0.012); this.combo.setText(String(f.combo)).setVisible(true).setScale(s).setColor(f.combo >= 20 ? "#ff6a4b" : f.combo >= 10 ? "#ffa23a" : "#ffe27a"); this.comboSub.setVisible(true).setX(PAD + 16 + this.combo.displayWidth); }
      else { this.combo.setVisible(false); this.comboSub.setVisible(false); this.comboShown = 0; }
      if (this.desk) this.drawDesk(g, dt, p, m); else {
      // special button: a glass that fills
      const full = m >= 1, sx = this.sx, sy = this.sy, r = this.sr; this.readyPulse = full ? this.readyPulse + dt : 0;
      const botCol = Phaser.Display.Color.HexStringToColor(p.B.color).color;
      this.glass(g, sx, sy, r, 6, this.meterShown, m > 0, full ? botCol : 0x38a8ff, 4);
      g.lineStyle(full ? 6 : 4, 0xffffff, full ? 1 : 0.6); g.strokeCircle(sx, sy, r + 2);
      if (full) { const k = (this.readyPulse * 1.4) % 1; g.lineStyle(4, 0xffffff, 1 - k); g.strokeCircle(sx, sy, r + 4 + k * 26); }
      this.sLabel.setAlpha(full ? 1 : 0.45).setScale(full ? 1.15 + Math.sin(this.t * 8) * 0.06 : 1); this.sKey.setText(f.inp.usedTouch ? "" : "I");
      // the two small glasses. Rage, while it burns, shows the seconds left and a ring that runs down
      for (const b of this.moves) {
        const v = G.clamp((b.id === "volley" ? f.volley : f.rage) / 100, 0, 1), on = b.id === "rage" && f.rageT > 0, ok = v >= 1 && !on; b.shown = G.approach(b.shown, on ? G.clamp(f.rageT / f.rageMax, 0, 1) : v, 10, dt); b.pulse = ok ? b.pulse + dt : 0;
        this.glass(g, b.x, b.y, b.r, 5, b.shown, on || v > 0, on ? 0xff4b4b : ok ? botCol : b.id === "volley" ? 0x38a8ff : 0xd83a56, 3, ok || on ? 0.7 : 0.5);
        g.lineStyle(ok || on ? 5 : 3, 0xffffff, ok || on ? 1 : 0.6); g.strokeCircle(b.x, b.y, b.r + 2);
        if (ok) { const k = (b.pulse * 1.4) % 1; g.lineStyle(4, 0xffffff, 1 - k); g.strokeCircle(b.x, b.y, b.r + 4 + k * 20); }
        if (on) { const k = G.clamp(f.rageT / f.rageMax, 0, 1); g.lineStyle(6, 0xffe27a, 1); g.beginPath(); g.arc(b.x, b.y, b.r + 8, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2 * 0.999, false); g.strokePath(); }
        const secs = on ? Math.ceil(f.rageT) : -1; if (secs !== b.secs) { b.secs = secs; b.t.setText(on ? String(secs) : b.label).setFontSize(on ? 40 : b.id === "rage" ? 23 : 19); }
        b.t.setAlpha(ok || on ? 1 : 0.45).setScale(on ? 1 + 0.12 * Math.abs(Math.sin(f.rageT * Math.PI)) : ok ? 1.12 + Math.sin(this.t * 8) * 0.06 : 1); b.k.setText(f.inp.usedTouch ? "" : b.key);
      }
      }
      // pause icon
      g.fillStyle(0xffffff, 0.75); g.fillRect(W / 2 - 11, 28, 8, 26); g.fillRect(W / 2 + 3, 28, 8, 26);
      // team portraits
      for (const b of this.teamBtns) { const on = b.p === p, dead = b.p.hp <= 0; b.im.setScale(on ? 1.08 : 0.86).setAlpha(dead ? 0.3 : on ? 1 : 0.85); g.lineStyle(on ? 6 : 3, on ? 0xffe27a : 0xffffff, dead ? 0.3 : 1); g.strokeCircle(b.x, b.y, on ? 50 : 40); const hh = G.clamp(b.p.hp / b.p.hpMax, 0, 1), mm = G.clamp(b.p.meter / 100, 0, 1); g.lineStyle(7, 0xffc531, 1); g.beginPath(); g.arc(b.x, b.y, 54, -Math.PI / 2, -Math.PI / 2 + hh * Math.PI * 2 * 0.999, false); g.strokePath(); if (mm > 0) { g.lineStyle(5, mm >= 1 ? 0x7dfcff : 0x38a8ff, 1); g.beginPath(); g.arc(b.x, b.y, 61, -Math.PI / 2, -Math.PI / 2 + mm * Math.PI * 2 * 0.999, false); g.strokePath(); } b.k.setText(f.inp.usedTouch ? "" : String(this.teamBtns.indexOf(b) + 1)); }
      if (this.tBtn && !this.desk) { const ok = f.tripleReady(); g.fillStyle(ok ? 0xff3d6e : 0x0a0d24, ok ? 0.95 : 0.5); g.fillCircle(this.tx, this.ty, 50); g.lineStyle(ok ? 6 : 3, 0xffffff, ok ? 1 : 0.4); g.strokeCircle(this.tx, this.ty, 52); if (ok) { const k = (this.t * 1.6) % 1; g.lineStyle(4, 0xffe27a, 1 - k); g.strokeCircle(this.tx, this.ty, 54 + k * 24); } this.tLabel.setAlpha(ok ? 1 : 0.35); }
      // banner
      if (this.bannerT.visible) { this.bannerAge += dt; const u = this.bannerAge / this.bannerLife, a = u < 0.12 ? u / 0.12 : u > 0.8 ? Math.max(0, (1 - u) / 0.2) : 1, s = u < 0.12 ? 2.2 - 1.2 * G.ease.out(u / 0.12) : 1 + (u - 0.12) * 0.06; this.bannerT.setAlpha(a).setScale(s); this.bannerS.setAlpha(a); if (u >= 1) { this.bannerT.setVisible(false); this.bannerS.setVisible(false); } }
      // tip
      this.tipIcon.clear(); this.tipBox.clear();
      if (this.tip) { const tp = this.tip, touch = f.inp.usedTouch || !f.sys.game.device.os.desktop; tp.age += dt; this.tipT.setText(touch ? tp.touch : tp.keys).setVisible(true).setAlpha(Math.min(1, tp.age * 4)); const w = this.tipT.width + 150, low = !this.desk || !this.teamBtns.length, x = this.desk && low ? (W - 300) / 2 : W / 2, y = G.H - (low ? 74 : 172); if (this.desk) this.tipT.setY(y); this.tipBox.fillStyle(0x0a0d24, 0.78); this.tipBox.fillRoundedRect(x - w / 2, y - 36, w, 72, 20); this.tipBox.lineStyle(3, 0xffffff, 0.9); this.tipBox.strokeRoundedRect(x - w / 2, y - 36, w, 72, 20); if (touch) this.drawIcon(this.tipIcon, tp.icon, x - w / 2 + 44, y, tp.age); else this.tipT.setX(x); this.tipT.setX(touch ? x + 30 : x); }
    }
    /* computer only: the keys row, bottom right, and a line with the rest of the keys under it */
    makeDesk(text) {
      const f = this.f, sc = this.scene, y = G.H - 92, S = 74, GAP = 98, list = [{ key: "I", id: "special", label: "SPECIAL", go: () => f.doSpecial() }, { key: "Y", id: "rage", label: "RAGE", go: () => f.doRage() }, { key: "U", id: "volley", label: "VOLLEY", go: () => f.doVolley() }];
      if (f.team.length > 1) list.push({ key: "O", id: "triple", label: "TRIPLE", go: () => f.doTriple() });
      for (const o of [this.sLabel, this.sKey, this.sBtn, this.tLabel, this.tBtn].filter(Boolean)) o.setVisible(false).setActive(false); for (const m of this.moves) { m.t.setVisible(false); m.k.setVisible(false); m.btn.setVisible(false); }
      this.caps = list.map((c, i) => { const x = this.W - PAD - 40 - i * GAP; c.x = x; c.y = y; c.s = S; c.shown = 0; c.pulse = 0; c.t = text(x, y, c.key, 40, "#fff", 0.5); c.l = sc.add.text(x, y + 52, c.label, { fontFamily: G.FONT, fontSize: "18px", color: "#fff", stroke: G.INK, strokeThickness: 5 }).setOrigin(0.5).setDepth(D + 2).setScrollFactor(0); c.btn = sc.add.rectangle(x, y, S + 10, S + 10, 0, 0.001).setDepth(D + 3).setScrollFactor(0).setInteractive({ useHandCursor: true }); c.btn.on("pointerdown", c.go); return c; });
      this.keysLine = sc.add.text(this.W - PAD, G.H - 16, "A D  WALK     J  STRIKE     W  LAUNCH     K  DASH     L  BLOCK     P  PAUSE", { fontFamily: G.FONT2, fontSize: "14px", fontStyle: "bold", color: "#e6eaff", stroke: G.INK, strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(D + 2).setScrollFactor(0).setAlpha(0.9);
    }
    drawDesk(g, dt, p, m) {
      const f = this.f, bot = Phaser.Display.Color.HexStringToColor(p.B.color).color;
      for (const c of this.caps) {
        const on = c.id === "rage" && f.rageT > 0, v = c.id === "special" ? m : c.id === "triple" ? (f.tripleReady() ? 1 : Math.min(...f.team.map((q) => G.clamp(q.meter / 100, 0, 1)))) : G.clamp((c.id === "volley" ? f.volley : f.rage) / 100, 0, 1), ok = c.id === "triple" ? f.tripleReady() : v >= 1 && !on;
        const h = c.s / 2, x = c.x - h, y = c.y - h, col = on ? 0xff4b4b : c.id === "triple" ? 0xff3d6e : ok ? bot : c.id === "rage" ? 0xd83a56 : 0x38a8ff; c.shown = G.approach(c.shown, on ? G.clamp(f.rageT / f.rageMax, 0, 1) : v, 10, dt); c.pulse = ok ? c.pulse + dt : 0;
        g.fillStyle(0x05060f, 0.85); g.fillRoundedRect(x - 4, y + 2, c.s + 8, c.s + 8, 16); g.fillStyle(0x141a3a, 0.92); g.fillRoundedRect(x, y, c.s, c.s, 13);
        const fh = (c.s - 8) * c.shown; if (fh > 3) { g.fillStyle(col, 0.95); g.fillRoundedRect(x + 4, y + c.s - 4 - fh, c.s - 8, fh, Math.min(9, fh / 2)); }
        g.lineStyle(ok || on ? 5 : 3, 0xffffff, ok || on ? 1 : 0.65); g.strokeRoundedRect(x, y, c.s, c.s, 13);
        if (ok) { const k = (c.pulse * 1.4) % 1, e = 4 + k * 16; g.lineStyle(4, 0xffffff, 1 - k); g.strokeRoundedRect(x - e, y - e, c.s + e * 2, c.s + e * 2, 13 + e); }
        c.t.setText(on ? String(Math.ceil(f.rageT)) : c.key).setAlpha(ok || on ? 1 : 0.75).setScale(ok ? 1.08 + Math.sin(this.t * 8) * 0.05 : 1); c.l.setAlpha(ok || on ? 1 : 0.7);
      }
    }
    /* a round glass that fills from the bottom with a moving surface */
    glass(g, x, y, r, rim, frac, any, col, wave, back = 0.7) {
      g.fillStyle(0x0a0d24, back); g.fillCircle(x, y, r + rim);
      if (any) { const lvl = y + r - 2 * r * frac, a0 = Math.asin(G.clamp((lvl - y) / r, -1, 1)), wv = Math.sin(this.t * 5 + x) * wave; g.fillStyle(col, 0.95); g.beginPath(); g.arc(x, y, r, a0, Math.PI - a0, false); g.lineTo(x - Math.cos(a0) * r * 0.5, lvl + wv); g.lineTo(x + Math.cos(a0) * r * 0.5, lvl - wv); g.closePath(); g.fillPath(); }
    }
    drawIcon(g, icon, x, y, t) {
      const u = (t * 1.1) % 1, finger = (fx, fy, press) => { g.fillStyle(0xffffff, 1); g.fillRoundedRect(fx - 7, fy - 4, 14, 30, 7); g.fillStyle(0xffffff, press ? 0.5 : 0); g.fillCircle(fx, fy, 16); g.lineStyle(3, 0xffffff, press ? 0.9 : 0.25); g.strokeCircle(fx, fy, 14 + (press ? 4 : 0)); };
      if (icon === "tap") finger(x, y - 6, u < 0.35);
      else if (icon === "up") { const e = G.ease.out(Math.min(1, u * 1.6)); finger(x, y + 14 - e * 34, true); g.lineStyle(4, 0xffe27a, 1 - u); g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x, y + 14 - e * 34); g.strokePath(); }
      else if (icon === "side") { const e = G.ease.out(Math.min(1, u * 1.6)); finger(x - 18 + e * 36, y - 6, true); g.lineStyle(4, 0xffe27a, 1 - u); g.beginPath(); g.moveTo(x - 20, y - 6); g.lineTo(x - 18 + e * 36, y - 6); g.strokePath(); }
      else if (icon === "hold") { finger(x, y - 6, true); g.lineStyle(4, 0xffe27a, 1); g.beginPath(); g.arc(x, y - 6, 22, -Math.PI / 2, -Math.PI / 2 + u * 6.283, false); g.strokePath(); }
      else if (icon === "button") { g.lineStyle(4, 0xffffff, 1); g.strokeCircle(x, y, 16); g.fillStyle(0x7dfcff, 0.5 + 0.5 * Math.sin(t * 9)); g.fillCircle(x, y, 12); }
    }
    hide(on) { const v = !on; for (const o of [this.g, this.face, this.name, this.eName, this.sLabel, this.sKey, this.tLabel].filter(Boolean)) o.setVisible(v); if (this.desk) { for (const c of this.caps) { c.t.setVisible(v); c.l.setVisible(v); } this.keysLine.setVisible(v); this.sLabel.setVisible(false); this.sKey.setVisible(false); if (this.tLabel) this.tLabel.setVisible(false); } else for (const m of this.moves) { m.t.setVisible(v); m.k.setVisible(v); } for (const b of this.teamBtns) { b.im.setVisible(v); b.k.setVisible(v); } if (!v) { this.combo.setVisible(false); this.comboSub.setVisible(false); } this.hidden = on; }
  };
})(window.G);
