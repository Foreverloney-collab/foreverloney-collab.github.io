// Playing with the fingers, on phones and tablets: a swipe steers, a tap starts, goes on and plays
// again, and there is a button for a pause. On a computer none of this happens, also not if it has
// a touch screen besides its mouse: there, script.js does it all with the keyboard.

const isPhone = matchMedia("(pointer: coarse)").matches; // True if a finger is what it is mostly used with.

const SWIPE_LENGTH = 24; // The snake turns when a finger has moved this far, in pixels of the page.
const SWIPE_CLEAR = 1.5; // A second turn without lifting must go this many times as far that way as the other way.
// Right after the end and after a pause begins, a tap does nothing for so long, in milliseconds.
const END_REST = 700;
const PAUSE_REST = 400;
const COUNT_FROM = 3; // The countdown after a pause.
const COUNT_TIME = 600; // How long each number shows, in milliseconds.

const pauseButton = document.querySelector("#pause");
const countText = document.querySelector("#count");

const fingers = new Map(); // The fingers on the screen: { x, y, button, canTap, last }. last is where it swiped to.
let countTimer = null; // The timer of the countdown, or null if there is none.
let restUntil = 0; // Taps do nothing until then.
let shownState = ""; // "playing", "paused", "over" or "ready".

// The browser would only press a button if no other finger is on the screen and this one lies very
// still. So endTouch presses it, and the browser does nothing: no click, no zoom and no selecting.
function startTouch(event) {
  if (installHelp.open) {
    return; // It works like any page.
  }
  if (event.cancelable) {
    event.preventDefault();
  }

  for (const { identifier, clientX, clientY } of event.changedTouches) {
    fingers.set(identifier, {
      x: clientX,
      y: clientY,
      // "Play" does the same as a tap anywhere.
      button: event.target.closest?.("button:not(#play)") ?? null,
      canTap: performance.now() >= restUntil,
      last: null,
    });
  }
}

function moveTouch(event) {
  if (installHelp.open) {
    return; // It works like any page.
  }
  if (event.cancelable) {
    event.preventDefault(); // Never scrolls, zooms or refreshes the page.
  }

  for (const { identifier, clientX, clientY } of event.changedTouches) {
    const finger = fingers.get(identifier);

    if (finger) {
      swipe(finger, clientX, clientY);
    }
  }
}

// Turns the snake as soon as the finger has moved far enough. It can go on to the next turn without
// lifting.
function swipe(finger, x, y) {
  const [right, down] = [x - finger.x, y - finger.y];
  const [far, less] = [Math.max(Math.abs(right), Math.abs(down)), Math.min(Math.abs(right), Math.abs(down))];

  if (far < SWIPE_LENGTH) {
    return;
  }
  finger.canTap = false;

  const isAcross = Math.abs(right) > Math.abs(down);
  const way = isAcross ? (right > 0 ? "ArrowRight" : "ArrowLeft") : down > 0 ? "ArrowDown" : "ArrowUp";

  // A slanting swipe is one turn, and not two.
  if (finger.last !== null && way !== finger.last && far < SWIPE_CLEAR * less) {
    return;
  }
  finger.x = x;
  finger.y = y;
  if (isRunning() && !isPaused) {
    if (way !== finger.last) {
      turn(DIRECTIONS[way]);
    }
    finger.last = way;
  }
}

function endTouch(event) {
  for (const { identifier } of event.changedTouches) {
    const finger = fingers.get(identifier);

    fingers.delete(identifier);
    if (!finger?.canTap || event.type !== "touchend") {
      continue;
    }
    if (finger.button) {
      finger.button.click(); // Does nothing if it is disabled.
    } else {
      tap();
    }
  }
}

function tap() {
  if (isPaused) {
    startCountdown();
  } else {
    play(); // Does nothing during a game.
  }
}

// ---- The pause ----

// Gives the player time to get ready, on a computer only for a round from before. The snake moves when it is over.
function startCountdown() {
  if (countTimer !== null) {
    return;
  }
  prepareSpeedUp(); // The phone may have been turned.
  panel.hidden = true; // It is there when a round from before was opened.
  countDown(COUNT_FROM);
}

function countDown(number) {
  if (number === 0) {
    countTimer = null;
    continueGame();
    return;
  }
  countTimer = setTimeout(() => countDown(number - 1), COUNT_TIME);
  showTouchState();
  countText.textContent = number;
}

function stopCountdown() {
  clearTimeout(countTimer);
  countTimer = null;
}

// Shows what belongs to a running game, a pause or the end. script.js calls this after each change.
// style.css hides the pause button and the menu when they are not needed.
function showTouchState() {
  if (!isPhone) {
    // Here it only counts down when a round from before goes on.
    countText.hidden = countTimer === null;
    countText.classList.add("counting");
    return;
  }

  const isWaiting = isPaused && countTimer === null;
  const state = isWaiting ? "paused" : isOver ? "over" : isRunning() ? "playing" : "ready";

  if (state !== shownState) {
    shownState = state;
    restUntil = performance.now() + (state === "over" ? END_REST : state === "paused" ? PAUSE_REST : 0);
    // A finger that is on the screen now was there for something else.
    fingers.forEach((finger) => (finger.canTap = false));
  }
  document.documentElement.classList.toggle("playing", state === "playing");
  countText.hidden = !isPaused || !panel.hidden; // With a round from before, the panel says it.
  countText.classList.toggle("counting", !isWaiting);
  if (isWaiting) {
    countText.innerHTML = "Paused<small>Tap to go on</small>";
  }
  if (isPaused) {
    message.textContent = isWaiting ? `Paused. ${HOW_TO.goOn}` : messageBefore;
  }
  if (isWaiting || isOver) {
    planGraphics();
  } else {
    clearTimeout(graphicsTimer);
  }
}

if (isPhone) {
  document.documentElement.classList.add("phone");
  pauseButton.hidden = false;
  pauseButton.addEventListener("click", () => pauseGame());

  document.addEventListener("touchstart", startTouch, { passive: false });
  document.addEventListener("touchmove", moveTouch, { passive: false });
  document.addEventListener("touchend", endTouch);
  document.addEventListener("touchcancel", endTouch);
  document.addEventListener("gesturestart", (event) => event.preventDefault()); // The zoom of an iPhone.
  document.addEventListener("contextmenu", (event) => event.preventDefault()); // A long press.

  // The phone is turned.
  matchMedia("(orientation: portrait)").addEventListener("change", () => pauseGame());
  screen.orientation?.addEventListener?.("change", () => pauseGame()); // Also from one side to the other.
}
