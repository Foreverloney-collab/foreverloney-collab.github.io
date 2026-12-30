// The scenery around the board, and everything that moves in it. picture.js uses this file.
//
// All shapes are made of simple blocks, cones and balls. The camera looks down on the
// board, so the most room for scenery is on the left and on the right of it. Nothing here
// ever comes between the camera and the board. Nothing may be red and round, because
// that would look like food.

const LAND_HEIGHT = -0.5; // The land around the board is as low as the foot of the walls.
const BOARD_EDGE = 8.6; // From the middle to the outside of the walls.
const MOST_DRIFTERS = 170; // Small things that float: snowflakes, embers, sand and stars.

let sceneryMaterial; // For things in the light. Their colours are in their corners.
let glowMaterial; // The same for things that glow by themselves.
let skyMaterial; // For the clouds of light in space.
let sceneryMeshes = []; // Everything that belongs to this level only.
let movers = []; // Functions that move one thing. They get the time in seconds.
let drifterMesh; // All drifters together.
let drifters = []; // Functions that return where one drifter is at a time.
let allDrifters = []; // The same, also those that a slow phone does not show.
let coloredDrifters = null; // The drifters that have got their colours.
let drifterPlaces; // The places of their corners. Used again for each image, so nothing piles up.
let sceneryTime = 0; // How long the scenery of this level has moved, in seconds.

// Makes the things that all levels share. Runs once.
function prepareScenery() {
  sceneryMaterial = makeMaterial("scenery", WHITE, 0);
  glowMaterial = makeGlowingMaterial("glow");
  glowMaterial.emissiveColor = toColor(WHITE);
  skyMaterial = makeGlowingMaterial("clouds");
  skyMaterial.emissiveTexture = paintClouds();
  makeDrifterMesh();
}

// Removes the scenery of the last level, and makes that of the new one.
function makeScenery() {
  sceneryMeshes.forEach((mesh) => mesh.dispose());
  sceneryMeshes = [];
  movers = [];
  drifters = [];
  sceneryTime = 0;

  const make = {
    garden: makeGarden, desert: makeDesert, ice: makeSnowland, volcano: makeVolcanoes, space: makeSpace,
  }[level.id];

  make(makeLuck(11));
  allDrifters = drifters;
  chooseDrifters();
  moveScenery(0);
}

// On a slow phone, there are fewer drifters.
function chooseDrifters() {
  drifters = allDrifters.filter((_, i) => isShown(i, getGraphics().drifters));
}

function hasMovingScenery() {
  return movers.length + drifters.length > 0;
}

// Moves the scenery on by this many seconds.
function moveScenery(seconds) {
  sceneryTime += seconds;
  movers.forEach((move) => move(sceneryTime));
  drawDrifters();
}

// ---- Building ----

// Gives every corner of a mesh a colour. getColor gets the place of the corner.
function paintCorners(mesh, getColor) {
  const places = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const colors = [];

  for (let i = 0; i < places.length; i += 3) {
    const { r, g, b } = getColor(places[i], places[i + 1], places[i + 2]);

    colors.push(r, g, b, 1);
  }
  mesh.setVerticesData(BABYLON.VertexBuffer.ColorKind, colors);

  return mesh;
}

// These make one piece in one colour. The place is the middle of its foot.
function makeCone([x, y, z], color, width, topWidth, height, sides = 6, turn = 0) {
  const cone = BABYLON.MeshBuilder.CreateCylinder(
    "cone", { diameterBottom: width, diameterTop: topWidth, height, tessellation: sides }, scene,
  );

  cone.position.set(x, y + height / 2, z);
  cone.rotation.y = turn;

  return paintCorners(cone, () => toColor(color));
}

function makeStone([x, y, z], color, width, height, turn = 0) {
  const stone = makeLump("stone", 3, width, height, 0.12);

  stone.position.set(x, y, z);
  stone.rotation.y = turn;

  return paintCorners(stone, () => toColor(color));
}

function makeBush([x, y, z], color, width, turn) {
  const bush = BABYLON.MeshBuilder.CreateIcoSphere("bush", { radius: width / 2, subdivisions: 2 }, scene);

  bush.scaling.y = 0.8;
  bush.position.set(x, y + width / 5, z);
  bush.rotation.y = turn;

  return paintCorners(bush, () => toColor(color));
}

// Joins pieces to one mesh with flat sides. One mesh is drawn much faster than many.
function joinPieces(pieces, material = sceneryMaterial) {
  const canBeBig = true;
  const mesh = BABYLON.Mesh.MergeMeshes(pieces, true, canBeBig);

  mesh.convertToFlatShadedMesh();
  mesh.material = material;

  return mesh;
}

// The same, for pieces that are part of the scenery.
function addPieces(pieces) {
  const mesh = joinPieces(pieces);

  sceneryMeshes.push(mesh);

  return mesh;
}

// Makes the land around the board. getRise(x, z) says how high the land is. getLandHeight
// makes it lower near the board. shades are places with something on it, and lights are
// places with lava, both as [x, z, size].
function makeLand(color, otherColor, getRise, shades, lights = []) {
  const land = BABYLON.MeshBuilder.CreateGround(
    "land", { width: 56, height: 28, subdivisionsX: 84, subdivisionsY: 42, updatable: true }, scene,
  );
  const places = land.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const [first, second] = [toColor(color), toColor(otherColor)];

  for (let i = 0; i < places.length; i += 3) {
    places[i + 1] = getLandHeight(places[i], places[i + 2], getRise);
  }
  land.updateVerticesData(BABYLON.VertexBuffer.PositionKind, places);
  paintCorners(land, (x, y, z) => {
    const part = 0.5 + 0.3 * Math.sin(0.9 * x + 1.3 * z) + 0.2 * Math.sin(2.3 * x - 1.9 * z);
    let light = 1;

    // The shadows of the sun do not reach this far, so they are painted.
    for (const [shadeX, shadeZ, size] of shades) {
      const distance = Math.hypot(x - shadeX - 0.35 * size, z - shadeZ + 0.2 * size) / size;

      light *= 1 - 0.55 * (1 - smooth(distance));
    }

    const glow = 1 - awayFrom(x, z, lights.map(([a, b, size]) => [a, b, size / 2]));

    return BABYLON.Color3.Lerp(first, second, part).scale(light).add(new BABYLON.Color3(0.34, 0.13, 0.03).scale(glow));
  });
  land.createNormals(true); // Works out the light for the new shape.
  land.material = sceneryMaterial;
  sceneryMeshes.push(land);
}

function getLandHeight(x, z, getRise) {
  const distance = Math.max(Math.abs(x), Math.abs(z)) - BOARD_EDGE;
  const isInFront = z < -BOARD_EDGE && Math.abs(x) < BOARD_EDGE + 1;

  return LAND_HEIGHT + (isInFront ? 0 : getRise(x, z) * smooth((distance - 0.6) / 3.5));
}

function addLava(mesh) {
  sceneryMeshes.push(mesh);

  return showLavaOn(mesh);
}

// Returns 0 at these places and 1 away from them. They are written as [x, z, size].
function awayFrom(x, z, places) {
  return Math.min(1, ...places.map(([a, b, size]) => smooth(Math.hypot(x - a, z - b) / size - 1)));
}

// A place on the left or right of the board. Side is -1 or 1.
function pickPlace(luck, side, from = 10, to = 21) {
  return [side * (from + (to - from) * luck()), -9 + 18 * luck()];
}

// ---- Level 1: Garden ----

// A quiet lawn with bushes and flowers that sway in a light wind, and a few fireflies.
function makeGarden(luck) {
  const rise = (x, z) => 0.35 * Math.sin(0.4 * x + 0.5 * z) ** 2;
  const pieces = [];
  const shades = [];

  for (let i = 0; i < 24; i++) {
    const [x, z] = pickPlace(luck, i % 2 ? 1 : -1, 10.4);
    const y = getLandHeight(x, z, rise);
    const size = 0.8 + 0.9 * luck();

    shades.push([x, z, size]);
    addSwaying([x, y, z], 0.035, [
      makeBush([0, 0, 0], "#2c7038", size * 1.5, luck()),
      makeBush([0.5 * size, 0, -0.4 * size], "#3f8a45", size, luck()),
      makeBush([-0.45 * size, 0, -0.3 * size], "#256332", size * 0.9, luck()),
    ]);
  }
  // Tall flowers in small groups.
  for (let i = 0; i < 26; i++) {
    const [x, z] = pickPlace(luck, i % 2 ? 1 : -1, 9.9, 19);
    const color = ["#f4f0dc", "#f2cf52", "#92a8f4", "#cf9bea"][i % 4];
    const flowers = [];

    for (let part = 0; part < 4; part++) {
      const [moveX, moveZ, height] = [luck() - 0.5, luck() - 0.5, 0.55 + 0.5 * luck()];

      flowers.push(makeCone([moveX, 0, moveZ], "#4b9a48", 0.09, 0.05, height, 4));
      flowers.push(makeCone([moveX, height, moveZ], color, 0.16, 0.42, 0.12, 6, luck()));
      flowers.push(makeCone([moveX, height + 0.1, moveZ], "#e0a83a", 0.14, 0.1, 0.06, 5));
    }
    addSwaying([x, getLandHeight(x, z, rise), z], 0.16, flowers);
  }
  for (let i = 0; i < 90; i++) {
    const [x, z] = pickPlace(luck, i % 2 ? 1 : -1, 9.6);
    const color = ["#e6e8d0", "#dcc566", "#9fb0e6"][i % 3];

    pieces.push(makeCone([x, getLandHeight(x, z, rise), z], color, 0.2, 0.2, 0.1, 5));
  }
  makeLand("#1b4a22", "#28602c", rise, shades);
  addPieces(pieces);

  for (let i = 0; i < 36; i++) {
    const [[x, z], y, start] = [pickPlace(luck, i % 2 ? 1 : -1, 10.5, 20), 1 + 1.2 * luck(), 6 * luck()];

    drifters.push((time) => ({
      x: x + 0.9 * Math.sin(time * 0.35 + start), y: y + 0.3 * Math.sin(time * 0.6 + 2 * start), z: z + 0.7 * Math.cos(time * 0.28 + start),
      width: 0.24, height: 0.24, size: 0.75 + 0.25 * Math.sin(time * 0.9 + start), color: "#eaff9a",
    }));
  }
}

// Plants that stand at this place and lean to and fro, up to this angle. Their pieces are
// placed around 0, 0, 0.
function addSwaying(place, angle, pieces) {
  const plants = addPieces(pieces);
  const start = 0.35 * place[0] + 0.2 * place[2]; // So the wind runs over the lawn.

  plants.position.set(...place);
  movers.push((time) => plants.rotation.set(0.4 * angle * Math.sin(time * 0.8 + start), 0, angle * Math.sin(time * 1.1 + start)));
}

// ---- Level 2: Desert ----

// High dunes with pyramids, cactuses and rocks. Sand blows slowly over them.
function makeDesert(luck) {
  const pyramids = [[-15.5, 3.5, 6.5], [-12.8, -4, 3.4], [15.4, -2.5, 6], [12.6, 5.5, 3.2]];
  const flats = pyramids.map(([x, z, width]) => [x, z, width * 0.65]);
  const rise = (x, z) =>
    2.6 * awayFrom(x, z, flats) * ((1 + Math.sin(0.35 * x + 0.75 * z + Math.sin(0.4 * x))) / 2) ** 1.5;
  const pieces = [];
  const shades = [];

  for (const [x, z, width] of pyramids) {
    const layers = 6;

    shades.push([x, z, width * 0.75]);
    for (let i = 0; i < layers; i++) {
      const [bottom, top] = [i, i + 0.75].map((step) => (width * (1 - step / layers)) * Math.SQRT2);
      const height = (width * 0.55) / layers;

      pieces.push(makeCone([x, LAND_HEIGHT + i * height, z], i % 2 ? "#b98d50" : "#a57c43", bottom, top, height, 4, Math.PI / 4));
    }
  }

  const isFree = (x, z) => pyramids.every(([a, b, width]) => Math.hypot(x - a, z - b) > width * 0.8);

  for (let i = 0; i < 64; i++) {
    const [x, z] = pickPlace(luck, i % 2 ? 1 : -1, 10);
    const y = getLandHeight(x, z, rise);

    if (!isFree(x, z)) {
      continue;
    }
    shades.push([x, z, 0.9]);
    if (i % 5 < 2) {
      // A cactus: a stem with two arms.
      pieces.push(makeCone([x, y, z], "#5b6b34", 0.42, 0.34, 1.5, 7));
      pieces.push(makeCone([x - 0.4, y + 0.6, z], "#66773a", 0.28, 0.2, 0.7, 6));
      pieces.push(makeCone([x + 0.38, y + 0.4, z], "#66773a", 0.28, 0.2, 0.6, 6));
    } else {
      pieces.push(makeStone([x, y - 0.1, z], "#8a5c34", 0.6 + luck(), 0.5 + 0.4 * luck(), luck() * 3));
    }
  }
  makeLand("#6b5129", "#7f6233", rise, shades);
  addPieces(pieces);

  for (let i = 0; i < 70; i++) {
    const [start, z, y, speed] = [luck(), -9 + 18 * luck(), 1.2 + 1.2 * luck(), 0.02 + 0.02 * luck()];
    const side = i % 2 ? 1 : -1;

    drifters.push((time) => {
      const part = (start + time * speed) % 1; // From one side to the other, and again.

      return {
        x: side * 15.5 - 6 + 12 * part, y, z: z + 0.5 * Math.sin(time * 0.3 + i), width: 1.1, height: 0.06,
        size: Math.sin(part * Math.PI), color: "#e6c38a",
      };
    });
  }
}

// ---- Level 3: Ice ----

// Snow with fir trees, sharp blocks of ice and an igloo. Snowflakes fall slowly.
function makeSnowland(luck) {
  const rise = (x, z) => 1.4 * (0.5 + 0.3 * Math.sin(0.5 * x + 0.3 * z) + 0.2 * Math.sin(0.3 * x - 0.8 * z));
  const pieces = [];
  const crystals = [];
  const shades = [[-12.8, -5, 2.4]];
  const igloo = [-12.8, getLandHeight(-12.8, -5, rise) - 0.1, -5];

  pieces.push(makeStone(igloo, "#a9cbe0", 3, 1.5));
  pieces.push(makeStone([igloo[0] + 1.2, igloo[1], igloo[2] - 0.9], "#8fb4cc", 1.3, 0.9, 0.7));

  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const [x, z] = pickPlace(luck, side, 10.2);
    const y = getLandHeight(x, z, rise) - 0.1;

    if (Math.hypot(x + 12.5, z + 5.3) < 2.6) {
      continue;
    }
    if (i % 3 === 0) {
      // Three sharp crystals that lean a bit.
      for (const [shift, size] of [[0, 1], [0.6, 0.65], [-0.45, 0.5]]) {
        const crystal = makeCone([x + shift, y, z - Math.abs(shift) / 2], "#7cc4e6", 0.75 * size, 0.1, 2.3 * size, 5, luck());

        crystal.rotation.z = -0.4 * shift;
        crystals.push(crystal);
      }
      shades.push([x, z, 1.1]);
    } else {
      // A fir tree: three cones with snow on top.
      const size = 0.8 + 0.6 * luck();

      shades.push([x, z, 1.2 * size]);
      for (let part = 0; part < 3; part++) {
        const width = (1.9 - 0.5 * part) * size;
        const place = [x, y + (0.3 + 0.6 * part) * size, z];

        pieces.push(makeCone(place, "#1f4a4c", width, 0.1, 0.9 * size, 7, part));
        pieces.push(makeCone([x, place[1] + 0.4 * size, z], "#c3dcea", width * 0.62, 0.05, 0.56 * size, 7, part));
      }
    }
  }
  makeLand("#527995", "#6b93ae", rise, shades);
  addPieces(pieces);
  addPieces(crystals);

  for (let i = 0; i < 130; i++) {
    const [x, z] = pickPlace(luck, i % 2 ? 1 : -1, 9.8, 22);
    const [start, speed, width] = [luck(), 0.05 + 0.04 * luck(), 0.12 + 0.14 * luck()];

    drifters.push((time) => {
      const part = (start + time * speed) % 1;

      return {
        x: x + 0.4 * Math.sin(time * 0.5 + i), y: 6 * (1 - part), z, width, height: width,
        size: Math.min(1, 6 * Math.sin(part * Math.PI)), color: "#eef8ff",
      };
    });
  }
}

// ---- Level 4: Volcano ----

// Two volcanoes with lava that flows down, a river of lava, and embers that rise.
function makeVolcanoes(luck) {
  const getRiver = (z) => 12.2 + 1.1 * Math.sin(0.45 * z) + 0.4 * Math.sin(1.1 * z);
  const rise = (x, z) =>
    smooth(Math.abs(x - getRiver(z)) / 1.6 - 1) *
    (0.9 + 0.5 * Math.sin(1.1 * x + 0.6 * z) + 0.4 * Math.sin(1.9 * z - 0.8 * x));
  const volcanoes = [[-15, 2.2, 9, 3.8], [16.5, 6, 6, 2.6]]; // As [x, z, width, height].
  const pieces = [];
  const shades = [];
  const sources = []; // Where the embers come from, as [x, y, z, size].

  for (const [x, z, width, height] of volcanoes) {
    const top = width * 0.28;
    const topHeight = LAND_HEIGHT + height;

    shades.push([x, z, width * 0.8]);
    pieces.push(makeCone([x, LAND_HEIGHT, z], "#3d2b27", width, top * 1.25, height, 13));
    addLava(BABYLON.MeshBuilder.CreateCylinder("crater", { diameter: top, height: 0.1, tessellation: 13 }, scene))
      .position.set(x, topHeight + 0.03, z);
    sources.push([x, topHeight, z, top / 2], [x, topHeight, z, top / 2]);

    for (const way of [-1.9, -0.8, -2.9, 0.3]) {
      const points = [];

      // Down the side of the cone, with small bends.
      for (let step = 0; step <= 8; step++) {
        const distance = mix(top * 0.55, width * 0.52, step / 8);
        const angle = way + 0.13 * Math.sin(step * 1.3 + way);

        points.push(toVector([
          x + Math.cos(angle) * distance, mix(topHeight, LAND_HEIGHT, step / 8), z + Math.sin(angle) * distance,
        ]));
      }
      addLava(BABYLON.MeshBuilder.CreateTube("stream", { path: points, radius: 0.2, tessellation: 6 }, scene));
    }
  }

  // The river runs from far away to the player, on the right.
  const river = [];

  for (let z = 14; z >= -14; z -= 0.4) {
    river.push(toVector([getRiver(z), 0, z]));
  }

  const bank = BABYLON.MeshBuilder.CreateTube("bank", { path: river, radius: 1.15, tessellation: 8 }, scene);
  const lava = addLava(BABYLON.MeshBuilder.CreateTube("river", { path: river, radius: 0.75, tessellation: 8 }, scene));

  bank.scaling.y = 0.25;
  bank.position.y = LAND_HEIGHT;
  pieces.push(paintCorners(bank, () => toColor("#1a100e")));
  lava.scaling.y = 0.25;
  lava.position.y = LAND_HEIGHT + 0.12;
  river.filter((_, i) => i % 9 === 4).forEach(({ x, z }) => sources.push([x, LAND_HEIGHT, z, 0.6]));

  for (let i = 0; i < 50; i++) {
    const [x, z] = pickPlace(luck, i % 2 ? 1 : -1, 9.9);
    const isInTheWay = Math.abs(x - getRiver(z)) < 1.9 || volcanoes.some(([a, b, width]) => Math.hypot(x - a, z - b) < width * 0.45);

    if (!isInTheWay) {
      shades.push([x, z, 1]);
      pieces.push(makeCone([x, getLandHeight(x, z, rise) - 0.2, z], "#332422", 0.8 + luck(), 0.15, 0.8 + 1.3 * luck(), 5, luck()));
    }
  }
  // The lava lights up the land around it.
  const lights = [...river.filter((_, i) => i % 3 === 0).map(({ x, z }) => [x, z, 3]), ...volcanoes.map(([x, z, width]) => [x, z, width * 0.95])];

  makeLand("#1c1413", "#2c201e", rise, shades, lights);
  addPieces(pieces);

  for (let i = 0; i < 130; i++) {
    const [x, y, z, size] = sources[i % sources.length];
    const [start, speed, away] = [luck(), 0.05 + 0.04 * luck(), (luck() - 0.5) * 2 * size];

    drifters.push((time) => {
      const part = (start + time * speed) % 1;

      return {
        x: x + away + 0.35 * Math.sin(time * 0.7 + i) * part, y: y + 5 * part, z: z + away * 0.5, width: 0.26, height: 0.26,
        size: Math.sin(Math.sqrt(part) * Math.PI), color: i % 3 ? "#ff9a2e" : "#ffd070",
      };
    });
  }

  // The lava flows and slowly gets a bit brighter and darker. So do the cracks.
  movers.push((time) => {
    lavaMaterial.emissiveTexture.uOffset = (time * 0.012) % 1;
    lavaMaterial.emissiveTexture.vOffset = (time * 0.02) % 1;
    lavaMaterial.emissiveTexture.level = 0.95 + 0.05 * Math.sin(time * 0.8);
    glowTexture.level = 0.85 + 0.15 * Math.sin(time * 0.6);
  });
}

// ---- Level 5: Space ----

// Finds a place at this height that looks as if it is at x, z on the floor. So things far
// below the board can be put where they are seen.
function lookThrough(x, y, z) {
  const [cameraX, cameraY, cameraZ] = CAMERA_PLACE;
  const part = (cameraY - y) / cameraY;

  return [mix(cameraX, x, part), y, mix(cameraZ, z, part)];
}

// The board lies on a rock that floats between stars, planets and other rocks.
function makeSpace(luck) {
  const clouds = BABYLON.MeshBuilder.CreateGround("clouds", { width: 110, height: 56 }, scene);

  clouds.position.set(...lookThrough(0, -30, 0));
  clouds.material = skyMaterial;
  sceneryMeshes.push(clouds);

  // The rock under the board.
  const base = makeLump("base", 9, 20.6, 1.2, 0.05);

  base.position.y = -1.75;
  addPieces([paintCorners(base, () => toColor("#38334f"))]);

  makePlanet([-15.2, -14, 2.5], 10.5, ["#2b6f8f", "#3f9ab0", "#1d4a78", "#8fd3d6"], 0.05, 0.4);
  const ringed = makePlanet([14.6, -14, 4.4], 6.4, ["#a9824a", "#d0aa66", "#8a6440", "#e2c98c"], 0.07, -0.35);

  for (const [width, thickness, color] of [[10.4, 1.3, "#b79fdb"], [13, 0.7, "#7f6fb8"]]) {
    const ring = BABYLON.MeshBuilder.CreateTorus("ring", { diameter: width, thickness, tessellation: 64 }, scene);

    ring.scaling.y = 0.03;
    ring.position.copyFrom(ringed.position);
    ring.rotation.set(-0.25, 0, -0.35);
    ring.material = sceneryMaterial;
    paintCorners(ring, () => toColor(color));
    sceneryMeshes.push(ring);
  }

  // A small moon that slowly goes around the blue planet.
  const moon = makePlanet([-15.2, -14, 2.5], 1.7, ["#a79fc0", "#8d86a8", "#c2bbd6", "#8d86a8"], 0.1, 0);
  const middle = moon.position.clone();

  movers.push((time) => {
    moon.position.set(middle.x + 7.2 * Math.cos(time * 0.09 + 0.6), middle.y + 4, middle.z + 6.2 * Math.sin(time * 0.09 + 0.6));
  });

  // Rocks that turn and float up and down.
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const [x, z] = pickPlace(luck, side, 11, 21);
    const size = 0.6 + 1.3 * luck() ** 2;
    const rock = addPieces([makeStone([0, 0, 0], ["#6d6780", "#575070", "#7d7590"][i % 3], size * 1.4, size * 0.6)]);
    const place = lookThrough(x, -4 * luck() - 1, z);
    const [speed, start] = [0.08 + 0.12 * luck(), 6 * luck()];

    movers.push((time) => {
      rock.position.set(place[0] + 0.5 * Math.sin(time * 0.11 + start), place[1] + 0.5 * Math.sin(time * 0.25 + start), place[2]);
      rock.rotation.set(start + time * speed, start, time * speed * 0.7);
    });
  }

  // Stars drift by very slowly, far below everything.
  for (let i = 0; i < MOST_DRIFTERS; i++) {
    const [start, z, width] = [luck(), -10 + 21 * luck(), 0.12 + 0.3 * luck() ** 3];
    const color = ["#ffffff", "#bfd4ff", "#ffe9c0", "#d9c2ff"][i % 4];

    drifters.push((time) => {
      const part = (start + time * 0.0012) % 1;
      const [x, y, atZ] = lookThrough(-26 + 52 * part, -26, z);

      return { x, y, z: atZ, width: width * 2, height: width * 2, size: 0.85 + 0.15 * Math.sin(time * 0.5 + i), color };
    });
  }

  movers.push((time) => {
    glowTexture.level = 0.8 + 0.2 * Math.sin(time * 0.5);
  });
}

// Makes a ball with coloured stripes that slowly turns. Its place is where it is seen.
function makePlanet([x, y, z], width, colors, speed, tilt) {
  const planet = BABYLON.MeshBuilder.CreateSphere("planet", { diameter: width, segments: 40 }, scene);
  const shades = colors.map(toColor);

  paintCorners(planet, (cornerX, cornerY, cornerZ) => {
    const [a, b, c] = [cornerX, cornerY, cornerZ].map((part) => (2 * part) / width);
    const stripe = 5 + 4.5 * b + 0.35 * Math.sin(5 * a + 3 * c) + 0.25 * Math.sin(9 * c - 7 * b);
    const i = Math.floor(stripe);

    return BABYLON.Color3.Lerp(shades[i % 4], shades[(i + 1) % 4], smooth(stripe - i));
  });
  planet.position.set(...lookThrough(x, y, z));
  planet.material = sceneryMaterial;
  sceneryMeshes.push(planet);
  movers.push((time) => planet.rotation.set(0.5, time * speed, tilt));

  return planet;
}

// Paints soft clouds of light in space. The edges are as dark as the page.
function paintClouds() {
  const [width, height] = [1024, 512];
  const texture = new BABYLON.DynamicTexture("clouds", { width, height }, scene);
  const pen = texture.getContext();
  const luck = makeLuck(5);

  pen.fillStyle = LEVELS.at(-1).colors.background;
  pen.fillRect(0, 0, width, height);
  for (let i = 0; i < 90; i++) {
    const side = i % 2 ? 1 : -1;
    const x = width / 2 + side * (150 + 190 * luck());
    const color = (side < 0 ? ["#2a5fb02c", "#1f8f9c28", "#5a3fb02c"] : ["#7a35a82c", "#a0408c24", "#3f46b82c"])[i % 3];

    drawSpot(pen, x, height * (0.12 + 0.76 * luck()), 40 + 80 * luck(), color);
  }
  texture.update();

  return texture;
}

// ---- Drifters ----

// Makes one mesh for all drifters: a small flat card for each, which looks at the camera.
function makeDrifterMesh() {
  const skin = new BABYLON.VertexData();
  const texture = new BABYLON.DynamicTexture("soft dot", 64, scene);
  const pen = texture.getContext();
  const canChange = true;

  pen.clearRect(0, 0, 64, 64);
  drawSpot(pen, 32, 32, 32, "#ffffffff");
  texture.hasAlpha = true;
  texture.update();

  skin.positions = new Float32Array(MOST_DRIFTERS * 4 * 3);
  skin.colors = new Float32Array(MOST_DRIFTERS * 4 * 4).fill(1);
  skin.uvs = [];
  skin.indices = [];
  for (let i = 0; i < MOST_DRIFTERS; i++) {
    const corner = i * 4;

    skin.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    skin.indices.push(corner, corner + 1, corner + 2, corner, corner + 2, corner + 3);
  }

  drifterMesh = new BABYLON.Mesh("drifters", scene);
  skin.applyToMesh(drifterMesh, canChange);
  drifterMesh.material = makeGlowingMaterial("drifters");
  drifterMesh.material.emissiveColor = toColor(WHITE);
  drifterMesh.material.opacityTexture = texture;
  drifterMesh.material.backFaceCulling = false;
  drifterMesh.alwaysSelectAsActiveMesh = true;
}

// Puts every drifter where it is now. A level without drifters shows none.
function drawDrifters() {
  drifterMesh.setEnabled(drifters.length > 0);

  if (drifters.length === 0) {
    return;
  }

  if (coloredDrifters !== drifters) {
    colorDrifters();
  }

  const up = scene.activeCamera.getDirection(BABYLON.Axis.Y); // Up on the screen.

  for (let i = 0; i < drifters.length; i++) {
    const { x, y, z, width, height, size } = drifters[i](sceneryTime);
    const [w, h] = [(width * size) / 2, (height * size) / 2];

    // Its corners: left and right below, and then right and left above.
    for (let corner = 0; corner < 4; corner++) {
      const at = (i * 4 + corner) * 3;
      const side = corner === 1 || corner === 2 ? w : -w;
      const end = corner > 1 ? h : -h;

      drifterPlaces[at] = x + side;
      drifterPlaces[at + 1] = y + end * up.y;
      drifterPlaces[at + 2] = z + end * up.z;
    }
  }
  drifterMesh.updateVerticesData(BABYLON.VertexBuffer.PositionKind, drifterPlaces);
}

// Gives the drifters of a new level their colours, which never change. The places of the level
// before are forgotten, because it may have had more drifters.
function colorDrifters() {
  const colors = new Float32Array(MOST_DRIFTERS * 4 * 4);

  drifters.forEach((getDrifter, i) => {
    const color = [...toColor(getDrifter(sceneryTime).color).asArray(), 1];

    for (let corner = 0; corner < 4; corner++) {
      colors.set(color, (i * 4 + corner) * 4);
    }
  });
  drifterMesh.updateVerticesData(BABYLON.VertexBuffer.ColorKind, colors);
  drifterPlaces = new Float32Array(MOST_DRIFTERS * 4 * 3);
  coloredDrifters = drifters;
}
