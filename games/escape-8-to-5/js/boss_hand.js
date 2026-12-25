/* The boss: a giant hand in a suit sleeve.
   G.HandRig  — the hand on the stage (the live 3D hand as a picture, its sleeve running off the screen, its shadow).
   G.HandBoss — an enemy made of a HandRig, with a library of attacks that a stage strings together.

   Use in a stage's run(f):
     const boss = f.spawn(new G.HandBoss(f, { hp: 700, name: "THE BOSS", look: "toon", marks: [0.66, 0.33] }));
     boss.brain = function* (b) { while (true) { if (b.phase === 0) { yield* b.slam(); yield* b.idle(1); } else { yield* b.wipe(); yield* b.poke({ count: 3 }); } } };
     boss.onPhase = function* (b, n) { yield* b.shout("hand1", "WHERE ARE YOU GOING?"); };   // optional, when the life bar crosses a mark
     yield* boss.enter(); boss.start(); yield () => boss.dead;
   Attacks (all generators, all take an options object): slam, pound, wipe, poke, flick, grab. Helpers: idle(secs), shout(sample, text), hand.to({...}, secs).
   Every attack: a warning on the floor first, then the blow, then the hand rests where the player can hit it. A perfect block stuns the hand. */
(function (G) {
  "use strict";
  const H3 = () => G.Hand3D, E = G.ease;
  /* the hand's voice: the film's own recordings, played untouched (never change them: no pitch, no speed, no effects) */
  for (const [n, f] of [["hand1", "l1"], ["hand2", "l2"], ["hand3", "l3"], ["handcalm", "calm-4"]]) G.Sfx.load(n, "assets/voice/" + f + ".wav");
  G.HandRig = class {
    /* o: { look: "toon"|"real"|"pixel", scale: 1.5, depth: 21, floor } */
    constructor(scene, o = {}) {
      this.scene = scene; this.h = H3().get(); this.look = o.look || "toon"; this.scale = o.scale || 1.5; this.floor = o.floor === undefined ? 585 : o.floor; const depth = this.depth = o.depth === undefined ? 21 : o.depth;
      this.x = scene.scale.width + 500; this.y = 200; this.pitch = 0.5; this.yaw = 1.57; this.roll = 1.57; this.rot = null; this.wrist = 0; this.flip = 1; this.alpha = 1; this.visible = true; this.flash = 0; this.kick = 0; this.shakeAmt = 0; this.t = 0; this.drum = 0; this.tremble = 0;
      this.pose = H3().mix(H3().POSES.relax, H3().POSES.relax, 0); this.target = this.pose; this.poseRate = 16;
      const key = "hand3d"; if (!scene.textures.exists(key)) { const cv = this.h.copy = document.createElement("canvas"); cv.width = cv.height = H3().SIZE; this.h.copyCtx = cv.getContext("2d"); const t = scene.textures.addCanvas(key, cv); t.add("px", 0, 0, H3().SIZE - H3().PIX, H3().PIX, H3().PIX); }
      this.tex = scene.textures.get(key); this.tex.setFilter(this.look === "pixel" ? Phaser.Textures.FilterMode.NEAREST : Phaser.Textures.FilterMode.LINEAR);
      this.arm = scene.add.graphics().setDepth(depth - 0.5); this.img = scene.add.image(0, 0, key, this.look === "pixel" ? "px" : "__BASE").setDepth(depth); this.shadow = scene.add.ellipse(0, 0, 300, 44, 0x000000, 0.3).setDepth(depth - 1);
      // colours of this look
      const h = this.h; h.look = this.look; this.sleeveCol = o.sleeveColor === undefined ? 0x1c1f33 : o.sleeveColor; this.inkCol = 0x33171a;
      if (this.look === "real") { h.setColors([0.9, 0.66, 0.54], [0.085, 0.09, 0.13], [0.92, 0.92, 0.95]); h.key = [-0.6, 0.45, 0.6]; h.keyCol = [1.0, 0.74, 0.5]; h.fill = [0.3, 0.27, 0.34]; this.sleeveCol = 0x15171f; }
      else { h.setColors([0.97, 0.7, 0.58], [0.11, 0.12, 0.2], [0.97, 0.97, 1]); h.key = null; h.keyCol = null; h.fill = null; }
      if (o.colors) h.setColors(o.colors.skin, o.colors.sleeve, o.colors.cuff);
    }
    /* go to a named pose (or a pose object); the fingers move there by themselves. rate: how fast (default 16) */
    setPose(p, rate) { this.target = typeof p === "string" ? H3().POSES[p] : p; if (rate) this.poseRate = rate; return this; }
    /* a move over time, for scripts: yield* hand.to({ x, y, pitch, yaw, scale, wrist, pose }, seconds, G.ease.out) */
    *to(o, secs, ease = E.io) {
      const from = {}; for (const k of ["x", "y", "pitch", "yaw", "roll", "scale", "wrist"]) if (o[k] !== undefined) from[k] = this[k]; if (o.pose) this.setPose(o.pose, o.poseRate);
      let t = 0; while (t < secs) { t += G.dt; const u = ease(Math.min(1, t / secs)); for (const k in from) this[k] = from[k] + (o[k] - from[k]) * u; yield; }
      for (const k in from) this[k] = o[k];
    }
    /* where the fingertips are on the stage, roughly */
    tip() { const L = 0.5 * H3().SIZE * 0.47 * this.scale; return [this.x - Math.cos(this.pitch) * L * this.flip, this.y + Math.sin(this.pitch) * L]; }
    update(dt) {
      this.t += dt; const h = this.h, P = this.pose, T = this.target, k = 1 - Math.exp(-this.poseRate * dt);
      for (let i = 0; i < 5; i++) P.curl[i] += (T.curl[i] - P.curl[i]) * k; P.spread += (T.spread - P.spread) * k; P.thumbIn += (T.thumbIn - P.thumbIn) * k;
      const pose = { curl: P.curl.slice(), spread: P.spread, thumbIn: P.thumbIn };
      if (this.drum > 0) for (let i = 1; i < 5; i++) pose.curl[i] += Math.max(0, Math.sin(this.t * 9 - i * 0.9)) * 0.3 * this.drum;      // impatient fingers
      if (this.tremble > 0) for (let i = 0; i < 5; i++) pose.curl[i] += Math.sin(this.t * 40 + i * 2) * 0.04 * this.tremble;
      h.look = this.look; h.pose = pose; h.wristBend = this.wrist; h.rot = this.rot || [-this.pitch, this.yaw, this.roll]; this.flash = Math.max(0, this.flash - dt * 6); this.kick *= Math.exp(-12 * dt);
      if (!this.visible) { this.img.setVisible(false); this.arm.setVisible(false); this.shadow.setVisible(false); return; }
      h.render(); if (!h.copy) { h.copy = this.tex.getSourceImage(); h.copyCtx = h.copy.getContext("2d"); } h.copyCtx.clearRect(0, 0, 512, 512); h.copyCtx.drawImage(h.canvas, 0, 0); this.tex.refresh();
      const px = this.look === "pixel", S = this.scale * (px ? H3().SIZE / H3().PIX : 1), sh = this.shakeAmt + this.tremble * 3, ox = (Math.random() - 0.5) * sh * 2 + this.kick * this.flip, oy = (Math.random() - 0.5) * sh * 2 - Math.abs(this.kick) * 0.3, x = this.x + ox, y = this.y + oy;
      this.img.setVisible(true).setPosition(x, y).setScale(S * this.flip, S).setAlpha(this.alpha); if (this.flash > 0.5) this.img.setTintFill(0xffffff); else if (this.tint) this.img.setTint(this.tint); else this.img.clearTint();
      // the sleeve goes on to beyond the edge of the screen
      const a = h.arm, sc = this.scale, ax = x + (a.x - 256) * sc * this.flip, ay = y + (a.y - 256) * sc, dx = a.dx * this.flip, dy = a.dy, r = a.r * sc * 1.02, nx = -dy, ny = dx, L = 1700, g = this.arm; g.setVisible(true).setAlpha(this.alpha); g.clear();
      if (a.len > 0.05) { const bx = ax - dx * 14, by = ay - dy * 14; g.fillStyle(this.flash > 0.5 ? 0xffffff : this.sleeveCol, 1); g.beginPath(); g.moveTo(bx + nx * r, by + ny * r); g.lineTo(bx + dx * L + nx * r * 1.25, by + dy * L + ny * r * 1.25); g.lineTo(bx + dx * L - nx * r * 1.25, by + dy * L - ny * r * 1.25); g.lineTo(bx - nx * r, by - ny * r); g.closePath(); g.fillPath();
        if (this.look !== "real") { g.lineStyle(px ? 6 : 4, this.inkCol, 1); g.beginPath(); g.moveTo(bx + nx * r, by + ny * r); g.lineTo(bx + dx * L + nx * r * 1.25, by + dy * L + ny * r * 1.25); g.moveTo(bx - nx * r, by - ny * r); g.lineTo(bx + dx * L - nx * r * 1.25, by + dy * L - ny * r * 1.25); g.strokePath(); } else { g.fillStyle(0x2a2d3c, 0.6); g.beginPath(); g.moveTo(bx + nx * r, by + ny * r); g.lineTo(bx + dx * L + nx * r * 1.25, by + dy * L + ny * r * 1.25); g.lineTo(bx + dx * L + nx * r * 0.5, by + dy * L + ny * r * 0.5); g.lineTo(bx + nx * r * 0.45, by + ny * r * 0.45); g.closePath(); g.fillPath(); } }
      const hgt = Math.max(0, this.floor - this.y), kk = G.clamp(1 - hgt / 700, 0.25, 1); this.shadow.setVisible(this.shadowOn !== false).setPosition(this.x - 30 * this.flip, this.floor + 6).setScale(kk * this.scale / 1.5, kk).setAlpha(0.34 * kk * this.alpha);
    }
    destroy() { this.img.destroy(); this.arm.destroy(); this.shadow.destroy(); }
  };

  G.HandBoss = class extends G.Enemy {
    constructor(f, o = {}) {
      super(f, Object.assign({ hp: 700, name: "THE BOSS", boss: true, halfW: 150, h: 210, marks: [0.66, 0.33] }, o)); this.o = o;
      this.hand = new G.HandRig(f, { look: o.look || "toon", scale: o.scale || 1.5, floor: f.floorY, depth: o.depth, colors: o.colors });
      this.script = new G.Script(); this.phase = 0; this.dead = false; this.brain = null; this.onPhase = null; this.busy = false; this.dmgK = o.dmg || 1; this.speed = o.speed || 1; this.grabbed = false; this.stunMult = 1.6; this.homeX = f.W * 0.78; this.homeY = 215; this.sync();
    }
    sync() { const h = this.hand; this.x = h.x - 20 * h.flip; this.y = h.y + 105 * h.scale / 1.5; }
    hittable() { return this.alive && !this.hidden && !this.untouchable; }
    /* begin thinking: runs brain(b) over and over */
    start() { const self = this; this.script.clear(); this.script.run((function* () { while (self.alive) { if (!self.brain) { yield 0.2; continue; } yield* self.brain(self); yield; } })()); }
    onHit(dmg, o) {
      const h = this.hand, f = this.f; h.flash = 1; h.kick = (o.dir || 1) * (o.heavy ? 26 : 12); if (o.heavy) G.Sfx.play("thud", 0.5);
      const ph = this.marks.filter((m) => this.hp / this.hpMax <= m).length; if (ph > this.phase && this.hp > 0) { this.phase = ph; this.phaseChange(ph); }
    }
    phaseChange(n) { const self = this, f = this.f; this.script.clear(); this.clearZones(); this.untouchable = true; this.stun = 0; this.hand.tremble = 0; this.script.run((function* () { f.slowmo(0.4, 0.5); f.fx.ring(self.hand.x, self.hand.y, 420, 0xffffff, 0.6); f.shake(0.02, 300); yield* self.hand.to({ x: self.homeX, y: self.homeY - 40, pitch: 0.5, pose: "fist" }, 0.5, E.out); self.hand.shakeAmt = 5; if (self.onPhase) yield* self.onPhase(self, n); else { G.Sfx.play("boom", 0.7); f.fx.word("PHASE " + (n + 1), self.hand.x, self.hand.y - 150, 60, "#ff5a6a", 1.2); yield 0.8; } self.hand.shakeAmt = 0; self.untouchable = false; self.start(); })()); }
    onStun(t) { const self = this, f = this.f; if (!this.alive) return; this.script.clear(); this.clearZones(); this.releaseGrab(); f.fx.word("STUNNED!", this.hand.x, this.hand.y - 200, 56, "#ffe27a", 1.2);
      this.script.run((function* () { const h = self.hand; h.setPose("limp"); h.tremble = 1; yield* h.to({ y: f.floorY - 62, pitch: 0.06, x: G.clamp(h.x, 260, f.W - 200) }, 0.25, E.in); f.fx.puff(h.x, f.floorY, 10); G.Sfx.play("thud", 0.7); yield () => self.stun <= 0; h.tremble = 0; self.start(); })()); }
    clearZones() { for (const z of this.f.zones) if (z.owner === this) z.dead = true; }
    releaseGrab() { if (this.grabbed) { const p = this.f.player; this.grabbed = false; if (p.state === "frozen") { p.set("air"); p.rig.play("fall"); p.rig.set(null); p.invuln = 0.8; } this.f.onAny = null; this.f.hud.showTip(null); } }
    die() { const self = this, f = this.f, h = this.hand; this.script.clear(); this.clearZones(); this.releaseGrab(); f.win(); f.slowmo(0.25, 1.2); G.Sfx.play("boom"); f.shake(0.03, 500);
      this.script.run((function* () { h.setPose("claw"); h.tremble = 2; h.shakeAmt = 8; for (let i = 0; i < 7; i++) { f.fx.spark(h.x + G.rnd(-120, 120), h.y + G.rnd(-90, 90), 16, 1.6); f.fx.ring(h.x + G.rnd(-100, 100), h.y + G.rnd(-80, 80), 180); G.Sfx.play("hit", 1, 0.6 + i * 0.1); f.flash(0xffffff, 0.3, 120); yield 0.16; }
        if (self.o.onDie) { yield* self.o.onDie(self); } else { h.setPose("limp"); h.tremble = 0; h.shakeAmt = 0; yield* h.to({ y: f.floorY - 60, pitch: 0.02 }, 0.35, E.in); f.shake(0.03, 400); G.Sfx.play("slam"); f.fx.puff(h.x, f.floorY, 22, 2); f.fx.ring(h.x, f.floorY - 20, 460); yield 0.6; }
        self.dead = true; })()); }
    update(dt) { super.update(dt); this.script.update(dt); this.hand.update(dt); this.sync(); }
    destroy() { this.hand.destroy(); }
    // ------------------------------------------------------------ pieces for the stage
    dmg(v) { return v * this.dmgK; }
    *enter(o = {}) { const h = this.hand, f = this.f; h.x = f.W + 520; h.y = -160; h.pitch = 1.0; h.setPose("open"); G.Sfx.play("whoosh", 1); yield* h.to({ x: this.homeX, y: this.homeY, pitch: 0.5 }, o.secs || 0.9, E.out3); f.shake(0.012, 250); }
    /* hover near home for a while, fingers drumming; the player may jump and cut */
    *idle(secs = 1.2) { const h = this.hand, f = this.f; h.setPose("relax"); h.drum = 1; const x0 = h.x, y0 = h.y; let t = 0; secs /= this.speed; while (t < secs) { t += G.dt; const u = Math.min(1, t / 0.5); h.x += (this.homeX + Math.sin(f.clock * 1.3) * 40 - h.x) * Math.min(1, G.dt * 3); h.y += (this.homeY + Math.sin(f.clock * 2.1) * 18 - h.y) * Math.min(1, G.dt * 3); h.pitch += (0.5 - h.pitch) * Math.min(1, G.dt * 4); yield; } h.drum = 0; }
    /* the boss speaks: a recorded line (played untouched) with a shouted bubble. Returns when the line is over. */
    *shout(sample, text, o = {}) { const f = this.f, h = this.hand, len = sample ? G.Sfx.say(sample, { volume: o.volume }) : 0; h.shakeAmt = 6; if (text) f.say({ x: G.clamp(h.x - 60, 300, f.W - 300), y: Math.max(230, h.y - 40) }, text, Math.max(1.6, len || 1.6), "shout"); f.shake(0.012, 500); yield Math.max(o.min || 1.2, (len || 1.4) * (o.wait === undefined ? 0.85 : o.wait)); h.shakeAmt = 0; }
    warn(x0, x1, secs, o) { const z = this.f.warn(G.clamp(x0, 0, this.f.W), G.clamp(x1, 0, this.f.W), secs, o); z.owner = this; return z; }
    /* open palm comes down on the player. o: { dmg: 14, tele: 0.9, rest: 1.1, width: 150 } */
    *slam(o = {}) {
      const f = this.f, h = this.hand, p = () => f.player, tele = (o.tele || 0.9) / this.speed, w = o.width || 150, fy = f.floorY; h.setPose("open");
      yield* h.to({ x: G.clamp(p().x + 30, 150, f.W - 120), y: fy - 440, pitch: 0.42 }, 0.42 / this.speed, E.out); let t = 0; while (t < tele * 0.55) { t += G.dt; h.x += (G.clamp(p().x + 30, 150, f.W - 120) - h.x) * Math.min(1, G.dt * 7); yield; }
      const x = h.x - 30; this.warn(x - w, x + w, tele * 0.45, { high: true }); h.setPose("flat"); yield* h.to({ y: fy - 500, pitch: 0.3 }, tele * 0.45, E.out);
      G.Sfx.play("whoosh", 0.8); yield* h.to({ y: fy - 46, pitch: 0.03 }, 0.11, E.in); const r = f.strike({ x0: x - w, x1: x + w, dmg: this.dmg(o.dmg || 14), heavy: true, knock: 380, up: 420, squash: true, from: this });
      G.Sfx.play("slam"); f.shake(0.022, 300); f.fx.ring(x, fy - 10, 320); f.fx.puff(x - 100, fy, 8, 1.6); f.fx.puff(x + 100, fy, 8, 1.6); if (this.o.debris) f.fx.debris(x, fy - 20, 8, this.o.debris);
      if (r !== "parry") { yield (o.rest === undefined ? 1.1 : o.rest); h.setPose("relax"); yield* h.to({ y: fy - 300, pitch: 0.45 }, 0.35, E.out); }
    }
    /* the fist pounds several times, each blow sends a wave along the floor to both sides (jump over it). o: { count: 3, dmg: 10, tele: 0.55 } */
    *pound(o = {}) {
      const f = this.f, h = this.hand, n = o.count || 3, tele = (o.tele || 0.55) / this.speed, fy = f.floorY; h.setPose("fist");
      for (let i = 0; i < n; i++) {
        const x = G.clamp(f.player.x + 20, 160, f.W - 140); yield* h.to({ x: x + 30, y: fy - 400, pitch: 0.75 }, 0.26 / this.speed, E.out); this.warn(x - 120, x + 120, tele, { high: true }); yield* h.to({ y: fy - 450 }, tele, E.out);
        yield* h.to({ y: fy - 70, pitch: 0.55 }, 0.09, E.in); const r = f.strike({ x0: x - 120, x1: x + 120, dmg: this.dmg(o.dmg || 10), heavy: true, knock: 340, squash: true, from: this }); G.Sfx.play("slam", 0.8); f.shake(0.018, 220); f.fx.ring(x, fy - 10, 240); f.fx.puff(x, fy, 10, 1.4); if (r === "parry") return;
        if (o.waves !== false) for (const d of [-1, 1]) f.shot({ x: x + d * 110, y: fy - 22, vx: d * 620, vy: 0, r: 26, dmg: this.dmg(6), life: 0.9, cuttable: false, reflect: false, draw(g, s) { const k = 1 - s.age / s.life; g.lineStyle(8 * k + 2, 0xffffff, k); g.beginPath(); g.arc(s.x, fy, 34 + s.age * 30, Math.PI, 0, false); g.strokePath(); g.fillStyle(0xffffff, 0.25 * k); g.fillRect(s.x - 30, fy - 8, 60, 8); } });
        yield 0.28;
      }
      yield (o.rest === undefined ? 0.9 : o.rest); h.setPose("relax"); yield* h.to({ y: fy - 300, pitch: 0.45 }, 0.3, E.out);
    }
    /* the hand wipes the whole floor from one side to the other: jump over it (or dash through, or block at the last moment). o: { dmg: 12, tele: 1.0, from: "right"|"left" } */
    *wipe(o = {}) {
      const f = this.f, h = this.hand, fy = f.floorY, tele = (o.tele || 1.0) / this.speed, fromRight = (o.from || "right") === "right", W = f.W; h.setPose("flat");
      yield* h.to({ x: fromRight ? W + 260 : W + 260, y: fy - 250, pitch: 0.25 }, 0.4 / this.speed, E.in); h.flip = fromRight ? 1 : -1; h.x = fromRight ? W + 330 : -330; h.y = fy - 58; h.pitch = 0.02;
      this.warn(0, W, tele, { color: 0xff8a2a }); f.fx.word("JUMP!", W / 2, fy - 150, 60, "#ffb04a", tele); yield* h.to({ x: fromRight ? W + 120 : -120 }, tele, E.out);
      G.Sfx.play("whoosh", 1.2); let hit = false; const x0 = h.x, x1 = fromRight ? -420 : W + 420, T = 0.62 / this.speed; let t = 0, parried = false;
      while (t < T) { const px = h.x; t += G.dt; h.x = G.lerp(x0, x1, Math.min(1, t / T)); const tipX = h.x - 215 * h.flip, a = Math.min(px - 215 * h.flip, tipX), b = Math.max(px - 215 * h.flip, tipX) + 60; if (!hit) { const r = f.strike({ x0: a - 40, x1: b, y1: 85, dmg: this.dmg(o.dmg || 12), heavy: true, knock: 520, up: 520, dir: fromRight ? -1 : 1, from: this }); if (r === "hit" || r === "block") hit = true; if (r === "parry") { parried = true; break; } } if (Math.random() < 0.6) f.fx.puff(tipX, fy, 1, 1.5); yield; }
      if (parried) return; h.flip = 1; h.x = W + 420; h.y = fy - 300; yield* h.to({ x: this.homeX, y: this.homeY, pitch: 0.5, pose: "relax" }, 0.5 / this.speed, E.out); yield (o.rest === undefined ? 0.3 : o.rest);
    }
    /* the finger stabs down at the player a few times; after the last one it stays stuck in the floor. o: { count: 3, dmg: 9, tele: 0.42, rest: 1.0 } */
    *poke(o = {}) {
      const f = this.f, h = this.hand, n = o.count || 3, tele = (o.tele || 0.42) / this.speed, fy = f.floorY; h.setPose("point");
      for (let i = 0; i < n; i++) {
        const x = G.clamp(f.player.x, 90, f.W - 90); yield* h.to({ x: x + 14, y: fy - 420, pitch: 1.5 }, (i ? 0.24 : 0.4) / this.speed, E.out); this.warn(x - 62, x + 62, tele, { high: true }); yield* h.to({ y: fy - 470 }, tele, E.out);
        yield* h.to({ y: fy - 232 }, 0.07, E.in); const r = f.strike({ x0: x - 62, x1: x + 62, dmg: this.dmg(o.dmg || 9), knock: 200, from: this }); G.Sfx.play("thud", 0.9); f.shake(0.012, 140); f.fx.ring(x, fy - 6, 130); f.fx.spark(x, fy - 8, 8); if (this.o.debris) f.fx.debris(x, fy - 10, 3, this.o.debris); if (r === "parry") return; yield 0.12;
      }
      h.tremble = 0.6; yield (o.rest === undefined ? 1.0 : o.rest); h.tremble = 0; h.setPose("relax"); yield* h.to({ y: fy - 330, pitch: 0.7 }, 0.3, E.out);
    }
    /* the hand sits down at the far side and flicks things at the player. Cut them, dash, or block at the last moment to send one back.
       o: { count: 3, dmg: 8, gap: 0.7, speed: 820, draw(g, s) how a thing looks, arc: true (they fly in a bow) } */
    *flick(o = {}) {
      const f = this.f, h = this.hand, n = o.count || 3, fy = f.floorY, side = f.player.x < f.W / 2 ? 1 : -1, x = side > 0 ? f.W - 250 : 250; h.setPose("relax");
      yield* h.to({ x: side > 0 ? f.W + 300 : f.W + 300, y: fy - 300 }, 0.3 / this.speed, E.in); h.flip = side; h.x = side > 0 ? f.W + 300 : -300; yield* h.to({ x, y: fy - 96, pitch: 0.12, pose: "flickA" }, 0.45 / this.speed, E.out);
      for (let i = 0; i < n; i++) {
        h.setPose("flickA", 22); const tx = h.tip(); f.fx.ring(tx[0], tx[1] + 20, 60, 0xffe27a, 0.3); G.Sfx.play("tick"); yield (o.gap || 0.7) * 0.6 / this.speed; h.setPose("flickB", 60); G.Sfx.play("swoosh", 0.9); G.Sfx.play("pop");
        const dist = Math.abs(f.player.x - tx[0]), sp = o.speed || 820, arc = o.arc !== false && i % 2 === 1, T = dist / sp; f.shot({ x: tx[0] - side * 30, y: fy - 70, vx: -side * sp, vy: arc ? -1500 * Math.max(0.35, T) / 2 : 0, g: arc ? 1500 : 0, r: o.r || 24, dmg: this.dmg(o.dmg || 8), life: 4, spin: -side * 9, from: this, floor: arc, draw: o.draw, color: o.color || 0xf3ecd8, onFloor(s) { s.dead = true; f.fx.puff(s.x, fy, 5); } });
        yield (o.gap || 0.7) * 0.4 / this.speed;
      }
      yield (o.rest === undefined ? 0.9 : o.rest); h.setPose("relax"); yield* h.to({ x: side > 0 ? f.W + 320 : -320, y: fy - 260 }, 0.3, E.in); h.flip = 1; h.x = f.W + 320; yield* h.to({ x: this.homeX, y: this.homeY, pitch: 0.5 }, 0.45, E.out);
    }
    /* the hand lunges to grab. Dash away: it crashes and lies stunned. If it catches the bot: tap fast to break free. o: { dmg: 4 per squeeze, tele: 0.8, squeezes: 4 } */
    *grab(o = {}) {
      const f = this.f, h = this.hand, fy = f.floorY, tele = (o.tele || 0.8) / this.speed, p = f.player; h.setPose("claw"); const side = p.x < f.W * 0.5 ? 1 : (p.x > f.W * 0.75 ? -1 : 1);
      if (side < 0) { yield* h.to({ x: f.W + 320, y: fy - 300 }, 0.3, E.in); h.flip = -1; h.x = -320; }
      yield* h.to({ x: side > 0 ? Math.min(f.W - 80, p.x + 520) : Math.max(80, p.x - 520), y: fy - 150, pitch: 0.1 }, 0.45 / this.speed, E.out); const tx = f.player.x; this.warn(Math.min(tx, h.x) - 120, Math.max(tx, h.x) + 60, tele, { color: 0xb44aff, high: true, y0: 260 }); f.fx.word("DASH!", tx, fy - 260, 50, "#d49aff", tele); h.tremble = 0.5; yield* h.to({ x: h.x + side * 70 }, tele, E.out); h.tremble = 0;
      G.Sfx.play("whoosh", 1); const x0 = h.x, x1 = tx - side * 40 - side * 130; let t = 0, caught = false; const T = 0.16; while (t < T && !caught) { t += G.dt; h.x = G.lerp(x0, x1, Math.min(1, t / T)); const tipX = h.x - 200 * side; const r = f.strike({ x0: Math.min(tipX, tipX + side * 80) - 30, x1: Math.max(tipX, tipX + side * 80) + 30, y1: 210, dmg: this.dmg(3), unblockable: true, from: this, dir: -side }); if (r === "hit") caught = true; yield; }
      if (!caught) { yield* h.to({ x: side > 0 ? 190 : f.W - 190 }, 0.18, E.out); G.Sfx.play("slam", 0.7); f.shake(0.02, 250); f.fx.ring(h.x - side * 190, fy - 120, 260); f.fx.word("CRASH!", h.x - side * 150, fy - 240, 52, "#fff"); this.stun = Math.max(this.stun, o.crash || 1.8); h.setPose("limp"); h.tremble = 1; yield* h.to({ y: fy - 62, pitch: 0.04 }, 0.2, E.in); yield () => this.stun <= 0; h.tremble = 0; }
      else if (p.state !== "ko") {
        this.grabbed = true; p.set("frozen"); p.pending = []; p.rig.play("scared"); h.setPose("grab", 30); let taps = 0; const need = o.taps || 9; f.onAny = () => { taps++; h.kick = 8; G.Sfx.play("tick", 1.4); f.fx.spark(p.x, p.y - 80, 3); }; f.hud.showTip("TAP FAST TO BREAK FREE!", "MASH  J  TO BREAK FREE!", "tap");
        const n = o.squeezes || 4; let k = 0, t2 = 0, y0 = h.y; while (k < n && taps < need && p.hp > 0) { t2 += G.dt; h.y = G.lerp(h.y, fy - 330, Math.min(1, G.dt * 5)); p.x = h.x - 150 * side; p.y = h.y + 150; if (t2 > 0.55) { t2 = 0; k++; h.setPose(k % 2 ? "fist" : "grab", 30); p.hp = Math.max(0, p.hp - this.dmg(o.dmg || 4)); p.rig.flash = 1; G.Sfx.play("hurt", 0.6); f.shake(0.008, 120); if (G.Flow.run) G.Flow.run.damage += this.dmg(o.dmg || 4); } yield; }
        f.onAny = null; f.hud.showTip(null); this.grabbed = false;
        if (p.hp <= 0) { p.takeHit({ dmg: 1, from: this, squash: false }); }
        else if (taps >= need) { p.set("air"); p.vy = -500; p.rig.play("fall"); p.invuln = 1; f.fx.ring(p.x, p.y - 80, 220, 0xffffff); f.fx.word("FREE!", p.x, p.y - 200, 50, "#7dfcff"); G.Sfx.play("parry"); this.stun = Math.max(this.stun, 1.5); h.setPose("open"); h.tremble = 1; yield () => this.stun <= 0; h.tremble = 0; }
        else { h.setPose("open", 40); p.set("knock"); p.vx = -side * 900; p.vy = -500; p.rig.play("knock", { restart: true }); p.invuln = 1.2; G.Sfx.play("whoosh"); yield 0.5; }
      }
      h.setPose("relax"); if (h.flip < 0) { yield* h.to({ x: -340, y: fy - 300 }, 0.3, E.in); h.flip = 1; h.x = f.W + 340; } yield* h.to({ x: this.homeX, y: this.homeY, pitch: 0.5 }, 0.45, E.out);
    }
  };
})(window.G);
