/* Cheat Day – the sprites: the player's fighter, the grown-up aliens, The Mortgage and the coffee pickup.
   All drawn as glowing vector lines in code. Each alien is a classic arcade alien plus one grown-up prop
   (body in its own colour, prop in a second colour). Aliens face left, the way they fly.
   CD.drawSprite(ctx, type, x, y, r, o) strokes it; o = { t, col, lw, sad, resting, open, shield, bank }. */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});
  const COL = CD.COL;

  function poly(ctx, pts, x, y, r, close) {
    ctx.moveTo(x + pts[0][0] * r, y + pts[0][1] * r);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(x + pts[i][0] * r, y + pts[i][1] * r);
    if (close) ctx.lineTo(x + pts[0][0] * r, y + pts[0][1] * r);
  }
  function circ(ctx, x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
  function arc(ctx, x, y, r, a0, a1, ccw) { ctx.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); ctx.arc(x, y, r, a0, a1, ccw); }

  // Body colour and prop colour for each type.
  const LOOK = {
    grunt: ["cyan", "sunny"], burnout: ["coral", "white"], badback: ["grape", "sunny"], replyall: ["white", "sunny"],
    copy: ["white", "sunny"], circleback: ["cyan", "sunny"], plusone: ["magenta", "sunny"], helicopter: ["grape", "sunny"],
    kid: ["white", "sunny"], bestman: ["magenta", "sunny"], mortgage: ["magenta", "cyan"]
  };
  CD.LOOK = LOOK;

  // ---- Bodies (added to the current path) ----
  const BODY = {
    grunt: function (ctx, x, y, r, o) {
      arc(ctx, x, y + 0.1 * r, 0.8 * r, Math.PI, 0); ctx.lineTo(x - 0.8 * r, y + 0.1 * r);
      for (let i = 0; i < 4; i++) {
        const ux = -0.6 + i * 0.4, w = Math.sin(o.t * 8 + i * 1.7) * 0.16;
        poly(ctx, [[ux, 0.1], [ux + w, 0.45], [ux - w, 0.75]], x, y, r);
      }
      circ(ctx, x - 0.38 * r, y - 0.22 * r, 0.13 * r); circ(ctx, x + 0.06 * r, y - 0.22 * r, 0.13 * r);
    },
    copy: function (ctx, x, y, r, o) { BODY.replyall(ctx, x, y, r, o); },
    kid: function (ctx, x, y, r, o) { BODY.grunt(ctx, x, y, r, o); },
    burnout: function (ctx, x, y, r, o) {
      poly(ctx, [[-0.7, -0.45], [0.7, -0.45], [0.8, -0.3], [0.8, 0.4], [0.7, 0.55], [-0.7, 0.55], [-0.8, 0.4], [-0.8, -0.3]], x, y, r, true);
      // Antennae: perky while firing, drooping while resting.
      const d = o.resting ? 1 : 0;
      poly(ctx, [[-0.3, -0.45], [-0.55, -0.85 + d * 0.25], [-0.8, -0.75 + d * 0.5]], x, y, r);
      poly(ctx, [[0.3, -0.45], [0.55, -0.85 + d * 0.25], [0.8, -0.75 + d * 0.5]], x, y, r);
      if (o.resting) {
        poly(ctx, [[-0.55, -0.05], [-0.2, -0.05]], x, y, r); poly(ctx, [[0.0, -0.05], [0.35, -0.05]], x, y, r);
        poly(ctx, [[-0.5, 0.1], [-0.25, 0.12]], x, y, r); poly(ctx, [[0.05, 0.12], [0.3, 0.1]], x, y, r);
      } else {
        circ(ctx, x - 0.38 * r, y - 0.08 * r, 0.16 * r); circ(ctx, x + 0.17 * r, y - 0.08 * r, 0.16 * r);
      }
      poly(ctx, [[-0.4, 0.33], [-0.2, 0.27], [0, 0.35], [0.2, 0.27]], x, y, r);
    },
    badback: function (ctx, x, y, r, o) {
      poly(ctx, [[-1, 0.1], [-0.75, -0.45], [0.75, -0.45], [1, 0.1], [0.75, 0.4], [-0.75, 0.4]], x, y, r, true);
      poly(ctx, [[-0.95, 0], [-1.25, -0.2], [-1.12, -0.42]], x, y, r); poly(ctx, [[-1.25, -0.2], [-1.38, 0.02]], x, y, r);
      for (let i = 0; i < 3; i++) {
        const ux = -0.5 + i * 0.5, s = Math.sin(o.t * 5 + i * 2) * 0.12;
        poly(ctx, [[ux, 0.4], [ux - 0.1 + s, 0.75]], x, y, r);
      }
      poly(ctx, [[-0.45, -0.45], [-0.52, -0.72]], x, y, r); circ(ctx, x - 0.53 * r, y - 0.8 * r, 0.09 * r);
      poly(ctx, [[-0.15, -0.45], [-0.15, -0.72]], x, y, r); circ(ctx, x - 0.15 * r, y - 0.8 * r, 0.09 * r);
    },
    replyall: function (ctx, x, y, r, o) {
      circ(ctx, x, y, 0.72 * r);
      for (let i = -1; i <= 1; i++) {
        const a = -Math.PI / 2 + i * 0.5, w = Math.sin(o.t * 6 + i) * 0.05;
        poly(ctx, [[Math.cos(a) * 0.72, Math.sin(a) * 0.72], [Math.cos(a) * 1.05 + w, Math.sin(a) * 1.05]], x, y, r);
        circ(ctx, x + (Math.cos(a) * 1.12 + w) * r, y + Math.sin(a) * 1.12 * r, 0.07 * r);
      }
      circ(ctx, x - 0.32 * r, y - 0.2 * r, 0.12 * r); circ(ctx, x + 0.12 * r, y - 0.2 * r, 0.12 * r);
    },
    circleback: function (ctx, x, y, r, o) {
      ctx.moveTo(x + r, y + 0.12 * r); ctx.ellipse(x, y + 0.12 * r, r, 0.32 * r, 0, 0, Math.PI * 2);
      arc(ctx, x, y - 0.05 * r, 0.5 * r, Math.PI, 0);
      circ(ctx, x - 0.2 * r, y - 0.22 * r, 0.07 * r); circ(ctx, x + 0.1 * r, y - 0.22 * r, 0.07 * r);
      for (let i = 0; i < 3; i++) circ(ctx, x + (-0.55 + i * 0.55) * r, y + 0.14 * r, 0.06 * r);
    },
    plusone: function (ctx, x, y, r, o) {
      circ(ctx, x, y + 0.1 * r, 0.65 * r);
      if (o.sad) poly(ctx, [[0, -0.55], [-0.35, -0.75]], x, y, r); else poly(ctx, [[0, -0.55], [0.1, -0.9]], x, y, r);
      circ(ctx, x - 0.28 * r, y - 0.02 * r, 0.1 * r); circ(ctx, x + 0.12 * r, y - 0.02 * r, 0.1 * r);
      if (o.sad) arc(ctx, x - 0.08 * r, y + 0.5 * r, 0.22 * r, Math.PI * 1.15, Math.PI * 1.85);
      else arc(ctx, x - 0.08 * r, y + 0.2 * r, 0.22 * r, Math.PI * 0.2, Math.PI * 0.8);
    },
    helicopter: function (ctx, x, y, r, o) {
      ctx.moveTo(x + 0.7 * r, y + 0.1 * r); ctx.ellipse(x, y + 0.1 * r, 0.7 * r, 0.6 * r, 0, 0, Math.PI * 2);
      const wag = Math.sin(o.t * 9) * 0.12;
      poly(ctx, [[-0.65, 0.3], [-1.05, 0.15], [-1.15 + wag, -0.2]], x, y, r);
      poly(ctx, [[0.65, 0.3], [1.0, 0.45]], x, y, r);
      circ(ctx, x - 0.3 * r, y - 0.02 * r, 0.1 * r); circ(ctx, x + 0.12 * r, y - 0.02 * r, 0.1 * r);
      poly(ctx, [[-0.42, -0.2], [-0.18, -0.13]], x, y, r); poly(ctx, [[0.0, -0.13], [0.24, -0.2]], x, y, r);
      poly(ctx, [[-0.3, 0.38], [0.15, 0.38]], x, y, r);
    },
    bestman: function (ctx, x, y, r, o) {
      circ(ctx, x, y - 0.42 * r, 0.52 * r);
      poly(ctx, [[-0.45, 0.15], [0.45, 0.15], [0.62, 0.95], [-0.62, 0.95]], x, y, r, true);
      poly(ctx, [[-0.38, 0.32], [-0.75, 0.25], [-0.88, 0.02]], x, y, r);
      circ(ctx, x - 0.28 * r, y - 0.55 * r, 0.08 * r); circ(ctx, x + 0.08 * r, y - 0.55 * r, 0.08 * r);
      const talk = Math.floor(o.t * 7) % 2;
      if (talk) circ(ctx, x - 0.12 * r, y - 0.25 * r, 0.12 * r); else poly(ctx, [[-0.26, -0.25], [0.02, -0.25]], x, y, r);
    },
    mortgage: function (ctx, x, y, r, o) {
      // A house with engines. r is the half-width (105 in play); the height scales with it.
      const s = r / 105, sx = 105 * s, sy = 80 * s;
      const P = function (pts, close) { ctx.moveTo(x + pts[0][0] * sx, y + pts[0][1] * sy); for (let i = 1; i < pts.length; i++) ctx.lineTo(x + pts[i][0] * sx, y + pts[i][1] * sy); if (close) ctx.lineTo(x + pts[0][0] * sx, y + pts[0][1] * sy); };
      P([[-1, -0.3], [1, -0.3], [1, 0.85], [-1, 0.85]], true);
      P([[-1.18, -0.28], [0, -1.12], [1.18, -0.28]]);
      P([[0.5, -0.68], [0.5, -1.12], [0.78, -1.12], [0.78, -0.48]]);
      // Front door (opens when it fires) and a window.
      const open = o.open ? 0.22 : 0;
      P([[-0.62, 0.85], [-0.62, 0.25], [-0.25, 0.25], [-0.25, 0.85]]);
      if (open) P([[-0.62, 0.25], [-0.62 - open, 0.35], [-0.62 - open, 0.95], [-0.62, 0.85]]);
      P([[0.15, 0.0], [0.7, 0.0], [0.7, 0.5], [0.15, 0.5]], true);
      P([[0.425, 0.0], [0.425, 0.5]]); P([[0.15, 0.25], [0.7, 0.25]]);
      // Engines out the back.
      P([[1, 0.05], [1.18, -0.05], [1.18, 0.3], [1, 0.25]]); P([[1, 0.5], [1.18, 0.42], [1.18, 0.75], [1, 0.7]]);
    }
  };

  // ---- Props (added to a second path, in the prop colour) ----
  const PROP = {
    grunt: function (ctx, x, y, r) {
      poly(ctx, [[-0.5, 0.1], [-0.17, 0.48], [0.16, 0.1]], x, y, r);
      poly(ctx, [[-0.29, 0.48], [-0.05, 0.48], [-0.05, 0.66], [-0.29, 0.66]], x, y, r, true);
    },
    burnout: function (ctx, x, y, r, o) {
      if (!o.resting) return;
      const k = (o.t * 0.8) % 1;
      CD.textPath(ctx, "Z", x + 0.6 * r, y - (0.9 + k * 0.5) * r, 0.42 * r, "center");
      CD.textPath(ctx, "Z", x + 1.0 * r, y - (1.35 + k * 0.5) * r, 0.3 * r, "center");
    },
    badback: function (ctx, x, y, r) {
      poly(ctx, [[-0.82, -0.08], [0.82, -0.08]], x, y, r); poly(ctx, [[-0.86, 0.17], [0.86, 0.17]], x, y, r);
      poly(ctx, [[-0.12, -0.13], [0.12, -0.13], [0.12, 0.22], [-0.12, 0.22]], x, y, r, true);
    },
    replyall: function (ctx, x, y, r) {
      poly(ctx, [[-0.12, 0.02], [-0.36, 0.2], [-0.12, 0.38]], x, y, r);
      ctx.moveTo(x - 0.34 * r, y + 0.2 * r); ctx.lineTo(x + 0.12 * r, y + 0.2 * r);
      ctx.quadraticCurveTo(x + 0.36 * r, y + 0.2 * r, x + 0.36 * r, y + 0.48 * r);
    },
    copy: function () {},
    kid: function (ctx, x, y, r) { poly(ctx, [[-0.5, -0.62], [0.3, -0.62], [0.05, -1.0]], x, y, r, true); },
    circleback: function (ctx, x, y, r, o) {
      const a0 = o.t * 3, a1 = a0 + 4.4, R = 1.3 * r;
      arc(ctx, x, y, R, a0, a1);
      const ex = x + Math.cos(a1) * R, ey = y + Math.sin(a1) * R, ta = a1 + Math.PI / 2;
      ctx.moveTo(ex + Math.cos(ta - 2.5) * 0.3 * r, ey + Math.sin(ta - 2.5) * 0.3 * r); ctx.lineTo(ex, ey);
      ctx.lineTo(ex + Math.cos(ta + 2.5) * 0.3 * r, ey + Math.sin(ta + 2.5) * 0.3 * r);
    },
    plusone: function (ctx, x, y, r, o) {
      const hx = o.sad ? -0.42 : 0.12, hy = o.sad ? -0.8 : -1.0, h = 0.17;
      poly(ctx, [[hx, hy + h], [hx - h, hy - h * 0.2], [hx - h * 0.5, hy - h * 0.8], [hx, hy - h * 0.3], [hx + h * 0.5, hy - h * 0.8], [hx + h, hy - h * 0.2]], x, y, r, true);
      if (o.sad) { const k = (o.t * 1.2) % 1; poly(ctx, [[-0.3, 0.12 + k * 0.4], [-0.36, 0.24 + k * 0.4], [-0.24, 0.24 + k * 0.4]], x, y, r, true); }
    },
    helicopter: function (ctx, x, y, r, o) {
      arc(ctx, x, y - 0.42 * r, 0.42 * r, Math.PI, 0); ctx.lineTo(x - 0.42 * r, y - 0.42 * r);
      poly(ctx, [[0, -0.84], [0, -1.02]], x, y, r);
      const w = Math.cos(o.t * 22) * 0.9;
      poly(ctx, [[-w, -1.02], [w, -1.02]], x, y, r);
    },
    bestman: function (ctx, x, y, r) {
      poly(ctx, [[-0.26, 0.06], [0, 0.18], [-0.26, 0.3]], x, y, r, true);
      poly(ctx, [[0.26, 0.06], [0, 0.18], [0.26, 0.3]], x, y, r, true);
      circ(ctx, x - 0.95 * r, y - 0.06 * r, 0.13 * r);
    },
    mortgage: function (ctx, x, y, r, o) {
      const s = r / 105;
      // The attic window shows a slowly turning percent sign.
      circ(ctx, x, y - 0.58 * 80 * s, 17 * s);
      ctx.save(); ctx.translate(x, y - 0.58 * 80 * s); ctx.rotate(o.t * 0.8);
      CD.textPath(ctx, "%", 0, 0, 16 * s, "center");
      ctx.restore();
      // Engine flames.
      for (let i = 0; i < 2; i++) {
        const ey = y + (i ? 0.585 : 0.125) * 80 * s, f = 18 + Math.random() * 14;
        ctx.moveTo(x + 1.18 * 105 * s, ey - 8 * s); ctx.lineTo(x + (1.18 * 105 + f) * s, ey); ctx.lineTo(x + 1.18 * 105 * s, ey + 8 * s);
      }
    }
  };
  // The objects added on 9 Dec 2026 were designed for the flat look; in the ?neon look they borrow an alien's shape.
  [["pigeon", "kid"], ["umbrella", "circleback"], ["laptop", "burnout"], ["cooler", "badback"], ["drone", "circleback"],
    ["speaker", "badback"], ["mower", "grunt"], ["carseat", "grunt"], ["minivan", "mortgage"]].forEach(function (a) {
    BODY[a[0]] = BODY[a[1]]; PROP[a[0]] = PROP[a[1]]; LOOK[a[0]] = LOOK[a[1]];
  });

  CD.drawSprite = function (ctx, type, x, y, r, o) {
    o = o || {};
    const look = LOOK[type] || ["white", "sunny"], lw = o.lw || 1.5;
    ctx.beginPath();
    BODY[type](ctx, x, y, r, o);
    CD.glow(ctx, o.col || COL[look[0]], lw);
    ctx.beginPath();
    PROP[type](ctx, x, y, r, o);
    CD.glow(ctx, o.col || COL[look[1]], lw * 0.85);
    if (o.shield) {
      ctx.beginPath(); ctx.setLineDash([3, 4]);
      circ(ctx, x, y, r * 1.45);
      CD.glow(ctx, COL.sunny, lw * 0.7); ctx.setLineDash([]);
    }
  };

  // ---- The player's fighter: forward-swept wings, cockpit, twin engines. bank -1..1 tilts the wings. ----
  CD.drawShip = function (ctx, x, y, r, o) {
    o = o || {};
    const b = o.bank || 0;
    const wy = function (uy) { return uy < 0 ? uy * (1 - b * 0.35) : uy * (1 + b * 0.35); };
    const P = function (pts, close) {
      ctx.moveTo(x + pts[0][0] * r, y + wy(pts[0][1]) * r);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(x + pts[i][0] * r, y + wy(pts[i][1]) * r);
      if (close) ctx.lineTo(x + pts[0][0] * r, y + wy(pts[0][1]) * r);
    };
    ctx.beginPath();
    P([[1.15, 0], [0.4, -0.16], [-0.7, -0.2], [-0.9, -0.1], [-0.9, 0.1], [-0.7, 0.2], [0.4, 0.16]], true);
    P([[-0.15, -0.18], [0.25, -0.95], [-0.05, -0.95], [-0.62, -0.2]]);
    P([[-0.15, 0.18], [0.25, 0.95], [-0.05, 0.95], [-0.62, 0.2]]);
    P([[0.1, -0.95], [0.55, -0.95]]); P([[0.1, 0.95], [0.55, 0.95]]);
    CD.glow(ctx, o.col || COL.ship, o.lw || 1.6);
    ctx.beginPath();
    P([[0.6, 0], [0.3, -0.09], [0.0, -0.08], [0.0, 0.08], [0.3, 0.09]], true);
    CD.glow(ctx, COL.cyan, (o.lw || 1.6) * 0.8);
    // Twin engine flames.
    ctx.beginPath();
    for (let i = -1; i <= 1; i += 2) {
      const f = 0.35 + Math.random() * 0.35;
      P([[-0.9, i * 0.06], [-0.9 - f, i * 0.1]]);
    }
    CD.glow(ctx, COL.sunny, (o.lw || 1.6) * 0.9);
  };

  // ---- Coffee: the power-up ----
  CD.drawCoffee = function (ctx, x, y, r, t) {
    ctx.beginPath();
    poly(ctx, [[-0.5, -0.35], [0.5, -0.35], [0.38, 0.6], [-0.38, 0.6]], x, y, r, true);
    arc(ctx, x + 0.5 * r, y + 0.05 * r, 0.24 * r, -Math.PI / 2, Math.PI / 2);
    CD.glow(ctx, COL.ship, 1.4);
    ctx.beginPath();
    for (let i = 0; i < 2; i++) {
      const sx = x + (-0.18 + i * 0.36) * r, w = Math.sin(t * 5 + i * 2) * 0.12 * r;
      ctx.moveTo(sx, y - 0.5 * r); ctx.quadraticCurveTo(sx + w + 0.15 * r, y - 0.75 * r, sx - w, y - 1.0 * r);
    }
    CD.glow(ctx, COL.white, 1);
  };
})();
