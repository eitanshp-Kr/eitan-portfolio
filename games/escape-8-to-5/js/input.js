/* Input: turns touches and keys into the game's few actions.
   Touch: quick tap = strike · swipe up = launch · swipe left/right = dash · hold (or two fingers) = block.
   Keys: A/D or arrows move · J strike · W/Up/Space launch · K dash · L or S block · I special · U volley · Y rage · O triple · 1 2 3 swap · P/Esc pause.
   handlers: { attack(), swipe(dir), block(on), special(), volley(), rage(), triple(), swap(i), pause(), any() } */
(function (G) {
  "use strict";
  const HOLD = 0.16, SWIPE = 34;
  G.Input = class {
    constructor(scene, h) {
      this.scene = scene; this.h = h; this.moveX = 0; this.touches = new Map(); this.blockKey = false; this.blockTouch = false; this.enabled = true; this.usedTouch = false;
      scene.input.addPointer(2);
      scene.input.on("pointerdown", (p, over) => { if (h.any) h.any(); if (!this.enabled || (over && over.length)) return; if (p.wasTouch) this.usedTouch = true; this.touches.set(p.id, { x: p.x, y: p.y, t: 0, swiped: false, block: false }); if (this.touches.size >= 2) this.setTouchBlock(true, p.id); });
      scene.input.on("pointermove", (p) => { const t = this.touches.get(p.id); if (!t || t.swiped || t.block) return; const dx = p.x - t.x, dy = p.y - t.y; if (Math.hypot(dx, dy) > SWIPE) { t.swiped = true; if (this.enabled) h.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy < 0 ? "up" : "down"); } });
      const up = (p) => { const t = this.touches.get(p.id); if (!t) return; this.touches.delete(p.id); if (t.block || this.blockTouch) { if (![...this.touches.values()].some((o) => o.block)) this.setTouchBlock(false); } else if (!t.swiped && this.enabled) h.attack(); };
      scene.input.on("pointerup", up); scene.input.on("pointerupoutside", up);
      const kb = scene.input.keyboard; if (kb) {
        this.keys = kb.addKeys("A,D,LEFT,RIGHT,L,S,DOWN", false);
        kb.on("keydown", (e) => {
          if (e.repeat) return; if (h.any) h.any(); const k = e.code;
          if (k === "KeyP" || k === "Escape") { h.pause(); return; }
          if (!this.enabled) return;
          if (k === "KeyJ" || k === "KeyZ") h.attack();
          else if (k === "KeyW" || k === "ArrowUp" || k === "Space") h.swipe("up");
          else if (k === "KeyK" || k === "KeyX" || k === "ShiftLeft") h.swipe(this.moveX > 0 ? "right" : this.moveX < 0 ? "left" : "back");
          else if (k === "KeyI" || k === "KeyC") h.special();
          else if (k === "KeyU" || k === "KeyV") { if (h.volley) h.volley(); }
          else if (k === "KeyY" || k === "KeyB") { if (h.rage) h.rage(); }
          else if (k === "KeyO") h.triple();
          else if (k === "Digit1" || k === "Digit2" || k === "Digit3") h.swap(+k.slice(-1) - 1);
          if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) e.preventDefault();
        });
      }
    }
    setTouchBlock(on, id) { if (on) for (const t of this.touches.values()) t.block = true; if (this.blockTouch !== on) { this.blockTouch = on; this.syncBlock(); } }
    syncBlock() { const on = this.blockKey || this.blockTouch; if (on !== this.blocking) { this.blocking = on; this.h.block(on && this.enabled); } }
    update(dt) {
      const k = this.keys; this.moveX = 0;
      if (k) { this.moveX = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0); const b = k.L.isDown || k.S.isDown || k.DOWN.isDown; if (b !== this.blockKey) { this.blockKey = b; this.syncBlock(); } }
      for (const t of this.touches.values()) { t.t += dt; if (!t.swiped && !t.block && t.t > HOLD) { t.block = true; this.setTouchBlock(true); } }
      if (!this.enabled) this.moveX = 0;
    }
    reset() { this.touches.clear(); this.blockTouch = false; this.blockKey = false; this.syncBlock(); }
  };
})(window.G);
