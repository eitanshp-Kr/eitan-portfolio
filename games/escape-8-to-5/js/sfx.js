/* Sound. Effects are made in code (Web Audio), recordings (the hand's voice, the bots' screams) are loaded as files and played untouched.
   G.Sfx.unlock() must be called from the first tap (iPhone only starts sound from a touch).
   G.Sfx.play("clang", power, pitch) · G.Sfx.say("hand1") · G.Sfx.music("roof") · G.Sfx.setOn(true|false)
   Songs: G.Sfx.songs[id] = { bpm, step(S, t, i, m) } — step is called for every 16th note i at audio time t; m = { heat: 0..1, low: 0..1 }. */
(function (G) {
  "use strict";
  const S = G.Sfx = {
    ctx: null, on: true, songs: {}, samples: {}, raw: {}, song: null, heat: 0, low: 0, vol: 0.8,
    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!this.ctx) {
        const ctx = this.ctx = new AC(), rate = ctx.sampleRate;
        this.master = ctx.createGain(); this.master.gain.value = this.on ? this.vol : 0; this.master.connect(ctx.destination);
        this.comp = ctx.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.ratio.value = 8; this.comp.attack.value = 0.003; this.comp.release.value = 0.18; this.comp.connect(this.master);
        this.fxBus = ctx.createGain(); this.fxBus.gain.value = 0.8; this.fxBus.connect(this.comp);
        this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.42; this.musicFilter = ctx.createBiquadFilter(); this.musicFilter.type = "lowpass"; this.musicFilter.frequency.value = 18000; this.musicBus.connect(this.musicFilter); this.musicFilter.connect(this.comp);
        this.voiceBus = ctx.createGain(); this.voiceBus.gain.value = 1; this.voiceBus.connect(this.master);   // recordings go out as they are, past the compressor
        const tail = ctx.createBuffer(2, rate * 1.1, rate); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
        this.room = ctx.createConvolver(); this.room.buffer = tail; this.send = ctx.createGain(); this.send.gain.value = 0.18; this.send.connect(this.room); this.room.connect(this.comp);
        this.hiss = ctx.createBuffer(1, rate, rate); { const d = this.hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
        for (const k of Object.keys(this.raw)) this.decode(k);
      }
      if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    },
    setOn(on) { this.on = on; G.Save.data.sound = on; G.Save.store(); if (this.master) this.master.gain.setTargetAtTime(on ? this.vol : 0, this.ctx.currentTime, 0.03); },
    get now() { return this.ctx ? this.ctx.currentTime : 0; },
    // ----- building blocks -----
    env(t, peak, len, rise = 0.002, bus) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + rise + len); g.connect(bus || this.fxBus); if (!bus) g.connect(this.send); return g; },
    tone(t, type, f0, f1, peak, len, rise, bus) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + len); o.connect(this.env(t, peak, len, rise, bus)); o.start(t); o.stop(t + len + (rise || 0) + 0.1); return o; },
    noise(t, type, f0, f1, q, peak, len, rise, bus) { const n = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(); n.buffer = this.hiss; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + len); n.connect(f); f.connect(this.env(t, peak, len, rise, bus)); n.start(t, Math.random() * 0.8); n.stop(t + len + (rise || 0) + 0.1); },
    // ----- effects -----
    defs: {
      clang(S, t, p = 1, pitch = 1) { S.noise(t, "highpass", 5000, 3000, 0.7, 0.5 * p, 0.035); const f = (620 + Math.random() * 160) * pitch; [1, 1.51, 2.13, 2.77, 3.61].forEach((m, i) => S.tone(t, i % 2 ? "triangle" : "square", f * m, f * m * 0.994, 0.12 * p / (1 + i * 0.45), 0.5 / (1 + i * 0.5) * (0.6 + p * 0.5))); S.tone(t, "sine", 190, 90, 0.3 * p, 0.09); },
      swoosh(S, t, p = 1) { S.noise(t, "bandpass", 500, 2600, 1.6, 0.4 * p, 0.1, 0.06); S.noise(t + 0.09, "bandpass", 2400, 700, 1.4, 0.25 * p, 0.12, 0.01); },
      hit(S, t, p = 1, pitch = 1) { S.tone(t, "square", 240 * pitch, 70, 0.2 * p, 0.09); S.noise(t, "bandpass", 1600, 400, 1, 0.6 * p, 0.08); S.tone(t, "sine", 150, 50, 0.6 * p, 0.12); },
      heavy(S, t, p = 1) { S.tone(t, "sine", 160, 36, 1 * p, 0.3); S.noise(t, "lowpass", 2600, 140, 0.6, 0.8 * p, 0.22); S.defs.clang(S, t, 0.7 * p, 0.7); },
      thud(S, t, p = 1) { S.tone(t, "sine", 150, 42, 0.9 * p, 0.22); S.noise(t, "lowpass", 900, 160, 0.7, 0.5 * p, 0.14); },
      boom(S, t, p = 1) { S.tone(t, "sine", 120, 28, 1 * p, 0.9); S.tone(t, "triangle", 70, 30, 0.6 * p, 0.6); S.noise(t, "lowpass", 3800, 90, 0.5, 0.9 * p, 0.85); },
      shing(S, t, p = 1) { S.noise(t, "bandpass", 2600, 8200, 5, 0.4 * p, 0.3, 0.12); for (const f of [2960, 4410, 6020]) S.tone(t + 0.08, "sine", f, f * 1.03, 0.06 * p, 0.6, 0.06); },
      block(S, t, p = 1) { S.defs.clang(S, t, 0.6 * p, 1.5); S.noise(t, "highpass", 3000, 2000, 1, 0.3 * p, 0.05); },
      parry(S, t) { S.defs.clang(S, t, 1, 1.9); S.defs.shing(S, t, 1); for (const [f, v] of [[1568, 0.2], [2349, 0.14], [3136, 0.1]]) S.tone(t + 0.02, "sine", f, f, v, 0.7); },
      dash(S, t) { S.noise(t, "bandpass", 900, 3200, 1.2, 0.35, 0.13, 0.03); },
      jump(S, t) { S.tone(t, "sine", 260, 620, 0.2, 0.14, 0.01); },
      land(S, t) { S.noise(t, "lowpass", 700, 200, 0.7, 0.3, 0.09); },
      hurt(S, t, p = 1) { S.tone(t, "sawtooth", 300, 110, 0.25 * p, 0.18); S.noise(t, "bandpass", 900, 300, 1, 0.5 * p, 0.12); },
      ko(S, t) { [311, 294, 277, 262].forEach((f, i) => S.tone(t + i * 0.16, "sawtooth", f, f * 0.97, 0.16, i === 3 ? 0.7 : 0.14, 0.02)); S.defs.boom(S, t, 0.6); },
      ding(S, t, p = 1, m = 1) { for (const [f, v] of [[1568, 0.22], [3136, 0.1], [4704, 0.05]]) S.tone(t, "sine", f * m, f * m, v * p, 0.5); },
      tick(S, t, p = 1) { S.tone(t, "square", 1200, 900, 0.08 * p, 0.03); },
      ready(S, t) { [784, 988, 1175, 1568].forEach((f, i) => S.tone(t + i * 0.06, "triangle", f, f, 0.16, 0.22, 0.01)); },
      special(S, t) { S.noise(t, "bandpass", 300, 6000, 2, 0.5, 0.5, 0.4); for (const [f, d] of [[110, 1], [165, 1.01], [220, 0.995]]) S.tone(t, "sawtooth", f * d, f * d * 2, 0.16, 0.55, 0.3); },
      zap(S, t, p = 1) { S.noise(t, "highpass", 2000, 6000, 3, 0.5 * p, 0.2); S.tone(t, "sawtooth", 1400, 90, 0.3 * p, 0.22); S.defs.boom(S, t + 0.03, 0.7 * p); },
      beam(S, t, p = 1) { for (const f of [65, 98, 131.5, 196.5]) S.tone(t, "sawtooth", f, f * 2.2, 0.14 * p, 0.6, 0.05); S.noise(t, "bandpass", 800, 5000, 2, 0.4 * p, 0.6, 0.05); },
      warn(S, t) { S.tone(t, "square", 880, 880, 0.1, 0.07); S.tone(t + 0.11, "square", 880, 880, 0.1, 0.07); },
      whoosh(S, t, p = 1) { S.noise(t, "bandpass", 200, 1500, 0.9, 0.7 * p, 0.3, 0.2); },
      slam(S, t, p = 1) { S.defs.boom(S, t, p); S.noise(t, "bandpass", 1200, 300, 0.8, 0.7 * p, 0.2); },
      paper(S, t) { S.noise(t, "bandpass", 3200, 5200, 2.2, 0.16, 0.08, 0.01); S.noise(t + 0.07, "bandpass", 4200, 2600, 2.2, 0.12, 0.1, 0.01); },
      pop(S, t, p = 1) { S.tone(t, "sine", 500, 1100, 0.2 * p, 0.06, 0.004); },
      select(S, t) { S.tone(t, "triangle", 660, 990, 0.16, 0.09, 0.004); },
      boing(S, t) { S.tone(t, "sine", 210, 640, 0.22, 0.2, 0.02); },
      // each bot has a little synth voice of three notes: up when brave, down when hurt (the film's recorded screams are samples)
      bot(S, t, who = 0, hurt = false) { const base = [430, 300, 620][who % 3], type = ["square", "sawtooth", "triangle"][who % 3]; (hurt ? [1.5, 1.1, 0.7] : [1, 1.26, 1.68]).forEach((m, i) => S.tone(t + i * 0.07, type, base * m, base * m * (hurt ? 0.8 : 1.12), 0.09, 0.075, 0.01)); },
    },
    play(name, a, b, c) { if (!this.ctx || !this.on) return; const d = this.defs[name]; if (!d) { if (G.debug) console.warn("no sound", name); return; } try { d(this, this.ctx.currentTime + 0.001, a, b, c); } catch (e) { /* a sound must never stop the game */ } },
    // ----- recordings -----
    /* load a file once; it is decoded when sound is unlocked. Returns a promise. */
    load(name, url) { if (this.raw[name] || this.samples[name]) return Promise.resolve(); return fetch(url).then((r) => r.arrayBuffer()).then((b) => { this.raw[name] = b; if (this.ctx) this.decode(name); }).catch((e) => console.warn("sound file missing", name, e)); },
    decode(name) { const b = this.raw[name]; if (!b || !this.ctx) return; delete this.raw[name]; try { this.ctx.decodeAudioData(b.slice(0), (buf) => { this.samples[name] = buf; }, () => {}); } catch (e) { /* ignore */ } },
    /* play a recording as it is. o: { volume, rate, bus:"voice"|"fx", duck } → returns its length in seconds (0 if not ready) */
    say(name, o = {}) {
      const buf = this.samples[name]; if (!this.ctx || !buf) return 0; if (!this.on) return buf.duration;
      const n = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime; n.buffer = buf; if (o.rate) n.playbackRate.value = o.rate; g.gain.value = o.volume === undefined ? 1 : o.volume; n.connect(g); g.connect(o.bus === "fx" ? this.fxBus : this.voiceBus); n.start(t + 0.001, o.from || 0);
      if (o.duck !== false) { const m = this.musicBus.gain; m.cancelScheduledValues(t); m.setTargetAtTime(0.14, t, 0.05); m.setTargetAtTime(0.42, t + buf.duration, 0.3); }
      return buf.duration;
    },
    // ----- music: a 16th-note clock that asks the current song what to play -----
    music(id) {
      if (this.songId === id) return; this.songId = id; this.song = this.songs[id] || null; this.stepI = 0; this.nextT = 0;
      if (!this.timer) this.timer = setInterval(() => this.pump(), 40);
    },
    pump() {
      if (!this.ctx || !this.song || this.ctx.state !== "running") return; const s = this.song, len = 60 / s.bpm / 4, now = this.ctx.currentTime;
      if (this.nextT < now) this.nextT = now + 0.05;
      while (this.nextT < now + 0.16) { if (this.on) { try { s.step(this, this.nextT, this.stepI, { heat: this.heat, low: this.low }); } catch (e) { if (G.debug) console.warn(e); } } this.stepI++; this.nextT += len; }
      this.musicFilter.frequency.setTargetAtTime(this.low > 0.5 ? 900 : 18000, now, 0.2);
    },
    /* helpers for songs: a note on the music bus */
    note(t, type, f, len, peak = 0.2, rise = 0.005) { this.tone(t, type, f, f, peak, len, rise, this.musicBus); },
    drum(t, kind, p = 1) {
      const b = this.musicBus;
      if (kind === "kick") { this.tone(t, "sine", 150, 40, 0.9 * p, 0.2, 0.002, b); }
      else if (kind === "taiko") { this.tone(t, "sine", 110, 50, 0.9 * p, 0.3, 0.002, b); this.noise(t, "lowpass", 600, 120, 0.8, 0.35 * p, 0.08, 0.002, b); }
      else if (kind === "snare") { this.noise(t, "bandpass", 1800, 1200, 0.8, 0.5 * p, 0.1, 0.002, b); this.tone(t, "triangle", 220, 140, 0.25 * p, 0.07, 0.002, b); }
      else if (kind === "hat") { this.noise(t, "highpass", 8000, 7000, 0.8, 0.16 * p, 0.03, 0.002, b); }
      else if (kind === "rim") { this.tone(t, "square", 800, 600, 0.12 * p, 0.025, 0.001, b); }
    },
  };
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  S.hz = hz;
  // The one melody that returns in every world (A minor, 8 bars of 16 steps). 0 = rest.
  S.THEME = [69, 0, 72, 0, 76, 0, 74, 72, 69, 0, 0, 67, 69, 0, 0, 0, 65, 0, 69, 0, 72, 0, 71, 69, 67, 0, 0, 64, 67, 0, 0, 0,
    69, 0, 72, 0, 76, 0, 77, 76, 74, 0, 0, 72, 74, 0, 0, 0, 72, 0, 71, 0, 69, 0, 67, 0, 69, 0, 0, 0, 0, 0, 0, 0];
  // Roof: Japanese drums, a low drone and the theme on a plucked string.
  S.songs.roof = { bpm: 96, step(S, t, i, m) {
    const s = i % 16, bar = Math.floor(i / 16);
    if (s === 0 || s === 6 || s === 10) S.drum(t, "taiko", s === 0 ? 1 : 0.7);
    if (m.heat > 0.3 && (s === 3 || s === 13)) S.drum(t, "taiko", 0.5);
    if (s % 4 === 2) S.drum(t, "rim", 0.8); if (m.heat > 0.6 && s % 2 === 1) S.drum(t, "rim", 0.4);
    if (s === 0 && bar % 2 === 0) S.note(t, "sawtooth", hz(33), 2.2, 0.1, 0.2);
    const n = S.THEME[i % 64]; if (n) { S.note(t, "triangle", hz(n), 0.32, 0.17, 0.004); S.note(t, "sine", hz(n + 12), 0.2, 0.05, 0.004); }
  } };
  S.songs.title = { bpm: 84, step(S, t, i) { const s = i % 16; if (s === 0) S.note(t, "sawtooth", hz(33), 2.4, 0.09, 0.3); if (s % 4 === 0) S.drum(t, "kick", 0.5); if (s % 2 === 0) S.note(t, "square", hz([57, 60, 64, 67][(i >> 1) % 4] + (Math.floor(i / 32) % 2 ? 0 : 0)), 0.1, 0.035); const n = S.THEME[i % 64]; if (n && i % 2 === 0) S.note(t, "sine", hz(n), 0.5, 0.09, 0.02); } };
})(window.G);
