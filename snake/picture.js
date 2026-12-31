// Draws the game in 3D with Babylon.js. It only reads the game in script.js, such as
// where the snake is, and the levels in levels.js, and never changes them. terrain.js
// makes the ground, and scenery.js everything around the board.
//
// Places in 3D have three numbers. x goes to the right, y goes up from the floor, and
// z goes away from the player. 1 is as wide as a square, and 0, 0, 0 is the middle of
// the floor.

const canvas = document.querySelector("#picture");
const noPicture = document.querySelector("#no-picture");

// The camera never moves. It looks down at the board from the player's side. If you move
// it or change its view, check that the whole board is still in the picture. style.css
// has the size of the picture.
const CAMERA_PLACE = [0, 29.5, -20.5];
const CAMERA_LOOKS_AT = [0, 0, -1.3];
const CAMERA_VIEW = 0.445; // How wide it looks. A smaller number zooms in.

// The sun shines this way: to the right, down, and a little towards the player.
const SUN_DIRECTION = [0.5, -1, -0.3];

// A weak light from behind, from the other side. It makes no shadows.
const BACK_LIGHT_DIRECTION = [-0.7, -0.45, -0.8];

// How many dots the picture of the shadows is wide. More dots give harder edges.
const SHADOW_DETAIL = 1024;

// How strongly light and dark differ in the picture, and how bright it is. 1 changes nothing.
const CONTRAST = 1.18;
const BRIGHTNESS = 1.12;

// The sizes, measured in squares.
const WALL_WIDTH = 0.6;
const WALL_HEIGHT = 0.45;
const BOARD_THICKNESS = 0.5; // How far the walls go down below the floor.
const BODY_WIDTH = 0.7;
const TAIL_WIDTH = 0.22; // The width of the tip of the tail.
const TAIL_LENGTH = 4; // Squares over which the tail gets thinner.
const HEAD_WIDTH = 0.88;
const FOOD_WIDTH = 0.84;

// The obstacles are nearly as wide as their 2 by 2 squares. They are low, so that they
// never hide the food or the snake behind them.
const OBSTACLE_WIDTH = 1.9;
const OBSTACLE_HEIGHT = 0.5;

// The lava. All of a pool is one smooth shape, however many squares it covers.
const LAVA_POINTS = 10; // Points along each side of a square that give the pool its shape.
const LAVA_ROUND = 0.45; // How round its corners are, in squares.
const LAVA_EDGE = 0.05; // How far its bright rim stays inside its squares.
const RIM_WIDTH = 0.12;
const RIM_HEIGHT = 0.03;
const LAVA_HEIGHT = 0.06;
const FLOW_TIME = 0.4; // The lava flows into a new patch, in seconds. It must be over before the head can be there: see SPREAD_FREE_TIME.

// The body is a tube, made of rings with a skin of small triangles between them. More
// rings and more corners make a smoother snake.
const RINGS_PER_SQUARE = 8;
const RING_CORNERS = 14;
const HEAD_RINGS = 20; // Behind the first ring that was drawn, so many rings may still change in a bend.
const TAIL_RINGS = 50; // The same in front of the tail: where it gets thinner, also in a portal.
const TIP_RINGS = 3; // Extra rings that close the tip of the tail with a round end.

// The corners of a ring, as [sideways, up] from its middle. The first one is at the bottom,
// because the painting of the scales has its seam there.
const RING_SHAPE = Array.from({ length: RING_CORNERS }, (_, corner) => {
  const angle = (corner / RING_CORNERS - 0.25) * 2 * Math.PI;

  return [Math.cos(angle), Math.sin(angle)];
});

// Gliding. A timer never comes exactly on time. This much spare time, in milliseconds,
// keeps the snake moving when a step comes a bit late. It is also how much later than
// the game the picture is.
const SPARE_TIME = 20;
const MOST_BEHIND = 2; // Squares. If the picture ever gets this far behind, it jumps.
const TURN_TIME = 0.5; // The part of a step in which the head turns.

// The most that the scenery moves in one frame, in seconds. After a break, for example in
// a hidden tab, it goes on slowly instead of jumping.
const MOST_SCENERY_TIME = 0.05;

// How far the head is from eaten food when it touches it and when the food is gone, in squares.
const REACHED = 0.8;
const SWALLOWED = 0.3;

// The snake dives into a portal. This far from the middle of the last square before it, in
// steps, it begins to dive. At the middle of the step, its body is this far away and this deep,
// and jumps to the other portal below the ground, where nobody can see it.
const DIVE_FROM = 0.25;
const DIVE_FAR = 1.1;
const DIVE_DEEP = 1.6;

// The small movements of the snake and the food, in seconds.
const BLINK_EVERY = 3.4;
const BLINK_TIME = 0.16;
const TONGUE_EVERY = 2.6;
const TONGUE_TIME = 0.55;
const BURST_TIME = 0.45; // The crumbs of eaten food.
const CRASH_TIME = 0.6;
const CRUMB_COUNT = 12;

// Eaten food goes through the snake as a bulge, from the head to the tail. In a longer snake it takes
// longer, in seconds, but never more than BULGE_MOST_TIME.
const BULGE_TIME = 0.3;
const BULGE_TIME_PER_SQUARE = 0.045;
const BULGE_MOST_TIME = 1.4;
const BULGE_SIZE = 0.14; // How much thicker the body is on each side, in squares.
const WIDEST = 0.98; // No part of the body is ever wider than this, in squares.
const THINNEST = 0.12;
const BULGE_LIFT = 0.4; // How much of that lifts the body. The rest of it goes into the ground, unseen.
// From its middle to its end, in squares. In a very long snake it is so fast that it has to be longer,
// or the eye would see it jump: it is as long as its way in BULGE_BLUR seconds.
const BULGE_REACH = 1;
const BULGE_MOST_REACH = 3;
const BULGE_BLUR = 0.02;
const BULGE_FADE = 0.15; // The part of its way in which it comes.
// When it comes to the tail, the newest piece of the tail pops up: until then it was thin.
const POP_TIME = 0.5; // With the bouncing, in seconds.
const POP_SIZE = 2.2; // How strong it is. With 0, the bulge would only get smaller there.
const POP_GROWS = 0.35; // The part of this time in which the piece gets thick.
const POP_BOUNCES = 1.5; // How often it gets thicker and thinner again, less and less.

const FLOAT_HEIGHT = 0.06; // How far the food floats up and down, in squares.
const BLINK_BEFORE = 3000; // The golden apple blinks for its last 3 seconds.
const HALF_BLINK = 250; // How long it is gone in each blink, in milliseconds.
const GLOW_REACH = 0.62; // How far the light around the golden snake reaches past its body, in squares.
const GLOW_TIME = 0.3; // How long it takes to come or to go, in seconds.
const GLOW_GROWS = 1.2; // How far behind a portal it has its full width, in squares.
const GLOW_LEAST = 0.45; // How bright it still is at the end of the boost.
const GLOW_DETAIL = 1024; // How many dots wide its picture is.
const CAP_ROWS = 8; // At each end of the snake, the light goes round in this many steps.
// Which camera sees what: the shape of the light is only for the one above the board.
const ONLY_FROM_ABOVE = 0x10000000;
const MOST_JUMPS = 60; // How many times the body can be in the portals at once. This is more than fit on the board.

// The same on every level. The other colours are in levels.js.
const COLORS = {
  gold: "#ffd84a", // The snake during a boost.
  goldBand: "#d4921a",
  glow: "#ffb92e", // The light around it.
  goldenApple: "#ffc21a",
  goldenRing: "#fff3b8",
  cherries: "#d8125e",
  snake: "#5fd040",
  snakeBand: "#2f9430", // The darker bands around the body.
  food: "#f01818",
  eye: "#fffbd0",
  pupil: "#000000",
  tongue: "#ff78a8", // Not red, because that is for food.
  stem: "#6b4423",
  leaf: "#a8c23a",
};
// The crumbs of each kind of food.
const CRUMB_COLORS = { apple: "#ffe08a", cherries: "#ff8fb8", golden: "#ffd23c" };
const WHITE = "#ffffff"; // For things that get their colour in another way or later.

let engine; // The part of Babylon.js that talks to the graphics card.
let scene; // Everything that is in the 3D picture.
let bodyMesh; // A mesh is a shape in the scene.
let bodySkin; // The places of all corners of the body.
let headNode; // Holds the head and the eyes together, so that they turn as one.
let sky; // The soft light from everywhere.
let sun;
let backLight;
let shadows; // Knows which meshes throw shadows.
let floorMesh;
let floorTexture; // The painting on the floor.
let glowTexture; // The parts of the floor that glow.
let wallMaterial; // A material is what a mesh looks like: its colour and its shine.
let obstacleMaterial;
let foodMaterials; // Of the round parts of each kind of food.
let snakeMaterials; // Of the head and of the body.
let iceMaterial;
let lavaMaterial;
let rimMaterial; // The bright edge around the lava.
let obstacleMeshes = [];
let portalParts = []; // For each portal, { swirl, rim, texture }: what turns and what gets dark.
let arrowMeshes = []; // They show where the snake will come out of a portal.
let lavaPools = []; // For each pool, { area, patches, rim, lava, points }: see makeLavaPool.
let drawnLava; // How many patches the pools show now.
let flowAge = null; // How long the lava has been flowing into the latest patch, in seconds, or null.
let glowingMeshes = []; // The heat and the cracks on the patch that turns into lava next.
let glowingArea = null; // The patch that they lie on now.
let glowMaterials; // For each size of a patch, such as "2x2", its [heat, cracks].
let heatMaterial; // The two for the patch that glows now.
let crackMaterial;
let foodMeshes; // For each kind, { shown, eaten }. eaten has not reached the mouth yet.
let glowMesh; // The shape of the light around the snake during a boost. Only the picture of it is seen.
let glowSkin; // The places of its corners.
let glowPicture; // What the light looks like from above.
let glowFloor; // A second floor, that only adds this light to the real one.
let glowLight = 0; // How bright it is now, from 0 to 1.
let glowDrawnAt = 0; // The pictureTime when that was worked out.
let bodyRings = []; // For each slot, the ring that is there: { x, y, z, radius, forward, slope }.
let ringSlots; // How many slots there are.
let bodyPaintings; // The scales with their bands: { green, gold }.
let isGolden = false; // True if the snake is drawn in gold.
let tongueNode;
let openEyes; // The meshes of the eyes when they are open: eyes and pupils.
let closedEyes; // The same when they are closed: eyelids with a dark line.
let crumbMeshes;

let path; // The squares that the snake glides along, from the newest to the oldest.
// A square behind a portal has a through: the way in which the snake went through, as { x, z }.
// A square where the snake turns has a turn: { to, facing, size, isThrough }. to is the place of the
// square after it, facing is the angle there, and size is how early the bend begins, in squares.
// isThrough says that the snake goes into a portal there.
// ring is the number of the ring there.
// How the head goes to path[0]: from startTime on. time is how long this takes, and offset how
// far the head was away from where it should have been, in squares. end is where it stops.
let glide;
let drawnBehind; // How far the head is behind path[0] in the latest picture.
let drawnGrowth; // The same for how far the body has grown. After the last step, it goes on below 0.
let hitFacing = null; // The angle to what the snake hit, or null.
let drawnBody = {}; // What the body was like when it was last drawn.
let nextFrame = null; // The animation frame that is waiting, or null if nothing is moving.
let pictureTime = 0; // How long the picture of this game has moved, in seconds.
let busyUntil = 0; // Small movements go on until this pictureTime, also after the game.
let isFaceMoving = false; // True during a blink, and while the tongue is out.
let crashStart = null; // The pictureTime when the head hit something, or null.
let burstStart = null; // The pictureTime when food was swallowed, or null.
let burstPlace;
let foodInMouth = null; // The square of the path with the food that is being eaten, or null.
// The foods that are on their way through the snake, the oldest first: { stop, age, time }. stop is the
// square of the path where the food was. age is how long the bulge has been moving, in seconds, or null
// if the food is not swallowed yet. time is how long it takes to the tail. After that comes the pop.
let meals = [];
let lastFrameTime = null; // When the scenery moved last, or null if it rests.
let pausedAt; // When the pause began.

// Makes the 3D picture. Returns false, and shows why, if this browser cannot do it.
function startPicture() {
  try {
    makeScene();
  } catch (error) {
    console.error("Could not start the 3D picture:", error);
    canvas.hidden = true;
    noPicture.hidden = false;
    return false;
  }

  // Computers can lose the picture, for example when they sleep. Babylon.js repairs it.
  engine.onContextRestoredObservable.add(() => scene.whenReadyAsync().then(() => {
    drawnBody = {}; // The graphics card has forgotten the snake too.
    drawPicture();
  }));

  window.addEventListener("resize", () => {
    engine.resize();
    drawPicture();
  });

  if (isPhone) {
    // When a phone is turned, the picture may get its new size later than the window.
    new ResizeObserver(() => {
      engine.resize();
      if (path) {
        drawPicture();
      }
    }).observe(canvas);
  }

  return true;
}

// Uses the graphics that graphics.js has chosen, and gets the graphics card ready for them. This
// takes a moment, so it only happens while the snake rests.
function applyGraphics() {
  const { detail } = getGraphics();

  engine.setHardwareScalingLevel(1 / getSharpness());
  if (shadows.mapSize !== detail * SHADOW_DETAIL) {
    shadows.mapSize = detail * SHADOW_DETAIL;
    glowPicture.resize(detail * GLOW_DETAIL);
  }
  chooseDrifters();
  moveScenery(0);
  prepareSpeedUp();
  rehearsePicture();
  drawnBody = {};
  drawPicture();
}

function toVector([x, y, z]) {
  return new BABYLON.Vector3(x, y, z);
}

function toColor(hex) {
  return BABYLON.Color3.FromHexString(hex);
}

// Turns a square of the board, such as { x: 0, y: 15 }, into a place on the floor.
// Row 0 is the farthest away, so that up is always away from the player.
function toFloor({ x, y }) {
  const middle = (BOARD_SIZE - 1) / 2;

  return { x: x - middle, z: middle - y };
}

function makeScene() {
  const isSmooth = true;
  const isSharp = true; // Uses every dot of a sharp screen, also after zooming.

  engine = new BABYLON.Engine(canvas, isSmooth, { audioEngine: false }, isSharp);
  if (isPhone) {
    engine.setHardwareScalingLevel(1 / getSharpness());
  }
  scene = new BABYLON.Scene(engine);

  // Babylon.js must not listen to the mouse, or take the keyboard from the page.
  scene.detachControl();
  canvas.removeAttribute("tabindex");

  const camera = new BABYLON.TargetCamera("camera", toVector(CAMERA_PLACE), scene);

  camera.setTarget(toVector(CAMERA_LOOKS_AT));
  camera.fov = CAMERA_VIEW;

  makeLights();
  makeBoard();
  makeSnake();
  prepareScenery();

  makeFoods();

  const crumbMaterial = makeGlowingMaterial("crumb");

  crumbMeshes = Array.from({ length: CRUMB_COUNT }, () => {
    const crumb = BABYLON.MeshBuilder.CreateSphere("crumb", { diameter: 0.24, segments: 4 }, scene);

    crumb.material = crumbMaterial;
    crumb.setEnabled(false);
    return crumb;
  });
}

// Makes two of each kind of food: one that is on the board, and one that is being eaten.
function makeFoods() {
  const [stem, leaf] = [makeMaterial("stem", COLORS.stem, 0.1), makeMaterial("leaf", COLORS.leaf, 0.3)];
  const ring = makeGlowingMaterial("golden ring");

  ring.emissiveColor = toColor(COLORS.goldenRing);
  foodMaterials = {
    apple: makeMaterial("food", COLORS.food, 0.9),
    cherries: makeMaterial("cherries", COLORS.cherries, 0.9),
    golden: makeMaterial("golden apple", COLORS.goldenApple, 1),
  };

  const make = {
    apple: (name) => makeApple(name, foodMaterials.apple, stem, leaf),
    cherries: (name) => makeCherries(name, leaf),
    golden: (name) => makeGoldenApple(name, stem, leaf, ring),
  };

  foodMeshes = {};
  for (const kind of Object.keys(FOODS)) {
    const name = kind === "apple" ? "food" : kind;

    foodMeshes[kind] = { shown: make[kind](name), eaten: make[kind](`eaten ${name}`) };
  }
}

// Two small balls that hang on green stems.
function makeCherries(name, material) {
  const cherries = new BABYLON.TransformNode(name, scene);

  for (const [x, z] of [[-0.24, 0.08], [0.24, -0.08]]) {
    const ball = makeBall(`${name} ball`, 0.5, foodMaterials.cherries);
    const stem = BABYLON.MeshBuilder.CreateTube(
      `${name} stem`,
      { path: [[x, 0.05, z], [x * 0.8, 0.35, z * 0.7], [0.05, 0.62, 0]].map(toVector), radius: 0.045, tessellation: 6 },
      scene,
    );

    ball.position.set(x, -0.14, z);
    stem.material = material;
    ball.parent = cherries;
    stem.parent = cherries;
    shadows.addShadowCaster(ball);
    shadows.addShadowCaster(stem);
  }

  const leaf = makeBall(`${name} leaf`, 0.36, material);

  leaf.scaling.set(1, 0.16, 0.5);
  leaf.position.set(0.2, 0.62, 0.03);
  leaf.rotation.z = -0.3;
  leaf.parent = cherries;

  return cherries;
}

// A bit bigger than the normal apple, with a ring of light around it.
function makeGoldenApple(name, stemMaterial, leafMaterial, ringMaterial) {
  const golden = new BABYLON.TransformNode(name, scene);
  const apple = makeApple(`${name} apple`, foodMaterials.golden, stemMaterial, leafMaterial);
  const ring = BABYLON.MeshBuilder.CreateTorus(`${name} ring`, { diameter: 1.2, thickness: 0.08, tessellation: 40 }, scene);

  apple.scaling.setAll(1.14);
  apple.position.y = 0.08;
  ring.position.y = -0.3;
  ring.material = ringMaterial;
  apple.parent = golden;
  ring.parent = golden;

  return golden;
}

// Makes an apple: a ball that is narrower below, with a dent at the top, a stem and a leaf.
function makeApple(name, material, stemMaterial, leafMaterial) {
  const apple = BABYLON.MeshBuilder.CreateSphere(name, { diameter: FOOD_WIDTH, segments: 20, updatable: true }, scene);
  const places = apple.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const normals = [];

  for (let i = 0; i < places.length; i += 3) {
    const [x, y, z] = places.slice(i, i + 3);
    const part = y / FOOD_WIDTH + 0.5; // 0 is at the bottom and 1 at the top.
    const width = 0.84 + 0.2 * smooth(part * 1.5);

    places[i] = x * width;
    places[i + 1] = y - (y > 0 ? 0.15 * Math.exp(-(x * x + z * z) / 0.02) : 0);
    places[i + 2] = z * width;
  }
  BABYLON.VertexData.ComputeNormals(places, apple.getIndices(), normals);
  apple.updateVerticesData(BABYLON.VertexBuffer.PositionKind, places);
  apple.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
  apple.material = material;

  const stem = BABYLON.MeshBuilder.CreateCylinder(`${name} stem`, { diameterBottom: 0.06, diameterTop: 0.09, height: 0.3, tessellation: 7 }, scene);
  const leaf = makeBall(`${name} leaf`, 0.3, leafMaterial);

  stem.material = stemMaterial;
  stem.position.set(0.02, 0.4, 0);
  stem.rotation.z = -0.2;
  leaf.scaling.set(1, 0.16, 0.5);
  leaf.position.set(0.19, 0.47, 0.03);
  leaf.rotation.set(0, -0.4, 0.3);
  for (const part of [stem, leaf]) {
    part.parent = apple;
  }
  for (const part of [apple, stem, leaf]) {
    shadows.addShadowCaster(part);
  }

  return apple;
}

// Makes a soft light from everywhere, and a sun that makes shadows. showLevel gives them
// their colours.
function makeLights() {
  sky = new BABYLON.HemisphericLight("sky", toVector([0, 1, 0]), scene);

  sky.specular = BABYLON.Color3.Black(); // Only the sun makes shiny spots.

  sun = new BABYLON.DirectionalLight("sun", toVector(SUN_DIRECTION), scene);

  sun.position = toVector(SUN_DIRECTION).scale(-20);
  // The shadows always cover the same area, a bit more than the board. Otherwise their
  // edges would change a little with every step.
  sun.autoUpdateExtends = false;
  sun.orthoLeft = -13;
  sun.orthoRight = 13;
  sun.orthoBottom = -13;
  sun.orthoTop = 13;
  sun.shadowMinZ = 1;
  sun.shadowMaxZ = 45;

  backLight = new BABYLON.DirectionalLight("back light", toVector(BACK_LIGHT_DIRECTION), scene);

  // The materials do this themselves while they are drawn, so it costs no extra time.
  scene.imageProcessingConfiguration.contrast = CONTRAST;
  scene.imageProcessingConfiguration.exposure = BRIGHTNESS;

  shadows = new BABYLON.ShadowGenerator(getGraphics().detail * SHADOW_DETAIL, sun);

  shadows.usePercentageCloserFiltering = true; // Soft edges.
  shadows.bias = 0.002; // Stops things throwing shadows on themselves.
  shadows.normalBias = 0.02;
}

// Shine goes from 0, for something dull, to 1.
function makeMaterial(name, color, shine) {
  const material = new BABYLON.StandardMaterial(name, scene);

  material.diffuseColor = toColor(color);
  material.specularColor = new BABYLON.Color3(shine, shine, shine);
  material.specularPower = 50;

  return material;
}

// Makes a material that glows: it has the same colour in the light and in the shadow.
function makeGlowingMaterial(name) {
  const material = new BABYLON.StandardMaterial(name, scene);

  material.disableLighting = true;

  return material;
}

function makeBall(name, width, material) {
  const ball = BABYLON.MeshBuilder.CreateSphere(name, { diameter: width, segments: 16 }, scene);

  ball.material = material;

  return ball;
}

// Makes the floor, the walls and the materials of the obstacles. showLevel gives them the
// colours of the level.
function makeBoard() {
  const size = BOARD_SIZE;
  const hasSmallCopies = true; // Far away, these look calmer than the big painting.

  floorMesh = BABYLON.MeshBuilder.CreateGround(
    "floor", { width: size, height: size, subdivisions: size * GROUND_POINTS, updatable: true }, scene,
  );
  floorTexture = new BABYLON.DynamicTexture("floor", size * DOTS_PER_SQUARE, scene, hasSmallCopies);
  glowTexture = new BABYLON.DynamicTexture("floor glow", size * GLOW_DOTS, scene, hasSmallCopies);
  floorMesh.material = makeMaterial("floor", WHITE, 0);
  floorMesh.material.diffuseTexture = floorTexture;
  floorMesh.material.emissiveTexture = glowTexture;
  floorMesh.material.useEmissiveAsIllumination = true; // Glows on dark ground too.
  floorMesh.receiveShadows = true;

  wallMaterial = makeMaterial("wall", WHITE, 0.2);
  obstacleMaterial = makeMaterial("obstacle", WHITE, 0.2);
  iceMaterial = makeMaterial("ice", WHITE, 0.7);
  iceMaterial.diffuseTexture = paintIceSide();
  iceMaterial.alpha = 0.86; // A bit see-through.
  lavaMaterial = makeGlowingMaterial("lava");
  lavaMaterial.emissiveTexture = paintLava();
  rimMaterial = makeGlowingMaterial("rim");
  glowMaterials = {};
  for (const [, , width, height] of LEVELS.flatMap(({ spread }) => spread)) {
    glowMaterials[`${width}x${height}`] ??= [["heat", paintHeat], ["cracks", paintCracks]].map(([name, paint]) => makeSpreadMaterial(name, paint, width, height));
  }
  [heatMaterial, crackMaterial] = glowMaterials["1x1"];

  const outside = BOARD_SIZE + 2 * WALL_WIDTH;
  const edge = (BOARD_SIZE + WALL_WIDTH) / 2; // From the middle of the board to a wall.

  for (const [name, x, z, width, depth] of [
    ["far wall", 0, edge, outside, WALL_WIDTH],
    ["near wall", 0, -edge, outside, WALL_WIDTH],
    ["left wall", -edge, 0, WALL_WIDTH, BOARD_SIZE],
    ["right wall", edge, 0, WALL_WIDTH, BOARD_SIZE],
  ]) {
    const height = WALL_HEIGHT + BOARD_THICKNESS;
    const wall = BABYLON.MeshBuilder.CreateBox(name, { width, depth, height }, scene);

    wall.position.set(x, WALL_HEIGHT - height / 2, z);
    wall.material = wallMaterial;
    wall.receiveShadows = true;
    shadows.addShadowCaster(wall);
  }
}

// Paints one side of an ice block: see-through blue with light edges and shiny stripes.
function paintIceSide() {
  const texture = new BABYLON.DynamicTexture("ice", 128, scene, true);
  const pen = texture.getContext();

  pen.fillStyle = "#4d9cc4";
  pen.fillRect(0, 0, 128, 128);
  drawSpot(pen, 74, 78, 70, "#2a6f9cff");
  for (const [x, width] of [[34, 11], [54, 4], [98, 7]]) {
    drawLine(pen, [[x - 26, 116], [x + 26, 12]], width, "#c4ecff70");
  }
  pen.lineWidth = 12;
  pen.strokeStyle = "#d4f3ff";
  pen.strokeRect(0, 0, 128, 128);
  texture.update();

  return texture;
}

// Paints lava with dark crust and bright streams. It has no seams when it is repeated.
function paintLava() {
  const size = 256;
  const texture = new BABYLON.DynamicTexture("lava", size, scene, true);
  const pen = texture.getContext();
  const luck = makeLuck(3);

  texture.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE; // Repeats it.
  texture.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  pen.fillStyle = LEVELS.find((item) => item.obstacle === "lava").colors.obstacle;
  pen.fillRect(0, 0, size, size);
  for (let i = 0; i < 80; i++) {
    const [x, y, width] = [luck() * size, luck() * size, 10 + 22 * luck()];
    const color = i % 2 ? "#5a2f0ed0" : "#ffcf48e0";

    // What sticks out on one side comes in again on the other side.
    for (const moveX of [-size, 0, size]) {
      for (const moveY of [-size, 0, size]) {
        drawSpot(pen, x + moveX, y + moveY, width, color);
      }
    }
  }
  texture.update();

  return texture;
}

function makeSnake() {
  const material = makeMaterial("snake", COLORS.snake, 0.35);

  bodyMesh = makeBody();
  snakeMaterials = [material, bodyMesh.material];
  makeGlow();
  headNode = new BABYLON.TransformNode("head", scene);

  const head = makeBall("skull", HEAD_WIDTH, material);

  shadows.addShadowCaster(head);
  head.scaling.set(1, 0.85, 1.1); // A bit flat and long.
  head.position.y = 0.4;
  head.parent = headNode;

  // The head looks away from the player here. drawPicture turns it. The eyes are high on
  // the head, so that they can be seen from every side.
  const eyeMaterial = makeMaterial("eye", COLORS.eye, 0.5);
  const pupilMaterial = makeMaterial("pupil", COLORS.pupil, 0.8);

  openEyes = [];
  closedEyes = [];
  for (const side of [-1, 1]) {
    const nostril = makeBall("nostril", 0.05, pupilMaterial);
    const eye = makeBall("eye", 0.34, eyeMaterial);
    const pupil = makeBall("pupil", 0.19, pupilMaterial);

    eye.position.set(side * 0.22, 0.68, 0.14);
    pupil.position.set(side * 0.23, 0.79, 0.2);
    nostril.position.set(side * 0.09, 0.52, 0.43);
    eye.parent = headNode;
    pupil.parent = headNode;
    nostril.parent = headNode;
    openEyes.push(eye, pupil);

    const lid = makeBall("eyelid", 0.36, material);
    const line = makeBall("eye line", 0.2, pupilMaterial);

    lid.position.copyFrom(eye.position);
    line.position.set(side * 0.22, 0.84, 0.17);
    line.scaling.set(1.35, 0.4, 0.4);
    lid.parent = headNode;
    line.parent = headNode;
    closedEyes.push(lid, line);
  }
  makeTongue();
}

// A thin tongue with two tips. drawFace makes it longer and shorter.
function makeTongue() {
  const material = makeMaterial("tongue", COLORS.tongue, 0.2);

  material.emissiveColor = toColor(COLORS.tongue).scale(0.4);
  tongueNode = new BABYLON.TransformNode("tongue", scene);
  tongueNode.parent = headNode;
  tongueNode.position.set(0, 0.36, 0.42);

  for (const [x, z, length, turn] of [[0, 0.14, 0.28, 0], [-0.05, 0.33, 0.16, -0.6], [0.05, 0.33, 0.16, 0.6]]) {
    const piece = BABYLON.MeshBuilder.CreateBox("tongue", { width: 0.08, height: 0.04, depth: length }, scene);

    piece.position.set(x, 0, z);
    piece.rotation.y = turn;
    piece.material = material;
    piece.parent = tongueNode;
  }
  tongueNode.setEnabled(false);
}

// Paints the scales of the snake: rows of round tiles, each a bit darker at its edge. It has
// no seams when it is repeated. It is as long as one square, with one darker band.
function paintScales(lightHex, darkHex) {
  const size = 256;
  const step = size / 4;
  const texture = new BABYLON.DynamicTexture("scales", size, scene, true);
  const pen = texture.getContext();

  texture.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  texture.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  texture.anisotropicFilteringLevel = 8; // Stays sharp on the sides of the body.
  // Otherwise the graphics card gets another program as soon as the painting moves, and needs time
  // for that at the first step of a game.
  texture.optimizeUVAllocation = false;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, size, size);
  for (let row = 5; row >= -1; row--) {
    for (let column = -1; column <= 4; column++) {
      const [x, y] = [(column + (row % 2 ? 0.5 : 0)) * step, row * step];
      const fade = pen.createRadialGradient(x, y, step * 0.2, x, y, step * 0.72);

      fade.addColorStop(0, "#ffffff");
      fade.addColorStop(0.75, "#eaf2ea");
      fade.addColorStop(1, "#a4b8a4");
      pen.beginPath();
      pen.arc(x, y, step * 0.72, 0, 2 * Math.PI);
      pen.fillStyle = fade;
      pen.fill();
    }
  }

  const [light, dark] = [toColor(lightHex), toColor(darkHex)];

  pen.globalCompositeOperation = "multiply"; // Only colours the scales.
  for (let y = 0; y < size; y++) {
    const lightness = (1 + Math.cos((2 * Math.PI * (y + 0.5)) / size)) / 2;

    pen.fillStyle = BABYLON.Color3.Lerp(dark, light, lightness).toHexString();
    pen.fillRect(0, y, size, 1);
  }
  texture.update();

  return texture;
}

// The rings of the longest snake. Each jump between two portals needs some more.
function getMostRings() {
  return (BOARD_SIZE * BOARD_SIZE - 1 + MOST_JUMPS) * RINGS_PER_SQUARE + 1 + TIP_RINGS;
}

// Makes the light around the golden snake. It is like a tent over the whole snake: the middle is
// high and bright, and the sides are low and dark. A camera looks at it from above. Where parts of
// the tent cross, it only sees the highest one, so the light never adds up there. What it sees is
// then laid on the floor, but only where the sun shines, so the shadow of the snake stays dark.
function makeGlow() {
  const skin = new BABYLON.VertexData();
  const rows = ringSlots + 1;
  const canChange = true;

  // Three corners for each slot: the left side, the middle and the right side.
  skin.positions = new Float32Array(rows * 3 * 3);
  skin.uvs = Float32Array.from({ length: rows * 3 * 2 }, (_, i) => (i % 6 === 2 ? 0.98 : 0.02));
  skin.indices = getSlotTriangles(3, [[0, 1], [1, 2]]);
  glowSkin = skin;

  glowMesh = new BABYLON.Mesh("snake glow", scene);
  skin.applyToMesh(glowMesh, canChange);
  glowMesh.material = makeGlowingMaterial("snake glow");
  glowMesh.material.emissiveTexture = paintGlow();
  glowMesh.material.backFaceCulling = false;
  glowMesh.alwaysSelectAsActiveMesh = true;
  glowMesh.layerMask = ONLY_FROM_ABOVE; // The player's camera does not see the tent itself.

  const camera = new BABYLON.FreeCamera("from above", toVector([0, 10, 0]), scene);

  camera.rotation.x = Math.PI / 2;
  camera.mode = BABYLON.Camera.ORTHOGRAPHIC_CAMERA;
  camera.orthoLeft = camera.orthoBottom = -BOARD_SIZE / 2;
  camera.orthoRight = camera.orthoTop = BOARD_SIZE / 2;
  camera.minZ = 5;
  camera.maxZ = 12;
  camera.layerMask = ONLY_FROM_ABOVE;

  glowPicture = new BABYLON.RenderTargetTexture("snake light", getGraphics().detail * GLOW_DETAIL, scene, { generateMipMaps: false });
  glowPicture.activeCamera = camera;
  glowPicture.renderList = [glowMesh];
  glowPicture.clearColor = new BABYLON.Color4(0, 0, 0, 1);
  glowPicture.wrapU = BABYLON.Texture.CLAMP_ADDRESSMODE;
  glowPicture.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;

  glowFloor = floorMesh.clone("light on the floor"); // Always has the same shape as the floor.
  glowFloor.receiveShadows = true;
  glowFloor.material = makeMaterial("light on the floor", COLORS.glow, 0);
  glowFloor.material.diffuseTexture = glowPicture;
  glowFloor.material.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
  glowFloor.material.alphaMode = BABYLON.Constants.ALPHA_ADD; // Makes what is below it lighter.
  glowFloor.material.zOffset = -1; // Just above the floor.
  // Only the sun lights it up, and it does not reach into the shadow.
  sky.excludedMeshes.push(glowFloor);
  backLight.excludedMeshes.push(glowFloor);
  showGlow(false);
}

// The picture of the light is only drawn while the light is there.
function showGlow(isShown) {
  glowFloor.setEnabled(isShown);
  scene.customRenderTargets = isShown ? [glowPicture] : [];
}

// Paints how bright the light is from its edge to its middle.
function paintGlow() {
  const texture = new BABYLON.DynamicTexture("snake glow", { width: 128, height: 4 }, scene, false);
  const pen = texture.getContext();

  for (let i = 0; i < 128; i++) {
    const light = Math.round(255 * smooth(i / 100) ** 1.4);

    pen.fillStyle = `rgb(${light}, ${light}, ${light})`;
    pen.fillRect(i, 0, 1, 4);
  }
  texture.wrapU = BABYLON.Texture.CLAMP_ADDRESSMODE;
  texture.update();

  return texture;
}

// Makes the tube for the body once, long enough for the longest snake. After that,
// drawBody only moves its corners.
function makeBody() {
  const skin = new BABYLON.VertexData();
  const corners = [...RING_SHAPE.keys()];

  // A whole number of squares, so that the scales fit where the slots go round. The light needs
  // some more at both ends.
  ringSlots = Math.ceil((getMostRings() + 2 * CAP_ROWS + 1) / RINGS_PER_SQUARE) * RINGS_PER_SQUARE;
  bodyPaintings = {
    green: paintScales(COLORS.snake, COLORS.snakeBand),
    gold: paintScales(COLORS.gold, COLORS.goldBand),
  };
  // One slot more: see getCopies.
  skin.positions = new Float32Array((ringSlots + 1) * RING_CORNERS * 3);
  skin.normals = new Float32Array((ringSlots + 1) * RING_CORNERS * 3);
  // Which part of the painting of the scales is on each corner.
  skin.uvs = Float32Array.from({ length: (ringSlots + 1) * RING_CORNERS * 2 }, (_, i) =>
    i % 2 === 0 ? (i % (RING_CORNERS * 2)) / RING_CORNERS : 0,
  );
  skin.indices = getSlotTriangles(RING_CORNERS, corners.map((corner) => [corner, (corner + 1) % RING_CORNERS]));

  const mesh = new BABYLON.Mesh("body", scene);
  const canChange = true;

  bodySkin = skin;
  skin.applyToMesh(mesh, canChange);
  mesh.material = makeMaterial("body", WHITE, 0.35); // The painting has the colours.
  mesh.material.diffuseTexture = bodyPaintings.green;
  mesh.receiveShadows = true;
  mesh.alwaysSelectAsActiveMesh = true; // It is always somewhere in the picture.
  shadows.addShadowCaster(mesh);

  return mesh;
}

// ---- Levels ----

// Changes the picture to the level that script.js has chosen. The floor gets a new shape
// and painting, and the lights and walls get other colours. The obstacles and the scenery
// are removed and made again.
function showLevel() {
  const { background, wall, obstacle, rim } = level.colors;
  const { light } = level;

  scene.clearColor = toColor(background).toColor4();
  wallMaterial.diffuseColor = toColor(wall);
  sun.diffuse = toColor(light.sun);
  sun.specular = sun.diffuse;
  sun.intensity = light.sunPower;
  sky.diffuse = toColor(light.sky);
  sky.groundColor = toColor(light.shade);
  sky.intensity = light.skyPower;
  backLight.diffuse = toColor(light.back);
  backLight.specular = backLight.diffuse.scale(0.6);
  backLight.intensity = light.backPower;
  for (const material of Object.values(foodMaterials)) {
    material.emissiveColor = material.diffuseColor.scale(light.shine);
  }
  colorSnake();

  shapeGround(floorMesh);
  paintGround(floorTexture, glowTexture);
  glowTexture.level = 1;
  // Only ice is shiny.
  floorMesh.material.specularColor = toColor(level.id === "ice" ? "#070a0c" : "#000000");

  for (const mesh of obstacleMeshes) {
    shadows.removeShadowCaster(mesh);
    mesh.dispose();
  }

  if (level.obstacle === "lava") {
    rimMaterial.emissiveColor = toColor(rim);
  } else if (level.obstacle === "rock") {
    obstacleMaterial.diffuseColor = toColor(obstacle);
  }

  obstacleMeshes = level.obstacle === "lava" ? [] : level.blocks.flatMap(makeObstacle);
  makePortals();
  makeLava();
  makeScenery();

  // The graphics card needs a moment to get ready. Until then, some things are missing
  // from the picture, so draw it again as soon as everything is there.
  scene.whenReadyAsync().then(() => {
    rehearsePicture();
    drawPicture();
    // Not if the snake moves already: a real speed-up may be on the screen.
    if (direction === null || (isPaused && isReopened)) {
      rehearseSpeedUp();
      rehearseScores();
    }
  });
}

// Draws the things once that only show later, such as a golden apple. The next drawing comes
// before anybody can see it. This way the graphics card gets ready now, and not in the game.
function rehearsePicture() {
  const foods = Object.values(foodMeshes).flatMap(({ shown, eaten }) => [shown, eaten]);

  for (const mesh of [...foods, ...crumbMeshes, ...closedEyes, ...arrowMeshes, ...glowingMeshes, tongueNode]) {
    mesh.setEnabled(true);
  }
  showGlow(true);
  scene.render();
  showGlow(glowLight > 0);
}

// Gives the snake its usual green, or gold during a boost.
function colorSnake() {
  const [headMaterial] = snakeMaterials;

  headMaterial.diffuseColor = toColor(isGolden ? COLORS.gold : COLORS.snake);
  bodyMesh.material.diffuseTexture = isGolden ? bodyPaintings.gold : bodyPaintings.green;
  for (const material of snakeMaterials) {
    // Each one shines in its own colour. The body is white here, because its painting colours its
    // shine too.
    material.emissiveColor = material.diffuseColor.scale(level.light.shine / (isGolden ? 1 : 2));
  }
}

// Makes the obstacle for one block, such as [4, 10]. Returns a list of its meshes.
function makeObstacle(block, i) {
  const makeStoneOf = { desert: makeSandstone, space: makeMoonRock }[level.id];
  const make = { rock: makeStoneOf, ice: makeIceBlock }[level.obstacle];
  const meshes = make();
  const { x, z } = getBlockMiddle(block);

  for (const mesh of meshes) {
    mesh.position.x += x;
    mesh.position.y += getHeight(x, z);
    mesh.position.z += z;
    // Quarter turns make the obstacles look a bit different from each other.
    mesh.rotate(BABYLON.Axis.Y, (i * Math.PI) / 2);
  }

  return meshes;
}

// Makes the pools, and the heat and the cracks for the patch that glows. They are removed with the
// obstacles.
function makeLava() {
  const isLava = level.obstacle === "lava";

  lavaPools = isLava ? findFlatAreas().map(makeLavaPool) : [];
  drawnLava = null;
  flowAge = null;
  glowingArea = null;
  glowingMeshes = !isLava ? [] : [heatMaterial, crackMaterial].map((material) => {
    // drawSpread makes it as big as the patch.
    const mesh = BABYLON.MeshBuilder.CreateGround("glowing patch", { width: 1, height: 1 }, scene);

    mesh.material = material;
    mesh.setEnabled(false);

    return mesh;
  });
  obstacleMeshes.push(...lavaPools.flatMap(({ rim, lava }) => [rim, lava]), ...glowingMeshes);
}

// Paints what lies on a glowing patch of so many squares: cracks from its middle to its edges, or a
// soft light.
function makeSpreadMaterial(name, paint, width, height) {
  const size = 128; // For each square.
  const texture = new BABYLON.DynamicTexture(name, { width: width * size, height: height * size }, scene, true);
  const pen = texture.getContext();
  const material = makeGlowingMaterial(name);

  pen.setTransform(size, 0, 0, size, 0, 0); // 1 is a square.
  pen.clearRect(0, 0, width, height);
  paint(pen, width, height);
  texture.hasAlpha = true;
  texture.update();
  material.emissiveTexture = texture;
  material.opacityTexture = texture;

  return material;
}

function paintCracks(pen, width, height) {
  const luck = makeLuck(5);
  const pieces = 3 * Math.max(width, height);
  const cracks = Array.from({ length: 7 }, (_, i) => makeCrack(luck, width / 2, height / 2, (i / 7) * 2 * Math.PI, pieces));

  pen.lineJoin = "round";
  cracks.forEach((crack) => drawLine(pen, crack, 0.11, "#240700"));
  cracks.forEach((crack) => drawLine(pen, crack, 0.055, "#ffc04a"));
  // One edge around all of it shows exactly which squares they are.
  pen.lineWidth = 0.09;
  pen.strokeStyle = "#ff9a2a";
  pen.strokeRect(0.045, 0.045, width - 0.09, height - 0.09);
}

function paintHeat(pen, width, height) {
  pen.fillStyle = "#ff7a14";
  pen.fillRect(0, 0, width, height);
  drawSpot(pen, width / 2, height / 2, 0.6 * Math.max(width, height), "#ffc850ff");
}

// Makes the portals of this level: a light plate with a rim, and a disc with a swirl that turns
// on it. Also the arrows, three for one way out. They are removed together with the obstacles.
function makePortals() {
  // The meshes are gone already, but not what they looked like.
  for (const { swirl, rim, texture } of portalParts) {
    [texture, swirl.material, rim.material].forEach((item) => item.dispose());
  }
  arrowMeshes.forEach((arrow) => arrow.material.dispose());
  portalParts = level.portals.map((portal) => {
    const { x, z } = getBlockMiddle(portal);
    const rim = makeLump("portal rim", 14, OBSTACLE_WIDTH + 0.04, 0.05, 0);
    const swirl = BABYLON.MeshBuilder.CreateDisc("portal swirl", { radius: 0.88, tessellation: 40 }, scene);
    const texture = paintSwirl();

    rim.position.set(x, getHeight(x, z), z);
    rim.material = makeGlowingMaterial("portal rim");
    swirl.rotation.x = Math.PI / 2; // Lies flat, and looks up.
    swirl.position.set(x, getHeight(x, z) + 0.07, z);
    swirl.material = makeGlowingMaterial("portal swirl");
    swirl.material.emissiveTexture = texture;
    obstacleMeshes.push(rim, swirl);

    return { swirl, rim, texture };
  });
  arrowMeshes = level.portals.length === 0 ? [] : Array.from({ length: FREE_AFTER_PORTAL }, makeArrow);
  obstacleMeshes.push(...arrowMeshes);
}

// Paints the arms of a spiral.
function paintSwirl() {
  const size = 256;
  const texture = new BABYLON.DynamicTexture("portal swirl", size, scene, true);
  const pen = texture.getContext();

  pen.fillStyle = "#0f6470";
  pen.fillRect(0, 0, size, size);
  for (let arm = 0; arm < 4; arm++) {
    for (const [width, color] of [[26, "#20aab0"], [11, level.colors.portal]]) {
      const line = Array.from({ length: 40 }, (_, i) => {
        const angle = (arm / 4) * 2 * Math.PI + i * 0.09;

        return [size / 2 + Math.cos(angle) * i * 3.3, size / 2 + Math.sin(angle) * i * 3.3];
      });

      drawLine(pen, line, width, color);
    }
  }
  drawSpot(pen, size / 2, size / 2, 46, "#e8fffbff");
  texture.update();

  return texture;
}

// An arrow that lies flat and points away from the player. drawPortals turns it.
function makeArrow() {
  const arrow = new BABYLON.Mesh("arrow", scene);
  const skin = new BABYLON.VertexData();

  // Two slanted bars that meet at the tip.
  skin.positions = [0, 0, 0.32, 0.36, 0, -0.06, 0.36, 0, -0.3, 0, 0, 0.08, -0.36, 0, -0.3, -0.36, 0, -0.06];
  skin.indices = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5];
  skin.applyToMesh(arrow);
  arrow.material = makeGlowingMaterial("arrow");
  arrow.material.emissiveColor = toColor("#d8fff6");
  arrow.material.backFaceCulling = false;
  arrow.setEnabled(false);

  return arrow;
}

// Returns the place on the floor of the middle of a block, such as [4, 10].
function getBlockMiddle([x, y]) {
  const middle = (BLOCK_SIZE - 1) / 2; // From the first square to the middle of the block.

  return toFloor({ x: x + middle, y: y + middle });
}

// Round sandstone with layers of lighter and darker sand.
function makeSandstone() {
  const rock = makeLump("rock", 16, BLOCK_SIZE, OBSTACLE_HEIGHT, 0.07);
  const [light, dark] = [toColor("#ffffff"), toColor("#bf9c86")];

  paintCorners(rock, (x, y, z) => {
    const layer = Math.sin(y * 34 + 0.9 * Math.sin(2 * x) + 0.7 * Math.sin(3 * z));

    return BABYLON.Color3.Lerp(dark, light, 0.5 + 0.5 * layer);
  });

  rock.createNormals(true); // Works out the light for the new shape.

  return [finishSolid(rock, obstacleMaterial)];
}

// A grey rock with sharp sides, and glowing crystals on it.
function makeMoonRock() {
  // Few, large sides make it look like stone.
  const rock = makeLump("rock", 5, BLOCK_SIZE, OBSTACLE_HEIGHT * 0.9, 0.07);
  const crystals = [[0.35, 0.3, 0.36], [0.05, 0.5, 0.26], [-0.5, -0.35, 0.3], [0.62, -0.1, 0.2]].map(
    ([x, z, width], i) => makeCone([x, 0.3, z], i % 2 ? "#a58cff" : "#58dcec", width, 0.04, 0.3 + width / 3, 5, i),
  );

  rock.convertToFlatShadedMesh(); // Every side is flat and has a sharp edge.

  return [finishSolid(rock, obstacleMaterial), joinPieces(crystals, glowMaterial)];
}

// An ice block is a bit smaller at the top. It goes into the ground a little.
function makeIceBlock() {
  const depth = 0.15;
  const height = OBSTACLE_HEIGHT + depth;
  const ice = BABYLON.MeshBuilder.CreateBox("ice", { width: OBSTACLE_WIDTH, depth: OBSTACLE_WIDTH, height, updatable: true }, scene);
  const places = ice.getVerticesData(BABYLON.VertexBuffer.PositionKind);

  for (let i = 0; i < places.length; i += 3) {
    if (places[i + 1] > 0) {
      places[i] *= 0.84;
      places[i + 2] *= 0.84;
    }
  }
  ice.updateVerticesData(BABYLON.VertexBuffer.PositionKind, places);
  ice.convertToFlatShadedMesh();
  ice.position.y = height / 2 - depth;

  return [finishSolid(ice, iceMaterial)];
}

// Makes one pool: a bright rim with the lava in it. Both are a sheet over the whole area that the pool
// can ever cover. Where there is no lava yet, the sheet is below the ground. shapeLava moves it.
function makeLavaPool(area) {
  const [left, top, width, height] = area;
  const middle = toFloor({ x: left + (width - 1) / 2, y: top + (height - 1) / 2 });
  const size = {
    width: width + 1, // Half a square more on each side.
    height: height + 1,
    subdivisionsX: (width + 1) * LAVA_POINTS,
    subdivisionsY: (height + 1) * LAVA_POINTS,
    updatable: true,
  };
  const [rim, lava] = ["rim", "lava"].map((name) => {
    const mesh = BABYLON.MeshBuilder.CreateGround(name, size, scene);

    mesh.bakeTransformIntoVertices(BABYLON.Matrix.Translation(middle.x, 0, middle.z));

    return mesh;
  });
  const points = rim.getVerticesData(BABYLON.VertexBuffer.PositionKind);

  for (let i = 0; i < points.length; i += 3) {
    points[i + 1] = getHeight(points[i], points[i + 2]);
  }
  rim.material = rimMaterial;
  showLavaOn(lava);

  // points has the ground below each point.
  return { area, patches: level.spread.filter((patch) => isTouching(patch, area)), rim, lava, points };
}

// How much of the surroundings of a place is lava, from 0 to 1. At a straight edge it is a half. At a
// corner it is less, and that makes the corners round. This is for one direction: from start to end.
function getLavaPart(place, start, end) {
  const find = (distance) => smooth(distance / (2 * LAVA_ROUND) + 0.5);

  return find(place - start) - find(place - end);
}

// Gives a pool the shape of these areas, such as [2, 4, 2, 2]. All of them together become one smooth
// shape, without any line where two of them touch.
function shapeLava({ area: [left, top, width, height], rim, lava, points }, areas) {
  const perRow = (width + 1) * LAVA_POINTS + 1;
  const rows = (height + 1) * LAVA_POINTS + 1;
  const parts = new Float32Array(perRow * rows);

  for (const [x, y, wide, deep] of areas) {
    const across = Array.from({ length: perRow }, (_, i) => getLavaPart(left - 0.5 + i / LAVA_POINTS, x, x + wide));

    for (let row = 0; row < rows; row++) {
      const down = getLavaPart(top - 0.5 + row / LAVA_POINTS, y, y + deep);

      for (let i = 0; down > 0 && i < perRow; i++) {
        parts[row * perRow + i] += across[i] * down;
      }
    }
  }

  // The rim begins at the ground, a bit inside the edge. The lava begins at the rim, some more inside.
  // Its height is counted from the rim and not from the ground: only so, the line between them is smooth.
  const [rimFrom, lavaFrom] = [LAVA_EDGE, LAVA_EDGE + RIM_WIDTH].map((inside) => getLavaPart(inside, 0, 9));
  const getRim = (part) => Math.min(RIM_HEIGHT, (part - rimFrom) / 6);
  const getLava = (part) => getRim(part) + Math.min(LAVA_HEIGHT - RIM_HEIGHT, (part - lavaFrom) / 6);

  for (const [mesh, getUp] of [[rim, getRim], [lava, getLava]]) {
    const places = points.slice();

    for (let i = 0; i < parts.length; i++) {
      places[3 * i + 1] += getUp(parts[i]);
    }
    mesh.updateVerticesData(BABYLON.VertexBuffer.PositionKind, places, true);
  }
}

// The part of a patch that the lava has flowed into, from 0 to 1. It comes from where there is lava
// already. If that is on two opposite sides, it comes from both and meets in the middle.
function getFlowed(patch, lava, part) {
  const [x, y, width, height] = patch;
  const [wide, deep] = [width * part, height * part];
  const isLavaAt = (area) => lava.some((other) => isOverlapping(area, other));
  const above = isLavaAt([x, y - 1, width, 1]);
  const below = isLavaAt([x, y + height, width, 1]);

  if (above && below) {
    return [[x, y, width, deep / 2], [x, y + height - deep / 2, width, deep / 2]];
  }
  if (above || below) {
    return [[x, above ? y : y + height - deep, width, deep]];
  }

  return [[isLavaAt([x - 1, y, 1, height]) ? x : x + width - wide, y, wide, height]];
}

function isOverlapping([x1, y1, width1, height1], [x2, y2, width2, height2]) {
  return x1 < x2 + width2 && x2 < x1 + width1 && y1 < y2 + height2 && y2 < y1 + height1;
}

// Lays the painting of lava on a mesh, as seen from above.
function showLavaOn(mesh) {
  const places = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const spots = [];

  for (let i = 0; i < places.length; i += 3) {
    spots.push(places[i] / 4, places[i + 2] / 4);
  }
  mesh.setVerticesData(BABYLON.VertexBuffer.UVKind, spots);
  mesh.material = lavaMaterial;

  return mesh;
}

// Gives a solid obstacle its material and its shadow.
function finishSolid(mesh, material) {
  mesh.material = material;
  mesh.receiveShadows = true;
  shadows.addShadowCaster(mesh);

  return mesh;
}

// Makes a square lump with round corners, by pulling a ball into shape. The lower half is
// below the floor. More segments make it rounder. Bumps is how uneven it is, from 0 for
// smooth.
function makeLump(name, segments, width, height, bumps) {
  const lump = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 2, segments, updatable: true }, scene);
  const places = lump.getVerticesData(BABYLON.VertexBuffer.PositionKind);

  for (let i = 0; i < places.length; i += 3) {
    const [x, y, z] = places.slice(i, i + 3);
    const toSquare = (x ** 6 + y ** 6 + z ** 6) ** (-1 / 6);
    const size = toSquare * (1 - bumps * (1 + Math.sin(5 * x + 2 * y) * Math.cos(4 * z + 1)));

    places[i] = (x * size * width) / 2;
    places[i + 1] = y * size * height;
    places[i + 2] = (z * size * width) / 2;
  }

  lump.updateVerticesData(BABYLON.VertexBuffer.PositionKind, places);

  return lump;
}

// ---- Gliding ----
//
// The game jumps from square to square, once for every step. The picture follows it a
// bit later, and glides. It keeps the last squares in path, and draws the snake as a
// line along that path. All it has to know is how far the drawn head is behind path[0],
// in squares: 1 is a whole square, and 0 means that the head has arrived.

// Shows the snake at once where it is now, without gliding. For the start of a game.
function showNewSnake() {
  cancelAnimationFrame(nextFrame);
  nextFrame = null;
  lastFrameTime = null;
  path = snake.map((square) => makeStop(square));
  numberPath();
  hitFacing = null;
  pictureTime = 0;
  busyUntil = 0;
  crashStart = null;
  burstStart = null;
  drawnLava = null; // The pools of this game show at once.
  flowAge = null;
  foodInMouth = null;
  meals = [];
  glide = { end: 0, startTime: 0, time: 1, offset: 0 };
  drawnBehind = 0;
  drawnGrowth = 0;
  glowLight = 0; // The light of the game before does not stay.
  glowDrawnAt = 0;
  showGlow(false);
  drawPicture();
}

// Glides to the square where the snake is now. script.js calls this after every step, and tells
// which food the snake has just eaten, or null.
function glideToNextSquare(eaten) {
  // The head has to go one more square than before. This counts from when the step should
  // have come, so a late step does not change the speed.
  const behind = Math.min(Math.max(0, getBehind(stepStart)) + 1, MOST_BEHIND);

  if (path[0].facing !== getDirectionAngle()) {
    planTurn(direction, snake[0]); // For a key that came right before the step.
  }

  drawnBehind = Math.min(Math.max(0, drawnBehind) + 1, MOST_BEHIND);
  drawnGrowth = Math.min(drawnGrowth + 1, MOST_BEHIND);
  path.unshift(makeStop(snake[0], eaten));
  path[0].ring = path[1].ring + (path[0].through ? 2 : 1) * RINGS_PER_SQUARE;
  if (eaten) {
    meals.push({ stop: path[0], age: null, time: 0 });
  }
  // Older squares are only needed for the tail, which is also behind.
  path.length = Math.min(path.length, snake.length + MOST_BEHIND + 1);
  // The picture does what the game did SPARE_TIME ago. So the head is still moving when the next
  // step comes, and it speeds up and slows down as gently as the game. If the head is somewhere
  // else now, such as after a very late step, it gets back there little by little.
  // If no step comes any more, the tail still has to finish growing.
  const growing = path.findIndex((stop, i) => i < 2 && stop.length > path[i + 1]?.length);

  glide = { end: growing === -1 ? 0 : growing - 2, startTime: stepStart, time: getTimeToNextStep() + SPARE_TIME, offset: 0 };
  glide.offset = behind - getBehind(stepStart);
  askForFrame();
}

// Lets the snake go round the corner on its newest square, in this direction, to this square.
// The bend begins where the head is now, and at most at the edge of the square.
function planTurn({ x, y }, square) {
  const from = path[0];

  // The first step of a game comes from nowhere, so it has no bend.
  if (!from.turn && path.length > 1) {
    const isThrough = Boolean(square.through);
    const most = from.through || isThrough ? DIVE_FROM : 0.5;

    from.turn = {
      to: { x: from.x + x, z: from.z - y },
      facing: Math.atan2(x, -y),
      size: Math.min(most, Math.max(0, drawnBehind)),
      isThrough,
    };
  }
}

// The player may have pressed a key for the next step already. Then the head begins to turn at
// once, before that step comes. It does not if that would end the game: then the head stays on
// its square.
function lookAhead() {
  if (nextTurns.length > 0 && !isOver) {
    const square = getNextSquare(nextTurns[0]);

    if (!getCrash(square)) {
      planTurn(nextTurns[0], square);
    }
  }
}

// Finishes the glide, and then turns the head towards what it hit. The head itself
// stays on its last square. script.js calls this when the game is over.
function turnToHit() {
  hitFacing = getDirectionAngle();

  if (hitFacing !== path[0].facing) {
    glide.end = Math.min(glide.end, -TURN_TIME);
  }
  askForFrame(); // Also for what moves at a crash.
}

// Stops everything in the picture where it is now. script.js calls it for a pause.
function pausePicture() {
  pausedAt = performance.now();
  cancelAnimationFrame(nextFrame);
  nextFrame = null;
  lastFrameTime = null;
}

// Goes on from there, as if no time has passed.
function continuePicture() {
  glide.startTime += performance.now() - pausedAt;
  askForFrame();
}

// Which way the snake is going, as an angle. Before the start it is to the right.
function getDirectionAngle() {
  const { x, y } = direction || DIRECTIONS.ArrowRight;

  return Math.atan2(x, -y);
}

// Makes one square of the path, and remembers what the snake is like when its head gets
// there: which way it looks, how long it is, and which food was there.
function makeStop(square, hadFood = null) {
  const through = square.through && { x: square.through.x, z: -square.through.y };

  return { ...toFloor(square), facing: getDirectionAngle(), length: snake.length, hadFood, through };
}

// How far the head is behind path[0] at this time. Below 0, the head has arrived and
// only turns.
function getBehind(time) {
  const offset = glide.offset * Math.max(0, 1 - (time - glide.startTime) / glide.time);

  return Math.max(glide.end, 1 - getSquaresGone(glide.startTime, time - SPARE_TIME) + offset);
}

function askForFrame() {
  nextFrame ??= requestAnimationFrame(moveEverything);
}

// The browser runs this before it shows a new image, but only while something moves. The
// scenery moves from the first step of a game until the last movement of the snake is over.
function moveEverything(time) {
  const isPlaying = direction !== null && !isOver;

  nextFrame = null;
  drawnBehind = Math.min(drawnBehind, getBehind(time)); // Never backwards.
  drawnGrowth = Math.min(drawnGrowth, drawnBehind);
  lookAhead();

  const passed = (time - (lastFrameTime ?? time)) / 1000;
  const seconds = Math.min(MOST_SCENERY_TIME, Math.max(0, passed));

  if (isPhone) {
    measureImage(passed * 1000);
  }
  pictureTime += seconds;
  moveMeals(Math.max(0, passed));
  if (flowAge !== null) {
    flowAge += Math.max(0, passed); // The real time too.
  }
  if (hasMovingScenery()) {
    moveScenery(seconds);
  }
  if (hitFacing !== null && crashStart === null && drawnBehind <= 0) {
    crashStart = pictureTime;
    busyUntil = pictureTime + CRASH_TIME;
  }
  lastFrameTime = time;
  drawPicture();

  // After a win, the snake may not stay with its tongue out, so that is finished too.
  const isUnfinished = drawnBehind > glide.end || pictureTime < busyUntil || meals.length > 0 || flowAge !== null || (isOver && isFaceMoving) || (!isGolden && glowLight > 0);

  if (isUnfinished || (isPlaying && hasMovingScenery())) {
    askForFrame();
  } else {
    lastFrameTime = null;
  }
}

// Moves the swallowed food on. This uses the real time and not MOST_SCENERY_TIME, so a bulge is never
// late, also if the picture is slow. In a pause there are no images, so it stands still.
function moveMeals(seconds) {
  for (const meal of meals) {
    if (meal.age !== null) {
      const hasPopped = meal.age >= meal.time;

      meal.age += seconds;
      if (!hasPopped && meal.age >= meal.time && !isOver) {
        playSound("pop");
      }
    } else if (isSwallowed(meal.stop)) {
      meal.age = 0;
      meal.time = Math.min(BULGE_MOST_TIME, BULGE_TIME + BULGE_TIME_PER_SQUARE * snake.length);
    }
  }
  meals = meals.filter(({ age, time }) => age === null || age < time + POP_TIME);
}

// How much of the newest piece of the tail is thick, from 0 before the pop to 1.
function getPopped({ age, time }) {
  return age === null ? 0 : smooth((age - time) / (POP_TIME * POP_GROWS));
}

// How long the end of the tail is that is still thin, in squares: one for each food that is not at
// the tail yet, as far as the snake has grown by it. So the snake is never drawn shorter than it is.
function getThinLength() {
  return meals.reduce((length, meal) => {
    const i = path.indexOf(meal.stop);
    const grown = i === -1 ? 1 : getGrownPart(i + 1 - drawnGrowth);

    return length + grown * (1 - getPopped(meal));
  }, 0);
}

// graphics.js asks this after the end of a game.
function isFoodMoving() {
  return meals.length > 0;
}

// The path forgets its oldest squares, so a square that is not there any more is far behind the head.
function isSwallowed(stop) {
  const i = path.indexOf(stop);

  return i === -1 || drawnBehind - i <= SWALLOWED;
}

// ---- Drawing ----

// Returns the number that lies between two others. With part 0 it is the first one,
// and with part 1 the second one.
function mix(from, to, part) {
  return from + (to - from) * part;
}

function mixPlaces(from, to, part) {
  return { x: mix(from.x, to.x, part), z: mix(from.z, to.z, part) };
}

// Finds a place on the path. 0 is path[0], and 1.5 is halfway between path[1] and
// path[2]. The path has round bends where the snake turns.
function getPlaceOnPath(at) {
  const i = Math.round(at);
  const part = path[i];
  const next = path[i - 1];
  const goesIn = next ? next.through : part.turn?.isThrough;
  // Next to a portal, the snake goes on straight into it.
  const before = next?.through ? { x: part.x + next.through.x, z: part.z + next.through.z } : next || part.turn?.to;
  const after = part.through ? { x: part.x - part.through.x, z: part.z - part.through.z } : path[i + 1];
  const most = goesIn || part.through ? DIVE_FROM : 0.5;
  const isBend = before && after && before.x !== after.x && before.z !== after.z;
  // How far from the middle of the square the bend begins and ends. If the key came late, the
  // bend starts tight and gets rounder while the head moves away from it.
  const size = isBend ? Math.max(part.turn?.size ?? 0, Math.min(most, i - Math.max(0, drawnBehind))) : 0;

  const distance = Math.abs(at - i);

  if (distance > DIVE_FROM && (at < i ? goesIn : part.through)) {
    const dive = (distance - DIVE_FROM) / (0.5 - DIVE_FROM); // From 0 to 1.
    const sink = DIVE_DEEP * dive ** 3;

    return {
      ...mixPlaces(part, at < i ? before : after, distance + (DIVE_FAR - 0.5) * dive ** 2),
      sink, // How far below the ground it is.
      tilt: Math.min(1, 1.5 * sink) * (at < i ? 1 : -1), // The head looks down, and then up.
    };
  }
  if (distance >= size) {
    return mixPlaces(part, (at < i ? before : after) || part, distance);
  }

  // A smooth curve. It begins and ends at the same speed and in the same direction as the
  // straight parts next to it, so nothing jerks.
  const along = ((at - i) / size + 1) / 2; // From 0 to 1.

  return mixPlaces(
    mixPlaces(mixPlaces(part, before, size), part, along),
    mixPlaces(part, mixPlaces(part, after, size), along),
    along,
  );
}

// The length of the snake when its head is this far behind. For each food it grows by one square,
// little by little: from when the head comes to the food until two squares after it. The tail goes
// at half speed then. If the snake eats at every step, the tail has to stand still.
function getDrawnLength(behind) {
  const oldest = Math.max(0, Math.min(Math.floor(behind) + 3, path.length - 1));
  let length = path[oldest].length;

  for (let i = oldest - 1; i >= 0; i--) {
    length += (path[i].length - path[i + 1].length) * getGrownPart(i + 1 - behind);
  }

  return length;
}

// How much the snake has grown by one food, from 0 to 1, when the head has gone this many squares
// from the square before it. It begins gently, goes on evenly and ends gently, one square for each.
function getGrownPart(squares) {
  if (squares > 1.5) {
    return 1 - getGrownPart(3 - squares);
  }
  if (squares > 1) {
    return 0.25 + (squares - 1) / 2;
  }

  return squares > 0 ? (squares ** 3 - squares ** 4 / 2) / 2 : 0;
}

// ---- The rings of the body ----

// The rings lie still on the path. Only the first one moves with the head, and the last ones with
// the tail. So for each image, the game only has to change the rings near the head and near the
// tail, and a long snake is as fast as a short one.
//
// Every ring has a number, which gets higher along the path. A portal takes as many extra numbers
// as one square. bodyRings and the graphics card have a fixed number of slots, and use each one
// again when the snake has left it. The slots go round: after the last one comes the first one.

// Gives all squares of the path their numbers. For a path that is new.
function numberPath() {
  let ring = 0;

  for (let i = path.length - 1; i >= 0; i--) {
    ring += path[i].through ? 2 * RINGS_PER_SQUARE : RINGS_PER_SQUARE;
    path[i].ring = ring;
  }
  drawnBody = {};
}

// The number that belongs to a place on the path, also between two rings.
function getRingNumber(at) {
  const i = Math.floor(at);
  const part = at - i;

  return path[i].ring - (path[i].through && part >= 0.5 ? part + 1 : part) * RINGS_PER_SQUARE;
}

// The place on the path of a ring, looking from this square of the path on. Half of the extra
// rings of a portal are right before the jump and half right behind it, where it is the deepest.
function getPlaceOfRing(number, i) {
  while (path[i + 1] && path[i + 1].ring >= number) {
    i++;
  }

  const rings = path[i].ring - number;

  if (path[i].through && rings >= RINGS_PER_SQUARE / 2) {
    if (rings < 1.5 * RINGS_PER_SQUARE) {
      return { i, at: i + 0.5 + (rings < RINGS_PER_SQUARE ? -0.001 : 0.001) };
    }
    return { i, at: i + rings / RINGS_PER_SQUARE - 1 };
  }

  return { i, at: i + rings / RINGS_PER_SQUARE };
}

function getSlot(number) {
  return ((-number % ringSlots) + ringSlots) % ringSlots;
}

function getBodyRing(number) {
  return bodyRings[getSlot(number)];
}

// Works out these rings again: their middle, their radius and which way they look. body says where
// the snake is now: see drawBody.
function placeRings(from, to, { first, last, headAt, tailAt, thickEnd, bulges }) {
  const taper = Math.min(TAIL_LENGTH, thickEnd - headAt) || 1;
  let i = 0;

  for (let number = from; number >= to; number--) {
    const place = getPlaceOfRing(number, i);
    const at = Math.min(tailAt, Math.max(headAt, place.at));
    const { x, z, sink = 0 } = getPlaceOnPath(at);
    const thickness = Math.min(1, Math.max(0, thickEnd - at) / taper);
    const usual = mix(TAIL_WIDTH, BODY_WIDTH, thickness) / 2;
    // The tip of the tail stays as it is.
    const swell = Math.min(WIDEST / 2 - usual, Math.max(THINNEST / 2 - usual, getSwell(at, bulges) * smooth(tailAt - at)));
    const radius = usual + swell;
    const ground = getHeight(x, z) - sink;

    i = place.i;
    // The middle is one radius above the ground, so the snake lies on it.
    bodyRings[getSlot(number)] = { x, y: ground + usual + BULGE_LIFT * swell, z, ground, radius, swell, forward: null, slope: 0, flare: 0, grown: getGrownLight(at) };
  }

  // Each ring looks along the line from the ring before it to the ring after it. Slope is
  // how much the ground goes up on the way, and flare how much a bulge gets thicker.
  for (let number = from; number >= to; number--) {
    const ring = getBodyRing(number);
    // At rest, the first two rings are at the same place, and the last two too.
    const before = getBodyRing(Math.min(first, number + (number === last ? 2 : 1)));
    const after = getBodyRing(Math.max(last, number - (number === first ? 2 : 1)));
    const distance = Math.hypot(after.x - before.x, after.z - before.z);
    // Deep in a portal, many rings are at the same place. Then there is no way to look along.
    const length = distance > 0.0001 ? distance : 1;

    ring.forward = { x: (after.x - before.x) / length, z: (after.z - before.z) / length };
    ring.slope = (after.ground - before.ground) / length;
    ring.flare = (after.swell - before.swell) / length;
  }
}

// ---- The bulges ----

// Where the bulges are now on the path: at is the middle, reach how far it goes on both sides, and
// size how high it is: 1 on the way, and about twice as much in the pop. Each goes to where the thin end of the tail begins. In the pop it
// goes on into the newest piece and bounces there. Below 0, the tail is thinner than usual.
function getBulges(headAt, thickEnd) {
  const way = thickEnd - headAt;

  return meals.filter(({ age }) => age !== null).map((meal) => {
    const { age, time } = meal;
    const part = Math.min(1, age / time);
    const reach = Math.min(BULGE_MOST_REACH, Math.max(BULGE_REACH, (way / time) * BULGE_BLUR));
    const pop = Math.max(0, age - time) / POP_TIME;
    const popped = getPopped(meal);
    const bounce = 2 * Math.PI * POP_BOUNCES * pop;

    return {
      at: Math.max(headAt, headAt + part * way - 0.7 * popped), // Not at the very tip.
      reach: mix(reach, BULGE_REACH, popped),
      size: smooth(part / BULGE_FADE) * (Math.cos(bounce) + POP_SIZE * Math.sin(bounce)) * (1 - pop) ** 2,
    };
  });
}

// How much thicker the body is at this place on the path. Two bulges on the same place are not higher
// than one, so the snake never gets as wide as a square.
function getSwell(at, bulges) {
  let most = 0;
  let least = 0;

  for (const { at: middle, reach, size } of bulges) {
    const distance = Math.abs(at - middle) / reach;

    if (distance < 1) {
      const swell = (size * (1 + Math.cos(Math.PI * distance))) / 2;

      most = Math.max(most, swell);
      least = Math.min(least, swell);
    }
  }

  return (most + least) * BULGE_SIZE;
}

// The rings of each bulge, as [from, to], with two more at both ends, because a ring also looks at the
// ones next to it.
function getBulgeParts({ headAt, tailAt, bulges }) {
  return bulges.map(({ at, reach }) => [
    Math.ceil(getRingNumber(Math.max(headAt, at - reach))) + 2,
    Math.floor(getRingNumber(Math.min(tailAt, at + reach))) - 2,
  ]);
}

// Returns the same rings, from the first to the last, without any ring twice. All of them are between
// first and last.
function joinParts(parts, first, last) {
  const joined = [];
  const all = parts.map(([from, to]) => [Math.min(first, from), Math.max(last, to)]).filter(([from, to]) => from >= to);

  for (const [from, to] of all.sort((a, b) => b[0] - a[0])) {
    const before = joined.at(-1);

    if (before && from >= before[1] - 1) {
      before[1] = Math.min(before[1], to);
    } else {
      joined.push([from, to]);
    }
  }

  return joined;
}

// How wide the light is at this place on the path, from 0 to 1. Right behind the way out of a portal
// it is thin, so that it does not pop up together with the head.
function getGrownLight(at) {
  const near = Math.round(at);
  const out = [near, near + 1].find((i) => path[i]?.through);

  return out === undefined ? 1 : smooth((out + 0.5 - at - (0.5 - DIVE_FROM)) / GLOW_GROWS);
}

// Puts the extra rings at the end of the tail. They get smaller and smaller, like half a ball.
function placeTip(last) {
  const tip = getBodyRing(last);

  for (let i = 1; i <= TIP_RINGS; i++) {
    const angle = ((i / TIP_RINGS) * Math.PI) / 2;
    const distance = Math.sin(angle) * tip.radius;

    bodyRings[getSlot(last - i)] = {
      ...tip,
      x: tip.x + tip.forward.x * distance,
      y: tip.y + tip.slope * distance,
      z: tip.z + tip.forward.z * distance,
      radius: Math.cos(angle) * tip.radius,
    };
  }
}

// Moves the body to where the snake is now. If only the scenery has moved, there is nothing to do.
function drawBody() {
  // Every step and every new game makes a new path[0].
  const isStill = drawnBody.stop === path[0] && drawnBody.behind === drawnBehind && drawnBody.turn === path[0].turn;

  if (isStill && meals.length === 0 && drawnBody.bulgeParts.length === 0) {
    return;
  }

  const headAt = Math.max(0, drawnBehind);
  const tailAt = Math.min(path.length - 1, headAt + getDrawnLength(drawnGrowth) - 1);
  const thinLength = getThinLength();
  const thickEnd = Math.max(headAt, tailAt - thinLength);
  const [headNumber, tailNumber] = [getRingNumber(headAt), getRingNumber(tailAt)];
  // The first ring is exactly at the head and the last one exactly at the tail, wherever that is.
  // All others are at whole numbers.
  const body = { headAt, tailAt, thickEnd, headNumber, tailNumber, first: Math.floor(headNumber) + 1, last: Math.ceil(tailNumber) - 1, bulges: getBulges(headAt, thickEnd) };
  const { first, last } = body;
  const bulgeParts = getBulgeParts(body);
  // The rings that have changed since the last time: from the first to headEnd, from tailStart
  // to the last, and where a bulge is or was. The first time, that is all of them.
  const headEnd = drawnBody.first === undefined ? last : Math.max(last, drawnBody.first - HEAD_RINGS);
  // The thin end can go through a portal too, and that is one square more.
  const thinRings = thinLength > 0 || drawnBody.thinLength > 0 ? (Math.max(thinLength, drawnBody.thinLength ?? 0) + 1) * RINGS_PER_SQUARE : 0;
  const tailStart = Math.min(first, last + TAIL_RINGS + Math.ceil(thinRings));
  const parts = joinParts([[first, headEnd], [tailStart, last], ...bulgeParts, ...(drawnBody.bulgeParts ?? [])], first, last);

  parts.forEach(([from, to]) => placeRings(from, to, body));
  placeTip(last);
  parts.forEach(([from, to]) => drawRings(from, to === last ? last - TIP_RINGS : to, body));
  drawSlots(bodyMesh, first, last - TIP_RINGS, RING_CORNERS * 6);
  // The rings lie still, so the scales and the bands have to move along with the head.
  bodyMesh.material.diffuseTexture.vOffset = (headNumber / RINGS_PER_SQUARE) % 1;

  if (glowLight > 0) {
    drawGlow(parts, body);
  }
  drawnBody = { stop: path[0], behind: drawnBehind, turn: path[0].turn, first, bulgeParts, thinLength };
}

// Moves the corners of these rings.
function drawRings(from, to, { first, last, headNumber, tailNumber }) {
  const { positions, normals, uvs } = bodySkin; // Normals: which way the skin faces, for the light.

  for (let number = from; number >= to; number--) {
    const { x, y, z, radius, forward, slope, flare } = getBodyRing(number);
    // On a slope, the ring leans back so that it stays square to the snake.
    const upright = 1 / Math.hypot(1, slope);
    const lean = slope * upright;
    // Where a bulge gets thicker, the skin does not only look away from the middle, but also back.
    const outward = 1 / Math.hypot(1, flare);
    const back = flare * outward;
    // The first and the last rings are not at a whole number, so the scales are not either.
    const aside = number === first ? first - headNumber : number <= last ? last - tailNumber : 0;

    for (const slot of getCopies(number)) {
      let i = slot * RING_CORNERS * 3;
      let j = slot * RING_CORNERS * 2 + 1;

      for (const [sideways, up] of RING_SHAPE) {
        normals[i] = forward.z * sideways - forward.x * lean * up;
        normals[i + 1] = up * upright;
        normals[i + 2] = -forward.x * sideways - forward.z * lean * up;
        positions[i] = x + normals[i] * radius;
        positions[i + 1] = y + normals[i + 1] * radius;
        positions[i + 2] = z + normals[i + 2] * radius;
        if (flare !== 0) {
          normals[i] = normals[i] * outward - forward.x * upright * back;
          normals[i + 1] = normals[i + 1] * outward - lean * back;
          normals[i + 2] = normals[i + 2] * outward - forward.z * upright * back;
        }
        uvs[j] = (slot + aside) / RINGS_PER_SQUARE;
        i += 3;
        j += 2;
      }
    }
  }

  sendSlots(bodyMesh, BABYLON.VertexBuffer.PositionKind, positions, from, to);
  sendSlots(bodyMesh, BABYLON.VertexBuffer.NormalKind, normals, from, to);
  sendSlots(bodyMesh, BABYLON.VertexBuffer.UVKind, uvs, from, to);
}

// The first slot is there twice: also behind the last one. So the skin and the scales go on there
// without a seam.
function getCopies(number) {
  const slot = getSlot(number);

  return slot === 0 ? [0, ringSlots] : [slot];
}

// Sends only these slots to the graphics card. numbers has the same amount for each slot.
function sendSlots(mesh, kind, numbers, from, to) {
  const size = numbers.length / (ringSlots + 1);
  const start = getSlot(from);
  const end = start + from - to; // From ringSlots on, it goes on at the start.

  if (end >= ringSlots) {
    sendPlaces(mesh, kind, numbers, start * size, (ringSlots + 1 - start) * size);
    sendPlaces(mesh, kind, numbers, 0, (end - ringSlots + 1) * size);
  } else {
    sendPlaces(mesh, kind, numbers, start * size, (end - start + 1) * size);
    if (start === 0) {
      sendPlaces(mesh, kind, numbers, ringSlots * size, size);
    }
  }
}

function sendPlaces(mesh, kind, numbers, start, count) {
  const bytes = numbers.BYTES_PER_ELEMENT;

  engine.updateDynamicVertexBuffer(mesh.getVertexBuffer(kind).getBuffer(), numbers.subarray(start, start + count), start * bytes);
}

// Shows only these slots. size is how many corners of triangles lie between two of them.
function drawSlots(mesh, from, to, size) {
  mesh.subMeshes[0].indexStart = getSlot(from) * size;
  mesh.subMeshes[0].indexCount = (from - to) * size;
}

// Returns the triangles between each slot and the next one, all twice, so that any part of the
// round can be shown in one go. corners are those of one slot, as pairs of neighbours.
function getSlotTriangles(size, pairs) {
  const indices = [];

  for (let slot = 0; slot < 2 * ringSlots; slot++) {
    const [now, next] = [(slot % ringSlots) * size, ((slot % ringSlots) + 1) * size];

    // Two triangles fill the space between two corners and the same two corners of the next slot.
    for (const [a, b] of pairs) {
      indices.push(now + a, next + a, now + b, now + b, next + a, next + b);
    }
  }

  return indices;
}

// ---- The light below the golden snake ----

// Lays the light over the rings that have changed, and round both ends of the snake.
function drawGlow(parts, { first, last }) {
  const [head, tail] = [getBodyRing(first), getBodyRing(last)];

  for (const [from, to] of parts) {
    for (let number = from; number >= to; number--) {
      putGlow(number, getBodyRing(number), 0);
    }
  }
  for (let i = 1; i <= CAP_ROWS; i++) {
    putGlow(first + i, head, (i / CAP_ROWS) * Math.PI);
    putGlow(last - i, tail, (i / CAP_ROWS) * Math.PI);
  }
  for (const [from, to] of parts) {
    sendSlots(glowMesh, BABYLON.VertexBuffer.PositionKind, glowSkin.positions, from === first ? first + CAP_ROWS : from, to === last ? last - CAP_ROWS : to);
  }
  drawSlots(glowMesh, first + CAP_ROWS, last - CAP_ROWS, 12);
}

// Puts one row of the light over this ring, turned by this angle. In a portal it gets thinner until
// it is gone, so no light lies between the two portals. Behind the way out it grows again.
function putGlow(number, { x, z, ground, radius, forward, grown }, angle) {
  const sink = getHeight(x, z) - ground; // How far the ring is below the ground.
  const reach = (radius + GLOW_REACH) * Math.max(0, 1 - 2 * Math.max(0, sink)) * grown;
  const [cos, sin] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
  const [sideX, sideZ] = [forward.z * cos + forward.x * sin, forward.z * sin - forward.x * cos];

  for (const slot of getCopies(number)) {
    glowSkin.positions.set([x - sideX, 0, z - sideZ, x, 1, z, x + sideX, 0, z + sideZ], slot * 9);
  }
}

// Turns the snake gold during a boost, and green again after it. Its light comes and goes gently. In
// the last second it gets weaker, together with the countdown.
function drawBoost() {
  const isBoosted = boostEnds !== null;

  if (isBoosted !== isGolden) {
    isGolden = isBoosted;
    colorSnake();
  }

  const left = isGolden ? Math.min(1, Math.max(0, getBoostTimeLeft() / WARNING_TIME)) : 0;
  const wanted = isGolden ? mix(GLOW_LEAST, 1, left) : 0;
  const most = Math.max(0, pictureTime - glowDrawnAt) / GLOW_TIME;
  const wasDark = glowLight === 0;

  glowDrawnAt = pictureTime;
  glowLight += Math.min(most, Math.max(-most, wanted - glowLight));
  if (wasDark !== (glowLight === 0)) {
    showGlow(glowLight > 0);
    if (wasDark) {
      drawnBody = {}; // The light has to be laid over the whole snake.
    }
  }
  glowFloor.material.alpha = glowLight;
}

// The angle of the head. It turns while it goes round the bend. In a tight bend it needs a
// bit longer.
function getDrawnFacing() {
  const i = Math.max(0, Math.round(drawnBehind)); // The square that the head is on.
  const isAtHit = hitFacing !== null && drawnBehind <= 0;
  const { facing: from, turn: bend } = path[i];
  const to = (isAtHit ? hitFacing : bend?.facing) ?? path[i - 1]?.facing ?? from;
  const size = isAtHit ? 0 : bend?.size ?? 0;
  const part = Math.min(1, Math.max(0, (i + size - drawnBehind) / Math.max(TURN_TIME, 2 * size)));
  const smoothPart = part * part * (3 - 2 * part); // Starts and stops gently.
  // The shortest way round, so never three quarters of a circle.
  const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from));

  return from + turn * smoothPart;
}

// Puts the head on the ground, and tilts it along the slope.
function drawHead() {
  const { x, z, sink = 0, tilt = 0 } = getPlaceOnPath(Math.max(0, drawnBehind));
  const facing = getDrawnFacing();
  const reach = HEAD_WIDTH / 2;
  const [stepX, stepZ] = [Math.sin(facing) * reach, Math.cos(facing) * reach];
  const slope = (getHeight(x + stepX, z + stepZ) - getHeight(x - stepX, z - stepZ)) / (2 * reach);

  headNode.position.set(x, getHeight(x, z) - sink, z);
  headNode.rotation.set(tilt - Math.atan(slope), facing, 0);
}

// Returns how far a small movement is, from 0 to 1, or null if it is not going on now.
function getPart(start, time) {
  const part = (pictureTime - start) / time;

  return part >= 0 && part < 1 ? part : null;
}

// Blinks, puts out the tongue, and shows a crash: the head is pressed flat for a moment, and
// the eyes close.
function drawFace() {
  const blink = getPart(Math.floor(pictureTime / BLINK_EVERY) * BLINK_EVERY + BLINK_EVERY - BLINK_TIME, BLINK_TIME);
  const flick = getPart(Math.floor(pictureTime / TONGUE_EVERY) * TONGUE_EVERY + TONGUE_EVERY / 2, TONGUE_TIME);
  const crash = crashStart === null ? null : getPart(crashStart, CRASH_TIME);
  const isClosed = blink !== null || crashStart !== null;

  isFaceMoving = crashStart === null && (blink !== null || flick !== null);

  // It comes out twice. After a crash it stays in.
  const tongue = flick === null || crashStart !== null ? 0 : Math.abs(Math.sin(flick * 2 * Math.PI));
  // Pressed most at the start, and then to and fro, less and less.
  const press = crash === null ? 0 : 0.28 * Math.cos(crash * 3 * Math.PI) * (1 - crash) ** 2;

  openEyes.forEach((mesh) => mesh.setEnabled(!isClosed));
  closedEyes.forEach((mesh) => mesh.setEnabled(isClosed));
  tongueNode.setEnabled(tongue > 0.05);
  tongueNode.scaling.set(1, 1, Math.max(0.05, 1.4 * tongue));
  headNode.scaling.set(1 + 0.6 * press, 1 + 0.3 * press, 1 - press);
}

// Puts food on the ground. It turns, and floats up and down a little.
function putFood(mesh, { x, z }) {
  const float = FLOAT_HEIGHT * (1 - Math.cos(2.4 * pictureTime));

  mesh.position.set(x, getHeight(x, z) + FOOD_WIDTH / 2 + float, z);
  mesh.rotation.y = 0.7 * pictureTime;
}

// Crumbs fly up from the mouth and fall down.
function drawCrumbs() {
  const part = burstStart === null ? null : getPart(burstStart, BURST_TIME);

  if (part === null) {
    burstStart = null;
  }
  crumbMeshes.forEach((crumb, i) => {
    crumb.setEnabled(part !== null);
    if (part !== null) {
      const angle = (i / CRUMB_COUNT) * 2 * Math.PI + 0.3;
      const distance = 0.35 + (0.55 + 0.35 * (i % 3)) * part;
      const [x, z] = [burstPlace.x + Math.cos(angle) * distance, burstPlace.z + Math.sin(angle) * distance];

      crumb.position.set(x, getHeight(x, z) + 0.5 + (1.3 + 0.4 * (i % 2)) * part - 2 * part * part, z);
      crumb.scaling.setAll(1 - part * part);
    }
  });
}

// Eaten food stays until the head reaches it. Then it shrinks into the mouth.
function drawEatenFood() {
  // The head may still be on its way to the food of the step before.
  const i = path.findLastIndex((stop, at) => stop.hadFood && drawnBehind - at > SWALLOWED);

  const stop = path[i] ?? null;

  for (const [kind, { eaten }] of Object.entries(foodMeshes)) {
    eaten.setEnabled(kind === stop?.hadFood);
  }
  if (foodInMouth && foodInMouth !== stop) {
    crumbMeshes[0].material.emissiveColor = toColor(CRUMB_COLORS[foodInMouth.hadFood]);
    burstPlace = foodInMouth;
    burstStart = pictureTime;
    busyUntil = Math.max(busyUntil, pictureTime + BURST_TIME);
  }
  foodInMouth = stop;

  if (i !== -1) {
    const distance = drawnBehind - i;
    const size = Math.min(1, (distance - SWALLOWED) / (REACHED - SWALLOWED));

    const { eaten } = foodMeshes[stop.hadFood];

    eaten.scaling.setAll(size);
    putFood(eaten, stop);
  }
}

// Shows the food on the board. The golden apple blinks before it goes away.
function drawFood() {
  const places = { apple: null, cherries: null, golden: goldenApple };

  places[foodKind] = food;
  if (goldenApple && !isOver) {
    const timeLeft = getTimeLeft(goldenApple.ends);
    const isGone = timeLeft <= 0 || (timeLeft < BLINK_BEFORE && Math.floor(timeLeft / HALF_BLINK) % 2 === 1);

    places.golden = isGone ? null : goldenApple;
  }

  for (const [kind, square] of Object.entries(places)) {
    const { shown } = foodMeshes[kind];

    shown.setEnabled(square !== null);
    if (square) {
      putFood(shown, toFloor(square));
    }
  }
}

// Turns the swirls. If the snake moves towards a portal, the arrows show where it will come out.
// If that way is blocked, the portal is dark.
function drawPortals() {
  if (portalParts.length === 0) {
    return;
  }

  const move = nextTurns[0] || direction;
  const ahead = move && !isOver ? getPortalAhead(move) : null;

  portalParts.forEach(({ swirl, rim, texture }, i) => {
    const light = ahead?.index === i && !ahead.isOpen ? 0.13 : 1;

    swirl.rotation.y = pictureTime * (i === 0 ? 0.9 : -0.9);
    texture.level = light;
    rim.material.emissiveColor = toColor(level.colors.portal).scale(light * 0.9);
  });
  arrowMeshes.forEach((arrow, i) => {
    arrow.setEnabled(Boolean(ahead?.isOpen));
    if (ahead?.isOpen) {
      const { x, z } = toFloor(ahead.wayOut[i]);
      const heights = [0, 0.36, -0.36].flatMap((a) => [getHeight(x + a, z), getHeight(x, z + a)]);
      // The light runs along the three arrows.
      const light = 0.72 + 0.28 * Math.cos(5 * pictureTime - 1.4 * i);

      arrow.position.set(x, Math.max(...heights) + 0.07, z);
      arrow.rotation.y = Math.atan2(move.x, -move.y);
      arrow.material.emissiveColor = toColor("#d8fff6").scale(light);
    }
  });
}

// Shows the lava that is there now. It flows into its newest patch, and that only takes a moment. For
// the rules, all of the patch is lava at once.
function drawLava() {
  if (lavaCount !== drawnLava) {
    flowAge = lavaCount === drawnLava + 1 && drawnLava !== null ? 0 : null;
  } else if (flowAge === null) {
    return;
  }

  const flowed = flowAge === null ? 1 : Math.min(1, flowAge / FLOW_TIME);
  const lava = level.spread.slice(0, lavaCount);
  const newest = lava.at(-1);

  for (const pool of lavaPools) {
    if (flowAge !== null && !pool.patches.includes(newest)) {
      continue; // Nothing has changed there.
    }

    const areas = [...level.blocks.map(([x, y]) => [x, y, BLOCK_SIZE, BLOCK_SIZE]), ...lava].filter((area) => isOverlapping(area, pool.area));

    if (flowed < 1) {
      areas.pop();
      areas.push(...getFlowed(newest, areas, smooth(flowed)));
    }
    shapeLava(pool, areas);
  }
  drawnLava = lavaCount;
  if (flowed === 1) {
    flowAge = null;
  }
}

// Shows the lava and the patch that glows. It gets brighter and brighter, and in the last second it
// flashes. During a boost and while it has to wait, it stays the same.
function drawSpread() {
  if (lavaPools.length === 0) {
    return;
  }

  drawLava();
  // The heat stays until the lava has flowed over it, also if the next patch glows already.
  const area = flowAge === null ? glowing?.area ?? null : level.spread[lavaCount - 1];

  glowingMeshes.forEach((mesh) => mesh.setEnabled(area !== null));
  if (area && area !== glowingArea) {
    const [left, top, width, height] = area;
    const { x, z } = toFloor({ x: left + (width - 1) / 2, y: top + (height - 1) / 2 });

    [heatMaterial, crackMaterial] = glowMaterials[`${width}x${height}`];
    glowingMeshes.forEach((mesh, i) => {
      mesh.material = [heatMaterial, crackMaterial][i];
      mesh.scaling.set(width - 0.02, 1, height - 0.02);
      mesh.position.set(x, getHeight(x, z) + 0.03 + 0.02 * i, z);
    });
  }
  glowingArea = area;
  if (glowing && area === glowing.area) {
    // It turns at a step, so it can be a bit late. At the end of a game its time stops.
    const left = isOver ? Math.max(SPREAD_WARNING, glowing.left) : Math.max(0, getSpreadTimeLeft());
    const heat = 1 - left / SPREAD_TIME; // From 0 to 1.
    const warned = Math.max(0, 1 - left / SPREAD_WARNING);
    const flash = 0.15 + 0.85 * Math.abs(Math.cos(Math.PI * WARNING_COUNT * warned));

    heatMaterial.alpha = (0.25 + 0.75 * heat) * flash;
    crackMaterial.alpha = 0.85 + 0.15 * heat;
  }
}

// Draws one picture of the game, with the snake as far as it has glided by now. In
// between, when nothing moves, nothing is drawn, so the graphics card can rest.
function drawPicture() {
  drawBoost();
  drawBody();
  drawHead();
  drawFace();
  drawEatenFood();
  drawCrumbs();
  drawFood();
  drawPortals();
  drawSpread();
  scene.render();
}
