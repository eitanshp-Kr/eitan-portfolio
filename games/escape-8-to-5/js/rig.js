/* BotRig: one bot on the stage. It owns a small canvas that is redrawn every frame from a pose,
   so the bot is always really animated (legs, sword, squash, face), never a held picture.
   rig.play("a1") starts an animation; rig.x / rig.y are the feet in world pixels; rig.facing is 1 or -1. */
(function (G) {
  "use strict";
  const U = 180, OX = 90, OY = 125, E = G.ease, lerp = G.lerp, ramp = G.ramp;
  // Each animation returns the pose at time u (0..1 of its length) and t (seconds since it started).
  const A = {
    idle: { loop: true, dur: 1, f: (u, t, r) => ({ q: 1 + Math.sin(t * 5 + r.seed) * 0.022, s: -34 + Math.sin(t * 3 + r.seed) * 6, armB: Math.sin(t * 3) * 6, l: 0 }) },
    calm: { loop: true, dur: 1, f: (u, t, r) => ({ q: 1 + Math.sin(t * 3 + r.seed) * 0.02, s: 62 + Math.sin(t * 2 + r.seed) * 3, armB: Math.sin(t * 2) * 4, face: "calm" }) },
    talk: { loop: true, dur: 1, f: (u, t, r) => ({ q: 1 + Math.sin(t * 9) * 0.03, s: 40 + Math.sin(t * 5) * 14, armB: Math.sin(t * 6) * 20, face: "talk" }) },
    walk: { loop: true, dur: 0.44, f: (u) => { const a = Math.sin(u * 6.283); return { legA: a, legB: -a, q: 1 + Math.abs(a) * 0.04, l: 5, s: -34 + a * 5, armB: -a * 22 }; } },
    run: { loop: true, dur: 0.3, f: (u) => { const a = Math.sin(u * 6.283); return { legA: a * 1.25, legB: -a * 1.25, q: 1 + Math.abs(a) * 0.07, l: 14, s: -20 + a * 9, armB: -a * 40 }; } },
    back: { loop: true, dur: 0.4, f: (u) => { const a = Math.sin(u * 6.283); return { legA: -a, legB: a, q: 1 + Math.abs(a) * 0.04, l: -5, s: -48, armB: a * 16 }; } },
    // three hits of the chain: down slash, up slash, spinning heavy
    a1: { dur: 0.3, f: (u) => ({ s: u < 0.2 ? lerp(-34, -128, E.out(u / 0.2)) : u < 0.5 ? lerp(-128, 58, E.out3((u - 0.2) / 0.3)) : lerp(58, 20, (u - 0.5) / 0.5), l: u < 0.2 ? -6 : lerp(20, 6, ramp(u, 0.3, 1)), q: u < 0.2 ? 0.94 : lerp(1.1, 1, ramp(u, 0.3, 0.8)), legA: 0.7 * ramp(u, 0.15, 0.4), legB: -0.5 * ramp(u, 0.15, 0.4), armB: -40, face: "mad", snap: 1 }) },
    a2: { dur: 0.3, f: (u) => ({ s: u < 0.18 ? lerp(20, 72, E.out(u / 0.18)) : u < 0.5 ? lerp(72, -118, E.out3((u - 0.18) / 0.32)) : lerp(-118, -60, (u - 0.5) / 0.5), l: u < 0.18 ? 8 : lerp(16, 2, ramp(u, 0.3, 1)), q: u < 0.18 ? 0.9 : lerp(1.14, 1, ramp(u, 0.3, 0.8)), legA: -0.5 * ramp(u, 0.1, 0.4), legB: 0.8 * ramp(u, 0.1, 0.4), armB: 30, face: "mad", snap: 1 }) },
    a3: { dur: 0.46, f: (u) => ({ r: u < 0.15 ? -18 * E.out(u / 0.15) : u < 0.62 ? lerp(-18, 360, E.io((u - 0.15) / 0.47)) : 360, s: u < 0.15 ? -60 : u < 0.62 ? 8 : lerp(8, -30, (u - 0.62) / 0.38), q: u < 0.15 ? 0.82 : u < 0.62 ? 1.12 : lerp(0.86, 1, E.out((u - 0.62) / 0.38)), tuck: u > 0.15 && u < 0.62 ? 0.7 : 0, swordScale: u > 0.12 && u < 0.7 ? 1.25 : 1, face: "mad", snap: 1 }) },
    launch: { dur: 0.42, f: (u) => ({ s: u < 0.2 ? lerp(-30, 78, E.out(u / 0.2)) : lerp(78, -112, E.out3(ramp(u, 0.2, 0.55))), q: u < 0.2 ? lerp(1, 0.72, E.out(u / 0.2)) : lerp(1.3, 1.02, ramp(u, 0.25, 1)), l: lerp(10, -4, u), tuck: ramp(u, 0.3, 0.6) * 0.5, armB: 40, face: "mad", snap: 1 }) },
    air: { dur: 0.3, f: (u) => ({ r: lerp(0, 360, E.out(u)), s: 10, q: 1.08, tuck: 0.8, swordScale: 1.2, face: "mad", snap: 1 }) },
    jump: { loop: true, dur: 1, f: (u, t, r) => ({ q: 1.1, tuck: 0.5, s: -70, armB: -50, l: r.vx * 0.01 }) },
    fall: { loop: true, dur: 1, f: (u, t) => ({ q: 1.08, tuck: 0.2, s: -100 + Math.sin(t * 20) * 6, armB: -80 + Math.sin(t * 22) * 10, legA: Math.sin(t * 18) * 0.4, legB: -Math.sin(t * 18) * 0.4 }) },
    land: { dur: 0.16, f: (u) => ({ q: lerp(0.72, 1, E.back(u)), s: lerp(30, -30, u), armB: 20 }) },
    dash: { dur: 0.24, f: (u) => ({ l: lerp(30, 12, u), q: lerp(0.8, 0.95, u), s: 150, legA: 1.2, legB: -0.9, armB: -70, face: "mad" }) },
    backdash: { dur: 0.24, f: (u) => ({ l: lerp(-26, -6, u), q: lerp(0.84, 0.97, u), s: -50, legA: -1, legB: 0.8, armB: 40, face: "oh" }) },
    block: { loop: true, dur: 1, f: (u, t) => ({ s: -78 + Math.sin(t * 30) * 0.8, l: -6, q: 0.93, armB: 55, legA: -0.4, legB: 0.5, face: "block", swordGlow: 0.5 + Math.sin(t * 12) * 0.2 }) },
    parry: { dur: 0.4, f: (u) => ({ s: lerp(-150, -70, E.elastic(u)), l: lerp(-16, -4, u), q: lerp(0.86, 1, E.out(u)), armB: 60, face: "mad", swordGlow: 1 - u, snap: 1 }) },
    hurt: { dur: 0.32, f: (u) => ({ r: lerp(-30, 0, E.out(u)), q: lerp(0.84, 1, E.back(u)), s: lerp(-150, -40, u), armB: lerp(-90, 0, u), legA: lerp(-0.8, 0, u), legB: lerp(0.9, 0, u), face: "hurt", mouth: 1 - u, snap: 1 }) },
    knock: { loop: true, dur: 0.5, f: (u, t) => ({ r: -t * 620, q: 1.05, tuck: 0.6, s: -140, armB: -120, face: "hurt", mouth: 1, snap: 1 }) },
    ko: { dur: 0.7, hold: true, f: (u, t, r) => ({ r: lerp(-40, -92, E.out(u)), q: 1 + Math.sin(Math.min(1, u * 1.6) * 3.14) * 0.16 * (1 - u), s: -170, armB: -100, legA: 0.5 + Math.sin(t * 3) * 0.1 * (u >= 1 ? 1 : 0), legB: -0.3, face: "ko", tongue: r.tongue, sword: false, lift: -11 * Math.min(1, u * 2) }) },
    squash: { dur: 0.6, hold: true, f: (u) => ({ q: lerp(1, 0.22, E.out3(ramp(u, 0, 0.25))), s: 120, armB: -100, legA: 1.4, legB: -1.4, face: "ko", tongue: true, sword: false }) },
    getup: { dur: 0.45, f: (u) => ({ r: lerp(-92, 0, E.back(u)), q: lerp(0.9, 1, u), s: lerp(-170, -34, u), face: "mad", lift: lerp(-11, 0, u), snap: 1 }) },
    win: { loop: true, dur: 0.56, f: (u, t) => ({ q: 1 + Math.sin(u * 3.1416) * 0.14, s: -96 + Math.sin(t * 14) * 10, armB: -150 + Math.sin(t * 14) * 12, face: "happy", lift: Math.sin(u * 3.1416) * 16, tuck: Math.sin(u * 3.1416) * 0.4 }) },
    charge: { loop: true, dur: 1, f: (u, t) => ({ q: 0.9 + Math.sin(t * 40) * 0.012, s: -96, l: -4, armB: 70, legA: -0.6, legB: 0.6, face: "mad", swordGlow: 1, swordScale: 1.15 + Math.sin(t * 30) * 0.03 }) },
    slashbig: { dur: 0.5, f: (u) => ({ s: lerp(-150, 75, E.out3(ramp(u, 0.05, 0.4))), l: lerp(-10, 26, E.out(ramp(u, 0.05, 0.4))), q: lerp(1.2, 1, u), swordScale: 1.5, swordGlow: 1, legA: 1, legB: -0.8, armB: -60, face: "mad", snap: 1 }) },
    scared: { loop: true, dur: 1, f: (u, t) => ({ q: 0.95 + Math.sin(t * 38) * 0.015, s: -10 + Math.sin(t * 33) * 5, armB: 30 + Math.sin(t * 35) * 8, l: -8, face: "oh", mouth: 0.6, sweat: 1 }) },
    sad: { loop: true, dur: 1, f: (u, t) => ({ q: 0.94 + Math.sin(t * 2) * 0.01, s: 75, armB: 8, l: 6, face: "sad" }) },
    sit: { loop: true, dur: 1, f: (u, t) => ({ q: 0.96 + Math.sin(t * 2.4) * 0.015, s: 50, armB: -10, legA: 1.5, legB: 1.3, face: "calm", sword: false }) },
    slide: { loop: true, dur: 1, f: (u, t) => ({ l: 24 + Math.sin(t * 5) * 3, q: 0.9, s: 150 + Math.sin(t * 9) * 5, legA: 1.1, legB: 0.6, armB: -70 + Math.sin(t * 8) * 8, face: "mad", wind: 0.5 }) },
  };

  G.BotRig = class {
    constructor(scene, kind, o = {}) {
      this.scene = scene; this.kind = kind; this.B = G.BOTS[kind];
      this.pixel = !!o.pixel; this.look = this.pixel ? null : (o.look !== undefined ? o.look : G.lookNow()); this.scale = o.scale || 3; this.res = this.pixel ? 1 : this.scale;   // canvas pixels per bot unit
      this.x = o.x || 0; this.y = o.y || 0; this.facing = o.facing || 1; this.alpha = 1; this.vx = 0; this.seed = Math.random() * 9; this.tongue = Math.random() < 0.5;
      this.key = "rig-" + kind + "-" + (G.BotRig.n = (G.BotRig.n || 0) + 1);
      this.tex = scene.textures.createCanvas(this.key, Math.ceil(U * this.res), Math.ceil(U * this.res));
      if (this.pixel) this.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.img = scene.add.image(0, 0, this.key).setOrigin(OX / U, OY / U).setDepth(o.depth === undefined ? 20 : o.depth);
      this.img.setScale(this.scale / this.res);
      this.shadow = scene.add.ellipse(0, 0, 34 * this.scale, 7 * this.scale, 0x000000, 0.3).setDepth((o.depth === undefined ? 20 : o.depth) - 1);
      this.floor = o.floor === undefined ? null : o.floor;    // where the shadow lies; null: under the feet
      this.cur = G.Art.pose({}); this.over = {}; this.name = ""; this.t = 0; this.u = 0; this.blinkT = 1 + Math.random() * 3; this.life = 0; this.flash = 0; this.trail = []; this.visible = true;
      this.play("idle");
    }
    play(name, o = {}) {
      const a = A[name]; if (!a) { console.warn("no anim", name); return this; }
      if (this.name === name && a.loop && !o.restart) return this;
      this.name = name; this.a = a; this.t = 0; this.u = 0; this.dur = o.dur || a.dur; this.done = false; this.next = o.next || null; return this;
    }
    is(name) { return this.name === name; }
    /* extra pose values laid over the animation, e.g. rig.set({ face: "happy" }); rig.set(null) clears */
    set(over) { this.over = over || {}; return this; }
    update(dt) {
      this.life += dt; this.t += dt; const a = this.a;
      if (a.loop) this.u = (this.t / this.dur) % 1;
      else { this.u = Math.min(1, this.t / this.dur); if (this.u >= 1 && !this.done) { this.done = true; if (!a.hold) this.play(this.next || "idle"); } }
      const target = Object.assign({}, G.Art.DEF, this.a.f(this.u, this.t, this), this.over), c = this.cur, rate = target.snap ? 90 : 22;
      for (const k of ["q", "l", "s", "armB", "legA", "legB", "tuck", "swordScale", "swordGlow", "mouth", "lookX", "lookY"]) c[k] = G.approach(c[k], target[k], rate, dt);
      // the body turn: follow straight when it spins, glide back otherwise
      c.r = target.snap ? target.r : G.approach(c.r % 360, target.r, 18, dt);
      c.face = target.face; c.sword = target.sword; c.tongue = target.tongue; c.crown = target.crown; c.hat = target.hat; c.sweat = target.sweat; c.wind = target.wind; c.glowColor = target.glowColor; c.color = target.color; c.spin = target.spin;
      this.lift = G.approach(this.lift || 0, target.lift || 0, 30, dt);
      this.blinkT -= dt; if (this.blinkT < -0.12) this.blinkT = 1.5 + Math.random() * 3.5; c.blink = this.blinkT < 0 ? 1 : 0;
      c.t = this.life + this.seed; this.flash = Math.max(0, this.flash - dt * 5);
      const tp = this.tip(64), tb = this.tip(36); this.trail.push([tb[0], tb[1], tp[0], tp[1], this.life]); if (this.trail.length > 10) this.trail.shift();
      this.draw();
    }
    /* a point on the blade in world pixels */
    tip(d) { const p = G.Art.tip(this.cur, d); return [this.x + p[0] * this.scale * this.facing, this.y - (this.lift || 0) + p[1] * this.scale]; }
    /* the middle of the body in world pixels */
    get cx() { return this.x; }
    get cy() { return this.y - 30 * this.scale; }
    draw() {
      const img = this.img; if (!this.tex || !this.tex.context || this.dead) return; img.setVisible(this.visible); this.shadow.setVisible(this.visible && this.shadowOn !== false); if (!this.visible) return;
      const c = this.tex.context, s = this.res; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, U * s, U * s); c.setTransform(s, 0, 0, s, OX * s, OY * s);
      if (!(this.look && G.Bot3D && G.Bot3D.draw(c, this.kind, this.cur, this.look, this))) G.Art.bot(c, this.kind, this.cur);   // 3D look in the office and New York, drawn look elsewhere
      if (this.flash > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(255,255,255," + Math.min(1, this.flash).toFixed(2) + ")"; c.fillRect(0, 0, U * s, U * s); c.globalCompositeOperation = "source-over"; }
      this.tex.refresh();
      img.setPosition(this.x, this.y - (this.lift || 0)); img.setFlipX(this.facing < 0); img.setAlpha(this.alpha);
      const fy = this.floor === null ? this.y : this.floor, h = Math.max(0, fy - this.y), k = G.clamp(1 - h / 500, 0.35, 1);
      this.shadow.setPosition(this.x, fy + 2).setScale(k * (this.cur.face === "ko" ? 1.5 : 1), k).setAlpha(0.3 * k * this.alpha);
    }
    setDepth(d) { this.img.setDepth(d); this.shadow.setDepth(d - 1); return this; }
    destroy() { this.dead = true; this.img.destroy(); this.shadow.destroy(); if (this.scene.textures.exists(this.key)) this.scene.textures.remove(this.key); }
  };
  G.BotRig.ANIMS = A;
})(window.G);
