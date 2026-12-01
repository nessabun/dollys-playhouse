const petals = document.querySelector("#petals");
const flower = document.querySelector("#flower");
const flowerStage = document.querySelector(".flower-stage");
const pluckLines = document.querySelector("#pluck-lines");
const dialogueBox = document.querySelector("#dialogue-box");
const dialogueText = document.querySelector("#dialogue-text");
const continueButton = document.querySelector("#continue-button");
const petalCount = 12;
const blipPath = "blip/ah.mp3";
const blipLength = 42;
const blipPlayers = Array.from({ length: 4 }, () => {
  const player = new Audio(blipPath);
  player.preload = "auto";
  return player;
});

let pluckedCount = 0;
let currentLines = [];
let currentLine = 0;
let typingTimer;
let typingText = "";
let typingIndex = 0;
let blipIndex = 0;
let phase = "flower";

for (let index = 0; index < petalCount; index += 1) {
  const petal = document.createElement("button");
  petal.className = "petal";
  petal.type = "button";
  petal.style.setProperty("--angle", `${index * (360 / petalCount)}deg`);
  petal.setAttribute("aria-label", `Pluck petal ${index + 1} of ${petalCount}`);
  petal.addEventListener("click", () => pluckPetal(petal));
  petals.append(petal);
}

function playBlip() {
  const player = blipPlayers[blipIndex];
  blipIndex = (blipIndex + 1) % blipPlayers.length;
  player.pause();
  player.currentTime = 0;
  player.play().then(() => {
    window.setTimeout(() => {
      player.pause();
      player.currentTime = 0;
    }, blipLength);
  }).catch((error) => {
    if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
      console.error("Could not play the dialogue blip.", error);
    }
  });
}

function pluckPetal(petal) {
  if (phase !== "flower") return;

  phase = "plucking";
  petal.disabled = true;
  petal.classList.add("is-plucked");
  pluckedCount += 1;

  const isFinalPetal = pluckedCount === petalCount;
  const isLoved = !isFinalPetal && pluckedCount % 2 === 1;
  const line = document.createElement("div");
  line.className = `pluck-line ${isLoved ? "loves" : "not-loved"}`;
  line.textContent = isLoved ? "He loves me." : "he loves me not.";
  pluckLines.prepend(line);

  window.setTimeout(() => {
    petal.remove();
    phase = isFinalPetal ? "waiting" : "flower";
  }, 220);

  if (isFinalPetal) {
    window.setTimeout(beginAfterFlower, 3000);
  }
}

function beginAfterFlower() {
  document.body.classList.add("after-flower");
  flowerStage.classList.add("is-gone");
  pluckLines.replaceChildren();
  window.setTimeout(() => {
    flower.remove();
    dialogueBox.classList.remove("is-hidden");
    currentLines = ["'He loves me not'...?", "Ha...", "Haha...!"];
    currentLine = 0;
    phase = "opening";
    typeDialogue(currentLines[currentLine], 105);
  }, 500);
}

function finishTyping() {
  if (!typingTimer) return;
  window.clearInterval(typingTimer);
  typingTimer = undefined;
  dialogueText.textContent = typingText;
  typingIndex = typingText.length;
  continueButton.hidden = false;
}

function typeDialogue(text, speed) {
  window.clearInterval(typingTimer);
  typingTimer = undefined;
  typingText = text;
  typingIndex = 0;
  dialogueText.textContent = "";
  dialogueText.classList.toggle("is-larger", text === "AHAHAHAHAHAHAHAHA");
  continueButton.hidden = true;

  typingTimer = window.setInterval(() => {
    dialogueText.textContent += typingText[typingIndex];
    playBlip();
    typingIndex += 1;

    if (typingIndex >= typingText.length) {
      window.clearInterval(typingTimer);
      typingTimer = undefined;
      continueButton.hidden = false;
    }
  }, speed);
}

function showLine(index, speed) {
  currentLine = index;
  typeDialogue(currentLines[currentLine], speed);
}

function shakeScreen() {
  document.body.classList.remove("shake");
  void document.body.offsetWidth;
  document.body.classList.add("shake");
  window.setTimeout(() => document.body.classList.remove("shake"), 450);
}

function beginLaughter() {
  shakeScreen();
  document.body.classList.add("laughter");
  phase = "laughter";
  currentLines = ["HAHAHAHAHAHA", "AHAHAHAHAHAHAHAHA"];
  showLine(0, 25);
}

function beginSilence() {
  shakeScreen();
  document.body.classList.remove("laughter");
  document.body.classList.add("silence");
  phase = "silence";
  currentLines = ["...", ".....", ".......", "I knew.", "I wish I didn't.", "It's too late for regrets now."];
  showLine(0, 48);
}

function endPage() {
  phase = "finished";
  document.body.classList.add("finished");
  window.setTimeout(() => {
    window.close();
  }, 550);
}

continueButton.addEventListener("click", () => {
  if (typingTimer) {
    finishTyping();
    return;
  }

  if (phase === "opening") {
    if (currentLine < currentLines.length - 1) {
      showLine(currentLine + 1, 105);
    } else {
      beginLaughter();
    }
    return;
  }

  if (phase === "laughter") {
    if (currentLine === 0) {
      shakeScreen();
      showLine(1, 25);
    } else {
      beginSilence();
    }
    return;
  }

  if (phase === "silence") {
    if (currentLine < currentLines.length - 1) {
      showLine(currentLine + 1, 48);
    } else {
      endPage();
    }
  }
});
