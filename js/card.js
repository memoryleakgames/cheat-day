/* Cheat Day – canvas pictures: the 1080x1080 share card, and the link preview (1200x630) / home card (1200x675)
   drawn by social/card.html. Both frame a real game frame (a demo run of the boss fight) in the studio look. */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});
  const C = { paper: "#FAF7F0", beige: "#EFE7D3", ink: "#1E2328", slate: "#4C5966", coral: "#FF6B57", sunny: "#FFC845",
    slime: "#22AA3A", glow: "#80FF84", k: "#000000" };

  CD.fontsReady = function () {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(["800 40px Rubik", "700 40px Rubik", "500 40px Rubik"].map(function (f) { return document.fonts.load(f); }))
      .catch(function () { /* system fonts */ });
  };

  function box(ctx, l, t, w, h, fill, shadow, line) {
    line = line || 6;
    if (shadow) { ctx.fillStyle = C.k; ctx.fillRect(l + shadow, t + shadow, w, h); }
    ctx.fillStyle = C.k; ctx.fillRect(l, t, w, h);
    ctx.fillStyle = fill; ctx.fillRect(l + line, t + line, w - 2 * line, h - 2 * line);
  }
  function text(ctx, s, x, y, font, col, align) {
    ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(s, x, y);
  }
  function wrap(ctx, s, w) {
    const words = String(s).split(" "), lines = [];
    let line = "";
    words.forEach(function (word) {
      const t = line ? line + " " + word : word;
      if (ctx.measureText(t).width > w && line) { lines.push(line); line = word; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  }

  // A game frame: a demo run of the boss fight, a few seconds in, with the ship drawn.
  CD.sceneCanvas = function (w, h, secs) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const run = new CD.Run({ demo: true });
    run.W = w / (h / CD.TUNING.H);
    run.start(3);
    run.boss = null; run.events = [[0, function (r) { r.spawnBoss(); }]]; run.evI = 0;
    for (let t = 0; t < (secs || 9); t += 1 / 30) run.update(1 / 30, {});
    if (run.boss) { run.boss.phase = 3; for (let t = 0; t < 1.6; t += 1 / 30) run.update(1 / 30, {}); }
    run.demo = false; run.player.alive = true; run.player.inv = 0;
    run.player.x = run.W * 0.14; run.player.y = CD.TUNING.H * 0.3;
    run.shots = [];
    for (let i = 0; i < 6; i++) run.shots.push({ x: run.player.x + 30 + i * 46, y: run.player.y, vx: 640, vy: 0, r: 2.6 });
    CD.render(cv.getContext("2d"), run, h / CD.TUNING.H);
    // Scanlines, as on screen (neon look only).
    const ctx = cv.getContext("2d");
    if (CD.FLAT) return cv;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    const step = Math.max(3, Math.round(h / 200));
    for (let y = 0; y < h; y += step) ctx.fillRect(0, y + step - 1, w, 1);
    return cv;
  };

  function cheatsButton(ctx, cx, y, size) {
    ctx.font = "800 " + size + "px Rubik, sans-serif";
    const w = ctx.measureText("Cheats").width + size * 1.4, h = size * 1.9;
    box(ctx, cx - w / 2, y, w, h, C.sunny, size * 0.28, Math.max(3, size * 0.15));
    text(ctx, "Cheats", cx, y + h * 0.68, "800 " + size + "px Rubik, sans-serif", C.ink, "center");
    return h;
  }

  // info: { won, kicker, line, score, emoji, stats: [[label, value]], fine }
  CD.drawShare = function (cv, info) {
    const ctx = cv.getContext("2d"), W = 1080, H = 1080;
    cv.width = W; cv.height = H;
    ctx.fillStyle = CD.FLAT ? C.slate : "#05060A"; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(CD.sceneCanvas(W, 470, 8), 0, 0);
    cheatsButton(ctx, W / 2, 30, 34);
    box(ctx, 60, 430, 960, 590, C.paper, 14);
    text(ctx, "Cheat Day", 110, 530, "800 76px Rubik, sans-serif", C.ink);
    text(ctx, info.kicker, 110, 588, "700 34px Rubik, sans-serif", C.slate);
    ctx.font = "800 46px Rubik, sans-serif";
    wrap(ctx, info.line, 860).slice(0, 2).forEach(function (l, i) { text(ctx, l, 110, 660 + i * 54, "800 46px Rubik, sans-serif", C.ink); });
    const sy = info.line.length > 30 ? 790 : 740;
    text(ctx, info.score, 110, sy, "800 72px Rubik, sans-serif", C.ink);
    ctx.font = "800 72px Rubik, sans-serif";
    const sw = ctx.measureText(info.score).width;
    text(ctx, "*", 116 + sw, sy - 28, "800 48px Rubik, sans-serif", C.coral);
    const cy = sy + 36;
    info.stats.forEach(function (s, i) {
      const x = 110 + i * 200;
      box(ctx, x, cy, 184, 104, i === 0 ? C.sunny : C.beige, 0, 5);
      text(ctx, s[1], x + 92, cy + 54, "800 38px Rubik, sans-serif", C.ink, "center");
      text(ctx, s[0], x + 92, cy + 86, "500 22px Rubik, sans-serif", C.slate, "center");
    });
    if (info.emoji) text(ctx, info.emoji, 970, cy + 70, "44px sans-serif", C.ink, "right");
    else text(ctx, "No cheats", 970, cy + 66, "800 30px Rubik, sans-serif", C.ink, "right");
    text(ctx, info.fine, 110, 1000 - 20, "500 24px Rubik, sans-serif", C.slate);
    text(ctx, "memoryleakgames.com/cheat-day", 970, 1000 - 20, "700 24px Rubik, sans-serif", C.ink, "right");
  };

  // The link preview (1200x630) and the home page card (1200x675, title kept in the middle for cropping).
  CD.drawPreview = function (cv, w, h, centred) {
    const ctx = cv.getContext("2d");
    cv.width = w; cv.height = h;
    ctx.drawImage(CD.sceneCanvas(w, h, 9), 0, 0);
    cheatsButton(ctx, w / 2, 26, 40);
    const bw = centred ? 660 : 620, bh = 236, bx = centred ? (w - bw) / 2 : 60, by = h - bh - 56;
    box(ctx, bx, by, bw, bh, C.paper, 12);
    text(ctx, "Cheat Day", bx + 34, by + 96, "800 80px Rubik, sans-serif", C.ink);
    ctx.font = "500 28px Rubik, sans-serif";
    wrap(ctx, "The impossible shooter you never beat as a kid. Today you're allowed.", bw - 68).forEach(function (l, i) {
      text(ctx, l, bx + 34, by + 148 + i * 36, "500 28px Rubik, sans-serif", C.ink);
    });
  };
})();
