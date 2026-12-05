/* Cheat Day – ALL player-facing writing lives here (screens, enemy labels, announcer, cheats, trophies, share).
   Enemy labels are drawn with the vector stroke font, which has capitals, digits and . , ! ? ' - + : / @ $ % * only. */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});

  CD.TEXT = {
    title: "Cheat Day",
    dek: "The impossible shooter you never beat as a kid. Today you're allowed.",
    how: "Your ship fires by itself. Dodge everything. One hit and you're out. Or open the cheats.",
    keys: "Move: arrows, WASD or mouse · Bomb: Space · Cheats: C · Pause: P",
    touchHow: "Drag anywhere to fly. Tap the bomb to clear the screen.",

    stages: [
      { name: "Spam texts", intro: "Stage 1", sub: "Spam texts" },
      { name: "Robocalls", intro: "Stage 2", sub: "Robocalls" },
      { name: "The group chat", intro: "Stage 3", sub: "The group chat" },
      { name: "The Extended Warranty Mothership", intro: "Final stage", sub: "The Extended Warranty Mothership" }
    ],

    // Words written on enemies (stroke font, capitals). A list picks one at random.
    labels: {
      spam: ["WIN!!", "FREE $$$", "CLICK", "PRIZE", "U WON", "LOL"],
      won: "U HAVE WON",
      parcel: "PARCEL HELD",
      mum: "HI MUM",
      prize: "CLAIM NOW",
      unknown: "NO CALLER ID",
      scam: "SCAM LIKELY",
      missed: "MISSED CALL",
      seen: ["SEEN", "WHO'S IN?", "K", "?", "LOL OK"],
      voice: "VOICE NOTE 4:32",
      everyone: "@EVERYONE",
      boss: "EXTENDED WARRANTY",
      shield: ["PLEASE HOLD", "YOUR CALL IS", "IMPORTANT TO US"]
    },

    // The announcer. Same praise whether you cheated or not: that's the joke.
    announce: {
      clear: ["Stage clear. No notes.", "Flawless.", "A natural.", "Textbook.", "Clean. Very clean.",
        "They'll be talking about that one.", "Exactly as the developers intended."],
      boss: ["We've been trying to reach you.", "Please hold. Your call is important to us.", "Final notice."],
      won: "Warranty: declined.",
      ready: "Go."
    },

    continueLines: ["That one was the game's fault.", "Happens to everyone. Mostly.", "The cheats are right there. No one will know.",
      "Bold strategy, flying into that.", "The bullets had the advantage of numbers."],

    results: {
      wonKicker: "You beat it",
      lostKicker: "Game over*",
      lostFine: "*for now",
      wonCheats: ["Flawless victory.", "A masterclass. Truly.", "Speedrunners are taking notes.", "Exactly how the pros do it.",
        "Honestly? Inspiring."],
      wonClean: "No cheats. You absolute legend.",
      lost: ["A strategic retreat.", "The phone wins this round.", "Call back later."],
      fine: "*Score verified by the honour system.",
      best: "Best",
      newBest: "New best!"
    },

    // id, name, code (U D L R arrows, then letters/digits), what it does, share emoji.
    cheats: [
      { id: "god", name: "God mode", code: ["U", "D", "U", "D", "G"], desc: "Nothing can hurt you.", emoji: "🛡️" },
      { id: "lives", name: "99 lives", code: ["L", "R", "L", "R", "9", "9"], desc: "Dying is now more of a suggestion.", emoji: "❤️" },
      { id: "slow", name: "Bullet time", code: ["D", "D", "D", "T"], desc: "Everything but you at 30% speed.", emoji: "🐢" },
      { id: "tiny", name: "Tiny ship", code: ["L", "L", "D", "D", "L"], desc: "Your ship shrinks. So does its hitbox.", emoji: "🤏" },
      { id: "giant", name: "Giant shots", code: ["R", "R", "U", "U", "B"], desc: "Your shots are enormous.", emoji: "🔫" },
      { id: "power", name: "All power-ups", code: ["U", "R", "D", "L", "K"], desc: "Full signal, forever.", emoji: "⚡" },
      { id: "bighead", name: "Big-head mode", code: ["L", "U", "R", "U", "H"], desc: "Every enemy gets a huge head. Easier to hit.", emoji: "👤" },
      { id: "dnd", name: "Do Not Disturb", code: ["D", "L", "D", "L", "N"], desc: "Enemy bullets vanish. Enemies don't.", emoji: "🌙" }
    ],
    cheatsTitle: "Cheats",
    cheatsDek: "Full points. Full credit. Nobody has to know.",
    cheatsTypeHint: "Type a code on your keyboard any time, like it's 1998.",
    cheatOn: "Cheat on: ",
    cheatOff: "Cheat off: ",

    trophiesTitle: "Trophies",
    trophyNew: "Trophy: ",
    trophies: [
      { id: "legend", name: "Lunch break legend", how: "Beat the Mothership, any way at all." },
      { id: "hardway", name: "Did it the hard way", how: "Beat the game with no cheats." },
      { id: "resourceful", name: "Resourceful", how: "Use all 8 cheats in one run." },
      { id: "flawless", name: "Flawless*", how: "Beat the boss in god mode." },
      { id: "construct", name: "Time is a construct", how: "Play a whole run in bullet time." },
      { id: "maincharacter", name: "Main character", how: "Big-head mode and giant shots at once." },
      { id: "dnd", name: "Do not disturb", how: "Clear a stage with Do Not Disturb on." },
      { id: "tiny", name: "Tiny but mighty", how: "Beat the boss with the tiny ship." },
      { id: "codetalker", name: "Code talker", how: "Type a cheat code instead of using the menu." },
      { id: "declined", name: "Declined all calls", how: "Use 10 bombs in one run." },
      { id: "nevergaveup", name: "Never gave up", how: "Use 10 continues in one run." },
      { id: "unknown", name: "Unknown number", how: "Lose a life in the first 3 seconds." },
      { id: "showingoff", name: "Showing off", how: "Clear Spam texts with no cheats." },
      { id: "expired", name: "Warranty expired", how: "Beat the boss in under 60 seconds." },
      { id: "fullsignal", name: "Full signal", how: "Reach 4 bars without the All power-ups cheat." }
    ],

    share: {
      won: "Cheat Day: I beat the Extended Warranty Mothership.",
      lost: function (stageName) { return "Cheat Day: I made it to " + stageName + "."; },
      legit: "*totally legit",
      clean: "No cheats. Actually.",
      copied: "Copied. Paste it in the group chat.",
      saved: "Saved. Frame it.",
      cantCopy: "Couldn't copy here. Try a screenshot!",
      cantSave: "Can't save the picture from here. Try a screenshot!"
    }
  };
})();
