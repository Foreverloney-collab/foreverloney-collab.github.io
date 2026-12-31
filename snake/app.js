// Makes the game an app on a phone: the button "Install" on the start menu, with picture steps for
// phones that need them, the version number, playing without internet, and updates. version.js has the
// number, manifest.webmanifest the name, the icon and the full screen, and sw.js saves the files.

const versionText = document.querySelector("#version");
const installButton = document.querySelector("#install");
const installHelp = document.querySelector("#install-help");
const installSteps = document.querySelector("#install-steps");

const isInstalled = matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone === true;
// An iPad says that it is a Mac, but a Mac has no touch screen.
const isIphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
// Browsers only install a page from a safe address (https), not a file or a page from the Wi-Fi at home.
let canInstall = isPhone && !isInstalled && isSecureContext && location.protocol !== "file:";
let installPrompt = null; // Android's own window for installing, when Chrome has it ready.

// Only a website can work without internet. A file on the computer does not need it.
const canSave = Boolean(navigator.serviceWorker) && isSecureContext && location.protocol.startsWith("http");
let registration = null; // The browser's side of sw.js.
let isSaved = false; // All files are on the phone, so the game works without internet.

const LOOK_EVERY = 30 * 60 * 1000; // It looks for a new version this often at most, in milliseconds.
const UPDATE_LIMIT = 6000; // If the change takes longer, the player can try again, in milliseconds.
const updateButton = document.querySelector("#update");
let lookedAt = 0; // On the clock of the phone. performance.now() can stand still while a phone sleeps.
let watched = null; // The registration that watchForUpdate listens to.
let isUpdateReady = false; // A new version is on the phone, and waits until it may be used.

// The small drawings in the steps. They look like the buttons on the phone.
const draw = (shapes) => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes}</svg>`;
const DRAWINGS = {
  share: draw(`<path d="M12 15V3M8 6.5 12 2.5l4 4M8 10H5.5v11h13V10H16"/>`),
  add: draw(`<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>`),
  on: draw(`<rect class="on" x="1.5" y="6" width="21" height="12" rx="6"/><circle class="knob" cx="16.5" cy="12" r="4.6"/>`),
  off: draw(`<rect class="off" x="1.5" y="6" width="21" height="12" rx="6"/><circle class="knob" cx="7.5" cy="12" r="4.6"/>`),
  menu: draw(`<circle class="dot" cx="12" cy="5" r="2"/><circle class="dot" cx="12" cy="12" r="2"/><circle class="dot" cx="12" cy="19" r="2"/>`),
  phone: draw(`<path d="M14 2.5H7.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V15M17 3v8M13.5 7.5 17 11l3.5-3.5"/>`),
  icon: `<img src="icon-192.png" alt="">`,
};

// Each step is a drawing and a text.
const INSTALL_STEPS = isIphone
  ? [
      ["share", `Tap <b>Share</b>. If you do not see it, tap <b>•••</b> first.`],
      ["add", `Scroll down and tap <b>Add to Home Screen</b>.`],
      ["on", `Leave <b>Open as Web App</b> on, if it is there. Tap <b>Add</b>.`],
      ["icon", `Open the new icon <b>once with internet</b>, then play there. The app has its own scores.`],
    ]
  : [
      ["menu", `Tap the menu <b>⋮</b> of the browser.`],
      ["phone", `Tap <b>Install app</b> or <b>Add to Home screen</b>.`],
      ["add", `Tap <b>Install</b>.`],
      ["icon", `Open the new icon and play.`],
    ];

// What to do if the browser lets the game save nothing.
const SAVING_STEPS = isIphone
  ? [
      ["menu", `Open the <b>Settings</b> of the iPhone. Tap <b>Apps</b>, <b>Safari</b> and <b>Advanced</b>.`],
      ["off", `Turn <b>Block All Cookies</b> off.`],
      ["icon", `Close the game completely and open it again.`],
    ]
  : [
      ["menu", `Open the settings of your browser, and look for <b>cookies</b> or <b>site data</b>.`],
      ["on", `Allow this page to save data.`],
      ["icon", `Close the game and open it again.`],
    ];

function showHelp(title, steps, note) {
  fingers.clear(); // Another finger that lifts now would start the game.
  document.querySelector("#install-title").textContent = title;
  installSteps.innerHTML = steps.map(([name, text]) => `<li>${DRAWINGS[name]}<span>${text}</span></li>`).join("");
  document.querySelector("#install-note").textContent = note;
  installHelp.showModal();
}

function showInstallHelp() {
  showHelp("Install Snake 3D", INSTALL_STEPS, `Is it not there? Then open this page in ${isIphone ? "Safari" : "Chrome"}.`);
}

// save.js calls this. The player can close it and play anyway.
function showSavingHelp() {
  showHelp(
    "Your scores are not being saved",
    SAVING_STEPS,
    "Until then, scores, levels and rounds are gone when you close the game. If it does not help: do not use a private tab, and check if the storage is full.",
  );
}

async function install() {
  if (!installPrompt) {
    showInstallHelp();
    return;
  }

  const prompt = installPrompt;

  fingers.clear();
  installPrompt = null; // It only works once.
  await prompt.prompt();
}

// script.js calls this when it shows the start menu or the panel at the end.
function showAppState() {
  const isMenu = panel.className === "start";

  versionText.textContent = isMenu ? `Version ${VERSION}` : "";
  installButton.hidden = !isMenu || !canInstall || isUpdateReady; // There is only room for one of them.
  updateButton.hidden = !isUpdateReady || isRunning(); // Not while a round from before is waiting.
  newRoundButton.hidden = !isRunning();
  lookForUpdate();
  if (isMenu && !isRunning()) {
    const news = isSavingBlocked() ? " Your scores are not being saved." : isSaved ? " Ready to play offline." : "";

    message.textContent = `${HOW_TO.start}${news}`;
  }
  tellIfBlocked();
}

if (isPhone) {
  // Chrome sends this when the game can be installed. The button on the menu then opens its window.
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
  });
  window.addEventListener("appinstalled", () => {
    canInstall = false;
    showAppState();
  });
  installButton.addEventListener("click", install);

  // The website links to the game with #install. An iPhone needs the steps in any case.
  if (location.hash === "#install" && canInstall && isIphone) {
    window.addEventListener("load", showInstallHelp);
  }
}

document.querySelector("#install-close").addEventListener("click", () => installHelp.close());

// Saves the game on the phone, or goes on with it if the internet was gone before.
async function saveGame() {
  try {
    registration = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
  } catch {
    return; // Without internet at the first visit. The next try is when the internet is back.
  }
  if (watched !== registration) {
    watched = registration;
    watchForUpdate();
  }
  lookForUpdate();

  const worker = registration.active ?? (await waitForWorker(registration.installing ?? registration.waiting));

  if (!worker) {
    return;
  }

  const { port1, port2 } = new MessageChannel();

  port1.onmessage = ({ data }) => {
    isSaved = data;
    if (!panel.hidden) {
      showAppState();
    }
  };
  worker.postMessage("save", [port2]);
}

// Looks for a new version, but never during a round. The browser downloads it in the background.
function lookForUpdate() {
  if (registration?.active && !isRunning() && Math.abs(Date.now() - lookedAt) >= LOOK_EVERY) {
    lookedAt = Date.now();
    registration.update().catch(() => {}); // Without internet, it looks again later.
  }
}

// Shows the button when a new version is saved completely.
function watchForUpdate() {
  const show = () => {
    isUpdateReady = true;
    if (!panel.hidden) {
      showAppState();
    }
  };
  const watch = () => {
    const worker = registration.installing;

    if (!worker || !registration.active) {
      return; // Nothing is new, or this is the first visit.
    }
    // During the first visit, a new version does not wait. It is active at once, and this page still
    // shows the old one.
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" || worker.state === "activated") {
        show();
      }
    });
  };

  registration.addEventListener("updatefound", watch);
  watch();
  if (registration.waiting && registration.active) {
    show();
  }
}

// Changes to the new version. The page has to open again for that, so this is only for the button,
// which is not there during a round. The scores and levels are not part of it.
async function useUpdate() {
  updateButton.textContent = "Updating...";
  if (registration.waiting) {
    const isUsed = waitForWorker(registration.waiting);

    registration.waiting.postMessage("use");
    const isDone = await Promise.race([isUsed.then(() => true), new Promise((resolve) => setTimeout(resolve, UPDATE_LIMIT, false))]);

    if (!isDone) {
      updateButton.textContent = "Update ready";
      return;
    }
  }
  if (isRunning()) {
    updateButton.textContent = "Update ready"; // The player has started a round. Not now.
    return;
  }
  location.reload();
}

// Returns the worker when it is ready, or null if it could not save all files.
function waitForWorker(worker) {
  return new Promise((resolve) => {
    const look = () => {
      if (worker.state === "activated") {
        resolve(worker);
      } else if (worker.state === "redundant") {
        resolve(null);
      }
    };

    worker.addEventListener("statechange", look);
    look();
  });
}

if (canSave) {
  // The picture comes first.
  window.addEventListener("load", saveGame);
  window.addEventListener("online", () => {
    if (!isSaved) {
      saveGame();
    }
  });
  // Who comes back to the game after a while.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      lookForUpdate();
    }
  });
  updateButton.addEventListener("click", useUpdate);
  if (isInstalled) {
    window.addEventListener("load", () => askToKeep()); // The files too, not only the scores.
  }
}
