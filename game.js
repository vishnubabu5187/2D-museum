"use strict";

(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const phaseChip = document.getElementById("phase-chip");
  const statusMessage = document.getElementById("status-message");
  const restartButton = document.getElementById("restart-button");
  const retryButton = document.getElementById("retry-button");
  const checkButton = document.getElementById("check-button");
  const continueButton = document.getElementById("continue-button");
  const introScreen = document.getElementById("level2-intro-screen");
  const startLevelTwoButton = document.getElementById("start-level2-button");
  const restartFromIntroButton = document.getElementById("restart-from-intro-button");
  const completionScreen = document.getElementById("level2-complete-screen");
  const completionScore = document.getElementById("level2-final-score");
  const rewardTitle = document.getElementById("level2-reward-title");
  const rewardCopy = document.getElementById("level2-reward-copy");
  const completionContinueButton = document.getElementById("completion-continue-button");
  const completionRestartButton = document.getElementById("completion-restart-button");

  const W = canvas.width;
  const H = canvas.height;
  const phaseCount = 20;
  const levelOneCount = 10;
  const colors = {
    gold: "#efc875",
    cream: "#f6f0df",
    muted: "#a7b5b3",
    teal: "#54a69a",
    coral: "#e8896e",
    blue: "#77a9c5",
    lilac: "#b49bd3",
    green: "#8eb77c"
  };
  const zones = [
    { name: "Ancient Hall", color: colors.gold, x: 102 },
    { name: "River Gallery", color: colors.blue, x: 286 },
    { name: "Temple Room", color: colors.coral, x: 470 },
    { name: "Story Wing", color: colors.lilac, x: 654 },
    { name: "Garden Court", color: colors.green, x: 838 }
  ];
  const exhibits = [
    { name: "Sun Disc", kind: "disc", color: "#e9bd62" },
    { name: "River Jar", kind: "jar", color: "#76abc1" },
    { name: "Temple Bell", kind: "bell", color: "#dd8869" },
    { name: "Moon Script", kind: "scroll", color: "#b39bd0" },
    { name: "Lotus Crown", kind: "lotus", color: "#8bb47d" }
  ];
  const levelTwoExhibits = [
    { name: "Garuda Mask", kind: "mask", color: "#e5a75f" },
    { name: "Monsoon Orb", kind: "orb", color: "#6daec0" },
    { name: "Sapphire Vase", kind: "vase", color: "#678fca" },
    { name: "Star Compass", kind: "compass", color: "#c5a45e" },
    { name: "Peacock Feather", kind: "feather", color: "#66aa91" }
  ];
  const levelTwoVisitors = [
    { role: "ART SCHOLAR", color: "#d9b795" },
    { role: "YOUNG EXPLORER", color: "#8fb9ca" },
    { role: "TEMPLE GUIDE", color: "#dba776" },
    { role: "TRAVELER", color: "#b9a2d4" },
    { role: "MASTER CURATOR", color: "#94b887" }
  ];
  const levelTwoTaskNames = [
    "The curator's first tour",
    "A family visiting day",
    "The scholar's collection",
    "The grand gallery rush",
    "A collector's challenge",
    "The traveling exhibition",
    "The royal delegation",
    "The final gallery tour",
    "The museum's biggest day",
    "The grand opening gala"
  ];
  const zoneCenters = zones.map((zone) => zone.x);
  const exhibitHomes = exhibits.map((_, i) => ({ x: 174 + i * 153, y: 521 }));
  const visitors = [];
  const particles = [];

  let state;
  let pointer = null;
  let lastTime = 0;
  let elapsed = 0;
  let animationId = 0;
  let highScore = loadHighScore();

  function loadHighScore() {
    try {
      return Number(window.localStorage.getItem("vishnuMuseumHighScore")) || 0;
    } catch (error) {
      return 0;
    }
  }

  function saveHighScore(value) {
    try {
      window.localStorage.setItem("vishnuMuseumHighScore", String(value));
    } catch (error) {
      statusMessage.textContent = "Your score is saved for this visit, but browser storage is unavailable.";
    }
  }

  function makePhase(number) {
    const levelTwo = number > levelOneCount;
    const index = number - 1;
    const levelTwoIndex = number - levelOneCount - 1;
    const phaseExhibits = levelTwo ? levelTwoExhibits : exhibits;
    const visitorCount = levelTwo
      ? Math.min(5, 3 + Math.floor(levelTwoIndex / 3))
      : Math.min(5, 2 + Math.floor(index / 2));
    const shift = (index * 2 + Math.floor(index / 5)) % exhibits.length;
    const direction = Math.floor(index / 3) % 2 === 0 ? 1 : -1;
    const assignment = phaseExhibits.map((_, exhibitIndex) =>
      (exhibitIndex * direction + shift + phaseExhibits.length * 2) % phaseExhibits.length
    );
    const guests = Array.from({ length: visitorCount }, (_, guestIndex) => {
      const favoriteExhibit = (guestIndex * 2 + index) % phaseExhibits.length;
      return {
        favoriteExhibit,
        favoriteZone: assignment[favoriteExhibit],
        profile: levelTwo ? levelTwoVisitors[(guestIndex + levelTwoIndex) % levelTwoVisitors.length] : null,
        satisfied: null,
        x: 112 + guestIndex * 169,
        y: 148 + (guestIndex % 2) * 7,
        offset: guestIndex * 1.7
      };
    });
    const seconds = levelTwo ? Math.max(38, 76 - levelTwoIndex * 3) : null;
    const requiredMatches = levelTwo ? Math.min(visitorCount, 2 + Math.floor(levelTwoIndex / 2)) : 0;
    return {
      number,
      level: levelTwo ? 2 : 1,
      levelTwo,
      assignment,
      guests,
      requiredMatches,
      task: levelTwo
        ? `${levelTwoTaskNames[levelTwoIndex]}: fill every display and delight ${requiredMatches} visitors.`
        : "",
      seconds,
      remaining: seconds,
      threshold: levelTwo
        ? Math.min(90, 70 + Math.floor(levelTwoIndex / 2) * 4)
        : Math.min(90, 68 + Math.floor(index / 3) * 3),
      placements: Array(phaseExhibits.length).fill(null),
      score: null,
      moves: 0,
      blocker: {
        x: 434,
        y: 321,
        width: 116,
        height: 18,
        speed: 105 + Math.min((levelTwo ? levelTwoIndex : index) * 2, 48),
        direction: 1,
        phase: index * 0.57
      },
      levelTwoScoreBefore: 0,
      status: "playing",
      message: ""
    };
  }

  function startPhase(number) {
    state = makePhase(number);
    pointer = null;
    updateControls();
  }

  function currentExhibits() {
    return state.levelTwo ? levelTwoExhibits : exhibits;
  }

  function updateScreens() {
    introScreen.hidden = state.status !== "level2-intro";
    completionScreen.hidden = state.status !== "level2-complete";
    if (state.status === "level2-complete") {
      completionScore.textContent = String(state.levelTwoScoreBefore || 0);
      const average = (state.levelTwoScoreBefore || 0) / 10;
      if (average >= 92) {
        rewardTitle.textContent = "Golden Lotus Curator";
        rewardCopy.textContent = "A flawless touch: visitors left every gallery delighted.";
      } else if (average >= 80) {
        rewardTitle.textContent = "Silver Gallery Keeper";
        rewardCopy.textContent = "A remarkable achievement in a very busy museum.";
      } else {
        rewardTitle.textContent = "Bronze Museum Steward";
        rewardCopy.textContent = "You guided the Grand Gallery through its biggest day.";
      }
    }
  }

  function updateControls() {
    phaseChip.textContent = state.status === "level2-intro"
      ? "LEVEL 2 UNLOCKED"
      : `PHASE ${state.number} / ${phaseCount}`;
    retryButton.hidden = state.status !== "lost";
    checkButton.hidden = state.status !== "playing";
    continueButton.hidden = state.status !== "phase-won" || state.number >= phaseCount;
    if (state.status === "game-won" || state.status === "level2-complete" || state.status === "level2-intro") {
      checkButton.hidden = true;
      continueButton.hidden = true;
      retryButton.hidden = true;
    }
    if (state.status === "playing") {
      statusMessage.textContent = state.levelTwo
        ? `${state.task} Watch the barrier; the timer is running.`
        : "Drag exhibits to the galleries visitors love. There is no time limit.";
    } else if (state.status === "level2-intro") {
      statusMessage.textContent = "Level 1 is complete. Level 2 is unlocked and ready when you are.";
    } else if (state.status === "phase-won") {
      statusMessage.textContent = `Wonderful! Phase ${state.number} is complete. Ready for the next gallery?`;
    } else if (state.status === "lost") {
      statusMessage.textContent = `Time ran out in Phase ${state.number}. Rearrange and give it another try.`;
    } else if (state.status === "level2-complete") {
      statusMessage.textContent = "The Grand Gallery is complete. Your score and curator reward are ready!";
    } else if (state.status === "game-won") {
      statusMessage.textContent = "Grand opening success! You completed every phase and made visitors happy.";
    }
    updateScreens();
  }

  function roundRect(x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, state.levelTwo ? "#382d39" : "#1c3339");
    gradient.addColorStop(1, state.levelTwo ? "#1b2734" : "#14262c");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = state.levelTwo ? "rgba(241, 218, 166, .06)" : "rgba(241, 218, 166, .035)";
    for (let x = 0; x < W; x += 38) {
      for (let y = 0; y < H; y += 38) {
        ctx.beginPath();
        ctx.arc(x + 2, y + 3, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = "rgba(239, 200, 117, .1)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 232);
    ctx.lineTo(W, 232);
    ctx.moveTo(0, 430);
    ctx.lineTo(W, 430);
    ctx.stroke();

    drawPill(22, 18, state.levelTwo ? "LEVEL 2 · THE BUSY MUSEUM" : "LEVEL 1 · LEARNING THE ROPES", colors.gold);
    const displayedScore = stateTotalScore() +
      (state.status === "playing" && state.score !== null ? state.score : 0);
    drawText(`MUSEUM SCORE  ${displayedScore}`, 937, 32, 12, colors.cream, "right", 700);
    if (state.levelTwo) {
      const timerColor = state.remaining <= 15 ? colors.coral : colors.cream;
      drawText(`TIME  ${Math.ceil(state.remaining)}s`, 937, 56, 13, timerColor, "right", 700);
      const barWidth = 185;
      const ratio = Math.max(0, state.remaining / state.seconds);
      roundRect(752, 68, barWidth, 5, 3, "rgba(255,255,255,.13)");
      roundRect(752, 68, barWidth * ratio, 5, 3, timerColor);
    } else {
      drawText(`BEST  ${highScore}`, 937, 56, 11, colors.muted, "right", 600);
    }
  }

  function stateTotalScore() {
    return state.scoreBefore || 0;
  }

  function drawPill(x, y, text, color) {
    ctx.font = "700 10px 'DM Sans', sans-serif";
    const width = ctx.measureText(text).width + 20;
    roundRect(x, y, width, 23, 12, "rgba(239,200,117,.12)", "rgba(239,200,117,.28)");
    drawText(text, x + width / 2, y + 15, 10, color, "center", 700);
  }

  function drawText(text, x, y, size, color, align = "left", weight = 500) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.font = `${weight} ${size}px 'DM Sans', 'Segoe UI', sans-serif`;
    ctx.fillText(text, x, y);
  }

  function drawGuests() {
    const phaseExhibits = currentExhibits();
    drawText(state.levelTwo ? "TODAY'S NEW VISITORS" : "TODAY'S VISITORS", 25, 99, 10, colors.muted, "left", 700);
    drawText(state.levelTwo ? "Their special requests" : "Their wish list", 25, 117, 11, colors.cream, "left", 600);
    state.guests.forEach((guest, index) => {
      const x = 112 + index * 169;
      const y = 91;
      const happy = guest.satisfied === true;
      const unhappy = guest.satisfied === false;
      roundRect(
        x, y, 153, 113, 12,
        happy ? "rgba(84,166,154,.16)" : unhappy ? "rgba(232,137,110,.12)" : "rgba(255,255,255,.045)",
        happy ? "rgba(84,166,154,.48)" : "rgba(255,255,255,.09)"
      );
      drawVisitorPortrait(x + 24, y + 28, guest, elapsed);
      drawText(
        guest.profile ? guest.profile.role : `VISITOR ${String(index + 1).padStart(2, "0")}`,
        x + 43, y + 21, 8, colors.muted, "left", 700
      );
      drawText(phaseExhibits[guest.favoriteExhibit].name, x + 43, y + 42, 10, colors.cream, "left", 700);
      drawText("would love this in", x + 43, y + 58, 8, colors.muted);
      drawText(zones[guest.favoriteZone].name, x + 43, y + 73, 9, zones[guest.favoriteZone].color, "left", 700);
      drawText(
        happy ? "Feeling delighted!" : unhappy ? "Still looking..." : "Wandering in...",
        x + 11, y + 98, 8, happy ? colors.teal : unhappy ? colors.coral : colors.muted, "left", 600
      );
    });
    if (state.guests.length < 5) {
      drawText(`${state.guests.length} lovely guests`, 936, 217, 9, colors.muted, "right");
    }
  }

  function drawVisitorPortrait(x, y, guest, time) {
    ctx.fillStyle = "rgba(239,200,117,.17)";
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = guest.satisfied === true
      ? colors.teal
      : guest.profile ? guest.profile.color : "#d9b795";
    ctx.beginPath();
    ctx.arc(x, y - 2 + Math.sin(time * 2 + guest.offset) * 1.2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#30424a";
    ctx.beginPath();
    ctx.arc(x, y + 10, 8, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = "#47382e";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y + 1, 2, .15, Math.PI - .15);
    ctx.stroke();
  }

  function drawGalleries() {
    drawText("DISPLAY AREAS", 25, 258, 10, colors.muted, "left", 700);
    drawText(
      state.levelTwo ? `TODAY'S TASK: ${state.task}` : "Match each visitor's favorite exhibit and gallery.",
      25, 276, state.levelTwo ? 9 : 11, colors.cream
    );
    zones.forEach((zone, i) => {
      const cx = zoneCenters[i];
      roundRect(cx - 76, 294, 152, 118, 12, "rgba(255,255,255,.035)", "rgba(255,255,255,.08)");
      ctx.fillStyle = zone.color;
      ctx.globalAlpha = .8;
      ctx.fillRect(cx - 76, 294, 152, 3);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(0,0,0,.13)";
      ctx.beginPath();
      ctx.ellipse(cx, 377, 37, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      roundRect(cx - 31, 347, 62, 25, 5, "#354a4c", "rgba(255,255,255,.1)");
      ctx.fillStyle = "#536365";
      ctx.fillRect(cx - 23, 372, 46, 5);
      const placed = state.placements.findIndex((zoneIndex) => zoneIndex === i);
      if (placed >= 0) drawExhibit(currentExhibits()[placed], cx, 334, .78);
      drawText(zone.name.toUpperCase(), cx, 397, 8, zone.color, "center", 700);
    });
  }

  function drawStorage() {
    drawText("EXHIBIT STORAGE", 25, 459, 10, colors.muted, "left", 700);
    drawText(state.levelTwo ? "Place all five new treasures before time runs out" : "Drag each treasure to a display area", 25, 477, 10, colors.cream);
    currentExhibits().forEach((exhibit, i) => {
      const x = exhibitHomes[i].x;
      const y = exhibitHomes[i].y;
      roundRect(x - 63, y - 31, 126, 84, 11, "rgba(255,255,255,.035)", "rgba(255,255,255,.075)");
      const placedZone = state.placements[i];
      if (placedZone === null || (pointer && pointer.exhibitIndex === i)) {
        drawExhibit(exhibit, x, y - 3, .72);
      }
      drawText(exhibit.name, x, y + 34, 9, colors.cream, "center", 600);
    });
  }

  function drawExhibit(exhibit, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.shadowColor = `${exhibit.color}66`;
    ctx.shadowBlur = 12;
    ctx.fillStyle = exhibit.color;
    ctx.strokeStyle = "#f4e3ba";
    ctx.lineWidth = 1.5;
    if (exhibit.kind === "mask") {
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#493c34";
      ctx.beginPath();
      ctx.ellipse(-5, -2, 2, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(5, -2, 2, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#493c34";
      ctx.beginPath();
      ctx.arc(0, 5, 4, .15, Math.PI - .15);
      ctx.stroke();
      ctx.strokeStyle = "#f4e3ba";
      ctx.beginPath();
      ctx.moveTo(-12, -9); ctx.lineTo(-18, -16);
      ctx.moveTo(12, -9); ctx.lineTo(18, -16);
      ctx.stroke();
    } else if (exhibit.kind === "orb") {
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.65)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 16, .6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-5, -6, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.fill();
    } else if (exhibit.kind === "vase") {
      ctx.beginPath();
      ctx.moveTo(-7, -16); ctx.lineTo(7, -16); ctx.lineTo(7, -8);
      ctx.quadraticCurveTo(16, 1, 11, 13); ctx.quadraticCurveTo(0, 19, -11, 13);
      ctx.quadraticCurveTo(-16, 1, -7, -8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.fillRect(-2, -7, 4, 17);
      ctx.beginPath();
      ctx.arc(0, 2, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (exhibit.kind === "compass") {
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#705d37";
      ctx.beginPath();
      ctx.moveTo(0, -11); ctx.lineTo(5, 4); ctx.lineTo(0, 1); ctx.lineTo(-5, 4); ctx.closePath();
      ctx.fillStyle = "#fff0cb";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#705d37";
      ctx.fill();
    } else if (exhibit.kind === "feather") {
      ctx.beginPath();
      ctx.moveTo(-12, 14);
      ctx.bezierCurveTo(-7, -1, 0, -17, 13, -17);
      ctx.bezierCurveTo(15, -3, 7, 10, -12, 14);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#e9e3ca";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12, 14); ctx.quadraticCurveTo(0, 1, 11, -14);
      ctx.moveTo(-5, 6); ctx.lineTo(-7, -2);
      ctx.moveTo(1, 0); ctx.lineTo(-2, -8);
      ctx.moveTo(6, -6); ctx.lineTo(1, -12);
      ctx.stroke();
    } else if (exhibit.kind === "disc") {
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#775a2b";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-16, 0); ctx.lineTo(16, 0);
      ctx.moveTo(0, -16); ctx.lineTo(0, 16);
      ctx.stroke();
    } else if (exhibit.kind === "jar") {
      ctx.beginPath();
      ctx.moveTo(-11, -13); ctx.lineTo(11, -13); ctx.lineTo(9, -6);
      ctx.quadraticCurveTo(16, 2, 11, 14); ctx.quadraticCurveTo(0, 19, -11, 14);
      ctx.quadraticCurveTo(-16, 2, -9, -6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.36)";
      ctx.fillRect(-6, -7, 3, 15);
    } else if (exhibit.kind === "bell") {
      ctx.beginPath();
      ctx.moveTo(-3, -15); ctx.arc(0, -15, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5, -10); ctx.quadraticCurveTo(-7, 6, -15, 11);
      ctx.quadraticCurveTo(0, 18, 15, 11); ctx.quadraticCurveTo(7, 6, 5, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillRect(-16, 11, 32, 3);
    } else if (exhibit.kind === "scroll") {
      roundRect(-13, -15, 26, 30, 4, exhibit.color, "#f4e3ba");
      ctx.strokeStyle = "#6b547e";
      ctx.lineWidth = 1;
      for (let row = -7; row <= 7; row += 7) {
        ctx.beginPath(); ctx.moveTo(-7, row); ctx.lineTo(7, row); ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(-13, 0, 4, 0, Math.PI * 2);
      ctx.arc(13, 0, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#dac9eb";
      ctx.fill();
    } else {
      for (let petal = 0; petal < 6; petal++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * petal) / 6);
        ctx.beginPath();
        ctx.ellipse(0, -8, 5, 9, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#f4d276";
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBlocker() {
    if (!state.levelTwo) return;
    const blocker = state.blocker;
    const offset = (Math.sin(elapsed * blocker.speed / 110 + blocker.phase) + 1) / 2;
    blocker.x = 122 + offset * 624;
    ctx.save();
    ctx.shadowColor = "rgba(232,137,110,.42)";
    ctx.shadowBlur = 12;
    roundRect(blocker.x - blocker.width / 2, blocker.y, blocker.width, blocker.height, 9, "#a9584b", "#f0a08a");
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = "rgba(255,232,206,.46)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(blocker.x - 43 + i * 20, blocker.y + 4);
      ctx.lineTo(blocker.x - 51 + i * 20, blocker.y + 14);
      ctx.stroke();
    }
    drawText("MOVING BARRIER", blocker.x, blocker.y - 7, 7, "#f3b39e", "center", 700);
  }

  function drawDraggedExhibit() {
    if (!pointer) return;
    const exhibit = currentExhibits()[pointer.exhibitIndex];
    ctx.save();
    ctx.globalAlpha = .88;
    drawExhibit(exhibit, pointer.x, pointer.y, .9);
    ctx.restore();
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
      if (particle.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, particle.life * 1.5);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawOverlay() {
    if (state.status === "playing") return;
    ctx.fillStyle = "rgba(9, 20, 24, .72)";
    ctx.fillRect(0, 0, W, H);
    roundRect(228, 185, 504, 234, 19, "#21383d", "rgba(239,200,117,.48)");
    const title = state.status === "game-won" ? "The museum is open!" :
      state.status === "lost" ? "The clock ran out" : "A wonderful arrangement!";
    drawText(title, W / 2, 235, 27, colors.cream, "center", 700);
    if (state.status === "lost") {
      drawText("Adjust your exhibits and try this phase again.", W / 2, 273, 13, colors.muted, "center");
    } else if (state.status === "game-won") {
      drawText("Every visitor left with a story to remember.", W / 2, 273, 13, colors.muted, "center");
    } else {
      drawText(`Visitor satisfaction  ${state.score}%`, W / 2, 276, 15, colors.gold, "center", 700);
      drawText(`Phase ${state.number} complete · Museum score ${stateTotalScore()}`, W / 2, 304, 12, colors.muted, "center");
    }
    if (state.status === "phase-won" && state.number < phaseCount) {
      drawText("Choose NEXT PHASE below when you're ready.", W / 2, 359, 11, colors.cream, "center", 600);
    } else if (state.status === "game-won") {
      drawText(`Final score: ${stateTotalScore()}  ·  Best: ${highScore}`, W / 2, 329, 13, colors.gold, "center", 700);
    } else if (state.status === "lost") {
      drawText("Your progress is safe. Retry to restart the timer.", W / 2, 329, 11, colors.cream, "center");
    }
  }

  function render(now) {
    const dt = Math.min((now - lastTime) / 1000 || 0, .05);
    lastTime = now;
    elapsed += dt;
    if (state.status === "playing") {
      if (state.levelTwo) {
        state.remaining = Math.max(0, state.remaining - dt);
        if (state.remaining <= 0) {
          state.status = "lost";
          updateControls();
        }
      }
      updateVisitors(dt);
    }
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    drawGuests();
    drawGalleries();
    drawBlocker();
    drawStorage();
    drawDraggedExhibit();
    drawParticles(dt);
    drawOverlay();
    animationId = window.requestAnimationFrame(render);
  }

  function updateVisitors(dt) {
    state.guests.forEach((guest, index) => {
      guest.x += Math.sin(elapsed * .8 + guest.offset) * dt * 3;
      if (guest.x > 925) guest.x = 112 + index * 169;
    });
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * W / rect.width,
      y: (event.clientY - rect.top) * H / rect.height
    };
  }

  function hitExhibit(point) {
    for (let i = currentExhibits().length - 1; i >= 0; i--) {
      const home = exhibitHomes[i];
      const zoneIndex = state.placements[i];
      const center = zoneIndex === null ? home : { x: zoneCenters[zoneIndex], y: 334 };
      if (Math.hypot(point.x - center.x, point.y - center.y) < (zoneIndex === null ? 48 : 34)) return i;
    }
    return -1;
  }

  function isBlocked(zoneIndex) {
    if (!state.levelTwo) return false;
    const blocker = state.blocker;
    const blockerRect = {
      x: blocker.x - blocker.width / 2,
      y: blocker.y,
      width: blocker.width,
      height: blocker.height
    };
    const zoneRect = { x: zoneCenters[zoneIndex] - 31, y: 321, width: 62, height: 58 };
    return blockerRect.x < zoneRect.x + zoneRect.width &&
      blockerRect.x + blockerRect.width > zoneRect.x &&
      blockerRect.y < zoneRect.y + zoneRect.height &&
      blockerRect.y + blockerRect.height > zoneRect.y;
  }

  function pointerDown(event) {
    if (state.status !== "playing") return;
    const point = canvasPoint(event);
    const exhibitIndex = hitExhibit(point);
    if (exhibitIndex < 0) return;
    pointer = { exhibitIndex, x: point.x, y: point.y };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  }

  function pointerMove(event) {
    if (!pointer) return;
    const point = canvasPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
  }

  function pointerUp(event) {
    if (!pointer) return;
    const point = canvasPoint(event);
    const exhibitIndex = pointer.exhibitIndex;
    const targetZone = zoneCenters.findIndex((center) => Math.abs(point.x - center) < 70 && point.y > 292 && point.y < 420);
    const previousZone = state.placements[exhibitIndex];

    if (targetZone >= 0) {
      const occupant = state.placements.indexOf(targetZone);
      if (isBlocked(targetZone)) {
        statusMessage.textContent = "The moving barrier is crossing that display. Wait for it to pass, then try again!";
      } else {
        if (occupant >= 0 && occupant !== exhibitIndex) {
          state.placements[occupant] = previousZone;
        }
        state.placements[exhibitIndex] = targetZone;
        state.moves++;
        if (state.score !== null) resetEvaluation();
        if (previousZone !== targetZone) {
          burst(zoneCenters[targetZone], 350, zones[targetZone].color);
          statusMessage.textContent = `${currentExhibits()[exhibitIndex].name} is now in ${zones[targetZone].name}.`;
        }
      }
    } else if (point.y > 444) {
      if (previousZone !== null) {
        state.placements[exhibitIndex] = null;
        state.moves++;
        if (state.score !== null) resetEvaluation();
        statusMessage.textContent = `${currentExhibits()[exhibitIndex].name} returned to storage.`;
      }
    }
    pointer = null;
    canvas.style.cursor = "grab";
  }

  function resetEvaluation() {
    state.score = null;
    state.guests.forEach((guest) => { guest.satisfied = null; });
    updateControls();
  }

  function burst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 70;
      particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: .45 + Math.random() * .45, size: 2 + Math.random() * 2, color
      });
    }
  }

  function checkLayout() {
    if (state.status !== "playing") return;
    if (state.levelTwo && state.placements.some((zoneIndex) => zoneIndex === null)) {
      statusMessage.textContent = "Level 2 task: fill all five display areas before checking your layout.";
      return;
    }
    const scores = state.guests.map((guest) => {
      const wantedAt = state.placements[guest.favoriteExhibit];
      if (wantedAt === guest.favoriteZone) return 100;
      if (wantedAt !== null) return 58;
      return 0;
    });
    state.score = Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
    state.guests.forEach((guest, index) => {
      guest.satisfied = scores[index] === 100;
      if (guest.satisfied) burst(112 + index * 169, 180, colors.gold);
    });
    const matchedVisitors = scores.filter((score) => score === 100).length;
    const taskComplete = !state.levelTwo || matchedVisitors >= state.requiredMatches;
    if (state.score >= state.threshold && taskComplete) {
      state.status = state.number === levelOneCount
        ? "level2-intro"
        : state.number === phaseCount
          ? "level2-complete"
          : "phase-won";
      state.scoreBefore = (state.scoreBefore || 0) + state.score;
      if (state.levelTwo) {
        state.levelTwoScoreBefore = (state.levelTwoScoreBefore || 0) + state.score;
      }
      highScore = Math.max(highScore, state.scoreBefore);
      saveHighScore(highScore);
    } else {
      statusMessage.textContent = state.levelTwo && !taskComplete
        ? `You delighted ${matchedVisitors} visitors. This task needs ${state.requiredMatches}; rearrange and check again.`
        : `Visitor satisfaction is ${state.score}%. Reach ${state.threshold}% by repositioning exhibits, then check again.`;
    }
    updateControls();
  }

  function beginLevelTwo() {
    if (state.status !== "level2-intro") return;
    const totalScore = state.scoreBefore || 0;
    startPhase(levelOneCount + 1);
    state.scoreBefore = totalScore;
    state.levelTwoScoreBefore = 0;
    updateControls();
  }

  function nextPhase() {
    if (state.status !== "phase-won" || state.number >= phaseCount) return;
    const completedScore = state.scoreBefore || 0;
    const completedLevelTwoScore = state.levelTwoScoreBefore || 0;
    startPhase(state.number + 1);
    state.scoreBefore = completedScore;
    state.levelTwoScoreBefore = completedLevelTwoScore;
    updateControls();
  }

  function retryPhase() {
    if (state.status !== "lost") return;
    const number = state.number;
    const completedScore = state.scoreBefore || 0;
    const completedLevelTwoScore = state.levelTwoScoreBefore || 0;
    startPhase(number);
    state.scoreBefore = completedScore;
    state.levelTwoScoreBefore = completedLevelTwoScore;
    statusMessage.textContent = "Phase restarted. Good luck!";
  }

  function continueFromCompletion() {
    if (state.status !== "level2-complete") return;
    state.status = "game-won";
    updateControls();
  }

  function restartGame() {
    const confirmed = window.confirm("Restart from Phase 1? Your best score will be kept.");
    if (!confirmed) return;
    startPhase(1);
    state.scoreBefore = 0;
    state.levelTwoScoreBefore = 0;
  }

  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", () => { pointer = null; });
  canvas.addEventListener("pointerleave", () => {
    if (!pointer) canvas.style.cursor = "default";
  });
  canvas.addEventListener("pointerenter", () => { canvas.style.cursor = "grab"; });
  restartButton.addEventListener("click", restartGame);
  restartFromIntroButton.addEventListener("click", restartGame);
  completionRestartButton.addEventListener("click", restartGame);
  retryButton.addEventListener("click", retryPhase);
  checkButton.addEventListener("click", checkLayout);
  continueButton.addEventListener("click", nextPhase);
  startLevelTwoButton.addEventListener("click", beginLevelTwo);
  completionContinueButton.addEventListener("click", continueFromCompletion);

  startPhase(1);
  if (!animationId) animationId = window.requestAnimationFrame(render);
})();
