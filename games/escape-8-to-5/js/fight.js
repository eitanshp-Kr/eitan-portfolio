/* The fight: one Phaser scene ("Fight") that every world reuses with its own stage definition.

   A stage is registered as G.Stages.<name> = {
     bot: "claude" | team: ["claude","muse","grok"],   // who is played
     floorY: 585, pixel: false, music: "roof", botScale: 3,
     build(f) {},          // paint the place (f.W wide, f.floorY is the ground line). Depths: background < 10, actors 20, front 30..39, fx 40, HUD 60
     *run(f) {},           // the script of the fight: a generator. yield seconds, or yield a function that returns true when it may go on
     update(f, dt) {},     // optional, every frame
   }
   Inside run(f): f.player, f.spawn(enemy), f.strike({...}), f.warn(...), f.say(...), f.hud.banner(...), f.hud.showTip(...),
   f.lock(true|false), f.win(), f.finish(). The script ends a won fight by calling f.finish() (goes to the next step of the game). */
(function (G) {
  "use strict";
  const GRAV = 2700, PARRY = 0.25, ATK = [{ dur: 0.3, hit: 0.3, dmg: 8, reach: 165 }, { dur: 0.3, hit: 0.3, dmg: 9, reach: 165 }, { dur: 0.46, hit: 0.4, dmg: 17, reach: 190, heavy: true }];

  // ------------------------------------------------------------------ the played bot
  G.Player = class {
    constructor(f, kind, index) {
      this.f = f; this.kind = kind; this.B = G.BOTS[kind]; this.index = index; this.hpMax = this.B.hp; this.hp = this.hpMax; this.meter = 0;
      this.rig = new G.BotRig(f, kind, { scale: f.def.botScale || 3, pixel: !!f.def.pixel, floor: f.floorY, depth: 22 });
      this.x = f.W * 0.28; this.y = f.floorY; this.vx = 0; this.vy = 0; this.facing = 1; this.state = "idle"; this.st = 0; this.chain = 0; this.chainT = 0; this.invuln = 0; this.dashCd = 0; this.wantBlock = false; this.blockT = 0; this.pending = []; this.airHits = 0; this.airDash = false; this.halfW = 45; this.h = 150; this.active = true;
      f.fx.follow(this.rig, 0xffffff);
    }
    get onGround() { return this.y >= this.f.floorY - 0.5; }
    get busy() { return ["ko", "hurt", "knock", "down", "special", "frozen", "move"].includes(this.state); }
    set(state) { this.state = state; this.st = 0; }
    /* fills the special glass and, through the fight, the two small glasses (volley, rage) */
    gain(n) { this.meter = Math.min(100, this.meter + n); this.f.chargeMoves(n); }
    attack() {
      if (this.busy || this.state === "dash") return;
      if (!this.onGround) { if (this.airHits < 3 && !this.pending.length) { this.airHits++; this.rig.play("air", { restart: true, next: "fall" }); this.vy = Math.min(this.vy, -330); this.pending.push({ t: 0.07, type: "air" }); G.Sfx.play("swoosh", 0.8); } return; }
      if (this.state === "attack") { if (this.st > 0.08) this.buffer = true; return; }
      if (this.state === "launch") return;
      this.startAttack(this.chainT > 0 ? (this.chain + 1) % 3 : 0);
    }
    startAttack(i) {
      const f = this.f, a = ATK[i], t = f.target(this); this.set("attack"); this.chain = i; this.buffer = false; this.hitDone = false; this.dur = a.dur / this.B.speed * (f.rageT > 0 ? G.Specials.RAGE.fast : 1);
      if (t) { this.facing = G.sign(t.x - this.x) || 1; const gap = Math.abs(t.x - this.x) - t.halfW; this.lunge = G.clamp(gap - 100, 0, 330) / 0.1; }   // a strike always closes in (touch has no walk) else this.lunge = 60 / 0.1;
      this.rig.play(["a1", "a2", "a3"][i], { dur: this.dur, restart: true }); G.Sfx.play("swoosh", i === 2 ? 1 : 0.7);
    }
    launch() {
      if (this.busy || !this.onGround || this.state === "launch" || this.state === "dash") return;
      const t = this.f.target(this); if (t) this.facing = G.sign(t.x - this.x) || 1;
      this.set("launch"); this.vy = -1120; this.vx = 0; this.airHits = 0; this.airDash = false; this.pending = [{ t: 0.1, type: "launch" }]; this.rig.play("launch", { restart: true, next: "fall" }); G.Sfx.play("jump"); G.Sfx.play("swoosh", 1); this.f.fx.puff(this.x, this.y, 5);
    }
    dash(dir) {
      if (this.busy || this.dashCd > 0 || this.state === "dash") return; if (!this.onGround) { if (this.airDash) return; this.airDash = true; }
      if (dir === "back") dir = -this.facing; else dir = dir === "right" ? 1 : -1;
      this.set("dash"); this.dashDir = dir; this.invuln = Math.max(this.invuln, 0.3); this.dashCd = 0.42; this.dodged = false; this.ghostT = 0; this.vy = 0; this.pending = [];
      this.rig.play(dir * this.facing > 0 ? "dash" : "backdash", { restart: true }); G.Sfx.play("dash"); this.f.fx.puff(this.x, this.y, 4);
    }
    block(on) { this.wantBlock = on; }
    /* hit every enemy the swing reaches */
    doHit(type) {
      const f = this.f, a = type === "ground" ? ATK[this.chain] : type === "launch" ? { dmg: 12, reach: 180 } : { dmg: 9, reach: 180 }, top = type === "ground" ? this.y - 240 : type === "launch" ? this.y - 440 : this.y - 260, bottom = type === "air" ? this.y + 110 : this.y + 12, rage = f.rageT > 0; let any = false;
      for (const e of f.enemies) {
        if (!e.hittable()) continue; const dx = (e.x - this.x) * this.facing; if (dx < -60 - e.halfW || dx - e.halfW > a.reach) continue; if (e.y - e.h > bottom || e.y < top) continue;
        const dmg = a.dmg * this.B.power * (f.def.dmgScale || 1) * (rage ? G.Specials.RAGE.dmg : 1); if (!e.takeHit(dmg, { heavy: !!a.heavy, launch: type === "launch", air: type === "air", dir: this.facing, from: this, type })) continue; any = true;
        const hx = G.clamp(e.x - this.facing * Math.min(e.halfW, 40), this.x - 200, this.x + 200), hy = G.clamp(this.y - 100, e.y - e.h, e.y - 20);
        f.fx.spark(hx, hy, a.heavy ? 18 : 10, a.heavy ? 1.3 : 1); f.fx.slash(hx, hy, G.rnd(-0.9, 0.9), a.heavy ? 230 : 170); f.fx.hitWord(hx, hy, !!a.heavy); if (rage) { const c = G.hex(this.B.color); f.fx.spark(hx, hy, 6, 1.2, [c, 0xffffff]); f.fx.slash(hx, hy, G.rnd(-0.9, 0.9), a.heavy ? 260 : 200, c, 0.2); }
      }
      if (any) { f.onHit(this, a.heavy); this.gain((a.heavy ? 9 : 5.5) * (f.def.meterScale || 1)); if (type !== "ground") this.vy = Math.min(this.vy, -420); }
      // cut flying things
      for (const s of f.shots) if (s.cuttable && !s.dead && Math.abs(s.x - this.x - this.facing * 90) < 130 && s.y > top && s.y < bottom + 20) { s.dead = true; f.fx.spark(s.x, s.y, 8); f.fx.word("CUT!", s.x, s.y - 30, 34, "#fff"); G.Sfx.play("clang", 0.6, 1.4); this.gain(3); if (s.onCut) s.onCut(s); }
    }
    takeHit(o) {
      const f = this.f, dmg = o.dmg || 0; this.hp = Math.max(0, this.hp - dmg); f.combo = 0; this.gain(dmg * 0.4); this.rig.flash = 1; f.shake(o.heavy ? 0.014 : 0.008, 160); G.Sfx.play("hurt", o.heavy ? 1 : 0.7); G.Sfx.play("bot", this.B.slot, true); if (G.Flow.run) G.Flow.run.damage += dmg;
      const dir = o.dir || G.sign(this.x - (o.from ? o.from.x : ((o.x0 || 0) + (o.x1 || 0)) / 2)) || -this.facing; f.fx.spark(this.x, this.y - 90, 10, 1, [0xffffff, 0xff7a7a, 0xffd0d0]); this.pending = []; this.buffer = false;
      if (this.hp <= 0) { this.set("ko"); this.vx = dir * 420; this.vy = o.squash ? 0 : -620; this.rig.play(o.squash ? "squash" : "ko", { restart: true }); this.invuln = 99; f.onPlayerKO(this, o); return; }
      if (o.knock || o.launch) { this.set("knock"); this.vx = dir * (o.knock || 420); this.vy = -(o.up || 620); this.y -= 2; this.rig.play("knock", { restart: true }); this.invuln = 1.1; }
      else { this.set("hurt"); this.vx = dir * 260; this.rig.play("hurt", { restart: true }); this.invuln = 0.45; }
      f.stop(0.07);
    }
    update(dt) {
      const f = this.f, rig = this.rig, floor = f.floorY; this.st += dt; this.invuln = Math.max(0, this.invuln - dt); this.dashCd -= dt; this.chainT -= dt;
      const tgt = f.target(this), ctl = f.controllable && this.active;
      for (let i = this.pending.length - 1; i >= 0; i--) { const p = this.pending[i]; p.t -= dt; if (p.t <= 0) { this.pending.splice(i, 1); this.doHit(p.type); } }
      switch (this.state) {
        case "idle": case "walk": {
          if (tgt && !this.faceLock) this.facing = G.sign(tgt.x - this.x) || this.facing; const mv = ctl ? f.inp.moveX : 0;
          if (this.wantBlock && ctl) { this.set("block"); this.blockT = 0; rig.play("block"); G.Sfx.play("tick"); break; }
          if (mv) { this.x += mv * 360 * this.B.speed * dt; rig.play(mv * this.facing > 0 ? "run" : "back"); this.state = "walk"; } else if (this.state === "walk" || (rig.a.loop && rig.name !== "idle" && !this.poseLock)) { rig.play("idle"); this.state = "idle"; }
          break;
        }
        case "block": { this.blockT += dt; if (tgt) this.facing = G.sign(tgt.x - this.x) || this.facing; this.x += this.vx * dt; this.vx *= Math.exp(-10 * dt); if (!this.wantBlock || !ctl) { this.set("idle"); rig.play("idle"); } else if (rig.name !== "parry") rig.play("block"); break; }
        case "attack": {
          const a = ATK[this.chain], u = this.st / this.dur; if (this.st < 0.1) this.x += this.facing * this.lunge * dt;
          if (!this.hitDone && u >= a.hit) { this.hitDone = true; this.doHit("ground"); }
          if (u >= 1 || (this.buffer && u >= 0.66)) { if (this.buffer) this.startAttack((this.chain + 1) % 3); else { this.set("idle"); this.chainT = 0.4; } }
          break;
        }
        case "launch": case "air": {
          this.vy += GRAV * dt; this.y += this.vy * dt; const mv = ctl ? f.inp.moveX : 0; this.x += (mv * 260 + this.vx) * dt; this.vx *= Math.exp(-3 * dt);
          if (this.y >= floor && this.vy > 0) { this.y = floor; this.vy = 0; this.set("idle"); rig.play("land", { restart: true }); f.fx.puff(this.x, floor, 5); G.Sfx.play("land"); this.airHits = 0; this.airDash = false; this.pending = []; }
          break;
        }
        case "dash": {
          const u = this.st / 0.24; this.x += this.dashDir * 1250 * (1 - u * 0.6) * dt; this.ghostT -= dt; if (this.ghostT <= 0) { this.ghostT = 0.045; f.fx.ghost(rig, G.hex(this.B.color)); }
          if (u >= 1) { if (this.onGround) { this.set("idle"); rig.play("idle"); } else { this.set("air"); rig.play("fall"); } }
          break;
        }
        case "hurt": { this.x += this.vx * dt; this.vx *= Math.exp(-8 * dt); if (!this.onGround) { this.vy += GRAV * dt; this.y = Math.min(floor, this.y + this.vy * dt); } if (this.st >= 0.32) { this.set(this.onGround ? "idle" : "air"); if (!this.onGround) rig.play("fall"); } break; }
        case "knock": { this.vy += GRAV * dt; this.y += this.vy * dt; this.x += this.vx * dt; if (this.y >= floor && this.vy > 0) { this.y = floor; this.set("down"); rig.play("ko", { restart: true, dur: 0.3 }); f.fx.puff(this.x, floor, 8); G.Sfx.play("thud", 0.7); } break; }
        case "down": { this.x += this.vx * dt; this.vx *= Math.exp(-9 * dt); if (this.st > 0.45) { this.set("idle"); rig.play("getup", { restart: true }); this.invuln = Math.max(this.invuln, 0.5); } break; }
        case "ko": { if (this.y < floor || this.vy < 0) { this.vy += GRAV * dt; this.y += this.vy * dt; this.x += this.vx * dt; if (this.y >= floor) { this.y = floor; this.vy = 0; f.fx.puff(this.x, floor, 10); G.Sfx.play("thud"); } } else { this.x += this.vx * dt; this.vx *= Math.exp(-7 * dt); } break; }
        default: break; // special, frozen: scripts move the bot
      }
      if (this.state !== "frozen" && this.state !== "special") this.x = G.clamp(this.x, f.left + 50, f.right - 50);
      rig.x = this.x; rig.y = this.y; rig.facing = this.facing; rig.vx = this.vx; rig.alpha = this.invuln > 0 && this.state !== "dash" && this.state !== "ko" && this.state !== "special" && this.state !== "move" && this.invuln < 5 ? 0.6 + 0.4 * Math.sin(f.clock * 40) : 1;
      rig.update(dt);
    }
  };

  // ------------------------------------------------------------------ speech bubble (used by fights and cutscenes)
  G.Bubble = class {
    constructor(scene, depth = 50) { this.scene = scene; this.g = scene.add.graphics().setDepth(depth); this.t = scene.add.text(0, 0, "", { fontFamily: G.FONT, fontSize: "30px", color: G.INK, align: "center", wordWrap: { width: 420 } }).setOrigin(0.5).setDepth(depth + 1); this.hide(); }
    /* who: something with x,y (a rig: its head is used) or {x,y}. style: "say" | "shout" | "think" */
    show(who, text, life = 2.2, style = "say") { this.who = who; this.full = text; this.age = 0; this.life = life; this.style = style; this.t.setFontSize(style === "shout" ? 44 : 30).setColor(style === "shout" ? "#c4162a" : G.INK).setText(text); this.live = true; this.t.setVisible(true); this.g.setVisible(true); if (style !== "shout") G.Sfx.play("pop"); return this; }
    hide() { this.live = false; this.t.setVisible(false); this.g.setVisible(false); }
    update(dt) {
      if (!this.live) return; this.age += dt; if (this.age > this.life) { this.hide(); return; }
      const w = this.who, sc = this.scene, hx = w.cx !== undefined ? w.cx : w.x, hy = w.cy !== undefined ? w.cy - 34 * (w.scale || 3) : w.y, n = Math.min(this.full.length, Math.floor(this.age * 46) + 1); this.t.setText(this.full.slice(0, n));
      this.t.setText(this.full); const tw = this.t.width + 44, th = this.t.height + 30; this.t.setText(this.full.slice(0, n));
      const x = G.clamp(hx, tw / 2 + 16, sc.scale.width - tw / 2 - 16), y = Math.max(th / 2 + 96, hy - th / 2 - 26), pop = G.ease.back(Math.min(1, this.age * 7)), g = this.g; g.clear();
      const jag = this.style === "shout"; g.fillStyle(0xffffff, 1); g.lineStyle(5, 0x17203a, 1);
      if (jag) { g.beginPath(); const N = 22; for (let i = 0; i < N; i++) { const a = i / N * 6.283, r = i % 2 ? 1.12 : 0.96, wob = 1 + Math.sin(this.age * 30 + i) * 0.02; g.lineTo(x + Math.cos(a) * tw * 0.62 * r * pop * wob, y + Math.sin(a) * th * 0.78 * r * pop * wob); } g.closePath(); g.fillPath(); g.strokePath(); }
      else { g.fillRoundedRect(x - tw / 2 * pop, y - th / 2 * pop, tw * pop, th * pop, 22); g.strokeRoundedRect(x - tw / 2 * pop, y - th / 2 * pop, tw * pop, th * pop, 22); const tx = G.clamp(hx, x - tw / 2 + 30, x + tw / 2 - 30); g.fillStyle(0xffffff, 1); g.beginPath(); g.moveTo(tx - 14, y + th / 2 - 3); g.lineTo(tx + 14, y + th / 2 - 3); g.lineTo(G.lerp(tx, hx, 0.5), y + th / 2 + 24); g.closePath(); g.fillPath(); g.lineStyle(5, 0x17203a, 1); g.beginPath(); g.moveTo(tx - 14, y + th / 2); g.lineTo(G.lerp(tx, hx, 0.5), y + th / 2 + 24); g.lineTo(tx + 14, y + th / 2); g.strokePath(); }
      this.t.setPosition(x, y).setScale(pop);
    }
  };

  // ------------------------------------------------------------------ the scene
  G.Fight = class extends Phaser.Scene {
    constructor() { super("Fight"); }
    init(data) { this.data0 = data || {}; this.def = G.Stages[data.stage]; if (!this.def) throw new Error("no stage " + data.stage); }
    create() {
      delete this.strike; delete this.shake; delete this.onEnemyHit;   // a stage may have wrapped these last time
      const def = this.def, W = this.W = this.scale.width; this.floorY = def.floorY || 585; this.left = 0; this.right = W;
      this.script = new G.Script(); this.fx = new G.FX(this); this.fx.pixel = !!def.pixel; this.enemies = []; this.shots = []; this.zones = []; this.bubbles = [];
      this.timeScale = 1; this.hitstop = 0; this.slowT = 0; this.clock = 0; this.over = false; this.combo = 0; this.comboT = 0; this.paused = false; this.controllable = true; this.frozen = false; this.barEnemy = null; this.swapCd = 0; this.won = false; this.specialOn = false; this.loseReady = false; this.onAny = null; this.flashR = null; this.pauseUI = null; this.specialDim = null;
      this.volley = 0; this.rage = 0; this.rageT = 0; this.rageMax = 1; this.rageIn = 0; this.moveOn = false; this.blades = []; this.moveTip = null; this.auraG = this.add.graphics().setDepth(21.5); this.bladeG = this.add.graphics().setDepth(31);   // the two small charged moves (see specials.js)
      this.cameras.main.setBackgroundColor(def.base || "#05060f");
      if (def.build) def.build(this);
      this.shotG = this.add.graphics().setDepth(24);
      this.team = (def.team || [def.bot || "claude"]).map((k, i) => new G.Player(this, k, i)); this.player = this.team[0];
      this.team.forEach((p, i) => { if (i) { p.active = false; p.rig.visible = false; } });
      this.inp = new G.Input(this, { attack: () => this.act("attack"), swipe: (d) => this.swipe(d), block: (on) => this.player.block(on), special: () => this.doSpecial(), volley: () => this.doVolley(), rage: () => this.doRage(), triple: () => this.doTriple(), swap: (i) => this.swap(i), pause: () => this.togglePause(), any: () => { G.Sfx.unlock(); if (this.onAny) this.onAny(); } });
      this.hud = new G.HUD(this);
      this.fade = this.add.rectangle(W / 2, G.H / 2, W + 40, G.H + 40, 0x05060f, 1).setDepth(90).setScrollFactor(0); this.tweens.add({ targets: this.fade, alpha: 0, duration: 350 });
      if (def.music) G.Sfx.music(def.music);
      this.script.run(def.run ? def.run(this) : (function* () {})());
      this.events.once("shutdown", () => this.cleanup());
      G.current = this;
    }
    cleanup() { for (const p of this.team) p.rig.destroy(); for (const e of this.enemies) if (e.destroy) e.destroy(); this.fx.destroy(); if (this.def.destroy) this.def.destroy(this); G.Sfx.heat = 0; G.Sfx.low = 0; }
    // ---------- input actions ----------
    act(name) { if (this.paused || this.over || !this.controllable) return; this.player[name](); }
    swipe(d) { if (this.paused || this.over || !this.controllable) return; if (d === "up") this.player.launch(); else if (d === "down") { /* nothing yet */ } else this.player.dash(d); }
    // ---------- helpers for stages ----------
    /* add an enemy (anything made from G.Enemy) */
    spawn(e) { this.enemies.push(e); if (e.boss || !this.barEnemy || !this.barEnemy.alive) { this.barEnemy = e; this.hud.setEnemy(e.name, e.marks); } return e; }
    alive() { return this.enemies.filter((e) => e.alive); }
    target(p) { let best = null, bd = 1e9; for (const e of this.enemies) { if (!e.hittable()) continue; const d = Math.abs(e.x - p.x) + (G.sign(e.x - p.x) === p.facing ? 0 : 60); if (d < bd) { bd = d; best = e; } } return best; }
    /* an attack on the player. o: { x0, x1 (world x of the danger), y0, y1 (heights above the floor it covers; default all), dmg, heavy, knock, up, launch, unblockable, squash, from (enemy), dir, onParry() }.
       Returns "hit" | "block" | "parry" | "dodge" | "miss". */
    strike(o) {
      const p = this.player; if (!p || this.over || p.state === "ko") return "miss";
      if (p.x < o.x0 - 26 || p.x > o.x1 + 26) return "miss"; const h = this.floorY - p.y, y0 = o.y0 || 0, y1 = o.y1 === undefined ? 1e4 : o.y1; if (h > y1 || h + 130 < y0) return "miss";
      if (p.invuln > 0 || p.state === "special" || p.state === "frozen") { if (p.state === "dash" && !p.dodged) { p.dodged = true; this.fx.word("DODGE!", p.x, p.y - 190, 40, "#9df"); p.gain(7); } return "dodge"; }
      if (p.state === "block" && !o.unblockable) {
        if (p.blockT <= PARRY) { this.parried(o); return "parry"; }
        const chip = (o.dmg || 0) * 0.15; p.hp = Math.max(1, p.hp - chip); p.vx = -p.facing * 240; p.gain(4); this.fx.spark(p.x + p.facing * 50, p.y - 100, 8, 0.8, [0xffffff, 0x9fd0ff]); G.Sfx.play("block"); this.shake(0.004, 90); this.fx.word("BLOCK", p.x, p.y - 200, 32, "#cfe6ff"); return "block";
      }
      p.takeHit(o); return "hit";
    }
    parried(o) {
      const p = this.player; p.rig.play("parry", { restart: true, next: "block" }); p.gain(22); p.invuln = Math.max(p.invuln, 0.5);
      this.fx.ring(p.x + p.facing * 50, p.y - 100, 220, 0xffffff, 0.5); this.fx.spark(p.x + p.facing * 50, p.y - 100, 26, 1.5, [0xffffff, 0x7dfcff, 0xffe27a]); this.fx.word("PERFECT!", p.x, p.y - 230, 60, "#7dfcff", 1); G.Sfx.play("parry"); this.slowmo(0.25, 0.9); this.flash(0x16204a, 0.45, 600);
      if (o.from && o.from.stunFor) o.from.stunFor(o.stun === undefined ? 2 : o.stun); if (o.onParry) o.onParry(o);
    }
    /* a warning on the floor from x0 to x1 that fills for `secs` seconds. o: { color, high: true (a column, not just the floor), y0 } */
    warn(x0, x1, secs, o = {}) { const z = Object.assign({ x0, x1, t: 0, life: secs, color: 0xff3b4a }, o); this.zones.push(z); if (!o.quiet) G.Sfx.play("warn"); return z; }
    /* a thing that flies. o: { x, y, vx, vy, g (gravity), r (radius), dmg, life, cuttable, draw(g, s), onHit, onParry, from, spin } → the shot object */
    shot(o) { const s = Object.assign({ g: 0, r: 22, dmg: 8, life: 5, age: 0, a: 0, spin: 0, cuttable: true, color: 0xffffff }, o); this.shots.push(s); return s; }
    say(who, text, life, style) { let b = this.bubbles.find((o) => !o.live); if (!b) { b = new G.Bubble(this); this.bubbles.push(b); } return b.show(who, text, life, style); }
    shake(amount = 0.008, ms = 150) { this.cameras.main.shake(ms, amount, true); }
    flash(color = 0xffffff, alpha = 0.6, ms = 200) { if (!this.flashR) this.flashR = this.add.rectangle(this.W / 2, G.H / 2, this.W + 40, G.H + 40, color, 1).setDepth(55).setScrollFactor(0); this.flashR.setFillStyle(color, 1).setAlpha(alpha); this.tweens.killTweensOf(this.flashR); this.tweens.add({ targets: this.flashR, alpha: 0, duration: ms }); }
    stop(secs) { this.hitstop = Math.max(this.hitstop, secs); }
    slowmo(scale, secs) { this.timeScale = scale; this.slowT = secs; }
    /* true: the player can't act (cutscene moments inside a fight). The bot stands still. */
    lock(on) { this.controllable = !on; if (on) { this.player.wantBlock = false; if (["walk", "block"].includes(this.player.state)) { this.player.set("idle"); this.player.rig.play("idle"); } } }
    onHit(p, heavy) { this.combo++; this.comboT = 2.2; this.stop(heavy ? 0.1 : 0.045); this.shake(heavy ? 0.012 : 0.005, heavy ? 180 : 90); G.Sfx.play(heavy ? "heavy" : "hit", 1, 1 + Math.min(0.5, this.combo * 0.02)); if (heavy) G.Sfx.play("bot", p.B.slot, false); const r = G.Flow.run; if (r) { r.hits++; r.maxCombo = Math.max(r.maxCombo, this.combo); } }
    onEnemyHit(e, dmg, o) { /* stages may replace */ }
    // ---------- special ----------
    doSpecial() {
      const p = this.player; if (this.paused || this.over || !this.controllable || p.meter < 100 || p.busy || this.specialOn) return;
      p.meter = 0; this.specialOn = true; this.script.run(G.Specials.run(this, p));
    }
    // ---------- the two small charged moves: each has its own glass, filled by the same things that fill the special one ----------
    chargeMoves(n) { const M = G.Specials; this.volley = Math.min(100, this.volley + n * M.VOLLEY.rate); if (this.rageT <= 0) this.rage = Math.min(100, this.rage + n * M.RAGE.rate); }
    moveFree() { const p = this.player; return !(this.paused || this.over || !this.controllable || p.busy || this.specialOn || this.moveOn); }   // the same guard as the special
    doVolley() { if (!this.moveFree() || this.volley < 100) return; this.volley = 0; this.moveOn = true; this.script.run(G.Specials.volley(this, this.player)); }
    doRage() { if (!this.moveFree() || this.rage < 100 || this.rageT > 0) return; this.rage = 0; this.moveOn = true; this.script.run(G.Specials.rage(this, this.player)); }
    tripleReady() { return this.team.length > 1 && this.team.every((p) => p.hp > 0 && p.meter >= 100) && !this.specialOn; }
    doTriple() { if (this.paused || this.over || !this.controllable || !this.tripleReady() || this.player.busy) return; for (const p of this.team) p.meter = 0; this.specialOn = true; this.script.run(G.Specials.triple(this)); }
    /* team fights: bring bot i in */
    swap(i, forced) {
      const next = this.team[i], cur = this.player; if (!next || next === cur || next.hp <= 0 || this.paused || this.over) return false; if (!forced && (!this.controllable || this.swapCd > 0 || cur.busy || this.specialOn)) return false;
      this.swapCd = 1; try { this.fx.ghost(cur.rig, G.hex(cur.B.color), 0.45); } catch (e) {} cur.active = false; cur.rig.visible = false; cur.wantBlock = false; cur.pending = [];
      next.active = true; next.rig.visible = true; next.x = cur.x; next.y = this.floorY - 260; next.vy = 600; next.vx = 0; next.facing = cur.facing; next.set("air"); next.rig.play("air", { restart: true, next: "fall" }); next.invuln = 0.6; next.pending = [{ t: 0.16, type: "air" }]; next.airHits = 1;
      this.player = next; this.fx.ring(next.x, this.floorY - 120, 180, G.hex(next.B.color)); this.fx.word(next.B.name + "!", next.x, this.floorY - 300, 52, next.B.color); G.Sfx.play("ready"); G.Sfx.play("bot", next.B.slot, false); return true;
    }
    onPlayerKO(p, o) {
      this.slowmo(0.3, 0.8); G.Sfx.play("ko"); this.shake(0.02, 300); G.Specials.endRage(this, true);
      const rest = this.team.filter((q) => q.hp > 0);
      if (rest.length) { this.script.run((function* (f) { yield 0.7; f.swap(rest[0].index, true); })(this)); return; }
      this.over = true; this.inp.enabled = false; this.hud.showTip(null); if (this.def.onLose) this.def.onLose(this);
      this.script.run(this.loseScreen());
    }
    *loseScreen() {
      yield 1.0; const W = this.W, sc = this; G.Sfx.music(null);
      const dim = this.add.rectangle(W / 2, G.H / 2, W + 40, G.H + 40, 0x05060f, 0).setDepth(80).setScrollFactor(0); this.tweens.add({ targets: dim, alpha: 0.78, duration: 400 });
      const t1 = this.add.text(W / 2, 250, this.def.loseTitle || "CLOCKED OUT", { fontFamily: G.FONT, fontSize: "110px", color: "#ff4b5a", stroke: "#fff", strokeThickness: 8 }).setOrigin(0.5).setDepth(81).setScrollFactor(0).setScale(3).setAlpha(0); this.tweens.add({ targets: t1, alpha: 1, scale: 1, duration: 350, ease: "Back.easeOut" });
      const t2 = this.add.text(W / 2, 400, "", { fontFamily: G.FONT, fontSize: "44px", color: "#fff", stroke: G.INK, strokeThickness: 7 }).setOrigin(0.5).setDepth(81).setScrollFactor(0);
      yield 0.6; t2.setText(this.sys.game.device.os.desktop && !this.inp.usedTouch ? "PRESS ANY KEY TO TRY AGAIN" : "TAP TO TRY AGAIN"); this.tweens.add({ targets: t2, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
      this.loseReady = true; let go = false; this.onAny = () => { go = true; }; yield () => go; this.onAny = null; G.Sfx.play("select");
      this.tweens.add({ targets: this.fade, alpha: 1, duration: 250 }); yield 0.28; G.Flow.retry(this);
    }
    /* call when the last enemy fell: the bot cheers. Then the script may go on with a small scene and call f.finish() */
    win() { if (this.won) return; this.won = true; this.hud.showTip(null); for (const s of this.shots) s.dead = true; this.zones.length = 0; const p = this.player; if (p.state !== "ko") { p.invuln = 99; } G.Sfx.heat = 0; }
    /* leave to the next step of the game */
    *leave(delay = 0) { if (delay) yield delay; this.over = true; this.tweens.add({ targets: this.fade, alpha: 1, duration: 300 }); yield 0.32; G.Flow.next(this); }
    finish(delay) { this.script.run(this.leave(delay)); }
    // ---------- pause ----------
    togglePause() {
      if (this.over && !this.paused) return; this.paused = !this.paused; G.Sfx.play("select");
      if (this.paused) {
        const W = this.W, mk = (y, label, fn) => { const t = this.add.text(W / 2, y, label, { fontFamily: G.FONT, fontSize: "46px", color: "#fff", stroke: G.INK, strokeThickness: 7 }).setOrigin(0.5).setDepth(96).setScrollFactor(0).setInteractive({ useHandCursor: true }); t.on("pointerdown", fn); return t; };
        this.pauseUI = [this.add.rectangle(W / 2, G.H / 2, W + 40, G.H + 40, 0x05060f, 0.82).setDepth(95).setScrollFactor(0).setInteractive(),
          this.add.text(W / 2, 120, "PAUSED", { fontFamily: G.FONT, fontSize: "90px", color: "#7dfcff", stroke: G.INK, strokeThickness: 8 }).setOrigin(0.5).setDepth(96).setScrollFactor(0),
          mk(250, "RESUME", () => this.togglePause()), mk(330, G.Sfx.on ? "SOUND: ON" : "SOUND: OFF", function () { G.Sfx.setOn(!G.Sfx.on); this.setText(G.Sfx.on ? "SOUND: ON" : "SOUND: OFF"); }), mk(410, "RESTART FIGHT", () => { this.paused = false; G.Flow.retry(this); }), mk(490, "QUIT TO TITLE", () => { this.paused = false; this.scene.start("Title"); }),
          this.add.text(W / 2, 610, (this.sys.game.device.os.desktop ? "SPECIAL, VOLLEY and RAGE work when their key is full\n" : "TAP strike   ·   SWIPE UP launch   ·   SWIPE SIDE dash   ·   HOLD block   ·   SPECIAL, VOLLEY, RAGE when the glass is full\n") + "KEYS  A/D move · J strike · W launch · K dash · L block · P pause\nI special · U volley · Y rage · 1 2 3 swap · O triple", { fontFamily: G.FONT2, fontSize: "19px", color: "#cfd6ff", align: "center" }).setOrigin(0.5).setDepth(96).setScrollFactor(0)];
        if (G.Sfx.ctx) G.Sfx.musicBus.gain.setTargetAtTime(0.12, G.Sfx.now, 0.05);
      } else { for (const o of this.pauseUI || []) o.destroy(); this.pauseUI = null; this.inp.reset(); if (G.Sfx.ctx) G.Sfx.musicBus.gain.setTargetAtTime(0.42, G.Sfx.now, 0.05); }
    }
    // ---------- frame ----------
    update(time, delta) {
      const real = Math.min(delta, 50) / 1000; if (this.paused) return;
      this.inp.update(real); let dt = real * this.timeScale;
      if (this.slowT > 0) { this.slowT -= real; if (this.slowT <= 0) this.timeScale = 1; }
      if (this.hitstop > 0) { this.hitstop -= real; dt = 0; }
      this.clock += dt; this.swapCd -= dt; this.script.update(dt);
      for (const p of this.team) if (p.active) p.update(dt);
      G.Specials.updateMoves(this, dt, real);
      const edt = this.frozen ? 0 : dt; for (const e of this.enemies) e.update(edt);
      for (let i = this.enemies.length - 1; i >= 0; i--) if (this.enemies[i].gone) { const e = this.enemies[i]; if (e.destroy) e.destroy(); this.enemies.splice(i, 1); }
      this.updateShots(edt); this.updateZones(edt);
      if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
      this.fx.update(dt > 0 ? dt : real * 0.12); for (const b of this.bubbles) b.update(real);
      if (this.barEnemy && !this.barEnemy.alive) { const n = this.enemies.find((e) => e.alive && !e.noBar); if (n) { this.barEnemy = n; this.hud.setEnemy(n.name, n.marks); } }
      this.hud.update(real); if (this.def.update) this.def.update(this, dt, real);
      const p = this.player; G.Sfx.heat = G.approach(G.Sfx.heat, Math.min(1, this.combo / 14), 2, real); G.Sfx.low = p.hp / p.hpMax < 0.25 && p.hp > 0 ? 1 : 0;
    }
    updateShots(dt) {
      const g = this.shotG; g.clear();
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i]; s.age += dt; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.spin * dt; if (s.update) s.update(s, dt);
        if (!s.dead && !s.harmless) {
          const p = this.player; if (s.reflected) { for (const e of this.enemies) if (e.hittable() && Math.abs(e.x - s.x) < e.halfW + s.r && s.y > e.y - e.h - s.r && s.y < e.y + s.r) { e.takeHit(s.dmg * 2.5, { dir: G.sign(s.vx), from: p, reflected: true, heavy: true }); this.fx.spark(s.x, s.y, 16, 1.3); this.onHit(p, true); s.dead = true; break; } }
          else if (Math.abs(p.x - s.x) < p.halfW * 0.7 + s.r && s.y > p.y - p.h - s.r && s.y < p.y + s.r) {
            const r = this.strike({ x0: s.x - s.r, x1: s.x + s.r, dmg: s.dmg, from: null, dir: G.sign(s.vx) || -p.facing, knock: s.knock, onParry: () => { if (s.from && s.reflect !== false) { s.reflected = true; s.cuttable = false; const dx = s.from.x - s.x, dy = (s.from.y - (s.from.h || 100) * 0.5) - s.y, d = Math.hypot(dx, dy) || 1; s.vx = dx / d * 1300; s.vy = dy / d * 1300; s.g = 0; s.age = 0; } else s.dead = true; } });
            if (r === "hit" || r === "block") { s.dead = true; if (s.onHit) s.onHit(s, r); this.fx.spark(s.x, s.y, 8); }
          }
        }
        if (!s.dead && s.floor && s.y >= this.floorY - s.r) { if (s.onFloor) s.onFloor(s); else s.dead = true; }
        if (s.dead || s.age > s.life || s.x < -200 || s.x > this.W + 200 || s.y > G.H + 200) { if (s.onEnd) s.onEnd(s); this.shots.splice(i, 1); continue; }
        if (s.draw) s.draw(g, s); else { g.fillStyle(s.color, 1); g.fillCircle(s.x, s.y, s.r); g.lineStyle(3, 0x17203a, 1); g.strokeCircle(s.x, s.y, s.r); }
      }
    }
    updateZones(dt) {
      const g = this.fx.back, fy = this.floorY;
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i]; z.t += dt; if (z.t >= z.life || z.dead) { this.zones.splice(i, 1); continue; }
        const u = z.t / z.life, a = 0.25 + 0.3 * Math.abs(Math.sin(z.t * (8 + u * 14)));
        g.fillStyle(z.color, a * 0.7); g.fillRect(z.x0, fy - 4, z.x1 - z.x0, 26); g.fillStyle(z.color, 0.9); g.fillRect(z.x0, fy + 22 - 6, (z.x1 - z.x0) * u, 6);
        if (z.high) { g.fillStyle(z.color, 0.09 + 0.08 * u); g.fillRect(z.x0, z.y0 === undefined ? 0 : fy - z.y0, z.x1 - z.x0, z.y0 === undefined ? fy : z.y0); }
        g.lineStyle(3, z.color, 0.9); g.strokeRect(z.x0, fy - 4, z.x1 - z.x0, 26);
      }
    }
  };
})(window.G);
