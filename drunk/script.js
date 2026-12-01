const dialogueBox = document.querySelector("#dialogue");
const dialogueText = document.querySelector("#dialogueText");
const continueButton = document.querySelector("#continueButton");
const actionButton = document.querySelector("#actionButton");
const backdrop = document.querySelector("#backdrop");
const partyForeground = document.querySelector("#partyForeground");
const cup = document.querySelector("#cup");
const colorFlash = document.querySelector(".color-flash");
const hauntingText = document.querySelector("#hauntingText");

const sounds = {
  normal: "blip/ah.mp3",
  deep: "blip/deep-ah.mp3",
  music: "music-bg/party-bgsound.mp3"
};
// Rotate through short-lived players so rapid character blips can overlap.
const blipPlayers = {
  normal: makeBlipPool(sounds.normal),
  deep: makeBlipPool(sounds.deep)
};
const music = new Audio(sounds.music);
music.loop = true;
music.preload = "auto";

let lines = [];
let lineIndex = 0;
let typingText = "";
let typingIndex = 0;
let typingTimer;
let blipIndex = { normal: 0, deep: 0 };
let activeSequence = "";
let drinkCount = 0;
let musicFadeTimer;
let hauntingTimer;

// Sequence state is shared by dialogue and action handlers to move between scenes.
function makeBlipPool(source) {
  return Array.from({ length: 5 }, () => {
    const player = new Audio(source);
    player.preload = "auto";
    return player;
  });
}

function playBlip(kind) {
  const players = blipPlayers[kind];
  const player = players[blipIndex[kind]];
  blipIndex[kind] = (blipIndex[kind] + 1) % players.length;
  player.pause();
  player.currentTime = 0;
  player.play().then(() => {
    window.setTimeout(() => {
      player.pause();
      player.currentTime = 0;
    }, 42);
  }).catch((error) => {
    if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
      console.error("Could not play the dialogue blip.", error);
    }
  });
}

function finishTyping() {
  if (!typingTimer) return;
  window.clearInterval(typingTimer);
  typingTimer = undefined;
  dialogueText.textContent = typingText;
  typingIndex = typingText.length;
  continueButton.hidden = false;
}

function typeLine(text, speed, blip) {
  window.clearInterval(typingTimer);
  typingText = text;
  typingIndex = 0;
  dialogueText.textContent = "";
  continueButton.hidden = true;
  typingTimer = window.setInterval(() => {
    const character = typingText[typingIndex];
    dialogueText.textContent += character;
    playBlip(blip);
    typingIndex += 1;

    if (typingIndex >= typingText.length) {
      window.clearInterval(typingTimer);
      typingTimer = undefined;
      continueButton.hidden = false;
    }
  }, speed);
}

function showDialogue(nextLines, options = {}) {
  if (options.delay) {
    dialogueBox.classList.add("is-hidden");
    window.setTimeout(() => showDialogue(nextLines, { ...options, delay: 0 }), options.delay);
    return;
  }
  lines = nextLines;
  lineIndex = 0;
  activeSequence = options.sequence || "";
  dialogueBox.classList.toggle("is-red", options.color === "red");
  dialogueBox.classList.toggle("is-italic", options.italic === true);
  dialogueBox.classList.remove("is-hidden");
  typeLine(lines[0], options.speed || 30, options.blip || "normal");
}

function hideDialogue() {
  window.clearInterval(typingTimer);
  typingTimer = undefined;
  continueButton.hidden = true;
  dialogueBox.classList.add("is-hidden");
}

function showAction(label, action, color = "white", isDrink = false) {
  actionButton.textContent = label;
  actionButton.dataset.action = action;
  actionButton.classList.toggle("is-red", color === "red");
  actionButton.classList.toggle("is-drink", isDrink);
  actionButton.hidden = false;
}

function hideAction() {
  actionButton.hidden = true;
  actionButton.dataset.action = "";
}

function beginParty() {
  hideDialogue();
  partyForeground.classList.add("is-visible");
  cup.classList.add("is-visible");
  music.volume = 0.75;
  music.play().catch((error) => {
    if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
      console.error("Could not play the party soundtrack.", error);
    }
  });
  // Give the party scene a moment to settle before presenting the first drink.
  window.setTimeout(() => beginDrinks("intro"), 2000);
}

function beginDrinks(sequence) {
  activeSequence = sequence;
  drinkCount = 0;
  showDrinkButton();
}

function showDrinkButton() {
  showAction("drink", "drink", "white", true);
}

function drink() {
  hideAction();
  cup.src = "images/cup-drink.png";
  // Restore the held cup after each sip, then choose the next story beat.
  window.setTimeout(() => {
    cup.src = "images/cup-hold.png";
    drinkCount += 1;

    if (activeSequence === "intro" && drinkCount >= 2) {
      showDialogue(["You feel a presence behind you."], {
        color: "red",
        italic: true,
        sequence: "presence"
      });
      return;
    }

    if (activeSequence === "party" && drinkCount === 2) {
      fadeMusicTo(0.5, 1400);
      colorFlash.classList.remove("is-active");
      void colorFlash.offsetWidth;
      colorFlash.classList.add("is-active");
    }

    if (activeSequence === "party" && drinkCount >= 3) {
      showDialogue(["I feel funny."], {
        speed: 78,
        sequence: "funny"
      });
      return;
    }

    if (activeSequence === "final-drink") {
      showDialogue([
        "I think I'm being watched.",
        "...",
        "I should leave.",
        "..."
      ], {
        speed: 72,
        sequence: "watched"
      });
      return;
    }

    showDrinkButton();
  }, 2500);
}

function fadeMusicTo(targetVolume, duration) {
  window.clearInterval(musicFadeTimer);
  const startVolume = music.volume;
  const startedAt = performance.now();
  musicFadeTimer = window.setInterval(() => {
    const progress = Math.min((performance.now() - startedAt) / duration, 1);
    music.volume = startVolume + (targetVolume - startVolume) * progress;
    if (progress === 1) {
      window.clearInterval(musicFadeTimer);
      musicFadeTimer = undefined;
    }
  }, 40);
}

function fadeToPartyBack() {
  hideAction();
  partyForeground.classList.remove("is-visible");
  cup.classList.remove("is-visible");
  backdrop.src = "images/party-bg.jpg";
  requestAnimationFrame(() => backdrop.classList.add("is-visible"));
  window.setTimeout(() => {
    showDialogue(["..."], { sequence: "turn-back" });
  }, 500);
}

function returnToPartyFront() {
  hideDialogue();
  backdrop.classList.remove("is-visible");
  partyForeground.classList.add("is-visible");
  cup.classList.add("is-visible");
  window.setTimeout(() => {
    window.setTimeout(() => beginDrinks("party"), 1500);
  }, 450);
}

function showWatchedDialogue() {
  hideDialogue();
  window.setTimeout(() => {
    showDialogue([
      "Such a pretty doll.",
      "So vulnerable.",
      "So alone.",
      "...",
      "Let's go home."
    ], {
      speed: 70,
      blip: "deep",
      color: "red",
      sequence: "threat"
    });
  }, 2000);
}

function fadeToMan() {
  hideAction();
  hideDialogue();
  partyForeground.classList.remove("is-visible");
  cup.classList.remove("is-visible");
  backdrop.classList.remove("is-visible");
  window.setTimeout(() => {
    backdrop.src = "images/man-bg.jpg";
    requestAnimationFrame(() => {
      backdrop.classList.add("is-visible");
      window.setTimeout(() => {
        // Reveal one scattered whisper each second during the eight-second shot.
        let revealCount = 0;
        hauntingTimer = window.setInterval(() => {
          const word = document.createElement("span");
          word.className = "haunting-word";
          word.textContent = revealCount % 2 === 0 ? "him" : "it's him";
          word.style.left = `${8 + Math.random() * 78}%`;
          word.style.top = `${8 + Math.random() * 78}%`;
          hauntingText.append(word);
          revealCount += 1;

          if (revealCount === 7) {
            window.clearInterval(hauntingTimer);
            hauntingTimer = undefined;
          }
        }, 1000);
        window.setTimeout(() => {
          backdrop.classList.add("is-immediate");
          backdrop.classList.remove("is-visible");
          music.pause();
          music.currentTime = 0;
          partyForeground.classList.remove("is-visible");
          cup.classList.remove("is-visible");
          window.clearInterval(hauntingTimer);
          hauntingTimer = undefined;
          hauntingText.replaceChildren();
          window.setTimeout(() => {
            backdrop.classList.remove("is-immediate");
            showDialogue([
              "I don't remember much, but...",
              "That was my final straw."
            ], {
              sequence: "ending"
            });
          }, 350);
        }, 8000);
      }, 450);
    });
  }, 350);
}

function advanceDialogue() {
  if (typingTimer) {
    finishTyping();
    return;
  }

  if (lineIndex < lines.length - 1) {
    lineIndex += 1;
    const isSlow = ["funny", "watched", "threat"].includes(activeSequence);
    const isDeep = activeSequence === "threat";
    typeLine(lines[lineIndex], isSlow ? 72 : 30, isDeep ? "deep" : "normal");
    return;
  }

  switch (activeSequence) {
    case "intro":
      beginParty();
      break;
    case "presence":
      hideDialogue();
      window.setTimeout(() => showAction("turn around", "party-turn", "red"), 350);
      break;
    case "turn-back":
      returnToPartyFront();
      break;
    case "funny":
      hideDialogue();
      beginDrinks("final-drink");
      break;
    case "watched":
      showWatchedDialogue();
      break;
    case "threat":
      hideDialogue();
      window.setTimeout(() => showAction("turn around", "man-turn", "red"), 350);
      break;
    case "ending":
      hideDialogue();
      window.close();
      window.setTimeout(() => {
        if (!window.closed) {
          dialogueText.textContent = "The end. You can close this page now.";
          dialogueBox.classList.remove("is-hidden");
        }
      }, 150);
      break;
  }
}

continueButton.addEventListener("click", advanceDialogue);

actionButton.addEventListener("click", () => {
  switch (actionButton.dataset.action) {
    case "drink":
      drink();
      break;
    case "party-turn":
      fadeToPartyBack();
      break;
    case "man-turn":
      fadeToMan();
      break;
  }
});

showDialogue([
  "I don't go to parties much.",
  "Never really liked people like that.",
  "But he was going to be there.",
  "I thought it would've been fun."
], {
  sequence: "intro",
  delay: 500
});
