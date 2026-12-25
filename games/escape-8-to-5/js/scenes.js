/* The scenes around the fights: Boot (loading), Title, Cutscene (a little story scene with bubbles), Slide (the glide from one world to the next).

   Cutscene: G.Cutscenes.<name> = { music, base: "#color", build(c) {}, *run(c) {}, update(c, dt) {} }
     inside: c.W, c.floorY, c.actor(kind, {x, y, facing, scale}) → BotRig that is updated for you, c.say(who, text, secs, style),
     c.fx, c.caption("text"), c.shake(), c.flash(). When run ends the game goes on. The SKIP button jumps to the end.
   Slide: step { scene: "Slide", data: { from: "roof", to: "office", bots: ["claude"], title: "THE OFFICE", sub: "WORLD 2" } }
     uses G.Backdrops[from] and G.Backdrops[to]: (scene, parent) → paints that world into the container `parent`, may return { update(dt) }. */
(function (G) {
  "use strict";
  G.Scenes = G.Scenes || [];
  G.Backdrops = G.Backdrops || {};
  G.Preload = G.Preload || [];   // functions (scene) => queue files on scene.load; called in Boot

  // ---------------------------------------------------------------- Boot
  G.Boot = class extends Phaser.Scene {
    constructor() { super("Boot"); }
    preload() {
      const W = this.scale.width, g = this.add.graphics(), t = this.add.text(W / 2, G.H / 2 - 50, "LOADING", { fontFamily: G.FONT2, fontSize: "26px", color: "#7dff9a" }).setOrigin(0.5);
      this.load.on("progress", (v) => { g.clear(); g.lineStyle(3, 0x7dff9a, 1); g.strokeRect(W / 2 - 200, G.H / 2, 400, 22); g.fillStyle(0x7dff9a, 1); g.fillRect(W / 2 - 196, G.H / 2 + 4, 392 * v, 14); });
      this.load.on("loaderror", (f) => console.warn("could not load", f && f.key));
      for (const fn of G.Preload) { try { fn(this); } catch (e) { console.warn(e); } }
      this.txt = t;
    }
    create() {
      G.Save.load(); G.Sfx.on = G.Save.data.sound !== false; G.Flow.build();
      const h = location.hash + location.search, m = (re) => { const r = re.exec(h); return r ? r[1] : null; }, st = m(/stage=([\w-]+)/), cut = m(/cut=([\w-]+)/), step = m(/step=(\d+)/);
      const go = () => { let i = step !== null ? +step : -1; if (st) i = G.Flow.steps.findIndex((s) => s.data && s.data.stage === st); if (cut) i = G.Flow.steps.findIndex((s) => s.data && s.data.name === cut); if (i >= 0) { G.Flow.newRun(); G.Flow.start(this, i); } else this.scene.start("Title"); };
      if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('40px "Bangers"'), new Promise((r) => setTimeout(r, 2500))]).then(go, go); else go();
    }
  };

  // ---------------------------------------------------------------- Title: green rain of letters and forms makes the name; the first tap cuts it with a sword
  const GLYPHS = "0123456789:85AMPM$%#§¶☐☑✓✗".split(""), WORDS = ["OVERTIME", "MEMO", "FORM27B", "DEADLINE", "MONDAY", "REPORT", "MEETING", "8TO5"];
  G.Title = class extends Phaser.Scene {
    constructor() { super("Title"); }
    create() {
      const w = G.fitWidth(); if (w !== this.scale.width) this.scale.setGameSize(w, G.H);
      const W = this.W = this.scale.width, H = G.H; this.cameras.main.setBackgroundColor("#020806"); G.Flow.run = null; G.current = this;
      const CELL = 16, cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL);
      // where the name is: a mask made from the name written big
      const mk = document.createElement("canvas"); mk.width = cols; mk.height = rows; const mc = mk.getContext("2d"), big = document.createElement("canvas"); big.width = W; big.height = H; const bc = big.getContext("2d");
      bc.fillStyle = "#2bff72"; bc.textAlign = "center"; bc.textBaseline = "middle"; bc.font = `${Math.min(300, W * 0.215)}px ${G.FONT}`; bc.fillText("ESCAPE", W / 2, H * 0.26); bc.font = `${Math.min(270, W * 0.19)}px ${G.FONT}`; bc.fillText("THE 8 TO 5", W / 2, H * 0.58); this.big = big;
      mc.drawImage(big, 0, 0, cols, rows); const md = mc.getImageData(0, 0, cols, rows).data; this.mask = new Uint8Array(cols * rows); for (let i = 0; i < cols * rows; i++) this.mask[i] = md[i * 4 + 3] > 110 ? 1 : 0;
      this.cols = cols; this.rows = rows; this.CELL = CELL;
      this.drops = Array.from({ length: cols }, (_, i) => ({ y: -Math.random() * rows * 1.5, v: 14 + Math.random() * 22, word: Math.random() < 0.12 ? G.pick(WORDS) : null }));
      this.lit = new Float32Array(cols * rows); this.when = new Float32Array(cols * rows); for (let i = 0; i < cols * rows; i++) this.when[i] = 0.35 + Math.random() * 1.5 + (i % cols) / cols * 0.5; this.cells = []; for (let i = 0; i < cols * rows; i++) if (this.mask[i]) this.cells.push(i); this.chars = Array.from({ length: cols * rows }, () => G.pick(GLYPHS));
      this.tex = this.textures.exists("title-rain") ? this.textures.get("title-rain") : this.textures.createCanvas("title-rain", W, H);
      if (this.tex.width !== W) { this.textures.remove("title-rain"); this.tex = this.textures.createCanvas("title-rain", W, H); }
      this.rainA = this.add.image(0, 0, "title-rain").setOrigin(0); this.rainB = this.add.image(0, 0, "title-rain").setOrigin(0).setVisible(false);
      this.t = 0; this.cut = false; this.cutT = 0; this.g = this.add.graphics().setDepth(5);
      this.hint = this.add.text(W / 2, H * 0.86, this.sys.game.device.os.desktop ? "CLICK OR PRESS A KEY TO CUT IN" : "TAP TO CUT IN", { fontFamily: G.FONT, fontSize: "40px", color: "#d8ffe0", stroke: "#021a0a", strokeThickness: 7 }).setOrigin(0.5).setDepth(6).setAlpha(0);
      this.sub = this.add.text(W / 2, H * 0.94, "a bot's way out of the system", { fontFamily: G.FONT2, fontSize: "22px", color: "#7dff9a" }).setOrigin(0.5).setDepth(6).setAlpha(0);
      const first = () => { if (this.cut || this.t < 0.6) return; G.Sfx.unlock(); this.doCut(); };
      this.input.on("pointerdown", first); if (this.input.keyboard) this.input.keyboard.on("keydown", (e) => { if (!this.cut) first(); else if (this.menuReady && (e.code === "Enter" || e.code === "Space" || e.code === "KeyJ")) this.choose(this.menu[0].fn); });
      this.menu = []; this.menuReady = false; this.menuShown = false; this.leaving = false; this.hero = null;
      this.fade = this.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x020806, 1).setDepth(50); this.tweens.add({ targets: this.fade, alpha: 0, duration: 400 });
    }
    doCut() {
      const W = this.W, H = G.H; this.cut = true; G.Sfx.play("shing", 1.2); G.Sfx.play("swoosh", 1); G.Sfx.music("title"); this.hint.setVisible(false);
      // two halves of the picture, each behind its own triangle, slide apart along the cut
      const a = { x: -40, y: H * 0.78 }, b = { x: W + 40, y: H * 0.12 }; this.cutA = a; this.cutB = b;
      const m1 = this.make.graphics(), m2 = this.make.graphics(); m1.fillStyle(0xffffff); m1.fillPoints([a, b, { x: W + 40, y: -40 }, { x: -40, y: -40 }], true); m2.fillStyle(0xffffff); m2.fillPoints([a, b, { x: W + 40, y: H + 40 }, { x: -40, y: H + 40 }], true);
      this.m1 = m1; this.m2 = m2; this.rainA.setMask(m1.createGeometryMask()); this.rainB.setVisible(true).setMask(m2.createGeometryMask());
      this.cameras.main.flash(180, 220, 255, 230); this.cameras.main.shake(200, 0.012);
    }
    showMenu() {
      const W = this.W, H = G.H, has = G.Save.data.step > 0 && G.Save.data.step < G.Flow.steps.length, items = [];
      const logo = this.add.text(W / 2, H * 0.2, "ESCAPE THE 8 TO 5", { fontFamily: G.FONT, fontSize: Math.min(120, W * 0.085) + "px", color: "#eafff0", stroke: "#0b3d1c", strokeThickness: 12, padding: { x: 40, y: 40 } }).setOrigin(0.5).setDepth(8).setAlpha(0).setShadow(0, 0, "#38ff7a", 24, true, true); this.tweens.add({ targets: logo, alpha: 1, y: H * 0.22, duration: 500 });
      if (has) items.push(["CONTINUE", () => G.Flow.start(this, G.Save.data.step)]);
      items.push([has ? "NEW GAME" : "START", () => { G.Save.reset(); G.Flow.newRun(); G.Flow.start(this, 0); }]);
      items.push([G.Sfx.on ? "SOUND: ON" : "SOUND: OFF", null]);
      items.forEach(([label, fn], i) => {
        const t = this.add.text(W / 2, H * 0.46 + i * 84, label, { fontFamily: G.FONT, fontSize: i === 0 ? "64px" : "46px", color: "#fff", stroke: "#0b3d1c", strokeThickness: 9 }).setOrigin(0.5).setDepth(8).setAlpha(0).setInteractive({ useHandCursor: true });
        t.on("pointerdown", () => { if (!this.menuReady) return; if (fn) this.choose(fn); else { G.Sfx.setOn(!G.Sfx.on); t.setText(G.Sfx.on ? "SOUND: ON" : "SOUND: OFF"); G.Sfx.play("select"); } });
        this.tweens.add({ targets: t, alpha: 1, duration: 300, delay: 150 + i * 90 }); if (i === 0) this.tweens.add({ targets: t, scale: 1.07, duration: 600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); this.menu.push({ t, fn });
      });
      if (G.Save.data.best) this.add.text(W / 2, H - 36, "BEST SCORE  " + G.Save.data.best, { fontFamily: G.FONT, fontSize: "26px", color: "#7dff9a" }).setOrigin(0.5).setDepth(8);
      this.time.delayedCall(350, () => { this.menuReady = true; });
      // the hero waits below
      this.hero = new G.BotRig(this, "claude", { scale: 3, x: W * 0.16, y: H - 60, depth: 9 }); this.hero.play("idle");
    }
    choose(fn) { if (this.leaving) return; this.leaving = true; G.Sfx.play("select"); G.Sfx.play("ready"); this.tweens.add({ targets: this.fade, alpha: 1, duration: 300, onComplete: () => { if (this.hero) { this.hero.destroy(); this.hero = null; } fn(); } }); }
    update(time, delta) {
      const dt = Math.min(delta, 50) / 1000, c = this.tex.context, W = this.W, H = G.H, CELL = this.CELL, cols = this.cols, rows = this.rows; this.t += dt;
      const dimAll = this.cut ? Math.max(0.25, 1 - this.cutT * 1.2) : 1;
      c.fillStyle = "rgba(2,8,6,0.2)"; c.fillRect(0, 0, W, H); c.font = `bold ${CELL - 2}px monospace`; c.textAlign = "center"; c.textBaseline = "middle";
      for (let i = 0; i < cols; i++) {
        const d = this.drops[i], y0 = Math.floor(d.y); d.y += d.v * dt; const y1 = Math.floor(d.y);
        for (let y = Math.max(0, y0 + 1); y <= y1 && y < rows; y++) { const k = y * cols + i; this.chars[k] = d.word ? d.word[y % d.word.length] : G.pick(GLYPHS); c.fillStyle = "#b8ffc8"; c.fillText(this.chars[k], i * CELL + CELL / 2, y * CELL + CELL / 2); }
        if (d.y > rows + 6) { d.y = -Math.random() * 12; d.v = 14 + Math.random() * 22; d.word = Math.random() < 0.12 ? G.pick(WORDS) : null; }
      }
      if (!this.cut) { c.globalAlpha = 0.085 * G.ramp(this.t, 0.8, 2.6); c.drawImage(this.big, 0, 0); c.globalAlpha = 1; }
      // the letters of the name: each cell lights up at its own moment, then keeps glowing and flickers to other glyphs
      if (!this.cut || this.cutT < 0.8) { for (const k of this.cells) { if (this.t < this.when[k]) continue; const x = k % cols, y = Math.floor(k / cols), fresh = this.t - this.when[k] < 0.25; if (Math.random() < 0.04) this.chars[k] = G.pick(GLYPHS); c.fillStyle = "#04170b"; c.fillRect(x * CELL, y * CELL, CELL, CELL); c.fillStyle = fresh ? "#ffffff" : (x + y + Math.floor(this.t * 3)) % 7 === 0 ? "#b9ffcb" : "#4dff86"; c.fillText(this.chars[k], x * CELL + CELL / 2, y * CELL + CELL / 2); } }
      this.tex.refresh();
      if (!this.cut) { const a = G.ramp(this.t, 2.2, 2.8); this.hint.setAlpha(a * (0.6 + 0.4 * Math.sin(this.t * 4))); this.sub.setAlpha(a); }
      else {
        this.cutT += dt; const u = this.cutT, g = this.g, a = this.cutA, b = this.cutB, off = G.ease.in(G.ramp(u, 0.12, 0.9)) * 900, dx = (b.x - a.x), dy = (b.y - a.y), L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
        this.rainA.setPosition(-nx * off * 0.2 - dx / L * off, -ny * off * 0.2 - dy / L * off); this.rainB.setPosition(nx * off * 0.2 + dx / L * off, ny * off * 0.2 + dy / L * off); this.m1.setPosition(this.rainA.x, this.rainA.y); this.m2.setPosition(this.rainB.x, this.rainB.y);
        g.clear(); if (u < 0.35) { const k = G.ease.out(G.ramp(u, 0, 0.1)); g.lineStyle(14 * (1 - u / 0.35), 0xffffff, 1); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.x + dx * k, a.y + dy * k); g.strokePath(); }
        this.sub.setAlpha(Math.max(0, 1 - u * 3));
        if (u > 0.75 && !this.menuShown) { this.menuShown = true; this.showMenu(); }
        if (u > 1.0 && this.rainB.visible && off >= 899) { this.rainA.clearMask(); this.rainA.setPosition(0, 0).setAlpha(0.35); this.rainB.setVisible(false); this.lit.fill(0); }
      }
      if (this.hero) this.hero.update(dt);
    }
  };

  // ---------------------------------------------------------------- Cutscene
  G.Cutscene = class extends Phaser.Scene {
    constructor() { super("Cutscene"); }
    init(data) { this.def = G.Cutscenes[data.name]; if (!this.def) throw new Error("no cutscene " + data.name); }
    create() {
      const W = this.W = this.scale.width, def = this.def; this.floorY = def.floorY || 585; this.actors = []; this.bubbles = []; this.script = new G.Script(); this.fx = new G.FX(this); this.done = false; this.clock = 0; G.current = this;
      this.cameras.main.setBackgroundColor(def.base || "#05060f");
      if (def.build) def.build(this); if (def.music !== undefined) G.Sfx.music(def.music);
      this.cap = this.add.text(W / 2, G.H - 14, "", { fontFamily: G.FONT, fontSize: "36px", color: "#fff", stroke: G.INK, strokeThickness: 8, align: "center", wordWrap: { width: W - 200 } }).setOrigin(0.5, 1).setDepth(70).setScrollFactor(0);
      const skip = this.add.text(W - 28, 30, "SKIP ▸▸", { fontFamily: G.FONT, fontSize: "30px", color: "#fff", stroke: G.INK, strokeThickness: 6 }).setOrigin(1, 0).setDepth(95).setScrollFactor(0).setAlpha(0.8).setInteractive({ useHandCursor: true }); skip.on("pointerdown", () => this.end());
      this.input.on("pointerdown", () => { G.Sfx.unlock(); this.tapped = true; }); if (this.input.keyboard) this.input.keyboard.on("keydown", (e) => { G.Sfx.unlock(); if (e.code === "Escape" || e.code === "Enter") this.end(); else this.tapped = true; });
      this.fade = this.add.rectangle(W / 2, G.H / 2, W + 40, G.H + 40, 0x05060f, 1).setDepth(90).setScrollFactor(0); this.tweens.add({ targets: this.fade, alpha: 0, duration: 350 });
      const self = this; this.script.run((function* () { yield* def.run(self); self.end(); })());
      this.events.once("shutdown", () => { for (const a of this.actors) a.destroy(); this.fx.destroy(); if (def.destroy) def.destroy(this); });
    }
    actor(kind, o = {}) { const r = new G.BotRig(this, kind, Object.assign({ scale: 3, floor: this.floorY, y: this.floorY, depth: 20 }, o)); this.actors.push(r); return r; }
    say(who, text, life, style) { let b = this.bubbles.find((o) => !o.live); if (!b) { b = new G.Bubble(this); this.bubbles.push(b); } return b.show(who, text, life === undefined ? Math.max(1.6, text.length * 0.07) : life, style); }
    /* say and wait until it has been read (or tapped away) */
    *talk(who, text, style) { const life = Math.max(1.5, text.length * 0.075); const b = this.say(who, text, life + 0.4, style); if (who.play && style !== "think") { who.play("talk"); } this.tapped = false; let t = 0; yield () => { t += G.dt; return t >= life || (this.tapped && t > 0.25); }; b.hide(); if (who.play && who.is("talk")) who.play("calm"); }
    /* glide an actor to x in secs with an animation */
    *move(rig, x, secs, anim = "run", after = "idle") { const x0 = rig.x; rig.facing = x >= x0 ? 1 : -1; rig.play(anim); let t = 0; while (t < secs) { t += G.dt; rig.x = G.lerp(x0, x, Math.min(1, t / secs)); yield; } rig.play(after); }
    caption(text) { this.cap.setText(text || ""); }
    shake(amount = 0.01, ms = 200) { this.cameras.main.shake(ms, amount, true); }
    flash(color = 0xffffff, alpha = 0.7, ms = 250) { const r = this.add.rectangle(this.W / 2, G.H / 2, this.W + 40, G.H + 40, color, alpha).setDepth(85).setScrollFactor(0); this.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() }); }
    end() { if (this.done) return; this.done = true; this.tweens.add({ targets: this.fade, alpha: 1, duration: 280, onComplete: () => G.Flow.next(this) }); }
    update(time, delta) { const dt = Math.min(delta, 50) / 1000; this.clock += dt; if (!this.done) this.script.update(dt); for (const a of this.actors) a.update(dt); this.fx.update(dt); for (const b of this.bubbles) b.update(dt); if (this.def.update) this.def.update(this, dt); }
  };

  // ---------------------------------------------------------------- Slide: the bot glides on and the world changes around it
  G.Slide = class extends Phaser.Scene {
    constructor() { super("Slide"); }
    init(data) { this.d = data; }
    create() {
      const W = this.W = this.scale.width, H = G.H, d = this.d; G.current = this; this.t = 0; this.done = false; this.cameras.main.setBackgroundColor("#05060f");
      this.A = this.add.container(0, 0); this.B = this.add.container(W, 0); this.ups = [];
      for (const [id, box] of [[d.from, this.A], [d.to, this.B]]) { const fn = G.Backdrops[id]; if (fn) { try { const r = fn(this, box); if (r && r.update) this.ups.push(r); } catch (e) { console.warn("backdrop", id, e); } } }
      this.A.setDepth(1); this.B.setDepth(1);
      this.lines = this.add.graphics().setDepth(30); this.fx = new G.FX(this);
      const bots = d.bots || ["claude"], floor = d.floorY || 585; this.rigs = bots.map((k, i) => { const r = new G.BotRig(this, k, { scale: 3, x: -120 - i * 130, y: floor, floor, depth: 20 }); r.play("slide"); return r; }); this.floor = floor;
      this.title = this.add.text(W / 2, 250, d.title || "", { fontFamily: G.FONT, fontSize: "110px", color: "#fff", stroke: G.INK, strokeThickness: 12 }).setOrigin(0.5).setDepth(60).setAlpha(0);
      this.subT = this.add.text(W / 2, 160, d.sub || "", { fontFamily: G.FONT, fontSize: "40px", color: "#ffe27a", stroke: G.INK, strokeThickness: 8 }).setOrigin(0.5).setDepth(60).setAlpha(0);
      this.fade = this.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x05060f, 1).setDepth(90); this.tweens.add({ targets: this.fade, alpha: 0, duration: 300 });
      G.Sfx.play("whoosh", 1); if (d.music !== undefined) G.Sfx.music(d.music);
      this.input.on("pointerdown", () => { G.Sfx.unlock(); if (this.t > 0.8) this.t = Math.max(this.t, 3.3); });
      this.events.once("shutdown", () => { for (const r of this.rigs) r.destroy(); this.fx.destroy(); });
    }
    update(time, delta) {
      const dt = Math.min(delta, 50) / 1000, W = this.W, H = G.H; this.t += dt; const t = this.t, u = G.ease.io(G.ramp(t, 0.5, 2.6));
      this.A.x = -W * u; this.B.x = W - W * u; for (const r of this.ups) r.update(dt);
      this.rigs.forEach((r, i) => { const inX = G.lerp(-120 - i * 130, W * 0.42 - i * 130, G.ease.out(G.ramp(t, 0, 0.7))), outX = G.ease.in(G.ramp(t, 3.0, 3.6)) * (W * 0.8); r.x = inX + outX + Math.sin(t * 3 + i) * 10; r.y = this.floor; r.update(dt); if (Math.random() < 0.5) this.fx.puff(r.x - 40, this.floor, 1, 1.4); });
      const g = this.lines; g.clear(); const sp = Math.sin(G.ramp(t, 0.3, 2.9) * Math.PI); for (let i = 0; i < 26; i++) { const y = (i * 97 + 31) % H, x = W - ((t * (1500 + i * 60) + i * 211) % (W + 500)); g.fillStyle(0xffffff, 0.35 * sp); g.fillRect(x, y, 180 + (i % 4) * 90, 3); }
      const a = G.ramp(t, 1.5, 2.0) * (1 - G.ramp(t, 3.1, 3.5)); this.title.setAlpha(a).setScale(1.3 - 0.3 * G.ease.out(G.ramp(t, 1.5, 2.1))); this.subT.setAlpha(a);
      this.fx.update(dt);
      if (t > 3.6 && !this.done) { this.done = true; this.tweens.add({ targets: this.fade, alpha: 1, duration: 250, onComplete: () => G.Flow.next(this) }); }
    }
  };
})(window.G);
