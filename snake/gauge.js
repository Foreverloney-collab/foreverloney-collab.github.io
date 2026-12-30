// A hidden display that shows how smoothly the game runs. F9 shows it and hides it again. It writes
// down every freeze, and what was happening then. It only reads the game and never changes it.
// While it is hidden, it does nothing at all.

const FREEZE = 10; // From more than this many milliseconds between two images on, it is a freeze.
const GAUGE_EVERY = 500; // How often its texts change, in milliseconds. That is rare, because it costs time too.
const EVENT_TIME = 300; // What happened up to this many milliseconds before a freeze is written down with it.
const MOST_EVENTS = 20;
const MOST_FREEZES = 500; // Older ones are forgotten, but still counted.

let gauge = null; // What it has measured since F9 was pressed, or null while it is hidden.

document.addEventListener("keydown", (event) => {
  if (event.key !== "F9" || event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  event.preventDefault();
  if (gauge) {
    hideGauge();
  } else {
    showGauge();
  }
});

function showGauge() {
  const box = document.createElement("div");

  box.id = "gauge";
  box.innerHTML = `<button type="button">Copy log</button><pre></pre>`;
  box.querySelector("button").addEventListener("click", copyGauge);
  document.body.append(box);

  gauge = {
    box,
    text: box.querySelector("pre"),
    button: box.querySelector("button"),
    frame: requestAnimationFrame(watchImage), // The animation frame that is waiting.
    restore: [], // Functions that take the measuring out of the game again.
    seen: readGame(), // What the game was like at the latest image.
    last: null, // The time of the latest image, or null.
    writtenAt: performance.now(),
    copiedAt: null,
    times: [], // The times between the latest images, also before a game.
    usual: null, // The time between two images on this screen, or null while it is not known yet.
    overAt: null, // When the latest game ended.
    rate: null, // Images a second in the last half second.
    lowest: null, // The lowest rate during a game.
    images: 0, // This and the ones below are only about games, and not about pauses.
    missed: 0,
    played: 0, // In milliseconds.
    longest: 0,
    work: 0, // How long the game itself has worked since the latest image.
    workBefore: 0, // The same for one image earlier.
    events: [], // What has happened lately, as { time, text }.
    freezes: [], // A text for each freeze.
    freezeCount: 0,
  };
  measureWork("moveEverything");
  measureWork("takeStep");
  writeGauge();
}

function hideGauge() {
  cancelAnimationFrame(gauge.frame);
  gauge.restore.forEach((restore) => restore());
  gauge.box.remove();
  gauge = null;
}

// Measures how long this function of the game works, until the display is hidden again.
function measureWork(name) {
  const real = window[name];

  if (!real) {
    return; // Without the 3D picture, there is no moveEverything.
  }
  window[name] = (time) => {
    const start = performance.now();

    real(time);
    if (gauge) {
      gauge.work += performance.now() - start;
    }
  };
  gauge.restore.push(() => {
    window[name] = real;
  });
}

function readGame() {
  return {
    isPlaying: isRunning() && !isPaused,
    isPaused,
    isOver,
    foods: foodsEaten,
    isBoosted: boostEnds !== null,
    isLanding: landingSteps > 0,
    isGlowing: glowing !== null,
    lava: lavaCount,
  };
}

// Compares the game with the image before, and remembers what has changed.
function findEvents(time, before, now) {
  const add = (text) => {
    gauge.events.push({ time, text });
    if (gauge.events.length > MOST_EVENTS) {
      gauge.events.shift();
    }
  };

  if (now.isPlaying && !before.isPlaying) {
    add(before.isPaused ? "going on after a pause" : "start");
  }
  if (now.isOver && !before.isOver) {
    add("game over");
    gauge.overAt = time;
  }
  if (now.foods > before.foods) {
    add("eating and growing");
    if (level.speedUps.includes(now.foods)) {
      add("speed-up");
    }
  }
  if (now.isBoosted !== before.isBoosted) {
    add(now.isBoosted ? "boost starts, colour changes to gold" : "boost ends, colour changes back");
  }
  if (now.isLanding && !before.isLanding) {
    add("portal");
  }
  if (now.isGlowing && !before.isGlowing) {
    add("a square begins to glow");
  }
  if (now.lava > before.lava) {
    add("new lava");
  }
}

// The browser runs this for every image.
function watchImage(time) {
  const [before, now] = [gauge.seen, readGame()];
  const passed = gauge.last === null ? 0 : time - gauge.last;

  gauge.frame = requestAnimationFrame(watchImage);
  gauge.seen = now;
  gauge.last = time;
  findEvents(time, before, now);

  // The first images after the end count too, but not the time in a pause or in another tab.
  const isEnding = now.isOver && gauge.overAt !== null && time - passed - gauge.overAt <= EVENT_TIME;

  if (passed > 0 && (now.isPlaying || isEnding)) {
    gauge.times.push(passed);
    if (gauge.usual !== null) {
      addImage(time, passed);
    }
  } else if (passed > 0 && passed < 100) {
    gauge.times.push(passed);
  }
  gauge.workBefore = gauge.work;
  gauge.work = 0;

  if (time - gauge.writtenAt >= GAUGE_EVERY) {
    measureRate(now.isPlaying && before.isPlaying);
    writeGauge();
    gauge.writtenAt = time;
  }
}

function addImage(time, passed) {
  gauge.images++;
  gauge.played += passed;
  gauge.missed += Math.max(0, Math.round(passed / gauge.usual) - 1);
  gauge.longest = Math.max(gauge.longest, passed);

  // On a slow screen, every image takes longer than 10 milliseconds. That is no freeze.
  if (passed > FREEZE && passed > 1.5 * gauge.usual) {
    addFreeze(time, passed);
  }
}

function addFreeze(time, passed) {
  const start = time - passed;
  const what = gauge.events.filter((event) => start - event.time <= EVENT_TIME).map((event) => event.text);

  if (piecesFrame !== null) {
    what.push("during the effect of a speed-up");
  }
  gauge.freezeCount++;
  gauge.freezes.push(
    [
      new Date().toLocaleTimeString("en-GB"),
      `${passed.toFixed(1)} ms`,
      [...new Set(what)].join(", ") || "nothing special",
      `length ${snake.length}`,
      level.name,
      gauge.seen.isBoosted ? "in a boost" : "no boost",
      // It is not known if the game worked before or after this in the same image, so look at both.
      `the game worked ${Math.max(gauge.work, gauge.workBefore).toFixed(1)} ms`,
    ].join(" | "),
  );
  if (gauge.freezes.length > MOST_FREEZES) {
    gauge.freezes.shift();
  }
}

function measureRate(isPlaying) {
  const { times } = gauge;

  if (times.length === 0) {
    return;
  }
  times.sort((a, b) => a - b);
  // The fastest so far. Otherwise a slowdown that lasts would soon count as usual.
  gauge.usual = Math.min(gauge.usual ?? Infinity, times[Math.floor(times.length / 2)]);
  gauge.rate = (1000 * times.length) / times.reduce((sum, time) => sum + time);
  if (isPlaying) {
    gauge.lowest = Math.min(gauge.lowest ?? Infinity, gauge.rate);
  }
  gauge.times = [];
}

function writeGauge() {
  gauge.text.textContent = [...getSummary(), ...gauge.freezes.slice(-3)].join("\n");
  if (gauge.copiedAt !== null && performance.now() - gauge.copiedAt > 2000) {
    gauge.copiedAt = null;
    gauge.button.textContent = "Copy log";
  }
}

function getSummary() {
  return [
    `Images a second: ${gauge.rate?.toFixed(0) ?? "-"}`,
    `Longest freeze: ${gauge.longest.toFixed(1)} ms`,
    `Freezes over ${FREEZE} ms: ${gauge.freezeCount}`,
  ];
}

// Everything that helps to find out why it is not smooth, as a text.
function getLog() {
  const card = typeof engine === "undefined" ? null : engine?.getGlInfo().renderer;

  return [
    "How smoothly Snake 3D ran",
    `Browser: ${navigator.userAgent}`,
    `Graphics card: ${card ?? "unknown"}`,
    `Window: ${innerWidth} x ${innerHeight}, zoom ${devicePixelRatio}`,
    `Played: ${(gauge.played / 1000).toFixed(0)} seconds, ${gauge.images} images`,
    `Missed images: ${((100 * gauge.missed) / Math.max(1, gauge.images + gauge.missed)).toFixed(2)}%`,
    `Lowest images a second: ${gauge.lowest?.toFixed(0) ?? "-"}`,
    ...getSummary(),
    ...gauge.freezes,
  ].join("\n");
}

async function copyGauge() {
  const copied = gauge;
  const { text, button } = copied;
  const log = getLog();

  gauge.copiedAt = performance.now();
  try {
    await navigator.clipboard.writeText(log);
    button.textContent = "Copied";
  } catch {
    // The browser does not allow it. Then the whole log is there, selected, to be copied by hand.
    if (gauge !== copied) {
      return; // It was hidden while the browser asked.
    }
    cancelAnimationFrame(gauge.frame); // So that the text stays.
    text.textContent = log;
    getSelection().selectAllChildren(text);
    button.textContent = "Now press Ctrl+C";
  }
}
