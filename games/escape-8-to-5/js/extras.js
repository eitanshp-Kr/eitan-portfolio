/* Extras: the music of every world. All of it is made in code with the game's own sequencer (see sfx.js),
   and every song is the one shared melody S.THEME in a different dress:
     intro  = quiet lo-fi morning (electric piano, a ticking clock)
     roof   = (exists in sfx.js) Japanese drums; here it only gets more drum patterns, a koto pluck and a deep "don"
     office = elevator bossa that goes mad as m.heat rises
     ny     = fast guitars (palm-muted chug, a lead line with bend and vibrato)
     pixels = chiptune (square lead, fast arpeggios, triangle bass, noise drums); final = the same, darker and faster
     ending = beach (ukulele strum, steel-drum theme in major, shaker)
   Rules kept here: every note that starts also stops, at most about 8 notes per 16th step, modest peaks (music sits under effects and voices). */
(function (G) {
  "use strict";
  const S = G.Sfx; if (!S) return;
  const hz = S.hz, TH = S.THEME;
  // ---- harmony under the theme: one chord for every 8 steps (half a bar). [root (midi), minor?]
  const MIN = [[57, 1], [57, 1], [53, 0], [48, 0], [57, 1], [50, 1], [52, 1], [57, 1]];   // Am Am F C | Am Dm Em Am
  const MAJ = [[57, 0], [57, 0], [54, 1], [49, 1], [57, 0], [50, 0], [52, 0], [57, 0]];   // A A F#m C#m | A D E A  (the sunny version)
  const chord = (i, set) => (set || MIN)[Math.floor((((i % 64) + 64) % 64) / 8)];
  const tri = (c) => [c[0], c[0] + (c[1] ? 3 : 4), c[0] + 7];
  const sunny = (n) => (n ? n + ([0, 5, 7].includes(n % 12) ? 1 : 0) : 0);                  // A minor → A major
  /* how many steps the theme note at step i rings before the next one */
  const gap = (i) => { let n = 1; while (n < 8 && !TH[(i + n) % 64]) n++; return n; };
  const rnd = (i, k = 1) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };   // the same "random" every time round

  /* one voice on the music bus, with what the plain S.note cannot do: glide, vibrato, detune, a filter, a held level.
     o: { a: attack secs, sus: level kept until the end (0..1 of peak; without it the note just dies away), from: start at f*from and glide,
          glide: secs, vib: Hz, vibAmt: share of f, det: cents, lp: lowpass Hz, lp2: lowpass at the end, q } */
  function voice(t, type, f, len, peak, o) {
    o = o || {}; const c = S.ctx, osc = c.createOscillator(), g = c.createGain(), a = o.a || 0.004, end = t + a + len; osc.type = type;
    if (o.from) { osc.frequency.setValueAtTime(f * o.from, t); osc.frequency.exponentialRampToValueAtTime(f, t + (o.glide || 0.05)); } else osc.frequency.setValueAtTime(f, t);
    if (o.det) osc.detune.setValueAtTime(o.det, t);
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.setValueAtTime(0.0001, t); lg.gain.linearRampToValueAtTime(f * (o.vibAmt || 0.008), t + Math.min(len, 0.18)); l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(end + 0.06); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    if (o.sus) { g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * o.sus), t + a + len * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, end); } else g.gain.exponentialRampToValueAtTime(0.0001, end);
    let out = g; if (o.lp) { const fl = c.createBiquadFilter(); fl.type = "lowpass"; fl.Q.value = o.q || 0.7; fl.frequency.setValueAtTime(o.lp, t); if (o.lp2) fl.frequency.exponentialRampToValueAtTime(o.lp2, end); g.connect(fl); out = fl; }
    osc.connect(g); out.connect(S.musicBus); osc.start(t); osc.stop(end + 0.05);
  }
  const hiss = (t, type, f0, f1, q, peak, len) => S.noise(t, type, f0, f1, q, peak, len, 0.002, S.musicBus);
  const sixteenth = (song) => 60 / song.bpm / 4;

  // ================================================================ INTRO: a quiet morning at home
  S.songs.intro = { bpm: 76, step(S, t, i) {
    const s = i % 16, L = sixteenth(this), j = i >> 1, c = chord(j), tr = tri(c);
    // the wall clock: tick, tock
    if (s % 4 === 0) { S.tone(t, "square", s % 8 ? 1500 : 2100, s % 8 ? 1300 : 1900, 0.07, 0.02, 0.001, S.musicBus); if (s) hiss(t, "bandpass", 3800, 3000, 4, 0.08, 0.02); }
    // warm chord of an electric piano, rolled, twice in a bar
    if (s === 0 || s === 10) tr.forEach((n, k) => { voice(t + k * 0.035, "sine", hz(n), L * 9, 0.13, { a: 0.012 }); if (k === 2) voice(t + k * 0.035, "triangle", hz(n + 12), L * 3, 0.04, { a: 0.008 }); });
    if (s === 0) voice(t, "sine", hz(c[0] - 12), L * 12, 0.2, { a: 0.02 }); 
    if (s === 8) voice(t, "sine", hz(c[0] - 5), L * 6, 0.11, { a: 0.02 });
    // the theme, only hinted: half speed, soft bell of the piano
    if (i % 2 === 0) { const n = TH[j % 64]; if (n) { const len = L * 2 * Math.min(4, gap(j)) + 0.3; voice(t, "sine", hz(n), len, 0.26, { a: 0.006 }); voice(t, "sine", hz(n) * 4, 0.16, 0.035, { a: 0.002 }); voice(t, "triangle", hz(n), 0.25, 0.1, { a: 0.003 }); } }
    // sleepy drums far away
    if (s === 0 || s === 9) S.tone(t, "sine", 105, 46, 0.36, 0.16, 0.003, S.musicBus);
    if (s === 4 || s === 12) hiss(t, "bandpass", 1500, 1100, 1.2, 0.14, 0.07);
    if (s % 2 === 0 && s) hiss(t + (s % 4 === 2 ? L * 0.3 : 0), "highpass", 7000, 6000, 0.8, s % 4 === 2 ? 0.035 : 0.02, 0.03);
  } };

  // ================================================================ ROOF: the song of sfx.js plus more taiko, a koto and a deep "don"
  if (S.songs.roof && !S.songs.roof.dressed) {
    const base = S.songs.roof.step; S.songs.roof.dressed = true;
    S.songs.roof.step = function (S, t, i, m) {
      base.call(this, S, t, i, m);
      const s = i % 16, bar = Math.floor(i / 16), L = sixteenth(this), four = bar % 4;
      if (s === 0) { S.tone(t, "sine", 74, 34, 0.5, 0.55, 0.003, S.musicBus); if (four === 0) hiss(t, "lowpass", 500, 90, 0.7, 0.2, 0.3); }     // don
      // patterns that change from bar to bar: ka (rim of the drum) answers, and a roll that grows at the end of every fourth bar
      if (four === 1 && (s === 14 || s === 15)) S.drum(t, "rim", 0.9);
      if (four === 2 && (s === 8 || s === 11 || s === 14)) S.drum(t, "taiko", 0.45);
      if (four === 3 && s >= 12) { S.drum(t, "taiko", 0.35 + (s - 12) * 0.14); if (s < 15) S.drum(t + L / 2, "taiko", 0.25 + (s - 12) * 0.1); }
      if (four === 3 && s === 8) S.drum(t, "rim", 1);
      // koto: a bright pluck that falls into the note, and trembles on the long ones when the fight is hot
      const n = TH[i % 64]; if (n) { voice(t, "sawtooth", hz(n + 12), 0.28, 0.085, { a: 0.002, from: 1.03, glide: 0.035, lp: 4200, lp2: 900 }); if (m.heat > 0.5 && gap(i) >= 3) for (let k = 1; k < 4; k++) voice(t + k * L * 0.5, "triangle", hz(n + 12), 0.09, 0.05 - k * 0.008, { a: 0.002 }); }
      if (s === 8 && bar % 2 === 1) voice(t, "sawtooth", hz(40), 1.1, 0.07, { a: 0.15, lp: 500 });
    };
  }

  // ================================================================ OFFICE: elevator bossa → madness
  S.songs.office = { bpm: 112, step(S, t, i, m) {
    const h = G.clamp(m.heat || 0, 0, 1), s = i % 16, L = sixteenth(this), c = chord(i), tr = tri(c), bar = Math.floor(i / 16);
    this.bpm = 112 + Math.round(h * 44);                                                   // the lift speeds up
    const mad = h > 0.6, hot = h > 0.3, off = h > 0.45 ? (rnd(i) - 0.5) * h * 70 : 0;       // cents out of tune
    // brushed rim: the bossa clave; double time when it is mad
    if ([0, 3, 6, 10, 13].includes(s)) S.drum(t, "rim", 0.75);
    if (s % 2 === 0 || hot) hiss(t, "highpass", 6500, 5200, 0.7, (s % 4 === 2 ? 0.07 : 0.04) * (hot && s % 2 ? 0.7 : 1), 0.045);
    if (s === 0 || s === 8 || (mad && s % 4 === 0)) S.tone(t, "sine", 120, 45, mad ? 0.55 : 0.32, 0.15, 0.003, S.musicBus);
    if (mad && s % 4 === 2) S.drum(t, "snare", 0.5 + h * 0.2);
    if (h > 0.8 && bar % 2 === 1 && s >= 12) S.drum(t + L / 2, "snare", 0.3);
    // walking bass: root, third, fifth, a step toward the next chord
    if (s % 4 === 0 || (hot && s % 2 === 0)) { const q = (s >> 2) % 4, nx = chord(i + 8)[0], walk = [c[0], tr[1], tr[2], (s % 8 === 4 ? nx : c[0]) + (rnd(bar, q) > 0.5 ? 1 : -1)][q] - 24 + (hot && s % 4 === 2 ? 12 : 0); voice(t, "triangle", hz(walk), L * (hot ? 1.6 : 3.2), 0.2, { a: 0.006, sus: 0.5, det: off }); }
    // soft organ on the off-beats
    if (s === 2 || s === 7 || s === 10 || (mad && s === 15)) tr.forEach((n, k) => voice(t, "sine", hz(n + 12), L * 1.8, 0.065, { a: 0.01, sus: 0.7, det: off * (k - 1) }));
    // the theme on a vibraphone; later a second, sour voice joins and the tune starts to stutter
    const n = TH[i % 64];
    if (n) { const len = Math.min(0.9, L * gap(i) + 0.25); voice(t, "sine", hz(n), len, 0.24, { a: 0.004, det: off }); if (!mad) voice(t, "sine", hz(n) * 4, 0.12, 0.04, { a: 0.002 });
      if (hot) voice(t, "square", hz(n + 12), L * 0.9, 0.028 + h * 0.03, { a: 0.003, det: -off * 1.5 + h * 22, lp: 2600 });
      if (mad) voice(t + L / 2, "square", hz(n + (rnd(i, 3) > 0.7 ? 13 : 12)), L * 0.4, 0.05, { a: 0.002, lp: 3200 }); }
    else if (mad && s % 2 === 1) voice(t, "square", hz(tr[(i >> 1) % 3] + 24), L * 0.5, 0.03, { a: 0.002, det: off * 2, lp: 3000 });
    // alarm: two notes a tritone apart, like a fire bell in a lift
    if (h > 0.78 && s % 4 === 0) { const up = (s >> 2) % 2; voice(t, "square", up ? 932 : 659, L * 1.6, 0.075, { a: 0.004, sus: 0.8, lp: 2400 }); }
  } };

  // ================================================================ NEW YORK: fast guitars
  S.songs.ny = { bpm: 160, step(S, t, i, m) {
    const h = G.clamp(m.heat || 0, 0, 1), s = i % 16, L = sixteenth(this), c = chord(i), bar = Math.floor(i / 16), root = c[0] - 12 - (c[0] > 52 ? 12 : 0), hot = h > 0.4;
    // drums: kick, snare on 2 and 4, hats in eighths; a crash on every fourth bar; a fill before it
    const fill = bar % 4 === 3 && s >= 12;
    if (s === 0 || s === 6 || s === 8 || (hot && s === 14)) S.drum(t, "kick", 0.75);
    if (s === 4 || s === 12) { S.drum(t, "snare", 0.8); }
    if (fill && s !== 12) S.drum(t, "snare", 0.4 + (s - 12) * 0.1);
    if (s % 2 === 0 || h > 0.7) S.drum(t, "hat", s % 4 === 0 ? 0.9 : 0.6);
    if (s === 0 && bar % 4 === 0) hiss(t, "highpass", 5200, 3600, 0.5, 0.16, 0.7);
    // rhythm guitar: palm-muted power chord (root + fifth) in eighths, open on the accents
    const open = s === 0 || s === 6 || s === 12, chug = s % 2 === 0 || (hot && s % 4 !== 3);
    if (chug) { const len = open ? L * 1.7 : L * 0.8, lp = open ? 2600 : 850, pk = open ? 0.1 : 0.09; voice(t, "sawtooth", hz(root), len, pk, { a: 0.003, lp, lp2: open ? 900 : 380, q: 1.4 }); voice(t, "square", hz(root + 7), len, pk * 0.55, { a: 0.003, lp, lp2: open ? 900 : 380, det: 6 }); if (open && !hot) voice(t, "sawtooth", hz(root + 12), len, 0.04, { a: 0.003, lp: 2600, lp2: 900, det: -7 }); }
    // bass under it
    if (s % 2 === 0) voice(t, "triangle", hz(root - (root > 40 ? 12 : 0)), L * 1.5, 0.19, { a: 0.004, sus: 0.6 });
    // lead guitar: the theme, bent up into each note, with vibrato on the long ones
    const n = TH[i % 64]; if (n) { const g = gap(i), len = Math.min(0.75, L * g * 0.95), f = hz(n + (bar % 8 >= 4 && h > 0.6 ? 12 : 0)); voice(t, "sawtooth", f, len, 0.125, { a: 0.006, sus: 0.6, from: 0.955, glide: 0.07, vib: g >= 2 ? 6.2 : 0, vibAmt: 0.011, lp: 3400, q: 2 }); voice(t, "square", f, len, 0.03, { a: 0.006, sus: 0.6, from: 0.955, glide: 0.07, det: 9, lp: 3000 }); if (hot) voice(t, "sawtooth", hz(n + 7), len * 0.9, 0.03 + h * 0.015, { a: 0.008, sus: 0.5, from: 0.955, glide: 0.07, lp: 3000 }); }
    else if (h > 0.7 && s % 2 === 1) voice(t, "sawtooth", hz(tri(c)[(i >> 1) % 3] + 12), L * 0.7, 0.03, { a: 0.003, lp: 3000 });
  } };

  // ================================================================ PIXELS: chiptune (and FINAL: darker key, faster)
  function chip(bpm, shift, dark) {
    return { bpm, step(S, t, i, m) {
      const h = G.clamp(m.heat || 0, 0, 1), s = i % 16, L = sixteenth(this), c = chord(i), tr = tri(c), bar = Math.floor(i / 16), hero = h > 0.6 || dark, T = shift;
      // noise drums
      if (s % 4 === 0 || (hero && s === 10)) { S.tone(t, "triangle", 170, 48, 0.5, 0.1, 0.002, S.musicBus); }
      if (s === 4 || s === 12) hiss(t, "bandpass", 2400, 1400, 0.6, 0.3, 0.09);
      if (hero && bar % 4 === 3 && s >= 12 && s !== 12) hiss(t, "bandpass", 2400, 1600, 0.6, 0.14 + (s - 12) * 0.04, 0.05);
      if (s % 2 === 1 || (s % 4 === 2)) hiss(t, "highpass", 9000, 8000, 0.8, s % 4 === 2 ? 0.09 : 0.05, 0.022);
      // triangle bass: root and octave, running in 16ths when it turns heroic
      if (s % 2 === 0 || hero) { const b = c[0] - 24 + T + ((hero ? [0, 0, 12, 0, 7, 0, 12, 7][s % 8] : (s % 4 === 2 ? 12 : 0))) + (dark && s === 14 ? 6 : 0); voice(t, "triangle", hz(b), L * (hero ? 0.85 : 1.6), 0.2, { a: 0.003, sus: 0.7 }); }
      // the arpeggio: three chord notes, twice in every step (the sound of an old console playing a chord)
      for (let k = 0; k < 2; k++) { const a = tr[(i * 2 + k) % 3] + 12 + T + (((i * 2 + k) % 6) >= 3 ? 12 : 0); voice(t + k * L / 2, "square", hz(a), L * 0.42, 0.034, { a: 0.002, sus: 0.8 }); }
      // lead: the theme on a square wave with a late vibrato; the heroic round adds the octave and a harmony
      const n = TH[i % 64]; if (n) { const g = gap(i), len = Math.min(0.6, L * g * 0.92); voice(t, "square", hz(n + T), len, 0.1, { a: 0.003, sus: 0.75, vib: g >= 3 ? 7 : 0, vibAmt: 0.012 }); if (hero) { voice(t, "square", hz(n + 12 + T), len, 0.04, { a: 0.003, sus: 0.7, det: 8 }); const up = tr.map((x) => x + 12).concat(tr.map((x) => x + 24)).find((x) => x > n + 2) || n + 4; voice(t, "square", hz(up + T), len * 0.9, 0.035, { a: 0.003, sus: 0.7 }); } }
      else if (hero && s % 4 === 3) voice(t, "square", hz(tr[bar % 3] + 24 + T), L * 0.8, 0.04, { a: 0.002, from: 0.5, glide: L * 0.6 });   // a little rising blip that answers
      if (dark && s === 0 && bar % 2 === 0) voice(t, "sawtooth", hz(33 + T), L * 14, 0.06, { a: 0.1, lp: 700 });
    } };
  }
  S.songs.pixels = chip(150, 0, false);
  S.songs.final = chip(172, -4, true);

  // ================================================================ ENDING: the beach
  S.songs.ending = { bpm: 100, step(S, t, i) {
    const s = i % 16, L = sixteenth(this), c = chord(i, MAJ), tr = tri(c), uke = [tr[2] - 12 + 12, tr[0] + 12, tr[1] + 12, tr[2] + 12];   // re-entrant tuning: the high string first
    // ukulele: down on the beats, up between them (D . D U . U D U)
    const down = s === 0 || s === 4 || s === 12, up = s === 6 || s === 10 || s === 14;
    if (down || up) (down ? uke : uke.slice().reverse().slice(0, 3)).forEach((n, k) => voice(t + k * (down ? 0.014 : 0.009), "triangle", hz(n), down ? 0.32 : 0.2, down ? 0.11 : 0.075, { a: 0.002, from: 1.012, glide: 0.02 }));
    // shaker and a soft foot
    hiss(t, "highpass", 6800, 6000, 0.9, s % 4 === 2 ? 0.085 : s % 2 ? 0.03 : 0.05, 0.035);
    if (s === 0 || s === 8 || s === 11) S.tone(t, "sine", 112, 48, 0.36, 0.16, 0.003, S.musicBus);
    if (s === 4 || s === 12) S.drum(t, "rim", 0.7);
    // bass that sways
    if (s === 0 || s === 6 || s === 8 || s === 14) voice(t, "sine", hz((s === 6 || s === 14 ? tr[2] : c[0]) - 24), L * 2.6, 0.2, { a: 0.008, sus: 0.6 });
    // the theme in major on a steel drum: a round bell with an octave and a wide overtone
    const n = sunny(TH[i % 64]); if (n) { const f = hz(n), len = Math.min(0.8, L * gap(i) + 0.3); voice(t, "sine", f, len, 0.25, { a: 0.003, from: 1.02, glide: 0.03 }); voice(t, "sine", f * 2.01, len * 0.5, 0.09, { a: 0.003 }); }
    else if (i % 64 >= 56 && s % 2 === 0) { const f = hz(tr[(s >> 1) % 3] + 24); voice(t, "sine", f, 0.3, 0.07, { a: 0.003 }); voice(t, "sine", f * 2, 0.15, 0.025, { a: 0.003 }); }   // a little answer where the tune rests
  } };

  // ================================================================ the film's recordings stay as they are
  // The hand's voice and the bots' screams are the film's own recordings: whatever a caller passes, they are never played
  // faster, slower or from the middle. (No file asks for that today; this keeps it so.)
  if (!S.say.guarded) {
    const say0 = S.say;
    S.say = function (name, o) { if (o && /^(hand|scream)/.test(String(name)) && (o.rate || o.from)) { o = Object.assign({}, o); delete o.rate; delete o.from; } return say0.call(this, name, o); };
    S.say.guarded = true;
  }

  G.Music = { voice, chord, sunny };
})(window.G);
