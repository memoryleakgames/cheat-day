/* Cheat Day – the flat look (the default since 5 Dec 2026; ?neon in the address brings back the old neon look). Muted plan-view floor that scrolls slowly;
   opaque flat-icon sprites with a thin dark outline; bullets styled to whatever fired them.
   Each stage turns its aliens into objects from that setting (same behaviours), see CD.FLAT_MAP:
   the commute: traffic cones, a bus, e-scooters (burst, then the battery dies);
   the office: sticky notes, filing cabinet, stapler (jams), printer (prints sheets), office chair;
   wedding season: place cards, bouquet (circles back), champagne flutes (pairs; one goes flat), wedding cake guarding
   its slices, the best man's microphone; the boss: the house itself.
   Added 9 Dec 2026 (each its own behavior): pigeons, umbrella (commute); laptop on a call, water cooler (office);
   photographer drone, DJ speaker (wedding). The bosses (the house and the alternate, the minivan) and their minions
   are painted WebP images in images/boss/ (from Gemini references), with code-drawn stand-ins until they load. */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});
  CD.FLAT = !/[?&]neon\b/.test(location.search);

  const INK = "#1E2328";
  const F = CD.FLATCOL = {
    ink: INK, white: "#FBFAF6", paper: "#F4F1EA", sunny: "#FFC845", sunnyD: "#E0A22C", coral: "#FF6B57", coralD: "#D9493A",
    sky: "#3DA5F4", skyD: "#2478C2", grape: "#7A5CFF", grapeD: "#5A3FD6", glow: "#80FF84", steel: "#59626C", steelL: "#9AA4AE",
    pink: "#FF9F8F", leaf: "#3FB65A", leafD: "#2C8C43", pigeon: "#8E98A2", pigeonD: "#6B7580", screen: "#2C343D"
  };

  // Which flat object each alien type becomes, stage by stage (old faces turn into the new setting's objects).
  // Types that aren't listed keep their own id (the new 9 Dec 2026 objects each belong to one stage).
  CD.FLAT_MAP = {
    commute: { grunt: "cone", badback: "bus", burnout: "scooter" },
    office: { grunt: "sticky", badback: "cabinet", burnout: "stapler", replyall: "printer", copy: "sheet", circleback: "chair" },
    wedding: { grunt: "placecard", circleback: "bouquet", plusone: "flute", helicopter: "cake", kid: "slice", bestman: "mic" },
    boss: { mortgage: "house" }
  };
  // The order the field guide lists them in.
  CD.FLAT_IDS = ["cone", "bus", "scooter", "pigeon", "umbrella", "sticky", "printer", "chair", "stapler", "cabinet",
    "laptop", "cooler", "flute", "cake", "placecard", "mic", "bouquet", "drone", "speaker", "house", "minivan"];

  // ---- The bosses are painted images (Gemini references, cut out and saved as WebP in images/boss/), drawn with
  // code-drawn moving parts on top. Each boss's frames load when needed (CD.loadBossArt); until then, and in
  // the field guide before they've loaded, the code-drawn fallbacks below stand in. ----
  const ART = {
    house: { frames: ["house-0", "house-1", "house-2", "house-3", "house-hold"], w: 546, h: 452, ax: 0.4386, ay: 0.9867, extra: ["mailbox", "mower"] },
    minivan: { frames: ["van-0", "van-1", "van-2", "van-3"], w: 557, h: 435, ax: 0.4551, ay: 0.9862, extra: ["carseat"] }
  };
  const IMG = {};
  CD.loadBossArt = function (kind, done) {
    const a = ART[kind];
    if (!a) return;
    if (!a.loading) {
      a.loading = true; a.waiting = [];
      const names = a.frames.concat(a.extra);
      let left = names.length;
      names.forEach(function (n) {
        const im = new Image();
        im.onload = im.onerror = function () { if (--left === 0) { a.ready = true; a.waiting.forEach(function (f) { f(); }); } };
        im.src = "images/boss/" + n + ".webp"; IMG[n] = im;
      });
    }
    if (done && !a.ready) a.waiting.push(done);
  };
  CD.bossArtReady = function (kind) { return !!(ART[kind] && ART[kind].ready); };
  function img(n) { const im = IMG[n]; return im && im.complete && im.naturalWidth ? im : null; }
  // Draw a boss frame: (0,0) is the boss's centre, width in world units across the whole frame.
  // A hit flashes a painted image brighter (drawn again on top, added light) instead of fading it out.
  function flashDraw(ctx, im, x, y, w, h, flash) {
    ctx.drawImage(im, x, y, w, h);
    if (!flash) return;
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.4; ctx.drawImage(im, x, y, w, h); ctx.restore();
  }
  function bossFrame(ctx, kind, frame, width, lift, flash) {
    const a = ART[kind], im = img(a.frames[frame] || a.frames[0]);
    if (!im) return false;
    const w = width, h = w * a.h / a.w;
    flashDraw(ctx, im, -w * a.ax, lift - h * a.ay, w, h, flash);
    return true;
  }
  function partImage(ctx, n, width, cx, by, flash) {   // by: where the bottom sits
    const im = img(n);
    if (!im) return false;
    const w = width, h = w * im.naturalHeight / im.naturalWidth;
    flashDraw(ctx, im, cx - w / 2, by - h, w, h, flash);
    return true;
  }
  CD.flatId = function (stage, type) {
    if (!type) return type;
    const m = CD.FLAT_MAP[stage];
    return (m && m[type]) || type;
  };

  function rr(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  // Fill the current path, then outline it in ink.
  function paint(ctx, fill, lw) {
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke();
  }
  function shape(ctx, fill, lw, draw) { ctx.beginPath(); draw(); paint(ctx, fill, lw); }

  // ---- Sprites: drawn around (0,0) at radius r, upright ----
  const S = {
    sticky: function (ctx, r, o, lw) {
      ctx.rotate(-0.1 + Math.sin(o.t * 2) * 0.05);
      const s = r * 0.8;
      shape(ctx, F.sunny, lw, function () { ctx.moveTo(-s, -s); ctx.lineTo(s, -s); ctx.lineTo(s, s * 0.45); ctx.lineTo(s * 0.45, s); ctx.lineTo(-s, s); ctx.closePath(); });
      shape(ctx, F.sunnyD, lw, function () { ctx.moveTo(s, s * 0.45); ctx.lineTo(s * 0.45, s * 0.45); ctx.lineTo(s * 0.45, s); ctx.closePath(); });
      ctx.beginPath(); ctx.moveTo(-s * 0.6, -s * 0.4); ctx.lineTo(s * 0.5, -s * 0.4); ctx.moveTo(-s * 0.6, 0); ctx.lineTo(s * 0.3, 0);
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.8; ctx.stroke();
    },
    stapler: function (ctx, r, o, lw) {
      const w = r * 1.1, open = o.open ? 0.32 : (o.resting ? -0.04 : 0.05);
      shape(ctx, F.steel, lw, function () { rr(ctx, -w, r * 0.25, w * 2, r * 0.32, r * 0.12); });
      ctx.save(); ctx.translate(w * 0.8, r * 0.22); ctx.rotate(open);
      shape(ctx, o.resting ? F.coralD : F.coral, lw, function () {
        ctx.moveTo(0, 0); ctx.lineTo(-w * 1.85, 0); ctx.quadraticCurveTo(-w * 1.95, -r * 0.42, -w * 1.5, -r * 0.48); ctx.lineTo(-w * 0.1, -r * 0.42); ctx.quadraticCurveTo(w * 0.25, -r * 0.3, 0, 0); ctx.closePath();
      });
      ctx.restore();
      shape(ctx, F.steelL, lw, function () { ctx.arc(w * 0.8, r * 0.3, r * 0.13, 0, Math.PI * 2); });
      if (o.resting) { // jammed: a bent staple sticking out
        ctx.beginPath(); ctx.moveTo(-w * 1.0, r * 0.12); ctx.lineTo(-w * 1.25, -r * 0.15); ctx.lineTo(-w * 1.05, -r * 0.3);
        ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      }
    },
    printer: function (ctx, r, o, lw) {
      const w = r * 0.95;
      shape(ctx, F.white, lw, function () { ctx.rect(-w * 0.62, -r * 0.95, w * 1.24, r * 0.5); }); // paper in the tray
      shape(ctx, F.paper, lw, function () { rr(ctx, -w, -r * 0.55, w * 2, r * 0.95, r * 0.12); });
      shape(ctx, F.grape, lw, function () { rr(ctx, -w, -r * 0.55, w * 2, r * 0.28, r * 0.1); });
      shape(ctx, F.steel, lw, function () { ctx.rect(-w * 0.7, r * 0.12, w * 1.4, r * 0.1); });
      shape(ctx, F.white, lw, function () { ctx.rect(-w * 0.55, r * 0.2, w * 1.1, r * (o.open ? 0.62 : 0.38)); }); // sheet coming out
      shape(ctx, F.glow, lw * 0.7, function () { ctx.arc(w * 0.72, -r * 0.08, r * 0.09, 0, Math.PI * 2); });
    },
    sheet: function (ctx, r, o, lw) {
      ctx.rotate(o.t * 3);
      const w = r * 0.7, h = r * 0.9;
      shape(ctx, F.white, lw, function () { ctx.moveTo(-w, -h); ctx.lineTo(w * 0.4, -h); ctx.lineTo(w, -h * 0.5); ctx.lineTo(w, h); ctx.lineTo(-w, h); ctx.closePath(); });
      ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(-w * 0.6, -h * 0.2 + i * h * 0.4); ctx.lineTo(w * 0.6, -h * 0.2 + i * h * 0.4); }
      ctx.strokeStyle = F.steelL; ctx.lineWidth = lw * 0.8; ctx.stroke();
    },
    chair: function (ctx, r, o, lw) {
      ctx.rotate(Math.sin(o.t * 6) * 0.08);
      // Star base and castors
      ctx.beginPath(); ctx.moveTo(-r * 0.75, r * 0.85); ctx.lineTo(0, r * 0.6); ctx.lineTo(r * 0.75, r * 0.85); ctx.moveTo(0, r * 0.6); ctx.lineTo(0, r * 0.2);
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 2.2; ctx.stroke(); ctx.strokeStyle = F.steel; ctx.lineWidth = lw; ctx.stroke();
      [-0.75, 0.75].forEach(function (k) { shape(ctx, F.steelL, lw, function () { ctx.arc(k * r, r * 0.88, r * 0.12, 0, Math.PI * 2); }); });
      shape(ctx, F.skyD, lw, function () { rr(ctx, r * 0.15, -r * 0.95, r * 0.42, r * 1.05, r * 0.15); }); // backrest
      shape(ctx, F.sky, lw, function () { rr(ctx, -r * 0.7, -r * 0.02, r * 1.3, r * 0.3, r * 0.12); }); // seat
    },
    cabinet: function (ctx, r, o, lw) {
      const w = r * 0.62, h = r * 0.95;
      shape(ctx, F.grape, lw, function () { rr(ctx, -w, -h, w * 2, h * 2, r * 0.06); });
      for (let i = 0; i < 3; i++) {
        const y = -h + h * 0.12 + i * h * 0.62, dx = i === 1 ? -r * 0.12 : 0; // the middle drawer sticks out
        shape(ctx, i === 1 ? F.grapeD : F.grape, lw, function () { ctx.rect(-w * 0.82 + dx, y, w * 1.64, h * 0.5); });
        shape(ctx, F.steelL, lw * 0.8, function () { ctx.rect(-w * 0.28 + dx, y + h * 0.18, w * 0.56, h * 0.12); });
      }
    },

    // ---- The commute ----
    cone: function (ctx, r, o, lw) {
      ctx.rotate(Math.sin(o.t * 3) * 0.06);
      const hw = function (y) { return r * (0.12 + (y + 0.9) / 1.45 * 0.43); }; // half-width at height y (in r)
      const band = function (a, b) { return function () { ctx.moveTo(-hw(a), a * r); ctx.lineTo(hw(a), a * r); ctx.lineTo(hw(b), b * r); ctx.lineTo(-hw(b), b * r); ctx.closePath(); }; };
      shape(ctx, F.coralD, lw, function () { rr(ctx, -r * 0.85, r * 0.55, r * 1.7, r * 0.3, r * 0.06); });
      shape(ctx, F.coral, lw, band(-0.9, 0.55));
      shape(ctx, F.white, lw * 0.8, band(-0.42, -0.2));
      shape(ctx, F.white, lw * 0.8, band(0.05, 0.27));
    },
    bus: function (ctx, r, o, lw) {
      const w = r * 1.1, h = r * 0.62;
      ctx.translate(0, Math.sin(o.t * 5) * r * 0.02);
      shape(ctx, F.sunny, lw, function () { rr(ctx, -w, -h, w * 2, h * 1.65, r * 0.14); });
      shape(ctx, F.coral, lw * 0.8, function () { ctx.rect(-w, h * 0.12, w * 2, h * 0.2); });
      shape(ctx, F.sky, lw * 0.9, function () { rr(ctx, -w * 0.97, -h * 0.78, w * 0.3, h * 0.72, r * 0.06); }); // windscreen
      for (let i = 0; i < 4; i++) shape(ctx, F.sky, lw * 0.8, function () { ctx.rect(-w * 0.55 + i * w * 0.39, -h * 0.75, w * 0.3, h * 0.48); });
      shape(ctx, F.white, lw * 0.7, function () { ctx.rect(-w * 0.62, -h * 0.98, w * 0.5, h * 0.16); }); // destination sign
      [-0.58, 0.6].forEach(function (k) {
        shape(ctx, F.steel, lw, function () { ctx.arc(k * w, h * 0.66, r * 0.21, 0, Math.PI * 2); });
        shape(ctx, F.steelL, lw * 0.7, function () { ctx.arc(k * w, h * 0.66, r * 0.08, 0, Math.PI * 2); });
      });
    },
    scooter: function (ctx, r, o, lw) {
      ctx.rotate(o.resting ? 0.12 : -0.06);
      const bar = function (pts, w, col) {
        ctx.beginPath(); ctx.moveTo(pts[0] * r, pts[1] * r); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] * r, pts[i + 1] * r);
        ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = w + lw * 2; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
      };
      bar([-0.55, 0.6, -0.4, -0.75], r * 0.13, F.sky);            // stem
      bar([-0.62, -0.75, -0.18, -0.75], r * 0.11, F.steel);       // handlebar
      shape(ctx, F.sky, lw, function () { rr(ctx, -0.6 * r, 0.42 * r, 1.3 * r, 0.2 * r, 0.08 * r); }); // deck
      [-0.62, 0.68].forEach(function (k) { shape(ctx, F.steel, lw, function () { ctx.arc(k * r, 0.66 * r, 0.2 * r, 0, Math.PI * 2); }); });
      // Battery: full while it zooms, one red bar once it's flat.
      shape(ctx, F.white, lw * 0.8, function () { ctx.rect(-0.05 * r, 0.05 * r, 0.6 * r, 0.26 * r); });
      shape(ctx, F.ink, lw * 0.5, function () { ctx.rect(0.55 * r, 0.12 * r, 0.06 * r, 0.12 * r); });
      if (o.resting) shape(ctx, F.coral, lw * 0.5, function () { ctx.rect(0.0, 0.1 * r, 0.1 * r, 0.16 * r); });
      else for (let i = 0; i < 3; i++) shape(ctx, F.glow, lw * 0.5, function () { ctx.rect((0.0 + i * 0.17) * r, 0.1 * r, 0.13 * r, 0.16 * r); });
    },

    // ---- Wedding season ----
    placecard: function (ctx, r, o, lw) {
      ctx.rotate(Math.sin(o.t * 2.4) * 0.1);
      shape(ctx, F.paper, lw, function () { ctx.moveTo(-r * 0.85, -r * 0.62); ctx.lineTo(r * 0.85, -r * 0.62); ctx.lineTo(r * 0.95, -r * 0.42); ctx.lineTo(-r * 0.95, -r * 0.42); ctx.closePath(); });
      shape(ctx, F.white, lw, function () { ctx.moveTo(-r * 0.95, -r * 0.42); ctx.lineTo(r * 0.95, -r * 0.42); ctx.lineTo(r * 0.85, r * 0.6); ctx.lineTo(-r * 0.85, r * 0.6); ctx.closePath(); });
      ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.08); ctx.lineTo(r * 0.5, r * 0.08); ctx.moveTo(-r * 0.3, r * 0.32); ctx.lineTo(r * 0.3, r * 0.32);
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.8; ctx.stroke();
      shape(ctx, F.coral, lw * 0.7, function () { // a little heart
        const hx = 0, hy = -r * 0.2, s = r * 0.13;
        ctx.moveTo(hx, hy + s); ctx.bezierCurveTo(hx - s * 2, hy - s * 0.4, hx - s * 0.6, hy - s * 1.6, hx, hy - s * 0.5);
        ctx.bezierCurveTo(hx + s * 0.6, hy - s * 1.6, hx + s * 2, hy - s * 0.4, hx, hy + s);
      });
    },
    bouquet: function (ctx, r, o, lw) {
      ctx.rotate(-0.5 + Math.sin(o.t * 4) * 0.25);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(i * r * 0.12, -r * 0.1); ctx.lineTo(i * r * 0.2, r * 0.9); }
      ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = lw * 3; ctx.stroke(); ctx.strokeStyle = F.leaf; ctx.lineWidth = lw * 1.4; ctx.stroke();
      shape(ctx, F.leafD, lw, function () { ctx.ellipse(-r * 0.55, -r * 0.2, r * 0.32, r * 0.14, -0.6, 0, Math.PI * 2); });
      shape(ctx, F.leafD, lw, function () { ctx.ellipse(r * 0.55, -r * 0.2, r * 0.32, r * 0.14, 0.6, 0, Math.PI * 2); });
      const fl = [[-0.38, -0.45, F.coral], [0.38, -0.45, F.sunny], [0, -0.75, F.pink], [-0.15, -0.3, F.white], [0.2, -0.25, F.coral], [0, -0.48, F.grape]];
      fl.forEach(function (f) { shape(ctx, f[2], lw, function () { ctx.arc(f[0] * r, f[1] * r, r * 0.24, 0, Math.PI * 2); }); });
      shape(ctx, F.white, lw, function () { ctx.moveTo(-r * 0.3, r * 0.3); ctx.lineTo(r * 0.3, r * 0.3); ctx.lineTo(r * 0.2, r * 0.5); ctx.lineTo(-r * 0.2, r * 0.5); ctx.closePath(); }); // ribbon
    },
    flute: function (ctx, r, o, lw) {
      if (o.sad) ctx.rotate(-0.9); else ctx.rotate(Math.sin(o.t * 3) * 0.08);
      const lvl = o.sad ? 0.1 : -0.5;   // the sad one has gone flat
      shape(ctx, F.white, lw, function () { ctx.moveTo(-r * 0.36, -r * 0.95); ctx.lineTo(r * 0.36, -r * 0.95); ctx.lineTo(r * 0.2, r * 0.25); ctx.lineTo(-r * 0.2, r * 0.25); ctx.closePath(); });
      const hw = function (y) { return r * (0.36 - (y + 0.95) / 1.2 * 0.16); };
      shape(ctx, F.sunny, lw * 0.7, function () { ctx.moveTo(-hw(lvl), lvl * r); ctx.lineTo(hw(lvl), lvl * r); ctx.lineTo(r * 0.2, r * 0.25); ctx.lineTo(-r * 0.2, r * 0.25); ctx.closePath(); });
      if (!o.sad) for (let i = 0; i < 2; i++) shape(ctx, F.white, lw * 0.5, function () { ctx.arc((i ? 0.08 : -0.06) * r, (-0.1 - ((o.t * 0.6 + i * 0.5) % 0.35)) * r, r * 0.06, 0, Math.PI * 2); });
      ctx.beginPath(); ctx.moveTo(0, r * 0.25); ctx.lineTo(0, r * 0.8); ctx.strokeStyle = INK; ctx.lineWidth = lw * 2; ctx.stroke();
      shape(ctx, F.white, lw, function () { ctx.ellipse(0, r * 0.84, r * 0.36, r * 0.1, 0, 0, Math.PI * 2); });
    },
    cake: function (ctx, r, o, lw) {
      ctx.translate(0, Math.sin(o.t * 2) * r * 0.04);
      shape(ctx, F.steelL, lw, function () { ctx.ellipse(0, r * 0.82, r * 1.0, r * 0.14, 0, 0, Math.PI * 2); });
      const tiers = [[0.9, 0.38, 0.82], [0.64, 0.34, 0.44], [0.4, 0.3, 0.1]];
      tiers.forEach(function (t) {
        shape(ctx, F.white, lw, function () { ctx.rect(-t[0] * r, (t[2] - t[1]) * r, t[0] * 2 * r, t[1] * r); });
        shape(ctx, F.pink, lw * 0.7, function () { // icing drips along the top
          const x0 = -t[0] * r, x1 = t[0] * r, y0 = (t[2] - t[1]) * r, n = Math.max(3, Math.round(t[0] * 6));
          ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + r * 0.08);
          for (let i = n; i > 0; i--) { const xb = x0 + (x1 - x0) * (i - 0.5) / n; ctx.quadraticCurveTo(xb, y0 + r * (i % 2 ? 0.2 : 0.14), x0 + (x1 - x0) * (i - 1) / n, y0 + r * 0.08); }
          ctx.closePath();
        });
      });
      shape(ctx, F.sunny, lw * 0.8, function () { // topper: a star
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 ? 0.1 : 0.22) * r; ctx.lineTo(Math.cos(a) * rad, -0.42 * r + Math.sin(a) * rad); }
        ctx.closePath();
      });
    },
    slice: function (ctx, r, o, lw) {
      ctx.rotate(Math.sin(o.t * 4) * 0.18);
      shape(ctx, F.sunny, lw, function () { ctx.moveTo(-r * 0.95, r * 0.6); ctx.lineTo(r * 0.8, r * 0.6); ctx.lineTo(r * 0.8, -r * 0.55); ctx.closePath(); });
      ctx.beginPath(); ctx.moveTo(-r * 0.15, r * 0.12); ctx.lineTo(r * 0.8, r * 0.12); ctx.strokeStyle = F.coral; ctx.lineWidth = lw * 2; ctx.stroke(); // jam
      shape(ctx, F.white, lw, function () { ctx.moveTo(-r * 1.05, r * 0.55); ctx.lineTo(r * 0.8, -r * 0.65); ctx.lineTo(r * 0.95, -r * 0.42); ctx.lineTo(-r * 0.85, r * 0.68); ctx.closePath(); }); // icing
      shape(ctx, F.coral, lw, function () { ctx.arc(r * 0.62, -r * 0.72, r * 0.24, 0, Math.PI * 2); }); // strawberry
      shape(ctx, F.leaf, lw * 0.7, function () { ctx.ellipse(r * 0.7, -r * 0.95, r * 0.14, r * 0.07, -0.4, 0, Math.PI * 2); });
    },
    mic: function (ctx, r, o, lw) {
      ctx.rotate(Math.sin(o.t * 1.5) * 0.05);
      ctx.beginPath(); ctx.moveTo(0, r * 0.85); ctx.lineTo(0, -r * 0.05); ctx.lineCap = "round";
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 4; ctx.stroke(); ctx.strokeStyle = F.steel; ctx.lineWidth = lw * 2; ctx.stroke();
      shape(ctx, F.steel, lw, function () { ctx.ellipse(0, r * 0.88, r * 0.42, r * 0.1, 0, 0, Math.PI * 2); });
      ctx.save(); ctx.translate(0, -r * 0.05); ctx.rotate(-0.5);
      shape(ctx, F.grape, lw, function () { rr(ctx, -r * 0.1, -r * 0.55, r * 0.2, r * 0.6, r * 0.06); });       // handle
      shape(ctx, F.steelL, lw, function () { ctx.arc(0, -r * 0.7, r * 0.24, 0, Math.PI * 2); });              // mesh head
      ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.7); ctx.lineTo(r * 0.2, -r * 0.7); ctx.moveTo(0, -r * 0.9); ctx.lineTo(0, -r * 0.5);
      ctx.strokeStyle = F.steel; ctx.lineWidth = lw * 0.6; ctx.stroke();
      shape(ctx, F.coral, lw * 0.6, function () { ctx.arc(0, -r * 0.3, r * 0.05, 0, Math.PI * 2); });          // on light
      ctx.restore();
    },

    // ---- The commute, added 9 Dec 2026 ----
    pigeon: function (ctx, r, o, lw) {
      const scared = o.scared, flap = scared ? -1 : Math.sin(o.t * 11);   // -1 wings up .. 1 wings down
      ctx.rotate(scared ? -0.3 : 0.04);
      const wing = function (fill, dx) {
        const ty = -0.12 + flap * 0.68;
        shape(ctx, fill, lw, function () {
          ctx.moveTo((-0.25 + dx) * r, -0.02 * r); ctx.lineTo((0.35 + dx) * r, -0.1 * r);
          ctx.lineTo((0.85 + dx) * r, ty * r); ctx.lineTo((0.3 + dx) * r, 0.16 * r); ctx.closePath();
        });
      };
      wing(F.pigeonD, 0.12);   // far wing
      shape(ctx, F.pigeonD, lw, function () { ctx.moveTo(0.5 * r, 0.02 * r); ctx.lineTo(1.12 * r, -0.12 * r); ctx.lineTo(1.12 * r, 0.26 * r); ctx.lineTo(0.5 * r, 0.26 * r); ctx.closePath(); }); // tail
      shape(ctx, F.pigeon, lw, function () { ctx.ellipse(0.08 * r, 0.1 * r, 0.62 * r, 0.36 * r, -0.08, 0, Math.PI * 2); });
      shape(ctx, F.leaf, lw * 0.7, function () { ctx.ellipse(-0.36 * r, 0.02 * r, 0.16 * r, 0.12 * r, 0.4, 0, Math.PI * 2); }); // neck sheen
      shape(ctx, F.pigeonD, lw, function () { ctx.arc(-0.52 * r, -0.2 * r, 0.26 * r, 0, Math.PI * 2); });                         // head
      shape(ctx, F.sunnyD, lw * 0.7, function () { ctx.moveTo(-0.74 * r, -0.25 * r); ctx.lineTo(-0.98 * r, -0.14 * r); ctx.lineTo(-0.74 * r, -0.1 * r); ctx.closePath(); });
      shape(ctx, F.white, lw * 0.6, function () { ctx.arc(-0.58 * r, -0.26 * r, 0.08 * r, 0, Math.PI * 2); });
      ctx.beginPath(); ctx.arc(-0.6 * r, -0.26 * r, 0.035 * r, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      wing(F.pigeon, 0);       // near wing
      if (scared) [[-0.2, -1.0, 0.6], [0.7, -0.75, -0.5]].forEach(function (f) {   // loose feathers
        shape(ctx, F.white, lw * 0.6, function () { ctx.ellipse(f[0] * r, f[1] * r, 0.16 * r, 0.06 * r, f[2], 0, Math.PI * 2); });
      });
    },
    umbrella: function (ctx, r, o, lw) {
      const k = Math.max(0, Math.min(1, o.k || 0));   // 0 furled .. 1 open (a shield)
      const rimX = (0.02 + (1 - k) * 0.12) * r, h = (0.16 + 0.84 * k) * r, tipX = -(0.95 - 0.2 * k) * r;
      // Shaft and the hooked handle
      ctx.beginPath(); ctx.moveTo(tipX - 0.08 * r, 0); ctx.lineTo(0.72 * r, 0);
      ctx.arc(0.72 * r, 0.17 * r, 0.17 * r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(0.62 * r, 0.34 * r);
      ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = lw * 3.4; ctx.stroke(); ctx.strokeStyle = F.steelL; ctx.lineWidth = lw * 1.4; ctx.stroke();
      // Canopy: half an ellipse bulging left, scalloped along the rim
      shape(ctx, F.grape, lw, function () {
        ctx.ellipse(rimX, 0, rimX - tipX, h, 0, Math.PI / 2, Math.PI * 1.5);
        for (let i = 0; i < 3; i++) { const y0 = -h + i * h * 2 / 3, y1 = y0 + h * 2 / 3; ctx.quadraticCurveTo(rimX - 0.12 * r * k, (y0 + y1) / 2, rimX, y1); }
      });
      ctx.beginPath();
      [-2 / 3, 0, 2 / 3].forEach(function (f) { if (f) { ctx.moveTo(tipX, 0); ctx.quadraticCurveTo((tipX + rimX) / 2, f * h * 0.95, rimX, f * h); } });
      ctx.strokeStyle = F.grapeD; ctx.lineWidth = lw; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tipX, 0); ctx.lineTo(rimX, 0); ctx.strokeStyle = F.grapeD; ctx.stroke();
    },

    // ---- The office, added 9 Dec 2026 ----
    laptop: function (ctx, r, o, lw) {
      const bs = o.beam || 0;   // 0 idle, 1 warning, 2 beaming
      shape(ctx, F.steelL, lw, function () { ctx.moveTo(-0.45 * r, 0.32 * r); ctx.lineTo(0.62 * r, 0.32 * r); ctx.lineTo(0.84 * r, -0.78 * r); ctx.lineTo(-0.23 * r, -0.78 * r); ctx.closePath(); });
      const on = bs === 2 || (bs === 1 && Math.floor(o.t * 8) % 2 === 0);
      shape(ctx, bs === 2 ? "#D8FFD9" : on ? F.glow : F.screen, lw * 0.8, function () {
        ctx.moveTo(-0.34 * r, 0.22 * r); ctx.lineTo(0.54 * r, 0.22 * r); ctx.lineTo(0.72 * r, -0.68 * r); ctx.lineTo(-0.16 * r, -0.68 * r); ctx.closePath();
      });
      shape(ctx, F.steel, lw, function () { rr(ctx, -0.95 * r, 0.3 * r, 1.75 * r, 0.18 * r, 0.06 * r); });   // base
      shape(ctx, F.steelL, lw * 0.6, function () { ctx.rect(-0.75 * r, 0.33 * r, 0.9 * r, 0.06 * r); });   // keys
    },
    cooler: function (ctx, r, o, lw) {
      ctx.rotate(Math.sin(o.t * 1.6) * 0.03);
      shape(ctx, F.paper, lw, function () { rr(ctx, -0.48 * r, 0.0, 0.96 * r, 0.98 * r, 0.06 * r); });               // body
      shape(ctx, F.steelL, lw, function () { ctx.rect(-0.42 * r, 0.82 * r, 0.84 * r, 0.1 * r); });                   // drip tray
      shape(ctx, F.coral, lw * 0.8, function () { ctx.rect(-0.62 * r, 0.22 * r, 0.16 * r, 0.12 * r); });              // hot tap
      shape(ctx, F.sky, lw * 0.8, function () { ctx.rect(-0.62 * r, 0.44 * r, 0.16 * r, 0.12 * r); });                // cold tap
      shape(ctx, F.steel, lw, function () { ctx.rect(-0.14 * r, -0.14 * r, 0.28 * r, 0.16 * r); });                   // neck collar
      shape(ctx, "#9ED4FA", lw, function () { rr(ctx, -0.42 * r, -1.0 * r, 0.84 * r, 0.88 * r, 0.22 * r); });         // the bottle
      shape(ctx, F.sky, lw * 0.7, function () { rr(ctx, -0.42 * r, -0.72 * r, 0.84 * r, 0.6 * r, 0.2 * r); });       // water
      const glug = o.open ? 1 : 0.4;
      for (let i = 0; i < 3; i++) {
        const y = -0.2 - ((o.t * (0.6 + glug) + i * 0.33) % 1) * 0.7;
        shape(ctx, F.white, lw * 0.5, function () { ctx.arc((i - 1) * 0.14 * r, y * r, (0.05 + glug * 0.04) * r, 0, Math.PI * 2); });
      }
    },

    // ---- Wedding season, added 9 Dec 2026 ----
    drone: function (ctx, r, o, lw) {
      ctx.translate(0, Math.sin(o.t * 4) * r * 0.05);
      ctx.beginPath(); ctx.moveTo(-0.95 * r, -0.28 * r); ctx.lineTo(0.95 * r, -0.28 * r);
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 3.4; ctx.stroke(); ctx.strokeStyle = F.steel; ctx.lineWidth = lw * 1.4; ctx.stroke();   // arms
      [-0.85, 0.85].forEach(function (k) {
        shape(ctx, F.steel, lw, function () { ctx.rect(k * r - 0.08 * r, -0.42 * r, 0.16 * r, 0.16 * r); });       // motors
        const sp = 0.1 + Math.abs(Math.cos(o.t * 31 + k)) * 0.32;
        shape(ctx, "rgba(251,250,246,0.75)", lw * 0.7, function () { ctx.ellipse(k * r, -0.48 * r, sp * r, 0.06 * r, 0, 0, Math.PI * 2); }); // rotors
      });
      shape(ctx, F.white, lw, function () { rr(ctx, -0.5 * r, -0.36 * r, 1.0 * r, 0.4 * r, 0.14 * r); });              // body
      shape(ctx, F.sky, lw * 0.7, function () { ctx.rect(-0.38 * r, -0.26 * r, 0.22 * r, 0.12 * r); });              // status light
      shape(ctx, F.steel, lw, function () { ctx.arc(-0.12 * r, 0.2 * r, 0.2 * r, 0, Math.PI * 2); });                // camera
      shape(ctx, F.screen, lw * 0.7, function () { ctx.arc(-0.22 * r, 0.22 * r, 0.09 * r, 0, Math.PI * 2); });
      if (o.charge > 0) {   // the flash winding up
        const s = (0.25 + o.charge * 0.6) * r;
        shape(ctx, o.charge > 0.8 ? F.white : F.sunny, lw * 0.7, function () {
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rad = i % 2 ? s * 0.4 : s; ctx.lineTo(-0.3 * r + Math.cos(a) * rad, 0.22 * r + Math.sin(a) * rad); }
          ctx.closePath();
        });
      }
    },
    speaker: function (ctx, r, o, lw) {
      const thump = o.open ? 1 : 0;
      ctx.beginPath(); ctx.moveTo(0, 0.55 * r); ctx.lineTo(0, 0.85 * r); ctx.moveTo(-0.45 * r, 1.05 * r); ctx.lineTo(0, 0.8 * r); ctx.lineTo(0.45 * r, 1.05 * r);
      ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = lw * 3.4; ctx.stroke(); ctx.strokeStyle = F.steel; ctx.lineWidth = lw * 1.4; ctx.stroke();   // stand
      shape(ctx, F.steel, lw, function () { rr(ctx, -0.5 * r, -0.95 * r, 1.0 * r, 1.5 * r, 0.06 * r); });              // cabinet
      const cr = 0.36 * r * (1 + thump * 0.14);
      shape(ctx, F.steelL, lw, function () { ctx.arc(0, 0.12 * r, cr, 0, Math.PI * 2); });
      shape(ctx, F.screen, lw * 0.8, function () { ctx.arc(0, 0.12 * r, cr * 0.62, 0, Math.PI * 2); });
      shape(ctx, F.steelL, lw * 0.7, function () { ctx.arc(0, 0.12 * r, cr * 0.22, 0, Math.PI * 2); });
      shape(ctx, F.steelL, lw, function () { ctx.arc(0, -0.58 * r, 0.16 * r, 0, Math.PI * 2); });                   // tweeter
      shape(ctx, F.glow, lw * 0.5, function () { ctx.arc(0.32 * r, -0.82 * r, 0.05 * r, 0, Math.PI * 2); });          // power light
      if (thump) {
        ctx.beginPath();
        for (let i = 0; i < 2; i++) ctx.arc(0, 0.12 * r, r * (0.62 + i * 0.2), Math.PI * 0.78, Math.PI * 1.22);
        ctx.strokeStyle = INK; ctx.lineWidth = lw * 1.4; ctx.stroke();
      }
    },

    // ---- Boss minions (painted, with code-drawn stand-ins until the art has loaded) ----
    mower: function (ctx, r, o, lw) {
      ctx.translate(0, Math.sin(o.t * 22) * r * 0.03);
      if (partImage(ctx, "mower", r * 2.5, 0, r * 0.95, o.flash)) return;
      shape(ctx, F.leaf, lw, function () { rr(ctx, -0.8 * r, -0.2 * r, 1.5 * r, 0.7 * r, 0.12 * r); });
      ctx.beginPath(); ctx.moveTo(0.6 * r, -0.1 * r); ctx.lineTo(1.0 * r, -0.95 * r); ctx.strokeStyle = INK; ctx.lineWidth = lw * 2.4; ctx.stroke();
      [-0.55, 0.45].forEach(function (k) { shape(ctx, F.steel, lw, function () { ctx.arc(k * r, 0.6 * r, 0.25 * r, 0, Math.PI * 2); }); });
    },
    carseat: function (ctx, r, o, lw) {
      ctx.rotate(Math.sin(o.t * 5) * 0.25);
      if (partImage(ctx, "carseat", r * 1.9, 0, r * 1.05, o.flash)) return;
      shape(ctx, F.coral, lw, function () { rr(ctx, -0.6 * r, -0.9 * r, 1.0 * r, 1.8 * r, 0.3 * r); });
      shape(ctx, F.steel, lw, function () { rr(ctx, -0.7 * r, 0.6 * r, 1.4 * r, 0.3 * r, 0.1 * r); });
    },

    // ---- The alternate boss: the minivan (r is the half-width, 105 in play), with engines ----
    minivan: function (ctx, r, o, lw) {
      if (bossFrame(ctx, "minivan", o.frame || 0, r * 2.45, r * 0.55, o.flash)) return;
      const s = r / 105;
      shape(ctx, F.steelL, lw, function () { rr(ctx, -60 * s, -66 * s, 110 * s, 18 * s, 6 * s); });               // roof box
      shape(ctx, F.grape, lw, function () { ctx.moveTo(-105 * s, 30 * s); ctx.lineTo(-100 * s, -5 * s); ctx.lineTo(-70 * s, -48 * s); ctx.lineTo(95 * s, -48 * s); ctx.lineTo(100 * s, 30 * s); ctx.closePath(); });
      for (let i = 0; i < 3; i++) shape(ctx, F.sky, lw, function () { ctx.rect((-62 + i * 50) * s, -40 * s, 40 * s, 30 * s); });
      [-62, 62].forEach(function (k) { shape(ctx, F.steel, lw, function () { ctx.arc(k * s, 32 * s, 18 * s, 0, Math.PI * 2); }); });
    },

    // ---- The boss: the house itself (r is the half-width, 105 in play), with engines ----
    house: function (ctx, r, o, lw) {
      if (bossFrame(ctx, "house", o.frame || 0, r * 2.3, r * 0.8, o.flash)) return;
      const sx = r, sy = r * 80 / 105, X = function (v) { return v * sx; }, Y = function (v) { return v * sy; };
      const poly = function (pts) { ctx.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i][0]), Y(pts[i][1])); ctx.closePath(); };
      // Engines out the back, with flames.
      [[0.05, 0.3], [0.5, 0.75]].forEach(function (e) {
        const f = 0.12 + Math.random() * 0.1;
        shape(ctx, F.sunny, lw, function () { poly([[1.18, e[0] + 0.04], [1.18 + f + 0.08, (e[0] + e[1]) / 2], [1.18, e[1] - 0.04]]); });
        shape(ctx, F.steel, lw, function () { poly([[1, e[0]], [1.2, e[0] - 0.08], [1.2, e[1] + 0.06], [1, e[1]]]); });
      });
      shape(ctx, F.coralD, lw, function () { ctx.rect(X(0.5), Y(-1.12), X(0.28), Y(0.6)); });                   // chimney
      shape(ctx, o.angry ? F.pink : F.sunny, lw, function () { ctx.rect(X(-1), Y(-0.3), X(2), Y(1.15)); });   // walls
      shape(ctx, F.coral, lw, function () { poly([[-1.18, -0.26], [0, -1.12], [1.18, -0.26]]); });               // roof
      const open = o.open ? 0.22 : 0;
      shape(ctx, F.sky, lw, function () { ctx.rect(X(-0.62), Y(0.25), X(0.37), Y(0.6)); });                     // door
      if (open) shape(ctx, F.skyD, lw, function () { poly([[-0.62, 0.25], [-0.62 - open, 0.35], [-0.62 - open, 0.95], [-0.62, 0.85]]); });
      shape(ctx, F.white, lw * 0.6, function () { ctx.arc(X(-0.32), Y(0.58), r * 0.02, 0, Math.PI * 2); });
      shape(ctx, o.angry ? F.coral : F.sky, lw, function () { ctx.rect(X(0.15), Y(0.0), X(0.55), Y(0.5)); });   // window
      ctx.beginPath(); ctx.moveTo(X(0.425), Y(0)); ctx.lineTo(X(0.425), Y(0.5)); ctx.moveTo(X(0.15), Y(0.25)); ctx.lineTo(X(0.7), Y(0.25));
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      shape(ctx, F.sky, lw, function () { ctx.arc(0, Y(-0.55), r * 0.1, 0, Math.PI * 2); });                  // round attic window
    }
  };

  const IMG_TYPES = { house: "house-0", minivan: "van-0", mower: "mower", carseat: "carseat" };
  CD.drawFlatSprite = function (ctx, type, x, y, r, o) {
    o = o || {};
    const f = S[type];   // type is a flat id (CD.flatId)
    if (!f) return false;
    ctx.save(); ctx.translate(x, y);
    const lw = o.lw || 1.4;
    if (o.flash && !(IMG_TYPES[type] && img(IMG_TYPES[type]))) ctx.globalAlpha = 0.55;   // painted ones flash brighter instead
    f(ctx, r, o, lw);
    ctx.restore();
    if (o.shield) {
      ctx.beginPath(); ctx.setLineDash([3, 4]); ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
    }
    return true;
  };

  // The Mortgage's mailbox on its bendy stalk (bottom of the post at x, y; tilts from the base).
  CD.drawMailbox = function (ctx, x, y, h, tilt, flash) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt || 0);
    if (!partImage(ctx, "mailbox", h * 0.64, 0, 0, flash)) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.6); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      shape(ctx, F.sky, 1.4, function () { rr(ctx, -h * 0.3, -h * 0.9, h * 0.5, h * 0.3, h * 0.1); });
    }
    ctx.restore();
  };

  // ---- The player's ship, flat ----
  CD.drawFlatShip = function (ctx, x, y, r, o) {
    o = o || {};
    const b = o.bank || 0, lw = o.lw || 1.4;
    const wy = function (uy) { return uy < 0 ? uy * (1 - b * 0.35) : uy * (1 + b * 0.35); };
    const P = function (pts) { ctx.moveTo(x + pts[0][0] * r, y + wy(pts[0][1]) * r); for (let i = 1; i < pts.length; i++) ctx.lineTo(x + pts[i][0] * r, y + wy(pts[i][1]) * r); ctx.closePath(); };
    // Flames
    ctx.beginPath();
    for (let i = -1; i <= 1; i += 2) { const f = 0.45 + Math.random() * 0.35; P([[-0.88, i * 0.02], [-0.88 - f, i * 0.1], [-0.88, i * 0.18]]); }
    paint(ctx, F.sunny, lw * 0.8);
    ctx.beginPath(); P([[-0.15, -0.18], [0.25, -0.95], [-0.08, -0.95], [-0.62, -0.2]]); P([[-0.15, 0.18], [0.25, 0.95], [-0.08, 0.95], [-0.62, 0.2]]);
    paint(ctx, F.sky, lw);
    ctx.beginPath(); P([[0.05, -0.95], [0.6, -0.95], [0.6, -0.82], [0.05, -0.82]]); P([[0.05, 0.95], [0.6, 0.95], [0.6, 0.82], [0.05, 0.82]]);
    paint(ctx, F.coral, lw * 0.8);
    ctx.beginPath(); P([[1.15, 0], [0.4, -0.18], [-0.7, -0.22], [-0.92, -0.1], [-0.92, 0.1], [-0.7, 0.22], [0.4, 0.18]]);
    paint(ctx, F.white, lw);
    ctx.beginPath(); P([[0.62, 0], [0.32, -0.1], [0.0, -0.09], [0.0, 0.09], [0.32, 0.1]]);
    paint(ctx, F.skyD, lw * 0.8);
  };

  // ---- Bullets, styled to what fired them (hit size unchanged) ----
  const CONFETTI = [F.coral, F.sunny, F.sky, F.grape, F.pink];
  CD.drawFlatBullets = function (ctx, bs, stage) {
    for (let i = 0; i < bs.length; i++) {
      const o = bs[i], a = Math.atan2(o.vy, o.vx), r = o.r;
      let id = CD.flatId(stage, o.src);
      if (id === "boss") id = o.col === "sunny" ? "note" : o.col === "coral" ? "coin" : "bill";   // the house's three kinds
      else if (id === "van") id = o.col === "sunny" ? "suitcase" : o.col === "coral" ? "juice" : "hubcap"; // the minivan's
      ctx.save(); ctx.translate(o.x, o.y);
      ctx.beginPath();
      switch (id) {
        case "stapler": // a staple
          ctx.rotate(a);
          ctx.moveTo(r * 1.1, -r * 0.9); ctx.lineTo(-r * 0.6, -r * 0.9); ctx.lineTo(-r * 0.6, r * 0.9); ctx.lineTo(r * 1.1, r * 0.9);
          ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.stroke();
          ctx.strokeStyle = F.coral; ctx.lineWidth = 1.6; ctx.stroke();
          break;
        case "printer": case "sheet": // a little sheet of paper
          ctx.rotate(a + Math.PI / 2);
          ctx.rect(-r * 0.85, -r * 1.1, r * 1.7, r * 2.2); paint(ctx, "#FF9F8F", 1.4);
          ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.3); ctx.lineTo(r * 0.4, -r * 0.3); ctx.moveTo(-r * 0.4, r * 0.3); ctx.lineTo(r * 0.4, r * 0.3);
          ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.stroke();
          break;
        case "sticky": // a tiny note
          ctx.rotate(a);
          ctx.rect(-r, -r, r * 2, r * 2); paint(ctx, F.sunny, 1.2);
          break;
        case "cabinet": // a paper clip
          ctx.rotate(a);
          rr(ctx, -r * 1.3, -r * 0.7, r * 2.6, r * 1.4, r * 0.7);
          ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke(); ctx.strokeStyle = F.coral; ctx.lineWidth = 1.5; ctx.stroke();
          break;
        case "chair": // a loose screw
          ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); paint(ctx, F.sunny, 1.4);
          ctx.beginPath(); ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
          break;
        case "cone": // a little cone, point first
          ctx.rotate(a); ctx.moveTo(r * 1.3, 0); ctx.lineTo(-r * 0.9, -r * 0.95); ctx.lineTo(-r * 0.9, r * 0.95); ctx.closePath(); paint(ctx, F.coral, 1.3);
          break;
        case "bus": // a ticket
          ctx.rotate(a); ctx.rect(-r * 1.3, -r * 0.8, r * 2.6, r * 1.6); paint(ctx, F.sky, 1.3);
          ctx.beginPath(); ctx.moveTo(r * 0.4, -r * 0.8); ctx.lineTo(r * 0.4, r * 0.8); ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.stroke();
          break;
        case "scooter": // a spark
          ctx.rotate(a);
          ctx.moveTo(r * 1.4, -r * 0.3); ctx.lineTo(-r * 0.1, -r * 0.2); ctx.lineTo(r * 0.2, -r * 1.0); ctx.lineTo(-r * 1.4, r * 0.3);
          ctx.lineTo(r * 0.1, r * 0.2); ctx.lineTo(-r * 0.2, r * 1.0); ctx.closePath(); paint(ctx, F.sunny, 1.2);
          break;
        case "placecard": // confetti
          if (o.cc == null) o.cc = Math.floor(Math.random() * CONFETTI.length);
          ctx.rotate(o.x * 0.08); ctx.rect(-r, -r * 0.65, r * 2, r * 1.3); paint(ctx, CONFETTI[o.cc], 1.1);
          break;
        case "bouquet": // a petal
          ctx.rotate(a); ctx.ellipse(0, 0, r * 1.3, r * 0.75, 0, 0, Math.PI * 2); paint(ctx, F.pink, 1.2);
          break;
        case "flute": // a bubble
          ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2); paint(ctx, F.white, 1.3);
          ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.25, 0, Math.PI * 2); ctx.fillStyle = F.sky; ctx.fill();
          break;
        case "cake": // a blob of icing
          ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); paint(ctx, F.pink, 1.3);
          break;
        case "slice": // a crumb
          ctx.rotate(o.x * 0.1); ctx.rect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); paint(ctx, F.sunny, 1.1);
          break;
        case "mic": // a speech bubble
          ctx.moveTo(-r * 1.3, -r * 0.9); ctx.lineTo(r * 1.3, -r * 0.9); ctx.lineTo(r * 1.3, r * 0.6); ctx.lineTo(-r * 0.2, r * 0.6);
          ctx.lineTo(-r * 0.8, r * 1.2); ctx.lineTo(-r * 0.7, r * 0.6); ctx.lineTo(-r * 1.3, r * 0.6); ctx.closePath(); paint(ctx, F.white, 1.2);
          ctx.beginPath(); for (let k = -1; k <= 1; k++) ctx.rect(k * r * 0.6 - 0.5, -r * 0.2, 1, 1); ctx.fillStyle = INK; ctx.fill();
          break;
        case "bill": // an envelope (window envelope: it's a bill)
          ctx.rotate(Math.sin(o.x * 0.05) * 0.3);   // stays upright, flutters a little
          ctx.rect(-r * 1.4, -r * 0.95, r * 2.8, r * 1.9); paint(ctx, F.white, 1.3);
          ctx.beginPath(); ctx.moveTo(-r * 1.4, -r * 0.95); ctx.lineTo(0, r * 0.05); ctx.lineTo(r * 1.4, -r * 0.95); ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.beginPath(); ctx.rect(-r * 0.9, r * 0.35, r * 1.1, r * 0.3); ctx.fillStyle = F.coral; ctx.fill();
          break;
        case "coin":
          ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); paint(ctx, F.sunny, 1.3);
          ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.strokeStyle = F.sunnyD; ctx.lineWidth = 1; ctx.stroke();
          break;
        case "note": // hold music
          ctx.ellipse(-r * 0.3, r * 0.45, r * 0.75, r * 0.55, -0.4, 0, Math.PI * 2); paint(ctx, F.sunny, 1.3);
          ctx.beginPath(); ctx.moveTo(r * 0.4, r * 0.35); ctx.lineTo(r * 0.4, -r * 1.3); ctx.lineTo(r * 1.1, -r * 0.9);
          ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
          break;
        case "pigeon": // a feather
          ctx.rotate(a + Math.sin(o.x * 0.1) * 0.4);
          ctx.ellipse(0, 0, r * 1.5, r * 0.6, 0, 0, Math.PI * 2); paint(ctx, F.white, 1.2);
          ctx.beginPath(); ctx.moveTo(-r * 1.5, 0); ctx.lineTo(r * 1.2, 0); ctx.strokeStyle = F.pigeonD; ctx.lineWidth = 0.9; ctx.stroke();
          break;
        case "umbrella": // a raindrop, point first
          ctx.rotate(a); ctx.moveTo(r * 1.5, 0); ctx.quadraticCurveTo(-r * 0.2, -r * 1.1, -r * 0.9, 0); ctx.quadraticCurveTo(-r * 0.2, r * 1.1, r * 1.5, 0);
          paint(ctx, F.sky, 1.2);
          break;
        case "cooler": // an air bubble
          ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); paint(ctx, "#9ED4FA", 1.3);
          ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.35, r * 0.28, 0, Math.PI * 2); ctx.fillStyle = F.white; ctx.fill();
          break;
        case "drone": // a camera flash
          ctx.rotate(o.x * 0.05);
          for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4, rad = k % 2 ? r * 0.5 : r * 1.4; ctx.lineTo(Math.cos(t) * rad, Math.sin(t) * rad); }
          ctx.closePath(); paint(ctx, F.sunny, 1.1);
          break;
        case "speaker": // a sound wave
          ctx.rotate(a); ctx.arc(-r * 0.9, 0, r * 1.6, -0.85, 0.85);
          ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.lineCap = "round"; ctx.stroke(); ctx.strokeStyle = F.grape; ctx.lineWidth = 1.8; ctx.stroke();
          break;
        case "juice": // a juice box
          ctx.rotate(Math.sin(o.x * 0.06) * 0.4);
          ctx.rect(-r * 0.8, -r * 0.9, r * 1.6, r * 1.9); paint(ctx, F.leaf, 1.2);
          ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 0.9); ctx.lineTo(r * 0.6, -r * 1.6); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
          break;
        case "suitcase":
          ctx.rotate(Math.sin(o.x * 0.04) * 0.3);
          ctx.rect(-r * 1.4, -r * 0.8, r * 2.8, r * 1.7); paint(ctx, F.sunny, 1.3);
          ctx.beginPath(); ctx.rect(-r * 0.45, -r * 1.2, r * 0.9, r * 0.4); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
          break;
        case "hubcap":
          ctx.rotate(o.x * 0.12);
          ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2); paint(ctx, F.steelL, 1.3);
          ctx.beginPath(); for (let k = 0; k < 5; k++) { const t = k * Math.PI * 0.4; ctx.moveTo(Math.cos(t) * r * 0.3, Math.sin(t) * r * 0.3); ctx.lineTo(Math.cos(t) * r * 0.9, Math.sin(t) * r * 0.9); }
          ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
          break;
        default:
          ctx.arc(0, 0, r, 0, Math.PI * 2); paint(ctx, F.coral, 1.2);
      }
      ctx.restore();
    }
  };

  CD.drawFlatShots = function (ctx, s, len) {
    for (let i = 0; i < s.length; i++) {
      const o = s[i];
      ctx.beginPath();
      if (o.r > 4) ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      else { ctx.moveTo(o.x - o.vx * len, o.y - o.vy * len); ctx.lineTo(o.x, o.y); }
      if (o.r > 4) { ctx.fillStyle = F.glow; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke(); continue; }
      ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
      ctx.strokeStyle = F.glow; ctx.lineWidth = 2.6; ctx.stroke();
    }
  };

  CD.drawFlatCoffee = function (ctx, x, y, r) {
    ctx.beginPath(); ctx.arc(x + r * 0.5, y + r * 0.05, r * 0.28, -Math.PI / 2, Math.PI / 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = F.white; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.5 + x, -r * 0.4 + y); ctx.lineTo(r * 0.5 + x, -r * 0.4 + y); ctx.lineTo(r * 0.38 + x, r * 0.6 + y); ctx.lineTo(-r * 0.38 + x, r * 0.6 + y); ctx.closePath();
    paint(ctx, F.white, 1.3);
    ctx.beginPath(); ctx.rect(x - r * 0.47, y - r * 0.15, r * 0.9, r * 0.3); paint(ctx, F.coral, 1);
  };

  // ---- Backdrops: muted plan views (looking straight down), drawn once into a strip and scrolled slowly ----
  const B = {
    floor: "#C9CFD4", tile: "#C1C7CC", aisle: "#D0D4D7", desk: "#D8D5CC", deskE: "#C8C3B6", screen: "#A3AAB1", key: "#BCC2C7",
    chair: "#B8C0C8", chairE: "#AAB3BC", plant: "#AFC2A9", plantD: "#A0B69A", pot: "#C9BDAD", wall: "#B4BBC2", rug: "#C9C6D3"
  };
  // Tiles are drawn at TILE_W x TILE_H and shown at BG_K of that size, so the floor plan reads small and far away.
  const TILE_W = 600, TILE_H = 600, BG_K = 0.6;
  function officeTile(c) {
    const H = TILE_H;
    c.fillStyle = B.floor; c.fillRect(0, 0, TILE_W, H);
    // Carpet tiles
    c.strokeStyle = B.tile; c.lineWidth = 1; c.beginPath();
    for (let x = 0; x <= TILE_W; x += 30) { c.moveTo(x, 0); c.lineTo(x, H); }
    for (let y = 0; y <= H; y += 30) { c.moveTo(0, y); c.lineTo(TILE_W, y); }
    c.stroke();
    // The aisle down the middle
    c.fillStyle = B.aisle; c.fillRect(0, 196, TILE_W, 40); c.fillRect(0, 420, TILE_W, 40);
    // Desk clusters (four desks, monitors facing in, chairs out)
    function desk(x, y, flip) {
      c.fillStyle = B.desk; c.strokeStyle = B.deskE; c.lineWidth = 1.5;
      c.beginPath(); c.rect(x, y, 56, 34); c.fill(); c.stroke();
      const my = flip ? y + 4 : y + 26;
      c.fillStyle = B.screen; c.fillRect(x + 14, my, 28, 4);
      c.fillStyle = B.key; c.fillRect(x + 18, flip ? y + 14 : y + 16, 20, 5);
      // Chair
      const cy = flip ? y - 12 : y + 46;
      c.fillStyle = B.chair; c.strokeStyle = B.chairE;
      c.beginPath(); c.arc(x + 28, cy, 10, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.lineWidth = 4; c.arc(x + 28, cy, 10, flip ? Math.PI * 1.15 : Math.PI * 0.15, flip ? Math.PI * 1.85 : Math.PI * 0.85); c.stroke();
    }
    function cluster(x, y) { desk(x, y, true); desk(x + 58, y, true); desk(x, y + 36, false); desk(x + 58, y + 36, false); }
    cluster(30, 54); cluster(230, 54); cluster(30, 280); cluster(230, 280); cluster(30, 498); cluster(230, 498);
    // Meeting room with a round table
    c.strokeStyle = B.wall; c.lineWidth = 4;
    c.beginPath(); c.moveTo(430, 10); c.lineTo(590, 10); c.lineTo(590, 150); c.lineTo(500, 150); c.moveTo(460, 150); c.lineTo(430, 150); c.lineTo(430, 10); c.stroke();
    c.fillStyle = B.rug; c.fillRect(442, 22, 136, 116);
    c.fillStyle = B.desk; c.strokeStyle = B.deskE; c.lineWidth = 1.5;
    c.beginPath(); c.arc(510, 80, 30, 0, Math.PI * 2); c.fill(); c.stroke();
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      c.fillStyle = B.chair; c.strokeStyle = B.chairE;
      c.beginPath(); c.arc(510 + Math.cos(a) * 44, 80 + Math.sin(a) * 44, 8, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    // Kitchen corner: counter and a pot plant or two
    c.fillStyle = B.desk; c.strokeStyle = B.deskE; c.beginPath(); c.rect(440, 290, 140, 30); c.fill(); c.stroke();
    c.fillStyle = B.key; c.beginPath(); c.arc(470, 305, 8, 0, Math.PI * 2); c.fill(); c.fillRect(500, 297, 30, 16);
    // Print room with a big copier (from above)
    c.strokeStyle = B.wall; c.lineWidth = 4;
    c.beginPath(); c.moveTo(430, 590); c.lineTo(430, 480); c.lineTo(470, 480); c.moveTo(520, 480); c.lineTo(590, 480); c.lineTo(590, 590); c.stroke();
    c.fillStyle = B.desk; c.strokeStyle = B.deskE; c.lineWidth = 1.5; c.beginPath(); c.rect(470, 530, 70, 44); c.fill(); c.stroke();
    c.fillStyle = B.screen; c.fillRect(480, 540, 50, 8);
    function plant(x, y, s) {
      c.fillStyle = B.pot; c.beginPath(); c.arc(x, y, 9 * s, 0, Math.PI * 2); c.fill();
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2 + s;
        c.fillStyle = k % 2 ? B.plant : B.plantD;
        c.beginPath(); c.ellipse(x + Math.cos(a) * 8 * s, y + Math.sin(a) * 8 * s, 8 * s, 4.5 * s, a, 0, Math.PI * 2); c.fill();
      }
    }
    plant(200, 30, 1); plant(205, 250, 0.9); plant(415, 360, 1.2); plant(560, 360, 1); plant(205, 470, 1.1);
  }
  function tree(c, x, y, s) {
    c.fillStyle = B.plantD; c.beginPath(); c.arc(x, y, 16 * s, 0, Math.PI * 2); c.fill();
    c.fillStyle = B.plant; c.beginPath(); c.arc(x - 4 * s, y - 4 * s, 11 * s, 0, Math.PI * 2); c.fill();
  }
  function car(c, x, y, col, flip) {
    c.save(); c.translate(x, y); if (flip) c.rotate(Math.PI);
    c.fillStyle = col; c.strokeStyle = "rgba(30,35,40,0.12)"; c.lineWidth = 1.5;
    c.beginPath(); c.rect(-34, -16, 68, 32); c.fill(); c.stroke();
    c.fillStyle = "#AEB5BB"; c.fillRect(-20, -12, 10, 24); c.fillRect(14, -12, 8, 24);   // windscreens
    c.restore();
  }
  // The commute: a high street from above. Pavements, four lanes, a zebra crossing, a bus stop, parked cars.
  function commuteTile(c) {
    const R = { road: "#BCC1C5", paint: "#D9DBD6", pave: "#D3D0C8", paveL: "#C8C5BC", kerb: "#C2BEB4" };
    c.fillStyle = R.pave; c.fillRect(0, 0, TILE_W, TILE_H);
    c.strokeStyle = R.paveL; c.lineWidth = 1; c.beginPath();
    for (let x = 0; x <= TILE_W; x += 40) { c.moveTo(x, 0); c.lineTo(x, 70); c.moveTo(x, 530); c.lineTo(x, 600); }
    c.moveTo(0, 35); c.lineTo(TILE_W, 35); c.moveTo(0, 565); c.lineTo(TILE_W, 565); c.stroke();
    c.fillStyle = R.kerb; c.fillRect(0, 70, TILE_W, 6); c.fillRect(0, 524, TILE_W, 6);
    c.fillStyle = R.road; c.fillRect(0, 76, TILE_W, 448);
    c.fillStyle = R.paint;
    for (let x = 10; x < TILE_W; x += 60) { c.fillRect(x, 186, 30, 4); c.fillRect(x, 410, 30, 4); }
    c.fillRect(0, 294, TILE_W, 3); c.fillRect(0, 303, TILE_W, 3);   // double line down the middle
    for (let y = 84; y < 516; y += 26) c.fillRect(470, y, 50, 14);   // zebra crossing
    c.fillStyle = "#C9C2AC"; c.fillRect(456, 76, 6, 448); c.fillRect(528, 76, 6, 448);   // give-way lines
    car(c, 80, 130, "#C9B9B0"); car(c, 300, 240, "#B8C4CF"); car(c, 150, 355, "#CFC6A8", true); car(c, 380, 470, "#C4BCCB", true);
    // Bus stop shelter and bins on the top pavement, trees on both.
    c.fillStyle = "#C3C9CD"; c.strokeStyle = "#B4BBC2"; c.lineWidth = 2; c.beginPath(); c.rect(250, 12, 90, 36); c.fill(); c.stroke();
    c.fillStyle = "#B4BBC2"; c.fillRect(256, 40, 78, 4);
    c.fillStyle = "#BDB6AA"; c.beginPath(); c.arc(380, 30, 8, 0, Math.PI * 2); c.fill();
    tree(c, 60, 34, 1); tree(c, 170, 36, 0.9); tree(c, 560, 34, 1); tree(c, 110, 566, 1); tree(c, 330, 564, 0.9); tree(c, 580, 566, 1);
  }
  // Wedding season: the reception from above. Parquet, round tables with cloths, the dance floor, the top table.
  function weddingTile(c) {
    const P = { floor: "#D6CCBE", plank: "#CBC0B0", cloth: "#E6E2DA", clothE: "#D4CDBF", chair: "#CDBFAA", dance: "#DDD7CC", danceD: "#CEC6B8", petal: "#D9C1BC" };
    c.fillStyle = P.floor; c.fillRect(0, 0, TILE_W, TILE_H);
    c.strokeStyle = P.plank; c.lineWidth = 1; c.beginPath();
    for (let y = 0; y <= TILE_H; y += 20) { c.moveTo(0, y); c.lineTo(TILE_W, y); for (let x = (y / 20) % 2 ? 0 : 40; x < TILE_W; x += 80) { c.moveTo(x, y); c.lineTo(x, y + 20); } }
    c.stroke();
    // Dance floor
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { c.fillStyle = (i + j) % 2 ? P.danceD : P.dance; c.fillRect(380 + i * 30, 210 + j * 30, 30, 30); }
    function table(x, y) {
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; c.fillStyle = P.chair; c.beginPath(); c.arc(x + Math.cos(a) * 46, y + Math.sin(a) * 46, 9, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = P.cloth; c.strokeStyle = P.clothE; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 34, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = B.plant; c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fill();
    }
    table(80, 90); table(240, 100); table(90, 300); table(250, 300); table(80, 510); table(240, 500); table(470, 500);
    // The top table along the top right, chairs facing the room
    c.fillStyle = P.cloth; c.strokeStyle = P.clothE; c.lineWidth = 2; c.beginPath(); c.rect(370, 60, 200, 34); c.fill(); c.stroke();
    for (let k = 0; k < 6; k++) { c.fillStyle = P.chair; c.beginPath(); c.arc(390 + k * 32, 46, 9, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = B.plant; c.beginPath(); c.ellipse(470, 77, 40, 7, 0, 0, Math.PI * 2); c.fill();
    // Petals here and there
    c.fillStyle = P.petal;
    for (let k = 0; k < 40; k++) { const x = (k * 137) % TILE_W, y = (k * 251) % TILE_H; c.beginPath(); c.ellipse(x, y, 4, 2.4, k, 0, Math.PI * 2); c.fill(); }
  }
  // The Mortgage: a suburb from above. Identical roofs, lawns, driveways, a cul-de-sac.
  function suburbsTile(c) {
    const U = { lawn: "#C3CDB9", lawnD: "#B8C4AE", road: "#C2C6C9", paint: "#D3D6D3", drive: "#D3D0C8", roof: "#CDBFB6", roofD: "#C1B2A8", fence: "#B9B2A6" };
    c.fillStyle = U.lawn; c.fillRect(0, 0, TILE_W, TILE_H);
    c.fillStyle = U.road; c.fillRect(0, 270, TILE_W, 60);
    c.fillStyle = U.paint; for (let x = 10; x < TILE_W; x += 50) c.fillRect(x, 298, 24, 3);
    function house(x, y, up) {
      // Driveway to the road, then the roof (ridge line, two slopes), a garden fence behind.
      c.fillStyle = U.drive; if (up) c.fillRect(x + 66, y + 70, 30, 270 - (y + 70)); else c.fillRect(x + 66, 330, 30, y - 330);
      c.fillStyle = U.roof; c.fillRect(x, y, 100, 70);
      c.fillStyle = U.roofD; c.fillRect(x, up ? y : y + 35, 100, 35);
      c.strokeStyle = U.roofD; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 35); c.lineTo(x + 100, y + 35); c.stroke();
      c.strokeStyle = U.fence; c.lineWidth = 2; c.beginPath();
      if (up) { c.moveTo(x - 20, y - 20); c.lineTo(x + 130, y - 20); } else { c.moveTo(x - 20, y + 90); c.lineTo(x + 130, y + 90); }
      c.moveTo(x - 20, up ? y - 20 : y + 90); c.lineTo(x - 20, up ? 260 : 340); c.stroke();
    }
    for (let k = 0; k < 4; k++) { house(20 + k * 150, 150, true); house(20 + k * 150, 380, false); }
    // Back gardens: a trampoline, a paddling pool, a shed
    c.fillStyle = U.lawnD; c.beginPath(); c.arc(110, 60, 30, 0, Math.PI * 2); c.fill();
    c.strokeStyle = U.fence; c.beginPath(); c.arc(110, 60, 30, 0, Math.PI * 2); c.stroke();
    c.fillStyle = "#BCCFD6"; c.beginPath(); c.arc(420, 70, 26, 0, Math.PI * 2); c.fill();
    c.fillStyle = U.roofD; c.fillRect(260, 520, 40, 30);
    tree(c, 560, 60, 1.1); tree(c, 250, 70, 0.9); tree(c, 140, 540, 1); tree(c, 480, 550, 1.1);
  }
  const TILES = { commute: commuteTile, office: officeTile, wedding: weddingTile, boss: suburbsTile };
  const cache = {};
  CD.drawFlatBackdrop = function (ctx, run, W, scale) {
    const id = run.st.id, H = 360, make = TILES[id], tw = TILE_W * BG_K, th = TILE_H * BG_K;
    if (!make) { ctx.fillStyle = "#D2D4CF"; ctx.fillRect(-20, -20, W + 40, H + 40); return; }
    let t = cache[id];
    const px = Math.max(1, Math.min(3, scale || 1));
    if (!t || t.px !== px) {
      const cv = document.createElement("canvas");
      cv.width = Math.ceil(tw * px); cv.height = Math.ceil(th * px);
      const c = cv.getContext("2d");
      c.scale(px * BG_K, px * BG_K); c.lineCap = "round"; c.lineJoin = "round";
      make(c);
      t = cache[id] = { cv: cv, px: px };
    }
    const off = ((run.scroll * 0.4) % tw + tw) % tw;
    for (let x = -off; x < W + 20; x += tw) ctx.drawImage(t.cv, x, 0, tw + 0.5, th);
  };
})();
