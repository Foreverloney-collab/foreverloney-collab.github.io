// Lets the game work without internet. The browser runs this next to the page: it saves all files
// of the game on the phone, and gives them to the page. It never touches the scores or the levels,
// because those are saved somewhere else.

// Every file with a fingerprint of what is in it. make-list.ps1 writes this list.
const FILES = {
  "app.js": "9754295d2e82c408",
  "babylon.js": "d252dd1d16e568d1",
  "effects.js": "902315b6f412cbef",
  "gauge.js": "e5eada1b41c5a3b2",
  "graphics.js": "218d8426704f4ef5",
  "icon-180.png": "b0e10646c5afa05a",
  "icon-192.png": "1d4cce57ba322fbf",
  "icon-512.png": "0305df09ab4e7622",
  "index.html": "da8b69b9591aa422",
  "levels.js": "5735e32c36576bcf",
  "manifest.webmanifest": "6669290d470de766",
  "picture.js": "c34dc4df904c1096",
  "save.js": "c58c89a035742106",
  "scenery.js": "48ffa4cbc4acbb35",
  "script.js": "e79a98663ccf79aa",
  "sounds.js": "037e0f0eb9e9563c",
  "style.css": "850c7889704f3e41",
  "terrain.js": "0b808665ef97e5b2",
  "touch.js": "1bfafb833108a4a5",
  "version.js": "ece07b53b8f665a9",
};

const CACHE = "snake-3d-files"; // Other pages at the same address have their own.

// A file is saved under its fingerprint. So a new version only downloads what has changed, and
// babylon.js, which is big, almost never.
const getKey = (name) => new URL(`saved/${FILES[name]}/${name}`, registration.scope).href;

async function getFingerprint(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));

  return [...hash.slice(0, 8)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Downloads what is not saved yet. If it fails, what is there stays, and the next try goes on from
// there. A file that does not fit the list, for example because only half of a new version is
// online yet, is never saved.
async function saveFiles() {
  const cache = await caches.open(CACHE);

  for (const name of Object.keys(FILES)) {
    if (await cache.match(getKey(name))) {
      continue;
    }

    const answer = await fetch(name, { cache: "no-cache" });
    const bytes = await answer.arrayBuffer();

    if (!answer.ok || (await getFingerprint(bytes)) !== FILES[name]) {
      throw new Error(`Could not save ${name}`);
    }
    await cache.put(getKey(name), new Response(bytes, { headers: { "Content-Type": answer.headers.get("Content-Type") } }));
  }
}

async function removeOldFiles() {
  if (registration.installing || registration.waiting) {
    return; // An even newer version is saving its files. It tidies up later.
  }

  const cache = await caches.open(CACHE);
  const wanted = Object.keys(FILES).map(getKey);

  for (const { url } of await cache.keys()) {
    // Another copy of the game at the same address has files here too.
    if (url.startsWith(registration.scope) && !wanted.includes(url)) {
      await cache.delete(url);
    }
  }
}

async function getFile(request, name) {
  try {
    const saved = await (await caches.open(CACHE)).match(getKey(name));

    if (saved) {
      return saved;
    }
  } catch (error) {
    console.error("Could not read the saved files:", error); // The internet may still have it.
  }

  return fetch(request);
}

// This version is only used when all of it is saved.
addEventListener("install", (event) => event.waitUntil(saveFiles()));
addEventListener("activate", (event) => event.waitUntil(removeOldFiles()));

addEventListener("fetch", (event) => {
  const { origin, pathname } = new URL(event.request.url);
  const folder = new URL(registration.scope).pathname;
  const name = pathname.slice(folder.length) || "index.html";

  if (event.request.method === "GET" && origin === location.origin && pathname.startsWith(folder) && Object.hasOwn(FILES, name)) {
    event.respondWith(getFile(event.request, name));
  }
});

addEventListener("message", (event) => {
  // The player has pressed "Update ready". Without that, a new version waits until the game is closed.
  if (event.data === "use") {
    skipWaiting();
  }
  // app.js asks if everything is saved. A phone that is full may have removed some of it.
  if (event.data === "save") {
    event.waitUntil(
      saveFiles().then(
        () => event.ports[0].postMessage(true),
        () => event.ports[0].postMessage(false),
      ),
    );
  }
});
