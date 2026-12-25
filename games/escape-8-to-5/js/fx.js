/* FX: sparks, dust, rings, comic words, sword trails, ghosts of a dash. One Graphics object redrawn each frame.
   Made per scene: const fx = new G.FX(scene). Call fx.update(dt) once a frame. */
(function (G) {
  "use strict";
  const WORDS = ["POW!", "CLINK!", "WHAM!", "BAM!", "ZAK!", "KRAK!"];
  G.FX = class {
    constructor(scene, depth = 40) {
      this.scene = scene; this.g = scene.add.graphics().setDepth(depth); this.back = scene.add.graphics().setDepth(18); this.bits = []; this.texts = []; this.ghosts = []; this.rigs = []; this.n = 0;
      this.pixel = false;   // the pixel world sets this: squares instead of round things
    }
    spark(x, y, n = 10, p = 1, colors = [0xffffff, 0xffe27a, 0xffb02e]) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (160 + Math.random() * 520) * p; this.bits.push({ k: 0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 900, life: 0.22 + Math.random() * 0.3, age: 0, c: colors[i % colors.length], s: 2 + Math.random() * 2.5 }); } }
    puff(x, y, n = 6, p = 1, color = 0xbec8f0) { for (let i = 0; i < n; i++) this.bits.push({ k: 1, x: x + (Math.random() - 0.5) * 50, y: y - Math.random() * 8, vx: (Math.random() - 0.5) * 260 * p, vy: -Math.random() * 70 * p, g: -40, life: 0.35 + Math.random() * 0.4, age: 0, c: color, s: 10 + Math.random() * 18 * p }); }
    ring(x, y, size = 120, color = 0xffffff, life = 0.4) { this.bits.push({ k: 2, x, y, vx: 0, vy: 0, g: 0, life, age: 0, c: color, s: size }); }
    /* a quick crescent where a blade cut. angle in radians, len in pixels */
    slash(x, y, angle, len = 170, color = 0xffffff, life = 0.16) { this.bits.push({ k: 3, x, y, vx: 0, vy: 0, g: 0, life, age: 0, c: color, s: len, a: angle }); }
    /* things that fly and fall: paper, coins, glass. kind: "paper" | "chip" */
    debris(x, y, n = 8, kind = "paper", p = 1, colors = [0xffffff, 0xf3ecd8, 0xdfe7ff]) { for (let i = 0; i < n; i++) { const a = -Math.random() * 3.1416, v = (150 + Math.random() * 450) * p; this.bits.push({ k: kind === "paper" ? 4 : 5, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: kind === "paper" ? 380 : 1300, drag: kind === "paper" ? 1.6 : 0, life: 0.9 + Math.random() * 0.9, age: 0, c: colors[i % colors.length], s: 7 + Math.random() * 9, a: Math.random() * 6, va: (Math.random() - 0.5) * 14 }); } }
    beam(x0, y0, x1, y1, w = 18, color = 0xffffff, life = 0.2) { this.bits.push({ k: 6, x: x0, y: y0, x1, y1, vx: 0, vy: 0, g: 0, life, age: 0, c: color, s: w }); }
    /* a comic word that pops and fades */
    word(text, x, y, size = 46, color = "#ffe27a", life = 0.7) {
      const sc = this.scene; let t = this.texts.find((o) => !o.live);
      if (!t) { t = { o: sc.add.text(0, 0, "", { fontFamily: G.FONT, fontSize: "48px", color: "#fff", stroke: G.INK, strokeThickness: 8 }).setOrigin(0.5).setDepth(46), live: false }; this.texts.push(t); }
      t.live = true; t.age = 0; t.life = life; t.x = G.clamp(x, 90, sc.scale.width - 90); t.y = Math.max(60, y); t.rot = (Math.random() - 0.5) * 0.4; t.size = size;
      t.o.setText(text).setFontSize(size).setColor(color).setVisible(true).setRotation(t.rot); return t;
    }
    hitWord(x, y, heavy) { if (heavy || this.n++ % 3 === 0) this.word(G.pick(WORDS), x + G.rnd(-40, 40), y - 70 - G.rnd(40), heavy ? 62 : 42, G.pick(["#ffe27a", "#ffffff", "#ff9d5c"])); }
    /* draw the light a fast sword leaves behind it, for this rig, every frame */
    follow(rig, color = 0xffffff) { this.rigs.push({ rig, color }); }
    unfollow(rig) { this.rigs = this.rigs.filter((r) => r.rig !== rig); }
    /* a fading copy of a rig where it stands now (dash) */
    ghost(rig, tint = 0xffffff, life = 0.28) {
      const sc = this.scene, key = "ghost-" + (G.FX.k = (G.FX.k || 0) + 1), src = rig.tex.getSourceImage(), tex = sc.textures.createCanvas(key, src.width, src.height);
      tex.context.drawImage(src, 0, 0); tex.refresh(); if (rig.pixel) tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      const img = sc.add.image(rig.img.x, rig.img.y, key).setOrigin(rig.img.originX, rig.img.originY).setScale(rig.img.scaleX, rig.img.scaleY).setFlipX(rig.img.flipX).setDepth(rig.img.depth - 1).setTintFill(tint).setAlpha(0.55);
      this.ghosts.push({ img, key, age: 0, life });
    }
    update(dt) {
      const g = this.g, px = this.pixel; g.clear(); this.back.clear();
      // sword trails
      for (const { rig, color } of this.rigs) {
        if (!rig.visible) continue; const tr = rig.trail, now = rig.life;
        for (let i = 1; i < tr.length; i++) { const p = tr[i - 1], n = tr[i]; if (now - n[4] > 0.12 || n[4] - p[4] > 0.04) continue; const far = Math.hypot(n[2] - p[2], n[3] - p[3]); if (far < 16) continue; g.fillStyle(color, 0.42 * i / tr.length); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(n[2], n[3]); g.lineTo(n[0], n[1]); g.closePath(); g.fillPath(); }
      }
      for (let i = this.bits.length - 1; i >= 0; i--) {
        const b = this.bits[i]; b.age += dt; if (b.age >= b.life) { this.bits.splice(i, 1); continue; }
        const e = b.age / b.life; if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; } b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.k === 0) { if (px) { g.fillStyle(b.c, 1 - e); g.fillRect(Math.round(b.x / 4) * 4, Math.round(b.y / 4) * 4, 6, 6); } else { g.lineStyle(b.s * (1 - e) + 0.5, b.c, 1); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035); g.strokePath(); } }
        else if (b.k === 1) { g.fillStyle(b.c, 0.6 * (1 - e)); if (px) g.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); else g.fillCircle(b.x, b.y, b.s * (0.5 + e)); }
        else if (b.k === 2) { const r = b.s * (1 - Math.pow(1 - e, 3)); g.lineStyle(10 * (1 - e) + 1, b.c, 0.9 * (1 - e)); if (px) g.strokeRect(b.x - r, b.y - r * 0.5, r * 2, r); else g.strokeEllipse(b.x, b.y, r * 2, r * 2); }
        else if (b.k === 3) { const w = b.s, k = 1 - e, ca = Math.cos(b.a), sa = Math.sin(b.a), nx = -sa, ny = ca, grow = 0.6 + e * 0.6; g.fillStyle(b.c, 0.85 * k); g.beginPath(); for (let j = 0; j <= 12; j++) { const u = j / 12 - 0.5, bow = (0.25 - u * u) * 4; g.lineTo(b.x + ca * u * w * grow + nx * bow * w * 0.22, b.y + sa * u * w * grow + ny * bow * w * 0.22); } for (let j = 12; j >= 0; j--) { const u = j / 12 - 0.5, bow = (0.25 - u * u) * 4; g.lineTo(b.x + ca * u * w * grow + nx * bow * w * (0.22 - 0.14 * k), b.y + sa * u * w * grow + ny * bow * w * (0.22 - 0.14 * k)); } g.closePath(); g.fillPath(); }
        else if (b.k === 4) { b.a += b.va * dt; const sx = Math.cos(b.a * 1.7) * 0.8 + 0.2, w = b.s * sx, h = b.s * 1.3; g.fillStyle(b.c, Math.min(1, (1 - e) * 3)); g.fillRect(b.x - w / 2, b.y - h / 2, w, h); }
        else if (b.k === 5) { g.fillStyle(b.c, Math.min(1, (1 - e) * 3)); g.fillRect(b.x - b.s / 4, b.y - b.s / 4, b.s / 2, b.s / 2); }
        else if (b.k === 6) { g.lineStyle(b.s * (1 - e), b.c, 1 - e); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x1, b.y1); g.strokePath(); g.lineStyle(b.s * 0.4 * (1 - e), 0xffffff, 1 - e); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x1, b.y1); g.strokePath(); }
      }
      for (const t of this.texts) { if (!t.live) continue; t.age += dt; const e = t.age / t.life; if (e >= 1) { t.live = false; t.o.setVisible(false); continue; } const s = e < 0.15 ? 0.4 + e * 5 : 1.15 - Math.min(0.15, e - 0.15); t.o.setPosition(t.x, t.y - e * 26).setScale(s).setAlpha(e > 0.7 ? (1 - e) / 0.3 : 1); }
      for (let i = this.ghosts.length - 1; i >= 0; i--) { const h = this.ghosts[i]; h.age += dt; if (h.age >= h.life) { h.img.destroy(); this.scene.textures.remove(h.key); this.ghosts.splice(i, 1); } else h.img.setAlpha(0.55 * (1 - h.age / h.life)); }
    }
    destroy() { for (const h of this.ghosts) { h.img.destroy(); this.scene.textures.remove(h.key); } this.ghosts = []; }
  };
})(window.G);
