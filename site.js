// Draws the pages. The words are in content.js and in the folder "journal".

const { page, project: projectId } = document.body.dataset;
const MENU = [
  ["index.html", "Home"],
  ["journey.html", "Journey"],
  ["projects.html", "Projects"],
  ["how-i-work.html", "How I work"],
];
const OPEN_ENTRIES = 5; // So many entries are open on the Journey page. Older ones are one line each.
const OPEN_FIXES = 5; // So many patch notes show before "Show all".
const OPEN_STEPS = 8; // So many progress pictures show. If there are more, the ones in the middle are folded.

const ENTRIES = []; // All entries of all years, the newest first.
const FIXES = []; // All patch notes of all years, the newest first.

// ---- Reading the journal ----

let yearsToCome = YEARS.length;
let isPartMissing = false; // True if the file of a year did not load.

// Asks for the file of each year, in the order of YEARS.
function loadJournal() {
  for (const year of YEARS) {
    const script = document.createElement("script");

    script.src = `journal/${year}.js`;
    script.async = false; // They run in the order they were asked for.
    script.onload = yearIsDone;
    script.onerror = () => {
      isPartMissing = true; // The other years still show.
      yearIsDone();
    };
    document.body.append(script);
  }
}

// Every file in the folder "journal" calls this.
function addYear({ entries, fixes }) {
  ENTRIES.push(...entries);
  FIXES.push(...fixes);
}

function yearIsDone() {
  yearsToCome -= 1;
  if (yearsToCome === 0) {
    showPage();
  }
}

// ---- Small parts ----

// Makes a text safe to put in the page, so that "<div>" shows as those letters.
function safe(text) {
  const codes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return text.replace(/[&<>"]/g, (letter) => codes[letter]);
}

function showDate(date) {
  const options = { day: "numeric", month: "long", year: "numeric" };
  return new Date(`${date}T12:00`).toLocaleDateString("en-GB", options);
}

function showMonth(date) {
  return new Date(`${date}T12:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function time(date) {
  return `<time datetime="${date}">${showDate(date)}</time>`;
}

// The day of an entry, or its first and last day: "25 to 30 December 2026".
function entryTime({ from, date }) {
  if (!from) {
    return time(date);
  }

  const isSameMonth = from.slice(0, 7) === date.slice(0, 7);
  const first = isSameMonth ? Number(from.slice(8)) : showDate(from);

  return `<time datetime="${date}">${first} to ${showDate(date)}</time>`;
}

function button(address, text, kind = "") {
  return `<a class="button ${kind}" href="${safe(address)}">${safe(text)}</a>`;
}

function count(number, one, many) {
  return `${number} ${number === 1 ? one : many}`;
}

// The name of an entry in a web address, such as journey.html#2026-12-27-my-first-game.
function entryId(item) {
  return `${item.date}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

// Puts things of the same month together, and keeps their order: [["May 2030", [...]], ...].
function byMonth(items) {
  const months = new Map();

  for (const item of items) {
    const month = showMonth(item.date);

    months.set(month, [...(months.get(month) || []), item]);
  }
  return [...months];
}

// The pictures of an open entry load at once, so that a link to an entry below them
// lands in the right place. The others wait until somebody opens them (isLazy).
function picture([file, text], isLazy) {
  return `<figure><img src="img/${file}" alt="${safe(text)}" loading="${isLazy ? "lazy" : "eager"}"><figcaption>${safe(text)}</figcaption></figure>`;
}

// Two pictures on top of each other. The line between them can be moved.
function slider([before, after], title, isLazy) {
  const loading = isLazy ? "lazy" : "eager";

  return `<figure>
    <div class="compare">
      <img loading="${loading}" src="img/${after[0]}" alt="${safe(after[1])}">
      <img class="before" loading="${loading}" src="img/${before[0]}" alt="${safe(before[1])}">
      <span class="tag">Before</span><span class="tag right">After</span>
      <span class="line"></span>
      <input type="range" min="0" max="100" value="50" aria-label="${safe(title)}: move between before and after">
    </div>
    <figcaption>${safe(before[1])}. ${safe(after[1])}.</figcaption>
  </figure>`;
}

// ---- The journal ----

function part(name, text, kind = "") {
  return text ? `<dt class="${kind}">${name}</dt><dd class="${kind}">${safe(text)}</dd>` : "";
}

function entryBody(item, { isShort = false, isLazy = false }) {
  const pictures =
    item.pics.length === 2
      ? slider(item.pics, item.title, isLazy)
      : item.pics.map((pic) => picture(pic, isLazy)).join("");

  return `${isShort ? "" : pictures}
    ${item.own ? `<p class="words">${safe(item.own)}</p>` : ""}
    <dl>
      ${part("What I built", item.built)}
      ${part("What went wrong", item.wrong, "wrong")}
      ${part("How it was fixed", item.fixed, "fixed")}
      ${part("What was hard", item.hard, "own")}
      ${part("What I learned", item.learned, "own")}
    </dl>`;
}

// A short entry, for the home page, has no pictures.
function entry(item, isShort) {
  return `<article class="entry" ${isShort ? "" : `id="${entryId(item)}"`}>
    ${entryTime(item)}
    <h3>${safe(item.title)}</h3>
    ${entryBody(item, { isShort })}
  </article>`;
}

function path(entries, isShort) {
  return `<div class="path"><svg aria-hidden="true"></svg>${entries.map((item) => entry(item, isShort)).join("")}</div>`;
}

// An older entry is one line, and opens with a tap.
function oldEntry(item) {
  return `<details class="old" id="${entryId(item)}">
    <summary>${entryTime(item)}<span>${safe(item.title)}</span></summary>
    ${entryBody(item, { isLazy: true })}
  </details>`;
}

// The older entries, sorted by year and month. Only the newest of these years is open.
function olderEntries(entries) {
  const years = [...new Set(entries.map((item) => item.date.slice(0, 4)))];

  return years
    .map((year, index) => {
      const items = entries.filter((item) => item.date.startsWith(year));
      const months = byMonth(items).map(
        ([month, list]) => `<h3>${month}</h3>${list.map(oldEntry).join("")}`,
      );

      return `<details class="year" ${index === 0 ? "open" : ""}>
        <summary><span>${year}</span> ${count(items.length, "older entry", "older entries")}</summary>
        ${months.join("")}
      </details>`;
    })
    .join("");
}

// ---- Milestones ----

function milestone(item) {
  const target = ENTRIES.find((one) => one.title === item.entry);

  return `<li class="milestone">
    <img src="img/${item.pic}" alt="${safe(item.alt)}" loading="lazy">
    <div>
      ${time(item.date)}
      <h3>${safe(item.title)}</h3>
      ${item.why ? `<p class="why">${safe(item.why)}</p>` : ""}
      ${target ? `<a href="#${entryId(target)}">Read the entry</a>` : ""}
    </div>
  </li>`;
}

// The milestones of the newest year show. Each older year is one line.
function milestones() {
  const years = [...new Set(MILESTONES.map((item) => item.date.slice(0, 4)))];

  return years
    .map((year, index) => {
      const items = MILESTONES.filter((item) => item.date.startsWith(year));
      const list = `<ul class="milestones">${items.map(milestone).join("")}</ul>`;

      return index === 0
        ? list
        : `<details class="year"><summary><span>${year}</span> ${count(items.length, "milestone", "milestones")}</summary>${list}</details>`;
    })
    .join("");
}

// ---- Projects ----

function card(item) {
  const fixes = FIXES.filter((fix) => fix.project === item.id).length;

  return `<article class="card">
    <a href="project-${item.id}.html"><img src="img/${item.pic}" alt="${safe(item.name)}"></a>
    <div>
      <h2>${safe(item.name)}</h2>
      <p class="status">${safe(item.status)}</p>
      <p>${safe(item.text)}</p>
      <p class="links">
        ${item.play ? button(item.play, `Play ${item.name}`) : ""}
        <a href="project-${item.id}.html">${count(item.steps.length, "picture", "pictures")}${fixes ? ` and ${count(fixes, "fix", "fixes")}` : ""}<span class="hidden"> of ${safe(item.name)}</span></a>
      </p>
    </div>
  </article>`;
}

function step([file, date, text]) {
  return `<li><figure>
    <img src="img/${file}" alt="${safe(text)}" loading="lazy">
    <figcaption>${time(date)} ${safe(text)}</figcaption>
  </figure></li>`;
}

// The first picture and the newest ones show. With many pictures, the others are folded.
function steps(all) {
  const list = (some) => `<ol class="steps">${some.map(step).join("")}</ol>`;

  if (all.length <= OPEN_STEPS) {
    return list(all);
  }

  const newest = all.slice(1 - OPEN_STEPS);
  const middle = all.slice(1, 1 - OPEN_STEPS);

  return `${list(all.slice(0, 1))}
    <details class="more"><summary>Show ${count(middle.length, "picture", "pictures")} in between</summary>${list(middle)}</details>
    ${list(newest)}`;
}

function fixList(fixes) {
  return `<ul class="fixes">${fixes.map((fix) => `<li>${time(fix.date)}<span>${safe(fix.text)}</span></li>`).join("")}</ul>`;
}

function patchNotes(fixes) {
  if (fixes.length === 0) {
    return isPartMissing ? "" : "<p>No fixes are written down for this project yet.</p>";
  }

  const older = byMonth(fixes.slice(OPEN_FIXES));

  return `${fixList(fixes.slice(0, OPEN_FIXES))}
    ${
      older.length === 0
        ? ""
        : `<details class="more"><summary>Show all ${fixes.length} fixes</summary>
            ${older.map(([month, list]) => `<h3>${month}</h3>${fixList(list)}`).join("")}
          </details>`
    }`;
}

function stage(item) {
  return `<article class="stage">
    <p class="status">${safe(item.when)}</p>
    <h2>${safe(item.title)}</h2>
    <p>${safe(item.text)}</p>
    <ul class="team">${item.team.map((name) => `<li>${safe(name)}</li>`).join("")}</ul>
  </article>`;
}

function credit(item) {
  return `<article class="stage">
    <p class="status">${safe(item.label)}</p>
    <h2>${safe(item.title)}</h2>
    <p>${safe(item.text)}</p>
    <p>${safe(item.more)}</p>
    ${item.license ? `<details class="more"><summary>Read the Apache License 2.0</summary><pre>${safe(BABYLON_LICENSE)}</pre></details>
    <details class="more"><summary>Read the licenses of the pieces by others</summary><pre>${safe(OTHER_LICENSES)}</pre></details>` : ""}
  </article>`;
}

// ---- The pages ----

function heading(title, text) {
  return `<header class="heading"><h1>${title}</h1><p>${text}</p></header>`;
}

const PAGES = {
  "index.html": () => `
    <header class="hero">
      <div>
        <h1>${safe(WHO)}</h1>
        <p>${safe(HOW)}</p>
        <p class="links">${button("journey.html", "See my journey")}${button("snake/index.html", "Play the snake game", "second")}</p>
      </div>
      <div class="now">
        <div class="tiles">${PROJECTS.filter((item) => item.id !== "website")
          .slice(0, 4)
          .map((item) => `<a href="project-${item.id}.html"><img src="img/${item.pic}" alt="${safe(item.name)}"></a>`)
          .join("")}</div>
        <p>Working on now: ${safe(NOW)}</p>
      </div>
    </header>
    <section class="goal">
      <h2>About this journey</h2>
      <p>${safe(GOAL)}</p>
    </section>
    <h2>Latest from the journal</h2>
    ${path(ENTRIES.slice(0, 2), true)}
    <h2>Coming next</h2>
    <div class="next">${NEXT.map(
      (item) => `<article><p class="status">Planned</p><h3>${safe(item.title)}</h3><p>${safe(item.text)}</p></article>`,
    ).join("")}</div>`,

  "journey.html": () => `
    ${heading("Journey", "The big moments come first. Below them is the whole journal, with the newest entry at the head of the snake.")}
    <h2>Milestones</h2>
    ${milestones()}
    <h2>Journal</h2>
    ${path(ENTRIES.slice(0, OPEN_ENTRIES), false)}
    ${olderEntries(ENTRIES.slice(OPEN_ENTRIES))}`,

  "projects.html": () => `
    ${heading("Projects", "Everything I have built so far. Each project has a page with its pictures and patch notes.")}
    <div class="cards">${PROJECTS.map(card).join("")}</div>`,

  project: () => {
    const item = PROJECTS.find((one) => one.id === projectId);

    return `
      ${heading(safe(item.name), safe(item.text))}
      <p class="links"><span class="status">${safe(item.status)}</span>${item.play ? button(item.play, `Play ${item.name}`) : ""}${item.install ? `<a class="button second on-phone" href="${safe(item.install)}">Install on your phone</a><span class="on-computer">To install it, open this page on your phone.</span>` : ""}</p>
      <h2>From the first version to now</h2>
      ${steps(item.steps)}
      <h2>Patch notes</h2>
      ${patchNotes(FIXES.filter((fix) => fix.project === item.id))}
      <p class="links"><a href="projects.html">All projects</a></p>`;
  },

  "how-i-work.html": () =>
    heading("How I work", "My AI team grew to seven, and then got small again. Each piece of the snake is one member of the team.") +
    STAGES.map(stage).join(""),

  "credits.html": () =>
    heading("Credits", "What comes from others, and what was made for this website.") + CREDITS.map(credit).join(""),
};

function showPage() {
  const current = page === "project" ? "projects.html" : page;
  const links = MENU.map(
    ([file, name]) => `<a href="${file}"${file === current ? ' aria-current="page"' : ""}>${name}</a>`,
  );

  document.getElementById("page").innerHTML = `
    <nav><b>Learning to build with AI</b>${links.join("")}</nav>
    <main>
      ${isPartMissing ? '<p class="missing">Part of the journal did not load. Please reload the page.</p>' : ""}
      ${PAGES[page]()}
    </main>
    <footer class="links"><a href="credits.html">Credits</a></footer>`;

  document.querySelectorAll(".compare").forEach(startSlider);

  if (document.querySelector(".path .entry")) {
    layOut();
    // The entries get taller when their pictures arrive or the window changes. The
    // work waits for the next image, so that the browser can finish measuring.
    const watcher = new ResizeObserver(() => requestAnimationFrame(layOut));
    document.querySelectorAll(".path, .entry").forEach((box) => watcher.observe(box));
  }
  showLinkedEntry();
}

// Opens the entry that the web address names, and goes there.
function showLinkedEntry() {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));

  if (!target) {
    return;
  }
  for (let box = target; box; box = box.parentElement) {
    if (box.matches("details")) {
      box.open = true;
    }
  }
  target.scrollIntoView();
}

addEventListener("hashchange", showLinkedEntry);
addEventListener("load", showLinkedEntry); // Again when the pictures above it are there.

// A second tap on the same link does not change the web address, but must work too.
document.addEventListener("click", (event) => {
  if (event.target.closest(".milestone a")?.hash === location.hash) {
    showLinkedEntry();
  }
});

// ---- The slider ----

// The input is for the keyboard and for screen readers. Mouse and finger use the
// whole picture, because some phones only let you drag the small knob of an input.
function startSlider(box) {
  const input = box.querySelector("input");
  let startX = null;

  const show = () => box.style.setProperty("--at", `${input.value}%`);
  const moveTo = (event) => {
    const area = box.getBoundingClientRect();

    input.value = ((event.clientX - area.left) / area.width) * 100;
    show();
  };

  input.addEventListener("input", show);
  box.addEventListener("click", moveTo);
  box.addEventListener("pointerdown", (event) => {
    startX = event.clientX;
    if (event.isTrusted) {
      box.setPointerCapture(event.pointerId);
    }
  });
  box.addEventListener("pointermove", (event) => {
    // A finger that starts to scroll the page must not move the line.
    if (startX !== null && Math.abs(event.clientX - startX) > 5) {
      startX = Infinity;
      moveTo(event);
    }
  });
  for (const end of ["pointerup", "pointercancel"]) {
    box.addEventListener(end, () => (startX = null));
  }
}

// ---- The snake along the entries ----

function layOut() {
  const box = document.querySelector(".path");
  const entries = [...box.querySelectorAll(".entry")];
  const isNarrow = matchMedia("(max-width: 760px)").matches;

  if (isNarrow) {
    entries.forEach((item) => (item.style.cssText = ""));
    box.style.height = "";
  } else {
    // Two columns. Each entry starts a little lower than the one before it.
    const ends = [0, 0];
    let last = -150;

    entries.forEach((item, index) => {
      const column = index % 2;
      const top = Math.max(ends[column] ? ends[column] + 36 : 0, last + 150);

      item.style.cssText = `position: absolute; top: ${top}px; margin: 0; ${column ? "right" : "left"}: 0`;
      last = top;
      ends[column] = top + item.offsetHeight;
    });
    box.style.height = `${Math.max(...ends) + 40}px`;
  }

  drawSnake(box, entries, isNarrow);
}

function drawSnake(box, entries, isNarrow) {
  const middle = isNarrow ? 14 : box.clientWidth / 2;
  const bend = isNarrow ? 7 : 20;
  const step = isNarrow ? 44 : 64;
  const thick = isNarrow ? 16 : 26;
  const heights = entries.map((item) => item.offsetTop + 44);
  const start = heights[0];

  // The body moves down and changes sides once in every step.
  let line = `M${middle} ${start}`;
  let from = middle;
  let side = 1;

  for (let y = start; y + step < box.clientHeight - 20; y += step) {
    const turn = y + step / 2;
    const to = middle + bend * side;

    line += ` V${turn - bend} Q${from} ${turn} ${middle} ${turn} Q${to} ${turn} ${to} ${turn + bend}`;
    from = to;
    side = -side;
  }

  const body = (color, more = "") =>
    `<path d="${line}" fill="none" stroke="${color}" stroke-width="${thick}" stroke-linejoin="round" ${more}/>`;
  const apples = heights.slice(1).map((y, index) => {
    const x = isNarrow ? 35 : middle + (index % 2 ? -60 : 60);
    const size = isNarrow ? 7 : 10;

    return `<circle cx="${x}" cy="${y}" r="${size}" fill="#ff4b3e"/>
      <path d="M${x} ${y - size + 1}q2 -7 7 -8" stroke="#5fd040" stroke-width="3" fill="none"/>`;
  });

  box.querySelector("svg").innerHTML = `
    ${body("#0006", 'stroke-linecap="round" transform="translate(4 7)"')}
    ${body("#5fd040", 'stroke-linecap="round"')}
    ${body("#2f9430", `stroke-dasharray="${isNarrow ? "5 15" : "7 23"}" stroke-dashoffset="-24"`)}
    <g transform="translate(${middle} ${start}) scale(${isNarrow ? 0.62 : 1})">
      <circle r="21" fill="#5fd040"/>
      <g fill="#fffbd0"><circle cx="-11" cy="-10" r="7.5"/><circle cx="11" cy="-10" r="7.5"/></g>
      <circle cx="-11" cy="-13" r="3.6"/><circle cx="11" cy="-13" r="3.6"/>
    </g>
    ${apples.join("")}`;
}

// ---- Start ----

loadJournal();
