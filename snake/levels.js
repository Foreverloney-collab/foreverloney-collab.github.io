// The levels, from the first to the last. This file has only data: script.js has the
// rules, and picture.js draws the levels.
//
// For each level:
//   id          a short name that never changes
//   name        the name on the button and in messages
//   storageKey  where the browser saves the best score. If you change it, the saved
//               best score is lost.
//   nextScore   the best score that opens the next level
//   speedUps    how many foods the snake has eaten when it gets faster, twice in each level.
//               script.js has the speeds.
//   obstacle    what the blocks are: "rock", "ice" or "lava". null if there are none.
//   blocks      the obstacles. Each one covers 2 by 2 squares, and is written as the
//               [column, row] of its top left square. [0, 0] is the top left of the board.
//   portals     two places of 2 by 2 squares, written like the blocks, or none. Keep 4 free squares
//               behind every side of them, so that the snake never comes out in front of a wall.
//   spread      the patches that turn into lava during a game, in this order, until the pools have
//               joined. Each is [column, row, width, height] and touches lava that is there already.
//               One after every few foods: see SPREAD_EVERY in script.js. Every way that is left must
//               stay 2 squares wide after each patch. The last gap between two pools closes at once,
//               so that there is never a passage of 1 square. If you change the patches, make
//               SPREAD_VERSION in save.js higher.
//   colors      background is around the board, also on the page. The floor has squares of
//               two colours, and terrain.js paints details on them. Keep the background
//               and the floor dark, so that the text, the green snake and the red food
//               stand out. Ice blocks have no colour here: picture.js paints them.
//   light       the sun and the light from the sky: their colours and how strong they are.
//               Together they should not be much more than 1, or the colours change and
//               bumps look flat: count the sun for 0.86, the sky for 1 and back for 0.39.
//               shade is the colour of light that comes from below. back is a weak light from
//               behind the board, which gives everything a bright edge. shine is how much the
//               food and the snake light up by themselves, where the light is weaker.
//
// terrain.js has the bumps and the painting of each level, and scenery.js what is around
// the board and what moves. effects.js has the screen effect for the speed-ups. They find a
// level by its id.
//
// Keep [8, 8] and the squares around it free, because the snake starts there. The tests
// check this, and also that no free square is closed in.

const LEVELS = [
  {
    id: "garden",
    name: "Garden",
    storageKey: "snake-3d-best-score", // From before there were levels.
    nextScore: 35,
    speedUps: [7, 14],
    obstacle: null,
    blocks: [],
    portals: [],
    spread: [],
    colors: {
      background: "#0a0f0a", // The same as in style.css.
      floor: "#164020",
      otherFloor: "#1f502c",
      wall: "#2f8a4c",
    },
    light: { sun: "#fff0cc", sunPower: 0.68, sky: "#dcf4ff", skyPower: 0.34, shade: "#34503c", back: "#a8d8ff", backPower: 0.22, shine: 0.3 },
  },
  {
    id: "desert",
    name: "Desert",
    storageKey: "snake-3d-best-score-desert",
    nextScore: 50,
    speedUps: [10, 20],
    obstacle: "rock",
    blocks: [[4, 4], [10, 4], [4, 10], [10, 10]],
    portals: [],
    spread: [],
    colors: {
      background: "#1a1108",
      floor: "#42311b",
      otherFloor: "#5a4526",
      wall: "#b8864a",
      obstacle: "#dba374",
    },
    light: { sun: "#ffe6bc", sunPower: 0.76, sky: "#ffe4c4", skyPower: 0.34, shade: "#4d3a28", back: "#ff9a50", backPower: 0.22, shine: 0.25 },
  },
  {
    id: "ice",
    name: "Ice",
    storageKey: "snake-3d-best-score-ice",
    nextScore: 70,
    speedUps: [14, 27],
    obstacle: "ice",
    blocks: [[2, 2], [12, 2], [2, 12], [12, 12], [4, 6], [10, 6]],
    portals: [],
    spread: [],
    colors: {
      background: "#08131d",
      floor: "#103048",
      otherFloor: "#1b425d",
      wall: "#a3bac8",
    },
    light: { sun: "#e2f1ff", sunPower: 0.74, sky: "#c4deff", skyPower: 0.38, shade: "#2c4660", back: "#a8b8ff", backPower: 0.2, shine: 0.4 },
  },
  {
    id: "volcano",
    name: "Volcano",
    storageKey: "snake-3d-best-score-volcano",
    nextScore: 85,
    speedUps: [17, 34],
    obstacle: "lava",
    blocks: [[2, 4], [12, 4], [2, 10], [12, 10]],
    portals: [],
    spread: [
      [3, 6, 1, 1], [12, 9, 1, 1], [12, 6, 1, 1], [3, 9, 1, 1], [2, 6, 1, 1], [13, 9, 1, 1], [13, 6, 1, 1], [2, 9, 1, 1],
      [2, 7, 2, 2], [12, 7, 2, 2], // Here the pools join.
      [4, 7, 1, 2], [11, 7, 1, 2],
    ],
    colors: {
      background: "#150706",
      floor: "#262020",
      otherFloor: "#3d3331",
      wall: "#6b4238",
      obstacle: "#f58c14",
      rim: "#ffdf66", // The bright edge of the lava.
    },
    light: { sun: "#ffe0cc", sunPower: 0.7, sky: "#ffd0c0", skyPower: 0.38, shade: "#5a2c18", back: "#ff7a30", backPower: 0.3, shine: 0.25 },
  },
  {
    id: "space",
    name: "Space",
    storageKey: "snake-3d-best-score-space",
    nextScore: null, // The last level.
    speedUps: [17, 34],
    obstacle: "rock",
    blocks: [[0, 0], [14, 0], [0, 14], [14, 14], [10, 4], [4, 10]],
    portals: [[4, 4], [10, 10]],
    spread: [],
    colors: {
      background: "#05040f",
      floor: "#171530",
      otherFloor: "#2b2850",
      wall: "#6f63b8",
      obstacle: "#747088",
      portal: "#3df0dc",
    },
    light: { sun: "#dcd4ff", sunPower: 0.76, sky: "#b4c4ff", skyPower: 0.36, shade: "#3c2c6c", back: "#8a6cff", backPower: 0.32, shine: 0.25 },
  },
];
