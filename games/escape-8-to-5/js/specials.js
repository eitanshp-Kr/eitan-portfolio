/* The special attack of each bot and the triple attack of the last world.
   A special: the screen darkens, the bot's cut-in slides across, then its attack hits every enemy on the stage. */
(function (G) {
  "use strict";
  const hitAll = (f, p, dmg, o = {}) => { let any = false; for (const e of f.enemies) { if (!e.hittable()) continue; if (e.takeHit(dmg * (f.def.dmgScale || 1), Object.assign({ special: true, heavy: true, dir: G.sign(e.x - p.x) || 1, from: p }, o))) { any = true; const y = e.y - Math.min(e.h * 0.5, 130); f.fx.spark(e.x, y, 22, 1.5, o.colors); f.fx.ring(e.x, y, 200, (o.colors || [0xffffff])[0], 0.35); } } if (any) { f.onHit(p, true); f.fx.hitWord(f.W * 0.6, f.floorY - 200, true); } return any; };
  const center = (f) => { const es = f.enemies.filter((e) => e.hittable()); if (!es.length) return { x: f.W * 0.65, y: f.floorY - 120 }; const e = es[0]; return { x: e.x, y: e.y - Math.min(e.h * 0.5, 150) }; };
  function* cutIn(f, kinds, title) {
    const W = f.W, H = G.H, sc = f, objs = [], col = G.hex(G.BOTS[kinds[0]].color);
    const dim = sc.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x05060f, 0).setDepth(15); f.specialDim = dim; sc.tweens.add({ targets: dim, alpha: 0.72, duration: 120 });
    const band = sc.add.graphics().setDepth(70).setScrollFactor(0); objs.push(band);
    const rigs = kinds.map((k, i) => { const r = new G.BotRig(sc, k, { scale: 6, depth: 72, x: -300, y: H * 0.5 + 230 + i * 6 }); r.shadowOn = false; r.img.setScrollFactor(0); r.play("slashbig", { dur: 0.7 }); r.set({ face: "mad", swordGlow: 1 }); return r; });
    const t = sc.add.text(W + 500, H * 0.5 + 10, title, { fontFamily: G.FONT, fontSize: "92px", color: "#fff", stroke: G.INK, strokeThickness: 12 }).setOrigin(0.5).setDepth(73).setScrollFactor(0); objs.push(t);
    G.Sfx.play("special"); let a = 0; const LIFE = 0.85;
    while (a < LIFE) {
      const u = a / LIFE, e = G.ease.out3(Math.min(1, u * 3)), out = G.ease.in3(G.ramp(u, 0.8, 1)), h = 250 * e * (1 - out);
      band.clear(); band.fillStyle(col, 0.95); band.beginPath(); band.moveTo(0, H / 2 - h / 2 + 40); band.lineTo(W, H / 2 - h / 2 - 40); band.lineTo(W, H / 2 + h / 2 - 40); band.lineTo(0, H / 2 + h / 2 + 40); band.closePath(); band.fillPath();
      band.fillStyle(0xffffff, 0.9); for (let i = 0; i < 12; i++) { const y = H / 2 - h / 2 + (i + 0.5) * h / 12, x = ((a * 2600 + i * 317) % (W + 400)) - 200; band.fillRect(x, y - 1.5, 150 + (i % 3) * 80, 3); }
      rigs.forEach((r, i) => { r.x = G.lerp(-300, W * 0.2 + i * 150, e) + u * 60 + out * W; r.update(G.dt); r.img.setAlpha(1 - out); });
      t.setX(G.lerp(W + 500, W * 0.62, e) - u * 50 - out * W).setAlpha(1 - out);
      yield; a += G.dt;
    }
    for (const o of objs) o.destroy(); for (const r of rigs) r.destroy();
  }
  const begin = (f, p) => { p.set("special"); p.invuln = 99; p.wantBlock = false; p.pending = []; f.frozen = true; f.hud.showTipHold = true; };
  function* end(f, p) { f.tweens.add({ targets: f.specialDim, alpha: 0, duration: 200, onComplete: ((d) => () => d.destroy())(f.specialDim) }); yield 0.12; f.frozen = false; p.invuln = 0.6; p.set(p.onGround ? "idle" : "air"); p.rig.set(null); p.rig.play(p.onGround ? "idle" : "fall"); f.specialOn = false; }

  const ATTACK = {
    // Claude: four giant cuts, one for each element, then a burst
    *claude(f, p) {
      const els = [[0xff5a2a, "FIRE"], [0x3cb8ff, "WATER"], [0xffd23a, "EARTH"], [0x74f08a, "WIND"]], c = center(f); p.facing = G.sign(c.x - p.x) || 1; p.x = G.clamp(c.x - p.facing * 260, 80, f.W - 80);
      for (let i = 0; i < 4; i++) { const [col, name] = els[i]; p.rig.set({ glowColor: "#" + col.toString(16).padStart(6, "0"), swordGlow: 1 }); p.rig.play(i % 2 ? "a2" : "slashbig", { restart: true, dur: 0.24 }); G.Sfx.play("shing", 0.8); yield 0.08; const a = [-0.5, 0.6, -1.1, 0.2][i]; f.fx.slash(c.x, c.y, a, 620, col, 0.3); f.fx.slash(c.x, c.y, a, 560, 0xffffff, 0.18); f.fx.word(name, c.x + G.rnd(-140, 140), c.y - 120 - i * 26, 50, "#" + col.toString(16).padStart(6, "0")); hitAll(f, p, 20, { colors: [col, 0xffffff] }); f.flash(col, 0.25, 160); yield 0.17; }
      p.rig.play("charge"); yield 0.18; p.rig.play("slashbig", { restart: true }); G.Sfx.play("boom"); f.fx.ring(c.x, c.y, 520, 0xffffff, 0.6); for (const [col] of els) f.fx.spark(c.x, c.y, 16, 2, [col]); hitAll(f, p, 34); f.flash(0xffffff, 0.7, 300); f.shake(0.03, 400); yield 0.45;
    },
    // Grok: jumps, calls three bolts of lightning down, and lands with a boom
    *grok(f, p) {
      const c = center(f), y0 = p.y; p.rig.play("launch", { restart: true, next: "charge" }); G.Sfx.play("jump"); for (let a = 0; a < 0.3; a += G.dt) { p.y = y0 - 330 * G.ease.out(a / 0.3); yield; }
      for (let i = 0; i < 3; i++) { for (const e of f.enemies.filter((q) => q.hittable())) { let x = e.x + G.rnd(-40, 40), y = -20; const ty = e.y - e.h * 0.4; while (y < ty) { const nx = x + G.rnd(-60, 60), ny = Math.min(ty, y + G.rnd(50, 110)); f.fx.beam(x, y, nx, ny, 22, 0x9fd0ff, 0.28); x = nx; y = ny; } f.fx.ring(x, ty, 240, 0x9fd0ff, 0.4); } G.Sfx.play("zap"); hitAll(f, p, 26, { colors: [0x9fd0ff, 0xffffff, 0x5a8cff] }); f.flash(0xcfe2ff, 0.6, 180); f.shake(0.025, 250); yield 0.26; }
      p.rig.play("fall"); const tx = G.clamp(c.x - 150, 80, f.W - 80), x0 = p.x, ya = p.y; for (let a = 0; a < 0.18; a += G.dt) { const u = a / 0.18; p.y = G.lerp(ya, f.floorY, u * u); p.x = G.lerp(x0, tx, u); yield; }
      p.y = f.floorY; p.rig.play("land", { restart: true }); G.Sfx.play("slam"); f.fx.ring(p.x, f.floorY - 10, 420, 0x9fd0ff, 0.5); f.fx.puff(p.x, f.floorY, 16, 2); hitAll(f, p, 32, { colors: [0x9fd0ff, 0xffffff] }); f.shake(0.03, 400); yield 0.4;
    },
    // Muse: too fast to see — she crosses the enemy again and again, each pass leaves a beam
    *muse(f, p) {
      const c = center(f), col = 0x4dffc3; p.y = f.floorY;
      for (let i = 0; i < 6; i++) { const from = c.x + (i % 2 ? 330 : -330), to = c.x + (i % 2 ? -330 : 330), yy = f.floorY - (i % 3) * 60; p.facing = i % 2 ? -1 : 1; p.rig.play("dash", { restart: true, dur: 0.2 }); G.Sfx.play("dash"); for (let a = 0; a < 0.09; a += G.dt) { p.x = G.clamp(G.lerp(from, to, a / 0.09), 40, f.W - 40); p.y = yy; if (Math.random() < 0.8) f.fx.ghost(p.rig, col, 0.3); yield; } f.fx.beam(G.clamp(from, 0, f.W), yy - 90, G.clamp(to, 0, f.W), yy - 90, 26, col, 0.3); hitAll(f, p, 15, { colors: [col, 0xffffff] }); yield 0.05; }
      p.y = f.floorY; p.x = G.clamp(c.x - 280, 80, f.W - 80); p.facing = 1; p.rig.play("slashbig", { restart: true }); yield 0.12; G.Sfx.play("beam"); f.fx.beam(p.x + 60, c.y, f.W + 50, c.y, 90, col, 0.5); hitAll(f, p, 36, { colors: [col, 0xffffff] }); f.flash(0xcffff0, 0.6, 250); f.shake(0.028, 400); yield 0.5;
    },
  };
  G.Specials = {
    hitAll, cutIn,
    *run(f, p) { begin(f, p); yield* cutIn(f, [p.kind], p.B.special + "!"); p.rig.set({ swordGlow: 1 }); yield* ATTACK[p.kind](f, p); yield* end(f, p); },
    // the three together: time stops, each cuts from its own side, then one blast
    *triple(f) {
      const p = f.player; begin(f, p); yield* cutIn(f, f.team.map((q) => q.kind), "TRIPLE STRIKE!"); const c = center(f), others = f.team.filter((q) => q !== p), guests = others.map((q, i) => { const r = new G.BotRig(f, q.kind, { scale: f.def.botScale || 3, pixel: !!f.def.pixel, depth: 23, floor: f.floorY, x: c.x + (i ? 300 : -40), y: i ? f.floorY : f.floorY - 330, facing: i ? -1 : 1 }); f.fx.follow(r, G.hex(q.B.color)); return r; });
      p.facing = 1; p.x = G.clamp(c.x - 300, 80, f.W - 80); p.y = f.floorY; const all = [p.rig, ...guests], cols = [p, ...others].map((q) => G.hex(q.B.color));
      for (let k = 0; k < 3; k++) { for (let i = 0; i < 3; i++) { all[i].play(k % 2 ? "a2" : "slashbig", { restart: true, dur: 0.22 }); } G.Sfx.play("shing"); let a = 0; while (a < 0.08) { for (const r of guests) r.update(G.dt); a += G.dt; yield; } for (let i = 0; i < 3; i++) f.fx.slash(c.x, c.y, [-0.6, 0.7, 1.57][i] + k * 0.3, 640, cols[i], 0.3); hitAll(f, p, 40, { colors: cols }); f.flash(cols[k], 0.3, 150); a = 0; while (a < 0.2) { for (const r of guests) r.update(G.dt); a += G.dt; yield; } }
      for (const r of all) r.play("charge"); let a = 0; while (a < 0.35) { for (const r of guests) r.update(G.dt); a += G.dt; yield; }
      for (const r of all) r.play("slashbig", { restart: true }); G.Sfx.play("boom"); G.Sfx.play("beam"); f.fx.ring(c.x, c.y, 700, 0xffffff, 0.7); for (const col of cols) { f.fx.spark(c.x, c.y, 30, 2.4, [col, 0xffffff]); f.fx.ring(c.x, c.y, 460, col, 0.5); } hitAll(f, p, 150, { colors: cols, triple: true }); f.flash(0xffffff, 0.9, 400); f.shake(0.04, 600);
      a = 0; while (a < 0.6) { for (const r of guests) { r.alpha = 1 - a / 0.6; r.update(G.dt); } a += G.dt; yield; } for (const r of guests) { f.fx.unfollow(r); r.destroy(); } yield* end(f, p);
    },
  };
  // ====================================================================================================================
  // The two small charged moves. Each has its own glass (f.volley, f.rage: 0..100), filled by the same things that fill
  // the special glass (see Player.gain in fight.js) at its own rate, and its own small button (hud.js) and key (input.js).
  //   SWORD VOLLEY: a fan of swords of light opens behind the bot, turns to the enemy and flies off one after another.
  //   RAGE: for a few seconds the bot's ordinary hits are stronger and come out faster. It belongs to the fight, so in
  //         a team fight it stays with whichever bot is out.
  // ====================================================================================================================
  const VOLLEY = { rate: 1.3, n: 5, dmg: 10, last: 14, speed: 2100, pop: 0.06, aim: 0.34, launch: 0.5, gap: 0.07, R: 125 };   // 5 swords: 4 x 10 + 14 = 54 (a special does 110 to 126)
  const RAGE = { rate: 0.7, time: 6, dmg: 1.6, fast: 0.7, wind: 0.32 };
  const RO = {}, roFor = (q) => RO[q.kind] || (RO[q.kind] = { face: "mad", swordGlow: 0.8, glowColor: q.B.color }), bare = (o) => { for (const k in o) return false; return true; }, RAGE_STATES = ["idle", "walk", "attack", "launch", "air", "dash"];
  const startMove = (f, p, inv) => { p.set("move"); p.invuln = Math.max(p.invuln, inv); p.wantBlock = false; p.pending = []; p.buffer = false; p.vx = 0; p.vy = 0; f.moveOn = true; };
  const endMove = (f, p) => { f.moveOn = false; if (p.state !== "move") return; if (p.onGround) { p.set("idle"); p.rig.play("idle"); } else { p.set("air"); p.rig.play("fall"); } };
  /* where a sword at (x, y) should point: at the nearest enemy in front of the bot, but never steeper than about 43 degrees */
  const aimAngle = (f, b, x, y) => { let best = null, bd = 1e9; for (const e of f.enemies) { if (!e.hittable()) continue; const dx = (e.x - b.p.x) * b.dir; if (dx < -e.halfW) continue; if (dx < bd) { bd = dx; best = e; } } let a = 0; if (best) a = G.clamp(Math.atan2(best.y - Math.min(best.h * 0.5, 130) - y, Math.abs(best.x - x) + 40), -0.75, 0.75); return b.dir > 0 ? a : Math.PI - a; };
  const turn = (a, b, t) => { let d = (b - a) % 6.2832; if (d > 3.1416) d -= 6.2832; else if (d < -3.1416) d += 6.2832; return a + d * t; };
  /* one sword of light. (x, y) is its middle, a its angle, s its size, tail the length of the light it drags */
  function drawBlade(g, x, y, a, s, col, px, tail, alpha) {
    const ca = Math.cos(a), sa = Math.sin(a);
    if (px) {   // pixel world: a row of blocks on the 4 px grid
      const n = 7, B = Math.max(4, Math.round(12 * s / 4) * 4), q = (v) => Math.round(v / 4) * 4;
      for (let j = 0; j < 4 && tail > 0; j++) { const d = -n * B / 2 - (j + 0.5) * tail / 4; g.fillStyle(j % 2 ? 0xffffff : col, alpha * 0.6 * (1 - j / 4)); g.fillRect(q(x + ca * d - B / 2), q(y + sa * d - B / 2), B, B); }
      for (let j = 0; j < n; j++) { const d = (j - (n - 1) / 2) * B; g.fillStyle(col, alpha * 0.35); g.fillRect(q(x + ca * d - B), q(y + sa * d - B), B * 2, B * 2); }
      for (let j = 0; j < n; j++) { const d = (j - (n - 1) / 2) * B, bx = q(x + ca * d - B / 2), by = q(y + sa * d - B / 2); if (j === 1) { g.fillStyle(0xffffff, alpha); g.fillRect(q(bx - sa * B), q(by + ca * B), B, B); g.fillRect(q(bx + sa * B), q(by - ca * B), B, B); } g.fillStyle(j >= n - 2 || j === 1 ? 0xffffff : j < 1 ? 0x17203a : col, alpha); g.fillRect(bx, by, B, B); }
      return;
    }
    const L = 86 * s, w = 9 * s, poly = (k, t0, c, al) => { g.fillStyle(c, al); g.beginPath(); g.moveTo(x + ca * (L / 2 + t0), y + sa * (L / 2 + t0)); g.lineTo(x + ca * (L / 2 - 20 * s) - sa * w * k, y + sa * (L / 2 - 20 * s) + ca * w * k); g.lineTo(x - ca * (L / 2 - 16 * s) - sa * w * k * 0.8, y - sa * (L / 2 - 16 * s) + ca * w * k * 0.8); g.lineTo(x - ca * (L / 2 - 16 * s) + sa * w * k * 0.8, y - sa * (L / 2 - 16 * s) - ca * w * k * 0.8); g.lineTo(x + ca * (L / 2 - 20 * s) + sa * w * k, y + sa * (L / 2 - 20 * s) - ca * w * k); g.closePath(); g.fillPath(); };
    if (tail > 0) { const bx = x - ca * (L / 2 - 16 * s), by = y - sa * (L / 2 - 16 * s); g.fillStyle(col, alpha * 0.4); g.beginPath(); g.moveTo(bx - sa * w * 1.5, by + ca * w * 1.5); g.lineTo(bx - ca * tail, by - sa * tail); g.lineTo(bx + sa * w * 1.5, by - ca * w * 1.5); g.closePath(); g.fillPath(); g.fillStyle(0xffffff, alpha * 0.5); g.beginPath(); g.moveTo(bx - sa * w * 0.5, by + ca * w * 0.5); g.lineTo(bx - ca * tail * 0.6, by - sa * tail * 0.6); g.lineTo(bx + sa * w * 0.5, by - ca * w * 0.5); g.closePath(); g.fillPath(); }
    poly(2.1, 10 * s, col, alpha * 0.3); poly(1.15, 0, col, alpha); poly(0.45, -8 * s, 0xffffff, alpha);
    const gx = x - ca * (L / 2 - 16 * s), gy = y - sa * (L / 2 - 16 * s); g.lineStyle(5 * s, 0xffffff, alpha); g.beginPath(); g.moveTo(gx - sa * w * 2, gy + ca * w * 2); g.lineTo(gx + sa * w * 2, gy - ca * w * 2); g.strokePath(); g.lineStyle(4 * s, col, alpha); g.beginPath(); g.moveTo(gx, gy); g.lineTo(x - ca * L / 2, y - sa * L / 2); g.strokePath();
  }
  function bladeHit(f, b, e) {
    const p = b.p, d = Math.cos(b.a) < 0 ? -1 : 1, ok = e.takeHit(b.dmg * (f.def.dmgScale || 1), { heavy: b.heavy, dir: d, from: p, type: "volley", volley: true });
    f.fx.spark(b.x, b.y, b.heavy ? 18 : 10, b.heavy ? 1.4 : 1, [b.col, 0xffffff]); f.fx.ring(b.x, b.y, b.heavy ? 200 : 110, b.col, 0.3); f.fx.slash(b.x, b.y, b.a + 1.57, b.heavy ? 230 : 150, 0xffffff, 0.16);
    if (ok) { f.onHit(p, b.heavy); f.fx.hitWord(b.x, b.y, b.heavy); } else G.Sfx.play("clang", 0.5, 1.5);
  }
  function updateBlades(f, dt) {
    const g = f.bladeG, px = !!f.def.pixel, V = VOLLEY;
    for (let i = f.blades.length - 1; i >= 0; i--) {
      const b = f.blades[i], p = b.p; b.t += dt;
      if (b.t < 0) continue;   // not out yet
      if (b.phase === 0) {
        if (p.state !== "move" || f.over) { b.phase = 2; b.fz = 0; }   // the bot was torn out of the move: the swords that wait go out
        else {
          const u = Math.min(1, b.t / 0.22), R = V.R * G.ease.back(u), ph = (160 - b.k * 28) * Math.PI / 180, cx = p.x, cy = p.y - 92, bob = Math.sin(f.clock * 9 + b.i * 1.3) * 4;
          let x = cx + b.dir * Math.cos(ph) * R, y = cy - Math.sin(ph) * R + bob; const out = Math.atan2(-Math.sin(ph), b.dir * Math.cos(ph)), lt = V.launch + b.i * V.gap;
          const au = G.ease.io(G.ramp(b.t + b.i * V.pop, V.aim, V.launch)), aim = aimAngle(f, b, x, y); b.a = turn(out, aim, au);
          const back = G.ease.out(G.ramp(b.t + b.i * V.pop, lt - 0.13, lt)) * 20; x -= Math.cos(b.a) * back; y -= Math.sin(b.a) * back; b.x = x; b.y = y; b.s = 0.25 + 0.75 * G.ease.back(u);
          if (b.t + b.i * V.pop >= lt) { b.phase = 1; b.age = 0; b.s = 1; G.Sfx.play("swoosh", 0.6); G.Sfx.play("shing", 0.35); f.fx.spark(x, y, 4, 0.6, [b.col, 0xffffff]); }
          drawBlade(g, b.x, b.y, b.a, b.s, b.col, px, 0, Math.min(1, b.t / 0.1));
        }
      }
      if (b.phase === 1) {
        b.age += dt; const sp = G.lerp(420, V.speed, G.ease.out(Math.min(1, b.age / 0.14))), dist = sp * dt, n = Math.max(1, Math.ceil(dist / 40)), sx = Math.cos(b.a) * dist / n, sy = Math.sin(b.a) * dist / n; let hit = null;
        for (let k = 0; k < n && !hit; k++) { b.x += sx; b.y += sy; for (const e of f.enemies) if (e.hittable() && Math.abs(e.x - b.x) < e.halfW + 16 && b.y > e.y - e.h - 16 && b.y < e.y + 16) { hit = e; break; } }
        if (hit) { bladeHit(f, b, hit); f.blades.splice(i, 1); continue; }
        if (b.age > 1.4 || b.x < -140 || b.x > f.W + 140 || b.y < -140 || b.y > f.floorY + 30) { if (b.y > f.floorY) f.fx.puff(b.x, f.floorY, 3); f.blades.splice(i, 1); continue; }
        drawBlade(g, b.x, b.y, b.a, 1, b.col, px, Math.min(200, sp * 0.085), 1);
      } else if (b.phase === 2) { b.fz += dt; const u = b.fz / 0.18; if (u >= 1) { f.blades.splice(i, 1); continue; } b.y -= 60 * dt; drawBlade(g, b.x, b.y, b.a, b.s * (1 - u * 0.6), b.col, px, 0, 1 - u); }
    }
  }
  function endRage(f, quiet) {
    if (f.rageT <= 0) return; f.rageT = 0; const p = f.player; for (const q of f.team) if (q.rig.over === RO[q.kind]) q.rig.set(null);
    if (!quiet) { const col = G.hex(p.B.color); f.fx.puff(p.x, p.y - 70, 7, 1.1, col); f.fx.ring(p.x, p.y - 90, 110, col, 0.25); G.Sfx.play("pop", 0.8); }
  }
  function updateRage(f, dt, real) {
    const p = f.player, ga = f.auraG, gf = f.bladeG, px = !!f.def.pixel, col = G.hex(p.B.color), cx = p.x, fy = p.y, T = f.clock;
    if (f.rageT > 0 && !f.specialOn) { const before = f.rageT; f.rageT -= dt; if (f.rageT <= 0) { f.rageT = 0.0001; endRage(f); } else if (f.rageT < 2 && Math.ceil(before) !== Math.ceil(f.rageT)) G.Sfx.play("tick", 1.2); }
    // the mad face and the glowing sword, only while the bot is free (a stage's own pose always wins)
    for (const q of f.team) { const mine = q.rig.over === RO[q.kind], want = f.rageT > 0 && q === p && f.controllable && !f.won && !f.over && RAGE_STATES.includes(q.state); if (want && !mine) { if (bare(q.rig.over)) q.rig.set(roFor(q)); } else if (!want && mine) q.rig.set(null); }
    // winding up: rings of light close in on the bot
    if (f.rageIn > 0) { const u = f.rageIn; for (let k = 0; k < 3; k++) { const v = (u * 1.4 + k / 3) % 1, r = G.lerp(230, 30, G.ease.in(v)); ga.lineStyle(3 + 7 * v, k === 1 ? 0xffffff : col, 0.2 + 0.7 * v); if (px) ga.strokeRect(cx - r, fy - 92 - r * 0.6, r * 2, r * 1.2); else ga.strokeEllipse(cx, fy - 92, r * 2, r * 2); } }
    if (f.rageT <= 0 || !p.rig.visible || f.won || p.state === "special" || p.state === "frozen" || p.state === "ko") return;   // no flames over a scripted moment
    const left = f.rageT, fade = left < 1.5 ? 0.45 + 0.55 * Math.abs(Math.sin(left * 14)) : 1, pulse = 1 + Math.sin(T * 11) * 0.08, k = (f.def.botScale || 3) / 3;
    // behind the bot: a glow and tongues of flame that rise and thin out
    ga.fillStyle(col, 0.3 * fade); if (px) ga.fillRect(Math.round((cx - 70 * k) / 4) * 4, Math.round((fy - 190 * k) / 4) * 4, 140 * k, 190 * k); else { ga.fillEllipse(cx, fy - 84 * k, 230 * k * pulse, 270 * k * pulse); ga.fillStyle(0xffffff, 0.12 * fade); ga.fillEllipse(cx, fy - 84 * k, 170 * k * pulse, 210 * k * pulse); }
    ga.fillStyle(col, 0.4 * fade); if (px) ga.fillRect(cx - 64 * k, fy - 4, 128 * k, 12); else ga.fillEllipse(cx, fy + 2, 170 * k * pulse, 20);
    for (let i = 0; i < 11; i++) {
      const u = (T * 1.5 + i * 0.37) % 1, side = Math.sin(i * 2.4), x = cx + side * (92 - 40 * u) * k + Math.sin(T * 8 + i * 1.9) * 6, y = fy - 6 - (30 + 230 * u) * k * (0.7 + 0.3 * Math.abs(Math.cos(i * 1.7))), s = (36 - 24 * u) * k, al = (1 - u * u) * 0.9 * fade;
      ga.fillStyle(i % 3 === 0 ? 0xffffff : col, al);
      if (px) { const q = Math.max(4, Math.round(s / 4) * 4); ga.fillRect(Math.round((x - q / 2) / 4) * 4, Math.round((y - q / 2) / 4) * 4, q, q); }
      else { ga.beginPath(); ga.moveTo(x - s * 0.5, y + s * 0.6); ga.lineTo(x + Math.sin(T * 13 + i) * s * 0.3, y - s * 1.5); ga.lineTo(x + s * 0.5, y + s * 0.6); ga.closePath(); ga.fillPath(); ga.fillCircle(x, y + s * 0.5, s * 0.52); }
    }
    // in front of the bot: a few sparks going up
    for (let i = 0; i < 4; i++) { const u = (T * 1.3 + i * 0.25) % 1, x = cx + (i % 2 ? 1 : -1) * (66 - 30 * u) * k + Math.sin(T * 7 + i * 2.2) * 5, y = fy - 8 - 150 * u * k, s = (20 - 14 * u) * k; gf.fillStyle(col, (1 - u) * 0.4 * fade); if (px) { const q = Math.max(4, Math.round(s / 4) * 4); gf.fillRect(Math.round((x - q / 2) / 4) * 4, Math.round((y - q / 2) / 4) * 4, q, q); } else { gf.beginPath(); gf.moveTo(x - s * 0.5, y + s * 0.6); gf.lineTo(x + Math.sin(T * 13 + i) * s * 0.3, y - s * 1.6); gf.lineTo(x + s * 0.5, y + s * 0.6); gf.closePath(); gf.fillPath(); gf.fillCircle(x, y + s * 0.5, s * 0.52); } }
    for (let i = 0; i < 6; i++) { const u = (T * 1.9 + i * 0.23) % 1, x = cx + Math.sin(i * 4.1 + T * 2) * 60 * k, y = fy - 20 - 200 * u * k, s = 4 + 4 * (1 - u); gf.fillStyle(i % 2 ? 0xffffff : col, (1 - u) * 0.95 * fade); if (px) gf.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, 4, 4); else gf.fillRect(x - s / 2, y - s / 2, s, s); }
  }
  /* the first time each of the two becomes ready in a run: a short how-to line, but never over a line the stage is showing */
  function updateTips(f, real) {
    const hud = f.hud, run = G.Flow.run || f; let mt = f.moveTip;
    if (mt) { mt.t -= real; if (hud.tip !== mt.tip) f.moveTip = null; else if (mt.t <= 0 || f.over || f.won || (mt.kind === "volley" ? f.volley < 100 : f.rage < 100)) { hud.showTip(null); f.moveTip = null; } return; }
    if (hud.tip || !f.controllable || f.over || f.won || f.specialOn || f.moveOn || f.paused) return;
    if (f.volley >= 100 && !run.tipVolley) { run.tipVolley = true; hud.showTip("VOLLEY IS FULL: SWORDS HIT FROM AFAR", "VOLLEY IS FULL: PRESS  U  TO HIT FROM AFAR", "button"); f.moveTip = { kind: "volley", tip: hud.tip, t: 5.5 }; }
    else if (f.rage >= 100 && f.rageT <= 0 && !run.tipRage) { run.tipRage = true; hud.showTip("RAGE IS FULL: STRONGER, FASTER HITS", "RAGE IS FULL: PRESS  Y  FOR STRONGER, FASTER HITS", "button"); f.moveTip = { kind: "rage", tip: hud.tip, t: 5.5 }; }
  }
  Object.assign(G.Specials, {
    VOLLEY, RAGE, endRage,
    updateMoves(f, dt, real) {
      f.auraG.clear(); f.bladeG.clear(); updateBlades(f, dt); updateRage(f, dt, real); updateTips(f, real);
      if (f.volley >= 100 && !f.volleyFull) G.Sfx.play("ding", 0.7, 1.2); if (f.rage >= 100 && !f.rageFull) G.Sfx.play("ding", 0.7, 0.8); f.volleyFull = f.volley >= 100; f.rageFull = f.rage >= 100;
    },
    /* SWORD VOLLEY: wind up, the fan opens, the cut sends the swords off one by one. About one second; the bot cannot be hit while it lasts. */
    *volley(f, p) {
      const V = VOLLEY, col = G.hex(p.B.color), t = f.target(p); if (t) p.facing = G.sign(t.x - p.x) || 1; const dir = p.facing, lastAt = V.launch + (V.n - 1) * V.gap;
      startMove(f, p, lastAt + 0.2); p.rig.play("charge", { restart: true }); G.Sfx.play("shing", 0.9); f.fx.ring(p.x, p.y - 92, 170, col, 0.35); f.fx.word("VOLLEY!", p.x, p.y - 250, 44, p.B.color, 0.8);
      for (let i = 0; i < V.n; i++) f.blades.push({ p, i, k: i - (V.n - 1) / 2, dir, col, t: -i * V.pop, phase: 0, x: p.x, y: p.y - 92, a: 0, s: 0.2, age: 0, fz: 0, dmg: i === V.n - 1 ? V.last : V.dmg, heavy: i === V.n - 1 });
      let a = 0, n = 0, cut = false;
      while (a < lastAt + 0.22) {
        if (p.state !== "move") break;
        if (n < V.n && a >= n * V.pop) { G.Sfx.play("tick", 1.4); n++; }
        if (!cut && a >= V.launch - 0.1) { cut = true; p.rig.play("slashbig", { restart: true, dur: 0.5 }); }
        yield; a += G.dt;
      }
      endMove(f, p);
    },
    /* RAGE: a short wind-up, a burst, then RAGE.time seconds of stronger and faster ordinary hits (see Player.startAttack and doHit in fight.js). */
    *rage(f, p) {
      const R = RAGE, col = G.hex(p.B.color); startMove(f, p, R.wind + 0.3); p.rig.play("charge", { restart: true }); G.Sfx.play("whoosh", 0.8); let a = 0, ok = true;
      while (a < R.wind) { if (p.state !== "move") { ok = false; break; } f.rageIn = Math.max(0.001, a / R.wind); if (Math.random() < G.dt * 30) f.fx.spark(p.x + G.rnd(-50, 50), p.y - G.rnd(20, 120), 1, 0.4, [col, 0xffffff]); yield; a += G.dt; }
      f.rageIn = 0; if (!ok) { f.rage = 100; f.moveOn = false; return; }   // torn out of it before the burst: the glass is given back
      f.rageT = f.rageMax = R.time; p.rig.play("parry", { restart: true, dur: 0.4 }); G.Sfx.play("boom", 0.55); G.Sfx.play("ready"); G.Sfx.play("bot", p.B.slot, false);
      f.fx.ring(p.x, p.y - 92, 380, col, 0.5); f.fx.ring(p.x, p.y - 92, 240, 0xffffff, 0.35); f.fx.spark(p.x, p.y - 92, 26, 1.5, [col, 0xffffff]); f.fx.puff(p.x, p.y, 8, 1.6); f.fx.word("RAGE!", p.x, p.y - 250, 60, p.B.color, 0.9); f.flash(col, 0.3, 220); f.shake(0.012, 220);
      a = 0; while (a < 0.26 && p.state === "move") { yield; a += G.dt; }
      endMove(f, p);
    },
  });
})(window.G);
