// The sounds of the game. They are made in code with the browser's own tools, so there are no
// sound files. script.js calls playSound, and picture.js for the pop at the tail. The button with the
// speaker turns the sound off and on again, and the browser remembers that.

const muteButton = document.querySelector("#mute");

const MUTED_KEY = "snake-3d-muted"; // Where the browser saves if the sound is off.
const LOUDNESS = 0.16; // Of everything, from 0 to 1.

// Each sound is a list of notes:
//   at      when it starts, in seconds
//   from    how high it starts, in hertz. A higher number is a higher note.
//   to      how high it ends
//   long    how long it is, in seconds
//   shape   "sine" is the softest, then "triangle", and "square" is the sharpest.
//           "noise" is a hiss, like steam
//   loud    how loud it is, from 0 to 1. Without it, it is 1.
//   vary    each time it is a bit higher or lower, by up to this part of it. Without it, never.
const SOUNDS = {
  eat: [
    { at: 0, from: 420, to: 640, long: 0.08, shape: "triangle" },
    { at: 0.07, from: 640, to: 900, long: 0.1, shape: "triangle" },
  ],
  // Two quick plips.
  eatCherries: [
    { at: 0, from: 760, to: 1080, long: 0.06, shape: "sine" },
    { at: 0.09, from: 960, to: 1360, long: 0.07, shape: "sine" },
  ],
  // Soft and short, when the food has come to the tail.
  pop: [{ at: 0, from: 260, to: 620, long: 0.075, shape: "sine", loud: 0.6, vary: 0.12 }],
  // A bright chime that goes up.
  eatGolden: [
    { at: 0, from: 784, to: 784, long: 0.14, shape: "triangle", loud: 0.8 },
    { at: 0.07, from: 988, to: 988, long: 0.14, shape: "triangle", loud: 0.8 },
    { at: 0.14, from: 1175, to: 1175, long: 0.14, shape: "triangle", loud: 0.8 },
    { at: 0.21, from: 1568, to: 1568, long: 0.45, shape: "triangle", loud: 0.8 },
  ],
  // One tick. It comes three times before the boost ends.
  warning: [{ at: 0, from: 1000, to: 700, long: 0.09, shape: "square", loud: 0.5 }],
  // A whoosh down and up again.
  portal: [
    { at: 0, from: 700, to: 180, long: 0.13, shape: "sine" },
    { at: 0.11, from: 220, to: 980, long: 0.2, shape: "sine" },
  ],
  // Deep, when the lava begins to spread.
  rumble: [
    { at: 0, from: 95, to: 60, long: 0.8, shape: "square", loud: 0.55 },
    { at: 0.15, from: 70, to: 110, long: 0.7, shape: "triangle" },
  ],
  // When a square turns into lava.
  hiss: [{ at: 0, from: 6500, to: 1800, long: 0.55, shape: "noise", loud: 0.8 }],
  bonus: [
    { at: 0, from: 659, to: 659, long: 0.12, shape: "triangle" },
    { at: 0.1, from: 1047, to: 1047, long: 0.35, shape: "triangle" },
  ],
  speedUp: [
    { at: 0, from: 300, to: 900, long: 0.4, shape: "triangle", loud: 0.8 },
    { at: 0.12, from: 450, to: 1350, long: 0.36, shape: "sine", loud: 0.6 },
  ],
  crash: [
    { at: 0, from: 190, to: 50, long: 0.35, shape: "square", loud: 0.5 },
    { at: 0.24, from: 260, to: 120, long: 0.45, shape: "triangle" },
  ],
  // Three notes that go up.
  levelOpen: [
    { at: 0.1, from: 523, to: 523, long: 0.16, shape: "triangle" },
    { at: 0.24, from: 659, to: 659, long: 0.16, shape: "triangle" },
    { at: 0.38, from: 784, to: 784, long: 0.4, shape: "triangle" },
  ],
  win: [
    { at: 0.1, from: 523, to: 523, long: 0.16, shape: "triangle" },
    { at: 0.24, from: 659, to: 659, long: 0.16, shape: "triangle" },
    { at: 0.38, from: 784, to: 784, long: 0.16, shape: "triangle" },
    { at: 0.52, from: 1047, to: 1047, long: 0.6, shape: "triangle" },
  ],
};

let isMuted = loadMuted();
let speaker = null; // The part of the browser that makes the sounds. Made when the page opens.
let volume;
let noise; // What a hiss is made of.

function loadMuted() {
  try {
    return localStorage.getItem(MUTED_KEY) === "yes";
  } catch (error) {
    return false; // The browser blocks storage. Then the sound is on each time.
  }
}

// Gets the browser ready to make sounds. That can stop the page for up to half a second, so it
// happens when the page opens and not at the first food. A game without sound is still a game,
// so problems never stop it.
function prepareSound() {
  if (isMuted || speaker) {
    return;
  }

  try {
    speaker = new AudioContext();
    volume = speaker.createGain();
    volume.gain.value = LOUDNESS;
    volume.connect(speaker.destination);
  } catch (error) {
    speaker = null;
    console.warn("Could not start the sound:", error);
    return;
  }

  try {
    // The first note of each kind takes longer. These are too soft to hear.
    for (const shape of ["sine", "triangle", "square", "noise"]) {
      playNote({ at: 0, from: 440, to: 440, long: 0.02, shape, loud: 0.001 });
    }
  } catch (error) {
    console.warn("Could not rehearse the sound:", error);
  }
}

// Browsers keep the sound off until the player has pressed a key, clicked or tapped. A phone also
// stops it for a call or another app. On an iPhone, the state is "interrupted" then.
function wakeSound() {
  if (speaker && speaker.state !== "running") {
    speaker.resume().catch(() => {});
  }
}

// Plays one of SOUNDS.
function playSound(name) {
  prepareSound();
  if (isMuted || !speaker) {
    return;
  }

  try {
    wakeSound();
    SOUNDS[name].forEach(playNote);
  } catch (error) {
    console.warn("Could not play a sound:", error);
  }
}

// Both return what starts the sound, what changes how high it is, and where it comes out.
function makeTone(shape) {
  const note = speaker.createOscillator();

  note.type = shape;

  return { note, pitch: note.frequency, end: note };
}

function makeHiss() {
  const note = speaker.createBufferSource();
  const filter = speaker.createBiquadFilter(); // Lets only a part of the noise through.

  if (!noise) {
    noise = speaker.createBuffer(1, speaker.sampleRate, speaker.sampleRate); // One second.
    noise.getChannelData(0).forEach((_, i, dots) => (dots[i] = 2 * Math.random() - 1));
  }
  note.buffer = noise;
  filter.type = "bandpass";
  note.connect(filter);

  return { note, pitch: filter.frequency, end: filter };
}

function playNote({ at, from, to, long, shape, loud = 1, vary = 0 }) {
  const start = speaker.currentTime + at;
  const height = vary === 0 ? 1 : 1 + vary * (2 * Math.random() - 1);
  const fade = speaker.createGain();
  const { note, pitch, end } = shape === "noise" ? makeHiss() : makeTone(shape);

  pitch.setValueAtTime(from * height, start);
  pitch.exponentialRampToValueAtTime(to * height, start + long);
  // It comes up and goes away softly. Otherwise there would be a click.
  fade.gain.setValueAtTime(0, start);
  fade.gain.linearRampToValueAtTime(loud, start + 0.012);
  fade.gain.exponentialRampToValueAtTime(0.001, start + long);
  end.connect(fade).connect(volume);
  note.start(start);
  note.stop(start + long);
}

function showMuted() {
  muteButton.textContent = isMuted ? "Sound off" : "Sound on";
}

muteButton.addEventListener("click", () => {
  isMuted = !isMuted;
  if (volume) {
    volume.gain.value = isMuted ? 0 : LOUDNESS; // Also stops a sound that is playing now.
  }
  showMuted();
  playSound("eat"); // Lets the player hear that the sound is on.

  try {
    localStorage.setItem(MUTED_KEY, isMuted ? "yes" : "no");
  } catch (error) {
    console.error("Could not save the sound setting:", error);
  }
});

showMuted();

prepareSound();
document.addEventListener("keydown", wakeSound);
document.addEventListener("click", wakeSound);
document.addEventListener("touchend", wakeSound);
