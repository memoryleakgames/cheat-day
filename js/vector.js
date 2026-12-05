/* Cheat Day – vector drawing: glowing lines, enemy shapes, a stroke font, cartoon heads.
   Shapes are polylines in unit space (-1..1), scaled by a radius. Glow = a wide faint stroke under a thin bright one
   (no canvas blur, so phones stay smooth). */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});

  CD.COL = {
    bg: "#05060A", ship: "#80FF84", shot: "#3DA5F4", grape: "#9C84FF", cyan: "#3DF2FF", coral: "#FF6B57",
    sunny: "#FFC845", magenta: "#FF3DCB", white: "#F4F7FF", grid: "#7A5CFF"
  };

  function parse(defs) {
    return defs.map(function (s) { return s.split(" ").map(function (p) { return p.split(",").map(Number); }); });
  }

  CD.SHAPES = {
    ship: parse(["-1,-0.7 1,0 -1,0.7 -0.55,0 -1,-0.7", "-0.25,-0.22 0.35,0 -0.25,0.22"]),
    bubble: parse(["-1,-0.6 1,-0.6 1,0.45 -0.3,0.45 -0.7,0.85 -0.65,0.45 -1,0.45 -1,-0.6"]),
    envelope: parse(["-1,-0.65 1,-0.65 1,0.65 -1,0.65 -1,-0.65", "-1,-0.65 0,0.1 1,-0.65"]),
    handset: parse(["-1,0.15 -0.85,-0.4 -0.5,-0.6 0.5,-0.6 0.85,-0.4 1,0.15 0.62,0.32 0.45,-0.05 -0.45,-0.05 -0.62,0.32 -1,0.15"]),
    flip: parse(["-0.45,-0.75 0.45,-0.75 0.45,0.75 -0.45,0.75 -0.45,-0.75", "0.3,-0.75 0.3,-1.05", "-0.2,-0.3 0.2,-0.3"]),
    flipOpen: parse(["-0.45,0 0.45,0 0.45,1 -0.45,1 -0.45,0", "-0.45,-0.05 -0.45,-1 0.45,-1 0.45,-0.05",
      "-0.3,-0.85 0.3,-0.85 0.3,-0.3 -0.3,-0.3 -0.3,-0.85", "-0.25,0.3 0.25,0.3", "-0.25,0.55 0.25,0.55", "-0.25,0.8 0.25,0.8"]),
    typing: parse(["-1,-0.55 1,-0.55 1,0.45 -0.5,0.45 -0.85,0.8 -0.8,0.45 -1,0.45 -1,-0.55"]),
    signal: parse(["-0.75,0.8 -0.75,0.45", "-0.25,0.8 -0.25,0.1", "0.25,0.8 0.25,-0.3", "0.75,0.8 0.75,-0.75"]),
    hull: parse(["-1,-0.35 -0.6,-0.8 0.6,-0.8 1,-0.35 1,0.35 0.6,0.8 -0.6,0.8 -1,0.35 -1,-0.35",
      "-0.6,-0.8 -0.7,-1.15", "0.2,-0.8 0.35,-1.2", "-1,0 -1.18,0", "0.55,-0.45 0.85,-0.2 0.85,0.2 0.55,0.45"])
  };

  // Add a shape to the current path. sx/sy scale (negative sx mirrors).
  CD.shapePath = function (ctx, shape, x, y, sx, sy) {
    const polys = CD.SHAPES[shape];
    for (let i = 0; i < polys.length; i++) {
      const p = polys[i];
      ctx.moveTo(x + p[0][0] * sx, y + p[0][1] * sy);
      for (let j = 1; j < p.length; j++) ctx.lineTo(x + p[j][0] * sx, y + p[j][1] * sy);
    }
  };

  // Stroke the current path with a glow. w = core line width.
  CD.glow = function (ctx, col, w) {
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.22; ctx.lineWidth = w * 3.6; ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = w; ctx.stroke();
  };

  // ---- Stroke font: glyphs on a 4 x 6 grid (y down). ----
  const FONT = {};
  const FDEF = {
    A: ["0,6 0,2 2,0 4,2 4,6", "0,3.5 4,3.5"], B: ["0,0 0,6 3,6 4,5 4,4 3,3 0,3", "0,0 3,0 4,1 4,2 3,3"],
    C: ["4,0 0,0 0,6 4,6"], D: ["0,0 0,6 2,6 4,4 4,2 2,0 0,0"], E: ["4,0 0,0 0,6 4,6", "0,3 3,3"], F: ["4,0 0,0 0,6", "0,3 3,3"],
    G: ["4,1 4,0 0,0 0,6 4,6 4,3 2,3"], H: ["0,0 0,6", "4,0 4,6", "0,3 4,3"], I: ["1,0 3,0", "2,0 2,6", "1,6 3,6"],
    J: ["4,0 4,6 1,6 0,5"], K: ["0,0 0,6", "4,0 0,3 4,6"], L: ["0,0 0,6 4,6"], M: ["0,6 0,0 2,3 4,0 4,6"],
    N: ["0,6 0,0 4,6 4,0"], O: ["0,0 4,0 4,6 0,6 0,0"], P: ["0,6 0,0 4,0 4,3 0,3"], Q: ["0,0 4,0 4,6 0,6 0,0", "2.5,4.5 4,6.5"],
    R: ["0,6 0,0 4,0 4,3 0,3", "1.5,3 4,6"], S: ["4,0 0,0 0,3 4,3 4,6 0,6"], T: ["0,0 4,0", "2,0 2,6"], U: ["0,0 0,6 4,6 4,0"],
    V: ["0,0 2,6 4,0"], W: ["0,0 1,6 2,3 3,6 4,0"], X: ["0,0 4,6", "4,0 0,6"], Y: ["0,0 2,3 4,0", "2,3 2,6"], Z: ["0,0 4,0 0,6 4,6"],
    0: ["0,0 4,0 4,6 0,6 0,0", "4,0 0,6"], 1: ["1,1 2,0 2,6", "1,6 3,6"], 2: ["0,0 4,0 4,3 0,3 0,6 4,6"],
    3: ["0,0 4,0 4,6 0,6", "1,3 4,3"], 4: ["0,0 0,3 4,3", "4,0 4,6"], 5: ["4,0 0,0 0,3 4,3 4,6 0,6"],
    6: ["4,0 0,0 0,6 4,6 4,3 0,3"], 7: ["0,0 4,0 1,6"], 8: ["0,0 4,0 4,6 0,6 0,0", "0,3 4,3"], 9: ["4,3 0,3 0,0 4,0 4,6 0,6"],
    "!": ["2,0 2,4", "2,5.4 2,6"], "?": ["0,1 0,0 4,0 4,3 2,3 2,4", "2,5.4 2,6"], ".": ["2,5.4 2,6"], ",": ["2,5 1,7"],
    "'": ["2,0 2,2"], "-": ["1,3 3,3"], "+": ["1,3 3,3", "2,2 2,4"], ":": ["2,1.4 2,2", "2,4.4 2,5"], "/": ["4,0 0,6"],
    "@": ["4,6 0,6 0,0 4,0 4,4 2,4 2,2 4,2"], "$": ["4,1 0,1 0,3 4,3 4,5 0,5", "2,0 2,6"],
    "%": ["0,6 4,0", "0,0 1,0 1,1 0,1 0,0", "3,5 4,5 4,6 3,6 3,5"], "*": ["2,1 2,5", "0,2 4,4", "4,2 0,4"]
  };
  Object.keys(FDEF).forEach(function (k) { FONT[k] = parse(FDEF[k]); });

  // Width of a string in the stroke font at glyph height `size`.
  CD.textWidth = function (s, size) {
    const n = String(s).length;
    return n ? (n * 0.92 - 0.25) * size : 0;
  };

  // Add text to the current path. align: "left" | "center" | "right"; y is the vertical centre.
  CD.textPath = function (ctx, s, x, y, size, align) {
    s = String(s).toUpperCase();
    const u = size / 6, adv = size * 0.92, w = CD.textWidth(s, size);
    let left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    const top = y - size / 2;
    for (let i = 0; i < s.length; i++) {
      const g = FONT[s[i]];
      if (g) {
        for (let a = 0; a < g.length; a++) {
          const p = g[a];
          ctx.moveTo(left + p[0][0] * u, top + p[0][1] * u);
          for (let b = 1; b < p.length; b++) ctx.lineTo(left + p[b][0] * u, top + p[b][1] * u);
        }
      }
      left += adv;
    }
  };

  // A cartoon head (big-head mode): circle, eyes, grin.
  CD.headPath = function (ctx, x, y, r) {
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
    const er = Math.max(1.5, r * 0.13);
    ctx.moveTo(x - r * 0.32 + er, y - r * 0.2); ctx.arc(x - r * 0.32, y - r * 0.2, er, 0, Math.PI * 2);
    ctx.moveTo(x + r * 0.32 + er, y - r * 0.2); ctx.arc(x + r * 0.32, y - r * 0.2, er, 0, Math.PI * 2);
    ctx.moveTo(x + r * 0.52 * Math.cos(Math.PI * 0.82), y + r * 0.05 + r * 0.52 * Math.sin(Math.PI * 0.82)); ctx.arc(x, y + r * 0.05, r * 0.52, Math.PI * 0.82, Math.PI * 0.18, true);
  };

  CD.circlePath = function (ctx, x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); };
})();
