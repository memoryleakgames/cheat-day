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
    touchHow: "Drag anywhere to fly. Tap Out of office to clear the screen.",

    stages: [
      { name: "The commute", intro: "Stage 1", sub: "The commute" },
      { name: "The office", intro: "Stage 2", sub: "The office" },
      { name: "Wedding season", intro: "Stage 3", sub: "Wedding season" },
      { name: "The Mortgage", intro: "Final stage", sub: "The Mortgage" }
    ],

    // The aliens from the arcade game you never beat as a kid. They grew up too.
    // name (also drawn as a tag in the stroke font, so capitals-safe), line, stat. Shown on the intro card the first
    // time you meet one, and in the field guide.
    enemies: {
      grunt: { name: "Grunt", line: "Wanted to conquer Earth. Now does it 9 to 5.", more: "Still wears the lanyard for a building it left in 2019.", stat: "Threat level: clocked in" },
      badback: { name: "Bad back", line: "Can't turn around. Slept funny in 2019.", more: "Will tell you about physical therapy. At length.", stat: "Armor: lumbar support" },
      burnout: { name: "Burnout", line: "Gives 110%. Then needs a nap.", more: "Calendar blocked for \"focus time.\" All of it.", stat: "Fires: in bursts" },
      replyall: { name: "Reply-all", line: "Hit it once and everyone gets a copy.", more: "Every copy says \"please remove me from this list.\"", stat: "Copies: everyone" },
      circleback: { name: "Circle back", line: "Flies past. Then circles back. Every time.", more: "Would like to take this offline.", stat: "Agenda: unclear" },
      plusone: { name: "Plus-one", line: "Never seen alone. Lose one and the other gets sad.", more: "RSVP'd for two. Brought three.", stat: "Dietary needs: noted" },
      helicopter: { name: "Helicopter parent", line: "Hovers. Shields the little ones. Has notes.", more: "Has already emailed your manager.", stat: "Kids: off limits" },
      bestman: { name: "Best man", line: "His speech has been going for nine minutes.", more: "Has not yet reached the part about the couple.", stat: "Speech: page 4 of 31" },
      pigeon: { name: "Pigeon", line: "Has never once moved out of the way.", more: "Hit one and the whole flock acts like it's never seen a bus before.", stat: "Fear of traffic: none" },
      umbrella: { name: "Umbrella", line: "Opened indoors. Takes up the whole sidewalk.", more: "While it's open, nothing gets through. Wait for it to close.", stat: "Personal space: 4 feet" },
      laptop: { name: "Laptop on a call", line: "\"Can everyone see my screen?\"", more: "Watch for the line. Then everyone can see the screen.", stat: "Status: you're on mute" },
      cooler: { name: "Water cooler", line: "Everyone stops here for eleven minutes.", more: "When it goes, they all get back to work at once.", stat: "Gossip: refilled hourly" },
      drone: { name: "Photographer drone", line: "4,000 shots of the cake. None of the vows.", more: "Comes in from behind for the candid angle.", stat: "Photos delivered: in 9 months" },
      speaker: { name: "DJ speaker", line: "Plays the same three songs. You know which three.", more: "Every ring lands on the beat. The DJ is very proud of this.", stat: "Requests: ignored" },
      mortgage: { name: "The Mortgage", line: "30 years. Fixed rate. No escape.", more: "Extra payments welcome. Within limits. Not yours.", stat: "Remaining balance: yes" },
      minivan: { name: "The Minivan", line: "You swore you'd never get one.", more: "The sliding door is honestly great, though.", stat: "Cupholders: 14" }
    },
    // The flat look (default): each stage's aliens as objects from that setting, keyed by flat id (CD.FLAT_MAP in flat.js).
    flatEnemies: {
      cone: { name: "Traffic cone", line: "Road work. Since March. Nobody has seen a worker.", more: "One always ends up on a statue by Sunday.", stat: "Lanes closed: all of them" },
      bus: { name: "Bus", line: "Big. Slow. Wasn't on the schedule.", more: "Three of them show up at once. Then none for an hour.", stat: "Next bus: 4 min (for 20 min)" },
      scooter: { name: "E-scooter", line: "Zooms off at full speed. Then the battery dies.", more: "Left in the middle of the sidewalk by someone who isn't coming back.", stat: "Battery: 3%" },
      sticky: { name: "Sticky note", line: "Says CALL BACK. Nobody knows who wrote it.", more: "Has been on that monitor since the last reorg.", stat: "Adhesion: fading" },
      cabinet: { name: "Filing cabinet", line: "Heavy. Slow. Full of 2009.", more: "The middle drawer has never fully closed.", stat: "Drawers: one sticks" },
      stapler: { name: "Stapler", line: "Fires twelve staples, then jams. Every time.", more: "Belongs to someone in accounting. They will ask.", stat: "Staples: never when needed" },
      printer: { name: "Printer", line: "Hit it and it prints copies. Of everything.", more: "Says it's out of cyan. You're printing in black.", stat: "Status: paper jam in tray 2" },
      chair: { name: "Office chair", line: "Rolls past. Rolls back. Nobody's sitting in it.", more: "The lever only goes down.", stat: "Height: stuck at lowest" },
      flute: { name: "Champagne flute", line: "Always comes in pairs. Lose one and the other goes flat.", more: "Somebody keeps tapping one with a knife.", stat: "Toasts: ongoing" },
      cake: { name: "Wedding cake", line: "Nobody touches a slice until the cake's been cut.", more: "Cost more than your first car.", stat: "Tiers: five. Slices: guarded" },
      placecard: { name: "Place card", line: "Table 12. By the speakers. Next to someone's ex.", more: "Your name is spelled wrong. Again.", stat: "Seating chart: political" },
      mic: { name: "Microphone", line: "The best man has had it for nine minutes.", more: "He hasn't gotten to the part about the couple yet.", stat: "Speech: page 4 of 31" },
      bouquet: { name: "Bouquet", line: "Gets thrown. Comes back. Nobody wants to catch it.", more: "Everyone single has suddenly gone to the bar.", stat: "Catches: zero, on purpose" },
      pigeon: { name: "Pigeon", line: "Has never once moved out of the way.", more: "Hit one and the whole flock acts like it's never seen a bus before.", stat: "Fear of traffic: none" },
      umbrella: { name: "Umbrella", line: "Opened indoors. Takes up the whole sidewalk.", more: "While it's open, nothing gets through. Wait for it to close.", stat: "Personal space: 4 feet" },
      laptop: { name: "Laptop on a call", line: "\"Can everyone see my screen?\"", more: "Watch for the line. Then everyone can see the screen.", stat: "Status: you're on mute" },
      cooler: { name: "Water cooler", line: "Everyone stops here for eleven minutes.", more: "When it goes, they all get back to work at once.", stat: "Gossip: refilled hourly" },
      drone: { name: "Photographer drone", line: "4,000 shots of the cake. None of the vows.", more: "Comes in from behind for the candid angle.", stat: "Photos delivered: in 9 months" },
      speaker: { name: "DJ speaker", line: "Plays the same three songs. You know which three.", more: "Every ring lands on the beat. The DJ is very proud of this.", stat: "Requests: ignored" },
      house: { name: "The Mortgage", line: "30 years. Fixed rate. No escape.", more: "Extra payments welcome. Within limits. Not yours.", stat: "Remaining balance: yes" },
      minivan: { name: "The Minivan", line: "You swore you'd never get one.", more: "The sliding door is honestly great, though.", stat: "Cupholders: 14" }
    },
    introKicker: "New arrival",
    introGo: "Got it ▶",

    // Words drawn in the play area (stroke font, capitals).
    labels: {
      boss: "THE MORTGAGE",
      bossVan: "THE MINIVAN",
      balance: "REMAINING BALANCE",
      shield: ["UNDER REVIEW", "PLEASE HOLD"]
    },

    // The announcer. Same praise whether you cheated or not: that's the joke.
    announce: {
      clear: ["Stage clear. No notes.", "Flawless.", "A natural.", "Textbook.", "Clean. Very clean.",
        "They'll be talking about that one.", "Exactly as the developers intended."],
      boss: ["30 years remaining.", "Adjustable rate. Please hold.", "Final payment."],
      bossVan: ["72-month loan. 0% down.", "Road trip. Nobody's asleep yet.", "Check engine."],
      won: "Paid off. Somehow.",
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
      lost: ["A strategic retreat.", "The aliens win this round.", "Rescheduled for next lunch."],
      fine: "*Score verified by the honor system.",
      best: "Best",
      newBest: "New best!"
    },

    // id, name, code (U D L R arrows, then letters/digits), what it does, share emoji.
    cheats: [
      { id: "god", name: "God mode", code: ["U", "D", "U", "D", "G"], desc: "Nothing can hurt you.", emoji: "🛡️" },
      { id: "lives", name: "99 lives", code: ["L", "R", "L", "R", "9", "9"], desc: "Dying is now more of a suggestion.", emoji: "❤️" },
      { id: "slow", name: "Bullet time", code: ["D", "D", "D", "T"], desc: "Everything but you at 30% speed.", emoji: "🐢" },
      { id: "tiny", name: "Tiny ship", code: ["L", "L", "D", "D", "I"], desc: "Your ship shrinks. So does its hitbox.", emoji: "🤏" },
      { id: "giant", name: "Giant shots", code: ["R", "R", "U", "U", "B"], desc: "Your shots are enormous.", emoji: "🔫" },
      { id: "power", name: "All power-ups", code: ["U", "R", "D", "L", "K"], desc: "Maximum caffeine, forever.", emoji: "⚡" },
      { id: "bighead", name: "Big-head mode", code: ["L", "U", "R", "U", "H"], desc: "Every enemy gets a huge head. Easier to hit.", emoji: "👤" },
      { id: "dnd", name: "Do Not Disturb", code: ["D", "L", "D", "L", "N"], desc: "Enemy bullets vanish. Enemies don't.", emoji: "🌙" }
    ],
    cheatsTitle: "Cheats",
    cheatsDek: "Full points. Full credit. Nobody has to know.",
    cheatsTypeHint: "Type a code on your keyboard any time, like it's 1998.",
    cheatOn: "Cheat on: ",
    cheatOff: "Cheat off: ",

    // The stage clear card.
    clear: {
      kicker: function (n) { return "Stage " + n + " clear"; },
      bonus: "Stage score",
      next: function (name) { return "Next: " + name + " ▶"; },
      cheats: "Cheats used:",
      clean: "No cheats. Actually.",
      openCheats: "Open the cheats"
    },

    fieldTitle: "Field guide",
    fieldDek: "Everyone you've met. They grew up too.",
    fieldDekFlat: "Everything that's come at you so far.",
    fieldUnknown: "Not met yet",
    fieldBtn: "Field guide",

    bombLabel: "Out of<br>office",
    pickupPop: "+1 COFFEE",

    trophiesTitle: "Trophies",
    trophyNew: "Trophy: ",
    trophies: [
      { id: "legend", name: "Lunch break legend", how: "Pay off the final boss, any way at all." },
      { id: "hardway", name: "Did it the hard way", how: "Beat the game with no cheats." },
      { id: "resourceful", name: "Resourceful", how: "Use all 8 cheats in one run." },
      { id: "flawless", name: "Flawless*", how: "Beat the boss in god mode." },
      { id: "construct", name: "Time is a construct", how: "Play a whole run in bullet time." },
      { id: "maincharacter", name: "Main character", how: "Big-head mode and giant shots at once." },
      { id: "dnd", name: "Do not disturb", how: "Clear a stage with Do Not Disturb on." },
      { id: "tiny", name: "Tiny but mighty", how: "Beat the boss with the tiny ship." },
      { id: "codetalker", name: "Code talker", how: "Type a cheat code instead of using the menu." },
      { id: "declined", name: "Out of office", how: "Use 10 bombs in one run." },
      { id: "nevergaveup", name: "Never gave up", how: "Use 10 continues in one run." },
      { id: "unknown", name: "Monday morning", how: "Lose a life in the first 3 seconds." },
      { id: "showingoff", name: "Showing off", how: "Clear The commute with no cheats." },
      { id: "expired", name: "Paid off early", how: "Beat the final boss in under 60 seconds." },
      { id: "fullsignal", name: "Fully caffeinated", how: "Reach 4 coffees without the All power-ups cheat." },
      { id: "fieldguide", name: "Field researcher", how: "Meet everyone in the field guide." }
    ],

    share: {
      won: "Cheat Day: I paid off The Mortgage.",
      wonVan: "Cheat Day: I paid off The Minivan.",
      lost: function (stageName) { return "Cheat Day: I made it to " + stageName + "."; },
      legit: "*totally legit",
      clean: "No cheats. Actually.",
      copied: "Copied. Paste it in the group chat.",
      saved: "Saved. Frame it.",
      cantCopy: "Couldn't copy here. Try a screenshot!",
      cantSave: "Can't save the picture from here. Try a screenshot!"
    }
  };

  // A stage's name and banner for this run: the final stage is named after whichever boss turned up.
  CD.stageText = function (run, i) {
    const st = CD.TEXT.stages[i];
    if (i === CD.TEXT.stages.length - 1 && run && run.bossKind === "minivan") return { name: "The Minivan", intro: st.intro, sub: "The Minivan" };
    return st;
  };

  // The intro-card / name-tag text for an enemy type (the flat look swaps in its objects).
  CD.enemyText = function (id) {
    return (CD.FLAT && CD.TEXT.flatEnemies[id]) || CD.TEXT.enemies[id];
  };
})();
