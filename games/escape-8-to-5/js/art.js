/* Drawing of the three bots on a 2D canvas. The shapes are the ones of the fight on the jobs site (SVG paths),
   drawn here with Path2D so that every part can move every frame.
   Units: the bot stands with its feet at (0,0), about 66 units tall, looking right. */
(function (G) {
  "use strict";
  const INK = G.INK, P2 = (d) => new Path2D(d);
  const BODY = [
    "M-17 -30C-17 -44 -10 -51 0 -51S17 -44 17 -30C17 -18 10 -12 0 -12S-17 -18 -17 -30Z",
    "M-9 -49H9Q18 -49 18 -40V-22Q18 -12 8 -12H-8Q-18 -12 -18 -22V-40Q-18 -49 -9 -49Z",
    "M-5 -46H5Q21 -46 21 -29T5 -12H-5Q-21 -12 -21 -29T-5 -46Z"].map(P2);
  const BLADES = [
    { blade: P2("M17 -3H58L66 0L58 3H17Z"), line: P2("M19 0H60"), guard: (c, col) => { c.fillStyle = col; rr(c, 14, -9, 4, 18, 2); c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke(); } },
    { blade: P2("M17 -2.5Q44 -4 67 -13Q50 5 17 3.5Z"), line: P2("M20 1Q44 0 58 -7"), guard: (c, col) => { c.fillStyle = col; c.beginPath(); c.arc(16, 0, 6, 0, 7); c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke(); } },
    { blade: P2("M17 -3L50 -7Q62 -7 65 -1Q58 7 46 6L17 3Z"), line: P2("M21 0Q44 1 58 -1"), guard: (c, col) => { c.strokeStyle = col; c.lineWidth = 4; c.lineCap = "round"; c.stroke(P2("M17 -7Q10 0 17 8")); } }];
  const FACE = {
    brows: P2("M-11 -44L-2 -39M15 -44L6 -39"), teeth: P2("M-1.5 -26V-19M2 -26V-19M5.5 -26V-19"),
    happyEyes: P2("M-10 -32Q-5.5 -39 -1 -32M4 -32Q8.5 -39 13 -32"), happyMouth: P2("M-4 -26H8Q7 -18 2 -18T-4 -26Z"),
    sadBrows: P2("M-11 -40L-3 -43M14 -40L6 -43"), sadMouth: P2("M-3 -22Q2 -27 7 -22"), calmMouth: P2("M-2 -24Q2 -21 6 -24"),
    tear: P2("M13 -28Q16 -23 13 -22T13 -28Z"), koEyes: P2("M-8.5 -37L-1.5 -29M-1.5 -37L-8.5 -29M4.5 -37L11.5 -29M11.5 -37L4.5 -29"),
    koMouth: P2("M-4 -21Q-1.5 -24.5 1 -21.5T6 -21.5T10 -22.5"), tongue: P2("M-2 -23Q-8 -25 -13 -23.5Q-17 -21.5 -14.5 -18.5Q-10 -16.5 -1 -19Z"),
    worryBrows: P2("M-11 -41L-3 -44M14 -41L6 -44"), blink: P2("M-10 -33H0M3 -33H13"),
    crown: P2("M-10 -51L-12 -63L-5 -57L0 -66L5 -57L12 -63L10 -51Z"),
  };
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  const line = (c, path, w = 2.2, col = INK) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(path); };

  const DEF = { q: 1, l: 0, r: 0, s: -30, armB: 0, legA: 0, legB: 0, tuck: 0, face: "calm", blink: 0, lookX: 0, lookY: 0, mouth: 0, sword: true, swordGlow: 0, t: 0, flash: 0, crown: false, hat: true, swordScale: 1, sweat: 0 };
  G.Art = {
    DEF,
    pose(o) { return Object.assign({}, DEF, o); },
    /* draws one bot. c: context already moved to the feet and scaled. kind: claude|grok|muse. p: pose (see DEF) */
    bot(c, kind, p) {
      const B = G.BOTS[kind], slot = B.slot, col = p.color || B.color, dark = G.shade(col, -0.32), t = p.t || 0;
      c.save();
      c.rotate(p.l * Math.PI / 180); c.translate(0, -28); c.rotate(p.r * Math.PI / 180); c.translate(0, 28);
      const q = Math.max(0.3, p.q); c.scale(1 / Math.sqrt(q), q);
      // legs
      for (const [x, a] of [[-7, p.legA], [5, p.legB]]) {
        c.save(); c.translate(x, -14); c.rotate((a * 38 - p.tuck * 55) * Math.PI / 180);
        c.lineCap = "round"; c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 11 - p.tuck * 3); c.stroke();
        c.translate(0, 14 - p.tuck * 3); c.fillStyle = INK; c.fill(P2("M-3 0Q-3 -5 1 -5Q7 -4 7 0Z")); c.restore();
      }
      // back arm
      c.save(); c.translate(-15, -24); c.rotate(p.armB * Math.PI / 180); c.lineCap = "round"; c.lineWidth = 5; c.strokeStyle = dark; c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, 9); c.stroke(); c.restore();
      // things behind the body
      if (slot === 0) { // Claude: the tail of the scarf waves
        c.save(); c.translate(-13, -17); c.rotate(Math.sin(t * 7) * 0.22 + (p.wind || 0)); c.translate(13, 17); c.fillStyle = "#2457c9"; c.fill(P2("M-13 -19Q-24 -24 -31 -17Q-26 -16 -29 -10Q-20 -9 -12 -15Z")); c.restore();
      }
      // body
      c.fillStyle = col; c.fill(BODY[slot]); c.lineWidth = 1.5; c.strokeStyle = dark; c.lineJoin = "round"; c.stroke(BODY[slot]);
      c.save(); c.clip(BODY[slot]); c.fillStyle = "rgba(255,255,255,.16)"; c.beginPath(); c.ellipse(-7, -43, 11, 7, -0.5, 0, 7); c.fill(); c.fillStyle = "rgba(0,0,30,.13)"; c.beginPath(); c.ellipse(4, -9, 26, 9, 0, 0, 7); c.fill(); c.restore();
      // what each bot wears
      if (slot === 0) { c.fillStyle = "#2457c9"; c.fill(P2("M-15.5 -21Q0 -13 15.5 -21L14 -15Q0 -8 -14 -15Z")); }
      if (slot === 1) { c.lineWidth = 3; c.strokeStyle = INK; c.lineCap = "butt"; c.stroke(P2("M-18 -33C-20 -58 20 -58 18 -33")); c.fillStyle = INK; rr(c, -23, -39, 8, 14, 4); c.fill(); rr(c, 15, -39, 8, 14, 4); c.fill(); c.fillStyle = "#6fd2ff"; c.beginPath(); c.arc(19, -32, 1.6 + Math.sin(t * 9) * 0.5, 0, 7); c.fill(); }
      if (slot === 2 && p.hat) { c.fillStyle = "#a34a05"; c.fill(P2("M-10 -44Q0 -56 10 -44Z")); c.lineWidth = 2; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, -54); c.lineTo(0, -50); c.stroke(); c.save(); c.translate(0, -54); c.scale(Math.cos(t * (p.spin || 9)), 1); c.fillStyle = INK; c.fill(P2("M-12 0Q-6 -4 0 0Q6 4 12 0Q6 -4 0 0Q-6 4 -12 0Z")); c.restore(); }
      // face
      const f = p.face, lx = p.lookX * 1.6, ly = p.lookY * 1.6;
      if (f === "ko") { line(c, FACE.koEyes, 3); line(c, FACE.koMouth, 2.4); if (p.tongue) { c.fillStyle = "#ff7d95"; c.fill(FACE.tongue); line(c, FACE.tongue, 1.4); } }
      else {
        if (f === "happy") { line(c, FACE.happyEyes); }
        else if (p.blink > 0.5) line(c, FACE.blink, 2.4);
        else for (const x of [-5, 8]) {
          const big = f === "oh" || f === "hurt" ? 1.18 : 1;
          c.fillStyle = "#fff"; c.beginPath(); c.arc(x, -33, 5.2 * big, 0, 7); c.fill();
          c.fillStyle = INK; c.beginPath(); c.arc(x + 1.4 + lx, -33 + ly + (f === "sad" ? 1.6 : 0), f === "hurt" ? 1.6 : 2.5, 0, 7); c.fill();
        }
        if (f === "mad" || f === "block") { line(c, FACE.brows, 2.8); c.fillStyle = "#fff"; rr(c, -5, -26, 14, 7, 2.5); c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); line(c, FACE.teeth, 1.1); }
        else if (f === "happy") { c.fillStyle = INK; c.fill(FACE.happyMouth); }
        else if (f === "sad") { line(c, FACE.sadBrows, 2); line(c, FACE.sadMouth); c.fillStyle = "#7cc4ff"; c.fill(FACE.tear); }
        else if (f === "oh" || f === "hurt") { line(c, FACE.worryBrows, 2); c.fillStyle = INK; c.beginPath(); c.ellipse(2, -22, 3 + p.mouth * 2, 3.4 + p.mouth * 3, 0, 0, 7); c.fill(); }
        else if (f === "talk") { c.fillStyle = INK; c.beginPath(); c.ellipse(2, -23, 3.4, 1 + Math.abs(Math.sin(t * 16)) * 3.2, 0, 0, 7); c.fill(); }
        else line(c, FACE.calmMouth);
      }
      if (p.sweat > 0) { c.fillStyle = "rgba(160,215,255,.9)"; for (let i = 0; i < 2; i++) { const a = (t * 1.6 + i * 0.5) % 1; c.beginPath(); c.ellipse(-19 - a * 6, -44 + a * 16 + i * 3, 1.6, 2.6, 0.4, 0, 7); c.fill(); } }
      if (p.crown) { c.fillStyle = "#f2b705"; c.fill(FACE.crown); c.lineWidth = 1.2; c.strokeStyle = "#a56a00"; c.stroke(FACE.crown); }
      // sword arm and blade
      c.save(); c.translate(15, -24); c.rotate(p.s * Math.PI / 180);
      c.lineCap = "round"; c.lineWidth = 5; c.strokeStyle = col; c.beginPath(); c.moveTo(0, 0); c.lineTo(13, 0); c.stroke();
      if (p.sword) {
        const bl = BLADES[B.blade]; c.save(); c.translate(13, 0); c.scale(p.swordScale, p.swordScale); c.translate(-13, 0);
        if (p.swordGlow > 0) { c.shadowColor = p.glowColor || "#fff"; c.shadowBlur = 14 * p.swordGlow; }
        c.fillStyle = "#eef3fb"; c.fill(bl.blade); c.shadowBlur = 0; c.lineWidth = 1.4; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(bl.blade); c.lineWidth = 1.3; c.strokeStyle = "#a9b7d0"; c.stroke(bl.line); bl.guard(c, col); c.restore();
      }
      c.fillStyle = col; c.beginPath(); c.arc(13, 0, 4, 0, 7); c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
      c.restore();
      c.restore();
    },
    /* where a point of the sword is, in bot units from the feet (x forward, y up negative). d: distance along the blade */
    tip(p, d) {
      const a = p.s * Math.PI / 180; let x = 15 + Math.cos(a) * d, y = -24 + Math.sin(a) * d;
      y *= p.q; x /= Math.sqrt(p.q);
      const r = p.r * Math.PI / 180, cx = x, cy = y + 28; x = cx * Math.cos(r) - cy * Math.sin(r); y = cx * Math.sin(r) + cy * Math.cos(r) - 28;
      const l = p.l * Math.PI / 180; return [x * Math.cos(l) - y * Math.sin(l), x * Math.sin(l) + y * Math.cos(l)];
    },
    /* a round portrait for the HUD */
    portrait(c, kind, size, face) {
      const B = G.BOTS[kind]; c.save(); c.beginPath(); c.arc(size / 2, size / 2, size / 2 - 2, 0, 7); c.fillStyle = G.shade(B.color, -0.55); c.fill(); c.clip();
      c.translate(size / 2 - 1, size * 0.5 + 31 * size / 62); c.scale(size / 52, size / 52); this.bot(c, kind, this.pose({ face: face || "mad", sword: false, s: 60, hat: true }));
      c.restore(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.beginPath(); c.arc(size / 2, size / 2, size / 2 - 2, 0, 7); c.stroke();
    },
    /* the treasure chest of the roof. open: 0..1 */
    chest(c, open, glow) {
      c.save();
      if (glow) { const g = c.createRadialGradient(0, -12, 0, 0, -12, 46); g.addColorStop(0, "rgba(255,236,150,.55)"); g.addColorStop(1, "rgba(255,236,150,0)"); c.fillStyle = g; c.fillRect(-46, -58, 92, 92); }
      c.lineJoin = "round"; c.lineWidth = 2; c.strokeStyle = INK;
      c.fillStyle = "#c97b2a"; rr(c, -20, -18, 40, 18, 2); c.fill(); c.stroke();
      c.save(); c.translate(0, -18 - 10 * open); c.scale(1, 1 - 0.3 * open); c.fillStyle = "#d98a35"; c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(-20, -15, 0, -15); c.quadraticCurveTo(20, -15, 20, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#f4c531"; c.fillRect(-13, -14, 4, 14); c.fillRect(9, -14, 4, 14); c.restore();
      c.fillStyle = "#f4c531"; c.fillRect(-13, -18, 4, 18); c.fillRect(9, -18, 4, 18); c.fillRect(-20, -19.5, 40, 3); rr(c, -4, -15, 8, 9, 1.5); c.fill(); c.stroke(); c.fillStyle = INK; c.fillRect(-1, -12, 2, 4);
      c.restore();
    },
    rr,
  };
})(window.G);
