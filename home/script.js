const tracks = [
  { title: "glitter ✩‧₊˚", artist: "lexycat", src: "../music/glitter.mp3" },
  { title: "Young Girl A", artist: "Shiina Mota", src: "../music/young-girl-a.mp3" },
  { title: "With Pain Still Lingering Together", artist: "PROJECT SEKAI COLORFUL STAGE!", src: "../music/with-pain-still-lingering-together.mp3" },
  { title: "Final Duet", artist: "Bluerra-sai", src: "../music/final-duet.mp3" },
  { title: "Echo", artist: "Crusher-P", src: "../music/echo.mp3" },
  { title: "Cubism", artist: "OMGkawaiiAngel", src: "../music/cubism.mp3" },
  { title: "Burnt Rice", artist: "Shawn Wasabi", src: "../music/burnt-rice.mp3" }
];

// Keep the floating mascot in one shared template so it appears on every page.
const mascotMarkup = `
  <div class="mascot-wrap" id="mascot">
    <img class="mascot" src="../images/dolly.png" alt="Dolly, the site mascot">
  </div>`;

function showFirstVisitWarning() {
  const warningKey = "moonbeam-motel-warning-dismissed";
  try {
    if (localStorage.getItem(warningKey)) return;
  } catch (error) {
    console.warn("Could not read the welcome notice preference:", error);
  }

  const dialog = document.createElement("dialog");
  dialog.className = "welcome-warning";
  dialog.setAttribute("aria-labelledby", "warning-title");
  dialog.innerHTML = `
    <div class="warning-sparkle" aria-hidden="true">✦ ✧ ✦</div>
    <p class="eyebrow">before you enter the playhouse...</p>
    <h2 id="warning-title">Warnings</h2>
    <p>This project contains themes of depictions and implications of death, suicide, depression, self harm, abuse, sexual abuse, drugging, scopophobia and murder. if any of these are triggering to you, please don't force yourself to enter and remember to take breaks if needed.</p>
    <button class="pill-link warning-dismiss" type="button">enter <span aria-hidden="true">♡</span></button>`;
  document.body.append(dialog);

  function rememberWarningDismissal() {
    try {
      localStorage.setItem(warningKey, "yes");
    } catch (error) {
      console.warn("Could not save the welcome notice preference:", error);
    }
  }

  dialog.addEventListener("close", () => {
    rememberWarningDismissal();
  });
  dialog.addEventListener("cancel", rememberWarningDismissal);
  dialog.querySelector(".warning-dismiss").addEventListener("click", () => {
    rememberWarningDismissal();
    dialog.close();
  });
  dialog.showModal();
}

document.body.insertAdjacentHTML("beforeend", mascotMarkup);
showFirstVisitWarning();

const player = document.querySelector(".music-player");
const audio = document.querySelector("#audio-player");
const playButton = document.querySelector("#play-button");
const shuffleButton = document.querySelector("#shuffle-button");
const previousButton = document.querySelector("#previous-button");
const nextButton = document.querySelector("#next-button");
const trackTitle = document.querySelector("#track-title");
const trackArtist = document.querySelector("#track-artist");
const playerStatus = document.querySelector("#player-status");
const volumeSlider = document.querySelector("#volume-slider");
const volumeValue = document.querySelector("#volume-value");

let trackIndex = 0;
let isShuffleOn = false;

function updatePlaybackState(isPlaying) {
  player.classList.toggle("is-playing", isPlaying);
  playButton.textContent = isPlaying ? "Ⅱ" : "▶";
  playButton.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
  playButton.title = isPlaying ? "Pause" : "Play";
  playerStatus.textContent = isPlaying ? "playing" : "paused";
}

async function loadTrack(index, autoplay = false) {
  if (tracks.length === 0) return;

  trackIndex = (index + tracks.length) % tracks.length;
  const track = tracks[trackIndex];
  trackTitle.textContent = track.title || "Untitled soundtrack";
  trackArtist.textContent = track.artist || "Unknown artist";
  audio.src = track.src;
  audio.load();

  if (autoplay) {
    try {
      await audio.play();
    } catch (error) {
      updatePlaybackState(false);
      playerStatus.textContent = "could not play MP3";
      console.error(`Could not play "${track.title}" at ${track.src}:`, error);
    }
  }
}

function getNextTrackIndex(direction) {
  if (isShuffleOn && direction > 0 && tracks.length > 1) {
    const choices = tracks.map((_, index) => index).filter((index) => index !== trackIndex);
    return choices[Math.floor(Math.random() * choices.length)];
  }
  return (trackIndex + direction + tracks.length) % tracks.length;
}

if (player) {
  audio.volume = Number(volumeSlider.value) / 100;

  if (tracks.length > 0) {
    for (const button of [playButton, shuffleButton, previousButton, nextButton]) {
      button.disabled = false;
    }
    loadTrack(0);
    playerStatus.textContent = "click play to listen";

    playButton.addEventListener("click", async () => {
      if (audio.paused) {
        try {
          await audio.play();
        } catch (error) {
          playerStatus.textContent = "could not play MP3";
          console.error(`Could not play "${tracks[trackIndex].title}" at ${tracks[trackIndex].src}:`, error);
        }
      } else {
        audio.pause();
      }
    });

    nextButton.addEventListener("click", () => {
      void loadTrack(getNextTrackIndex(1), !audio.paused);
    });

    previousButton.addEventListener("click", () => {
      if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
      }
      void loadTrack(getNextTrackIndex(-1), !audio.paused);
    });

    shuffleButton.addEventListener("click", () => {
      isShuffleOn = !isShuffleOn;
      shuffleButton.setAttribute("aria-pressed", String(isShuffleOn));
      playerStatus.textContent = isShuffleOn ? "shuffle on" : (audio.paused ? "paused" : "playing");
    });

    // Continue through the configured playlist when a track finishes.
    audio.addEventListener("ended", () => {
      void loadTrack(getNextTrackIndex(1), true);
    });
    audio.addEventListener("play", () => updatePlaybackState(true));
    audio.addEventListener("pause", () => updatePlaybackState(false));
    audio.addEventListener("error", () => {
      updatePlaybackState(false);
      playerStatus.textContent = "MP3 file not found";
      console.error(`Could not load MP3: ${tracks[trackIndex].src}`);
    });
  } else {
    trackTitle.textContent = "your playlist";
    trackArtist.textContent = "add MP3 tracks in script.js";
    playerStatus.textContent = "add MP3 tracks in script.js";
  }

  volumeSlider.addEventListener("input", () => {
    audio.volume = Number(volumeSlider.value) / 100;
    volumeValue.value = volumeSlider.value;
  });
}

const customCursor = document.querySelector(".sparkle-cursor");
const mascot = document.querySelector(".mascot");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mascotImages = {
  normal: "../images/dolly.png",
  happy: "../images/dolly-happy.png",
  mad: "../images/dolly-mad.png"
};

const warningDialog = document.querySelector(".welcome-warning");
if (warningDialog && customCursor) {
  warningDialog.append(customCursor);
  warningDialog.addEventListener("close", () => document.body.append(customCursor), { once: true });
}

document.addEventListener("pointerover", (event) => {
  if (!(event.target instanceof Element) || !mascot) return;

  const secret = event.target.closest(".secret-charm, .book-secret");
  const interactive = event.target.closest("a, button, input, select, [tabindex='0']");
  mascot.src = mascotImages[secret ? "mad" : interactive ? "happy" : "normal"];
  mascot.classList.toggle("is-happy", Boolean(interactive) && !secret);
});
document.addEventListener("pointerout", (event) => {
  if (event.relatedTarget || !mascot) return;
  mascot.src = mascotImages.normal;
  mascot.classList.remove("is-happy");
});

if (customCursor && window.matchMedia("(pointer: fine)").matches && !reducedMotion.matches) {
  document.body.classList.add("has-sparkle-cursor");
  let lastSparkle = 0;

  window.addEventListener("pointermove", (event) => {
    customCursor.style.left = `${event.clientX}px`;
    customCursor.style.top = `${event.clientY}px`;

    if (Date.now() - lastSparkle > 85) {
      const sparkle = document.createElement("span");
      sparkle.className = "sparkle";
      sparkle.textContent = Math.random() > 0.5 ? "✧" : "·";
      sparkle.style.left = `${event.clientX + (Math.random() * 14 - 7)}px`;
      sparkle.style.top = `${event.clientY + (Math.random() * 14 - 7)}px`;
      document.body.append(sparkle);
      window.setTimeout(() => sparkle.remove(), 700);
      lastSparkle = Date.now();
    }
  });

  document.addEventListener("pointerdown", () => {
    customCursor.textContent = "✧";
  });
  document.addEventListener("pointerup", () => {
    customCursor.textContent = "✦";
  });
}

// Pick one illustrated ad for this visit and avoid showing the same one twice in a row.
const adImage = document.querySelector("#ad-image");
const adLink = document.querySelector("#ad-link");
if (adImage && adLink) {
  const ads = [
    { title: "Caehdus Archives", image: "../images/caehdusarchives.png", href: "https://caehdus.neocities.org/" },
    { title: "Frammy Jammy", image: "../images/frammyjammy.png", href: "https://frammyjammy.com/" },
    { title: "Lazer Bunny", image: "../images/lazerbunny.png", href: "https://lazer-bunny.neocities.org/" },
    { title: "MIDIfreak", image: "../images/midifreak.png", href: "https://midifreak.online/" },
    { title: "Mimikitty49", image: "../images/mimikitty49.png", href: "https://mimikitty49.neocities.org/" }
  ];
  let previousAd = -1;
  try {
    const savedAd = sessionStorage.getItem("moonbeam-motel-last-ad");
    if (savedAd !== null) {
      const savedIndex = Number(savedAd);
      if (Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < ads.length) {
        previousAd = savedIndex;
      }
    }
  } catch (error) {
    console.warn("Could not read the previous advertisement:", error);
  }
  const availableAds = ads.map((_, index) => index).filter((index) => index !== previousAd);
  const adIndex = availableAds[Math.floor(Math.random() * availableAds.length)];
  const ad = ads[adIndex];
  adImage.src = ad.image;
  adImage.alt = ad.title;
  adLink.href = ad.href;
  adLink.setAttribute("aria-label", `Visit ${ad.title}`);
  try {
    sessionStorage.setItem("moonbeam-motel-last-ad", String(adIndex));
  } catch (error) {
    console.warn("Could not save the displayed advertisement:", error);
  }
}

