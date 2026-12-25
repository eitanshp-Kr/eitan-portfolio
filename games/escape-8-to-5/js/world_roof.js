/* World 1: the roof at night, in the look of the fight on the jobs site (before the 3D film).
   Claude fights Muse and then Grok for the chest. The fight teaches the controls, step by step. */
(function (G) {
  "use strict";
  const INK = G.INK, wave = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  // ---- the painted layers (from the site's scenes.js): far = sky, moon, clouds, skyline; near = side houses, water tank, ledge, wet floor
  function paintFar(c, { W, H, k, floor, rnd }) {
    const sky = c.createLinearGradient(0, 0, 0, floor); for (const [p, x] of [[0, "#070a22"], [0.45, "#1d1a4e"], [0.8, "#5a2478"], [1, "#b03a86"]]) sky.addColorStop(p, x); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const mx = W * 0.76, my = floor * 0.24, r = 17 * k, g = c.createRadialGradient(mx, my, r * 0.7, mx, my, r * 4); g.addColorStop(0, "rgba(214,226,255,.45)"); g.addColorStop(1, "rgba(214,226,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, floor); c.fillStyle = "#dfe7ff"; c.beginPath(); c.arc(mx, my, r, 0, 7); c.fill(); c.fillStyle = "rgba(150,165,215,.45)"; for (const [x, y, s] of [[-0.35, -0.2, 0.22], [0.25, 0.3, 0.3], [0.35, -0.4, 0.14]]) { c.beginPath(); c.arc(mx + x * r, my + y * r, s * r, 0, 7); c.fill(); }
    c.fillStyle = "rgba(20,18,58,.6)"; for (let i = 0; i < 9; i++) { const y = floor * (0.08 + rnd() * 0.3), x = rnd() * W; for (let n = 0; n < 5; n++) { c.beginPath(); c.ellipse(x + n * 11 * k, y + Math.sin(n * 2) * 2 * k, 15 * k, 5 * k, 0, 0, 7); c.fill(); } }
    for (const [col, hi, wide, lit] of [["#3c2468", 92, 24, 0.25], ["#251a50", 70, 27, 0.5]]) for (let x = 0; x < W;) { const w = wide * k * (0.6 + rnd() * 0.7), h = hi * k * (0.45 + rnd() * 0.75); c.fillStyle = col; c.fillRect(x, floor - h, w + 1, h + 4); if (rnd() > 0.7) c.fillRect(x + w * 0.45, floor - h - 12 * k, 1.2 * k, 12 * k); for (let wy = floor - h + 4 * k; wy < floor - 3 * k; wy += 5 * k) for (let wx = x + 2.5 * k; wx < x + w - 3 * k; wx += 4.6 * k) if (rnd() < lit) { c.fillStyle = ["rgba(255,205,110,.75)", "rgba(120,220,255,.6)", "rgba(255,150,205,.6)"][Math.floor(rnd() * 3)]; c.fillRect(wx, wy, 2 * k, 2.6 * k); } x += w + rnd() * 3 * k; }
  }
  function paintNear(c, { W, H, k, floor, rnd }) {
    const house = (x, w, h) => { c.fillStyle = "#140f36"; c.fillRect(x, floor - h, w, h + 9 * k); c.fillStyle = "#1f184a"; c.fillRect(x, floor - h, w, 3 * k); }, side = Math.max(30 * k, W * 0.2);
    house(0, side - 6 * k, 118 * k); house(W - side + 6 * k, side, 98 * k);
    { const x = W * 0.5 + 62 * k, y = floor - 5 * k; c.strokeStyle = "#140f36"; c.lineWidth = 2.4 * k; for (const d of [-8, 0, 8]) { c.beginPath(); c.moveTo(x + d * k * 0.8, y - 34 * k); c.lineTo(x + d * k * 1.2, y); c.stroke(); } c.fillStyle = "#1d1647"; c.fillRect(x - 11 * k, y - 57 * k, 22 * k, 25 * k); c.beginPath(); c.moveTo(x - 13 * k, y - 56 * k); c.lineTo(x, y - 69 * k); c.lineTo(x + 13 * k, y - 56 * k); c.fill(); }
    c.fillStyle = "#1b1542"; c.fillRect(0, floor - 9 * k, W, 12 * k); c.fillStyle = "#33296b"; c.fillRect(0, floor - 11 * k, W, 2.6 * k);
    const g = c.createLinearGradient(0, floor, 0, H); g.addColorStop(0, "#2a2358"); g.addColorStop(1, "#0b0a24"); c.fillStyle = g; c.fillRect(0, floor, W, H - floor);
    for (const [x, col] of [[W * 0.1, "255,70,160"], [W * 0.9, "60,220,255"], [W * 0.5, "255,190,90"], [W * 0.3, "150,90,255"], [W * 0.72, "255,90,120"]]) for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(${col},${(0.16 * (1 - i / 9)).toFixed(3)})`; const w = (30 - i * 1.6) * k * (0.6 + rnd() * 0.6); c.beginPath(); c.ellipse(x + (rnd() - 0.5) * 9 * k, floor + (5 + i * 7) * k * 0.6, w, 2.2 * k, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 7; i++) { c.fillStyle = "rgba(150,175,255,.12)"; c.beginPath(); c.ellipse(rnd() * W, floor + (6 + rnd() * 36) * k, (16 + rnd() * 24) * k, 2.4 * k, 0, 0, 7); c.fill(); }
    { const x = W * 0.5 - 78 * k, y = floor - 8 * k; G.Art.rr(c, x - 15 * k, y - 17 * k, 30 * k, 18 * k, 2 * k); c.fillStyle = "#4a4488"; c.fill(); c.lineWidth = 1.2 * k; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x - 4 * k, y - 8 * k, 6 * k, 0, 7); c.fill(); for (let i = 0; i < 4; i++) c.fillRect(x + 5 * k, y - (13 - i * 3) * k, 7 * k, 1.2 * k); }
  }
  G.Backdrops.roof = function (scene, parent) {
    const W = scene.scale.width, H = G.H, floor = 585, k = 3, add = (o) => { if (parent) parent.add(o); return o; };
    const key = "roof-bg-" + W; if (!scene.textures.exists(key)) { const t = scene.textures.createCanvas(key, W, H); let seed = 7; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; paintFar(t.context, { W, H, k, floor, rnd }); paintNear(t.context, { W, H, k, floor, rnd }); t.refresh(); }
    add(scene.add.image(0, 0, key).setOrigin(0).setDepth(0));
    const side = Math.max(30 * k, W * 0.2) - 6 * k, signs = [];
    const sign = (text, x, y, size, col, framed, n) => { const t = scene.add.text(x, y, text, { fontFamily: G.FONT2, fontStyle: "bold", fontSize: size + "px", color: "#fff", stroke: col, strokeThickness: 2, padding: { x: 14, y: 8 } }).setOrigin(0.5).setDepth(2).setShadow(0, 0, col, 16, true, true); if (framed) { const r = scene.add.rectangle(x, y, t.width + 4, t.height - 4, 0x0a0822, 0.75).setStrokeStyle(4, G.hex(col)).setDepth(1); add(r); signs.push({ o: r, n }); } add(t); signs.push({ o: t, n }); };
    sign("ARCADE", side / 2, floor - 264, 38, "#ff46a0", true, 1); sign("CAFE", W - side / 2, floor - 216, 42, "#3cdcff", true, 2); sign("24/7", side / 2, floor - 174, 24, "#ffc247", false, 3); sign("OPEN", W - side / 2, floor - 126, 24, "#8dff9a", false, 4);
    const g = add(scene.add.graphics().setDepth(3)), front = add(scene.add.graphics().setDepth(34));
    const rain = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() })); let t = 0, bolt = null, glow = 0, nextBolt = 2 + Math.random() * 3;
    return {
      floor, thunder: true,
      update(dt) {
        t += dt; g.clear(); front.clear();
        for (const s of signs) s.o.setAlpha(wave(Math.floor(t * 14) + s.n * 97) > (s.n === 1 ? 0.12 : 0.035) ? 1 : 0.3);
        nextBolt -= dt; if (nextBolt <= 0 && this.thunder) { nextBolt = 5 + Math.random() * 7; let x = W * (0.18 + Math.random() * 0.55), y = 0; const p = [[x, y]]; while (y < floor * 0.72) { x += (Math.random() - 0.5) * 78; y += 21 + Math.random() * 33; p.push([x, y]); } bolt = { p, age: 0 }; glow = 1; if (!parent) G.Sfx.play("boom", 0.35); }
        if (glow > 0.01) { g.fillStyle(0xc4d0ff, 0.36 * glow); g.fillRect(0, 0, W, H); glow *= Math.exp(-dt * 5); }
        if (bolt && (bolt.age += dt) < 0.28 && Math.floor(bolt.age * 30) % 3 !== 1) { for (const [w, col, a] of [[10, 0x96aaff, 0.4], [3.5, 0xffffff, 1]]) { g.lineStyle(w, col, a); g.beginPath(); bolt.p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokePath(); } }
        g.lineStyle(1.2, 0xaac3ff, 0.3); g.beginPath(); for (const r of rain) { if (r.z > 0.6) continue; r.y += dt * (1.5 + r.z); if (r.y > 1) { r.y -= 1; r.x = Math.random(); } const x = r.x * W * 1.1 - r.y * 78 + 30, y = r.y * floor; g.moveTo(x, y); g.lineTo(x - 5, y + 24); } g.strokePath();
        for (let i = 0; i < 5; i++) { const a = (t / 2.6 + i / 5) % 1, x = W * 0.5 - 246 + Math.sin(a * 5 + i) * 12; g.fillStyle(0xd2d7ff, 0.2 * (1 - a)); g.fillCircle(x, floor - (26 + a * 46) * 3, (3 + a * 11) * 3); }
        front.lineStyle(1.8, 0xcddcff, 0.42); front.beginPath(); for (const r of rain) { if (r.z <= 0.6) continue; r.y += dt * (2 + r.z); if (r.y > 1) { r.y -= 1; r.x = Math.random(); } const x = r.x * W * 1.15 - r.y * 120 + 30, y = r.y * H; front.moveTo(x, y); front.lineTo(x - 9, y + 45); } front.strokePath();
        for (let i = 0; i < 12; i++) { const n = t / 0.42 + i / 12, a = n % 1, id = Math.floor(n) * 13 + i; front.lineStyle(1.4, 0xcddcff, (1 - a) * 0.5); front.strokeEllipse(wave(id) * W, floor + 9 + wave(id + 7) * (H - floor - 12), (1 + a * 5) * 6, (0.4 + a * 1.4) * 6); }
      },
    };
  };

  // ---- the chest that floats over the roof
  function makeChest(f) {
    const key = "roof-chest"; if (!f.textures.exists(key)) f.textures.createCanvas(key, 300, 300);
    const tex = f.textures.get(key), img = f.add.image(f.W / 2, 200, key).setDepth(12), o = { img, x: f.W / 2, y: 215, open: 0, t: 0, bob: 1, update(dt) { this.t += dt; const c = tex.context; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 300, 300); c.setTransform(3.4, 0, 0, 3.4, 150, 200); G.Art.chest(c, this.open, true); tex.refresh(); img.setPosition(this.x, this.y + Math.sin(this.t * 2.2) * 9 * this.bob).setRotation(Math.sin(this.t * 3.3) * 0.07 * this.bob); } };
    return o;
  }

  G.Stages.roof = {
    bot: "claude", floorY: 585, music: "roof", base: "#0c1030", loseTitle: "KNOCKED OUT",
    build(f) { f.bg = G.Backdrops.roof(f, null); f.chest = makeChest(f); },
    update(f, dt, real) { f.bg.update(real); f.chest.update(real); },
    *run(f) {
      const p = f.player, W = f.W, hud = f.hud, seen = { hits: 0, heavy: 0, launch: 0, dodge: 0, block: 0, special: 0 };
      f.onEnemyHit = (e, d, o) => { seen.hits++; if (o.heavy && o.type === "ground") seen.heavy++; if (o.launch) seen.launch++; if (o.special) seen.special++; };
      const strike0 = f.strike.bind(f); f.strike = (o) => { const r = strike0(o); if (r === "dodge" || (r === "miss" && p.state === "dash")) seen.dodge++; if (r === "block" || r === "parry") seen.block++; return r; };
      p.x = W * 0.25; f.lock(true);
      // ---- Muse arrives
      const muse = f.spawn(new G.BotEnemy(f, { kind: "muse", x: W + 120, hp: 115, dmg: 9, tele: 0.75, rest: [1.1, 1.9], moves: ["slash", "slash", "dash"], poise: 5, passive: true })); muse.state = "script"; muse.rig.play("run"); muse.facing = -1;
      for (let t = 0; t < 0.8; t += G.dt) { muse.x = G.lerp(W + 120, W * 0.72, G.ease.out(t / 0.8)); yield; } muse.rig.play("idle");
      f.say(muse.rig, "THE CHEST IS MINE!", 1.6); yield 1.7; f.say(p.rig, "GET IN LINE.", 1.3); yield 1.4;
      hud.banner("ROUND 1", "CLAUDE  VS  MUSE", 1.3); G.Sfx.play("ding"); yield 1.2; hud.banner("FIGHT!", "", 0.8, "#ffe27a"); G.Sfx.play("ready"); f.lock(false); muse.state = "idle";
      // ---- lesson 1: strike
      hud.showTip("TAP THE SCREEN TO STRIKE", "PRESS  J  TO STRIKE   (A / D  TO WALK)", "tap"); yield () => seen.hits >= 3 || !muse.alive;
      if (muse.alive) { hud.showTip("KEEP TAPPING: THE 3RD HIT IS HEAVY", "KEEP PRESSING  J : THE 3RD HIT IS HEAVY", "tap"); const h0 = seen.heavy; yield () => seen.heavy > h0 || !muse.alive; }
      // ---- lesson 2: dash away from an attack
      if (muse.alive) { hud.showTip("SHE'S WINDING UP!  SWIPE SIDEWAYS TO DASH", "SHE'S WINDING UP!  PRESS  K  TO DASH", "side"); muse.o.passive = false; muse.timer = 0.5; const d0 = seen.dodge; let t = 0; yield () => { t += G.dt; return seen.dodge > d0 || !muse.alive || t > 14; }; }
      // ---- lesson 3: launch
      if (muse.alive) { hud.showTip("SWIPE UP: LAUNCH HER, THEN TAP IN THE AIR", "PRESS  W : LAUNCH HER, THEN  J  IN THE AIR", "up"); const l0 = seen.launch; let t = 0; yield () => { t += G.dt; return seen.launch > l0 || !muse.alive || t > 12; }; }
      hud.showTip(null); yield () => !muse.alive;
      yield 1.3; f.say(p.rig, "NEXT!", 1); yield 0.9;
      // ---- Grok jumps in
      const grok = new G.BotEnemy(f, { kind: "grok", x: W * 0.74, y: -200, hp: 190, dmg: 13, tele: 0.62, rest: [0.8, 1.5], moves: ["slash", "dash", "jump", "combo", "combo"], poise: 4 }); grok.state = "script"; f.spawn(grok); grok.rig.play("fall");
      { let vy = 0; while (grok.y < f.floorY) { vy += 2700 * G.dt; grok.y = Math.min(f.floorY, grok.y + vy * G.dt); yield; } } grok.rig.play("land", { restart: true }); f.fx.ring(grok.x, f.floorY - 10, 260); f.fx.puff(grok.x, f.floorY, 14, 1.6); f.shake(0.014, 250); G.Sfx.play("thud");
      f.lock(true); yield 0.4; f.say(grok.rig, "MY TURN. HAND IT OVER.", 1.7); yield 1.8;
      hud.banner("ROUND 2", "CLAUDE  VS  GROK", 1.3); G.Sfx.play("ding"); yield 1.2; hud.banner("FIGHT!", "", 0.8, "#ffe27a"); G.Sfx.play("ready"); f.lock(false); grok.state = "idle"; grok.timer = 0.9;
      // ---- lesson 4: block
      hud.showTip("HOLD YOUR FINGER DOWN TO BLOCK", "HOLD  L  TO BLOCK", "hold"); { const b0 = seen.block; let t = 0; yield () => { t += G.dt; return seen.block > b0 || !grok.alive || t > 16; }; }
      if (grok.alive) { hud.showTip("BLOCK AT THE LAST MOMENT = PERFECT BLOCK", "BLOCK AT THE LAST MOMENT = PERFECT BLOCK", "hold"); yield 4; }
      // ---- lesson 5: the special
      if (grok.alive) { hud.showTip(null); yield () => grok.hp < grok.hpMax * 0.6 || p.meter >= 100 || !grok.alive; }
      if (grok.alive && !seen.special) { p.meter = 100; G.Sfx.play("ready"); hud.showTip("THE GLASS IS FULL: PRESS  SPECIAL", "THE GLASS IS FULL: PRESS  I", "button"); let t = 0; yield () => { t += G.dt; return seen.special > 0 || !grok.alive || t > 20; }; }
      hud.showTip(null); yield () => !grok.alive;
      // ---- the chest
      f.win(); f.lock(true); yield 1.2; p.rig.play("win"); p.faceLock = true; G.Sfx.play("ready"); hud.banner("CLAUDE WINS!", "", 1.6, "#ffe27a"); yield 1.5;
      const ch = f.chest; ch.bob = 0; { const y0 = ch.y, x0 = ch.x, tx = G.clamp(p.x + 150, 200, W - 200); for (let t = 0; t < 0.5; t += G.dt) { const u = t / 0.5; ch.y = G.lerp(y0, f.floorY - 6, u * u); ch.x = G.lerp(x0, tx, u); yield; } ch.y = f.floorY - 6; } G.Sfx.play("thud"); f.fx.puff(ch.x, f.floorY, 10); f.shake(0.008, 150);
      p.rig.play("idle"); p.facing = 1; yield 0.5; for (let t = 0; t < 0.4; t += G.dt) { ch.open = t / 0.4; yield; } G.Sfx.play("ding", 1, 1.5); f.fx.spark(ch.x, ch.y - 60, 24, 1.4, [0xffe27a, 0xffffff]); f.fx.debris(ch.x, ch.y - 50, 5, "paper", 0.8);
      yield 0.5; f.fx.word("JOB OFFER:  8 TO 5", ch.x, ch.y - 190, 54, "#ffe27a", 2.4); yield 1.0; p.rig.play("scared"); f.say(p.rig, "...A JOB?!", 1.6); yield 1.8;
      f.finish();
    },
  };
  G.Flow.register({ id: "roof", order: 10, name: "THE ROOF", steps: [{ scene: "Fight", data: { stage: "roof" }, label: "roof fight" }] });
})(window.G);
