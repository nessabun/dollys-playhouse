const hanger = document.querySelector(".hanger");
const pinataButton = document.querySelector(".pinata");
const pinataImage = pinataButton.querySelector("img");
const stickCursor = document.querySelector(".stick-cursor");
const confettiLayer = document.querySelector(".confetti-layer");

const pinataImagePath = "images/pinata.png";
const dollyHangImagePath = "images/dolly-hang.png";
const confettiColors = ["#ed5f99", "#f7a14b", "#f3d529", "#68bdc8", "#a76baa"];
const gravity = 12;
const ropeLength = 2.4;
const damping = 1.35;
const dollyHangDuration = 100;
const confettiPieceCount = 28;

let angle = 0;
let angularVelocity = 0;
let lastFrameTime = 0;
let returnToPinataTimer;
let strikeTimer;
let wiggleFrame;

// Integrate a damped pendulum so the piñata keeps swinging naturally after a hit.
function animateSwing(timestamp) {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const deltaTime = Math.min((timestamp - lastFrameTime) / 1000, 0.04);
  lastFrameTime = timestamp;

  const angularAcceleration = -(gravity / ropeLength) * Math.sin(angle);
  angularVelocity += angularAcceleration * deltaTime;
  angularVelocity *= Math.exp(-damping * deltaTime);
  angle += angularVelocity * deltaTime;

  hanger.style.transform = `translateX(-50%) rotate(${angle}rad)`;

  if (Math.abs(angle) < 0.002 && Math.abs(angularVelocity) < 0.006) {
    angle = 0;
    angularVelocity = 0;
    hanger.style.transform = "translateX(-50%)";
    lastFrameTime = 0;
    return;
  }

  window.requestAnimationFrame(animateSwing);
}

// Scatter short-lived paper pieces around the piñata when it is struck.
function burstConfetti() {
  const sceneBounds = confettiLayer.getBoundingClientRect();
  const pinataBounds = pinataButton.getBoundingClientRect();
  const originX = pinataBounds.left + pinataBounds.width / 2;
  const originY = pinataBounds.top + pinataBounds.height / 2;
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < confettiPieceCount; index += 1) {
    const piece = document.createElement("span");
    const angle = (Math.PI * 2 * index) / confettiPieceCount + (Math.random() - 0.5) * 0.35;
    const distance = 55 + Math.random() * 105;
    const color = confettiColors[index % confettiColors.length];

    piece.className = "confetti-piece";
    piece.style.left = `${originX - sceneBounds.left}px`;
    piece.style.top = `${originY - sceneBounds.top}px`;
    piece.style.setProperty("--piece-width", `${5 + Math.random() * 5}px`);
    piece.style.setProperty("--piece-height", `${8 + Math.random() * 7}px`);
    piece.style.setProperty("--piece-color", color);
    piece.style.setProperty("--drift-x", `${Math.cos(angle) * distance}px`);
    piece.style.setProperty("--drift-y", `${Math.sin(angle) * distance}px`);
    piece.style.setProperty("--spin", `${Math.random() * 720 - 360}deg`);
    piece.addEventListener("animationend", () => piece.remove(), { once: true });
    fragment.append(piece);
  }

  confettiLayer.append(fragment);
}

// Add momentum, briefly swap the image, and replay the hit effects on every click.
function hitPinata(event) {
  const bounds = pinataButton.getBoundingClientRect();
  const hitSide = event.clientX < bounds.left + bounds.width / 2 ? 1 : -1;
  angularVelocity += hitSide * 2.3;

  if (!lastFrameTime) {
    window.requestAnimationFrame(animateSwing);
  }

  pinataButton.classList.remove("is-hit");
  window.cancelAnimationFrame(wiggleFrame);
  wiggleFrame = window.requestAnimationFrame(() => {
    pinataButton.classList.add("is-hit");
  });

  burstConfetti();
  pinataImage.src = dollyHangImagePath;
  pinataImage.alt = "Dolly hanging from the string";
  window.clearTimeout(returnToPinataTimer);
  returnToPinataTimer = window.setTimeout(() => {
    pinataImage.src = pinataImagePath;
    pinataImage.alt = "A colorful piñata hanging from a string";
    returnToPinataTimer = undefined;
  }, dollyHangDuration);
}

pinataButton.addEventListener("click", hitPinata);

document.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse" || event.pointerType === "pen") {
    document.body.classList.add("stick-active");
    stickCursor.style.left = `${event.clientX - 12}px`;
    stickCursor.style.top = `${event.clientY - 10}px`;
  }
});

document.addEventListener("pointerdown", () => {
  document.body.classList.add("is-striking");
  window.clearTimeout(strikeTimer);
  strikeTimer = window.setTimeout(() => {
    document.body.classList.remove("is-striking");
    strikeTimer = undefined;
  }, 120);
});

document.addEventListener("pointerup", () => {
  document.body.classList.remove("is-striking");
  window.clearTimeout(strikeTimer);
  strikeTimer = undefined;
});

document.addEventListener("pointerleave", (event) => {
  if (event.target === document) {
    document.body.classList.remove("stick-active", "is-striking");
  }
});
