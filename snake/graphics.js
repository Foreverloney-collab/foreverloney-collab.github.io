// Finds out how beautiful the picture can be on this phone without getting slow. It measures how
// many images a second there are, lowers the graphics step by step if they are too few, and
// remembers what was best. If that does not help, for example because the phone never shows more
// than 30 images a second, the graphics go back up. It only changes something while the snake
// rests: in a pause or after the end. A computer always has the best graphics.

// The steps, from the best one down.
//   dots      how many dots the picture has for each pixel of the page, at most. A sharp phone has 3.
//   detail    how fine the shadows and the light of a boost are, as a part of the best.
//   drifters  only one of so many snowflakes, stars and so on is shown.
//   pieces    the same for the streaks and sparks at a speed-up.
// The snake, the food, the lava with its warnings and the portals stay as they are.
const GRAPHICS = [
  { dots: 2, detail: 1, drifters: 1, pieces: 1 },
  { dots: 1.6, detail: 1, drifters: 1, pieces: 1 },
  { dots: 1.6, detail: 0.5, drifters: 2, pieces: 2 },
  { dots: 1.25, detail: 0.5, drifters: 4, pieces: 4 },
];
const BEST_GRAPHICS = { dots: Infinity, detail: 1, drifters: 1, pieces: 1 }; // For a computer.
const GRAPHICS_KEY = "snake-3d-graphics"; // Where the browser saves the best step for this phone.

const GOOD_RATE = 57; // Images a second. With 60 or more, the game is smooth.
const SAME_RATE = 0.9; // A step helps if the others have less than this part of its rate.
const MEASURE_TIME = 10000; // The snake must move for so long before the graphics may change, in milliseconds.
const ROUNDS_BEFORE_TRY = 3; // After so many good measurements, it tries if the phone can do more again.
const LONGEST_IMAGE = 250; // What takes longer is a break, in milliseconds.

// { step, rates, isDone, good, wait, isTry }. rates has the images a second of each step that was
// tried, or null. isDone says that the search for the best step is over. good counts the good
// measurements since then, and at wait of them it tries a better step. isTry says that it does now.
let graphics = loadGraphics();
let measured = { time: 0, images: 0 }; // Since the graphics have changed or were judged.
let graphicsTimer = null;

function loadGraphics() {
  const start = { step: 0, rates: GRAPHICS.map(() => null), isDone: false, good: 0, wait: ROUNDS_BEFORE_TRY, isTry: false };

  if (!isPhone) {
    return start;
  }

  try {
    const saved = { ...start, ...JSON.parse(localStorage.getItem(GRAPHICS_KEY)) };
    const isRight = GRAPHICS[saved.step] && Array.isArray(saved.rates) && saved.rates.length === GRAPHICS.length && saved.wait > 0 && saved.good >= 0;

    return isRight ? saved : start;
  } catch (error) {
    return start; // It is damaged, or the browser blocks storage.
  }
}

function getGraphics() {
  return isPhone ? GRAPHICS[graphics.step] : BEST_GRAPHICS;
}

// If this one of many small things is shown, when only one of so many is. It takes them in pairs,
// because every second one is often on the other side.
function isShown(i, every) {
  return Math.floor(i / 2) % every === 0;
}

// How many dots a picture has for each pixel of the page.
function getSharpness() {
  return Math.min(window.devicePixelRatio, getGraphics().dots);
}

// picture.js calls this for each image on a phone, with the time since the one before.
function measureImage(passed) {
  if (passed > 0 && passed < LONGEST_IMAGE) {
    measured.time += passed;
    measured.images++;
  }
}

// touch.js calls this in a pause and at the end of a game.
function planGraphics() {
  clearTimeout(graphicsTimer);
  if (measured.time >= MEASURE_TIME) {
    // After the end, the snake still moves a bit, and in a pause the phone may be going to another app.
    graphicsTimer = setTimeout(improveGraphics, isOver ? 1000 : 100);
  }
}

function improveGraphics() {
  const isResting = isOver || (isPaused && countTimer === null);

  if (!isResting || document.hidden) {
    return; // Next time.
  }

  if (isOver && isFoodMoving()) {
    graphicsTimer = setTimeout(improveGraphics, 500); // The latest food is still on its way to the tail.
    return;
  }

  const { step } = graphics;

  judgeGraphics((1000 * measured.images) / measured.time);
  measured = { time: 0, images: 0 };
  if (graphics.step !== step) {
    applyGraphics();
  }

  try {
    localStorage.setItem(GRAPHICS_KEY, JSON.stringify(graphics));
  } catch (error) {
    console.error("Could not save the graphics:", error);
  }
}

// Decides about the next step. rate is how many images a second there were with this one.
function judgeGraphics(rate) {
  const { step, rates, isDone } = graphics;

  // It was slow before with this better step. If it still is, it goes back, and waits longer
  // before the next try.
  if (graphics.isTry) {
    graphics.isTry = false;
    graphics.good = 0;
    if (rate >= GOOD_RATE) {
      rates[step] = rate;
    } else {
      graphics.step++;
      graphics.wait *= 4;
    }
    return;
  }

  // If the search was over, it only starts again if the game has become clearly slower since.
  if (rate >= GOOD_RATE || (isDone && rate >= SAME_RATE * rates[step])) {
    rates[step] = rate;
    graphics.isDone = true;
    graphics.good = rate >= GOOD_RATE ? graphics.good + 1 : 0;
    // Perhaps the phone was only slow for a while, because it was hot or saved its battery.
    if (step > 0 && graphics.good >= graphics.wait) {
      graphics.step--;
      graphics.isTry = true;
    }
    return;
  }
  if (isDone) {
    graphics.rates.fill(null);
    graphics.isDone = false;
  }
  graphics.good = 0;
  graphics.rates[step] = rate;

  if (step < GRAPHICS.length - 1) {
    graphics.step++;
    return;
  }

  // Everything was tried. The best graphics that are about as fast as the fastest win. If nothing
  // has helped, those are the ones from before.
  const fastest = Math.max(...graphics.rates);

  graphics.step = graphics.rates.findIndex((item) => item !== null && item >= SAME_RATE * fastest);
  graphics.isDone = true;
}
