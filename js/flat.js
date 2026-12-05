/* Cheat Day – PROTOTYPE flat look (on with ?flat in the address). Muted plan-view floor that scrolls slowly;
   opaque flat-icon sprites with a thin dark outline; bullets styled to whatever fired them.
   Only The office is drawn so far; its aliens become office objects (same behaviours):
   Grunt → sticky note, Bad back → filing cabinet, Burnout → stapler (bursts, then jams), Reply-all → printer
   (its copies are sheets of paper), Circle back → office chair. */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});
  CD.FLAT = /[?&]flat\b/.test(location.search);

  const INK = "#1E2328";
  const F = CD.FLATCOL = {
    ink: INK, white: "#FBFAF6", paper: "#F4F1EA", sunny: "#FFC845", sunnyD: "#E0A22C", coral: "#FF6B57", coralD: "#D9493A",
    sky: "#3DA5F4", skyD: "#2478C2", grape: "#7A5CFF", grapeD: "#5A3FD6", glow: "#80FF84", steel: "#59626C", steelL: "#9AA4AE"
  };

  // Which flat object each alien type becomes.
  CD.FLAT_MAP = { grunt: "sticky", badback: "cabinet", burnout: "stapler", replyall: "printer", copy: "sheet", circleback: "chair" };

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
    }
  };

  CD.drawFlatSprite = function (ctx, type, x, y, r, o) {
    o = o || {};
    const k = CD.FLAT_MAP[type] || type, f = S[k];
    if (!f) return false;
    ctx.save(); ctx.translate(x, y);
    const lw = o.lw || 1.4;
    if (o.flash) ctx.globalAlpha = 0.55;
    f(ctx, r, o, lw);
    ctx.restore();
    if (o.shield) {
      ctx.beginPath(); ctx.setLineDash([3, 4]); ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
    }
    return true;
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
  CD.drawFlatBullets = function (ctx, bs) {
    for (let i = 0; i < bs.length; i++) {
      const o = bs[i], a = Math.atan2(o.vy, o.vx), r = o.r;
      ctx.save(); ctx.translate(o.x, o.y);
      ctx.beginPath();
      switch (CD.FLAT_MAP[o.src] || o.src) {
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
  const TILES = { office: officeTile };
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
