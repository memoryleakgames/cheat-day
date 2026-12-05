/* Cheat Day – the stage scripts. Each stage's build(run) returns [time, fn(run)] events.
   Move kinds: line {vx, amp, freq, vy}, stop {toX (fraction of width), hold, bob, exit {vx, vy}}, dive {vx, track}.
   Fire: {p: aimed|fan|ring|spiral|wall, n, spread, speed, every, delay, rot, col, kind}.
   Tuning target: dense but fair. A skilled player clears a stage without cheats after many tries. */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});
  const H = 360;

  function script() {
    const ev = [];
    const S = function (t, type, o) { ev.push([t, function (run) { run.spawn(type, typeof o === "function" ? o(run) : o); }]); };
    return { ev: ev, S: S };
  }
  const line = function (vx, amp, freq, ph) { return { k: "line", vx: vx, amp: amp || 0, freq: freq || 0, ph: ph || 0 }; };
  const stop = function (toX, hold, exit, bob) { return { k: "stop", toX: toX, hold: hold, exit: exit, bob: bob || 0 }; };
  const dive = function (vx, track) { return { k: "dive", vx: vx, track: track }; };
  const aimed = function (speed, every, delay, n, spread) { return { p: "aimed", speed: speed, every: every, delay: delay, n: n || 1, spread: spread || 0 }; };

  // ---- Stage 1: Spam texts ----
  function stage1() {
    const s = script(), S = s.S;
    let i;
    for (i = 0; i < 6; i++) S(1.5 + i * 0.45, "spam", { y: 90, move: line(-110, 25, 2, i), fire: aimed(150, 1.7, 0.7), label: "spam" });
    for (i = 0; i < 6; i++) S(4.5 + i * 0.45, "spam", { y: 270, move: line(-110, 25, 2, i), fire: aimed(150, 1.7, 0.7), label: "spam" });
    for (i = 0; i < 6; i++) S(8 + i * 0.4, "envelope", { y: 180 + (i % 2 ? 40 : -40), move: line(-170), fire: aimed(140, 2, 0.5, 3, 0.25), drop: i === 5 });
    for (let v = 0; v < 3; v++) {
      const ys = [70, 290, 180][v];
      for (i = -2; i <= 2; i++) S(12 + v * 3 + Math.abs(i) * 0.25, "envelope", { y: ys + i * 22, move: line(-150), fire: aimed(170, 1.4, 0.4 + Math.abs(i) * 0.12) });
    }
    S(22, "heavy", { y: 105, move: stop(0.78, 7, { vx: -60, vy: -40 }), fire: { p: "ring", n: 14, speed: 105, every: 1.15, delay: 1.2, rot: 0.2 }, label: "won", drop: true });
    S(22.4, "heavy", { y: 255, move: stop(0.78, 7, { vx: -60, vy: 40 }), fire: { p: "ring", n: 14, speed: 105, every: 1.15, delay: 1.6, rot: -0.2 }, label: "won" });
    for (i = 0; i < 10; i++) {
      S(31 + i * 0.7, "spam", { y: 45 + (i % 3) * 22, move: line(-130, 15, 3), fire: aimed(170, 1.3, 0.5), label: "spam" });
      S(31.35 + i * 0.7, "spam", { y: 315 - (i % 3) * 22, move: line(-130, 15, 3), fire: aimed(170, 1.3, 0.5), label: "spam" });
    }
    for (i = 0; i < 5; i++) S(34 + i * 2, "envelope", { y: 180, move: dive(-140, 60), fire: aimed(150, 1.4, 0.6, 3, 0.3), drop: i === 2 });
    S(45, "heavy", { y: 180, move: stop(0.72, 9, { vx: -80, vy: 0 }, 30), fire: { p: "spiral", n: 3, speed: 118, every: 0.16, delay: 1, rot: 0.27 }, label: "parcel", drop: true });
    for (i = 0; i < 8; i++) S(47 + i * 0.8, "envelope", { y: i % 2 ? 40 : 320, move: line(-200), fire: aimed(190, 1, 0.3) });
    for (i = 0; i < 8; i++) S(57 + i * 1.2, "spam", { y: 60 + (i * 47) % 240, move: dive(-120, 50), fire: aimed(170, 1.1, 0.5, 3, 0.2), label: "mum" });
    for (i = 0; i < 12; i++) S(58 + i * 0.6, "envelope", { y: i % 2 ? 100 : 260, move: line(-180, 40, 2.5), fire: aimed(180, 1.2, 0.4), drop: i === 7 });
    S(72, "heavy", { y: 70, move: stop(0.84, 10, { vx: -70, vy: -30 }), fire: { p: "ring", n: 16, speed: 115, every: 0.95, delay: 1, rot: 0.15 }, label: "prize" });
    S(72, "heavy", { y: 290, move: stop(0.84, 10, { vx: -70, vy: 30 }), fire: { p: "ring", n: 16, speed: 115, every: 0.95, delay: 1.45, rot: -0.15 }, label: "prize" });
    S(74, "heavy", { y: 180, move: stop(0.66, 9, { vx: -90, vy: 0 }), fire: aimed(160, 1.3, 1, 5, 0.22), label: "won", drop: true });
    for (i = 0; i < 8; i++) S(80 + i * 0.5, "spam", { y: i % 2 ? 30 : 330, move: line(-160, 10, 4), fire: aimed(180, 1.2, 0.3), label: "spam" });
    return s.ev;
  }

  // ---- Stage 2: Robocalls ----
  function stage2() {
    const s = script(), S = s.S;
    let i;
    for (i = 0; i < 4; i++) S(1.5 + i * 1.6, "handset", { y: 60 + i * 80, move: stop(0.8 - i * 0.04, 4.5, { vx: -120, vy: 0 }, 12), fire: { p: "ring", n: 12, speed: 110, every: 1.4, delay: 0.9, rot: 0.26 } });
    for (i = 0; i < 6; i++) S(9 + i * 0.9, "flip", { y: i % 2 ? 80 : 280, move: dive(-130, 55), fire: aimed(175, 1.3, 0.8, 5, 0.16), label: "scam" });
    for (i = 0; i < 5; i++) S(16 + i * 1.4, "unknown", { x: null, y: 50 + i * 65, move: line(-75), fire: aimed(170, 1.1, 2.2, 3, 0.18), label: "unknown", drop: i === 2 });
    S(25, "handset", { y: 180, move: stop(0.7, 9, { vx: -60, vy: 0 }, 50), fire: { p: "spiral", n: 4, speed: 120, every: 0.15, delay: 1, rot: 0.22 }, label: "missed", rot0: 0 });
    for (i = 0; i < 10; i++) S(27 + i * 0.75, "flip", { y: 30 + (i * 37) % 300, move: line(-150, 20, 2), fire: aimed(180, 1.5, 0.6), label: "scam" });
    for (i = 0; i < 6; i++) S(37 + i * 0.6, "handset", { y: i % 2 ? 50 : 310, move: line(-140, 0, 0), fire: { p: "ring", n: 10, speed: 120, every: 1.2, delay: 0.5, rot: 0.3 } });
    for (i = 0; i < 6; i++) S(44 + i * 1.2, "unknown", { y: 40 + ((i * 113) % 280), move: dive(-90, 40), fire: aimed(185, 0.9, 1.8, 3, 0.15), label: "unknown", drop: i === 3 });
    S(52, "handset", { y: 90, move: stop(0.82, 9, { vx: -70, vy: -40 }, 20), fire: { p: "ring", n: 18, speed: 105, every: 1.1, delay: 1, rot: 0.17 }, label: "missed" });
    S(52.5, "handset", { y: 270, move: stop(0.82, 9, { vx: -70, vy: 40 }, 20), fire: { p: "ring", n: 18, speed: 105, every: 1.1, delay: 1.5, rot: -0.17 }, label: "missed" });
    for (i = 0; i < 8; i++) S(55 + i * 0.9, "flip", { y: 180 + (i % 2 ? 1 : -1) * (40 + i * 12), move: dive(-160, 70), fire: aimed(190, 1.1, 0.5, 3, 0.2), label: "scam" });
    for (i = 0; i < 12; i++) S(64 + i * 0.5, "unknown", { y: 30 + (i * 71) % 300, move: line(-120, 30, 2), fire: aimed(175, 1.2, 1.3), label: "unknown" });
    S(72, "handset", { y: 180, move: stop(0.68, 11, { vx: -60, vy: 0 }, 60), fire: { p: "spiral", n: 5, speed: 125, every: 0.14, delay: 1, rot: -0.2 }, label: "missed", drop: true });
    for (i = 0; i < 8; i++) S(74 + i * 1.2, "flip", { y: i % 2 ? 40 : 320, move: dive(-140, 60), fire: aimed(185, 1.2, 0.6, 5, 0.14), label: "scam" });
    return s.ev;
  }

  // ---- Stage 3: The group chat ----
  function stage3() {
    const s = script(), S = s.S;
    let i;
    for (i = 0; i < 12; i++) S(1.5 + i * 0.35, "typing", { y: 180, move: line(-140, 120, 1.6, i * 0.35), fire: aimed(140, 2, 0.8) });
    for (i = 0; i < 6; i++) S(6.5 + i * 0.8, "seen", { y: 50 + i * 52, move: stop(0.85 - (i % 3) * 0.07, 5, { vx: -140, vy: 0 }), fire: aimed(165, 1.2, 0.7, 3, 0.25), label: "seen", drop: i === 4 });
    for (i = 0; i < 16; i++) S(13 + i * 0.3, "typing", { y: i % 2 ? 90 : 270, move: line(-160, 60, 2.4, i), fire: { p: "fan", n: 3, spread: 0.5, speed: 120, every: 1.6, delay: 0.6, kind: "face", col: "sunny" } });
    S(21, "everyone", { y: 180, move: stop(0.74, 10, { vx: -80, vy: 0 }, 40), fire: { p: "spiral", n: 6, speed: 110, every: 0.18, delay: 1.2, rot: 0.19, kind: "face", col: "magenta" }, label: "everyone", drop: true });
    for (i = 0; i < 8; i++) S(23 + i * 1, "typing", { y: i % 2 ? 30 : 330, move: line(-170), fire: aimed(175, 1, 0.3) });
    for (i = 0; i < 10; i++) S(33 + i * 0.6, "seen", { y: 40 + (i * 61) % 280, move: line(-120, 25, 2), fire: aimed(175, 1.3, 0.5), label: "seen" });
    for (i = 0; i < 3; i++) S(37 + i * 2.5, "seen", { y: [80, 280, 180][i], move: stop(0.8, 6, { vx: -100, vy: 0 }), fire: { p: "fan", n: 22, spread: 0.13, speed: 95, every: 1.6, delay: 1, kind: "dot", col: "sunny" }, label: "voice" });
    for (i = 0; i < 20; i++) S(45 + i * 0.25, "typing", { y: 180 + Math.sin(i) * 150, move: line(-190, 30, 3, i), fire: aimed(160, 1.5, 0.5) });
    S(52, "everyone", { y: 90, move: stop(0.8, 10, { vx: -70, vy: -40 }, 20), fire: { p: "spiral", n: 4, speed: 115, every: 0.16, delay: 1, rot: 0.23, kind: "face", col: "magenta" }, label: "everyone" });
    S(52, "everyone", { y: 270, move: stop(0.8, 10, { vx: -70, vy: 40 }, 20), fire: { p: "spiral", n: 4, speed: 115, every: 0.16, delay: 1.1, rot: -0.23, kind: "face", col: "magenta" }, label: "everyone", drop: true });
    for (i = 0; i < 10; i++) S(63 + i * 0.7, "seen", { y: 30 + (i * 97) % 300, move: dive(-130, 50), fire: aimed(185, 1.1, 0.5, 3, 0.2), label: "seen" });
    for (i = 0; i < 16; i++) S(64 + i * 0.4, "typing", { y: i % 2 ? 120 : 240, move: line(-200, 90, 2, i), fire: { p: "fan", n: 3, spread: 0.4, speed: 130, every: 1.4, delay: 0.4, kind: "face", col: "sunny" } });
    S(73, "everyone", { y: 180, move: stop(0.7, 12, { vx: -60, vy: 0 }, 70), fire: { p: "spiral", n: 7, speed: 120, every: 0.15, delay: 1, rot: -0.17, kind: "face", col: "magenta" }, label: "everyone", drop: true });
    for (i = 0; i < 10; i++) S(76 + i * 0.9, "seen", { y: i % 2 ? 40 : 320, move: line(-150, 20, 3), fire: aimed(185, 1.1, 0.4, 3, 0.25), label: "seen" });
    return s.ev;
  }

  function boss() { return [[1, function (run) { run.spawnBoss(); }]]; }

  CD.STAGES = [
    { id: "spam", build: stage1, bullet: "coral", kind: "dot", music: "stage" },
    { id: "robo", build: stage2, bullet: "sunny", kind: "dot", music: "stage2" },
    { id: "chat", build: stage3, bullet: "coral", kind: "dot", music: "stage3" },
    { id: "boss", build: boss, boss: true, bullet: "magenta", kind: "dot", music: "boss" }
  ];
})();
