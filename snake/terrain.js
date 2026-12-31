// The ground of the levels: how high it is, and what is painted on it. picture.js uses
// this file. The bumps are only for looks. The rules in script.js know nothing about them.
//
// Places on the floor are written as in picture.js: x goes to the right and z away from
// the player. 0, 0 is the middle of the board, and the walls are at 8 and -8.

const GROUND_POINTS = 4; // Points along each side of a square where the height is known.
const DOTS_PER_SQUARE = 64; // Of the painting on the floor.
const GLOW_DOTS = 32; // The same for the painting that glows.

// The ground is flat this close to a wall, and has its full bumps this far away from it.
const FLAT_AT_WALL = 1;
const FULL_FROM_WALL = 3.5;
const LEVEL_AT_BLOCK = 1.9; // The ground gets level over this distance from an obstacle.

// The craters of the last level, as [x, z, size]. The two big ones are on the squares that
// are kept free for the portals.
const CRATERS = [
  [-3, 3, 2], [3, -3, 2], [-5.9, -0.3, 1.4], [5.9, 0.3, 1.4], [0.6, 5.6, 1.4], [-0.6, -5.6, 1.4],
];

// How bumpy each level is: returns the height of a place, from 0 to about 0.6 squares.
// Waves are easy to make with sin and cos. The numbers in them say how long the waves are
// and which way they run.
const BUMPS = {
  garden: () => 0,

  // Long dunes, side by side.
  desert: (x, z) => 0.58 * ((1 + Math.sin(0.5 * x + 0.95 * z + 0.9 * Math.sin(0.45 * x + 1))) / 2) ** 1.2,

  // Low, soft snow drifts.
  ice: (x, z) => 0.4 * (0.5 + 0.27 * Math.sin(0.85 * x + 0.5 * z + 1) + 0.23 * Math.sin(0.35 * x - 0.95 * z)),

  // Uneven rock, with small bumps on big ones.
  volcano: (x, z) =>
    0.56 * (0.5 + 0.24 * Math.sin(x + 0.4 * z) + 0.18 * Math.sin(1.15 * z - 0.6 * x + 2) + 0.08 * Math.sin(2 * x + 1.7 * z)),

  // Craters: a bowl with a raised rim.
  space(x, z) {
    let height = 0.23;

    for (const [middleX, middleZ, size] of CRATERS) {
      const distance = Math.hypot(x - middleX, z - middleZ) / size; // 1 is on the rim.

      height += 0.2 * Math.exp(-(((distance - 1) / 0.45) ** 2)) - 0.23 * (1 - smooth(distance));
    }

    return Math.max(0, height);
  },
};

let heights; // The height of the ground at every point, row by row.
let flatAreas; // Where the ground is level, as [column, row, width, height].

// Goes from 0 to 1 while part goes from 0 to 1, with a gentle start and end.
function smooth(part) {
  const p = Math.min(1, Math.max(0, part));

  return p * p * (3 - 2 * p);
}

// Returns a function that gives numbers from 0 to 1 that look like luck. But they are the
// same each time, so a level always looks the same.
function makeLuck(seed) {
  let count = seed * 1000;

  // The far digits of a sine look like luck.
  return () => {
    const number = Math.sin(++count) * 43758.5453;

    return number - Math.floor(number);
  };
}

// Works out the height of one place, without the help of heights.
function findHeight(x, z) {
  const getBump = (atX, atZ) => {
    const toWall = BOARD_SIZE / 2 - Math.max(Math.abs(atX), Math.abs(atZ));

    return smooth((toWall - FLAT_AT_WALL) / (FULL_FROM_WALL - FLAT_AT_WALL)) * BUMPS[level.id](atX, atZ);
  };
  let height = getBump(x, z);

  // Every obstacle and portal is on level ground. It is lower than the bumps, so that the obstacle
  // does not hide what is behind it.
  for (const [left, top, width, depth] of flatAreas) {
    const middle = toFloor({ x: left + (width - 1) / 2, y: top + (depth - 1) / 2 });
    const distance = Math.max(Math.abs(x - middle.x) - width / 2, Math.abs(z - middle.z) - depth / 2);

    height = mix(getBump(middle.x, middle.z) * 0.4, height, smooth(distance / LEVEL_AT_BLOCK));
  }

  return height;
}

// Returns the areas of all obstacles and portals. Lava needs the room for the whole pool that it
// becomes: areas that touch each other are joined into one.
function findFlatAreas() {
  const areas = [...level.blocks, ...level.portals].map(([x, y]) => [x, y, BLOCK_SIZE, BLOCK_SIZE]);

  for (const patch of level.spread) {
    let joined = patch;

    for (let i = areas.length - 1; i >= 0; i--) {
      if (isTouching(areas[i], joined)) {
        joined = joinAreas(joined, areas.splice(i, 1)[0]);
      }
    }
    areas.push(joined);
  }

  return areas;
}

// True if they share a side, or a part of the board.
function isTouching([x1, y1, width1, height1], [x2, y2, width2, height2]) {
  const [across, down] = [Math.min(x1 + width1, x2 + width2) - Math.max(x1, x2), Math.min(y1 + height1, y2 + height2) - Math.max(y1, y2)];

  return Math.min(across, down) >= 0 && Math.max(across, down) > 0;
}

function joinAreas([x1, y1, width1, height1], [x2, y2, width2, height2]) {
  const [left, top] = [Math.min(x1, x2), Math.min(y1, y2)];

  return [left, top, Math.max(x1 + width1, x2 + width2) - left, Math.max(y1 + height1, y2 + height2) - top];
}

// Works out all heights of the level, and gives the floor its shape.
function shapeGround(floorMesh) {
  const perSide = BOARD_SIZE * GROUND_POINTS + 1;
  const places = floorMesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const normals = [];

  heights = new Float32Array(perSide * perSide);
  flatAreas = findFlatAreas();

  // The floor has a corner at each of these points, in the same order.
  for (let i = 0; i < heights.length; i++) {
    heights[i] = findHeight(places[i * 3], places[i * 3 + 2]);
    places[i * 3 + 1] = heights[i];
  }

  BABYLON.VertexData.ComputeNormals(places, floorMesh.getIndices(), normals);
  floorMesh.updateVerticesData(BABYLON.VertexBuffer.PositionKind, places);
  floorMesh.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
}

// The height of the ground at any place on the board. This is fast, because it only looks
// at the four known points around the place.
function getHeight(x, z) {
  const perSide = BOARD_SIZE * GROUND_POINTS + 1;
  const last = perSide - 1.001;
  const column = Math.min(last, Math.max(0, (x + BOARD_SIZE / 2) * GROUND_POINTS));
  const row = Math.min(last, Math.max(0, (BOARD_SIZE / 2 - z) * GROUND_POINTS));
  const left = Math.floor(column);
  const top = Math.floor(row);
  const i = top * perSide + left;
  const far = mix(heights[i], heights[i + 1], column - left);
  const near = mix(heights[i + perSide], heights[i + perSide + 1], column - left);

  return mix(far, near, row - top);
}

// ---- Painting ----
//
// The floor has two paintings on top of each other: a normal one that needs light, and one
// that glows by itself. Both are drawn with the browser's own drawing tools, the "pen".
// Here 1 is one square, and 0, 0 is the far left corner of the board.

// Paints the light and dark squares, which make far squares easy to count, and then the
// details of the level.
function paintGround(texture, glowTexture) {
  const pen = texture.getContext();
  const glowPen = glowTexture.getContext();
  const { floor, otherFloor } = level.colors;

  pen.setTransform(DOTS_PER_SQUARE, 0, 0, DOTS_PER_SQUARE, 0, 0);
  glowPen.setTransform(GLOW_DOTS, 0, 0, GLOW_DOTS, 0, 0);
  glowPen.fillStyle = "#000"; // Black does not glow.
  glowPen.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      pen.fillStyle = (x + y) % 2 === 0 ? floor : otherFloor;
      pen.fillRect(x, y, 1, 1);
    }
  }

  const paint = { garden: paintGrass, desert: paintSand, ice: paintIce, volcano: paintRock, space: paintMoon }[level.id];

  paint(pen, glowPen, makeLuck(7));
  paintWallShade(pen);
  texture.update();
  glowTexture.update();
}

// Draws a line through these points.
function drawLine(pen, points, width, color) {
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.lineWidth = width;
  pen.strokeStyle = color;
  pen.stroke();
}

// Draws a round spot with a soft edge.
function drawSpot(pen, x, y, size, color) {
  const fade = pen.createRadialGradient(x, y, 0, x, y, size);

  fade.addColorStop(0, color);
  fade.addColorStop(1, `${color.slice(0, 7)}00`); // The same colour, but clear.
  pen.fillStyle = fade;
  pen.fillRect(x - size, y - size, 2 * size, 2 * size);
}

// Draws many small dots, like grains.
function drawGrains(pen, luck, count, size, colors) {
  for (let i = 0; i < count; i++) {
    pen.fillStyle = colors[i % colors.length];
    pen.fillRect(luck() * BOARD_SIZE, luck() * BOARD_SIZE, size * (0.5 + luck()), size * (0.5 + luck()));
  }
}

// Makes the points of a crooked line that starts at x, y and goes about this way.
function makeCrack(luck, x, y, way, length) {
  const points = [[x, y]];
  let [atX, atY, angle] = [x, y, way];

  for (let i = 0; i < length; i++) {
    angle = way + (luck() - 0.5) * 1.7;
    atX += Math.cos(angle) * 0.35;
    atY += Math.sin(angle) * 0.35;
    points.push([atX, atY]);
  }

  return points;
}

// Less light gets into the corner between the floor and the walls.
function paintWallShade(pen) {
  const width = 0.9;

  for (const [x, y, endX, endY] of [[0, 0, width, 0], [0, 0, 0, width], [BOARD_SIZE, 0, BOARD_SIZE - width, 0], [0, BOARD_SIZE, 0, BOARD_SIZE - width]]) {
    const fade = pen.createLinearGradient(x, y, endX, endY);

    fade.addColorStop(0, "#00000058");
    fade.addColorStop(1, "#00000000");
    pen.fillStyle = fade;
    pen.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
  }
}

// Short grass: many small blades, some lighter and some darker.
function paintGrass(pen, glowPen, luck) {
  for (let i = 0; i < 5200; i++) {
    const [x, y, lean] = [luck() * BOARD_SIZE, luck() * BOARD_SIZE, (luck() - 0.5) * 0.12];

    drawLine(pen, [[x, y], [x + lean, y - 0.1 - 0.12 * luck()]], 0.028, ["#a6e67a1a", "#00000026", "#6fc45c22"][i % 3]);
  }
}

// Ripples, as the wind makes them: a light line with a dark one beside it.
function paintSand(pen, glowPen, luck) {
  drawGrains(pen, luck, 5000, 0.05, ["#ffdf9f14", "#00000018"]);

  for (let y = -3; y < BOARD_SIZE + 3; y += 0.21) {
    const points = [];
    const shift = luck() * 0.06;

    for (let x = 0; x <= BOARD_SIZE; x += 0.25) {
      points.push([x, y + shift + 0.35 * Math.sin(0.5 * x) + 0.09 * Math.sin(2.3 * x + y) + 0.12 * x]);
    }
    drawLine(pen, points, 0.05, "#ffd89512");
    drawLine(pen, points.map(([x, lineY]) => [x, lineY + 0.06]), 0.06, "#1a0c001c");
  }
}

// Soft snow, and smooth patches of clear ice with cracks and shiny stripes.
function paintIce(pen, glowPen, luck) {
  for (let i = 0; i < 60; i++) {
    drawSpot(pen, luck() * BOARD_SIZE, luck() * BOARD_SIZE, 0.6 + 1.2 * luck(), "#cfeaff09");
  }

  for (let i = 0; i < 11; i++) {
    const [x, y, size] = [1 + 14 * luck(), 1 + 14 * luck(), 0.8 + 0.9 * luck()];

    pen.save();
    pen.beginPath();
    for (let corner = 0; corner < 9; corner++) {
      const angle = (corner / 9) * 2 * Math.PI;
      const distance = size * (0.75 + 0.35 * luck());

      pen.lineTo(x + Math.cos(angle) * distance * 1.3, y + Math.sin(angle) * distance);
    }
    pen.closePath();
    pen.fillStyle = "#04223c18";
    pen.fill();
    pen.lineWidth = 0.04;
    pen.strokeStyle = "#d8f3ff50";
    pen.stroke();
    pen.clip(); // From here on, only inside this patch.
    for (const [shift, width] of [[-0.5, 0.12], [-0.25, 0.05], [0.5, 0.09]]) {
      drawLine(pen, [[x + shift - 1, y + 1.6], [x + shift + 1, y - 1.6]], width, "#c8ecff24");
    }
    drawLine(pen, makeCrack(luck, x - size, y, 0.3, 9), 0.03, "#e6f8ff70");
    pen.restore();
  }
  drawGrains(pen, luck, 1500, 0.035, ["#ffffff38"]);
}

// Black rock with cracks. Embers glow deep down in them. They are much darker than the
// lava, because only the lava is dangerous.
function paintRock(pen, glowPen, luck) {
  drawGrains(pen, luck, 2600, 0.16, ["#00000030", "#ffe0d00c", "#00000022"]);

  for (let i = 0; i < 15; i++) {
    const way = luck() * 2 * Math.PI;
    const crack = makeCrack(luck, 1 + 14 * luck(), 1 + 14 * luck(), way, 6 + 7 * luck());
    const side = makeCrack(luck, ...crack[3], way + 1.1, 5);

    for (const [points, width] of [[crack, 1], [side, 0.65]]) {
      drawLine(pen, points, 0.2 * width, "#080303");
      glowPen.lineJoin = "round";
      drawLine(glowPen, points, 0.34 * width, "#140703");
      drawLine(glowPen, points, 0.13 * width, "#48230c");
      drawLine(glowPen, points, 0.05 * width, "#8a4c20");
    }
  }

  // Lava lights up the ground around it.
  for (const [x, y] of level.blocks) {
    drawSpot(glowPen, x + 1, y + 1, 2.3, "#512206ff");
  }
}

// Grey dust with small craters, and faint rings around the big ones. The rings are only
// decoration, so they must not look important.
function paintMoon(pen, glowPen, luck) {
  drawGrains(pen, luck, 5000, 0.07, ["#ffffff10", "#00000030", "#b9a8ff14"]);

  for (let i = 0; i < 70; i++) {
    const [x, y, size] = [luck() * BOARD_SIZE, luck() * BOARD_SIZE, 0.08 + 0.2 * luck() ** 2];

    pen.beginPath();
    pen.arc(x, y, size, 0, 2 * Math.PI);
    pen.fillStyle = "#00000038";
    pen.fill();
    pen.lineWidth = 0.04;
    pen.strokeStyle = "#d9d0ff30";
    pen.stroke();
  }

  for (const [craterX, craterZ, size] of CRATERS) {
    const [x, y] = [craterX + BOARD_SIZE / 2, BOARD_SIZE / 2 - craterZ];

    drawSpot(pen, x, y, size * 0.95, "#05031448");
    drawSpot(glowPen, x, y, size * 0.8, "#080d28");
    for (const [width, color] of [[0.24, "#050818"], [0.09, "#0a1430"], [0.04, "#122640"]]) {
      glowPen.beginPath();
      glowPen.arc(x, y, size, 0, 2 * Math.PI);
      glowPen.lineWidth = width;
      glowPen.strokeStyle = color;
      glowPen.stroke();
    }
    // Rays that go out from the crater.
    for (let i = 0; i < 7; i++) {
      const angle = luck() * 2 * Math.PI;
      const ray = makeCrack(luck, x + Math.cos(angle) * size, y + Math.sin(angle) * size, angle, 3);

      drawLine(glowPen, ray, 0.05, "#0e1a36");
    }
  }
}
