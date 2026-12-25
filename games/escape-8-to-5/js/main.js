/* Starts the game. Loaded last. */
(function (G) {
  "use strict";
  // Every text gets room above and below its letters: some browsers measure this font too short and shave the tops and bottoms.
  const mkText = Phaser.GameObjects.GameObjectFactory.prototype.text;
  Phaser.GameObjects.GameObjectFactory.prototype.text = function (x, y, text, style) { style = Object.assign({}, style); if (style.padding === undefined) style.padding = { x: 6, y: 10 }; return mkText.call(this, x, y, text, style); };
  const scenes = [G.Boot, G.Title, G.Cutscene, G.Slide, G.Fight].concat(G.Scenes || []);
  G.game = new Phaser.Game({
    type: Phaser.AUTO, parent: "game", backgroundColor: "#05060f",
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: G.fitWidth(), height: G.H },
    input: { activePointers: 3 }, fps: { target: 60, limit: 60 }, render: { antialias: true, powerPreference: "high-performance" }, audio: { noAudio: true },
    scene: scenes,
  });
  // The game box follows the part of the page that is really visible (a phone's bars and a framed page can cover the edges of a full-height box).
  const box = document.getElementById("game");
  function fitBox() { const v = window.visualViewport, w = Math.round(v ? v.width : innerWidth), h = Math.round(v ? v.height : innerHeight); if (!box || w < 50 || h < 50) return;
    box.style.inset = "auto"; box.style.left = Math.round(v ? v.offsetLeft : 0) + "px"; box.style.top = Math.round(v ? v.offsetTop : 0) + "px"; box.style.width = w + "px"; box.style.height = h + "px"; if (G.game.isBooted && G.game.canvas) G.game.scale.refresh(); }
  if (window.visualViewport) { visualViewport.addEventListener("resize", fitBox); visualViewport.addEventListener("scroll", fitBox); }
  addEventListener("resize", fitBox); addEventListener("orientationchange", () => { setTimeout(fitBox, 300); setTimeout(fitBox, 900); }); fitBox(); setTimeout(fitBox, 500);
  // The phone held upright: ask to turn it (a small bot turns a phone), with a way to play anyway.
  const turn = document.getElementById("turn"), cv = document.getElementById("turn-bot"); let anyway = false, t0 = performance.now();
  function check() { const show = G.portrait() && !anyway; if (turn) turn.style.display = show ? "flex" : "none"; G.turnShown = show; }
  function drawTurn(now) {
    if (G.turnShown && cv) { const c = cv.getContext("2d"), t = (now - t0) / 1000, u = (t % 2.4) / 2.4, a = G.ease.io(G.clamp(u * 2, 0, 1)) * Math.PI / 2; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 260, 220);
      c.save(); c.translate(150, 95); c.rotate(a); c.fillStyle = "#101633"; c.strokeStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.roundRect(-34, -62, 68, 124, 12); c.fill(); c.stroke(); c.fillStyle = "#38ff7a"; c.fillRect(-26, -48, 52, 92); c.restore();
      c.setTransform(1.9, 0, 0, 1.9, 62, 205); G.Art.bot(c, "claude", G.Art.pose({ s: -40 - Math.sin(a * 2) * 30, sword: false, face: "happy", q: 1 + Math.sin(t * 6) * 0.03, t, armB: -20 })); }
    requestAnimationFrame(drawTurn);
  }
  addEventListener("resize", check); addEventListener("orientationchange", () => setTimeout(check, 300)); check(); requestAnimationFrame(drawTurn);
  const b = document.getElementById("turn-go"); if (b) b.addEventListener("click", () => { anyway = true; check(); });
  // leave the page: silence
  document.addEventListener("visibilitychange", () => { if (G.Sfx.ctx) { if (document.hidden) G.Sfx.ctx.suspend(); else G.Sfx.ctx.resume(); } if (document.hidden && G.current && G.current.togglePause && !G.current.paused && !G.current.over) G.current.togglePause(); });
  // the game survives a republish of the page: nothing to keep but the save, which is already stored
})(window.G);
