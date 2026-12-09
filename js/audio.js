/* Cheat Day – synthesized sound and music (Web Audio, no files). Mute is remembered in localStorage cheatday.muted.
   Music: a tiny step sequencer with original loops (stage, boss) and original hold music for the boss's shield. */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});
  let ac = null, master = null, musicGain = null, muted = false;
  const last = {};
  try { muted = localStorage.getItem("cheatday.muted") === "1"; } catch (e) { /* private mode */ }

  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 1; musicGain.connect(master);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }

  function tone(freq, start, dur, type, vol, slideTo, dest) {
    const a = ctx(); if (!a) return;
    const t = dest ? start : a.currentTime + start; // music passes absolute times
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || master);
    o.start(t); o.stop(t + dur + 0.03);
  }

  let noiseBuf = null;
  function noise(start, dur, vol, from, to, type, dest) {
    const a = ctx(); if (!a) return;
    const t = dest ? start : a.currentTime + start; // music passes absolute times
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf; src.loop = true;
    f.type = type || "lowpass"; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest || master);
    src.start(t); src.stop(t + dur + 0.03);
  }

  // Rate limit: returns false if this sound played less than `gap` seconds ago.
  function gate(name, gap) {
    const now = performance.now() / 1000;
    if (last[name] && now - last[name] < gap) return false;
    last[name] = now; return true;
  }
  function play(fn) { return function () { if (!muted && ac) fn.apply(null, arguments); }; }

  // ---- Music ----
  const midi = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
  function loop(roots, bpm, lead, opts) {
    return { bpm: bpm, roots: roots, lead: lead, opts: opts || {} };
  }
  // Leads are 32 eighth notes (4 bars); null = rest. All original.
  const SONGS = {
    stage: loop([45, 45, 41, 43], 150,
      [69, null, 72, 76, null, 76, 74, 72, 69, null, 72, 76, null, 79, 76, 74, 65, null, 69, 72, null, 72, 74, 72, 67, null, 71, 74, null, 74, 76, 74]),
    stage2: loop([43, 43, 46, 41], 156,
      [67, 70, null, 74, 72, null, 70, 67, 67, 70, null, 74, 77, null, 74, 72, 70, null, 74, 77, null, 77, 79, 77, 65, null, 69, 72, 74, 72, 69, 65]),
    stage3: loop([48, 45, 41, 43], 160,
      [72, 76, 79, 76, 72, 76, 79, 84, 69, 72, 76, 72, 69, 72, 76, 81, 65, 69, 72, 69, 65, 69, 72, 77, 67, 71, 74, 71, 67, 71, 74, 79]),
    boss: loop([45, 46, 45, 44], 168,
      [81, null, 80, 81, null, 76, null, 77, 81, null, 80, 81, null, 84, 83, 81, 82, null, 81, 82, null, 77, null, 79, 80, null, 79, 80, 83, 80, 76, 74]),
    hold: loop([48, 45, 41, 43], 96,
      [76, 79, 84, null, 83, 81, 79, null, 76, 72, 74, 76, 74, 72, 69, null, 77, 81, 84, null, 83, 79, 77, 76, 74, 76, 77, 79, 77, 74, 71, null],
      { hold: true })
  };
  let song = null, step = 0, nextT = 0, timer = null;

  function schedule() {
    if (!song || !ac) return;
    const spb = 60 / song.bpm / 2; // eighth notes
    while (nextT < ac.currentTime + 0.15) {
      const bar = Math.floor(step / 8) % 4, s8 = step % 8, root = song.roots[bar];
      if (song.opts.hold) {
        if (s8 % 2 === 0) tone(midi(root), nextT, spb * 1.9, "triangle", 0.05, null, musicGain);
        if (s8 === 0) [4, 7, 12].forEach(function (iv) { tone(midi(root + 12 + iv), nextT, spb * 7.5, "sine", 0.012, null, musicGain); });
        const n = song.lead[step % 32];
        if (n) tone(midi(n), nextT, spb * 1.6, "sine", 0.035, null, musicGain);
      } else {
        const bassN = [root, root, root + 12, root, root, root + 12, root, root + 7][s8];
        tone(midi(bassN), nextT, spb * 0.9, "square", 0.028, null, musicGain);
        const n = song.lead[step % 32];
        if (n) tone(midi(n), nextT, spb * 0.85, "triangle", 0.03, null, musicGain);
        if (s8 % 2 === 1) noise(nextT, 0.04, 0.02, 9000, 6000, "highpass", musicGain);
        if (s8 === 0 || s8 === 4) tone(110, nextT, 0.12, "sine", 0.08, 40, musicGain);
      }
      nextT += spb; step++;
    }
  }

  CD.sound = {
    get muted() { return muted; },
    setMuted: function (m) {
      muted = !!m;
      try { localStorage.setItem("cheatday.muted", muted ? "1" : "0"); } catch (e) { /* ignore */ }
      if (master) master.gain.value = muted ? 0 : 1;
    },
    unlock: function () { ctx(); },
    music: function (name) {
      if (!ctx()) return;
      const next = name ? SONGS[name] : null;
      if (next === song) return;
      song = next; step = 0; nextT = ac.currentTime + 0.05;
      if (!timer) timer = setInterval(schedule, 30);
      if (!song) { clearInterval(timer); timer = null; }
    },
    // Seconds until the music's next downbeat that's a multiple of n eighth notes (null when nothing is playing).
    // The DJ speaker uses this to thump in time with the music.
    untilBeat: function (n, min) {
      if (!song || !ac || muted) return null;
      const spb = 60 / song.bpm / 2, now = ac.currentTime;
      let k = Math.floor(step + (now - nextT) / spb) + 1;
      k = Math.ceil(k / n) * n;
      let t = nextT + (k - step) * spb - now;
      while (t < (min || 0)) t += n * spb;
      return t;
    },
    musicDuck: function (on) { if (musicGain) musicGain.gain.value = on ? 0.35 : 1; },
    click: play(function () { tone(880, 0, 0.04, "square", 0.04); }),
    shoot: play(function () { if (gate("shoot", 0.11)) tone(1500, 0, 0.05, "triangle", 0.012, 700); }),
    boom: play(function (big) {
      if (!gate("boom", 0.05)) return;
      noise(0, big ? 0.6 : 0.25, big ? 0.22 : 0.1, big ? 1800 : 2400, 80);
      if (big) tone(90, 0, 0.5, "sawtooth", 0.06, 30);
    }),
    ring: play(function () {
      if (!gate("ring", 0.7)) return;
      for (let i = 0; i < 8; i++) tone(i % 2 ? 1320 : 1660, i * 0.045, 0.045, "square", 0.012);
    }),
    pickup: play(function () { [660, 880, 1100, 1320].forEach(function (f, i) { tone(f, i * 0.05, 0.08, "square", 0.04); }); }),
    bomb: play(function () { noise(0, 1, 0.25, 4000, 60); tone(400, 0, 0.8, "sawtooth", 0.06, 40); }),
    death: play(function () { tone(620, 0, 0.9, "sawtooth", 0.07, 50); noise(0, 0.7, 0.2, 2000, 100); }),
    cheat: play(function () {
      [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.06, 0.12, "square", 0.045); });
      tone(1568, 0.3, 0.4, "triangle", 0.05);
    }),
    cheatOff: play(function () { [784, 523].forEach(function (f, i) { tone(f, i * 0.07, 0.1, "square", 0.04); }); }),
    slow: play(function (on) { tone(on ? 300 : 80, 0, 0.5, "sawtooth", 0.05, on ? 60 : 320); }),
    clear: play(function () {
      [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32], [784, 0.44], [1047, 0.56]].forEach(function (n) { tone(n[0], n[1], 0.14, "square", 0.05); });
    }),
    // Three rising tones, the classic "number not in service" beeps, for the shield.
    hold: play(function () { [914, 1371, 1777].forEach(function (f, i) { tone(f, i * 0.33, 0.28, "sine", 0.06); }); }),
    win: play(function () {
      [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [1047, 0.6], [1175, 0.72], [1319, 0.84]].forEach(function (n) { tone(n[0], n[1], 0.2, "square", 0.06); });
      tone(1319, 0.84, 0.9, "triangle", 0.07);
    }),
    tick: play(function () { tone(1000, 0, 0.05, "square", 0.04); }),
    trophy: play(function () { [988, 1319, 1976].forEach(function (f, i) { tone(f, i * 0.08, 0.16, "triangle", 0.06); }); })
  };
})();
