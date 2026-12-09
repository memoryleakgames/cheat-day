/* Cheat Day – the rules engine and the play-area renderer. No DOM here.
   World units: the play area is always 360 tall; its width (run.W) follows the screen's shape.
   new CD.Run({ cheats, onEvent }) → run.start(0) → each frame run.update(dt, input) and CD.render(ctx, run, ...).
   Events sent to onEvent(name, data): stageStart, stageClear, bossPhase, death, lifeLost, continue, won, bomb,
   pickup, ring, boom, shoot, meet {type, intro}.
   A stage ends in state "clear" and waits for nextStage() (the stage clear card). The first time a type of alien
   comes on screen (opts.met says which you've met) the world drops into slow motion for its intro card (run.intro). */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});
  const COL = CD.COL;

  const T = (CD.TUNING = {
    H: 360,
    STAGE_LEN: 90,          // seconds of waves per stage (boss stage ends when the boss does)
    SHIP_SPEED: 240,        // keyboard speed, units/s
    MOUSE_SPEED: 520,       // the most the ship moves per second when following the mouse
    TOUCH_GAIN: 1.3,        // ship moves this much per unit the thumb moves
    FIRE_RATE: [0, 4.5, 4.5, 5, 5.5],  // shots per second by coffee level (slow on purpose: cheats are the point)
    SHOT_SPEED: 640,
    SHOT_DMG: [0, 2, 1.4, 1.3, 1.15],
    SHIP_R: 12,             // drawn size
    HIT_RX: 11, HIT_RY: 7.5, // the hitbox is (nearly) the whole ship
    INVULN: 2.2,
    BULLET_TIME: 0.3,
    TINY: 0.4, GIANT: 3.5, GIANT_DMG: 1.5, BIGHEAD: 1.9,
    BOSS_HP: 1650, BOSS_PHASE2: 0.6, SHIELD_SECS: 14,
    PTS_STAGE: 250000, PTS_BOSS: 1000000, PTS_FULL_PICKUP: 50000,
    BOMB_DMG: 30, BOMB_BOSS_DMG: 80,
    BEAM_HALF: 6,           // half the height of a laptop's "screen share" beam
    INTRO_SECS: 0.6,        // a new alien's intro: 0.25 s zoom in, (held until dismissed), 0.35 s shrink back
    INTRO_MIN: 0.7,         // the card can't be dismissed sooner (so bomb-mashing doesn't skip it)
    INTRO_SLOW: 0.04        // how fast the world runs while it zooms
  });
  const H = T.H;

  // Enemy kinds. pts are deliberately huge: it's a 90s arcade score.
  // intro: which field-guide entry it belongs to (copies and kids are part of their parent's card).
  const ENEMY = (CD.ENEMY = {
    grunt: { hp: 3, r: 14, pts: 10000, intro: "grunt" },
    badback: { hp: 38, r: 25, pts: 50000, intro: "badback" },
    burnout: { hp: 8, r: 15, pts: 20000, intro: "burnout", burst: [1.1, 2.6] },
    replyall: { hp: 9, r: 16, pts: 25000, intro: "replyall", split: 3 },
    copy: { hp: 2, r: 9, pts: 5000 },
    circleback: { hp: 6, r: 16, pts: 15000, intro: "circleback" },
    plusone: { hp: 6, r: 13, pts: 15000, intro: "plusone" },
    helicopter: { hp: 30, r: 22, pts: 60000, intro: "helicopter" },
    kid: { hp: 2, r: 9, pts: 5000 },
    bestman: { hp: 70, r: 28, pts: 100000, intro: "bestman" },
    // Added 9 Dec 2026 (one new behavior per object):
    pigeon: { hp: 2, r: 11, pts: 8000, intro: "pigeon" },                                 // flies in a flock; hit one and they all scatter
    umbrella: { hp: 7, r: 16, pts: 20000, intro: "umbrella", burst: [1.3, 2.2], blocks: true }, // open = a shield from the front
    laptop: { hp: 12, r: 16, pts: 30000, intro: "laptop", beam: [1.0, 0.85, 2.2] },       // warn, beam ("screen share"), rest
    cooler: { hp: 26, r: 20, pts: 50000, intro: "cooler", gather: 105 },                  // pulls passers-by into a chat
    drone: { hp: 6, r: 14, pts: 20000, intro: "drone", behind: true },                    // comes in from behind you
    speaker: { hp: 40, r: 22, pts: 60000, intro: "speaker", beat: 8 },                    // rings on the music's beat
    // Boss minions (part of the boss's card, so no intro of their own).
    mower: { hp: 4, r: 14, pts: 10000, img: true },
    carseat: { hp: 4, r: 13, pts: 10000, img: true }
  });

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(v) { return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v; }

  function Run(opts) {
    opts = opts || {};
    this.demo = !!opts.demo;
    this.cheats = opts.cheats || {};
    this.onEvent = opts.onEvent || function () {};
    this.W = 640;
    this.score = 0;
    this.continues = 0;
    this.bombsUsed = 0;
    this.runTime = 0;
    this.used = {};
    this.stageUsed = {};
    this.bossKind = opts.boss || "mortgage";   // "mortgage" or the alternate, "minivan" (picked by the page)
    this.met = opts.met || {};   // field guide: types met before (shared with the page, which saves it)
    this.metRun = {};            // types seen this run (an already-met type gets a name tag instead of a card)
    this.intro = null; this.introQ = [];
    this.flags = { typed: false, mainCharacter: false, fullSignal: false, btWhole: true, unknown: false,
      dndClear: false, cleanStage0: false, bossTime: 0, wonGod: false, wonTiny: false };
    this.time = 0;          // real seconds since creation (for animation)
    this.scroll = 0;        // background scroll
    this.shake = 0;
    this.player = { x: 90, y: H / 2, alive: true, inv: 0, power: 1, earned: 1, bombs: 1, lives: 1, fireT: 0, dead: 0, bank: 0, lastY: H / 2 };
    this.markUsed();
  }
  CD.Run = Run;
  const R = Run.prototype;

  R.emit = function (name, data) { if (!this.demo) this.onEvent(name, data || {}); };

  R.anyCheat = function () {
    const c = this.cheats;
    for (const k in c) if (c[k]) return true;
    return false;
  };
  R.markUsed = function () {
    for (const k in this.cheats) if (this.cheats[k]) { this.used[k] = true; this.stageUsed[k] = true; }
  };
  R.usedList = function () {
    return CD.TEXT.cheats.filter(function (c) { return this.used[c.id]; }, this);
  };

  // ---- Stages ----
  R.start = function (index) {
    this.stage = index;
    this.st = CD.STAGES[index];
    this.stageT = 0;
    this.events = this.st.build(this).sort(function (a, b) { return a[0] - b[0]; });
    this.evI = 0;
    this.enemies = []; this.bullets = []; this.shots = []; this.pickups = []; this.flocks = [];
    this.fx = this.fx || []; this.pops = this.pops || [];
    this.boss = null;
    this.state = "play";
    this.stageScore = this.score;
    this.stageCheat = this.anyCheat();
    this.stageUsed = {}; this.markUsed();
    this.intro = null; this.introQ = [];
    const p = this.player;
    p.x = 90; p.y = H / 2; p.alive = true; p.inv = 1.2; p.bombs = 1; p.dead = 0;
    p.lives = this.cheats.lives ? 99 : 1;
    if (index === 0 || !this.keepPower) p.earned = 1;
    p.power = this.cheats.power ? 4 : p.earned;
    this.keepPower = false;
    this.emit("stageStart", { index: index });
  };

  // After the stage clear card.
  R.nextStage = function () { if (this.state === "clear") this.start(this.stage + 1); };

  R.continueStage = function () {
    this.continues++;
    this.score = this.stageScore;
    this.emit("continue", {});
    this.start(this.stage);
  };

  // ---- Spawning ----
  R.spawn = function (type, o) {
    o = o || {};
    const d = ENEMY[type];
    const e = {
      type: type, d: d, x: o.x != null ? o.x : this.W + 40, y: o.y != null ? o.y : H / 2,
      hp: d.hp, r: d.r, t: 0, move: o.move || { k: "line", vx: -100 }, fire: o.fire || null,
      fireT: 0, rot: o.rot0 || 0, drop: !!o.drop, flash: 0, label: o.label ? pick(CD.TEXT.labels[o.label] || o.label) : "",
      bullet: o.bullet || this.st.bullet || "coral", kind: o.kind || this.st.kind || "dot", ringing: 0, phase: Math.random() * 6,
      parent: o.parent || null, partner: null, sad: false, seen: false, tag: 0, dead: false
    };
    e.y0 = e.y;
    this.enemies.push(e);
    return e;
  };

  // Pigeons: a V of n birds sharing one flight path. Hit one and the whole flock scatters, then regroups.
  R.spawnFlock = function (o) {
    const f = { x: this.W + 40, y0: o.y, y: o.y, vx: o.vx || -110, amp: o.amp || 0, freq: o.freq || 0, t: 0 };
    this.flocks.push(f);
    const n = o.n || 5;
    for (let k = 0; k < n; k++) {
      const row = Math.ceil(k / 2), side = k % 2 ? -1 : 1;
      const fire = o.fire ? Object.assign({}, o.fire, { delay: (o.fire.delay || 0) + k * 0.35 }) : null;
      const e = this.spawn("pigeon", { x: f.x + row * 24, y: o.y + side * row * 17, move: { k: "flock" }, fire: fire, drop: !!o.drop && k === 0 });
      e.flock = f; e.ox = row * 24; e.oy = side * row * 17;
    }
  };
  R.scatter = function (f) {
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.flock !== f) continue;
      e.scat = 1.1; e.svx = rnd(-40, 150); e.svy = (e.oy >= 0 ? 1 : -1) * rnd(90, 190) * (Math.random() < 0.25 ? -1 : 1);
    }
  };

  R.spawnBoss = function () {
    const van = this.bossKind === "minivan";
    this.boss = { kind: van ? "minivan" : "mortgage", x: this.W + 160, y: H / 2, hp: T.BOSS_HP, max: T.BOSS_HP, phase: 1, t: 0, rot: 0, shieldT: 0,
      fa: 0, fb: 0, fc: 0, fd: 3, flash: 0, dying: 0, gapY: H / 2, door: 0, tilt: 0,
      hr: van ? 60 : 66, hw: van ? 112 : 100, hh: van ? 52 : 72 };   // shot radius; half width/height that touches the ship
    if (CD.loadBossArt) CD.loadBossArt(van ? "minivan" : "house");
    this.bossStart = this.runTime;
    this.emit("bossPhase", { phase: 1 });
  };

  // ---- Meeting a new alien ----
  // Called once per enemy when it first comes on screen.
  R.notice = function (type, obj) {
    if (this.demo || !type || this.metRun[type]) return;
    this.metRun[type] = true;
    if (this.met[type]) { obj.tag = 2.4; this.emit("meet", { type: type, intro: false }); return; }
    this.met[type] = true;
    if (this.intro) this.introQ.push({ type: type, obj: obj });
    else this.startIntro(type, obj);
  };
  R.startIntro = function (type, obj) {
    this.intro = { type: type, obj: obj, t: 0, age: 0, dur: T.INTRO_SECS, hold: true };
    this.emit("meet", { type: type, intro: true });
  };
  // Dismiss the intro card (tap, click or key): the alien shrinks back and play resumes. True if dismissed.
  R.skipIntro = function () {
    const i = this.intro;
    if (!i || !i.hold || i.age < T.INTRO_MIN) return false;
    i.hold = false; i.t = Math.max(i.t, i.dur - 0.35);
    return true;
  };

  R.addBullet = function (x, y, a, speed, col, kind, r) {
    if (this.cheats.dnd && !this.demo) return;
    this.bullets.push({ x: x, y: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: r || (kind === "face" ? 5 : 3.6),
      col: col, kind: kind || "dot", src: this.srcType || "" });
  };

  R.aimAt = function (x, y) { return Math.atan2(this.player.y - y, this.player.x - x); };

  // Fire patterns. f = { p, n, spread, speed, rot, r }
  R.pattern = function (x, y, f, src) {
    const col = f.col || src.bullet, kind = f.kind || src.kind;
    this.srcType = src.type || "boss";   // which sprite fired it (the flat look styles bullets by this)
    if (f.p === "aimed" || f.p === "fan") {
      const n = f.n || 1, base = f.p === "aimed" ? this.aimAt(x, y) : (f.dir != null ? f.dir : Math.PI);
      for (let i = 0; i < n; i++) this.addBullet(x, y, base + (i - (n - 1) / 2) * (f.spread || 0), f.speed, col, kind, f.r);
    } else if (f.p === "ring" || f.p === "spiral") {
      const n = f.n || 12;
      for (let i = 0; i < n; i++) this.addBullet(x, y, src.rot + (i / n) * Math.PI * 2, f.speed, col, kind, f.r);
      src.rot += f.rot || 0;
    } else if (f.p === "wall") {
      // A column of bullets across the screen with one gap the player must fly through.
      const gap = f.gap || 80, gy = src.gapY;
      for (let yy = 8; yy < H; yy += f.step || 16) {
        if (Math.abs(yy - gy) < gap / 2) continue;
        this.addBullet(x, yy, Math.PI, f.speed, col, kind, f.r);
      }
    }
  };

  // ---- Update ----
  R.update = function (dt, input) {
    dt = Math.min(dt, 0.05);
    if (this.intro) {
      this.intro.age += dt;
      this.intro.t = this.intro.hold ? Math.min(0.25, this.intro.t + dt) : this.intro.t + dt;
      if (this.intro.t >= this.intro.dur) {
        this.intro = null;
        while (this.introQ.length && !this.intro) {
          const q = this.introQ.shift();
          if (q.obj === this.boss || this.enemies.indexOf(q.obj) >= 0) this.startIntro(q.type, q.obj);
        }
      }
      if (this.intro) { dt *= (this.intro.hold && this.intro.t >= 0.25) ? 0 : T.INTRO_SLOW; input = { target: null }; }
    }
    this.time += dt;
    const slow = this.cheats.slow && !this.demo;
    const wdt = dt * (slow ? T.BULLET_TIME : 1);
    this.scroll += wdt * 60;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    this.updateFx(dt);
    if (this.state !== "play" && this.state !== "clear" && this.state !== "bossdie") return;

    if (this.state === "play" && !this.demo) {
      this.runTime += dt;
      if (!slow) this.flags.btWhole = false;
      if (this.anyCheat()) this.stageCheat = true;
      if (this.cheats.bighead && this.cheats.giant) this.flags.mainCharacter = true;
    }
    this.updatePlayer(dt, input || {});

    // Script
    if (this.state === "play") {
      this.stageT += wdt;
      while (this.evI < this.events.length && this.events[this.evI][0] <= this.stageT) {
        this.events[this.evI][1](this);
        this.evI++;
      }
    }
    this.updateEnemies(wdt);
    if (this.boss) this.updateBoss(wdt, dt);
    this.updateBullets(wdt);
    this.updateShots(dt);
    this.updatePickups(wdt);
    if (!this.demo) this.collide();

    if (this.state === "play" && !this.st.boss) {
      if (this.stageT >= T.STAGE_LEN && this.enemies.length === 0) this.clearStage();
      else if (this.stageT >= T.STAGE_LEN + 12) this.enemies.length = 0;
    }
    if (this.state === "clear") {
      this.clearT += dt;
      if (this.demo && this.clearT > 3.4) this.nextStage();
    }
    if (this.state === "bossdie") {
      this.clearT += dt;
      if (Math.random() < dt * 14 && this.boss) {
        this.explode(this.boss.x + rnd(-100, 100), this.boss.y + rnd(-70, 70), pick([COL.magenta, COL.sunny, COL.cyan]), 14);
        this.emit("boom", { big: false });
      }
      if (this.clearT > 2.8) {
        if (this.boss) { this.explode(this.boss.x, this.boss.y, COL.white, 40); this.shake = 14; this.emit("boom", { big: true }); }
        this.boss = null;
        this.state = "won";
        this.emit("won", {});
      }
    }
  };

  R.updatePlayer = function (dt, input) {
    const p = this.player;
    if (this.demo) {
      p.x = 70 + Math.sin(this.time * 0.5) * 20; p.y = H / 2 + Math.sin(this.time * 0.8) * 110;
      return;
    }
    if (p.inv > 0) p.inv -= dt;
    if (!p.alive) {
      p.dead -= dt;
      if (p.dead <= 0 && p.lives > 0 && this.state === "play") {
        p.alive = true; p.inv = T.INVULN; p.x = 90; p.y = H / 2; p.bombs = 1;
      }
      return;
    }
    if (input.dx || input.dy) {
      const len = Math.hypot(input.dx, input.dy) || 1;
      p.x += (input.dx / len) * T.SHIP_SPEED * dt; p.y += (input.dy / len) * T.SHIP_SPEED * dt;
    }
    if (input.moveX || input.moveY) { p.x += input.moveX * T.TOUCH_GAIN; p.y += input.moveY * T.TOUCH_GAIN; }
    if (input.target) {
      const dx = input.target.x - p.x, dy = input.target.y - p.y, dist = Math.hypot(dx, dy), max = T.MOUSE_SPEED * dt;
      if (dist > max) { p.x += dx / dist * max; p.y += dy / dist * max; } else { p.x = input.target.x; p.y = input.target.y; }
    }
    p.x = Math.max(14, Math.min(this.W - 14, p.x));
    p.y = Math.max(12, Math.min(H - 12, p.y));
    // Wing tilt follows vertical movement.
    const vy = dt > 0 ? (p.y - p.lastY) / dt : 0;
    p.bank += (Math.max(-1, Math.min(1, vy / 200)) - p.bank) * Math.min(1, dt * 10);
    p.lastY = p.y;
    if (input.bomb) this.bomb();
    p.power = this.cheats.power ? 4 : p.earned; // bars you earned yourself come back when the cheat goes off

    // Auto-fire
    if (this.state !== "play") return;
    p.fireT -= dt;
    if (p.fireT <= 0) {
      p.fireT += 1 / T.FIRE_RATE[p.power];
      if (p.fireT < 0) p.fireT = 0;
      const giant = this.cheats.giant, r = giant ? 2.6 * T.GIANT : 2.6, dmg = T.SHOT_DMG[p.power] * (giant ? T.GIANT_DMG : 1);
      const angles = [[0], [0, 0], [0, -0.08, 0.08], [0, -0.07, 0.07, -0.16, 0.16]][p.power - 1];
      const sc = this.cheats.tiny ? T.TINY : 1, x = p.x + 12 * sc;
      for (let i = 0; i < angles.length; i++) {
        const oy = p.power === 2 ? (i ? 5 : -5) : 0, a = angles[i];
        this.shots.push({ x: x, y: p.y + oy, vx: Math.cos(a) * T.SHOT_SPEED, vy: Math.sin(a) * T.SHOT_SPEED, r: r, dmg: dmg });
      }
      this.emit("shoot", {});
    }
  };

  R.updateEnemies = function (dt) {
    const W = this.W, p = this.player;
    for (let i = this.flocks.length - 1; i >= 0; i--) {
      const f = this.flocks[i];
      f.t += dt; f.x += f.vx * dt; f.y = f.y0 + f.amp * Math.sin(f.freq * f.t);
      if (f.x < -260) this.flocks.splice(i, 1);
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i], m = e.move, d = e.d;
      e.t += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.tag > 0) e.tag -= dt;
      // Burnout: fires in a burst, then drifts along resting. (The umbrella uses the same cycle: resting = open.)
      e.resting = false;
      if (d.burst && e.fire && e.t >= (e.fire.delay || 0)) {
        const c = (e.t - (e.fire.delay || 0)) % (d.burst[0] + d.burst[1]);
        e.resting = c >= d.burst[0];
      }
      if (d.blocks) e.k = (e.k || 0) + ((e.resting ? 1 : 0) - (e.k || 0)) * Math.min(1, dt * 7);
      // A plus-one that lost its partner slows right down.
      const md = dt * (e.sad ? 0.45 : 1) * (e.resting && !d.blocks ? 0.55 : 1);
      if (e.chat) {
        // Stopped for a chat at the water cooler. When the cooler goes, everyone fires at once and moves on.
        const c = e.chat;
        if (c.dead || c.leaving) {
          e.chat = null;
          if (!this.cheats.dnd) this.pattern(e.x, e.y, { p: "aimed", n: 3, spread: 0.22, speed: 165 }, e);
          e.move = { k: "line", vx: -150 }; e.y0 = e.y; e.mt = 0; e.flock = null;
        } else {
          e.ca += md * 0.9;
          const tx = c.x + Math.cos(e.ca) * e.crad, ty = c.y + Math.sin(e.ca) * e.crad * 0.85, k = Math.min(1, md * 3);
          e.x += (tx - e.x) * k; e.y += (ty - e.y) * k;
        }
      } else if (m.k === "line") {
        e.mt = (e.mt || 0) + md;
        e.x += m.vx * md;
        e.y = e.y0 + (m.amp || 0) * Math.sin((m.freq || 0) * e.mt + (m.ph || 0)) + (m.vy || 0) * e.mt;
      } else if (m.k === "stop") {
        const tx = W * m.toX;
        if (m.wait && e.t < m.wait) { /* waiting off screen (the drone's warning shows) */ }
        else if (!e.leaving) {
          e.x += (tx - e.x) * Math.min(1, md * 2.2);
          if (m.bob) e.y = e.y0 + Math.sin(e.t * 1.3 + e.phase) * m.bob;
          if (e.t > (m.hold || 6)) e.leaving = true;
        } else {
          const ex = m.exit || { vx: -90, vy: 0 };
          e.x += ex.vx * md; e.y += ex.vy * md;
        }
      } else if (m.k === "dive") {
        e.x += m.vx * md;
        const dy = this.player.y - e.y;
        e.y += Math.max(-m.track, Math.min(m.track, dy)) * md;
      } else if (m.k === "uturn") {
        // Circle back: in from the right, swing round near the left, and back out the right.
        if (!e.turning) {
          e.x += m.vx * md;
          e.y = e.y0 + Math.sin(e.t * 2 + e.phase) * 12;
          if (e.x < W * m.turnX) { e.turning = true; e.ta = 0; e.cx = e.x; e.cy = e.y + m.dir * m.rad; }
        } else {
          e.ta += md * Math.abs(m.vx) / m.rad;
          if (e.ta < Math.PI) {
            e.x = e.cx - Math.sin(e.ta) * m.rad;
            e.y = e.cy - m.dir * Math.cos(e.ta) * m.rad;
          } else { e.x += -m.vx * 1.15 * md; }
        }
      } else if (m.k === "orbit") {
        // Kids circle their helicopter parent until it's gone, then scatter.
        const par = e.parent;
        if (par && !par.dead) {
          m.a += md * m.spin;
          e.x = par.x + Math.cos(m.a) * m.rad; e.y = par.y + Math.sin(m.a) * m.rad * 0.8;
        } else {
          if (!e.scatter) { e.scatter = true; e.svx = -150 + Math.cos(m.a) * 60; e.svy = Math.sin(m.a) * 90; }
          e.x += e.svx * md; e.y += e.svy * md;
        }
      } else if (m.k === "flock") {
        // Pigeons keep their place in the V; scattered ones flap off, then find their place again.
        const f = e.flock;
        if (e.scat > 0) { e.scat -= dt; e.x += e.svx * md; e.y += e.svy * md; e.svy *= 0.97; }
        else { const k = Math.min(1, md * 2.4); e.x += (f.x + e.ox - e.x) * k; e.y += (f.y + e.oy - e.y) * k; }
      }
      // Water cooler: anyone small passing close by stops for a chat (up to five at a time).
      if (d.gather && !e.leaving && e.t > 0.8 && e.x < W - 10) {
        e.nChat = e.nChat || 0;
        for (let j = 0; j < this.enemies.length && e.nChat < 5; j++) {
          const o = this.enemies[j];
          if (o === e || o.chat || o.d.gather || o.d.beam || o.parent || o.r > 18 || o.x > W - 10) continue;
          const dx = o.x - e.x, dy = o.y - e.y;
          if (dx * dx + dy * dy > d.gather * d.gather) continue;
          o.chat = e; o.ca = Math.atan2(dy, dx); o.crad = 40 + (e.nChat % 2) * 16; e.nChat++;
        }
      }
      // Laptop on a call: a warning line, then the "screen share" beam straight across to the left.
      if (d.beam) {
        e.bt = (e.bt == null ? 1.4 : e.bt) - dt;
        if (e.bt <= 0) {
          if (e.bs === 1) { e.bs = 2; e.bt = d.beam[1]; this.emit("beam", {}); }
          else if (e.bs === 2) { e.bs = 0; e.bt = d.beam[2]; }
          else if (e.x < W - 20 && e.x > 40 && !e.leaving && !this.cheats.dnd) { e.bs = 1; e.bt = d.beam[0]; e.by = e.y; }
          else e.bt = 0.4;
        }
        if (e.bs) e.y = e.by;
      }
      if (!e.seen && e.x < W - 12 && e.x > 0 && e.y > 0 && e.y < H) { e.seen = true; this.notice(CD.FLAT ? CD.flatId(this.st.id, d.intro) : d.intro, e); }
      // Fire while on screen (not while resting, not when sad, not while chatting).
      const f = e.fire;
      if (f && !e.resting && !e.sad && !e.chat && e.t >= (f.delay || 0) && e.x < W - 8 && e.x > 30 && e.y > -10 && e.y < H + 10) {
        e.fireT -= dt;
        if (e.fireT <= 0) {
          e.fireT = d.burst ? (f.burstEvery || 0.14) : (f.every || 1.5);
          // The DJ speaker keeps time with the music when it can hear it.
          if (d.beat && CD.sound && CD.sound.untilBeat && !this.cheats.slow && !this.demo) {
            const u = CD.sound.untilBeat(d.beat, 0.6);
            if (u != null) e.fireT = u;
          }
          this.pattern(e.x, e.y, f, e);
          e.open = 0.3;
        }
      }
      // Drone: the flash winds up for the last 0.5 s before each shot.
      e.charge = d.behind && f && e.t >= (f.delay || 0) && e.x > 30 && e.fireT < 0.5 ? 1 - e.fireT / 0.5 : 0;
      if (e.open > 0) e.open -= dt;
      if (e.x < -70 || e.x > W + 260 || e.y < -120 || e.y > H + 120) { e.dead = true; this.enemies.splice(i, 1); }
    }
  };

  // Lasers and laptop beams stop when Do Not Disturb goes on or a bomb goes off.
  R.cancelBeams = function () {
    for (let i = 0; i < this.enemies.length; i++) { const e = this.enemies[i]; if (e.bs) { e.bs = 0; e.bt = 1.2; } }
  };

  R.updateBoss = function (dt, realDt) {
    const b = this.boss, W = this.W;
    b.t += dt;
    if (b.flash > 0) b.flash -= realDt;
    const van = b.kind === "minivan";
    const tx = W - (van ? 145 : 140);
    b.x += (tx - b.x) * Math.min(1, dt * 0.9);
    // The house drifts; the minivan changes lanes, wider and quicker.
    b.y = H / 2 + (van ? Math.sin(b.t * 0.85) * 95 : Math.sin(b.t * 0.55) * 55);
    if (b.open > 0) b.open -= dt;
    if (b.door > 0) b.door -= dt;
    b.tilt = Math.sin(b.t * 2.3) * 0.12 + (b.open > 0 ? -0.18 : 0);   // the mailbox wobbles on its stalk
    if (!b.seen && b.x < W - 30) { b.seen = true; this.notice(van ? "minivan" : (CD.FLAT ? "house" : "mortgage"), b); }
    if (this.state !== "play" || b.t < 3) return;
    if (van) { this.updateVan(b, dt); return; }
    const src = { bullet: b.phase === 2 ? "sunny" : "magenta", kind: "dot", rot: b.rot, gapY: b.gapY };
    const dx = b.x - 40, dy = b.y, mx = b.x - 132, my = b.y + 20;   // mx, my: the mailbox, where the bills come from
    if (b.phase === 1) {
      b.fa -= dt; b.fb -= dt;
      if (b.fa <= 0) { b.fa = 0.13; this.pattern(dx, dy, { p: "spiral", n: 3, speed: 115, rot: 0.24 }, src); b.rot = src.rot; }
      if (b.fb <= 0) { b.fb = 1.5; this.pattern(mx, my, { p: "aimed", n: 5, spread: 0.2, speed: 175, col: "coral" }, src); b.open = 0.4; this.emit("ring", {}); }
      if (b.hp <= b.max * T.BOSS_PHASE2) { b.phase = 2; b.shieldT = T.SHIELD_SECS; b.fa = 1; b.fb = 2; this.emit("bossPhase", { phase: 2 }); }
    } else if (b.phase === 2) {
      b.shieldT -= dt;
      b.gapY = H / 2 + Math.sin(b.t * 0.7) * 110;
      src.gapY = b.gapY;
      b.fa -= dt; b.fb -= dt;
      if (b.fa <= 0) { b.fa = 0.55; this.pattern(b.x - 100, 0, { p: "wall", speed: 120, gap: 84, step: 15 }, src); }
      if (b.fb <= 0) { b.fb = 2.4; this.pattern(dx, dy, { p: "ring", n: 10, speed: 90, rot: 0.3, col: "magenta" }, src); b.rot = src.rot; }
      if (b.shieldT <= 0) { b.phase = 3; b.fa = 0.5; b.fb = 1; b.fc = 2; b.fd = 2.5; this.emit("bossPhase", { phase: 3 }); }
    } else {
      b.fa -= dt; b.fb -= dt; b.fc -= dt; b.fd -= dt;
      if (b.fa <= 0) {
        b.fa = 0.1;
        const dir = Math.sin(b.t * 0.5) > 0 ? 0.21 : -0.21;
        this.pattern(dx, dy, { p: "spiral", n: 4, speed: 130, rot: dir }, src); b.rot = src.rot;
      }
      if (b.fb <= 0) { b.fb = 1.1; this.pattern(mx, my, { p: "aimed", n: 7, spread: 0.13, speed: 190, col: "coral" }, src); b.open = 0.4; }
      if (b.fc <= 0) { b.fc = 3; this.pattern(dx, dy, { p: "ring", n: 24, speed: 100, rot: 0.13, col: "sunny" }, src); this.emit("ring", {}); }
      // The garage opens and a lawnmower comes out.
      if (b.fd <= 0) { b.fd = 4.2; this.spawn("mower", { x: b.x - 30, y: b.y + 50, move: { k: "dive", vx: -165, track: 45 } }).seen = true; }
    }
  };

  // The Minivan: you swore you'd never get one. Phase 1 car seats and juice boxes; phase 2 a road trip (the roof box
  // drops luggage in walls, but it can be hit); phase 3 the check-engine light (hubcaps everywhere).
  R.updateVan = function (b, dt) {
    const src = { bullet: "coral", kind: "dot", rot: b.rot, gapY: b.gapY, type: "van" };
    const dx = b.x - 60, dy = b.y;
    b.fa -= dt; b.fb -= dt; b.fc -= dt; b.fd -= dt;
    if (b.phase === 1) {
      if (b.fa <= 0) { b.fa = 0.17; this.pattern(dx, dy, { p: "spiral", n: 2, speed: 110, rot: 0.29, col: "coral" }, src); b.rot = src.rot; }
      if (b.fb <= 0) { b.fb = 1.7; this.pattern(dx, dy, { p: "aimed", n: 3, spread: 0.16, speed: 180, col: "coral" }, src); this.emit("ring", {}); }
      if (b.fd <= 0) { b.fd = 3.4; b.door = 0.9; this.vanSeats(b, 2); }
      if (b.hp <= b.max * T.BOSS_PHASE2) { b.phase = 2; b.fa = 1; b.fb = 2; b.fd = 4; this.emit("bossPhase", { phase: 2 }); }
    } else if (b.phase === 2) {
      b.gapY = H / 2 + Math.sin(b.t * 0.8) * 115;
      src.gapY = b.gapY;
      if (b.fa <= 0) { b.fa = 0.7; this.pattern(b.x - 110, 0, { p: "wall", speed: 125, gap: 90, step: 18, col: "sunny" }, src); }
      if (b.fb <= 0) { b.fb = 2.2; this.pattern(dx, dy, { p: "ring", n: 9, speed: 95, rot: 0.33, col: "coral" }, src); b.rot = src.rot; }
      if (b.hp <= b.max * 0.3) { b.phase = 3; b.fa = 0.5; b.fb = 1; b.fc = 2; b.fd = 2; this.emit("bossPhase", { phase: 3 }); }
    } else {
      if (b.fa <= 0) {
        b.fa = 0.12;
        const dir = Math.sin(b.t * 0.6) > 0 ? 0.23 : -0.23;
        this.pattern(dx, dy, { p: "spiral", n: 3, speed: 125, rot: dir, col: "magenta" }, src); b.rot = src.rot;
      }
      if (b.fb <= 0) { b.fb = 1.2; this.pattern(dx, dy, { p: "aimed", n: 6, spread: 0.14, speed: 185, col: "coral" }, src); }
      if (b.fc <= 0) { b.fc = 3.2; this.pattern(dx, dy, { p: "ring", n: 20, speed: 100, rot: 0.15, col: "sunny" }, src); this.emit("ring", {}); }
      if (b.fd <= 0) { b.fd = 4.5; b.door = 0.9; this.vanSeats(b, 1); }
    }
  };
  // Car seats out of the sliding door. They home in a little; shoot them.
  R.vanSeats = function (b, n) {
    for (let k = 0; k < n; k++) {
      this.spawn("carseat", { x: b.x - 20, y: b.y + 6 + k * 14, move: { k: "dive", vx: -140 - k * 30, track: 35 } }).seen = true;
    }
  };

  R.updateBullets = function (dt) {
    const W = this.W, bs = this.bullets;
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -20 || b.x > W + 60 || b.y < -20 || b.y > H + 20) { bs[i] = bs[bs.length - 1]; bs.pop(); }
    }
  };

  R.updateShots = function (dt) {
    const W = this.W, s = this.shots;
    for (let i = s.length - 1; i >= 0; i--) {
      const o = s[i];
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x > W + 30 || o.y < -30 || o.y > H + 30) { s[i] = s[s.length - 1]; s.pop(); }
    }
  };

  R.updatePickups = function (dt) {
    const p = this.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i];
      k.t += dt; k.x -= 55 * dt; k.y += Math.sin(k.t * 3) * 20 * dt;
      if (!this.demo && p.alive && Math.hypot(k.x - p.x, k.y - p.y) < 22) {
        this.pickups.splice(i, 1);
        if (p.earned < 4) {
          p.earned++;
          if (!this.cheats.power) p.power = p.earned;
          if (p.earned === 4 && !this.cheats.power) this.flags.fullSignal = true;
          this.pop(k.x, k.y - 14, CD.TEXT.pickupPop, COL.ship);
        } else { this.score += T.PTS_FULL_PICKUP; this.pop(k.x, k.y - 14, String(T.PTS_FULL_PICKUP), COL.ship); }
        this.emit("pickup", {});
        continue;
      }
      if (k.x < -20) this.pickups.splice(i, 1);
    }
  };

  R.updateFx = function (dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.t += dt;
      if (f.t >= f.life) { this.fx.splice(i, 1); continue; }
      if (f.k === "spark") { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.97; f.vy *= 0.97; }
    }
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const p = this.pops[i];
      p.t += dt; p.y -= 22 * dt;
      if (p.t > 1.1) this.pops.splice(i, 1);
    }
  };

  // ---- Collisions ----
  R.hitRadius = function (e) { return e.r * (this.cheats.bighead ? T.BIGHEAD : 1); };

  R.collide = function () {
    const shots = this.shots, b = this.boss;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      let hit = false;
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        const rr = this.hitRadius(e) + s.r;
        if ((e.x - s.x) * (e.x - s.x) + (e.y - s.y) * (e.y - s.y) < rr * rr) {
          if (this.shielded(e) || this.blocks(e, s)) { this.fx.push({ k: "poof", x: s.x, y: s.y, t: 0, life: 0.25, col: COL.sunny }); hit = true; break; }
          this.damage(e, s.dmg, j); hit = true; break;
        }
      }
      if (!hit && b && this.state === "play" && b.t > 2) {
        const br = (this.cheats.bighead ? 100 : b.hr) + s.r, cx = b.x - 20;
        if ((cx - s.x) * (cx - s.x) + (b.y - s.y) * (b.y - s.y) < br * br) {
          hit = true;
          if (!(b.phase === 2 && b.kind !== "minivan")) { b.hp -= s.dmg; b.flash = 0.05; if (b.hp <= 0) this.killBoss(); }
        }
      }
      if (hit) { shots[i] = shots[shots.length - 1]; shots.pop(); }
    }

    const p = this.player;
    if (!p.alive || p.inv > 0 || this.state !== "play") return;
    const sc = this.cheats.tiny ? T.TINY : 1, rx = T.HIT_RX * sc, ry = T.HIT_RY * sc;
    const bs = this.bullets;
    for (let i = 0; i < bs.length; i++) {
      const o = bs[i], ax = rx + o.r * 0.8, ay = ry + o.r * 0.8, dx = (o.x - p.x) / ax, dy = (o.y - p.y) / ay;
      if (dx * dx + dy * dy < 1) { this.hitPlayer(); return; }
    }
    for (let j = 0; j < this.enemies.length; j++) {
      const e = this.enemies[j];
      const ax = rx + e.r * 0.8, ay = ry + e.r * 0.8, dx = (e.x - p.x) / ax, dy = (e.y - p.y) / ay;
      if (dx * dx + dy * dy < 1) { this.hitPlayer(); return; }
      // A laptop's beam: everything to its left, a thin band at its height.
      if (e.bs === 2 && p.x < e.x && Math.abs(p.y - e.by) < ry + T.BEAM_HALF) { this.hitPlayer(); return; }
    }
    if (b && Math.abs(p.x - b.x) < b.hw && Math.abs(p.y - b.y) < b.hh) this.hitPlayer();
  };

  R.shielded = function (e) { return !!(e.parent && !e.parent.dead); };
  // An open umbrella blocks shots from the front (they all come from the front). Bombs still get through.
  R.blocks = function (e, s) { return !!(e.d.blocks && e.k > 0.6 && s.x < e.x); };

  R.damage = function (e, dmg, index) {
    if (this.shielded(e)) return;
    if (e.flock) this.scatter(e.flock);
    e.hp -= dmg; e.flash = 0.06;
    if (e.hp > 0) return;
    this.enemies.splice(index, 1);
    e.dead = true;
    // Reply-all: everyone gets a copy.
    if (e.d.split) {
      for (let k = 0; k < e.d.split; k++) {
        const a = Math.PI + (k - (e.d.split - 1) / 2) * 0.7;
        const c = this.spawn("copy", { x: e.x, y: e.y, move: { k: "line", vx: Math.cos(a) * 130, vy: Math.sin(a) * 90 },
          fire: { p: "aimed", speed: 150, every: 1.8, delay: 0.6 + k * 0.2 } });
        c.seen = true;
      }
    }
    if (e.partner && !e.partner.dead) e.partner.sad = true;
    this.score += e.d.pts;
    this.pop(e.x, e.y - e.r - 6, String(e.d.pts), COL.white);
    this.explode(e.x, e.y, COL[(CD.LOOK[e.type] || ["white"])[0]], e.r > 20 ? 18 : 10);
    if (e.drop) this.pickups.push({ x: e.x, y: e.y, t: 0 });
    this.emit("boom", { big: e.r > 20 });
  };

  R.killBoss = function () {
    const b = this.boss;
    b.hp = 0;
    this.bullets.length = 0;
    this.score += T.PTS_BOSS;
    this.flags.bossTime = this.runTime - this.bossStart;
    this.flags.wonGod = !!this.cheats.god;
    this.flags.wonTiny = !!this.cheats.tiny;
    this.pop(b.x, b.y - 100, String(T.PTS_BOSS), COL.sunny);
    this.state = "bossdie"; this.clearT = 0;
  };

  R.hitPlayer = function () {
    const p = this.player;
    if (this.cheats.god) return;
    if (this.runTime < 3) this.flags.unknown = true;
    p.alive = false; p.lives--; p.dead = 1.1;
    p.earned = 1; p.power = this.cheats.power ? 4 : 1;
    this.explode(p.x, p.y, COL.ship, 26);
    this.shake = 10;
    // Clear bullets near the wreck so a respawn is fair.
    this.bullets = this.bullets.filter(function (o) { return Math.hypot(o.x - 90, o.y - H / 2) > 120 && Math.hypot(o.x - p.x, o.y - p.y) > 80; });
    this.cancelBeams();
    if (p.lives > 0) this.emit("lifeLost", { lives: p.lives });
    else { this.state = "continue"; this.emit("death", {}); }
  };

  R.bomb = function () {
    const p = this.player;
    if (!p.alive || p.bombs <= 0 || this.state !== "play") return;
    p.bombs--; this.bombsUsed++;
    p.inv = Math.max(p.inv, 1);
    const self = this;
    this.bullets.forEach(function (o, i) { if (i % 3 === 0) self.fx.push({ k: "poof", x: o.x, y: o.y, t: 0, life: 0.35, col: COL[o.col] }); });
    this.bullets.length = 0;
    this.cancelBeams();
    this.fx.push({ k: "wave", x: p.x, y: p.y, t: 0, life: 0.7, col: COL.sunny });
    for (let j = this.enemies.length - 1; j >= 0; j--) {
      const e = this.enemies[j];
      if (e.x < this.W + 10) this.damage(e, T.BOMB_DMG, j);
    }
    if (this.boss && !(this.boss.phase === 2 && this.boss.kind !== "minivan") && this.boss.t > 2) {
      this.boss.hp -= T.BOMB_BOSS_DMG; this.boss.flash = 0.2;
      if (this.boss.hp <= 0) this.killBoss();
    }
    this.shake = 8;
    this.emit("bomb", {});
  };

  R.clearStage = function () {
    this.state = "clear"; this.clearT = 0;
    this.score += T.PTS_STAGE;
    const self = this;
    this.bullets.forEach(function (o, i) { if (i % 2 === 0) self.fx.push({ k: "poof", x: o.x, y: o.y, t: 0, life: 0.4, col: COL[o.col] }); });
    this.bullets.length = 0;
    if (this.cheats.dnd) this.flags.dndClear = true;
    if (this.stage === 0 && !this.stageCheat) this.flags.cleanStage0 = true;
    this.keepPower = true;
    this.emit("stageClear", { index: this.stage });
  };

  // Turn a cheat on or off (from the menu or a typed code).
  R.setCheat = function (id, on) {
    this.cheats[id] = on;
    if (on) { this.used[id] = true; this.stageUsed[id] = true; }
    const p = this.player;
    if (id === "lives") p.lives = on ? 99 : Math.min(p.lives, 1) || 1;
    if (id === "power") p.power = on ? 4 : p.earned;
    if (id === "dnd" && on) {
      const self = this;
      this.bullets.forEach(function (o) { self.fx.push({ k: "poof", x: o.x, y: o.y, t: 0, life: 0.35, col: COL[o.col] }); });
      this.bullets.length = 0;
      this.cancelBeams();
    }
  };

  // Lives were set to 0 and the player is choosing; 99 lives turned on there revives on the spot.
  R.revive = function () {
    const p = this.player;
    this.state = "play";
    p.lives = this.cheats.lives ? 99 : 1;
    p.dead = 0.01;
  };

  // ---- Effects ----
  R.explode = function (x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rnd(60, 220);
      this.fx.push({ k: "spark", x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rnd(0.35, 0.8), col: col });
    }
    this.fx.push({ k: "ring", x: x, y: y, t: 0, life: 0.4, col: col, r: n * 2.2 });
  };
  R.pop = function (x, y, text, col) { this.pops.push({ x: x, y: y, text: text, col: col, t: 0 }); };

  // ---- Rendering ----
  const STARS = [];
  for (let i = 0; i < 90; i++) STARS.push({ x: Math.random(), y: Math.random() * H, z: 0.2 + Math.random() * 0.8 });
  // Fixed random skyline / scenery so it doesn't jump between frames.
  const SKY = [];
  for (let i = 0; i < 24; i++) SKY.push({ w: 26 + Math.random() * 40, h: 40 + Math.random() * 110, win: Math.random() });

  // scale = canvas pixels per world unit.
  CD.render = function (ctx, run, scale) {
    const W = run.W;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = CD.FLAT ? "#CBD1D6" : COL.bg;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    let sx = 0, sy = 0;
    if (run.shake > 0) { sx = rnd(-1, 1) * run.shake; sy = rnd(-1, 1) * run.shake; }
    ctx.setTransform(scale, 0, 0, scale, sx * scale, sy * scale);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (CD.FLAT) CD.drawFlatBackdrop(ctx, run, W, scale); else drawBackdrop(ctx, run, W);
    drawPickups(ctx, run);
    drawEnemies(ctx, run);
    if (run.boss) drawBoss(ctx, run);
    drawShots(ctx, run);
    drawPlayer(ctx, run);
    drawBullets(ctx, run);
    drawFx(ctx, run);
    if (!run.demo) drawProgress(ctx, run, W);
    if (run.intro) drawIntro(ctx, run, W);
    ctx.globalAlpha = 1;
  };

  // ---- Backdrops: one dim scrolling world per stage, kept quiet so bullets stay easy to see ----
  function wrapX(x, span) { return ((x % span) + span) % span; }
  function drawStars(ctx, run, W, a) {
    ctx.fillStyle = COL.white;
    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      const x = wrapX(s.x * (W + 40) - run.scroll * s.z * 1.6, W + 40) - 20;
      ctx.globalAlpha = (0.2 + s.z * 0.45) * a;
      ctx.fillRect(x, s.y, 1.2 * s.z + 0.4, 1.2 * s.z + 0.4);
    }
    ctx.globalAlpha = 1;
  }
  function dim(ctx, col, a, w) { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w || 1; ctx.stroke(); ctx.globalAlpha = 1; }

  const BACKDROP = {
    // The commute: a night city, streetlights and a motorway.
    commute: function (ctx, run, W) {
      drawStars(ctx, run, W, 0.6);
      // Far skyline (slow), with a few lit windows.
      const span = 1400, off = run.scroll * 0.25;
      ctx.beginPath();
      let x = -wrapX(off, span);
      for (let rep = 0; rep < 3 && x < W; rep++) {
        let bx = x;
        for (let i = 0; i < SKY.length; i++) {
          const b = SKY[i], top = 300 - b.h;
          if (bx + b.w > -10 && bx < W + 10) { ctx.moveTo(bx, 300); ctx.lineTo(bx, top); ctx.lineTo(bx + b.w, top); ctx.lineTo(bx + b.w, 300); }
          bx += b.w + 18;
          if (bx - x > span) break;
        }
        x += span;
      }
      dim(ctx, COL.grape, 0.35);
      ctx.fillStyle = COL.sunny; ctx.globalAlpha = 0.25;
      x = -wrapX(off, span);
      for (let rep = 0; rep < 3 && x < W; rep++) {
        let bx = x;
        for (let i = 0; i < SKY.length; i++) {
          const b = SKY[i];
          if (bx + b.w > 0 && bx < W) for (let wy = 300 - b.h + 10; wy < 290; wy += 14) for (let wx = 6; wx < b.w - 6; wx += 10) if (((wx * 7 + wy * 3 + i * 11) % 10) / 10 < b.win * 0.5) ctx.fillRect(bx + wx, wy, 3, 4);
          bx += b.w + 18;
          if (bx - x > span) break;
        }
        x += span;
      }
      ctx.globalAlpha = 1;
      // Motorway: edges, moving lane dashes, streetlights.
      ctx.beginPath(); ctx.moveTo(0, 312); ctx.lineTo(W, 312); ctx.moveTo(0, 356); ctx.lineTo(W, 356);
      dim(ctx, COL.cyan, 0.35);
      ctx.beginPath();
      const dOff = wrapX(run.scroll * 3, 60);
      for (let dx = -dOff; dx < W; dx += 60) { ctx.moveTo(dx, 334); ctx.lineTo(dx + 26, 334); }
      dim(ctx, COL.white, 0.3);
      ctx.beginPath();
      const lOff = wrapX(run.scroll * 2.2, 220);
      for (let lx = -lOff; lx < W + 220; lx += 220) {
        ctx.moveTo(lx, 312); ctx.lineTo(lx, 240); ctx.lineTo(lx - 24, 232);
      }
      dim(ctx, COL.grape, 0.4);
      ctx.beginPath();
      for (let lx = -lOff; lx < W + 220; lx += 220) CD.circlePath(ctx, lx - 26, 234, 2.5);
      dim(ctx, COL.sunny, 0.55);
    },
    // The office: a space-station open plan. Big windows, strip lights, desks with monitors.
    office: function (ctx, run, W) {
      drawStars(ctx, run, W, 0.5);
      const off = wrapX(run.scroll * 0.35, 160);
      ctx.beginPath();
      ctx.moveTo(0, 40); ctx.lineTo(W, 40); ctx.moveTo(0, 268); ctx.lineTo(W, 268);
      for (let wx = -off; wx < W + 160; wx += 160) { ctx.moveTo(wx, 40); ctx.lineTo(wx, 268); }
      dim(ctx, COL.grape, 0.3, 1.5);
      ctx.beginPath();
      const sOff = wrapX(run.scroll * 1.6, 130);
      for (let lx = -sOff; lx < W + 130; lx += 130) { ctx.moveTo(lx, 14); ctx.lineTo(lx + 60, 14); }
      dim(ctx, COL.white, 0.35, 2);
      ctx.beginPath();
      const dOff = wrapX(run.scroll * 1.8, 150);
      for (let dx = -dOff; dx < W + 150; dx += 150) {
        ctx.moveTo(dx, 360); ctx.lineTo(dx, 318); ctx.lineTo(dx + 120, 318); ctx.lineTo(dx + 120, 360); // partition
        ctx.moveTo(dx + 30, 318); ctx.lineTo(dx + 30, 300); ctx.lineTo(dx + 62, 300); ctx.lineTo(dx + 62, 318); // monitor
        ctx.moveTo(dx + 92, 318); ctx.lineTo(dx + 92, 306); // plant stem
      }
      dim(ctx, COL.cyan, 0.32);
      ctx.beginPath();
      for (let dx = -dOff; dx < W + 150; dx += 150) { CD.circlePath(ctx, dx + 88, 302, 4); CD.circlePath(ctx, dx + 96, 300, 4); }
      dim(ctx, COL.ship, 0.35);
    },
    // Wedding season: marquees on the horizon, fairy lights, a dance floor.
    wedding: function (ctx, run, W) {
      drawStars(ctx, run, W, 0.6);
      const off = wrapX(run.scroll * 0.3, 300);
      ctx.beginPath();
      for (let tx = -off; tx < W + 300; tx += 300) {
        ctx.moveTo(tx, 268); ctx.lineTo(tx + 20, 236); ctx.lineTo(tx + 60, 222); ctx.lineTo(tx + 100, 236); ctx.lineTo(tx + 120, 268);
        ctx.moveTo(tx + 60, 222); ctx.lineTo(tx + 60, 212);
      }
      dim(ctx, COL.white, 0.25);
      // Dance floor (perspective grid).
      const hz = 268, vx = W / 2;
      ctx.beginPath();
      const gOff = (run.scroll * 0.9) % 40;
      for (let k = -14; k <= 14; k++) { ctx.moveTo(vx + (k * 40 - gOff) * 0.4, hz); ctx.lineTo(vx + (k * 40 - gOff) * 3.2, H); }
      for (let k = 0; k < 7; k++) { const f = (k + (run.scroll * 0.02) % 1) / 7, y = hz + (H - hz) * f * f; ctx.moveTo(0, y); ctx.lineTo(W, y); }
      dim(ctx, COL.magenta, 0.22);
      // Fairy lights sagging between posts.
      const lOff = wrapX(run.scroll * 1.2, 180);
      ctx.beginPath();
      for (let lx = -lOff - 180; lx < W + 180; lx += 180) { ctx.moveTo(lx, 6); ctx.quadraticCurveTo(lx + 90, 60, lx + 180, 6); }
      dim(ctx, COL.grape, 0.35);
      const bulbs = [[], []];
      for (let lx = -lOff - 180; lx < W + 180; lx += 180) {
        for (let k = 1; k < 9; k++) {
          const t = k / 9, bx = lx + 180 * t, by = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 60 + t * t * 6;
          bulbs[k % 2].push([bx, by + 3]);
        }
      }
      const tw = Math.floor(run.time * 2) % 2;
      [COL.sunny, COL.magenta].forEach(function (c, j) {
        ctx.beginPath(); bulbs[j].forEach(function (b) { CD.circlePath(ctx, b[0], b[1], 2); });
        dim(ctx, c, j === tw ? 0.75 : 0.35, 1.5);
      });
    },
    // The Mortgage: high orbit over the suburbs.
    boss: function (ctx, run, W) {
      drawStars(ctx, run, W, 1);
      const R = 900, cx = W / 2, cy = H + R - 70;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.15, Math.PI * 1.85);
      dim(ctx, COL.cyan, 0.4, 1.5);
      ctx.beginPath();
      const rot = run.scroll * 0.0004;
      for (let i = 0; i < 60; i++) {
        const a = Math.PI * 1.15 + ((i / 60 + rot) % 1) * Math.PI * 0.7, hx = cx + Math.cos(a) * R, hy = cy + Math.sin(a) * R;
        if (hy > H + 10) continue;
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(a + Math.PI / 2);
        ctx.moveTo(-5, 0); ctx.lineTo(-5, -7); ctx.lineTo(0, -12); ctx.lineTo(5, -7); ctx.lineTo(5, 0);
        ctx.restore();
      }
      dim(ctx, COL.grape, 0.45);
    }
  };
  function drawBackdrop(ctx, run, W) { (BACKDROP[run.st.id] || BACKDROP.boss)(ctx, run, W); }

  function drawPlayer(ctx, run) {
    const p = run.player;
    if (run.demo || !p.alive) return;
    if (p.inv > 0 && Math.floor(run.time * 14) % 2 === 0) return;
    const sc = run.cheats.tiny ? T.TINY : 1, r = T.SHIP_R * sc;
    if (CD.FLAT) CD.drawFlatShip(ctx, p.x, p.y, r * 1.1, { bank: p.bank, lw: 1.3 * Math.max(0.6, sc) });
    else CD.drawShip(ctx, p.x, p.y, r, { bank: p.bank, lw: 1.6 * Math.max(0.6, sc) });
    if (run.cheats.god && CD.FLAT) {
      ctx.beginPath(); CD.circlePath(ctx, p.x, p.y, r * 1.8 + Math.sin(run.time * 6) * 2);
      ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = 3.2; ctx.stroke(); ctx.strokeStyle = CD.FLATCOL.sunny; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(p.x, p.y - r * 1.6, r * 0.8, r * 0.25, 0, 0, Math.PI * 2);
      ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = 3.2; ctx.stroke(); ctx.strokeStyle = CD.FLATCOL.sunny; ctx.lineWidth = 1.8; ctx.stroke();
    } else if (run.cheats.god) {
      ctx.beginPath();
      CD.circlePath(ctx, p.x, p.y, r * 1.7 + Math.sin(run.time * 6) * 2);
      CD.glow(ctx, COL.sunny, 1);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - r * 1.5, r * 0.8, r * 0.25, 0, 0, Math.PI * 2);
      CD.glow(ctx, COL.sunny, 1.2);
    }
  }

  function drawShots(ctx, run) {
    const s = run.shots;
    if (!s.length) return;
    if (CD.FLAT) { CD.drawFlatShots(ctx, s, 9 / T.SHOT_SPEED); return; }
    ctx.beginPath();
    for (let i = 0; i < s.length; i++) {
      const o = s[i];
      if (o.r > 4) { CD.circlePath(ctx, o.x, o.y, o.r); continue; }
      const len = 11 / T.SHOT_SPEED;
      ctx.moveTo(o.x - o.vx * len, o.y - o.vy * len); ctx.lineTo(o.x, o.y);
    }
    CD.glow(ctx, COL.shot, 2.2);
  }

  function drawBullets(ctx, run) {
    const bs = run.bullets;
    if (!bs.length) return;
    if (CD.FLAT) { CD.drawFlatBullets(ctx, bs, run.st.id); return; }
    const groups = {};
    for (let i = 0; i < bs.length; i++) (groups[bs[i].col] || (groups[bs[i].col] = [])).push(bs[i]);
    for (const c in groups) {
      const g = groups[c];
      ctx.beginPath();
      for (let i = 0; i < g.length; i++) CD.circlePath(ctx, g[i].x, g[i].y, g[i].r);
      CD.glow(ctx, COL[c], 1.5);
      ctx.fillStyle = "#FFFFFF"; ctx.globalAlpha = 0.85;
      for (let i = 0; i < g.length; i++) ctx.fillRect(g[i].x - 0.8, g[i].y - 0.8, 1.6, 1.6);
      ctx.globalAlpha = 1;
    }
  }

  function drawEnemies(ctx, run) {
    const big = run.cheats.bighead && !run.demo, hide = run.intro && run.intro.obj;
    drawBeams(ctx, run);
    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i];
      if (e === hide) continue;
      if (e.x < 0 && e.move.wait) { drawIncoming(ctx, run, e); continue; }
      const so = { t: run.time + e.phase, col: e.flash > 0 ? COL.white : null, flash: e.flash > 0, open: e.open > 0,
        resting: e.resting, sad: e.sad, shield: run.shielded(e), k: e.k, scared: e.scat > 0, beam: e.bs || 0, charge: e.charge };
      if (!(CD.FLAT && CD.drawFlatSprite(ctx, CD.flatId(run.st.id, e.type), e.x, e.y, e.r, so))) CD.drawSprite(ctx, e.type, e.x, e.y, e.r, so);
      if (e.tag > 0) {
        const n = CD.enemyText(CD.FLAT ? CD.flatId(run.st.id, e.d.intro) : e.d.intro);
        if (n) {
          ctx.globalAlpha = Math.min(1, e.tag);
          ctx.beginPath(); CD.textPath(ctx, n.name, e.x, e.y - e.r - 12, 6.5, "center");
          ctx.strokeStyle = CD.FLAT ? CD.FLATCOL.ink : COL.white; ctx.lineWidth = CD.FLAT ? 1.3 : 1; ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
      if (big) {
        ctx.beginPath();
        CD.headPath(ctx, e.x - e.r * 0.2, e.y - e.r * 1.25, e.r * T.BIGHEAD * 0.75);
        flatOrGlow(ctx, COL.sunny, 1.4);
      }
    }
  }

  // Laptop beams: a dashed warning line first, then the beam itself, from the screen to the left edge.
  function drawBeams(ctx, run) {
    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i];
      if (!e.bs) continue;
      const x1 = e.x - e.r * 0.4, y = e.by;
      if (e.bs === 1) {
        ctx.beginPath(); ctx.setLineDash([6, 6]); ctx.lineDashOffset = -run.time * 40;
        ctx.moveTo(x1, y); ctx.lineTo(0, y); flatOrGlow(ctx, COL.ship, 0.9); ctx.setLineDash([]);
      } else {
        const hh = T.BEAM_HALF * (0.8 + Math.sin(run.time * 40) * 0.2);
        ctx.beginPath(); ctx.rect(-10, y - hh, x1 + 10, hh * 2);
        if (CD.FLAT) { ctx.fillStyle = CD.FLATCOL.glow; ctx.fill(); ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.fillStyle = "#EFFFF0"; ctx.fillRect(-10, y - hh * 0.3, x1 + 10, hh * 0.6); }
        else CD.glow(ctx, COL.ship, 3);
      }
    }
  }
  // Something about to come in from behind: a warning chevron at the left edge.
  function drawIncoming(ctx, run, e) {
    if (Math.floor(run.time * 8) % 2) return;
    const y = Math.max(16, Math.min(H - 16, e.y));
    ctx.beginPath(); ctx.moveTo(6, y - 10); ctx.lineTo(18, y); ctx.lineTo(6, y + 10); ctx.moveTo(16, y - 10); ctx.lineTo(28, y); ctx.lineTo(16, y + 10);
    flatOrGlow(ctx, COL.coral, 1.6);
  }

  // Which painted frame a boss shows: damage you can see (and the house's tarp while it's on hold).
  function bossFrameOf(b) {
    const f = b.hp / b.max;
    if (b.kind === "minivan") return b.phase === 3 ? 3 : b.phase === 2 ? 2 : (b.door > 0 ? 1 : 0);
    if (b.phase === 2) return 4;
    return f > 0.75 ? 0 : f > 0.5 ? 1 : f > 0.25 ? 2 : 3;
  }

  // Neon glow in the normal look; an ink line with a sunny core in the flat look.
  function flatOrGlow(ctx, col, w) {
    if (!CD.FLAT) { CD.glow(ctx, col, w); return; }
    ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = w * 2.2; ctx.stroke();
    ctx.strokeStyle = CD.FLATCOL.sunny; ctx.lineWidth = w * 1.1; ctx.stroke();
  }

  function drawBoss(ctx, run) {
    const b = run.boss, x = b.x, y = b.y;
    if (run.intro && run.intro.obj === b) return;
    const col = b.flash > 0 ? COL.white : (b.phase === 3 ? COL.coral : null), van = b.kind === "minivan";
    if (CD.FLAT) {
      // The mailbox stands in front of the house on its stalk (not while the house is wrapped up on hold).
      if (!van && b.phase !== 2) CD.drawMailbox(ctx, x - 116, y + 82, 88, b.tilt, b.flash > 0);
      CD.drawFlatSprite(ctx, van ? "minivan" : "house", x, y, 105, { t: b.t, flash: b.flash > 0, open: b.open > 0, angry: b.phase === 3, lw: 2, frame: bossFrameOf(b) });
    } else CD.drawSprite(ctx, van ? "minivan" : "mortgage", x, y, 105, { t: b.t, col: col, open: b.open > 0, lw: 2 });
    ctx.beginPath();
    if (van || b.phase !== 2) CD.textPath(ctx, van ? CD.TEXT.labels.bossVan : CD.TEXT.labels.boss, x - 10, y + (van ? 70 : 98), 7, "center");
    if (CD.FLAT) { ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = 1.6; ctx.stroke(); } else CD.glow(ctx, COL.white, 1);
    if (b.phase === 2 && !van && run.state === "play") {
      ctx.beginPath(); ctx.setLineDash([8, 6]);
      ctx.ellipse(x, y - 10, 160, 125, 0, 0, Math.PI * 2);
      flatOrGlow(ctx, COL.sunny, 1.6); ctx.setLineDash([]);
      const lines = CD.TEXT.labels.shield, l = lines[Math.floor(b.t * 0.8) % lines.length];
      ctx.beginPath();
      CD.textPath(ctx, l, x, y + 104, 8, "center");
      if (CD.FLAT) { ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = 1.8; ctx.stroke(); } else CD.glow(ctx, COL.sunny, 1.1);
    }
    if (run.cheats.bighead && !run.demo) {
      ctx.beginPath();
      CD.headPath(ctx, x - 10, y - 140, 60);
      flatOrGlow(ctx, COL.sunny, 2);
    }
  }

  function drawPickups(ctx, run) {
    for (let i = 0; i < run.pickups.length; i++) {
      const k = run.pickups[i];
      ctx.beginPath();
      CD.circlePath(ctx, k.x, k.y, 12 + Math.sin(k.t * 6) * 1.5);
      if (CD.FLAT) { ctx.fillStyle = CD.FLATCOL.glow; ctx.fill(); ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = 1.4; ctx.stroke(); CD.drawFlatCoffee(ctx, k.x - 1, k.y + 1, 8); continue; }
      ctx.globalAlpha = 0.5; ctx.strokeStyle = COL.ship; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
      CD.drawCoffee(ctx, k.x - 1, k.y + 1, 8, k.t);
    }
  }

  function drawFx(ctx, run) {
    for (let i = 0; i < run.fx.length; i++) {
      const f = run.fx[i], a = 1 - f.t / f.life;
      ctx.globalAlpha = Math.max(0, a);
      ctx.beginPath();
      if (f.k === "spark") { ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 0.04, f.y - f.vy * 0.04); }
      else if (f.k === "ring") CD.circlePath(ctx, f.x, f.y, f.r * (0.3 + f.t / f.life));
      else if (f.k === "poof") CD.circlePath(ctx, f.x, f.y, 2 + f.t * 20);
      else if (f.k === "wave") CD.circlePath(ctx, f.x, f.y, 20 + (f.t / f.life) * 600);
      if (CD.FLAT) { ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = f.k === "wave" ? 6 : 3; ctx.stroke(); }
      ctx.strokeStyle = f.col || COL.white; ctx.lineWidth = f.k === "wave" ? 4 : 1.5; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < run.pops.length; i++) {
      const p = run.pops[i];
      ctx.globalAlpha = Math.max(0, 1 - p.t / 1.1);
      ctx.beginPath(); CD.textPath(ctx, p.text, p.x, p.y, 7, "center");
      ctx.strokeStyle = CD.FLAT ? CD.FLATCOL.ink : p.col; ctx.lineWidth = CD.FLAT ? 1.5 : 1.2; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // The progress bar along the bottom: how far through the stage, or the boss's remaining balance.
  function drawProgress(ctx, run, W) {
    const x0 = W * 0.2, x1 = W * 0.68, y = H - 8;
    let f, col;
    if (run.st.boss) {
      if (!run.boss) return;
      f = Math.max(0, run.boss.hp / run.boss.max); col = run.boss.phase === 2 ? COL.sunny : COL.magenta;
      ctx.beginPath(); CD.textPath(ctx, CD.TEXT.labels.balance, x0, y - 9, 5, "left");
      ctx.globalAlpha = 0.8; ctx.strokeStyle = CD.FLAT ? CD.FLATCOL.ink : COL.white; ctx.lineWidth = CD.FLAT ? 1.3 : 1; ctx.stroke(); ctx.globalAlpha = 1;
    } else {
      f = Math.min(1, run.stageT / T.STAGE_LEN); col = COL.ship;
    }
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y);
    if (CD.FLAT) {
      ctx.strokeStyle = CD.FLATCOL.ink; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = "#E9E6DE"; ctx.lineWidth = 2.6; ctx.stroke();
      if (f > 0) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (x1 - x0) * f, y); ctx.strokeStyle = CD.FLATCOL.glow; ctx.lineWidth = 2.6; ctx.stroke(); }
    } else {
      ctx.globalAlpha = 0.3; ctx.strokeStyle = COL.white; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1;
      if (f > 0) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (x1 - x0) * f, y); CD.glow(ctx, col, 2.4); }
    }
    if (!run.st.boss) {
      if (CD.FLAT) CD.drawFlatShip(ctx, x0 + (x1 - x0) * f, y - 1, 5.5, { lw: 0.9 }); else
      CD.drawShip(ctx, x0 + (x1 - x0) * f, y - 1, 5, { lw: 1 });
      // A little flag at the finish.
      ctx.beginPath(); ctx.moveTo(x1 + 6, y + 3); ctx.lineTo(x1 + 6, y - 9); ctx.lineTo(x1 + 14, y - 6); ctx.lineTo(x1 + 6, y - 3);
      flatOrGlow(ctx, COL.sunny, 1);
    }
  }

  // A new alien's intro: everything slows down, the alien zooms up big, then shrinks back into place.
  function drawIntro(ctx, run, W) {
    const i = run.intro, o = i.obj, boss = o === run.boss;
    const zin = Math.min(1, i.t / 0.25), zout = Math.max(0, (i.t - (i.dur - 0.35)) / 0.35);
    const ease = function (v) { return v * v * (3 - 2 * v); };
    ctx.globalAlpha = (CD.FLAT ? 0.4 : 0.55) * (1 - ease(zout)) * ease(zin);
    ctx.fillStyle = CD.FLAT ? "#2C343D" : COL.bg; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.globalAlpha = 1;
    const baseR = boss ? 105 : o.r, bigR = boss ? 120 : Math.min(70, o.r * 4.2);
    const bx = W * 0.66, by = H * 0.5;
    const k = ease(zout), z = ease(zin);
    const tx = o.x, ty = o.y;
    const x = bx + (tx - bx) * k, y = by + (ty - by) * k;
    const r = (baseR + (bigR - baseR) * z) + (baseR - (baseR + (bigR - baseR) * z)) * k;
    const van = boss && o.kind === "minivan";
    const type = boss ? (van ? "minivan" : "mortgage") : o.type, fid = CD.FLAT && (boss ? (van ? "minivan" : "house") : CD.flatId(run.st.id, type));
    const io = { t: run.time + (o.phase || 0), lw: 1.5 + (r / baseR - 1) * 0.6, resting: false };
    if (!(CD.FLAT && CD.drawFlatSprite(ctx, fid, x, y, r, { t: io.t, lw: 1.4 * r / baseR }))) CD.drawSprite(ctx, type, x, y, r, io);
    if (o.partner && !boss && !k) {
      const px = x + r * 1.6, py = y + r * 0.5, pr = r * 0.8;
      if (!(CD.FLAT && CD.drawFlatSprite(ctx, fid, px, py, pr, { t: run.time + 1, lw: 1.4 * pr / baseR }))) CD.drawSprite(ctx, o.partner.type, px, py, pr, { t: run.time + 1, lw: 2 });
    }
  }
})();
