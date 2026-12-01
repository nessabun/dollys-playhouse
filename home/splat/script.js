const beeButton = document.querySelector(".bee");
const beeImage = beeButton.querySelector("img");
const dialogue = document.querySelector(".dialogue-text");
const dialogueBox = document.querySelector(".dialogue");
const continueIndicator = document.querySelector(".continue-indicator");
const handCursor = document.querySelector(".hand-cursor");

const sequences = [
  { imagePath: "images/tiger.png", splatPath: "images/tiger-splat.png", name: "Tiger" },
  { imagePath: "images/parents.png", splatPath: "images/parents-splat.png", name: "Parents" },
  { imagePath: "images/v.png", splatPath: "images/v-splat.png", name: "V" },
  { imagePath: "images/dolly-sketch.png", splatPath: "images/dolly-splat.png", name: "Dolly" }
];
const blipSoundPath = "blips/ah.mp3";
const totalBeeClicks = sequences.length;
const finalSequenceLines = ["it hurts. it hurts.", "it hurts."];
const typingSpeed = 32;
const blipLength = 45;
const splatDialogueDelay = 1500;
const blipPlayers = Array.from({ length: 4 }, () => {
  const player = new Audio(blipSoundPath);
  player.preload = "auto";
  return player;
});
let beeClicks = 0;
let phase = "intro-first";
let typingTimer;
let dialogueDelayTimer;
let typingText = "";
let typingIndex = 0;
let blipIndex = 0;

function playBlip() {
  // Reuse a small player pool so quick letters can overlap without playing the full file.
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
    // Autoplay restrictions and a player being reused can reject play without being actionable.
    if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
      console.error("Could not play the dialogue blip.", error);
    }
  });
}

function finishTyping() {
  if (typingTimer) {
    window.clearInterval(typingTimer);
    typingTimer = undefined;
  }
  dialogue.textContent = typingText;
  typingIndex = typingText.length;
  continueIndicator.hidden = false;
}

function typeDialogue(text) {
  window.clearInterval(typingTimer);
  typingTimer = undefined;
  typingText = text;
  typingIndex = 0;
  dialogue.textContent = "";
  continueIndicator.hidden = true;

  typingTimer = window.setInterval(() => {
    const character = typingText[typingIndex];
    dialogue.textContent += character;
    playBlip();
    typingIndex += 1;

    if (typingIndex >= typingText.length) {
      window.clearInterval(typingTimer);
      typingTimer = undefined;
      continueIndicator.hidden = false;
    }
  }, typingSpeed);
}

function setPhase(nextPhase, text, delay = 0) {
  phase = nextPhase;
  window.clearTimeout(dialogueDelayTimer);

  if (delay > 0) {
    dialogueBox.classList.add("is-hidden");
    dialogue.textContent = "";
    continueIndicator.hidden = true;
    dialogueDelayTimer = window.setTimeout(() => {
      dialogueDelayTimer = undefined;
      dialogueBox.classList.remove("is-hidden");
      typeDialogue(text);
    }, delay);
    return;
  }

  dialogueBox.classList.remove("is-hidden");
  typeDialogue(text);
}

function endPage() {
  document.body.classList.add("finished");
  window.close();

  window.setTimeout(() => {
    if (!window.closed) {
      dialogue.textContent = "The end. You can close this page now.";
      document.body.classList.remove("finished");
    }
  }, 150);
}

document.addEventListener("pointermove", (event) => {
  handCursor.style.left = `${event.clientX}px`;
  handCursor.style.top = `${event.clientY}px`;
});

document.addEventListener("click", (event) => {
  // Bee clicks are handled separately so they never advance dialogue.
  if (event.target.closest(".bee")) return;

  // Keep the new splat dialogue from advancing before its delayed reveal.
  if (dialogueDelayTimer) return;

  // A click during typing fills in the current line before advancing dialogue.
  if (typingTimer) {
    finishTyping();
    return;
  }

  if (phase === "final") {
    endPage();
    return;
  }

  if (phase === "intro-first") {
    setPhase("intro-second", "but he bit me");
  } else if (phase === "intro-second") {
    phase = "ready";
    dialogueBox.classList.add("is-hidden");
    document.body.classList.add("hand-active");
  } else if (phase === "sting-first") {
    if (beeClicks === totalBeeClicks) {
      setPhase("final", finalSequenceLines[1]);
    } else {
      setPhase("sting-second", "i had to get rid of them");
    }
  } else if (phase === "sting-second" && beeClicks < totalBeeClicks) {
    const nextSequence = sequences[beeClicks];
    beeImage.src = nextSequence.imagePath;
    beeImage.alt = nextSequence.name;
    beeButton.setAttribute("aria-label", nextSequence.name);
    phase = "ready";
    dialogueBox.classList.add("is-hidden");
  }
});

beeButton.addEventListener("click", (event) => {
  // Stop propagation in every state, including while a splat is on screen.
  event.stopPropagation();

  if (phase !== "ready") return;

  // Each bee click replaces the image and begins its two-line dialogue.
  beeClicks += 1;
  const sequence = sequences[beeClicks - 1];
  beeImage.src = sequence.splatPath;
  beeImage.alt = `${sequence.name} splat`;
  beeButton.setAttribute("aria-label", beeClicks === totalBeeClicks ? `Final ${sequence.name} splat` : `${sequence.name} splat`);
  const firstLine = beeClicks === totalBeeClicks ? finalSequenceLines[0] : "i was hurt.";
  setPhase("sting-first", firstLine, splatDialogueDelay);
});

typeDialogue("i love my cat Tiger");
