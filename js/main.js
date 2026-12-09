/* Cheat Day – screens, input (keys, mouse, touch, typed cheat codes), the frame loop, trophies and sharing.
   States (body class st-*): title, play, pause, cheats, clear, continue, results, trophies, field.
   Console helpers for testing: CD.debug.stage(n), .boss(), .win(), .die(). */
(function () {
  "use strict";
  const CD = window.CD, TX = CD.TEXT, T = CD.TUNING;
  const SITE_URL = "https://memoryleakgames.com/cheat-day/";
  const $ = function (id) { return document.getElementById(id); };
  const canvas = $("game"), ctx = canvas.getContext("2d");

  // ---- Saved data (browser only) ----
  const store = {
    get: function (k, d) { try { const v = localStorage.getItem("cheatday." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("cheatday." + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  let trophies = store.get("trophies", []);
  let best = store.get("best", 0);
  const met = store.get(CD.FLAT ? "met-flat" : "met", {});   // field guide: aliens met (the run marks them, we save)

  // ---- Touch / orientation ----
  const coarse = window.matchMedia("(pointer: coarse)");
  let touch = coarse.matches;
  document.body.classList.toggle("touch", touch);
  document.body.classList.toggle("flat", !!CD.FLAT);
  window.addEventListener("touchstart", function () { touch = true; document.body.classList.add("touch"); syncButtons(); }, { once: true, passive: true });

  function checkOrientation() {
    const vv = window.visualViewport, w = vv ? vv.width : innerWidth, h = vv ? vv.height : innerHeight;
    const portrait = touch && h > w * 1.1;
    document.body.classList.toggle("portrait", portrait);
    if (portrait && state === "play") pause();
  }

  // ---- Canvas size: the world is 360 units tall, its width follows the screen ----
  let scale = 1, cssScale = 1, worldW = 640;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    scale = canvas.height / T.H; cssScale = innerHeight / T.H;
    worldW = canvas.width / scale;
    if (run) run.W = worldW;
    if (demo) demo.W = worldW;
    checkOrientation();
  }
  const recheck = function () { resize(); setTimeout(resize, 250); setTimeout(resize, 800); };
  window.addEventListener("resize", recheck);
  window.addEventListener("orientationchange", recheck);

  // ---- Game objects ----
  const cheats = {};
  TX.cheats.forEach(function (c) { cheats[c.id] = false; });
  let run = null, demo = null, state = "title", cheatsReturn = "title", runTrophies = [];

  function newDemo() {
    demo = new CD.Run({ demo: true });
    demo.W = worldW;
    demo.start(Math.floor(Math.random() * 3));
    demo.age = 0;
  }

  // ---- Screens ----
  const SCREENS = { title: "s-title", pause: "s-pause", cheats: "s-cheats", clear: "s-clear", continue: "s-continue", results: "s-results",
    trophies: "s-trophies", field: "s-field" };
  function show(s) {
    state = s;
    document.body.className = document.body.className.replace(/\bst-\w+/g, "").trim() + " st-" + s;
    Object.keys(SCREENS).forEach(function (k) { $(SCREENS[k]).hidden = k !== s; });
    $("hud").hidden = !(s === "play" || s === "pause" || s === "continue");
    syncButtons();
    const focus = { title: "start-btn", pause: "resume-btn", cheats: "cheats-close", continue: "continue-btn", results: "share-btn",
      trophies: "trophies-back", field: "field-back" }[s];
    if (focus && !touch) setTimeout(function () { const el = $(focus); if (el && !el.closest("[hidden]")) el.focus({ preventScroll: true }); }, 30);
  }
  function syncButtons() {
    $("pause-btn").hidden = state !== "play";
    $("bomb-btn").hidden = !(touch && state === "play");
  }

  function showTitle() {
    run = null;
    if (!demo) newDemo();
    $("t-dek").textContent = TX.dek;
    $("t-how").textContent = touch ? TX.how + " " + TX.touchHow : TX.how;
    $("t-keys").textContent = TX.keys;
    $("field-btn").textContent = TX.fieldBtn;
    $("bomb-btn").innerHTML = TX.bombLabel;
    $("best-line").textContent = best ? TX.results.best + ": " + best.toLocaleString() + "*" : "";
    CD.sound.music(null);
    clearAnnounce();
    show("title");
  }

  // Which boss waits at the end of this run: The Mortgage until you've paid it off once; after that, one run in
  // three it's The Minivan instead. Add ?boss=minivan (or mortgage) to the address to pick one for testing.
  function pickBoss() {
    const q = /[?&]boss=(minivan|mortgage)/.exec(location.search);
    if (q) return q[1];
    return trophies.indexOf("legend") >= 0 && Math.random() < 1 / 3 ? "minivan" : "mortgage";
  }

  function startRun() {
    CD.sound.unlock();
    run = new CD.Run({ cheats: cheats, met: met, onEvent: onEvent, boss: pickBoss() });
    run.W = worldW;
    runTrophies = [];
    show("play");
    run.start(0);
  }

  function pause() {
    if (state !== "play") return;
    show("pause");
    CD.sound.musicDuck(true);
  }
  function resume() { show("play"); CD.sound.musicDuck(false); }

  function openCheats() {
    if (state === "cheats") return closeCheats();
    if (state === "results" || state === "trophies" || state === "field") return;
    cheatsReturn = state === "play" ? "play" : state;
    if (state === "continue") stopCountdown();
    renderCheats();
    show("cheats");
    CD.sound.musicDuck(true);
  }
  function closeCheats() {
    CD.sound.musicDuck(false);
    if (cheatsReturn === "continue") { showContinue(); return; }
    show(cheatsReturn === "pause" ? "pause" : cheatsReturn);
  }

  // ---- The cheats menu ----
  const CODE_GLYPH = { U: "↑", D: "↓", L: "←", R: "→" };
  function codeText(code) { return code.map(function (k) { return CODE_GLYPH[k] || k; }).join(" "); }

  function renderCheats() {
    $("c-title").textContent = TX.cheatsTitle;
    $("c-dek").textContent = TX.cheatsDek;
    $("c-hint").textContent = touch ? "" : TX.cheatsTypeHint;
    const grid = $("cheat-grid");
    grid.textContent = "";
    TX.cheats.forEach(function (c) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sw"; b.setAttribute("role", "switch");
      b.setAttribute("aria-checked", cheats[c.id] ? "true" : "false");
      b.innerHTML = '<span class="nm"></span><span class="cd"></span><span class="ds"></span><span class="tg"></span>';
      b.querySelector(".nm").textContent = c.emoji + " " + c.name;
      b.querySelector(".cd").textContent = codeText(c.code);
      b.querySelector(".ds").textContent = c.desc;
      b.querySelector(".tg").textContent = cheats[c.id] ? "ON" : "OFF";
      b.addEventListener("click", function () { toggleCheat(c.id, false); });
      grid.appendChild(b);
    });
  }

  function toggleCheat(id, typed) {
    const c = TX.cheats.find(function (x) { return x.id === id; });
    const on = !cheats[id];
    if (run && (state === "play" || state === "pause" || state === "continue" || state === "clear" || (state === "cheats" && cheatsReturn !== "title"))) run.setCheat(id, on);
    else cheats[id] = on;
    // Dead and waiting for Continue? God mode or 99 lives brings you straight back.
    if (on && (id === "god" || id === "lives") && run && run.state === "continue") {
      stopCountdown();
      run.revive();
      if (state === "continue") show("play");
      if (state === "cheats" && cheatsReturn === "continue") cheatsReturn = "play";
    }
    if (on) CD.sound.cheat(); else CD.sound.cheatOff();
    if (id === "slow") CD.sound.slow(on);
    toast((on ? TX.cheatOn : TX.cheatOff) + c.name, "cheat");
    if (typed) unlockTrophy("codetalker");
    if (state === "cheats") renderCheats();
    checkTrophies();
  }

  // Typed codes: arrows become U D L R, other keys their capital letter.
  let codeBuf = [];
  function codeKey(e) {
    const map = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" };
    let k = map[e.key] || (e.key && e.key.length === 1 ? e.key.toUpperCase() : null);
    if (!map[e.key] && "UDLR".indexOf(k) >= 0) k = "key" + k; // the letters U D L R must not count as arrows
    if (!k) return;
    codeBuf.push(k);
    if (codeBuf.length > 10) codeBuf.shift();
    for (let i = 0; i < TX.cheats.length; i++) {
      const code = TX.cheats[i].code;
      if (codeBuf.length >= code.length && codeBuf.slice(-code.length).join("") === code.join("")) {
        codeBuf = [];
        toggleCheat(TX.cheats[i].id, true);
        return;
      }
    }
  }

  // ---- Announcer and toasts ----
  let annTimer = null;
  function announce(text, sub, ms) {
    const el = $("announce");
    el.textContent = text;
    if (sub) { const s = document.createElement("small"); s.textContent = sub; el.appendChild(s); }
    el.classList.add("show");
    clearTimeout(annTimer);
    annTimer = setTimeout(function () { el.classList.remove("show"); }, ms || 2000);
  }
  function clearAnnounce() { clearTimeout(annTimer); $("announce").classList.remove("show"); }
  function toast(text, kind) {
    const el = document.createElement("div");
    el.className = "toast " + (kind || ""); el.textContent = text;
    const box = $("toasts");
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { el.remove(); }, 2200);
  }
  const pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };

  // ---- Game events ----
  function onEvent(name, d) {
    const S = CD.sound;
    if (name === "shoot") S.shoot();
    else if (name === "boom") S.boom(d.big);
    else if (name === "ring") S.ring();
    else if (name === "bomb") { S.bomb(); checkTrophies(); }
    else if (name === "pickup") { S.pickup(); checkTrophies(); }
    else if (name === "stageStart") {
      const st = CD.stageText(run, d.index);
      announce(st.intro, st.sub, 2200);
      S.music(CD.STAGES[d.index].music);
    } else if (name === "stageClear") {
      S.clear();
      checkTrophies();
      setTimeout(function () { if (run && run.state === "clear" && state === "play") showClear(); }, 1100);
    } else if (name === "meet") {
      store.set(CD.FLAT ? "met-flat" : "met", met);
      if (d.intro) showIntro(d.type);
      checkTrophies();
    } else if (name === "bossPhase") {
      const lines = run && run.bossKind === "minivan" ? TX.announce.bossVan : TX.announce.boss;
      if (d.phase === 1) setTimeout(function () { if (run && run.stage === 3) announce(lines[0], "", 2400); }, 2300);
      else announce(lines[d.phase - 1], "", 2400);
      if (d.phase === 2 && !(run && run.bossKind === "minivan")) { S.hold(); S.music("hold"); }
      if (d.phase === 3) S.music("boss");
    } else if (name === "lifeLost") S.death();
    else if (name === "death") {
      S.death(); S.music(null);
      checkTrophies();
      deathAt = performance.now();   // the frame loop shows Continue? 1.1 s later, once we're back in play
    } else if (name === "won") {
      S.music(null); S.win();
      announce(TX.announce.won, "", 2800);
      checkTrophies();
      setTimeout(function () { if (run && run.state === "won") showResults(true); }, 3000);
    }
  }

  // ---- A new alien's intro card ----
  function showIntro(type) {
    const e = CD.enemyText(type);
    clearAnnounce();   // the stage banner would sit on top of the big alien
    $("i-kicker").textContent = TX.introKicker;
    $("i-name").textContent = e.name;
    $("i-line").textContent = e.line;
    $("i-stat").textContent = e.stat;
    $("i-more").textContent = e.more || "";
    $("i-go").textContent = TX.introGo;
    $("intro").hidden = false;
    if (!touch) setTimeout(function () { if (!$("intro").hidden) $("i-go").focus({ preventScroll: true }); }, T.INTRO_MIN * 1000);
  }
  // Tap, click or key: let the alien shrink back and carry on.
  function dismissIntro() {
    if (run && run.skipIntro()) { $("intro").hidden = true; CD.sound.click(); }
  }

  // ---- Stage clear card ----
  let nextTimer = null;
  function showClear() {
    const r = run, C = TX.clear, n = r.stage + 1;
    clearAnnounce();
    const used = TX.cheats.filter(function (c) { return r.stageUsed[c.id]; });
    $("sc-kicker").textContent = C.kicker(n);
    $("sc-line").textContent = pick(TX.announce.clear);
    $("sc-score").textContent = C.bonus + ": +" + (r.score - r.stageScore).toLocaleString() + "*";
    $("sc-cheats").textContent = used.length ? C.cheats + " " + used.map(function (c) { return c.emoji; }).join(" ") : C.clean;
    const nb = $("next-btn");
    nb.textContent = C.next(CD.stageText(run, n).name);
    $("sc-cheats-btn").textContent = C.openCheats;
    // A short wait, so someone mashing the bomb key doesn't skip the card.
    nb.disabled = true;
    clearTimeout(nextTimer);
    nextTimer = setTimeout(function () { nb.disabled = false; if (!touch && state === "clear") nb.focus({ preventScroll: true }); }, 900);
    show("clear");
  }
  function nextStage() {
    if (!run || run.state !== "clear" || $("next-btn").disabled) return;
    CD.sound.click();
    show("play");
    run.nextStage();
  }

  // ---- Field guide ----
  function fieldIds() { return CD.FLAT ? CD.FLAT_IDS : Object.keys(TX.enemies); }
  function showField(back) {
    $("field-back").dataset.back = back;
    $("f-title").textContent = TX.fieldTitle;
    $("f-dek").textContent = CD.FLAT ? TX.fieldDekFlat : TX.fieldDek;
    const list = $("field-list"), ids = fieldIds();
    list.textContent = "";
    let n = 0;
    ids.forEach(function (id) {
      const e = CD.enemyText(id), got = !!met[id];
      if (got) n++;
      const li = document.createElement("li");
      if (got) li.className = "got";
      const cv = document.createElement("canvas");
      cv.width = 128; cv.height = 128;
      li.appendChild(cv);
      li.insertAdjacentHTML("beforeend", "<b></b><small></small><span class=\"st\"></span>");
      li.querySelector("b").textContent = got ? e.name : "???";
      li.querySelector("small").textContent = got ? e.line : TX.fieldUnknown;
      const st = li.querySelector(".st");
      if (got) st.textContent = e.stat; else st.remove();
      list.appendChild(li);
      const c = cv.getContext("2d");
      c.fillStyle = CD.FLAT ? "#D2D6D9" : CD.COL.bg; c.fillRect(0, 0, 128, 128);
      c.lineCap = "round"; c.lineJoin = "round";
      const boss = id === "mortgage" || id === "house", r = boss ? 46 : 40;
      c.translate(64, boss ? 70 : 68);
      if (CD.FLAT) {
        if (!got) c.globalAlpha = 0.25;
        CD.drawFlatSprite(c, id, 0, 0, r, { t: 1.3, lw: 2.6 });
        c.globalAlpha = 1;
      } else if (got) CD.drawSprite(c, id, 0, 0, r, { t: 1.3, lw: 3 });
      else { c.globalAlpha = 0.35; CD.drawSprite(c, id, 0, 0, r, { t: 1.3, lw: 3, col: "#4C5966" }); c.globalAlpha = 1; }
    });
    $("f-count").textContent = n + "/" + ids.length;
    show("field");
    // The bosses are painted images: once a met boss's art has loaded, draw the guide again with it.
    if (CD.FLAT) [["house", "house"], ["minivan", "minivan"]].forEach(function (k) {
      if (met[k[0]] && !CD.bossArtReady(k[1])) CD.loadBossArt(k[1], function () { if (state === "field") showField(back); });
    });
  }

  // ---- Continue ----
  let deathAt = 0;
  let countT = null, count = 10;
  function showContinue() {
    count = 10;
    $("k-count").textContent = count;
    $("k-line").textContent = pick(TX.continueLines);
    show("continue");
    stopCountdown();
    countT = setInterval(function () {
      count--;
      $("k-count").textContent = Math.max(0, count);
      CD.sound.tick();
      if (count <= 0) { stopCountdown(); showResults(false); }
    }, 1000);
  }
  function stopCountdown() { clearInterval(countT); countT = null; }
  function doContinue() { stopCountdown(); CD.sound.click(); show("play"); run.continueStage(); }

  // ---- Trophies ----
  function earned(r) {
    const won = r.state === "won", f = r.flags, used = Object.keys(r.used).length;
    return {
      legend: won, hardway: won && used === 0, resourceful: used >= TX.cheats.length, flawless: won && f.wonGod,
      construct: won && f.btWhole, maincharacter: f.mainCharacter, dnd: f.dndClear, tiny: won && f.wonTiny,
      declined: r.bombsUsed >= 10, nevergaveup: r.continues >= 10, unknown: f.unknown, showingoff: f.cleanStage0,
      expired: won && f.bossTime > 0 && f.bossTime < 60, fullsignal: f.fullSignal,
      fieldguide: fieldIds().every(function (id) { return met[id]; })
    };
  }
  function unlockTrophy(id) {
    if (trophies.indexOf(id) >= 0) return;
    trophies.push(id); store.set("trophies", trophies);
    if (runTrophies.indexOf(id) < 0) runTrophies.push(id);
    const t = TX.trophies.find(function (x) { return x.id === id; });
    toast(TX.trophyNew + t.name, "trophy");
    CD.sound.trophy();
  }
  function checkTrophies() {
    if (!run) return;
    const e = earned(run);
    Object.keys(e).forEach(function (id) { if (e[id]) unlockTrophy(id); });
  }
  function showTrophies(back) {
    $("trophies-back").dataset.back = back;
    const list = $("trophy-list");
    list.textContent = "";
    TX.trophies.forEach(function (t) {
      const li = document.createElement("li"), got = trophies.indexOf(t.id) >= 0;
      if (got) li.className = "got";
      li.innerHTML = "<b></b><small></small>";
      li.querySelector("b").textContent = (got ? "🏆 " : "🔒 ") + t.name;
      li.querySelector("small").textContent = t.how;
      list.appendChild(li);
    });
    $("tr-count").textContent = trophies.length + "/" + TX.trophies.length;
    show("trophies");
  }

  // ---- Results ----
  let lastResult = null;
  function fmtTime(s) { s = Math.round(s); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function showResults(won) {
    stopCountdown();
    CD.sound.music(null);
    clearAnnounce();
    const r = run, used = r.usedList(), R = TX.results;
    const newBest = r.score > best;
    if (newBest) { best = r.score; store.set("best", best); }
    const line = won ? (used.length ? pick(R.wonCheats) : R.wonClean) : pick(R.lost);
    $("r-kicker").textContent = won ? R.wonKicker : R.lostKicker;
    $("r-line").textContent = line;
    $("r-score").textContent = r.score.toLocaleString();
    const stats = [(won ? "Time " : "Got to " + CD.stageText(r, r.stage).name + " · Time ") + fmtTime(r.runTime),
      "Continues " + r.continues, "Bombs " + r.bombsUsed];
    $("r-stats").textContent = stats.join(" · ") + (newBest ? " · " + R.newBest : "");
    $("r-cheats").textContent = used.length ? used.map(function (c) { return c.emoji; }).join(" ") : "";
    $("r-cheats").title = used.map(function (c) { return c.name; }).join(", ");
    const ul = $("r-new");
    ul.textContent = "";
    runTrophies.forEach(function (id) {
      const li = document.createElement("li");
      li.textContent = "🏆 " + TX.trophies.find(function (x) { return x.id === id; }).name;
      ul.appendChild(li);
    });
    $("r-fine").textContent = won ? R.fine : R.fine + " " + R.lostFine;
    $("r-status").textContent = "";
    $("share-btn").textContent = canShareSheet() ? "Share ▶" : "Copy result";
    lastResult = { won: won, score: r.score, used: used, line: line, stage: r.stage, time: r.runTime, continues: r.continues, bossKind: r.bossKind };
    CD.fontsReady().then(function () {
      CD.drawShare($("share-card"), shareInfo());
    });
    if (!demo) newDemo();
    show("results");
  }

  // ---- Sharing ----
  function canShareSheet() { return !!navigator.share && touch; }
  function shareText() {
    const r = lastResult, emo = r.used.map(function (c) { return c.emoji; }).join("");
    const first = r.won ? (r.bossKind === "minivan" ? TX.share.wonVan : TX.share.won) : TX.share.lost(CD.stageText(r, r.stage).name);
    const second = r.score.toLocaleString() + "* " + (emo || TX.share.clean);
    return first + "\n" + second + "\n" + TX.share.legit + "\n" + SITE_URL;
  }
  function shareInfo() {
    const r = lastResult;
    return {
      won: r.won, kicker: r.won ? TX.results.wonKicker : TX.share.lost(CD.stageText(r, r.stage).name).replace("Cheat Day: I made", "Made"),
      line: r.line, score: r.score.toLocaleString(), emoji: r.used.map(function (c) { return c.emoji; }).join(" "),
      stats: [["time", fmtTime(r.time)], ["continues", String(r.continues)], ["trophies", trophies.length + "/" + TX.trophies.length]],
      fine: TX.results.fine
    };
  }
  function status(t) { $("r-status").textContent = t; }
  function cardBlob() {
    return new Promise(function (resolve, reject) {
      try { $("share-card").toBlob(function (b) { b ? resolve(b) : reject(new Error("no image")); }, "image/png"); }
      catch (e) { reject(e); }
    });
  }
  function share() {
    CD.sound.click();
    const text = shareText();
    if (canShareSheet()) {
      cardBlob().then(function (blob) {
        const file = new File([blob], "cheat-day.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], text: text });
        return navigator.share({ text: text });
      }, function () { return navigator.share({ text: text }); }).catch(function (e) {
        if (e && e.name === "AbortError") return;
        copy(text);
      });
    } else copy(text);
  }
  function copy(text) {
    const done = function () { status(TX.share.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    function fallback() {
      const t = document.createElement("textarea");
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); done(); } catch (e) { status(TX.share.cantCopy); }
      t.remove();
    }
  }
  function saveImage() {
    CD.sound.click();
    cardBlob().then(function (blob) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "cheat-day.png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      status(TX.share.saved);
    }, function () { status(TX.share.cantSave); });
  }

  // ---- Input ----
  const keys = {};
  const input = { dx: 0, dy: 0, moveX: 0, moveY: 0, target: null, bomb: false };
  let mouseOn = false, dragId = null, dragX = 0, dragY = 0;
  const MOVE_KEYS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, a: 1, d: 1, w: 1, s: 1, A: 1, D: 1, W: 1, S: 1 };

  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    CD.sound.unlock();
    codeKey(e);
    const k = e.key;
    if (MOVE_KEYS[k]) { keys[k.length === 1 ? k.toLowerCase() : k] = true; mouseOn = false; if (state === "play") e.preventDefault(); }
    if (k === "c" || k === "C") { e.preventDefault(); openCheats(); return; }
    if (k === "m" || k === "M") { toggleMute(); return; }
    if (state === "play" && run && run.intro && (k === " " || k === "Enter" || k === "x" || k === "X" || k === "Escape")) { dismissIntro(); e.preventDefault(); return; }
    if (state === "play") {
      if (k === " " || k === "x" || k === "X") { input.bomb = true; e.preventDefault(); }
      else if (k === "p" || k === "P" || k === "Escape") { pause(); e.preventDefault(); }
    } else if (state === "pause" && (k === "p" || k === "P" || k === "Escape")) resume();
    else if (state === "cheats" && k === "Escape") closeCheats();
    else if (state === "trophies" && k === "Escape") $("trophies-back").click();
  });
  window.addEventListener("keyup", function (e) { const k = e.key; if (MOVE_KEYS[k]) keys[k.length === 1 ? k.toLowerCase() : k] = false; });
  window.addEventListener("blur", function () { for (const k in keys) keys[k] = false; pause(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });

  canvas.addEventListener("pointerdown", function (e) {
    CD.sound.unlock();
    if (state === "play" && run && run.intro) { dismissIntro(); return; }
    if (e.pointerType === "mouse") { mouseOn = true; setTarget(e); return; }
    if (dragId === null) { dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY; }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse") { mouseOn = true; setTarget(e); return; }
    if (e.pointerId !== dragId) return;
    input.moveX += (e.clientX - dragX) / cssScale; input.moveY += (e.clientY - dragY) / cssScale;
    dragX = e.clientX; dragY = e.clientY;
  });
  const endDrag = function (e) { if (e.pointerId === dragId) dragId = null; };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") input.target = null; });
  function setTarget(e) { input.target = { x: e.clientX / cssScale, y: e.clientY / cssScale }; }
  $("bomb-btn").addEventListener("pointerdown", function (e) { e.preventDefault(); input.bomb = true; });

  function readInput() {
    input.dx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
    input.dy = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    const out = { dx: input.dx, dy: input.dy, moveX: input.moveX, moveY: input.moveY, target: mouseOn && !input.dx && !input.dy ? input.target : null, bomb: input.bomb };
    input.moveX = 0; input.moveY = 0; input.bomb = false;
    return out;
  }

  // ---- HUD ----
  const hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function hud() {
    if (!run) return;
    const p = run.player;
    setText("h-score", run.score.toLocaleString());
    setText("h-stage", CD.stageText(run, run.stage).name);
    setText("h-lives", "♥ " + Math.max(0, p.lives));
    setText("h-bombs", "Bomb " + p.bombs);
    if (hudCache.bars !== p.power) {
      hudCache.bars = p.power;
      $("h-bars").innerHTML = [1, 2, 3, 4].map(function (i) { return '<i class="' + (i <= p.power ? "on" : "") + '"></i>'; }).join("");
      $("h-bars").setAttribute("aria-label", "Coffee " + p.power + " of 4");
    }
    $("bomb-btn").disabled = p.bombs <= 0 || !p.alive;
  }

  // ---- Frame loop ----
  let last = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    const inp = readInput();
    if (state === "play" && run) {
      run.update(dt, inp); hud();
      if (run.state === "continue" && performance.now() - deathAt > 1100) showContinue();
    }
    else if ((state === "continue" || state === "clear") && run) run.update(dt, {});
    if (!$("intro").hidden && !(run && run.intro && run.intro.hold)) $("intro").hidden = true;
    const showDemo = !run || state === "title" || state === "results" || state === "trophies";
    if (showDemo && demo) {
      demo.update(dt, {});
      demo.age += dt;
      if (demo.age > 45) newDemo();
      CD.render(ctx, demo, scale);
    } else if (run) CD.render(ctx, run, scale);
    requestAnimationFrame(frame);
  }

  // ---- Wiring ----
  $("start-btn").addEventListener("click", function () { CD.sound.click(); startRun(); });
  $("again-btn").addEventListener("click", function () { CD.sound.click(); startRun(); });
  $("trophies-btn").addEventListener("click", function () { CD.sound.click(); showTrophies("title"); });
  $("r-trophies-btn").addEventListener("click", function () { CD.sound.click(); showTrophies("results"); });
  $("trophies-back").addEventListener("click", function () {
    CD.sound.click();
    if ($("trophies-back").dataset.back === "results" && lastResult) show("results"); else showTitle();
  });
  $("intro").addEventListener("click", function (e) { e.stopPropagation(); dismissIntro(); });
  $("field-btn").addEventListener("click", function () { CD.sound.click(); showField("title"); });
  $("field-back").addEventListener("click", function () { CD.sound.click(); showTitle(); });
  $("next-btn").addEventListener("click", nextStage);
  $("sc-cheats-btn").addEventListener("click", function () { CD.sound.click(); openCheats(); });
  $("cheats-btn").addEventListener("click", function () { CD.sound.unlock(); CD.sound.click(); openCheats(); });
  $("cheats-close").addEventListener("click", function () { CD.sound.click(); closeCheats(); });
  $("pause-btn").addEventListener("click", function () { CD.sound.click(); pause(); });
  $("resume-btn").addEventListener("click", function () { CD.sound.click(); resume(); });
  $("quit-btn").addEventListener("click", function () { CD.sound.click(); showTitle(); });
  $("continue-btn").addEventListener("click", doContinue);
  $("k-cheats-btn").addEventListener("click", function () { CD.sound.click(); openCheats(); });
  $("giveup-btn").addEventListener("click", function () { CD.sound.click(); showResults(false); });
  $("share-btn").addEventListener("click", share);
  $("save-btn").addEventListener("click", saveImage);
  function toggleMute() { CD.sound.setMuted(!CD.sound.muted); syncMute(); }
  function syncMute() {
    $("mute-btn").setAttribute("aria-pressed", CD.sound.muted ? "true" : "false");
    $("mute-btn").setAttribute("aria-label", CD.sound.muted ? "Sound off" : "Sound on");
  }
  $("mute-btn").addEventListener("click", function () { CD.sound.unlock(); toggleMute(); CD.sound.click(); });
  syncMute();

  // Full screen where the browser allows it (not iPhone).
  const fsOK = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  if (fsOK && touch) {
    $("fs-btn").hidden = false;
    $("fs-btn").addEventListener("click", function () {
      const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (req) Promise.resolve(req.call(el)).then(function () {
        return screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape");
      }).catch(function () { /* optional */ });
    });
  }

  CD.debug = {
    stage: function (n) { startRun(); run.start(n); },
    boss: function (kind) { startRun(); if (kind) run.bossKind = kind; run.start(3); },
    win: function () { if (run && run.boss) run.killBoss(); },
    die: function () { if (run) { const g = cheats.god; cheats.god = false; run.player.inv = 0; run.hitPlayer(); cheats.god = g; } },
    run: function () { return run; },
    forget: function () { Object.keys(met).forEach(function (k) { delete met[k]; }); store.set(CD.FLAT ? "met-flat" : "met", met); }
  };

  resize();
  newDemo();
  showTitle();
  requestAnimationFrame(function (t) { last = t; frame(t); });
})();
