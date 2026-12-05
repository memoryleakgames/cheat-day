/* Cheat Day – the rules engine and the play-area renderer. No DOM here.
   World units: the play area is always 360 tall; its width (run.W) follows the screen's shape.
   new CD.Run({ cheats, onEvent }) → run.start(0) → each frame run.update(dt, input) and CD.render(ctx, run, ...).
   Events sent to onEvent(name, data): stageStart, stageClear, bossPhase, death, lifeLost, continue, won, bomb,
   pickup, ring, boom, shoot, cheatPower. */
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
    FIRE_RATE: [0, 11, 11, 12, 13],
    SHOT_SPEED: 640,
    SHOT_DMG: [0, 2, 1.4, 1.3, 1.15],
    SHIP_R: 12,             // drawn size
    HIT_RX: 11, HIT_RY: 6.5, // the hitbox is (nearly) the whole ship
    INVULN: 2.2,
    BULLET_TIME: 0.3,
    TINY: 0.4, GIANT: 3.5, GIANT_DMG: 1.5, BIGHEAD: 1.9,
    BOSS_HP: 2600, BOSS_PHASE2: 0.6, SHIELD_SECS: 14,
    PTS_STAGE: 250000, PTS_BOSS: 1000000, PTS_FULL_PICKUP: 50000,
    BOMB_DMG: 30, BOMB_BOSS_DMG: 80
  });
  const H = T.H;

  // Enemy kinds. pts are deliberately huge: it's a 90s arcade score.
  const ENEMY = (CD.ENEMY = {
    spam: { hp: 3, r: 16, pts: 10000, shape: "bubble", col: "cyan" },
    envelope: { hp: 2, r: 11, pts: 5000, shape: "envelope", col: "grape" },
    heavy: { hp: 34, r: 26, pts: 50000, shape: "bubble", col: "magenta" },
    handset: { hp: 10, r: 18, pts: 20000, shape: "handset", col: "cyan", rings: true },
    flip: { hp: 6, r: 15, pts: 15000, shape: "flip", col: "grape", rings: true },
    unknown: { hp: 6, r: 16, pts: 25000, shape: "handset", col: "white", rings: true, hidden: true },
    typing: { hp: 2, r: 12, pts: 5000, shape: "typing", col: "cyan" },
    seen: { hp: 9, r: 18, pts: 20000, shape: "bubble", col: "grape" },
    everyone: { hp: 70, r: 30, pts: 100000, shape: "at", col: "magenta" }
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
    this.flags = { typed: false, mainCharacter: false, fullSignal: false, btWhole: true, unknown: false,
      dndClear: false, cleanStage0: false, bossTime: 0, wonGod: false, wonTiny: false };
    this.time = 0;          // real seconds since creation (for animation)
    this.scroll = 0;        // background scroll
    this.shake = 0;
    this.player = { x: 90, y: H / 2, alive: true, inv: 0, power: 1, earned: 1, bombs: 1, lives: 1, fireT: 0, dead: 0 };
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
    for (const k in this.cheats) if (this.cheats[k]) this.used[k] = true;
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
    this.enemies = []; this.bullets = []; this.shots = []; this.pickups = [];
    this.fx = this.fx || []; this.pops = this.pops || [];
    this.boss = null;
    this.state = "play";
    this.stageScore = this.score;
    this.stageCheat = this.anyCheat();
    const p = this.player;
    p.x = 90; p.y = H / 2; p.alive = true; p.inv = 1.2; p.bombs = 1; p.dead = 0;
    p.lives = this.cheats.lives ? 99 : 1;
    if (index === 0 || !this.keepPower) p.earned = 1;
    p.power = this.cheats.power ? 4 : p.earned;
    this.keepPower = false;
    this.emit("stageStart", { index: index });
  };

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
      bullet: o.bullet || this.st.bullet || "coral", kind: o.kind || this.st.kind || "dot", ringing: 0, phase: Math.random() * 6
    };
    e.y0 = e.y;
    this.enemies.push(e);
    return e;
  };

  R.spawnBoss = function () {
    this.boss = { x: this.W + 160, y: H / 2, hp: T.BOSS_HP, max: T.BOSS_HP, phase: 1, t: 0, rot: 0, shieldT: 0,
      fa: 0, fb: 0, fc: 0, flash: 0, dying: 0, gapY: H / 2 };
    this.bossStart = this.runTime;
    this.emit("bossPhase", { phase: 1 });
  };

  R.addBullet = function (x, y, a, speed, col, kind, r) {
    if (this.cheats.dnd && !this.demo) return;
    this.bullets.push({ x: x, y: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: r || (kind === "face" ? 5 : 3.6),
      col: col, kind: kind || "dot" });
  };

  R.aimAt = function (x, y) { return Math.atan2(this.player.y - y, this.player.x - x); };

  // Fire patterns. f = { p, n, spread, speed, rot, r }
  R.pattern = function (x, y, f, src) {
    const col = f.col || src.bullet, kind = f.kind || src.kind;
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
      if (this.clearT > 3.4) this.start(this.stage + 1);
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
    const W = this.W;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i], m = e.move;
      e.t += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.ringing > 0) e.ringing -= dt;
      if (m.k === "line") {
        e.x += m.vx * dt;
        e.y = e.y0 + (m.amp || 0) * Math.sin((m.freq || 0) * e.t + (m.ph || 0)) + (m.vy || 0) * e.t;
      } else if (m.k === "stop") {
        const tx = W * m.toX;
        if (!e.leaving) {
          e.x += (tx - e.x) * Math.min(1, dt * 2.2);
          if (m.bob) e.y = e.y0 + Math.sin(e.t * 1.3 + e.phase) * m.bob;
          if (e.t > (m.hold || 6)) e.leaving = true;
        } else {
          const ex = m.exit || { vx: -90, vy: 0 };
          e.x += ex.vx * dt; e.y += ex.vy * dt;
        }
      } else if (m.k === "dive") {
        e.x += m.vx * dt;
        const dy = this.player.y - e.y;
        e.y += Math.max(-m.track, Math.min(m.track, dy)) * dt;
      }
      // Fire while on screen.
      const f = e.fire;
      if (f && e.t >= (f.delay || 0) && e.x < W - 8 && e.x > 30 && e.y > -10 && e.y < H + 10 && !e.leavingQuiet) {
        if (e.d.rings && !e.rang) { e.rang = true; e.ringing = 0.8; this.emit("ring", {}); }
        e.fireT -= dt;
        if (e.fireT <= 0) {
          e.fireT = f.every || 1.5;
          this.pattern(e.x, e.y, f, e);
          if (e.type === "flip") e.open = 0.5;
        }
      }
      if (e.open > 0) e.open -= dt;
      if (e.x < -70 || e.x > W + 260 || e.y < -120 || e.y > H + 120) this.enemies.splice(i, 1);
    }
  };

  R.updateBoss = function (dt, realDt) {
    const b = this.boss, W = this.W;
    b.t += dt;
    if (b.flash > 0) b.flash -= realDt;
    const tx = W - 130;
    b.x += (tx - b.x) * Math.min(1, dt * 0.9);
    b.y = H / 2 + Math.sin(b.t * 0.55) * 55;
    b.dial = (b.dial || 0) + dt * (b.phase === 3 ? 1.6 : 0.8);
    if (this.state !== "play" || b.t < 3) return;
    const src = { bullet: b.phase === 2 ? "sunny" : "magenta", kind: "dot", rot: b.rot, gapY: b.gapY };
    const dx = b.x - 40, dy = b.y;
    if (b.phase === 1) {
      b.fa -= dt; b.fb -= dt;
      if (b.fa <= 0) { b.fa = 0.13; this.pattern(dx, dy, { p: "spiral", n: 3, speed: 115, rot: 0.24 }, src); b.rot = src.rot; }
      if (b.fb <= 0) { b.fb = 1.5; this.pattern(dx, dy, { p: "aimed", n: 5, spread: 0.2, speed: 175, col: "coral" }, src); this.emit("ring", {}); }
      if (b.hp <= b.max * T.BOSS_PHASE2) { b.phase = 2; b.shieldT = T.SHIELD_SECS; b.fa = 1; b.fb = 2; this.emit("bossPhase", { phase: 2 }); }
    } else if (b.phase === 2) {
      b.shieldT -= dt;
      b.gapY = H / 2 + Math.sin(b.t * 0.7) * 110;
      src.gapY = b.gapY;
      b.fa -= dt; b.fb -= dt;
      if (b.fa <= 0) { b.fa = 0.55; this.pattern(b.x - 100, 0, { p: "wall", speed: 120, gap: 84, step: 15 }, src); }
      if (b.fb <= 0) { b.fb = 2.4; this.pattern(dx, dy, { p: "ring", n: 10, speed: 90, rot: 0.3, col: "magenta" }, src); b.rot = src.rot; }
      if (b.shieldT <= 0) { b.phase = 3; b.fa = 0.5; b.fb = 1; b.fc = 2; this.emit("bossPhase", { phase: 3 }); }
    } else {
      b.fa -= dt; b.fb -= dt; b.fc -= dt;
      if (b.fa <= 0) {
        b.fa = 0.1;
        const dir = Math.sin(b.t * 0.5) > 0 ? 0.21 : -0.21;
        this.pattern(dx, dy, { p: "spiral", n: 4, speed: 130, rot: dir }, src); b.rot = src.rot;
      }
      if (b.fb <= 0) { b.fb = 1.1; this.pattern(dx, dy, { p: "aimed", n: 7, spread: 0.13, speed: 190, col: "coral" }, src); }
      if (b.fc <= 0) { b.fc = 3; this.pattern(dx, dy, { p: "ring", n: 24, speed: 100, rot: 0.13, col: "sunny" }, src); this.emit("ring", {}); }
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
          this.pop(k.x, k.y - 14, "+1 BAR", COL.ship);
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
        if (e.d.hidden && e.t < (e.fire ? e.fire.delay - 0.4 : 0)) continue;
        const rr = this.hitRadius(e) + s.r;
        if ((e.x - s.x) * (e.x - s.x) + (e.y - s.y) * (e.y - s.y) < rr * rr) {
          this.damage(e, s.dmg, j); hit = true; break;
        }
      }
      if (!hit && b && this.state === "play" && b.t > 2) {
        const br = (this.cheats.bighead ? 100 : 66) + s.r, cx = b.x - 20;
        if ((cx - s.x) * (cx - s.x) + (b.y - s.y) * (b.y - s.y) < br * br) {
          hit = true;
          if (b.phase !== 2) { b.hp -= s.dmg; b.flash = 0.05; if (b.hp <= 0) this.killBoss(); }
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
      if (e.d.hidden && e.t < (e.fire ? e.fire.delay - 0.4 : 0)) continue;
      const ax = rx + e.r * 0.8, ay = ry + e.r * 0.8, dx = (e.x - p.x) / ax, dy = (e.y - p.y) / ay;
      if (dx * dx + dy * dy < 1) { this.hitPlayer(); return; }
    }
    if (b && Math.abs(p.x - b.x) < 105 * 0.95 && Math.abs(p.y - b.y) < 80 * 0.9) this.hitPlayer();
  };

  R.damage = function (e, dmg, index) {
    e.hp -= dmg; e.flash = 0.06;
    if (e.hp > 0) return;
    this.enemies.splice(index, 1);
    this.score += e.d.pts;
    this.pop(e.x, e.y - e.r - 6, String(e.d.pts), COL.white);
    this.explode(e.x, e.y, COL[e.d.col], e.r > 20 ? 18 : 10);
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
    this.fx.push({ k: "wave", x: p.x, y: p.y, t: 0, life: 0.7, col: COL.sunny });
    for (let j = this.enemies.length - 1; j >= 0; j--) {
      const e = this.enemies[j];
      if (e.x < this.W + 10) this.damage(e, T.BOMB_DMG, j);
    }
    if (this.boss && this.boss.phase !== 2 && this.boss.t > 2) {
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
    if (on) this.used[id] = true;
    const p = this.player;
    if (id === "lives") p.lives = on ? 99 : Math.min(p.lives, 1) || 1;
    if (id === "power") p.power = on ? 4 : p.earned;
    if (id === "dnd" && on) {
      const self = this;
      this.bullets.forEach(function (o) { self.fx.push({ k: "poof", x: o.x, y: o.y, t: 0, life: 0.35, col: COL[o.col] }); });
      this.bullets.length = 0;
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

  // scale = canvas pixels per world unit.
  CD.render = function (ctx, run, scale) {
    const W = run.W;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    let sx = 0, sy = 0;
    if (run.shake > 0) { sx = rnd(-1, 1) * run.shake; sy = rnd(-1, 1) * run.shake; }
    ctx.setTransform(scale, 0, 0, scale, sx * scale, sy * scale);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    drawBackdrop(ctx, run, W);
    drawPickups(ctx, run);
    drawEnemies(ctx, run);
    if (run.boss) drawBoss(ctx, run);
    drawShots(ctx, run);
    drawPlayer(ctx, run);
    drawBullets(ctx, run);
    drawFx(ctx, run);
    if (run.boss && run.state === "play") {
      const b = run.boss, w = W * 0.5, x0 = W * 0.25;
      ctx.beginPath(); ctx.moveTo(x0, 10); ctx.lineTo(x0 + w * Math.max(0, b.hp / b.max), 10);
      CD.glow(ctx, b.phase === 2 ? COL.sunny : COL.magenta, 3);
    }
    ctx.globalAlpha = 1;
  };

  function drawBackdrop(ctx, run, W) {
    // Stars
    ctx.fillStyle = COL.white;
    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      const x = ((s.x * (W + 40) - run.scroll * s.z * 1.6) % (W + 40) + (W + 40)) % (W + 40) - 20;
      ctx.globalAlpha = 0.25 + s.z * 0.5;
      ctx.fillRect(x, s.y, 1.2 * s.z + 0.4, 1.2 * s.z + 0.4);
    }
    // Perspective floor grid
    const hz = 268, vx = W / 2;
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = COL.grid; ctx.lineWidth = 1;
    ctx.beginPath();
    const off = (run.scroll * 0.9) % 40;
    for (let k = -14; k <= 14; k++) {
      const bx = vx + (k * 40 - off) * 3.2;
      ctx.moveTo(vx + (k * 40 - off) * 0.4, hz); ctx.lineTo(bx, H);
    }
    for (let k = 0; k < 7; k++) {
      const f = ((k + (run.scroll * 0.02) % 1) / 7), y = hz + (H - hz) * f * f;
      ctx.moveTo(0, y); ctx.lineTo(W, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.moveTo(0, hz); ctx.lineTo(W, hz); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawPlayer(ctx, run) {
    const p = run.player;
    if (run.demo || !p.alive) return;
    if (p.inv > 0 && Math.floor(run.time * 14) % 2 === 0) return;
    const sc = run.cheats.tiny ? T.TINY : 1, r = T.SHIP_R * sc;
    ctx.beginPath();
    CD.shapePath(ctx, "ship", p.x, p.y, r, r);
    CD.glow(ctx, COL.ship, 1.6);
    // Engine flicker
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.75, p.y); ctx.lineTo(p.x - r * (1.2 + Math.random() * 0.5), p.y);
    CD.glow(ctx, COL.sunny, 1.4);
    if (run.cheats.god) {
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
    ctx.beginPath();
    for (let i = 0; i < s.length; i++) {
      const o = s[i];
      if (o.r > 4) { CD.circlePath(ctx, o.x, o.y, o.r); continue; }
      const len = 9 / T.SHOT_SPEED;
      ctx.moveTo(o.x - o.vx * len, o.y - o.vy * len); ctx.lineTo(o.x, o.y);
    }
    CD.glow(ctx, COL.shot, 2);
  }

  function drawBullets(ctx, run) {
    const bs = run.bullets;
    if (!bs.length) return;
    const groups = {};
    for (let i = 0; i < bs.length; i++) (groups[bs[i].col] || (groups[bs[i].col] = [])).push(bs[i]);
    for (const c in groups) {
      const g = groups[c];
      ctx.beginPath();
      for (let i = 0; i < g.length; i++) {
        const o = g[i];
        CD.circlePath(ctx, o.x, o.y, o.r);
        if (o.kind === "face") {
          ctx.moveTo(o.x - o.r * 0.45, o.y + o.r * 0.2); ctx.lineTo(o.x + o.r * 0.45, o.y + o.r * 0.2);
          ctx.moveTo(o.x - o.r * 0.35, o.y - o.r * 0.3); ctx.lineTo(o.x - o.r * 0.35, o.y - o.r * 0.1);
          ctx.moveTo(o.x + o.r * 0.35, o.y - o.r * 0.3); ctx.lineTo(o.x + o.r * 0.35, o.y - o.r * 0.1);
        }
      }
      CD.glow(ctx, COL[c], 1.5);
      ctx.fillStyle = "#FFFFFF"; ctx.globalAlpha = 0.85;
      for (let i = 0; i < g.length; i++) { if (g[i].kind !== "face") ctx.fillRect(g[i].x - 0.8, g[i].y - 0.8, 1.6, 1.6); }
      ctx.globalAlpha = 1;
    }
  }

  function drawEnemies(ctx, run) {
    const big = run.cheats.bighead && !run.demo;
    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i], d = e.d, col = e.flash > 0 ? COL.white : COL[d.col];
      const hiddenNow = d.hidden && e.t < (e.fire ? e.fire.delay - 0.4 : 0);
      ctx.beginPath();
      if (hiddenNow) {
        ctx.setLineDash([3, 5]);
        CD.shapePath(ctx, "handset", e.x, e.y, e.r, e.r);
        ctx.globalAlpha = 0.35; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
        ctx.beginPath(); CD.textPath(ctx, "?", e.x, e.y - e.r - 8, 9, "center");
        ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
        continue;
      }
      const shake = e.ringing > 0 ? Math.sin(run.time * 70) * 2 : 0;
      const x = e.x + shake;
      if (d.shape === "at") {
        CD.circlePath(ctx, x, e.y, e.r);
        CD.textPath(ctx, "@", x, e.y, e.r * 1.1, "center");
      } else if (d.shape === "flip") {
        CD.shapePath(ctx, e.open > 0 ? "flipOpen" : "flip", x, e.y, e.r, e.r);
      } else {
        CD.shapePath(ctx, d.shape, x, e.y, e.r, e.r);
      }
      if (d.shape === "typing") {
        const k = Math.floor(run.time * 4 + e.phase) % 4;
        for (let j = 0; j < 3; j++) if (j < k) CD.circlePath(ctx, x - e.r * 0.5 + j * e.r * 0.5, e.y - e.r * 0.05, 1.6);
      }
      CD.glow(ctx, col, 1.5);
      if (e.ringing > 0 || (d.rings && e.fire && e.t >= e.fire.delay && Math.floor(run.time * 3) % 2 === 0)) {
        ctx.beginPath();
        ctx.arc(x, e.y, e.r * 1.35, -0.6, 0.6); ctx.moveTo(x + Math.cos(2.54) * e.r * 1.35, e.y + Math.sin(2.54) * e.r * 1.35);
        ctx.arc(x, e.y, e.r * 1.35, 2.54, 3.74);
        CD.glow(ctx, COL.sunny, 1);
      }
      if (e.label) {
        const size = d.shape === "bubble" ? Math.min(e.r * 0.55, (e.r * 1.8) / Math.max(1, e.label.length * 0.92)) : 7;
        ctx.beginPath();
        if (d.shape === "bubble") CD.textPath(ctx, e.label, x, e.y - e.r * 0.08, Math.max(4.5, size), "center");
        else CD.textPath(ctx, e.label, x, e.y + e.r + 9, 7, "center");
        CD.glow(ctx, COL.white, 0.9);
      }
      if (big) {
        ctx.beginPath();
        CD.headPath(ctx, x - e.r * 0.2, e.y - e.r * 1.25, e.r * T.BIGHEAD * 0.75);
        CD.glow(ctx, COL.sunny, 1.4);
      }
    }
  }

  function drawBoss(ctx, run) {
    const b = run.boss, x = b.x, y = b.y, col = b.flash > 0 ? COL.white : COL.magenta;
    ctx.beginPath();
    CD.shapePath(ctx, "hull", x, y, 105, 80);
    CD.glow(ctx, col, 2);
    // The rotary dial
    const dx = x - 20;
    ctx.beginPath();
    CD.circlePath(ctx, dx, y, 50); CD.circlePath(ctx, dx, y, 17);
    for (let i = 0; i < 10; i++) {
      const a = b.dial + (i / 10) * Math.PI * 1.7;
      CD.circlePath(ctx, dx + Math.cos(a) * 34, y + Math.sin(a) * 34, 7);
    }
    CD.glow(ctx, b.phase === 3 ? COL.coral : COL.cyan, 1.6);
    ctx.beginPath();
    CD.textPath(ctx, CD.TEXT.labels.boss, x, y - 66, 7.5, "center");
    CD.glow(ctx, COL.white, 1);
    if (b.phase === 2 && run.state === "play") {
      ctx.beginPath(); ctx.setLineDash([8, 6]);
      ctx.ellipse(x - 10, y, 150, 115, 0, 0, Math.PI * 2);
      CD.glow(ctx, COL.sunny, 1.6); ctx.setLineDash([]);
      const lines = CD.TEXT.labels.shield, show = Math.floor(b.t * 0.8) % 2 === 0 ? [lines[0]] : [lines[1], lines[2]];
      ctx.beginPath();
      show.forEach(function (l, i) { CD.textPath(ctx, l, x - 10, y + 96 + i * 12 - (show.length - 1) * 6, 8, "center"); });
      CD.glow(ctx, COL.sunny, 1.1);
    }
    if (run.cheats.bighead && !run.demo) {
      ctx.beginPath();
      CD.headPath(ctx, x - 10, y - 120, 70);
      CD.glow(ctx, COL.sunny, 2);
    }
  }

  function drawPickups(ctx, run) {
    for (let i = 0; i < run.pickups.length; i++) {
      const k = run.pickups[i];
      ctx.beginPath();
      CD.circlePath(ctx, k.x, k.y, 11 + Math.sin(k.t * 6) * 1.5);
      CD.shapePath(ctx, "signal", k.x, k.y, 7, 7);
      CD.glow(ctx, COL.ship, 1.4);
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
      ctx.strokeStyle = f.col; ctx.lineWidth = f.k === "wave" ? 4 : 1.5; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < run.pops.length; i++) {
      const p = run.pops[i];
      ctx.globalAlpha = Math.max(0, 1 - p.t / 1.1);
      ctx.beginPath(); CD.textPath(ctx, p.text, p.x, p.y, 7, "center");
      ctx.strokeStyle = p.col; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
})();
