// The screen effect when the snake speeds up: about one second of light, streaks, sparks or
// movement around the board, and the text "Speed up!". script.js calls showSpeedUp and
// stopSpeedUp. The effect is only for looks: it never changes the game or its timer.
//
// style.css has the animations of most parts. The ring, the streaks and the sparks are drawn here
// on one canvas by the graphics card, all in one go. A hundred separate parts on the page, or the
// normal drawing tools of the browser, made the game drop frames. For the same reason, the lights
// are painted only once for each level, and then only moved and faded.
// Everything here has a hole, exactly over the playing squares, so that nothing can ever cover the
// snake, the food or an obstacle.

const stage = document.querySelector("#stage");
const effectLayer = document.querySelector("#effect");
const speedText = document.querySelector("#speed-text");

// The effect of each level:
//   color    the colour of the light and of the text
//   glows    the edge of the board lights up, and a ring of light spreads outwards
//   zooms    the picture gets a tiny bit bigger and goes back
//   shakes   the picture shakes a little. The number is how far, in pixels.
//   make     the function below that makes one streak or spark
//   count    how many of them at the first speed-up. The second has half more.
//   colors   the colours of the streaks or sparks. Never red, because that is for food.
const EFFECTS = {
  garden: { color: "#8dff8d", glows: true },
  desert: { color: "#ffdc96", zooms: true, make: makeWindStreak, count: 80, colors: ["#ffe6b0", "#f0bd70", "#fff3d6"] },
  ice: { color: "#c4efff", glows: true, make: makeSnowStreak, count: 56, colors: ["#ffffff", "#c4efff", "#e6f8ff"] },
  volcano: { color: "#ffb648", shakes: 2, make: makeSpark, count: 70, colors: ["#ffd070", "#ffab3d", "#fff0c0"] },
  space: { color: "#c3b0ff", glows: true, shakes: 1, make: makeStarStreak, count: 50, colors: ["#ffffff", "#bfd4ff", "#d9c2ff"] },
};

// How far the effect goes on above and below the picture, in pixels. The same as in style.css.
const EXTRA_HEIGHT = 80;

// The walls of the board in the picture, in hundredths of the height of the picture.
// 0, 0 is the middle. The camera never moves, so these never change.
const WALL_CORNERS = "-46.8,-46.4 46.8,-46.4 60,41.4 -60,41.4";

// The hole over the playing squares, with a little room for the zoom and for things that are high.
const HOLE_CORNERS = "-46.2,-45.6 46.2,-45.6 58.2,40.4 -58.2,40.4";

// The two lights in the shape of the walls: the edge of the board, and the ring that spreads.
//   width  how wide the line is, in hundredths of the height of the picture
//   sharp  how many dots are painted for each pixel. A blurry light does not need many.
//   blur   makes it soft. part is one hundredth of the height of the picture, in pixels.
const LIGHTS = {
  edge: { width: 2.4, sharp: 1, blur: (part, color) => [5, 16].map((far) => `drop-shadow(0 0 ${far}px ${color})`) },
  ring: { width: 6, sharp: 0.5, blur: (part) => [`blur(${0.9 * part}px)`] },
};

const PIECES_TIME = 1000; // How long the ring, streaks and sparks are on the screen, in milliseconds.
const RING_TOP = 250; // When the ring is the brightest.
const RING_GROWTH = [0.5, 0.26]; // How much wider and higher it gets. Higher would be cut off.
const STREAK_TIME = 600; // How long one streak flies.
const SPARK_TIME = 760;

let edge = null; // The canvas with the painted light of the edge, or null if this level has none.
let ring = null; // The same for the ring. It is only a picture for the painter.
let paintedFor = ""; // The level and the size that they were painted for.
let pieces = []; // The streaks and sparks of this effect.
let piecesCanvas; // There is one canvas for them and the ring, and it is used again each time.
let painter = null; // Draws on it with the graphics card, or null if there is none now.
let canPaint = true; // False if that does not work on this computer.
let piecesStart = null; // When they started to fly, or null before the first image.
let piecesFrame = null; // The animation frame that is waiting, or null.

// Starts the effect of this level. The second speed-up is a little stronger.
function showSpeedUp(isSecond) {
  startEffect(isSecond);
  piecesFrame = requestAnimationFrame(movePieces);
  speedText.textContent = "Speed up!"; // Screen readers read this out once.
}

// Plays the effect once when a level opens, so faint that nobody can see it, and without
// moving the picture. The first time that a browser draws something new, the graphics card
// needs up to half a second to get ready. This way the game does not stop for that at the
// first speed-up. picture.js calls it.
function rehearseSpeedUp() {
  const copy = speedText.cloneNode(); // Not the real text, because that is read out.

  startEffect(true);
  drawPieces(PIECES_TIME / 2); // Once is enough to get ready.
  stage.classList.add("rehearsal");
  stage.style.setProperty("--shake", "0.01px");
  stage.style.setProperty("--zoom", 1.0001);
  copy.removeAttribute("id");
  copy.removeAttribute("role");
  copy.textContent = "Speed up!";
  effectLayer.append(copy);
}

function startEffect(isSecond) {
  const { color, glows, zooms, shakes, make, count, colors } = EFFECTS[level.id];

  stopSpeedUp();
  stage.style.setProperty("--light", color);
  stage.style.setProperty("--shake", `${(shakes || 0) + (isSecond ? 1 : 0)}px`);
  stage.style.setProperty("--zoom", isSecond ? 1.02 : 1.012);
  stage.classList.toggle("strong", isSecond);
  stage.classList.toggle("zooms", Boolean(zooms));
  stage.classList.toggle("shakes", Boolean(shakes));

  prepareSpeedUp();
  if (glows) {
    effectLayer.append(edge);
  }
  effectLayer.append(piecesCanvas);

  if (make) {
    const size = getEffectSize();
    const luck = makeLuck(17); // Math.random is only for the food.

    for (let i = 0; i < (isSecond ? 1.5 * count : count); i++) {
      const piece = { ...make(size, luck, i), color: colors[i % colors.length] };

      if (isShown(i, getGraphics().pieces)) {
        pieces.push(piece);
      }
    }
  }
}

function getEffectSize() {
  return { width: stage.clientWidth, height: stage.clientHeight + 2 * EXTRA_HEIGHT };
}

// Paints the lights and gets the canvas for the pieces ready, if the level or the size of the
// window has changed. script.js also calls it at the first key, before the snake moves.
function prepareSpeedUp() {
  const { color, glows, make } = EFFECTS[level.id];
  const { width, height } = getEffectSize();
  const sharpness = getSharpness(); // Uses every dot of a sharp screen.
  const wanted = [level.id, width, height, sharpness].join();

  if (paintedFor === wanted) {
    return;
  }
  paintedFor = wanted;
  edge = glows ? paintLight("edge", color) : null;
  ring = glows ? paintLight("ring", color) : null;
  if (edge) {
    cutHole(edge);
  }

  if (!painter && canPaint) {
    painter = makePainter();
    canPaint = painter !== null;
  }

  // The ring is blurry. If there is nothing else, fewer dots look the same and are faster.
  const dots = make ? sharpness : LIGHTS.ring.sharp;

  piecesCanvas.width = width * dots; // This also makes it empty.
  piecesCanvas.height = height * dots;
  if (painter && ring) {
    const { card } = painter;

    card.texImage2D(card.TEXTURE_2D, 0, card.RGBA, card.RGBA, card.UNSIGNED_BYTE, ring);
  }
}

// Paints one of LIGHTS on a canvas of its own. It lies around the middle of the picture.
function paintLight(name, color) {
  const { width, sharp, blur } = LIGHTS[name];
  const part = stage.clientHeight / 100;
  const extra = 8 * part + 40; // Room for the soft light around the line.
  const size = { width: 132 * part + 2 * extra, height: 100 * part + 2 * extra };
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");
  const corners = WALL_CORNERS.split(" ").map((corner) => corner.split(","));

  canvas.className = name;
  canvas.style.width = `${size.width}px`;
  canvas.style.height = `${size.height}px`;
  canvas.width = size.width * sharp;
  canvas.height = size.height * sharp;
  pen.filter = blur(part, color).join(" ");
  pen.translate(canvas.width / 2, canvas.height / 2);
  pen.scale(part * sharp, part * sharp);
  pen.lineWidth = width;
  pen.lineJoin = "round";
  pen.strokeStyle = color;
  pen.beginPath();
  corners.forEach(([x, y]) => pen.lineTo(x, y));
  pen.closePath();
  pen.stroke();

  return canvas;
}

// Makes the playing squares empty again in the light of the edge.
function cutHole(canvas) {
  const pen = canvas.getContext("2d"); // It still has 0, 0 in the middle.

  pen.filter = "none";
  pen.globalCompositeOperation = "destination-out";
  pen.beginPath();
  HOLE_CORNERS.split(" ").forEach((corner) => pen.lineTo(...corner.split(",")));
  pen.closePath();
  pen.fill();
}

// Removes the effect at once.
function stopSpeedUp() {
  cancelAnimationFrame(piecesFrame);
  piecesFrame = null;
  piecesStart = null;
  pieces = [];
  stage.classList.remove("strong", "zooms", "shakes", "rehearsal");
  effectLayer.replaceChildren();
  speedText.textContent = "";
}

// The text goes away last. After that, the page is as it was before.
stage.addEventListener("animationend", (event) => {
  if (event.animationName === "show-text") {
    stopSpeedUp();
  }
});

// ---- The ring, the streaks and the sparks ----

// The browser runs this before each new image, until the last piece is gone.
function movePieces(time) {
  piecesStart ??= time;
  drawPieces(time - piecesStart);
  piecesFrame = time - piecesStart < PIECES_TIME ? requestAnimationFrame(movePieces) : null;
}

// How bright a piece is. It comes up once and goes away once, so it does not flash.
function getPieceLight(piece, part) {
  return piece.up ? Math.min(1, part / 0.15, (1 - part) / 0.5) : 0.9 * Math.min(1, part / 0.3, (1 - part) / 0.4);
}

// How the ring is after this many milliseconds: how bright, and how much wider and higher than at
// first. It lights up once and goes away while it spreads.
function getRing(time) {
  const most = stage.classList.contains("strong") ? 0.7 : 0.5;
  const isRising = time < RING_TOP;
  const light = isRising ? slowDown(time / RING_TOP) : 1 - slowDown((time - RING_TOP) / (PIECES_TIME - RING_TOP));

  return { light: most * light, scale: RING_GROWTH.map((more) => 1 + more * slowDown(time / PIECES_TIME)) };
}

// Goes from 0 to 1 while part goes from 0 to 1. It begins fast and ends slowly, exactly like
// "ease-out" in style.css, so that the ring moves together with the edge.
function slowDown(part) {
  const goal = Math.min(1, Math.max(0, part));
  let [low, high] = [0, 1];

  for (let i = 0; i < 20; i++) {
    const t = (low + high) / 2;
    const x = 3 * (1 - t) * t * t * 0.58 + t ** 3;

    [low, high] = x < goal ? [t, high] : [low, t];
  }

  return low === 0 ? 0 : high === 1 ? 1 : 3 * low ** 2 - 2 * low ** 3;
}

// The ring, a streak and a spark are two triangles each. For every corner, these numbers go to the
// graphics card: its place in pixels, its place inside the piece, the colour with how solid it is,
// and its kind: the size of the middle of a spark, a number below 0 for a streak, or RING.
const CORNER_NUMBERS = 9;
const CORNERS = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]];
const RING = 10;
const STREAK_WIDTH = 3; // In pixels. There is one more on each side for a smooth edge.

// The two small programs that run on the graphics card. The first one puts the corners in their
// place, and the second one finds the colour of each dot.
const CORNER_PROGRAM = `
  attribute vec2 place;
  attribute vec2 inside;
  attribute vec4 color;
  attribute float kind;
  uniform vec2 size;
  varying vec2 vPlace;
  varying vec2 vInside;
  varying vec4 vColor;
  varying float vKind;

  void main() {
    vPlace = place;
    vInside = inside;
    vColor = color;
    vKind = kind;
    gl_Position = vec4(place.x / size.x * 2.0 - 1.0, 1.0 - place.y / size.y * 2.0, 0.0, 1.0);
  }`;
const DOT_PROGRAM = `
  precision highp float;
  uniform float sharpness;
  uniform vec2 hole[4];
  uniform sampler2D ring;
  varying vec2 vPlace;
  varying vec2 vInside;
  varying vec4 vColor;
  varying float vKind;

  void main() {
    float solid = 1.0;

    if (vKind < 0.0) {
      // A streak has a bright front end and a soft tail, which gets brighter on the way.
      float edge = (${STREAK_WIDTH}.0 / 2.0 + 1.0) - abs(vInside.y - 0.5) * (${STREAK_WIDTH}.0 + 2.0);
      solid = clamp(vInside.x - vKind - 1.0, 0.0, 1.0) * clamp((edge - 1.0) * sharpness + 0.5, 0.0, 1.0);
    } else if (vKind < 2.0) {
      // A spark has a bright middle and a soft light around it.
      float far = length(vInside - 0.5) * 2.0;
      solid = far < vKind + 0.05
        ? mix(1.0, 0.5, clamp((far - vKind) / 0.05, 0.0, 1.0))
        : 0.5 * clamp((1.0 - far) / (0.95 - vKind), 0.0, 1.0);
    }

    // How far this dot is inside the hole over the playing squares. There, nothing is drawn.
    float deep = 1e6;
    for (int i = 0; i < 4; i++) {
      vec2 side = (i == 0 ? hole[1] : i == 1 ? hole[2] : i == 2 ? hole[3] : hole[0]) - hole[i];
      vec2 to = vPlace - hole[i];
      deep = min(deep, (side.x * to.y - side.y * to.x) / length(side));
    }
    solid *= vColor.a * clamp(-deep * sharpness, 0.0, 1.0);
    gl_FragColor = vKind < 2.0 ? vec4(vColor.rgb * solid, solid) : texture2D(ring, vInside) * solid;
  }`;

// Gets a new canvas and the graphics card ready. Returns null if that does not work. Then there
// is no ring, streak or spark, and the rest of the effect still works.
function makePainter() {
  piecesCanvas = document.createElement("canvas");
  // The computer can lose it, for example after sleeping. Then the next effect makes a new one.
  piecesCanvas.addEventListener("webglcontextlost", () => {
    painter = null;
    paintedFor = "";
  });

  const card = piecesCanvas.getContext("webgl", { antialias: false, depth: false });

  if (!card) {
    return null;
  }

  const program = card.createProgram();

  for (const [kind, source] of [[card.VERTEX_SHADER, CORNER_PROGRAM], [card.FRAGMENT_SHADER, DOT_PROGRAM]]) {
    const shader = card.createShader(kind);

    card.shaderSource(shader, source);
    card.compileShader(shader);
    card.attachShader(program, shader);
  }
  card.linkProgram(program);
  if (!card.getProgramParameter(program, card.LINK_STATUS)) {
    console.warn("No ring, streaks and sparks:", card.getProgramInfoLog(program));
    card.getExtension("WEBGL_lose_context")?.loseContext(); // A browser allows only a few.
    return null;
  }
  card.useProgram(program);
  card.bindBuffer(card.ARRAY_BUFFER, card.createBuffer());

  let start = 0;

  for (const [name, count] of [["place", 2], ["inside", 2], ["color", 4], ["kind", 1]]) {
    const spot = card.getAttribLocation(program, name);

    card.enableVertexAttribArray(spot);
    card.vertexAttribPointer(spot, count, card.FLOAT, false, CORNER_NUMBERS * 4, start * 4);
    start += count;
  }
  card.enable(card.BLEND);
  card.blendFunc(card.ONE, card.ONE_MINUS_SRC_ALPHA);
  // For the picture of the ring. These settings allow every size.
  card.bindTexture(card.TEXTURE_2D, card.createTexture());
  card.texParameteri(card.TEXTURE_2D, card.TEXTURE_MIN_FILTER, card.LINEAR);
  card.texParameteri(card.TEXTURE_2D, card.TEXTURE_WRAP_S, card.CLAMP_TO_EDGE);
  card.texParameteri(card.TEXTURE_2D, card.TEXTURE_WRAP_T, card.CLAMP_TO_EDGE);
  card.pixelStorei(card.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  return {
    card,
    size: card.getUniformLocation(program, "size"),
    sharpness: card.getUniformLocation(program, "sharpness"),
    hole: card.getUniformLocation(program, "hole"),
  };
}

// Draws the ring and all pieces as they are this many milliseconds after the start.
function drawPieces(time) {
  if (!painter) {
    return;
  }

  const { card } = painter;
  const { width, height } = getEffectSize();
  const part = (height - 2 * EXTRA_HEIGHT) / 100;
  const hole = HOLE_CORNERS.split(" ").flatMap((corner) => {
    const [x, y] = corner.split(",");

    return [width / 2 + x * part, height / 2 + y * part];
  });
  const numbers = [];

  if (ring) {
    const { light, scale } = getRing(time);
    const [wide, high] = [ring.style.width, ring.style.height].map((size, i) => Number.parseFloat(size) * scale[i]);

    for (const [x, y] of CORNERS) {
      numbers.push(width / 2 + (x - 0.5) * wide, height / 2 + (y - 0.5) * high, x, y, 1, 1, 1, light, RING);
    }
  }

  for (const piece of pieces) {
    // The part of its flight that is over, from 0 to 1.
    const over = (time - piece.wait) / (piece.up ? SPARK_TIME : STREAK_TIME);

    if (over > 0 && over < 1) {
      const light = getPieceLight(piece, over);
      const color = [1, 3, 5].map((i) => Number.parseInt(piece.color.slice(i, i + 2), 16) / 255);

      for (const corner of CORNERS) {
        numbers.push(...(piece.up ? placeSpark : placeStreak)(piece, over, corner), ...corner, ...color, light);
        numbers.push(piece.up ? piece.size / getSparkReach(piece) : -1 - getStreakWay(piece, over) / piece.long);
      }
    }
  }

  card.viewport(0, 0, piecesCanvas.width, piecesCanvas.height);
  card.clear(card.COLOR_BUFFER_BIT);
  card.uniform2f(painter.size, width, height);
  card.uniform2fv(painter.hole, hole);
  card.uniform1f(painter.sharpness, piecesCanvas.width / width);
  card.bufferData(card.ARRAY_BUFFER, new Float32Array(numbers), card.DYNAMIC_DRAW);
  card.drawArrays(card.TRIANGLES, 0, numbers.length / CORNER_NUMBERS);
}

// Returns where a corner of a streak is now. The streak gets faster and faster.
function placeStreak({ x, y, turn, long, go }, part, [cornerX, cornerY]) {
  const along = getStreakWay({ go }, part) + long * cornerX;
  const aside = (cornerY - 0.5) * (STREAK_WIDTH + 2);

  return [x + along * Math.cos(turn) - aside * Math.sin(turn), y + along * Math.sin(turn) + aside * Math.cos(turn)];
}

// How far a streak has flown.
function getStreakWay({ go }, part) {
  return go * part ** 1.7;
}

// The same for a spark. It goes up and falls down, and at the same time flies away from the board.
function placeSpark(spark, part, [cornerX, cornerY]) {
  const { x, y, away, up } = spark;
  const end = 20; // It lands a bit lower than it started.
  const height = part < 0.5 ? up * (1 - (1 - 2 * part) ** 2) : up - (up + end) * (2 * part - 1) ** 2;
  const reach = getSparkReach(spark);

  return [x + away * part + (2 * cornerX - 1) * reach, y - height + (2 * cornerY - 1) * reach];
}

// How far the light around a spark reaches.
function getSparkReach({ size }) {
  return size + 9;
}

// These choose where one streak or spark starts and where it goes, in pixels. 0, 0 is the top
// left of the effect. Turn is an angle, and wait is in milliseconds. Luck returns a number
// from 0 to 1.

// Sand: flat streaks that race from left to right, like the wind in this level.
function makeWindStreak({ width, height }, luck) {
  const go = 0.25 * width + 120;

  return {
    x: (width + go) * luck() - go,
    y: height * luck(),
    turn: 0.07 * luck() - 0.035,
    long: 60 + 130 * luck(),
    go,
    wait: 380 * luck(),
  };
}

// Snow: slanted streaks that race down to the right.
function makeSnowStreak({ width, height }, luck) {
  return {
    x: (width + 100) * luck() - 100,
    y: (height + 60) * luck() - 100,
    turn: 0.9 + 0.14 * luck(),
    long: 24 + 50 * luck(),
    go: 130 + 90 * luck(),
    wait: 380 * luck(),
  };
}

// Stars: streaks that shoot away from the board to all sides.
function makeStarStreak({ width, height }, luck, i) {
  const angle = i * 2.4; // Spreads them evenly around the board.
  const [x, y] = [Math.cos(angle) * width * 0.36, Math.sin(angle) * height * 0.36];

  return {
    x: width / 2 + x,
    y: height / 2 + y,
    turn: Math.atan2(y, x),
    long: 30 + 80 * luck(),
    go: 0.12 * width + 60 + 80 * luck(),
    wait: 380 * luck(),
  };
}

// Sparks: they burst up along the left and right side of the board, and fall down again.
function makeSpark({ width, height }, luck, i) {
  const side = i % 2 ? 1 : -1;
  const fromBack = luck(); // 0 is at the far wall and 1 at the near wall.
  const pictureHeight = height - 2 * EXTRA_HEIGHT;
  const y = EXTRA_HEIGHT + pictureHeight * (0.12 + 0.86 * fromBack);

  return {
    x: width / 2 + side * pictureHeight * (0.47 + 0.14 * fromBack),
    y,
    away: side * (0.03 + 0.17 * luck()) * width,
    up: Math.min(60 + 150 * luck(), y - 20), // How high it goes. It stays inside the layer.
    size: 2 + 2 * luck(),
    wait: 220 * luck(),
  };
}
