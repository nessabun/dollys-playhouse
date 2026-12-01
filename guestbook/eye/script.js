const messageSet = [
  "you are being watched",
  "it sees you",
  "behind you",
  "you're never alone",
  "we know what you've done",
  "you're being followed",
  "don't look away",
  "we can see you"
];
const messages = Array.from({ length: 3 }, () => messageSet).flat();

const whispers = document.querySelector(".whispers");
const watchers = document.querySelector(".watchers");
const watcherCount = 18;
const openedWatchers = new Set();
let nextMessageIndex = 0;
let messageTimer;
let resizeFrame;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function addWhispers() {
  messages.forEach((message) => {
    const whisper = document.createElement("p");
    whisper.className = "whisper";
    whisper.textContent = message;
    whisper.style.setProperty("--whisper-opacity", randomBetween(0.1, 0.19).toFixed(2));
    whispers.append(whisper);
    whisper.hidden = true;
  });

  positionWhispers();
}

function positionWhispers() {
  const placedMessages = [];
  whispers.querySelectorAll(".whisper").forEach((whisper) => {
    const wasHidden = whisper.hidden;
    whisper.hidden = false;
    const maxLeft = Math.max(12, window.innerWidth - whisper.offsetWidth - 12);
    const maxTop = Math.max(12, window.innerHeight - whisper.offsetHeight - 12);
    const gap = Math.max(6, window.innerHeight * 0.008);
    const fitsAt = (candidateTop) => !placedMessages.some((placed) =>
      candidateTop < placed.top + placed.height + gap &&
      candidateTop + whisper.offsetHeight + gap > placed.top
    );
    let top = 12;

    for (let attempt = 0; attempt < 80; attempt += 1) {
      top = randomBetween(12, maxTop);
      if (fitsAt(top)) break;
    }

    if (!fitsAt(top)) {
      for (top = 12; top <= maxTop; top += 2) {
        if (fitsAt(top)) break;
      }
    }
    whisper.style.left = `${randomBetween(12, maxLeft)}px`;
    whisper.style.top = `${top}px`;
    placedMessages.push({ top, height: whisper.offsetHeight });
    whisper.hidden = wasHidden;
  });
}

function showNextMessage() {
  const whisper = whispers.children[nextMessageIndex];
  if (!whisper) return;

  whisper.hidden = false;
  nextMessageIndex += 1;
}

function revealMessageAfterDelay() {
  if (messageTimer || nextMessageIndex >= messages.length) return;

  messageTimer = window.setTimeout(() => {
    showNextMessage();
    messageTimer = undefined;
    revealMessageAfterDelay();
  }, 1100);
}

function openWatcher(watcher) {
  if (openedWatchers.has(watcher)) return;

  openedWatchers.add(watcher);
  watcher.classList.add("is-open");
  watcher.setAttribute("aria-pressed", "true");
  if (openedWatchers.size >= 2) revealMessageAfterDelay();
}

function positionWatchers() {
  const placed = [];
  const watcherElements = [...watchers.querySelectorAll(".watcher")];

  watcherElements.forEach((watcher) => {
    const width = watcher.offsetWidth;
    const height = watcher.offsetHeight;
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const maxLeft = Math.max(halfWidth + 4, window.innerWidth - halfWidth - 4);
    const maxTop = Math.max(halfHeight + 4, window.innerHeight - halfHeight - 4);
    let position = { left: 4, top: 4 };

    for (let attempt = 0; attempt < 4000; attempt += 1) {
      position = {
        left: randomBetween(halfWidth + 4, maxLeft),
        top: randomBetween(halfHeight + 4, maxTop)
      };
      const gap = 8;
      const overlaps = placed.some((other) =>
        position.left - halfWidth < other.left + other.width + gap &&
        position.left + halfWidth + gap > other.left &&
        position.top - halfHeight < other.top + other.height + gap &&
        position.top + halfHeight + gap > other.top
      );
      if (!overlaps) break;
    }

    watcher.style.left = `${position.left}px`;
    watcher.style.top = `${position.top}px`;
    placed.push({ left: position.left - halfWidth, top: position.top - halfHeight, width, height });
  });
}

function addWatchers() {
  for (let index = 0; index < watcherCount; index += 1) {
    const watcher = document.createElement("button");
    watcher.className = "watcher";
    watcher.type = "button";
    watcher.setAttribute("aria-label", `Reveal hidden eye, location ${index + 1}`);
    watcher.setAttribute("aria-pressed", "false");
    watcher.innerHTML = `
      <span class="eye" aria-hidden="true"><span class="pupil"></span></span>`;
    watcher.addEventListener("pointerenter", () => openWatcher(watcher));
    watcher.addEventListener("focus", () => openWatcher(watcher));
    watcher.addEventListener("click", () => openWatcher(watcher));
    watchers.append(watcher);
  }

  positionWatchers();
}

function followPointer(event) {
  document.querySelectorAll(".watcher.is-open .eye").forEach((eye) => {
    const pupil = eye.querySelector(".pupil");
    const bounds = eye.getBoundingClientRect();
    const deltaX = event.clientX - (bounds.left + bounds.width / 2);
    const deltaY = event.clientY - (bounds.top + bounds.height / 2);
    const distance = Math.hypot(deltaX, deltaY) || 1;
    const travelX = Math.max(0, (bounds.width - pupil.offsetWidth) / 2 - 1);
    const travelY = Math.max(0, (bounds.height - pupil.offsetHeight) / 2 - 1);
    const offsetX = (deltaX / distance) * Math.min(travelX, Math.abs(deltaX));
    const offsetY = (deltaY / distance) * Math.min(travelY, Math.abs(deltaY));
    pupil.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;
  });
}

addWhispers();
addWatchers();
window.addEventListener("pointermove", followPointer, { passive: true });
window.addEventListener("resize", () => {
  if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
  resizeFrame = window.requestAnimationFrame(() => {
    positionWatchers();
    positionWhispers();
    resizeFrame = undefined;
  });
});
