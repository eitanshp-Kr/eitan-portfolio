/* Enemies. G.Enemy is the base every enemy extends; G.BotEnemy is a bot with a sword that fights the player (the roof).
   An enemy needs: x, y (its feet / lowest point, world pixels), halfW, h (height), hp, hpMax, alive, name,
   hittable(), takeHit(dmg, o), update(dt). The fight calls update every frame and takeHit when the player's sword reaches it. */
(function (G) {
  "use strict";
  const GRAV = 2700;
  G.Enemy = class {
    constructor(f, o = {}) { this.f = f; this.x = o.x || 0; this.y = o.y === undefined ? f.floorY : o.y; this.hpMax = o.hp || 60; this.hp = this.hpMax; this.halfW = o.halfW || 45; this.h = o.h || 150; this.name = o.name || ""; this.alive = true; this.boss = !!o.boss; this.stun = 0; this.marks = o.marks || []; this.gone = false; this.hidden = false; this.armor = 1; }
    hittable() { return this.alive && !this.hidden; }
    /* o: { heavy, launch, air, dir, from, type, special, reflected }. Returns false when the hit did not count. */
    takeHit(dmg, o = {}) {
      if (!this.alive || this.hidden) return false; if (this.guard && this.guard(o)) return false;
      dmg *= this.armor * (this.stun > 0 ? (this.stunMult || 1.5) : 1); this.hp -= dmg; this.f.onEnemyHit(this, dmg, o); if (this.onHit) this.onHit(dmg, o);
      if (this.hp <= 0) { this.hp = 0; this.alive = false; this.die(o); } return true;
    }
    stunFor(t) { this.stun = Math.max(this.stun, t); if (this.onStun) this.onStun(t); }
    die() { this.gone = true; }
    update(dt) { this.stun = Math.max(0, this.stun - dt); }
    destroy() {}
  };

  /* A bot that fights. o: { kind, x, hp, name, dmg, tele (seconds of warning), rest:[min,max] between attacks, moves:["slash","dash","jump"], poise (hits before it breaks away), speed, passive (stands still, a training dummy) } */
  G.BotEnemy = class extends G.Enemy {
    constructor(f, o) {
      super(f, Object.assign({ hp: 90, name: G.BOTS[o.kind].name }, o)); this.o = Object.assign({ dmg: 9, tele: 0.65, rest: [1.4, 2.4], moves: ["slash"], poise: 6, speed: 1, passive: false }, o); this.kind = o.kind;
      this.rig = new G.BotRig(f, o.kind, { scale: f.def.botScale || 3, pixel: !!f.def.pixel, floor: f.floorY, depth: 20 }); f.fx.follow(this.rig, G.hex(G.BOTS[o.kind].color));
      this.facing = -1; this.state = "idle"; this.st = 0; this.vx = 0; this.vy = 0; this.timer = G.rnd(this.o.rest[0], this.o.rest[1]); this.taken = 0; this.takenT = 0; this.mark = f.add.text(0, 0, "!", { fontFamily: G.FONT, fontSize: "72px", color: "#ff3b4a", stroke: "#fff", strokeThickness: 8 }).setOrigin(0.5).setDepth(45).setVisible(false);
    }
    set(s) { this.state = s; this.st = 0; }
    hittable() { return this.alive && !this.hidden && this.state !== "escape"; }
    onHit(dmg, o) {
      const f = this.f; this.rig.flash = 1; this.mark.setVisible(false); this.taken++; this.takenT = 1.2; if (this.zone) { this.zone.dead = true; this.zone = null; }
      if (this.hp <= 0) return;
      if (o.launch || (this.y < f.floorY - 2)) { this.set("air"); this.vy = o.launch ? -980 : -420; this.vx = (o.dir || 1) * (o.launch ? 60 : 110); this.y -= 2; this.rig.play("knock", { restart: true }); return; }
      if (this.stun <= 0 && this.taken >= this.o.poise && !this.o.passive) { this.taken = 0; this.set("escape"); this.vx = -this.facing * 900; this.rig.play("backdash", { restart: true }); f.fx.puff(this.x, this.y, 5); G.Sfx.play("dash"); return; }
      this.set("hurt"); this.vx = (o.dir || 1) * (o.heavy ? 520 : 170); this.rig.play("hurt", { restart: true });
    }
    onStun() { this.set("stun"); this.mark.setVisible(false); if (this.zone) { this.zone.dead = true; this.zone = null; } this.rig.play("scared"); this.f.fx.word("STUNNED!", this.x, this.y - 230, 40, "#ffe27a"); }
    die(o) { const f = this.f; this.set("ko"); this.vx = (o.dir || 1) * 560; this.vy = -760; this.y -= 2; this.rig.play("ko", { restart: true }); this.mark.setVisible(false); f.slowmo(0.3, 0.7); f.shake(0.016, 260); G.Sfx.play("ko"); f.fx.ring(this.x, this.y - 90, 260); if (this.o.onDie) this.o.onDie(this); }
    update(dt) {
      super.update(dt); const f = this.f, p = f.player, rig = this.rig, o = this.o, floor = f.floorY; this.st += dt; this.takenT -= dt; if (this.takenT <= 0) this.taken = 0;
      const dx = p.x - this.x, dist = Math.abs(dx);
      switch (this.state) {
        case "idle": {
          this.facing = G.sign(dx) || this.facing; if (o.passive) { rig.play("idle"); break; }
          const want = 185; if (dist > want + 30) { this.x += this.facing * 250 * o.speed * dt; rig.play("run"); } else if (dist < want - 70) { this.x -= this.facing * 170 * dt; rig.play("back"); } else rig.play("idle");
          this.timer -= dt; if (this.timer <= 0 && !f.won && p.state !== "ko" && f.controllable) { this.move = G.pick(o.moves); if (this.move === "slash" && dist > 330) this.move = o.moves.includes("dash") ? "dash" : "slash"; this.set("tele"); rig.play("charge"); this.mark.setVisible(true); G.Sfx.play("warn"); if (this.move === "dash") this.zone = f.warn(Math.min(this.x, this.x + this.facing * 560), Math.max(this.x, this.x + this.facing * 560), o.tele, { quiet: true }); if (this.move === "jump") { this.jx = p.x; } }
          break;
        }
        case "tele": {
          this.mark.setPosition(this.x, this.y - 250 + Math.sin(this.st * 30) * 4).setScale(1 + Math.sin(this.st * 20) * 0.1);
          if (this.move === "slash" && dist > 230) this.x += this.facing * 330 * dt;
          if (this.st >= o.tele) { this.mark.setVisible(false); this.set("attack"); this.hit = false; this.zone = null;
            if (this.move === "slash") { rig.play("a1", { restart: true, dur: 0.34 }); G.Sfx.play("swoosh"); }
            else if (this.move === "dash") { rig.play("dash", { restart: true, dur: 0.4 }); G.Sfx.play("dash"); this.x0 = this.x; }
            else if (this.move === "jump") { this.vy = -1250; this.vx = G.clamp((this.jx - this.x) / 0.92, -900, 900); this.y -= 2; rig.play("launch", { restart: true, next: "fall" }); G.Sfx.play("jump"); this.zone = f.warn(this.jx - 120, this.jx + 120, 0.9, { quiet: true }); }
            else if (this.move === "combo") { rig.play("a1", { restart: true, dur: 0.3 }); this.n = 0; G.Sfx.play("swoosh"); }
          }
          break;
        }
        case "attack": {
          if (this.move === "slash") { if (this.st < 0.1) this.x += this.facing * 900 * dt; if (!this.hit && this.st >= 0.11) { this.hit = true; f.strike({ x0: Math.min(this.x, this.x + this.facing * 190), x1: Math.max(this.x, this.x + this.facing * 190), y1: 200, dmg: o.dmg, from: this }); f.fx.slash(this.x + this.facing * 110, this.y - 100, 0.5 * this.facing, 190, G.hex(G.BOTS[this.kind].color)); } if (this.st >= 0.36) { this.set("recover"); this.timer = 0.75; } }
          else if (this.move === "combo") { if (this.st < 0.08) this.x += this.facing * 700 * dt; if (!this.hit && this.st >= 0.1) { this.hit = true; f.strike({ x0: Math.min(this.x, this.x + this.facing * 190), x1: Math.max(this.x, this.x + this.facing * 190), y1: 200, dmg: o.dmg * (this.n === 2 ? 1.3 : 0.7), heavy: this.n === 2, knock: this.n === 2 ? 480 : 0, from: this }); f.fx.slash(this.x + this.facing * 110, this.y - 100, (this.n % 2 ? -0.6 : 0.5) * this.facing, 190, G.hex(G.BOTS[this.kind].color)); } if (this.st >= 0.32) { this.n++; if (this.n >= 3) { this.set("recover"); this.timer = 0.95; } else { this.st = 0; this.hit = false; this.facing = G.sign(p.x - this.x) || this.facing; rig.play(["a1", "a2", "a3"][this.n], { restart: true, dur: this.n === 2 ? 0.4 : 0.3 }); G.Sfx.play("swoosh"); } } }
          else if (this.move === "dash") { const u = this.st / 0.4, nx = this.x0 + this.facing * 560 * G.ease.out(u), a = Math.min(this.x, nx), b = Math.max(this.x, nx); this.x = nx; if (!this.hit) { const r = f.strike({ x0: a - 30, x1: b + 30, y1: 160, dmg: o.dmg * 1.2, knock: 380, from: this }); if (r !== "miss") this.hit = true; } if (Math.random() < 0.5) f.fx.ghost(rig, G.hex(G.BOTS[this.kind].color)); if (u >= 1) { this.set("recover"); this.timer = 0.9; } }
          else if (this.move === "jump") { this.vy += GRAV * dt; this.y += this.vy * dt; this.x += this.vx * dt; if (this.y >= floor && this.vy > 0) { this.y = floor; f.strike({ x0: this.x - 130, x1: this.x + 130, y1: 120, dmg: o.dmg * 1.4, knock: 420, heavy: true, from: this }); f.fx.ring(this.x, floor - 10, 200); f.fx.puff(this.x, floor, 12, 1.5); f.shake(0.012, 200); G.Sfx.play("thud"); rig.play("land", { restart: true }); this.set("recover"); this.timer = 1.0; } }
          break;
        }
        case "recover": { rig.name === "idle" || rig.a.loop ? rig.play("scared") : 0; this.timer -= dt; if (this.timer <= 0) { this.set("idle"); this.timer = G.rnd(o.rest[0], o.rest[1]); } break; }
        case "hurt": { this.x += this.vx * dt; this.vx *= Math.exp(-9 * dt); if (this.st >= 0.3) { this.set("idle"); this.timer = Math.max(this.timer, 0.5); } break; }
        case "stun": { rig.play("scared"); if (this.stun <= 0) { this.set("idle"); this.timer = 0.6; } break; }
        case "escape": { this.x += this.vx * dt; this.vx *= Math.exp(-6 * dt); if (this.st >= 0.28) { this.set("idle"); this.timer = 0.35; } break; }
        case "air": { this.vy += GRAV * 0.8 * dt; this.y += this.vy * dt; this.x += this.vx * dt; if (this.y >= floor && this.vy > 0) { this.y = floor; this.set("down"); rig.play("ko", { restart: true, dur: 0.25 }); f.fx.puff(this.x, floor, 8); G.Sfx.play("thud", 0.6); } break; }
        case "down": { if (this.st > 0.5) { this.set("idle"); rig.play("getup", { restart: true }); this.timer = Math.max(this.timer, 0.7); } break; }
        case "ko": { if (this.y < floor || this.vy < 0) { this.vy += GRAV * dt; this.y += this.vy * dt; this.x += this.vx * dt; if (this.y >= floor) { this.y = floor; this.vy = 0; f.fx.puff(this.x, floor, 10); G.Sfx.play("thud"); } } else { this.x += this.vx * dt; this.vx *= Math.exp(-6 * dt); } break; }
        default: break;   // "script": the stage moves it
      }
      this.x = G.clamp(this.x, f.left + 50, f.right - 50); rig.x = this.x; rig.y = this.y; rig.facing = this.state === "ko" ? rig.facing : this.facing; rig.update(dt);
    }
    destroy() { this.rig.destroy(); this.mark.destroy(); }
  };
})(window.G);
