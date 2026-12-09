/* Cheat Day – the stage scripts. Each stage's build(run) returns [time, fn(run)] events.
   Move kinds: line {vx, amp, freq, vy}, stop {toX (fraction of width), hold, bob, exit {vx, vy}}, dive {vx, track},
   uturn {vx, turnX, rad, dir} (Circle back), orbit {a, rad, spin} (kids round their helicopter parent),
   flock (pigeons, via flock()), and stop with wait (the drone waits off the left edge, then swoops in from behind).
   Added 9 Dec 2026: pigeons and umbrellas (commute), laptops and water coolers (office), drones and the DJ speaker (wedding).
   Fire: {p: aimed|fan|ring|spiral|wall, n, spread, speed, every, delay, rot, col, kind}; Burnouts use burstEvery.
   Each stage brings in new aliens one at a time, so each intro card has room to breathe.
   Tuning target: dense but fair. A skilled player clears a stage without cheats after many tries. */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});

  function script() {
    const ev = [];
    const S = function (t, type, o) { ev.push([t, function (run) { run.spawn(type, typeof o === "function" ? o(run) : o); }]); };
    // Plus-ones arrive in pairs; each knows the other.
    const pair = function (t, y, o) {
      ev.push([t, function (run) {
        const a = run.spawn("plusone", Object.assign({}, o, { y: y - 14 }));
        const b = run.spawn("plusone", Object.assign({}, o, { y: y + 14, x: run.W + 64 }));
        a.partner = b; b.partner = a;
      }]);
    };
    // A helicopter parent with kids circling it (shielded until the parent goes).
    const family = function (t, o, kids, kidFire) {
      ev.push([t, function (run) {
        const p = run.spawn("helicopter", o);
        for (let k = 0; k < kids; k++) {
          run.spawn("kid", { x: p.x, y: p.y, parent: p, move: { k: "orbit", a: (k / kids) * Math.PI * 2, rad: 44, spin: 1.6 }, fire: kidFire });
        }
      }]);
    };
    // Pigeons arrive as a flock (see run.spawnFlock).
    const flock = function (t, o) { ev.push([t, function (run) { run.spawnFlock(o); }]); };
    return { ev: ev, S: S, pair: pair, family: family, flock: flock };
  }
  const line = function (vx, amp, freq, ph) { return { k: "line", vx: vx, amp: amp || 0, freq: freq || 0, ph: ph || 0 }; };
  const stop = function (toX, hold, exit, bob) { return { k: "stop", toX: toX, hold: hold, exit: exit, bob: bob || 0 }; };
  const dive = function (vx, track) { return { k: "dive", vx: vx, track: track }; };
  const uturn = function (vx, turnX, rad, dir) { return { k: "uturn", vx: vx, turnX: turnX, rad: rad, dir: dir }; };
  const aimed = function (speed, every, delay, n, spread) { return { p: "aimed", speed: speed, every: every, delay: delay, n: n || 1, spread: spread || 0 }; };
  const burst = function (speed, delay, n, spread) { return { p: "aimed", speed: speed, burstEvery: 0.13, delay: delay, n: n || 1, spread: spread || 0 }; };
  // Umbrella: closed, it fires drips; open (2.2 s), it's a shield. Laptop: no gun, just the beam.
  const drips = function (delay) { return { p: "aimed", speed: 160, burstEvery: 0.42, delay: delay || 0.8, n: 3, spread: 0.22 }; };
  // Drone: waits off the left edge (a warning shows), swoops in from behind, flashes, then flies on past.
  const drone = function (toX, hold) { return { k: "stop", toX: toX, hold: hold || 6.5, exit: { vx: 170, vy: 0 }, wait: 0.9, bob: 18 }; };
  const flash = { p: "aimed", n: 5, spread: 0.17, speed: 165, every: 1.8, delay: 1.6 };
  const bubbles = { p: "ring", n: 8, speed: 88, every: 1.8, delay: 1, rot: 0.3 };

  // ---- Stage 1: The commute (Grunts in rush-hour lines, then Bad back, pigeons, Burnout, umbrellas) ----
  function stage1() {
    const s = script(), S = s.S, flock = s.flock;
    let i;
    for (i = 0; i < 6; i++) S(1.5 + i * 0.45, "grunt", { y: 90, move: line(-110, 25, 2, i), fire: aimed(150, 1.7, 0.7) });
    for (i = 0; i < 6; i++) S(4.5 + i * 0.45, "grunt", { y: 270, move: line(-110, 25, 2, i), fire: aimed(150, 1.7, 0.7) });
    for (i = 0; i < 6; i++) S(8 + i * 0.4, "grunt", { y: 180 + (i % 2 ? 40 : -40), move: line(-170), fire: aimed(140, 2, 0.5, 3, 0.25), drop: i === 5 });
    for (let v = 0; v < 3; v++) {
      const ys = [70, 290, 180][v];
      for (i = -2; i <= 2; i++) S(12 + v * 3 + Math.abs(i) * 0.25, "grunt", { y: ys + i * 22, move: line(-150), fire: aimed(170, 1.4, 0.4 + Math.abs(i) * 0.12) });
    }
    S(22, "badback", { y: 105, move: line(-38), fire: { p: "ring", n: 14, speed: 105, every: 1.15, delay: 1.2, rot: 0.2 }, drop: true });
    S(23, "badback", { y: 255, move: line(-38), fire: { p: "ring", n: 14, speed: 105, every: 1.15, delay: 1.6, rot: -0.2 } });
    for (i = 0; i < 10; i++) {
      S(31 + i * 0.7, "grunt", { y: 45 + (i % 3) * 22, move: line(-130, 15, 3), fire: aimed(170, 1.3, 0.5) });
      S(31.35 + i * 0.7, "grunt", { y: 315 - (i % 3) * 22, move: line(-130, 15, 3), fire: aimed(170, 1.3, 0.5) });
    }
    flock(26.5, { y: 110, n: 5, vx: -120, fire: aimed(150, 2.2, 0.9) });
    flock(29, { y: 250, n: 5, vx: -120, amp: 20, freq: 1.5, fire: aimed(150, 2.2, 0.9) });
    for (i = 0; i < 5; i++) S(36 + i * 2, "burnout", { y: 180, move: dive(-110, 60), fire: burst(170, 0.6), drop: i === 2 });
    S(47, "badback", { y: 180, move: line(-34, 30, 0.8), fire: { p: "spiral", n: 3, speed: 118, every: 0.16, delay: 1, rot: 0.27 }, drop: true });
    for (i = 0; i < 8; i++) S(48 + i * 0.8, "grunt", { y: i % 2 ? 40 : 320, move: line(-200), fire: aimed(190, 1, 0.3) });
    S(54.5, "umbrella", { y: 120, move: line(-45), fire: drips() });
    S(56, "umbrella", { y: 250, move: line(-45), fire: drips(1.2) });
    flock(66, { y: 60, n: 7, vx: -150, amp: 15, freq: 2, fire: aimed(160, 2, 0.7) });
    flock(68, { y: 300, n: 5, vx: -140, fire: aimed(160, 2, 0.7) });
    S(83, "umbrella", { y: 180, move: line(-50), fire: drips(), drop: true });
    for (i = 0; i < 6; i++) S(58 + i * 1.6, "burnout", { y: 60 + (i * 47) % 240, move: dive(-100, 50), fire: burst(170, 0.5, 2, 0.15) });
    for (i = 0; i < 12; i++) S(58 + i * 0.6, "grunt", { y: i % 2 ? 100 : 260, move: line(-180, 40, 2.5), fire: aimed(180, 1.2, 0.4), drop: i === 7 });
    S(72, "badback", { y: 70, move: line(-36), fire: { p: "ring", n: 16, speed: 115, every: 0.95, delay: 1, rot: 0.15 } });
    S(72, "badback", { y: 290, move: line(-36), fire: { p: "ring", n: 16, speed: 115, every: 0.95, delay: 1.45, rot: -0.15 } });
    S(75, "burnout", { y: 180, move: stop(0.66, 9, { vx: -90, vy: 0 }), fire: burst(160, 1, 5, 0.22), drop: true });
    for (i = 0; i < 8; i++) S(80 + i * 0.5, "grunt", { y: i % 2 ? 30 : 330, move: line(-160, 10, 4), fire: aimed(180, 1.2, 0.3) });
    return s.ev;
  }

  // ---- Stage 2: The office (Reply-all, then Circle back, laptops, the water cooler; old faces in between) ----
  function stage2() {
    const s = script(), S = s.S;
    let i;
    for (i = 0; i < 4; i++) S(1.5 + i * 1.6, "replyall", { y: 60 + i * 80, move: stop(0.8 - i * 0.04, 4.5, { vx: -120, vy: 0 }, 12), fire: { p: "ring", n: 12, speed: 110, every: 1.4, delay: 0.9, rot: 0.26 } });
    for (i = 0; i < 6; i++) S(10 + i * 1.1, "circleback", { y: i % 2 ? 80 : 280, move: uturn(-170, 0.22, 70, i % 2 ? 1 : -1), fire: aimed(175, 1.3, 0.8, 3, 0.16) });
    for (i = 0; i < 5; i++) S(18 + i * 1.4, "grunt", { y: 50 + i * 65, move: line(-90, 20, 2), fire: aimed(170, 1.1, 1.2, 3, 0.18), drop: i === 2 });
    S(20.5, "laptop", { y: 70, move: stop(0.82, 9, { vx: -90, vy: 0 }) });
    S(22, "laptop", { y: 290, move: stop(0.86, 8, { vx: -90, vy: 0 }) });
    S(31, "cooler", { y: 180, move: stop(0.62, 11, { vx: -70, vy: 0 }, 10), fire: bubbles, drop: true });
    S(48, "laptop", { y: 180, move: stop(0.86, 8, { vx: -90, vy: 0 }) });
    S(61, "cooler", { y: 130, move: stop(0.6, 12, { vx: -70, vy: 0 }, 10), fire: bubbles });
    S(80, "laptop", { y: 60, move: stop(0.88, 8, { vx: -90, vy: 0 }), drop: true });
    S(80.5, "laptop", { y: 300, move: stop(0.88, 8, { vx: -90, vy: 0 }) });
    S(25, "replyall", { y: 180, move: stop(0.7, 9, { vx: -60, vy: 0 }, 50), fire: { p: "spiral", n: 4, speed: 120, every: 0.15, delay: 1, rot: 0.22 } });
    for (i = 0; i < 10; i++) S(27 + i * 0.75, "circleback", { y: 30 + (i * 37) % 300, move: uturn(-160, 0.3, 50, i % 2 ? 1 : -1), fire: aimed(180, 1.5, 0.6) });
    for (i = 0; i < 6; i++) S(37 + i * 1.2, "burnout", { y: i % 2 ? 60 : 300, move: line(-110, 30, 1.5), fire: burst(170, 0.5) });
    for (i = 0; i < 6; i++) S(44 + i * 1.2, "replyall", { y: 40 + ((i * 113) % 280), move: dive(-90, 40), fire: aimed(185, 0.9, 1.2, 3, 0.15), drop: i === 3 });
    S(52, "badback", { y: 90, move: line(-36), fire: { p: "ring", n: 18, speed: 105, every: 1.1, delay: 1, rot: 0.17 } });
    S(52.5, "badback", { y: 270, move: line(-36), fire: { p: "ring", n: 18, speed: 105, every: 1.1, delay: 1.5, rot: -0.17 } });
    for (i = 0; i < 8; i++) S(56 + i * 0.9, "circleback", { y: 180 + (i % 2 ? 1 : -1) * (40 + i * 12), move: uturn(-180, 0.25, 60, i % 2 ? -1 : 1), fire: aimed(190, 1.1, 0.5, 3, 0.2) });
    for (i = 0; i < 12; i++) S(64 + i * 0.5, "grunt", { y: 30 + (i * 71) % 300, move: line(-120, 30, 2), fire: aimed(175, 1.2, 1.3) });
    S(72, "replyall", { y: 180, move: stop(0.68, 11, { vx: -60, vy: 0 }, 60), fire: { p: "spiral", n: 5, speed: 125, every: 0.14, delay: 1, rot: -0.2 }, drop: true });
    for (i = 0; i < 8; i++) S(74 + i * 1.2, "burnout", { y: i % 2 ? 40 : 320, move: dive(-120, 60), fire: burst(185, 0.6, 3, 0.14) });
    return s.ev;
  }

  // ---- Stage 3: Wedding season (Plus-ones, then Helicopter parents, the Best man, drones, the DJ speaker) ----
  function stage3() {
    const s = script(), S = s.S, pair = s.pair, family = s.family;
    let i;
    for (i = 0; i < 6; i++) pair(1.5 + i * 0.8, 180 + Math.sin(i * 1.3) * 110, { move: line(-130, 40, 1.6, i * 0.35), fire: aimed(140, 2, 0.8) });
    family(9, { y: 120, move: stop(0.8, 7, { vx: -140, vy: 0 }, 20), fire: aimed(165, 1.2, 0.7, 3, 0.25), drop: true }, 4, aimed(140, 2.2, 1.2));
    family(12, { y: 250, move: stop(0.72, 6, { vx: -140, vy: 0 }, 20), fire: aimed(165, 1.2, 0.9, 3, 0.25) }, 3, aimed(140, 2.2, 1.4));
    for (i = 0; i < 8; i++) pair(14 + i * 0.6, i % 2 ? 90 : 270, { move: line(-160, 50, 2.4, i), fire: { p: "fan", n: 3, spread: 0.5, speed: 120, every: 1.6, delay: 0.6, col: "sunny" } });
    S(22, "bestman", { y: 180, move: stop(0.74, 10, { vx: -80, vy: 0 }, 40), fire: { p: "spiral", n: 6, speed: 110, every: 0.18, delay: 1.2, rot: 0.19, col: "magenta" }, drop: true });
    for (i = 0; i < 8; i++) S(24 + i * 1, "grunt", { y: i % 2 ? 30 : 330, move: line(-170), fire: aimed(175, 1, 0.3) });
    S(28.5, "drone", { x: -40, y: 60, move: drone(0.36), fire: flash });
    S(30, "drone", { x: -40, y: 300, move: drone(0.4), fire: flash, drop: true });
    S(57, "speaker", { y: 180, move: stop(0.72, 12, { vx: -60, vy: 0 }), fire: { p: "ring", n: 10, speed: 95, every: 1.5, delay: 1, rot: 0.18 }, drop: true });
    S(70, "drone", { x: -40, y: 90, move: drone(0.34, 5.5), fire: flash });
    S(71.5, "drone", { x: -40, y: 270, move: drone(0.38, 5.5), fire: flash });
    for (i = 0; i < 5; i++) pair(33 + i * 1.2, 40 + (i * 61) % 280, { move: line(-120, 25, 2), fire: aimed(175, 1.3, 0.5) });
    for (i = 0; i < 3; i++) family(37 + i * 2.5, { y: [80, 280, 180][i], move: stop(0.8, 6, { vx: -100, vy: 0 }), fire: { p: "fan", n: 22, spread: 0.13, speed: 95, every: 1.6, delay: 1, col: "sunny" } }, 3, aimed(140, 2.4, 1.5));
    for (i = 0; i < 10; i++) pair(45 + i * 0.5, 180 + Math.sin(i) * 140, { move: line(-190, 30, 3, i), fire: aimed(160, 1.5, 0.5) });
    S(52, "bestman", { y: 90, move: stop(0.8, 10, { vx: -70, vy: -40 }, 20), fire: { p: "spiral", n: 4, speed: 115, every: 0.16, delay: 1, rot: 0.23, col: "magenta" } });
    S(52, "bestman", { y: 270, move: stop(0.8, 10, { vx: -70, vy: 40 }, 20), fire: { p: "spiral", n: 4, speed: 115, every: 0.16, delay: 1.1, rot: -0.23, col: "magenta" }, drop: true });
    for (i = 0; i < 6; i++) S(63 + i * 1.1, "circleback", { y: 30 + (i * 97) % 300, move: uturn(-170, 0.25, 55, i % 2 ? 1 : -1), fire: aimed(185, 1.1, 0.5, 3, 0.2) });
    for (i = 0; i < 8; i++) pair(64 + i * 0.8, i % 2 ? 120 : 240, { move: line(-200, 90, 2, i), fire: { p: "fan", n: 3, spread: 0.4, speed: 130, every: 1.4, delay: 0.4, col: "sunny" } });
    S(73, "bestman", { y: 180, move: stop(0.7, 12, { vx: -60, vy: 0 }, 70), fire: { p: "spiral", n: 7, speed: 120, every: 0.15, delay: 1, rot: -0.17, col: "magenta" }, drop: true });
    for (i = 0; i < 4; i++) family(76 + i * 2.2, { y: i % 2 ? 80 : 280, move: line(-120, 20, 1.5), fire: aimed(185, 1.1, 0.4, 3, 0.25) }, 2, aimed(150, 2, 1));
    return s.ev;
  }

  function boss() { return [[1, function (run) { run.spawnBoss(); }]]; }

  CD.STAGES = [
    { id: "commute", build: stage1, bullet: "coral", kind: "dot", music: "stage" },
    { id: "office", build: stage2, bullet: "sunny", kind: "dot", music: "stage2" },
    { id: "wedding", build: stage3, bullet: "coral", kind: "dot", music: "stage3" },
    { id: "boss", build: boss, boss: true, bullet: "magenta", kind: "dot", music: "boss" }
  ];
})();
