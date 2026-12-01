const hand = document.querySelector(".hand");
const ink = hand.querySelector(".ink");
const stage = document.querySelector(".stage");
const notes = document.querySelector(".tickle-notes");
const cursor = document.querySelector(".hmm-cursor");
const overlay = document.querySelector("#draw-overlay");
const hitCanvas = document.createElement("canvas");
hitCanvas.width = 500;
hitCanvas.height = 500;
const hitContext = hitCanvas.getContext("2d", { willReadFrequently: true });
const handHitImage = new Image();
const fallingInk = document.querySelector(".falling-ink");
const ticklePhrases = [
  "ouch",
  "stop",
  "it hurts",
  "ow",
  "i can't take it",
  "no more",
  "why me?",
  "all your fault"
];
const dripThreshold = 18;
let wasOverHand = false;
let promptTimer;
let wordTimer;
let wordCount = 0;
let dripTimer;
const maxDrawWords = 60;

// Read the PNG's alpha channel so transparent space around the hand isn't interactive.
handHitImage.addEventListener("load", () => {
  hitContext.drawImage(handHitImage, 0, 0, 500, 500);
});
handHitImage.src = "handup.png";

// Hide the buildup when drawing resumes, then restart its five-second idle delay.
function clearDrawWords() {
  window.clearInterval(wordTimer);
  wordTimer = undefined;
  wordCount = 0;
  overlay.replaceChildren();
}

// The prompts accumulate and overlap, but stop growing after a screen-filling layer.
function addDrawWord() {
  if (wordCount >= maxDrawWords) {
    window.clearInterval(wordTimer);
    wordTimer = undefined;
    return;
  }

  const word = document.createElement("p");
  word.className = "draw-prompt";
  word.textContent = "do it";
  word.style.left = `${Math.random() * 100}%`;
  word.style.top = `${Math.random() * 100}%`;
  word.style.fontSize = `clamp(120px, ${20 + Math.random() * 28}vw, 420px)`;
  word.style.animationDelay = `${Math.random() * -0.2}s`;
  overlay.append(word);
  wordCount += 1;
}

// Show the first word after five idle seconds and add more at a steady pace.
function showDrawPromptLater() {
  window.clearTimeout(promptTimer);
  promptTimer = window.setTimeout(() => {
    overlay.classList.add("is-visible");
    addDrawWord();
    wordTimer = window.setInterval(addDrawWord, 850);
  }, 5000);
}

function handPointFromEvent(event) {
  const screenMatrix = hand.getScreenCTM();
  if (!screenMatrix) return null;

  const point = hand.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  return point.matrixTransform(screenMatrix.inverse());
}

// Convert a point on the hand image into screen coordinates for falling drips.
function handScreenPoint(x, y) {
  const screenMatrix = hand.getScreenCTM();
  if (!screenMatrix) return null;

  const point = hand.createSVGPoint();
  point.x = x;
  point.y = y;
  return point.matrixTransform(screenMatrix);
}

// Let each drop fall from the bottom edge of the arm to the bottom of the viewport.
function addFallingDrip() {
  const armX = 180 + Math.random() * 105;
  const point = handScreenPoint(armX, 498);
  if (!point) return;

  const startY = Math.min(point.y, window.innerHeight - 8);
  const drip = document.createElement("span");
  drip.className = "falling-drip";
  drip.style.setProperty("--drip-start-x", `${point.x}px`);
  drip.style.setProperty("--drip-start-y", `${startY}px`);
  drip.style.setProperty("--drip-distance", `${Math.max(0, window.innerHeight - startY + 12)}px`);
  drip.style.setProperty("--drip-length", `${10 + Math.random() * 16}px`);
  drip.style.setProperty("--drip-width", `${2 + Math.random() * 2}px`);
  drip.style.setProperty("--drip-duration", `${0.9 + Math.random() * 1.1}s`);
  fallingInk.append(drip);
  drip.addEventListener("animationend", () => drip.remove(), { once: true });
}

function startDripping() {
  if (dripTimer) return;

  ink.classList.add("is-dripping");
  addFallingDrip();
  dripTimer = window.setInterval(addFallingDrip, 320);
}

// Lines span the hand image; the SVG mask trims them to the PNG silhouette.
function addInkLine(y) {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("class", "ink-line");
  line.setAttribute("x1", "0");
  line.setAttribute("x2", "500");
  line.setAttribute("y1", y.toFixed(1));
  line.setAttribute("y2", y.toFixed(1));
  line.setAttribute("stroke-width", (Math.random() * 1.4 + 1.6).toFixed(1));
  line.setAttribute("opacity", (Math.random() * 0.2 + 0.75).toFixed(2));
  ink.append(line);

  const lineCount = ink.querySelectorAll(".ink-line").length;
  if (lineCount >= dripThreshold) startDripping();
}

// Place a short-lived reaction close to each new ink mark.
function addTickleNote(clientX, clientY) {
  const bounds = stage.getBoundingClientRect();
  const note = document.createElement("span");
  const offsetX = (Math.random() - 0.5) * 150;
  const offsetY = (Math.random() - 0.5) * 110;
  const x = Math.max(4, Math.min(bounds.width - 110, clientX - bounds.left + offsetX));
  const y = Math.max(4, Math.min(bounds.height - 30, clientY - bounds.top + offsetY));

  note.className = "tickle-note";
  note.textContent = ticklePhrases[Math.floor(Math.random() * ticklePhrases.length)];
  note.style.left = `${x}px`;
  note.style.top = `${y}px`;
  note.style.rotate = `${(Math.random() - 0.5) * 20}deg`;
  notes.append(note);
  note.addEventListener("animationend", () => note.remove(), { once: true });
}

function tickleHand() {
  // Restart the short shake whenever the pointer enters the hand silhouette.
  hand.classList.remove("is-tickled");
  void hand.getBoundingClientRect();
  hand.classList.add("is-tickled");
}

document.addEventListener("pointermove", (event) => {
  cursor.style.left = `${event.clientX}px`;
  cursor.style.top = `${event.clientY}px`;
  cursor.classList.add("is-visible");

  const point = handPointFromEvent(event);
  const isOverHand = point &&
    hitContext.getImageData(Math.floor(point.x), Math.floor(point.y), 1, 1).data[3] > 16;

  if (!isOverHand) {
    wasOverHand = false;
    return;
  }

  overlay.classList.remove("is-visible");
  clearDrawWords();
  showDrawPromptLater();
  if (!wasOverHand) {
    addInkLine(point.y);
    addTickleNote(event.clientX, event.clientY);
    tickleHand();
  }
  wasOverHand = true;
});

document.addEventListener("pointerleave", () => {
  cursor.classList.remove("is-visible");
  wasOverHand = false;
});

// Start the idle countdown as soon as the page is ready.
showDrawPromptLater();
