/* ESCAPE THE 8 TO 5 — core: namespace, helpers, save, flow of steps.
   Everything hangs on the global G. Files are plain scripts, loaded in the order index.html names them. */
window.G = window.G || {};
(function (G) {
  "use strict";
  G.H = 720;                      // logical height; width follows the screen (1280..1600)
  G.W = 1280;
  G.INK = "#17203a";
  G.FONT = '"Bangers","Impact","Arial Black",sans-serif';
  G.FONT2 = '"Trebuchet MS","Segoe UI",system-ui,sans-serif';
  G.dt = 1 / 60;
  G.debug = /[?&#]debug/.test(location.href) || /debug/.test(location.hash);

  // ---------- small maths ----------
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.ramp = (t, a, b) => G.clamp((t - a) / (b - a), 0, 1);
  G.sign = (v) => (v < 0 ? -1 : 1);
  G.rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  G.pick = (list) => list[Math.floor(Math.random() * list.length)];
  G.ease = {
    out: (t) => 1 - (1 - t) * (1 - t),
    out3: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t,
    in3: (t) => t * t * t,
    io: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    elastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * 2.0944) + 1),
  };
  // moves a value toward a target, smoothly and independent of frame rate
  G.approach = (v, target, rate, dt) => v + (target - v) * (1 - Math.exp(-rate * dt));
  G.hex = (css) => parseInt(css.replace("#", ""), 16);
  G.shade = (css, k) => { // k<0 darker, k>0 lighter
    const n = G.hex(css); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
    return "#" + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
  };

  // ---------- the three bots ----------
  G.BOTS = {
    claude: { name: "CLAUDE", slot: 0, color: "#f47230", speed: 1, power: 1, hp: 100, special: "FOUR ELEMENTS", blade: 0 },
    grok: { name: "GROK", slot: 1, color: "#257de0", speed: 0.82, power: 1.45, hp: 125, special: "THUNDER STRIKE", blade: 2 },
    muse: { name: "MUSE", slot: 2, color: "#00b894", speed: 1.28, power: 0.78, hp: 85, special: "ENERGY BEAMS", blade: 1 },
  };

  // ---------- save (this device only) ----------
  const KEY = "escape-8-to-5";
  G.Save = {
    data: { step: 0, best: 0, sound: true, done: false },
    load() { try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); if (d && typeof d === "object") Object.assign(this.data, d); } catch (e) { /* no storage: play without it */ } return this.data; },
    store() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ } },
    reset() { this.data.step = 0; this.data.done = false; this.store(); },
  };

  // ---------- flow: worlds register their steps, the game walks through them ----------
  // A step is { scene: "<Phaser scene key>", data: {...}, world: "<id>", label: "..." , checkpoint: true|false }
  G.Flow = {
    worlds: [], steps: [], at: 0, run: null,
    register(world) { this.worlds.push(world); },
    build() {
      this.worlds.sort((a, b) => (a.order || 0) - (b.order || 0));
      this.steps = [];
      for (const w of this.worlds) for (const s of w.steps) this.steps.push(Object.assign({ world: w.id }, s));
    },
    newRun() { this.run = { t0: Date.now(), hits: 0, maxCombo: 0, damage: 0, retries: 0 }; },
    start(scene, index) {
      this.at = G.clamp(index | 0, 0, this.steps.length - 1);
      if (!this.run) this.newRun();
      const s = this.steps[this.at];
      if (s.checkpoint !== false) { G.Save.data.step = this.at; G.Save.store(); }
      G.log("step", this.at, s.scene, s.label || "");
      scene.scene.start(s.scene, Object.assign({}, s.data, { step: this.at, world: s.world }));
    },
    next(scene) { if (this.at + 1 >= this.steps.length) { scene.scene.start("Title"); return; } this.start(scene, this.at + 1); },
    retry(scene) { if (this.run) this.run.retries++; this.start(scene, this.at); },
    world(id) { return this.worlds.find((w) => w.id === id); },
    stepWorld() { return this.world(this.steps[this.at].world); },
  };
  /* How the bots look in each world: null = the drawn 2D look, "toon" = 3D cartoon (office), "real" = 3D with realistic light (New York). */
  G.WORLD_LOOK = { office: "toon", ny: "real" };
  G.lookNow = function () { const m = /[#&]look3d=(\w+)/.exec(location.hash); if (m) return m[1] === "off" ? null : m[1]; const s = G.Flow.steps[G.Flow.at]; return (s && G.WORLD_LOOK[s.world]) || null; };
  G.Stages = {};      // fight stage definitions by name (see fight.js)
  G.Cutscenes = {};   // cutscene definitions by name (see cutscene.js)
  G.log = (...a) => { if (G.debug) console.log("[G]", ...a); };

  // ---------- generator scripts: yield seconds, or a function that returns true when done ----------
  G.Script = class {
    constructor() { this.list = []; }
    run(gen) { const s = { gen, wait: 0, cond: null, done: false }; this.list.push(s); return s; }
    stop(s) { if (s) s.done = true; }
    clear() { this.list.length = 0; }
    update(dt) {
      G.dt = dt;   // scripts that count time themselves add G.dt each frame
      for (let i = 0; i < this.list.length; i++) {
        const s = this.list[i]; if (s.done) continue;
        if (s.wait > 0) { s.wait -= dt; if (s.wait > 0) continue; }
        if (s.cond) { if (!s.cond()) continue; s.cond = null; }
        let guard = 0;
        while (!s.done && guard++ < 50) {
          let r; try { r = s.gen.next(); } catch (e) { console.error("script error", e); s.done = true; break; }
          if (r.done) { s.done = true; break; }
          const v = r.value;
          if (typeof v === "number") { if (v > 0) { s.wait = v; break; } }
          else if (typeof v === "function") { if (!v()) { s.cond = v; break; } }
          else break; // yield with nothing: wait one frame
        }
      }
      for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].done) this.list.splice(i, 1);
    }
  };

  // ---------- screen size ----------
  G.fitWidth = () => {
    const w = window.innerWidth || 1280, h = window.innerHeight || 720, a = w / Math.max(1, h);
    return Math.round(G.clamp(a, 16 / 10, 2.17) * G.H / 2) * 2;
  };
  G.portrait = () => (window.innerHeight || 1) > (window.innerWidth || 1) * 1.05;
})(window.G);
