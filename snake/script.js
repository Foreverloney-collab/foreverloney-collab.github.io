// The rules of the game: moving, eating, scoring, levels and Restart. levels.js has the
// levels, sounds.js the sounds, picture.js draws the game, and effects.js has the screen effect for a speed-up.

const scoreText = document.querySelector("#score");
const bestText = document.querySelector("#best");
const badge = document.querySelector("#badge");
const message = document.querySelector("#message");
const levelList = document.querySelector("#levels");
const boostText = document.querySelector("#boost");
const restartButton = document.querySelector("#restart");
const panel = document.querySelector("#panel");
const panelTitle = document.querySelector("#panel-title");
const panelText = document.querySelector("#panel-text");
const panelScores = document.querySelector("#panel-scores");
const panelNews = document.querySelector("#panel-news");
const playButton = document.querySelector("#play");
const newRoundButton = document.querySelector("#new-round");

const BOARD_SIZE = 16; // Squares along each side.
const BLOCK_SIZE = 2; // Squares along each side of an obstacle.

// The time between steps, in milliseconds: at the start, after the first speed-up and after
// the second one. This is 5, 6 and 7 squares a second. levels.js has the foods for it.
const STEP_TIMES = [200, 167, 143];

// The speed limit: no step is ever shorter than this, in milliseconds, also in a boost.
const SHORTEST_STEP = 90;

// The foods: how many points each one gives, and its sound in sounds.js. Every food makes the
// snake one square longer. picture.js has their looks.
const FOODS = {
  apple: { points: 1, sound: "eat" },
  cherries: { points: 2, sound: "eatCherries" },
  golden: { points: 5, sound: "eatGolden" },
};
const CHERRIES_CHANCE = 1 / 4; // How often cherries come instead of an apple.
const GOLDEN_CHANCE = 1 / 15; // How often a golden apple comes too, after each food.
const GOLDEN_TIME = 8000; // How long it stays, in milliseconds.
const MOST_GOLDEN_STEPS = 24; // It is never farther from the head, so there is time to get it.

// The boost after a golden apple. To make it easier, change BOOST_SPEED, for example to 1.7.
const BOOST_SPEED = 2; // How many times as fast, but SHORTEST_STEP is the limit.
const BOOST_TIME = 5000; // In milliseconds.
const EASE_TIME = 300; // The snake speeds up and slows down this gently, in milliseconds.
const BOOST_BONUS = 10; // Points for who survives it.
const WARNING_TIME = 1000; // How long before its end the warning begins.
const WARNING_COUNT = 3; // Ticks and flashes in the warning. More in a second is bad for the eyes.

// The snake comes out of a portal at its normal speed, also in a boost, for this many steps.
// The time of the boost stands still for them. So there is always time to steer.
const LANDING_STEPS = 4;
const FREE_AFTER_PORTAL = 3; // A portal is closed if the snake's body is on the first squares after it.

// The lava in level 4 spreads to one more patch after every few foods. The patches are in levels.js:
// each one is 1, 2 or 4 squares, which glow and turn into lava together.
const SPREAD_EVERY = 4; // Foods, of any kind.
const SPREAD_TIME = 4000; // How long a patch glows before it turns into lava, in milliseconds.
const SPREAD_WARNING = 1000; // It flashes for this long. Also what is left at least after it had to wait.
const SPREAD_FREE_TIME = 500; // It never turns if the head could get there in this time.

// What to say when the snake hits an obstacle.
const OBSTACLE_MESSAGES = {
  rock: "You hit a rock.",
  ice: "You hit an ice block.",
  lava: "You fell into the lava.",
};

const DIRECTIONS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

// W, A, S and D steer too. These are the names of the places on the keyboard, so it also
// works with Caps Lock on, and on keyboards with other letters there.
const LETTER_KEYS = { KeyW: "ArrowUp", KeyS: "ArrowDown", KeyA: "ArrowLeft", KeyD: "ArrowRight" };

const MOST_TURNS = 3; // Turns that are remembered. With more, steering would feel slow.

// The browser is often a few milliseconds late with a step. The next step makes up for that,
// so the snake keeps an even speed. After a longer delay than this, in milliseconds, it does
// not, because then the player would get less time to steer.
const MOST_LATE = 20;

// How to do things. On a computer, Space is the only key for the first four.
const HOW_TO = isPhone
  ? {
      start: "Tap to start.",
      again: "Tap to play again.",
      goOn: "Tap to go on.",
      help: "Tap to start. Swipe to steer.",
    }
  : {
      start: "Press Space to start.",
      again: "Press Space to play again.",
      goOn: "Press Space to go on.",
      help: "Start, pause: Space. Steer: arrows or WASD.",
    };

// Until 2026-12-28, these best scores opened the next level. Who had a level open then keeps it.
const OLD_NEXT_SCORES = { garden: 20, desert: 30, ice: 40, volcano: 50 };
const KEPT_LEVELS_KEY = "snake-3d-kept-levels"; // Where the browser saves which levels those are.

let level; // The level that is being played, one of LEVELS.
let snake; // The snake's squares, such as { x: 8, y: 8 }. The head comes first.
let food; // The food's square, or null when there is no room for it.
let foodKind; // "apple" or "cherries".
let goldenApple; // Its square and when it goes away, such as { x: 3, y: 4, ends: 9000 }, or null.
let boostEnds; // When the boost ends, or null if there is none. These use performance.now().
let landingSteps; // Steps at normal speed that are still to come after a portal.
let landingStart; // When the snake came out of the portal, or null.
let lavaCount; // How many patches of level.spread are lava now.
// The next one of them while it glows, or null: { area, ends, left, isWaiting }. area is the patch,
// ends is when it turns into lava, and left how long that was at the latest step. isWaiting says that it may not
// turn now.
let glowing;
let warningsGiven; // Ticks so far at the end of this boost.
let foodsEaten;
let direction; // Where the snake is going, or null before the game starts.
let nextTurns; // Arrow keys pressed but not used yet. Each step uses one.
let score;
let isOver;
let timer;
let stepDue; // When the next step comes, on the clock of performance.now().
let stepStart; // When the latest step should have come. picture.js glides from then on.
// How fast the snake is, in squares for each millisecond: { from, to, start, before }. It goes gently
// from one speed to the other, from start on. before is the pace before that one.
let pace;
let isPaused;
let isReopened; // True if this round was saved before, and save.js has opened it again. It counts down before it goes on.
let pauseStart;
let timeLeft; // In a pause: how long the next step still had to wait, in milliseconds.
let messageBefore; // In a pause: the message from before it.
let bestBefore; // The best score when this game started.
let news; // Says that this game has opened a new level, or is empty.

// The best score of each level, such as { garden: 12, desert: 0 }.
const bestScores = {};

for (const item of LEVELS) {
  bestScores[item.id] = loadBestScore(item);
}

const keptLevels = loadKeptLevels();

// More points than this are not possible: a golden apple with its bonus on every free square.
function getMaxScore({ blocks }) {
  const most = BOARD_SIZE * BOARD_SIZE - blocks.length * BLOCK_SIZE * BLOCK_SIZE - 1;

  return most * (FOODS.golden.points + BOOST_BONUS);
}

// Returns the ids of the levels that were already open before the scores for it got higher. The
// first time, it works them out from the best scores and saves them.
function loadKeptLevels() {
  const kept = LEVELS.slice(1)
    .filter((item, i) => bestScores[LEVELS[i].id] >= OLD_NEXT_SCORES[LEVELS[i].id])
    .map((item) => item.id);

  try {
    const saved = localStorage.getItem(KEPT_LEVELS_KEY);

    if (saved !== null) {
      return saved.split(",");
    }
    // A new player has nothing to keep. updateBestScore saves that with the first best score.
    if (Object.values(bestScores).some((best) => best > 0)) {
      localStorage.setItem(KEPT_LEVELS_KEY, kept.join());
    }
  } catch (error) {
    console.error("Could not load or save which levels stay open:", error);
  }

  return kept;
}

// Returns 0 if this cannot be a best score of the level.
function toBestScore(saved, item) {
  const best = Number(saved);

  return Number.isInteger(best) && best >= 0 && best <= getMaxScore(item) ? best : 0;
}

// Returns 0 if there is no saved score, or if it cannot be read.
function loadBestScore(item) {
  try {
    return toBestScore(localStorage.getItem(item.storageKey), item);
  } catch (error) {
    console.error("Could not load the best score:", error);
    return 0;
  }
}

function updateBestScore() {
  if (score <= bestScores[level.id]) {
    return;
  }

  const nextLevel = LEVELS[LEVELS.indexOf(level) + 1];
  const wasOpen = nextLevel && isOpen(nextLevel);

  // Another tab may have saved a higher score since this page opened.
  bestScores[level.id] = Math.max(score, loadBestScore(level));

  // First, so that a new best score is never taken for one from before. If only this fails, the
  // best score must still be saved.
  try {
    if (localStorage.getItem(KEPT_LEVELS_KEY) === null) {
      store(KEPT_LEVELS_KEY, keptLevels.join());
    }
  } catch (error) {
    console.error("Could not save which levels stay open:", error);
  }

  store(level.storageKey, bestScores[level.id]);
  writeCopy();

  bounceBadge();

  if (nextLevel && !wasOpen && isOpen(nextLevel)) {
    news = `${getTitle(nextLevel)} is open!`;
    message.textContent = news;
    playSound("levelOpen");
    showLevelButtons();
  }
}

function bounceBadge() {
  badge.classList.remove("beaten");
  badge.getBoundingClientRect(); // Makes the browser notice, so that the bounce starts again.
  badge.classList.add("beaten");
}

// Shows new scores and a bounce once when a level opens, on a copy that is too faint to see. The
// browser needs some time to get ready for that, and the snake would stop for a moment at the first
// food of a game. picture.js calls this when the level is ready.
function rehearseScores() {
  const copy = document.querySelector(".scores").cloneNode(true);

  document.querySelector(".scores.rehearsal")?.remove();
  copy.querySelectorAll("[id]").forEach((item) => item.removeAttribute("id"));
  copy.classList.add("rehearsal");
  copy.setAttribute("aria-hidden", "true");
  copy.querySelector(".badge").classList.add("beaten");
  copy.addEventListener("animationend", () => copy.remove());
  document.querySelector(".top").append(copy);
}

// The best scores tell which levels are open. Only keptLevels is saved.
function isOpen(item) {
  const before = LEVELS[LEVELS.indexOf(item) - 1];

  return !before || bestScores[before.id] >= before.nextScore || bestScores[item.id] > 0 || keptLevels.includes(item.id);
}

// Returns a text such as "Level 2: Desert".
function getTitle(item) {
  return `Level ${LEVELS.indexOf(item) + 1}: ${item.name}`;
}

function makeLevelButtons() {
  LEVELS.forEach((item, i) => {
    const button = document.createElement("button");

    button.type = "button";
    // showLevelButtons fills in the last part.
    button.innerHTML = `<span class="number">${i + 1}</span> ${item.name} <small></small>`;
    button.addEventListener("click", () => {
      isJustOpened = false;
      chooseLevel(item);
    });
    levelList.append(button);
  });
}

// Shows on each button if its level is being played, open or locked. A locked button says
// how to open it. On narrow screens, style.css leaves out where to get the score.
function showLevelButtons() {
  LEVELS.forEach((item, i) => {
    const button = levelList.children[i];
    const state = button.querySelector("small");

    button.disabled = !isOpen(item);

    if (item === level) {
      button.setAttribute("aria-current", "true");
      state.textContent = "Playing";
    } else {
      button.removeAttribute("aria-current");
      state.textContent = "Open";
    }

    if (button.disabled) {
      const { name, nextScore } = LEVELS[i - 1];

      state.innerHTML = `Score ${nextScore}<span class="where"> in ${name}</span>`;
    }
  });
}

// Starts a new game in this level.
function chooseLevel(newLevel) {
  level = newLevel;
  document.body.style.background = level.colors.background;
  showLevelButtons();
  showLevel();
  startNewGame();
  showStart();
}

function showPanel(kind, title, text, buttonText) {
  panel.className = kind;
  panelTitle.textContent = title;
  panelText.textContent = text;
  panelScores.textContent = "";
  panelNews.textContent = "";
  playButton.textContent = buttonText;
  panel.hidden = false;
  showAppState();
}

// The start screen. It shows when the page opens and when a level is chosen.
function showStart() {
  showPanel("start", getTitle(level), HOW_TO.help, "Play");
}

function showEnd(title, reason) {
  showPanel("end", title, reason, "Play again");
  panelScores.innerHTML = `Score <span>${score}</span> &nbsp; Best <span>${bestScores[level.id]}</span>`;
  // Another tab may have saved a higher score, so that is checked too.
  const isBest = score > bestBefore && score === bestScores[level.id];

  panelNews.textContent = `${isBest ? "New best score!" : ""} ${news}`.trim();
}

function isSameSquare(a, b) {
  return a.x === b.x && a.y === b.y;
}

// True if the square is in this area, such as [4, 7, 1, 2]: column, row, width and height.
function isInArea({ x, y }, [left, top, width, height]) {
  return x >= left && x < left + width && y >= top && y < top + height;
}

const isInBlock = (square, [left, top]) => isInArea(square, [left, top, BLOCK_SIZE, BLOCK_SIZE]);

function isObstacle(square) {
  return (
    level.blocks.some((block) => isInBlock(square, block)) ||
    level.spread.slice(0, lavaCount).some((area) => isInArea(square, area))
  );
}

function isLucky(chance) {
  return Math.random() < chance;
}

// Returns a random item of a list, or null if it is empty.
function pickOne(list) {
  return list[Math.floor(Math.random() * list.length)] || null;
}

// Returns which portal of the level covers this square, 0 or 1, or -1 if there is none.
function findPortal({ x, y }) {
  return level.portals.findIndex(
    ([left, top]) => x >= left && x < left + BLOCK_SIZE && y >= top && y < top + BLOCK_SIZE,
  );
}

// Looks along the lane in front of the head. Returns the portal that the snake would go into if
// it went straight on in this direction, or null:
//   index   which portal it is
//   steps   how many steps away it is
//   wayOut  the first squares behind the other portal, in the same lane
//   isOpen  false if the snake's body would still be on one of those when the head arrives
function getPortalAhead(move) {
  let last = findPortal(snake[0]); // Inside a closed portal, that portal does nothing.
  let eaten = 0;

  for (let steps = 1; ; steps++) {
    const square = { x: snake[0].x + move.x * steps, y: snake[0].y + move.y * steps };
    const index = findPortal(square);

    if (isOutside(square) || isObstacle(square)) {
      return null;
    }
    if (index !== -1 && index !== last) {
      const [from, to] = [level.portals[index], level.portals[1 - index]];
      // From the first square of the portal to the first square behind it.
      const find = (place, i, go) => to[i] + (go === 0 ? place - from[i] : go > 0 ? BLOCK_SIZE : -1);
      const [x, y] = [find(square.x, 0, move.x), find(square.y, 1, move.y)];
      const wayOut = Array.from({ length: FREE_AFTER_PORTAL }, (_, i) => ({ x: x + move.x * i, y: y + move.y * i }));
      // In each step the last part of the body moves away, except when the snake eats.
      const willStay = snake.slice(0, Math.max(0, snake.length + eaten - steps));

      return { index, steps, wayOut, isOpen: !wayOut.some((out) => willStay.some((part) => isSameSquare(part, out))) };
    }
    if (getFoodAt(square)) {
      eaten++;
    }
    last = index;
  }
}

// Returns the squares without snake, obstacle or food, row by row. steps is how far each one is
// from the head, going around the snake, the obstacles and the portals, or Infinity if there is
// no way. Portals and a glowing patch are left out, because no food comes there.
function getEmptySquares() {
  const squares = [];

  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      squares.push({ x, y, steps: Infinity });
    }
  }

  const find = ({ x, y }) => (x < 0 || x >= BOARD_SIZE ? undefined : squares[y * BOARD_SIZE + x]);
  const body = new Set(snake.map(find));
  const isFree = (square) =>
    !body.has(square) &&
    !isObstacle(square) &&
    findPortal(square) === -1 &&
    !(glowing && isInArea(square, glowing.area));
  const way = [{ ...snake[0], steps: 0 }]; // Grows while the loop walks along it.

  for (const { x, y, steps } of way) {
    for (const move of Object.values(DIRECTIONS)) {
      const square = find({ x: x + move.x, y: y + move.y });

      if (square && square.steps === Infinity && isFree(square)) {
        square.steps = steps + 1;
        way.push(square);
      }
    }
  }

  return squares.filter(
    (square) => isFree(square) && ![food, goldenApple].some((item) => item && isSameSquare(item, square)),
  );
}

// Puts an apple or cherries on a random square that the head can get to. If the snake has closed
// itself in, any empty square will do: the way opens when the tail moves on.
function placeFood() {
  food = null;

  const empty = getEmptySquares();
  const near = empty.filter(({ steps }) => steps < Infinity);

  food = pickOne(near.length > 0 ? near : empty);
  foodKind = isLucky(CHERRIES_CHANCE) ? "cherries" : "apple";
}

// Puts a golden apple on the board, if there is a square where the snake can get to in time.
function placeGoldenApple() {
  const square = pickOne(getEmptySquares().filter(({ steps }) => steps <= MOST_GOLDEN_STEPS));

  goldenApple = square && { ...square, ends: stepStart + GOLDEN_TIME };
}

// Returns which food is on this square, or null.
function getFoodAt(square) {
  if (goldenApple && isSameSquare(square, goldenApple)) {
    return "golden";
  }

  return food && isSameSquare(square, food) ? foodKind : null;
}

function showScores() {
  scoreText.textContent = score;
  bestText.textContent = bestScores[level.id];
}

// Starts a new game in the same level.
function startNewGame() {
  clearTimeout(timer);
  stopCountdown();
  stopSpeedUp();

  stopBoost();

  snake = [{ x: BOARD_SIZE / 2, y: BOARD_SIZE / 2 }];
  goldenApple = null;
  warningsGiven = 0;
  landingSteps = 0;
  landingStart = null;
  pace = { from: 1 / STEP_TIMES[0], to: 1 / STEP_TIMES[0], start: 0, before: null };
  lavaCount = 0;
  glowing = null;
  foodsEaten = 0;
  placeFood();
  direction = null;
  nextTurns = [];
  score = 0;
  isOver = false;
  isPaused = false;
  isReopened = false;
  forgetRound();
  news = "";
  bestBefore = bestScores[level.id];
  panel.hidden = true;
  message.textContent = HOW_TO.start;
  showScores();
  showNewSnake();
  showTouchState();
}

function endGame(title, reason) {
  isOver = true;
  forgetRound();
  stopBoost();
  message.textContent = `${title} ${reason} ${HOW_TO.again} ${news}`.trim();
  showEnd(title, reason);
  showTouchState();
  askToKeep();
}

// The time between steps without a boost.
function getUsualStepTime() {
  return STEP_TIMES[level.speedUps.filter((needed) => foodsEaten >= needed).length];
}

function getStepTime() {
  const isBoosted = boostEnds !== null && landingSteps === 0;

  return Math.max(SHORTEST_STEP, getUsualStepTime() / (isBoosted ? BOOST_SPEED : 1));
}

// Called at each step: if the snake should have another speed now, it begins to change. Behind a
// portal it has the normal speed at once, so that there is always time to steer.
function updatePace() {
  const to = 1 / getStepTime();

  if (landingSteps > 0) {
    pace = { from: to, to, start: stepStart, before: { ...pace, before: null } };
  } else if (to !== pace.to) {
    pace = { from: getSpeed(stepStart), to, start: stepStart, before: { ...pace, before: null } };
  }
}

// How much of the change of speed is done at this time, from 0 to 1.
function getEasedPart(time) {
  return Math.min(1, Math.max(0, (time - pace.start) / EASE_TIME));
}

function getSpeed(time) {
  const part = getEasedPart(time);

  return pace.from + (pace.to - pace.from) * part * part * (3 - 2 * part);
}

// How many squares the snake goes between two times. picture.js uses this too, so the picture and
// the game always have the same speed.
function getSquaresGone(from, to) {
  return getWay(pace, to) - getWay(pace, from);
}

// How many squares the snake has gone since this pace began. Before that, it is below 0.
function getWay({ from, to, start, before }, time) {
  const gone = time - start;

  if (gone < 0) {
    return before ? getWay(before, time) - getWay(before, start) : from * gone;
  }

  const part = Math.min(1, gone / EASE_TIME);

  // The sum of all speeds in getSpeed.
  return from * gone + (to - from) * (EASE_TIME * (part ** 3 - part ** 4 / 2) + gone - part * EASE_TIME);
}

// The time from the latest step to the next one: until the snake has gone one square.
function getTimeToNextStep() {
  if (pace.from === pace.to || getEasedPart(stepStart) === 1) {
    return getStepTime();
  }

  // Looks for it by halving, between the shortest and the longest time that is possible.
  let [short, long] = [1 / Math.max(pace.from, pace.to), 1 / Math.min(pace.from, pace.to)];

  for (let i = 0; i < 30; i++) {
    const middle = (short + long) / 2;

    if (getSquaresGone(stepStart, stepStart + middle) < 1) {
      short = middle;
    } else {
      long = middle;
    }
  }

  return long;
}

// How many milliseconds are left until this moment. In a pause, no time goes by.
function getTimeLeft(ends) {
  return ends - (isPaused ? pauseStart : performance.now());
}

function waitForNextStep() {
  waitForStep(stepStart + getTimeToNextStep() - performance.now());
}

function waitForStep(time) {
  stepDue = performance.now() + time;
  timer = setTimeout(takeStep, time);
}

// True from the start until the game is over, also in a pause.
function isRunning() {
  return !isOver && (direction !== null || nextTurns.length > 0);
}

// The same for the boost. Its time also stands still when the snake comes out of a portal.
function getBoostTimeLeft() {
  return landingStart === null ? getTimeLeft(boostEnds) : boostEnds - landingStart;
}

// The same for the glowing patch. While it has to wait, there is always at least the time of
// the warning left, and during a boost the time stands still.
function getSpreadTimeLeft() {
  if (boostEnds !== null) {
    return glowing.left;
  }

  return Math.max(glowing.isWaiting ? SPREAD_WARNING : 0, getTimeLeft(glowing.ends));
}

function pauseGame() {
  stopCountdown();
  if (isPaused) {
    showTouchState(); // The countdown may have been running.
  }
  if (!isRunning() || isPaused) {
    return;
  }

  isPaused = true;
  pauseStart = performance.now();
  boostText.classList.add("paused");
  clearTimeout(timer);
  timeLeft = Math.max(0, stepDue - performance.now());
  messageBefore = message.textContent;
  message.textContent = `Paused. ${HOW_TO.goOn}`;
  pausePicture();
  showTouchState();
  saveRound(); // A phone may close the game now.
}

// Goes on exactly where the game stopped, also in the middle of a step.
function continueGame() {
  const pauseTime = performance.now() - pauseStart;

  isPaused = false;
  isReopened = false;
  pace.start += pauseTime;
  if (pace.before) {
    pace.before.start += pauseTime;
  }
  boostText.classList.remove("paused");
  if (goldenApple) {
    goldenApple.ends += pauseTime;
  }
  if (boostEnds !== null) {
    boostEnds += pauseTime;
  }
  if (landingStart !== null) {
    landingStart += pauseTime;
  }
  if (glowing) {
    glowing.ends += pauseTime;
  }
  message.textContent = messageBefore;
  continuePicture();
  waitForStep(timeLeft);
  showTouchState();
}

// The square where the head goes if it takes its next step in this direction. If that leads
// through a portal, through is the direction.
function getNextSquare(move) {
  const portal = getPortalAhead(move);

  if (portal?.steps === 1 && portal.isOpen) {
    return { ...portal.wayOut[0], through: move };
  }

  return { x: snake[0].x + move.x, y: snake[0].y + move.y };
}

function isOutside({ x, y }) {
  return x < 0 || y < 0 || x >= BOARD_SIZE || y >= BOARD_SIZE;
}

// Returns what the head would hit on this square in the next step, or "" if it is free.
function getCrash(head) {
  if (isOutside(head)) {
    return "You hit the wall.";
  }
  // The last square of the tail moves away in this step, so it does not count.
  if (snake.slice(0, -1).some((part) => isSameSquare(part, head))) {
    return "You hit yourself.";
  }

  return isObstacle(head) ? OBSTACLE_MESSAGES[level.obstacle] : "";
}

function addPoints(points) {
  score += points;
  updateBestScore();
  // Only now, because each new text makes the browser draw a part of the page again.
  showScores();
}

function eat(kind) {
  foodsEaten++;
  startSpreading(); // Before new food comes, so that it does not come there.
  playSound(FOODS[kind].sound);
  addPoints(FOODS[kind].points);

  if (level.speedUps.includes(foodsEaten)) {
    showSpeedUp(foodsEaten === level.speedUps[1]);
    playSound("speedUp");
    if (boostEnds !== null) {
      showBoost(boostEnds - (landingStart ?? stepStart)); // It may no longer be "2x".
    }
  }
  if (kind === "golden") {
    goldenApple = null;
    // This also starts the time again if there is a boost already.
    boostEnds = (landingStart ?? stepStart) + BOOST_TIME;
    warningsGiven = 0;
    showBoost(BOOST_TIME);
    boostText.classList.toggle("held", landingSteps > 0);
  }
  if (kind !== "golden" || !food) {
    placeFood(); // After a golden apple only if there was no room for food before.
  }
  if (!goldenApple && isLucky(GOLDEN_CHANCE)) {
    placeGoldenApple();
  }
}

// Shows how many seconds of the boost are left. It flashes in the last one. It only says "2x"
// if the speed limit leaves the boost that fast.
function showBoost(timeLeft) {
  const isFull = getUsualStepTime() / BOOST_SPEED >= SHORTEST_STEP;
  const text = `${isFull ? `${BOOST_SPEED}x` : "Boost"} ${Math.ceil(timeLeft / 1000)}`;

  if (boostText.textContent !== text) {
    boostText.textContent = text;
  }
  boostText.classList.toggle("ending", timeLeft <= WARNING_TIME);
  boostText.classList.remove("bonus");
}

function stopBoost() {
  boostEnds = null;
  boostText.textContent = "";
  boostText.className = "";
}

// The boost went well: the snake slows down, and the player gets the bonus.
function finishBoost() {
  stopBoost();
  boostText.textContent = `+${BOOST_BONUS}`;
  boostText.className = "bonus"; // It goes away by itself: see style.css.
  playSound("bonus");
  addPoints(BOOST_BONUS);
}

// Counts the steps after a portal. After the last one, the time of the boost goes on.
function checkLanding() {
  if (landingSteps === 0) {
    return;
  }

  landingSteps--;
  if (landingSteps === 0) {
    if (boostEnds !== null) {
      boostEnds += stepStart - landingStart;
    }
    landingStart = null;
    boostText.classList.remove("held");
  }
}

// Looks at each step if the time of the boost or of the golden apple is over.
function checkTimes() {
  if (boostEnds !== null) {
    const timeLeft = boostEnds - (landingStart ?? stepStart);

    if (timeLeft <= 0) {
      finishBoost();
    } else {
      showBoost(timeLeft);
      if (timeLeft <= WARNING_TIME * (1 - warningsGiven / WARNING_COUNT)) {
        warningsGiven++;
        playSound("warning");
      }
    }
  }

  if (goldenApple && stepStart >= goldenApple.ends) {
    goldenApple = null;
    if (!food) {
      placeFood(); // The golden apple was on the last empty square.
    }
  }
}

// Lets the next patch glow if enough food is eaten. There is never more than one.
function startSpreading() {
  const due = Math.min(Math.floor(foodsEaten / SPREAD_EVERY), level.spread.length);

  if (glowing || lavaCount >= due) {
    return;
  }

  glowing = { area: level.spread[lavaCount], ends: stepStart + SPREAD_TIME, left: SPREAD_TIME, isWaiting: false };
  playSound("rumble");
}

// How many steps the head is away from the nearest square of this area.
function getStepsTo([left, top, width, height]) {
  const [{ x, y }] = snake;

  return Math.max(left - x, 0, x - (left + width - 1)) + Math.max(top - y, 0, y - (top + height - 1));
}

// True if it would be unfair to turn the glowing patch into lava now. One square of it is enough.
function mustLavaWait() {
  const { area } = glowing;

  return (
    boostEnds !== null ||
    getStepsTo(area) <= Math.ceil(SPREAD_FREE_TIME / getStepTime()) ||
    [...snake, food, goldenApple].some((square) => square && isInArea(square, area))
  );
}

// Looks at each step if the glowing patch turns into lava.
function checkLava() {
  if (!glowing) {
    return;
  }

  const mustWait = mustLavaWait();
  let left = boostEnds === null ? glowing.ends - stepStart : glowing.left;

  // Also at the first step after the waiting, so that there is a whole warning after it.
  if (mustWait || glowing.isWaiting) {
    left = Math.max(left, SPREAD_WARNING);
  }
  // Clocks are not exact. Without this, a tiny rest would make it wait for a whole step more.
  if (left < 1) {
    lavaCount++;
    glowing = null;
    playSound("hiss");
    startSpreading(); // The next one may be due already.
    return;
  }
  glowing.left = left;
  glowing.ends = stepStart + left;
  glowing.isWaiting = mustWait;
}

// Moves the snake one square.
function takeStep() {
  const now = performance.now();

  stepStart = now - stepDue > MOST_LATE ? now : stepDue;
  checkLanding();
  checkTimes();
  direction = nextTurns.shift() || direction;

  const head = getNextSquare(direction);
  const reason = getCrash(head);

  if (reason) {
    turnToHit();
    playSound("crash");
    endGame("Game over!", reason);
    return;
  }

  snake.unshift(head);

  const eaten = getFoodAt(head);

  if (eaten) {
    eat(eaten); // Keeping the tail makes the snake one square longer.
  } else {
    snake.pop();
  }

  if (head.through) {
    landingSteps = LANDING_STEPS;
    landingStart ??= stepStart;
    boostText.classList.toggle("held", boostEnds !== null); // Not the "+10" after a boost.
    playSound("portal");
  }

  checkLava();
  updatePace();
  glideToNextSquare(eaten);

  if (food || goldenApple) {
    waitForNextStep();
    if (eaten) {
      saveRound(); // In case the game is closed without a pause before it.
    }
  } else {
    if (boostEnds !== null) {
      finishBoost(); // Who has won has survived it.
    }
    playSound("win");
    endGame("You win!", "The board is full.");
  }
}

// Remembers a turn for the next step. Quick turns are used one step at a time.
function turn(newDirection) {
  const lastDirection = nextTurns.at(-1) || direction;

  // Ignore the way the snake is already going, and straight back into itself.
  if (lastDirection && (newDirection.x === 0) === (lastDirection.x === 0)) {
    return;
  }

  if (nextTurns.length < MOST_TURNS) {
    nextTurns.push(newDirection);
  }
}

document.addEventListener("keydown", (event) => {
  if (installHelp.open) {
    return; // The keys belong to the steps for installing.
  }
  // Only Space and a click start a game. On the other buttons, Enter works as on any page.
  if (event.key === "Enter" && event.target === playButton) {
    event.preventDefault();
    return;
  }
  // Leave browser shortcuts such as Alt+Left alone.
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }

  if (event.key === " ") {
    pressSpace(event);
    return;
  }

  const newDirection = DIRECTIONS[event.key] || DIRECTIONS[LETTER_KEYS[event.code]];

  if (!newDirection) {
    return;
  }

  event.preventDefault(); // Stops the arrow keys scrolling the page.

  // These keys only steer. They do not start a game or end a pause.
  if (isRunning() && !isPaused) {
    leaveButton();
    turn(newDirection);
  }
});

// Some browsers press a button when Space comes up again, not when it goes down.
document.addEventListener("keyup", (event) => {
  if (event.key === " " && !restartButton.disabled && !installHelp.open) {
    event.preventDefault();
  }
});

// Who plays is not using the buttons. Otherwise Enter would press the button that was used last,
// such as Restart, in the middle of the game.
function leaveButton() {
  document.activeElement.blur();
}

// Starts at once, to the right: that is where the snake looks. Does nothing during a game.
function play() {
  if (isRunning() || restartButton.disabled) {
    return;
  }
  if (isOver) {
    startNewGame();
  }
  isJustOpened = false;
  leaveButton();
  nextTurns = [DIRECTIONS.ArrowRight];
  message.textContent = "";
  panel.hidden = true;
  prepareSpeedUp();
  waitForStep(0); // The first step comes at once.
  showTouchState();
}

// Space always belongs to the game: it starts, pauses, goes on and plays again. It never presses
// a button too, also not the one that has the keyboard focus. So one press does only one thing.
function pressSpace(event) {
  if (restartButton.disabled) {
    return; // There is no game without the picture.
  }

  event.preventDefault(); // Stops Space scrolling the page and pressing a button.

  if (event.repeat) {
    return;
  }
  leaveButton();
  if (isPaused) {
    if (isPhone || isReopened) {
      startCountdown();
    } else {
      continueGame();
    }
  } else if (isRunning()) {
    pauseGame();
  } else {
    play();
  }
}

// Nobody can steer from another window or another tab.
window.addEventListener("blur", pauseGame);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseGame();
  }
});

boostText.addEventListener("animationend", () => {
  if (boostText.className === "bonus") {
    stopBoost();
  }
});

restartButton.addEventListener("click", () => {
  isJustOpened = false;
  startNewGame();
});
playButton.addEventListener("click", () => {
  if (isPaused) {
    startCountdown(); // It says "Continue".
  } else {
    play();
  }
});
newRoundButton.addEventListener("click", () => {
  startNewGame();
  play();
});

// After a click with the mouse, Enter does not press the same button once more. Who uses the
// keyboard to press a button stays on it.
document.addEventListener("click", (event) => {
  if (event.detail > 0) {
    event.target.closest("button")?.blur();
  }
});

if (startPicture()) {
  testStorage();
  makeLevelButtons();

  const round = loadRound();

  if (round) {
    openRound(round);
  } else {
    chooseLevel(LEVELS.findLast(isOpen)); // The highest open level.
  }
  if (canSave) {
    openCopy();
  }
} else {
  // Nobody can play without the picture, so there are no level buttons, and the keys and
  // Restart do nothing.
  isOver = true;
  restartButton.disabled = true;
}
