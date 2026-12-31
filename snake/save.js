// Keeps the best scores, the open levels and a round that is not over yet, so that they are still
// there when the game opens again.
//
// Everything is saved twice. The first place is localStorage: the game reads it at once when it opens.
// But the browser only writes it down for good a few seconds later, so the latest score can get lost
// if the phone closes the game right after it. So there is a copy in a second place (IndexedDB), and
// the browser is asked to write that down immediately. When the game opens, the better of the two wins.
// A best score never gets lower here.

const ROUND_KEY = "snake-3d-round";
const OVER_KEY = "snake-3d-round-over"; // When the latest saved round was over.
const COPY_NAME = "snake-3d-saves";
const ROUND_VERSION = 1; // Make it higher if an older round can no longer be read.
// The same for a level where lava spreads. In version 1.1 of the game, which had 1 here, the lava spread
// to other squares. So the rounds of all other levels can still go on, also after an update or an undo.
const SPREAD_VERSION = 2;

let copyState = canSave ? "opening" : "none"; // Then "works" or "failed". Only a website has a copy.
let copyBase = null; // The database with the copy.
const COPY_LIMIT = 5000; // If the database has not answered by then, it counts as gone, in milliseconds.
let isCopying = false;
let mustCopyAgain = false; // Something has changed while the latest copy was being written.
let hasStorageFailed = false; // localStorage did not work the last time.
let hasToldBlocked = false;
let savedRound = null; // The round as it was saved last, or null.
let roundChangedAt = 0; // When a round was saved or taken away last, on the clock of the phone.
let isJustOpened = true; // The player has not chosen anything yet, so the copy may still bring a round back.
let hasAskedToKeep = false;
let isRoundReplaced = false; // The player sees why a round from before cannot go on.

// ---- The first place ----

// Returns true if it worked.
function store(key, value) {
  try {
    localStorage.setItem(key, value);
    hasStorageFailed = false;
  } catch (error) {
    console.error(`Could not save ${key}:`, error);
    hasStorageFailed = true;
  }

  return !hasStorageFailed;
}

// Finds out if this browser lets the game save anything, before the player has something to lose.
function testStorage() {
  const key = "snake-3d-test";

  if (store(key, "yes")) {
    localStorage.removeItem(key);
  }
}

// ---- The copy ----

function limitTime(promise) {
  let timer;

  return Promise.race([
    promise,
    new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("The database does not answer")), COPY_LIMIT);
    }),
  ]).finally(() => clearTimeout(timer));
}

// Waits for the answer of the database.
function getAnswer(request) {
  return limitTime(new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
}

async function connect() {
  const request = indexedDB.open(COPY_NAME, 1);

  request.onupgradeneeded = () => request.result.createObjectStore("saves");
  copyBase = await getAnswer(request);

  const base = copyBase;

  base.onversionchange = () => base.close();
}

// Opens the copy, and takes over what is better or newer in it.
async function openCopy() {
  try {
    await connect();

    const copy = await getAnswer(copyBase.transaction("saves").objectStore("saves").get("all"));

    if (copy) {
      useCopy(copy);
    }
    copyState = "works";
    writeCopy();
  } catch (error) {
    console.error("Could not open the copy of the scores:", error);
    copyState = "failed";
  }
  showAppState();
}

function useCopy(copy) {
  const before = LEVELS.map(isOpen).join();
  const isUntouched = isJustOpened && !panel.hidden;
  const missing = LEVELS.map(({ id }) => id).filter((id) => copy.kept?.includes(id) && !keptLevels.includes(id));

  // The levels that stay open come first, as in updateBestScore. Otherwise a score from the copy would
  // be taken for one from before 2026-12-28 the next time, and could open a level.
  keptLevels.push(...missing);
  store(KEPT_LEVELS_KEY, keptLevels.filter(Boolean).join());

  for (const item of LEVELS) {
    const best = toBestScore(copy.scores?.[item.id], item);

    if (best > bestScores[item.id]) {
      bestScores[item.id] = best;
      store(item.storageKey, best);
    }
  }
  // The player may have started already. Then only the scores and the level buttons change.
  bestBefore = Math.max(bestBefore, isUntouched && !isRunning() ? bestScores[level.id] : 0);
  showLevelButtons();
  showScores();
  if (!isUntouched) {
    return;
  }

  const round = readRound(copy.round);

  // The first place can be older, if the game was closed before the browser had written it down.
  if (round && round.at > Math.max(savedRound?.at ?? 0, loadOverTime())) {
    openRound(round);
  } else if (savedRound && copy.round === null && copy.roundChangedAt > savedRound.at) {
    chooseLevel(LEVELS.findLast(isOpen)); // That round was over already.
  } else if (!isRunning() && !isRoundReplaced && LEVELS.map(isOpen).join() !== before) {
    chooseLevel(LEVELS.findLast(isOpen));
  }
}

// Writes the copy. If it is still writing, it does so once more after that. A phone can cut the
// connection while the game is in the background, so then it connects again.
async function writeCopy() {
  if (["none", "opening"].includes(copyState)) {
    return;
  }
  if (isCopying) {
    mustCopyAgain = true;
    return;
  }
  isCopying = true;
  try {
    do {
      mustCopyAgain = false;
      if (!copyBase) {
        await connect();
      }
      try {
        await putCopy();
      } catch {
        copyBase.close();
        copyBase = null;
        await connect();
        await putCopy();
      }
    } while (mustCopyAgain);
    copyState = "works";
  } catch (error) {
    console.error("Could not write the copy of the scores:", error);
    copyState = "failed"; // The next save tries it again.
  }
  isCopying = false;
}

function putCopy() {
  return limitTime(new Promise((resolve, reject) => {
    const transaction = copyBase.transaction("saves", "readwrite", { durability: "strict" });
    const saves = transaction.objectStore("saves");
    const request = saves.get("all");

    request.onsuccess = () => {
      const scores = {};

      // Another tab may have saved a higher score.
      for (const item of LEVELS) {
        scores[item.id] = Math.max(bestScores[item.id], toBestScore(request.result?.scores?.[item.id], item));
      }
      const kept = [...new Set([...keptLevels, ...(request.result?.kept ?? [])])].filter(Boolean);

      saves.put({ scores, kept, round: savedRound, roundChangedAt }, "all");
    };
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
  }));
}

// ---- The round ----

const getRoundVersion = (item) => (item.spread.length > 0 ? SPREAD_VERSION : ROUND_VERSION);

const getWayName = (way) => Object.keys(DIRECTIONS).find((name) => DIRECTIONS[name].x === way?.x && DIRECTIONS[name].y === way?.y) ?? null;

// Saves the running round exactly as it is. All times are how long something still takes, because the
// clock starts again when the game opens. at says when the round was like this.
function saveRound(at = Date.now()) {
  if (!isRunning()) {
    return;
  }

  const now = isPaused ? pauseStart : performance.now();

  savedRound = {
    version: getRoundVersion(level),
    at,
    level: level.id,
    snake: snake.map(({ x, y, through }) => (through ? { x, y, through: getWayName(through) } : { x, y })),
    food: food && { x: food.x, y: food.y },
    foodKind,
    goldenApple: goldenApple && { x: goldenApple.x, y: goldenApple.y, left: goldenApple.ends - now },
    boostLeft: boostEnds === null ? null : boostEnds - now,
    warningsGiven,
    landingSteps,
    landedFor: landingStart === null ? null : now - landingStart,
    lavaCount,
    glowing: glowing && { endsIn: glowing.ends - now, left: glowing.left, isWaiting: glowing.isWaiting },
    foodsEaten,
    direction: getWayName(direction),
    nextTurns: nextTurns.map(getWayName),
    score,
    timeLeft: isPaused ? timeLeft : Math.max(0, stepDue - now),
    bestBefore,
    news,
  };
  roundChangedAt = at;
  store(ROUND_KEY, JSON.stringify(savedRound));
  writeCopy();
}

// The round is over, or the player starts a new one.
function forgetRound() {
  if (savedRound) {
    store(OVER_KEY, Date.now()); // So that an old copy cannot bring it back.
  }
  savedRound = null;
  roundChangedAt = Date.now();
  try {
    localStorage.removeItem(ROUND_KEY);
  } catch (error) {
    console.error("Could not remove the saved round:", error);
  }
  writeCopy();
}

function loadOverTime() {
  try {
    return Number(localStorage.getItem(OVER_KEY)) || 0;
  } catch {
    return 0;
  }
}

function loadRound() {
  try {
    return readRound(JSON.parse(localStorage.getItem(ROUND_KEY)));
  } catch (error) {
    console.error("Could not load the round:", error);
    return null;
  }
}

// Returns the round if everything in it is possible, and null if not. With isOldLava, the round is from
// before the lava spread as it does now.
function readRound(round) {
  const item = LEVELS.find(({ id }) => id === round?.level);

  if (!item || !Number.isFinite(round.at) || ![ROUND_VERSION, getRoundVersion(item)].includes(round.version) || !Array.isArray(round.snake) || !Array.isArray(round.nextTurns)) {
    return null;
  }

  const isCount = (number, most) => Number.isInteger(number) && number >= 0 && number <= most;
  const isTime = (time) => Number.isFinite(time) && Math.abs(time) <= 60000;
  const isSquare = (square) => isCount(square?.x, BOARD_SIZE - 1) && isCount(square.y, BOARD_SIZE - 1);
  const isWay = (name) => Object.hasOwn(DIRECTIONS, name);
  // Before the lava began to spread, there is no difference.
  const isOldLava = round.version !== getRoundVersion(item) && (round.lavaCount !== 0 || Boolean(round.glowing));
  const isBlocked = (square) =>
    item.blocks.some((block) => isInBlock(square, block)) ||
    (!isOldLava && item.spread.slice(0, round.lavaCount).some((area) => isInArea(square, area)));
  const { snake: squares, food: apple, goldenApple: golden, glowing: glow } = round;
  const all = [...squares, apple, golden].filter(Boolean);

  const isRight =
    squares.length > 0 &&
    isCount(round.lavaCount, item.spread.length) &&
    all.every((square) => isSquare(square) && !isBlocked(square)) &&
    new Set(all.map(({ x, y }) => `${x},${y}`)).size === all.length &&
    squares.every(({ through }) => through === undefined || isWay(through)) &&
    (apple || golden) &&
    ["apple", "cherries"].includes(round.foodKind) &&
    (!golden || isTime(golden.left)) &&
    (!glow || (round.lavaCount < item.spread.length && isTime(glow.endsIn) && isTime(glow.left))) &&
    [round.boostLeft, round.landedFor].every((time) => time === null || isTime(time)) &&
    isTime(round.timeLeft) &&
    isCount(round.landingSteps, LANDING_STEPS) &&
    (round.landingSteps > 0) === (round.landedFor !== null) &&
    isCount(round.warningsGiven, WARNING_COUNT) &&
    round.foodsEaten === squares.length - 1 &&
    isCount(round.score, getMaxScore(item)) &&
    isCount(round.bestBefore, getMaxScore(item)) &&
    round.nextTurns.length <= MOST_TURNS &&
    round.nextTurns.every(isWay) &&
    (isWay(round.direction) || (round.direction === null && round.nextTurns.length > 0)) &&
    typeof round.news === "string";

  return isRight ? { ...round, isOldLava } : null;
}

// Tells the player why a round from before cannot go on, and has a new one ready in the same level.
function replaceRound(round) {
  // The copy may not bring this round back. But if it has a newer one, that one still opens.
  store(OVER_KEY, Math.max(loadOverTime(), round.at));
  score = round.score;
  updateBestScore(); // Only does something if the best score got lost and the round did not.
  startNewGame();
  isRoundReplaced = true;
  showPanel("start reopened", "New lava!", `The lava in ${level.name} is new, so your last round cannot go on. Your best scores and levels are safe.`, "Play");
}

// Shows a saved round just as it was, in a pause. The player can go on with it or start a new one.
function openRound(round) {
  savedRound = null; // An older one is not over, but this one takes its place.
  chooseLevel(LEVELS.find(({ id }) => id === round.level));
  if (round.isOldLava) {
    replaceRound(round);
    return;
  }

  const now = performance.now();

  snake = round.snake.map(({ x, y, through }) => (through ? { x, y, through: DIRECTIONS[through] } : { x, y }));
  food = round.food;
  foodKind = round.foodKind;
  goldenApple = round.goldenApple && { x: round.goldenApple.x, y: round.goldenApple.y, ends: now + round.goldenApple.left };
  boostEnds = round.boostLeft === null ? null : now + round.boostLeft;
  warningsGiven = round.warningsGiven;
  landingSteps = round.landingSteps;
  landingStart = round.landedFor === null ? null : now - round.landedFor;
  lavaCount = round.lavaCount;
  glowing = round.glowing && {
    area: level.spread[lavaCount],
    ends: now + round.glowing.endsIn,
    left: round.glowing.left,
    isWaiting: Boolean(round.glowing.isWaiting),
  };
  foodsEaten = round.foodsEaten;
  direction = DIRECTIONS[round.direction] ?? null;
  nextTurns = round.nextTurns.map((name) => DIRECTIONS[name]);
  score = round.score;
  bestBefore = round.bestBefore;
  timeLeft = Math.min(Math.max(0, round.timeLeft), STEP_TIMES[0]);
  stepStart = now + timeLeft - getStepTime();
  pace = { from: 1 / getStepTime(), to: 1 / getStepTime(), start: stepStart, before: null };
  isPaused = true;
  isReopened = true;
  pauseStart = now;
  updateBestScore(); // Only does something if the best score got lost and the round did not.
  news = round.news;
  messageBefore = news;

  showScores();
  showNewSnake();
  pausePicture();
  if (boostEnds !== null) {
    showBoost(boostEnds - (landingStart ?? now));
    boostText.classList.add("paused");
    boostText.classList.toggle("held", landingSteps > 0);
  }
  showPanel("start reopened", "Welcome back!", `Your round in ${level.name} is waiting. Score ${score}.`, "Continue");
  message.textContent = `Paused. ${HOW_TO.goOn}`;
  showTouchState();
  saveRound(round.at); // chooseLevel has removed it.
}

// ---- What the player is told, and asking to keep it ----

const isSavingBlocked = () => hasStorageFailed && ["none", "failed"].includes(copyState);

// Tells it once in a clear window, but never during a round.
function tellIfBlocked() {
  if (isSavingBlocked() && !hasToldBlocked && !panel.hidden && !isRunning() && !installHelp.open) {
    hasToldBlocked = true;
    showSavingHelp();
  }
}

// Asks the browser not to tidy the scores away. An installed app asks when it opens. In a browser it
// waits for the end of the first round, because some browsers ask the player.
async function askToKeep() {
  if (hasAskedToKeep || !canSave) {
    return;
  }
  hasAskedToKeep = true;
  try {
    if (!(await navigator.storage?.persisted?.())) {
      await navigator.storage?.persist?.();
    }
  } catch (error) {
    console.error("Could not ask the browser to keep the scores:", error);
  }
}

// A phone can close the game at any time after this, without telling it.
window.addEventListener("pagehide", () => pauseGame());
