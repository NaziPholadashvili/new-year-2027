const VIDEO_ID = "cRbLtqbPYjU";
const COLORS = [["#d62f3a", "#fff"], ["#ffd34d", "#26313f"], ["#2f7fd6", "#fff"], ["#f4f4f4", "#a01c27"]];

// Toy centres, in the tree SVG's 400x560 coordinates.
const SPOTS = [
  [200, 130],
  [161, 205], [239, 205],
  [128, 287], [200, 287], [272, 287],
  [120, 372], [200, 372], [280, 372],
  [80, 457], [160, 457], [240, 457], [320, 457],
];

// Each toy is blank until it is clicked, then shows its name; the next click shows a heart. Listed from the top of the tree down.
// \u00AD marks where a very long word may break.
const NAMES = [
  "Support", "Hot Line", "Chancellery", "Programming", "Analytics", "Training",
  "Security", "Law", "Quality", "HR",
  "Finance", "Operations", "Personal Data",
];
console.assert(NAMES.length === SPOTS.length, "Every toy needs exactly one name");

const $ = (id) => document.getElementById(id);

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// The year as walking figures, in a 60x100 box: a digit with eyes, a hat, arms and legs
const DIGITS = [
  "M30 14 C8 14 8 72 30 72 C52 72 52 14 30 14Z",
  "M18 26 L32 14 V72",
  "M13 28 C14 8 46 9 46 29 C46 45 20 54 14 71 H48",
  "M14 20 C24 8 46 14 44 29 C43 39 34 42 26 42 C38 42 48 48 46 59 C44 75 20 76 13 64",
  "M38 72 V14 L12 54 H50",
  "M46 15 H19 L17 40 C30 32 48 40 46 56 C44 74 20 76 13 64",
  "M42 15 C20 22 12 40 13 54 C14 78 47 78 47 55 C47 36 20 36 14 52",
  "M12 16 H48 L27 72",
  "M30 42 C12 38 12 14 30 14 C48 14 48 38 30 42 C8 47 10 72 30 72 C50 72 52 47 30 42Z",
  "M18 72 C40 66 48 48 47 32 C46 8 13 8 13 31 C13 50 40 50 46 34",
];

function figure(digit) {
  const el = document.createElement("span");
  el.className = "figure";
  const leg = '<path class="limb" d="M0 0 Q3 11 0 22 h7"/>';
  const arm = '<path class="limb" d="M0 0 Q-4 9 1 19"/>';
  const back = (limb) => limb.replace("limb", "limb back");
  el.innerHTML = `<svg viewBox="0 0 68 114"><g transform="translate(4 14)">
    <g class="legs"><g transform="translate(23 74)">${back(leg)}</g><g transform="translate(36 74)">${leg}</g></g>
    <g transform="translate(9 44)">${arm}</g>
    <path class="digit" d="${DIGITS[digit]}" stroke="#16243a" stroke-width="18"/>
    <path class="digit" d="${DIGITS[digit]}" stroke="#fff" stroke-width="13"/>
    <g transform="translate(51 44)">${back(arm)}</g>
    <g fill="#fff" stroke="#26313f"><circle cx="24" cy="19" r="4.6"/><circle cx="36" cy="19" r="4.6"/></g>
    <g fill="#111"><circle cx="25" cy="20" r="2.1"/><circle cx="37" cy="20" r="2.1"/></g>
    <path d="M13 9 Q20 -13 40 -9 Q56 -5 57 14 Q50 3 46 8Z" fill="#d62f3a" stroke="#16243a" stroke-width="2.5"/>
    <path d="M13 10 Q29 3 46 9" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <circle cx="57" cy="16" r="5" fill="#fff"/>
  </g></svg>`;
  return el;
}

const now = new Date();
const year = now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
$("year").ariaLabel = year;
$("year").append(...[...String(year)].map((digit) => figure(digit)));

// The show: figures in the header count down from 10 to 1, then the title appears,
// the new year walks in and the fireworks begin.
let showStarted = false;
let celebrating = false;
// The clock of the show. It stands still while the visitor has paused the song.
let pausedAt = 0; // 0 = not paused
let pausedFor = 0; // all pauses together, in ms
let frozen = [];
const showTime = () => (pausedAt || performance.now()) - pausedFor;

async function wait(ms) {
  const end = showTime() + ms;
  while (showTime() < end) await new Promise((done) => setTimeout(done, Math.min(100, end - showTime())));
}

function pauseShow() {
  if (pausedAt || songOver) return;
  pausedAt = performance.now();
  frozen = document.getAnimations().filter((animation) => animation.playState === "running");
  frozen.forEach((animation) => animation.pause());
}

function resumeShow() {
  if (!pausedAt) return;
  pausedFor += performance.now() - pausedAt;
  pausedAt = 0;
  // a toy clicked during the pause may have ended its animation: leave that one alone
  frozen.filter((animation) => animation.playState === "paused").forEach((animation) => animation.play());
}

async function startShow() {
  if (showStarted) return;
  showStarted = true;
  openToys();
  for (let n = 10; n > 0; n--) {
    $("countdown").replaceChildren(...[...String(n)].map((digit) => figure(digit)));
    await wait(1000);
  }
  $("countdown").replaceChildren();
  $("title").classList.add("on");
  if (calm) return;
  celebrating = true;
  $("hint").textContent = "Tap a toy, a snowflake or the sky";
  launch("year");
  launch("year", 0.8);
}

// Fireworks. A shape is a list of points; the sparks of a burst fly to them, then fall and fade.
const SPARKS = ["#ff4d5e", "#ffc93d", "#4dff8b", "#4db8ff", "#ff6fe0", "#b78bff", "#5ff5ff"];
const GOLD = "#ffcf6b";
const TURN = Math.PI * 2;
const between = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const points = (count, point) => Array.from({ length: count }, (_, i) => point(i / count));
const ball = (count) => points(count, () => {
  const angle = Math.random() * TURN;
  const r = Math.sqrt(Math.random());
  return [Math.cos(angle) * r, Math.sin(angle) * r];
});

// The number of the new year, written in sparks
const yearPoints = (() => {
  const ctx = new OffscreenCanvas(160, 60).getContext("2d", { willReadFrequently: true });
  ctx.font = "bold 60px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(year, 80, 52);
  const { data } = ctx.getImageData(0, 0, 160, 60);
  const found = [];
  for (let y = 0; y < 60; y += 3) {
    for (let x = 0; x < 160; x += 3) if (data[(y * 160 + x) * 4 + 3] > 128) found.push([(x - 80) / 68, (y - 30) / 68]);
  }
  return found;
})();

// life: seconds a spark burns. drag: how quickly it stops. splits: sparks it breaks into at the end.
// solid: keeps its colour where sparks overlap, instead of burning white.
const SHAPES = {
  peony: { points: () => ball(260), life: 1.7, splits: 0 },
  crackle: { points: () => ball(130), life: 1.4, splits: 4 },
  willow: { points: () => ball(150), life: 3.2, drag: 1.5, fall: 75, gold: true },
  split: { points: () => points(14, (u) => [Math.cos(u * TURN), Math.sin(u * TURN)]), life: 0.8, splits: 22 },
  rings: {
    points: () => {
      const tilt = Math.random() * Math.PI;
      const ring = (size, flat, turn) => points(90, (u) => {
        const x = Math.cos(u * TURN) * size;
        const y = Math.sin(u * TURN) * size * flat;
        return [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
      });
      return [...ring(1, 0.35, tilt), ...ring(1, 0.35, tilt + 1.57), ...ball(60).map(([x, y]) => [x * 0.4, y * 0.4])];
    },
    life: 1.8,
  },
  heart: {
    points: () => points(150, (u) => {
      const a = u * TURN;
      return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
    }),
    life: 2.2, drag: 4, color: "#ff4d8d", solid: true,
  },
  year: { points: () => yearPoints, life: 3, drag: 4.5, fall: 12, gold: true, solid: true },
};

// The year is kept for special moments, so two of them never overlap
const RANDOM_SHAPES = Object.keys(SHAPES).filter((name) => name !== "year");

const sky = $("sky").getContext("2d");
let rockets = [];
let sparks = [];
let nextLaunch = 0.6;
let nextFinale = 14;
let fade = 0;

// x and top are parts of the screen, 0 to 1. By default the rocket flies left or right of the tree.
function launch(shape = pick(RANDOM_SHAPES), x = pick([0.05, 0.69]) + Math.random() * 0.26, top = between(0.12, 0.42)) {
  const { innerWidth: w, innerHeight: h } = window;
  if (shape === "year") [x, top] = [x < 0.5 ? 0.19 : 0.81, 0.4]; // below the music player
  rockets.push({ shape, x: x * w, y: h * 0.85, top: top * h, speed: h * between(0.7, 1), sway: Math.random() * TURN });
}

function burst({ shape, x, y }) {
  const { points, life, drag = 2.6, fall = 60, gold, splits = 0, color, solid } = SHAPES[shape];
  const size = shape === "year"
    ? Math.min(innerWidth * 0.17, 210)
    : Math.min(innerWidth * 0.3, innerHeight * 0.3) * between(0.7, 1.1);
  const main = color ?? (gold ? GOLD : pick(SPARKS));
  const second = color ?? (gold ? "#ffe9a8" : pick(SPARKS));
  for (const [px, py] of points()) {
    sparks.push({
      x, y, vx: px * size * drag, vy: py * size * drag, drag, fall, splits, size, solid,
      age: 0, life: life * between(0.75, 1.1), color: main, second,
      width: shape === "year" ? 3 : between(1.6, 2.8),
    });
  }
  // The flash lights up the sky around the burst
  const flash = sky.createRadialGradient(x, y, 0, x, y, size * 1.3);
  flash.addColorStop(0, "#ffffffb0");
  flash.addColorStop(0.15, main + "66");
  flash.addColorStop(1, main + "00");
  sky.globalAlpha = 1;
  sky.fillStyle = flash;
  sky.fillRect(x - size * 1.3, y - size * 1.3, size * 2.6, size * 2.6);
}

function drawFireworks(seconds) {
  const canvas = sky.canvas;
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }

  // The last frames fade out instead of being wiped, which gives every spark a glowing tail.
  // Fixed steps, so tails look the same on 60 Hz and 144 Hz screens.
  sky.fillStyle = "#000";
  for (fade += seconds; fade >= 1 / 60; fade -= 1 / 60) {
    sky.globalCompositeOperation = "destination-out";
    sky.globalAlpha = 0.14;
    sky.fillRect(0, 0, canvas.width, canvas.height);
  }
  sky.globalCompositeOperation = "source-over";
  sky.lineCap = "round";

  nextLaunch -= seconds;
  if (nextLaunch <= 0) {
    launch();
    nextLaunch = between(0.35, 0.9);
  }
  nextFinale -= seconds;
  if (nextFinale <= 0) {
    for (let i = 0; i < 10; i++) launch();
    launch("year", pick([0.2, 0.8]));
    nextFinale = 20;
  }

  rockets = rockets.filter((r) => {
    const [fromX, fromY] = [r.x, r.y];
    r.y -= r.speed * seconds;
    r.sway += 9 * seconds;
    r.x += Math.sin(r.sway) * 30 * seconds;
    if (r.y <= r.top) {
      burst(r);
      return false;
    }
    sky.globalAlpha = 1;
    sky.strokeStyle = GOLD;
    sky.lineWidth = 3.5;
    sky.beginPath();
    sky.moveTo(fromX, fromY);
    sky.lineTo(r.x, r.y);
    sky.stroke();
    return true;
  });

  const born = [];
  sparks = sparks.filter((s) => {
    s.age += seconds;
    if (s.age >= s.life) {
      for (let i = 0; i < s.splits; i++) {
        const angle = Math.random() * TURN;
        const speed = s.size * between(0.3, 1);
        born.push({ ...s, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, drag: 3, splits: 0, age: 0, life: between(0.3, 0.8), color: s.second });
      }
      return false;
    }
    const [fromX, fromY] = [s.x, s.y];
    const slow = Math.exp(-s.drag * seconds);
    s.vx *= slow;
    s.vy = s.vy * slow + s.fall * seconds;
    s.x += s.vx * seconds;
    s.y += s.vy * seconds;
    const burnt = s.age / s.life;
    sky.globalCompositeOperation = s.solid ? "source-over" : "lighter"; // crossing sparks shine brighter
    // White hot, then its colour, then the second colour; it glitters before it dies
    sky.strokeStyle = burnt < 0.08 ? "#fff" : burnt < 0.55 ? s.color : s.second;
    sky.globalAlpha = (1 - burnt ** 3) * (burnt > 0.6 ? between(0.2, 1) : 1);
    sky.lineWidth = s.width;
    sky.beginPath();
    sky.moveTo(fromX, fromY);
    sky.lineTo(s.x, s.y);
    sky.stroke();
    return true;
  });
  // shortcut: at most 6000 sparks so slow phones keep up; raise it if only fast machines matter
  sparks = sparks.concat(born).slice(-6000);
}

// A tap on a snowflake turns it into a heart; a tap on the open sky sends a rocket there.
// Snowflakes fall behind the scene, which receives the taps, so they are found by position.
document.addEventListener("pointerdown", ({ target, clientX: x, clientY: y }) => {
  if (target.closest("button, #music")) return;
  const flakes = [...$("snow").children].filter((el) => {
    const box = el.getBoundingClientRect(); // empty when the flake is hidden on phones
    return box.width && x > box.left - 8 && x < box.right + 8 && y > box.top - 8 && y < box.bottom + 8;
  });
  flakes.forEach((flake) => flake.classList.add("heart"));
  if (!flakes.length && celebrating && y < innerHeight * 0.7) launch(undefined, x / innerWidth, y / innerHeight);
});

// Carousel: five horses with children ride around the column, in front of it for half the way and behind it for the other half.
// Each child: coat, hat, skin and hair colour; long hair or not
const CHILDREN = [
  ["#e23645", "#2f9e62", "#ffd3b0", "#6b3b1f", true],
  ["#2f7fd6", "#e23645", "#e0a878", "#2b1c14", false],
  ["#8e5be8", "#ffd21f", "#ffd3b0", "#d98a2b", true],
  ["#2f9e62", "#2f7fd6", "#ffd3b0", "#6b3b1f", false],
  ["#ff7a3d", "#ff5fa8", "#b97a50", "#2b1c14", true],
];
function child([coat, hat, skin, hair, long]) {
  return `<g stroke-width="2.5">
    ${long ? `<path d="M8 -32 Q17 -28 13 -15 L7 -18Z" fill="${hair}"/>` : ""}
    <path d="M9 -17 L17 -25" stroke-width="7.5"/><path d="M9 -17 L17 -25" stroke="${coat}" stroke-width="4"/>
    <path d="M-2 -6 Q-3 -21 5 -21 Q13 -21 12 -6Z" fill="${coat}"/>
    <path d="M5 -8 L-1 -3 V5" fill="none" stroke-width="8"/><path d="M5 -8 L-1 -3 V5" fill="none" stroke="#33456f" stroke-width="4.5"/>
    <path d="M6 -16 L-1 -17" stroke-width="7"/><path d="M6 -16 L-1 -17" stroke="${coat}" stroke-width="3.5"/>
    <circle cx="4" cy="-28" r="8" fill="${skin}"/>
    <path d="M-4 -31 Q-3 -42 5 -42 Q13 -41 12 -30Z" fill="${hat}"/><circle cx="6" cy="-43" r="3" fill="#fff"/>
    <g stroke="none" fill="#16243a"><circle cx="-1" cy="-28" r="1.3"/><circle cx="4" cy="-28" r="1.3"/></g>
    <path d="M-1.5 -24.5 Q1 -22 4 -24.5" fill="none" stroke-width="1.5"/></g>`;
}

const horses = ["#ffffff", "#ffc93d", "#7fd0ff", "#ff9fd6", "#8fe3a8"].map((color, i) => {
  const horse = document.createElementNS("http://www.w3.org/2000/svg", "g");
  horse.innerHTML = `<path d="M0 -62 V26" stroke-width="6"/><path d="M0 -62 V26" stroke="#ffd21f" stroke-width="2.5"/>
    <path d="M16 -5 Q28 -6 25 10" fill="none" stroke-width="5"/>
    <path d="M-25 -12 L-15 -24 L-11 -29 L-9 -21 Q-5 -14 -3 -8 H10 Q18 -7 17 2 L22 14 L15 16 L10 5 H-4 L-11 15 L-17 11 L-11 0 L-13 -11 L-21 -7Z" fill="${color}"/>
    <path d="M-2 -9 H9 V-1 H-2Z" fill="#d62f3a" stroke-width="2.5"/><circle cx="-15" cy="-17" r="1.8" fill="#16243a" stroke="none"/>${child(CHILDREN[i])}`;
  return horse;
});
// Ferris wheel: a child in every cabin, looking left and right in turn
document.querySelectorAll(".tub").forEach((tub, i) => {
  const flip = i % 2 ? -1 : 1;
  tub.insertAdjacentHTML("beforebegin", `<g transform="translate(${-3 * flip} 38) scale(${0.75 * flip} 0.75)">${child(CHILDREN[i % CHILDREN.length])}</g>`);
});

function ride(ms) {
  horses.forEach((horse, i) => {
    const angle = ms / 1500 + (i / horses.length) * TURN;
    const depth = Math.sin(angle); // 1 = nearest to the viewer
    const side = $(depth > 0 ? "horses-front" : "horses-back");
    if (horse.parentNode !== side) side.append(horse);
    const size = 0.72 + depth * 0.13;
    const y = -44 + depth * 9 + Math.sin(ms / 260 + i * 2) * 4;
    const facing = Math.max(-1, Math.min(1, depth * 5)); // they turn around at the ends
    horse.setAttribute("transform", `translate(${Math.cos(angle) * 58} ${y}) scale(${size * facing} ${size})`);
  });
}

// The fir is grown on a canvas branch by branch, in the tree's 400x560 coordinates.
const TOP = 58;
const BOTTOM = 462;
const spread = (y) => 12 + (178 * (y - TOP)) / (BOTTOM - TOP); // half-width of the tree at height y

function drawFir() {
  const ctx = $("fir").getContext("2d");
  ctx.scale(2.5, 2.5);
  ctx.lineCap = "round";
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // seeded: same tree on every visit

  // Trunk with bark
  const bark = ctx.createLinearGradient(182, 0, 218, 0);
  bark.addColorStop(0, "#5b3d28");
  bark.addColorStop(0.35, "#7d573a");
  bark.addColorStop(1, "#24160d");
  ctx.fillStyle = bark;
  ctx.beginPath();
  ctx.moveTo(192, 60);
  ctx.lineTo(208, 60);
  ctx.lineTo(218, 542);
  ctx.quadraticCurveTo(200, 549, 182, 542);
  ctx.fill();
  ctx.strokeStyle = "#1c100899";
  for (let i = 0; i < 60; i++) {
    const x = 184 + random() * 32;
    const y = 470 + random() * 66;
    ctx.lineWidth = 0.5 + random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + random() * 2 - 1, y + 4 + random() * 9);
    ctx.stroke();
  }

  // Deep shade inside the tree, so no sky shows between branches
  ctx.fillStyle = "#04140b";
  ctx.beginPath();
  ctx.moveTo(200, TOP);
  ctx.lineTo(200 + 140, BOTTOM + 8);
  ctx.quadraticCurveTo(200, BOTTOM + 40, 200 - 140, BOTTOM + 8);
  ctx.fill();

  const GREENS = ["#06190e", "#0d2c18", "#174425", "#265e35", "#4a8a50"];
  const TIERS = 14;

  function branch(size, tipY, turn) {
    const front = Math.sin(turn); // 0 = pointing sideways, 1 = pointing at the viewer
    const length = size * (0.84 + random() * 0.22);
    const x0 = 200;
    const y0 = tipY - length * 0.42 - 6;
    const x2 = 200 + Math.cos(turn) * length;
    const y2 = tipY + front * length * 0.22 + random() * 8 - 4;
    const x1 = (x0 + x2) / 2;
    const y1 = y2 + 2; // sags in the middle, tip turns up
    const needles = GREENS.map(() => new Path2D());
    const wood = new Path2D();
    const snow = new Path2D();
    wood.moveTo(x0, y0);
    wood.quadraticCurveTo(x1, y1, x2, y2);

    const steps = Math.ceil(length / 5) + 4;
    for (let i = 0; i <= steps; i++) {
      const u = 0.2 + (0.8 * i) / steps;
      const px = (1 - u) ** 2 * x0 + 2 * u * (1 - u) * x1 + u * u * x2;
      const py = (1 - u) ** 2 * y0 + 2 * u * (1 - u) * y1 + u * u * y2;
      const heading = Math.atan2((1 - u) * (y1 - y0) + u * (y2 - y1), (1 - u) * (x1 - x0) + u * (x2 - x1));
      const twig = 7 + (1 - u) * length * 0.24;
      for (const side of i === steps ? [0] : [-1, 1]) {
        const angle = heading + side * (0.65 + random() * 0.4);
        const lit = u * 2.6 + front * 0.6 - Math.cos(turn) * 0.5 - side * Math.sign(x2 - x0) * 0.25 + random() * 1.3 - 0.4;
        wood.moveTo(px, py);
        wood.lineTo(px + twig * Math.cos(angle), py + twig * Math.sin(angle));
        // Powder snow settles in patches on the outer twigs
        if (u > 0.6 && random() < 0.3) {
          for (let k = 0; k < 14; k++) {
            const along = twig * (0.1 + random() * 0.9);
            const sx = px + along * Math.cos(angle) + random() * 4 - 2;
            const sy = py + along * Math.sin(angle) + random() * 3 - 2.5;
            const r = 0.3 + random() * random() * 1.1;
            snow.moveTo(sx + r, sy);
            snow.arc(sx, sy, r, 0, Math.PI * 2);
          }
        }
        for (let d = 0; d <= twig; d += 1.5) {
          const shade = Math.max(0, Math.min(GREENS.length - 1, Math.floor(lit + (d / twig) * 0.9)));
          const nx = px + d * Math.cos(angle);
          const ny = py + d * Math.sin(angle);
          for (const way of [-1, 1]) {
            const a = angle + way * (0.5 + random() * 0.5);
            const n = 4 + random() * 3.5;
            needles[shade].moveTo(nx, ny);
            needles[shade].lineTo(nx + n * Math.cos(a), ny + n * Math.sin(a));
          }
        }
      }
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#2e2013";
    ctx.stroke(wood);
    ctx.lineWidth = 0.75;
    needles.forEach((path, shade) => {
      ctx.strokeStyle = GREENS[shade];
      ctx.stroke(path);
    });
    ctx.fillStyle = "#eef5fcd9";
    ctx.fill(snow);
  }

  // Lowest tier first, and within a tier the side branches before the ones facing the viewer
  for (let t = 0; t < TIERS; t++) {
    const tipY = BOTTOM - ((BOTTOM - TOP) * t) / (TIERS - 1);
    const size = spread(tipY);
    const count = Math.round(9 + size / 7);
    // Each tier throws a shadow on the one below it
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, size + 8);
    shadow.addColorStop(0.5, "#020d06c0");
    shadow.addColorStop(1, "#020d0600");
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.translate(200, tipY + size * 0.12);
    ctx.scale(1, 0.36);
    ctx.fillStyle = shadow;
    ctx.fillRect(-200, -200, 400, 400);
    ctx.restore();
    for (let b = 0; b < count; b++) {
      const turn = (Math.floor(b / 2) + random() * 0.8) / count * Math.PI;
      branch(size, tipY, b % 2 ? Math.PI - turn : turn);
    }
  }
}
drawFir();

// Light bulbs on a wire wound around the tree. Each one twinkles at its own pace.
const BULBS = ["#ff3b30", "#ffc21a", "#2fd45a", "#3b9bff", "#ff5fc4"];
const wire = $("fir").getContext("2d");
wire.lineWidth = 1.3;
wire.strokeStyle = "#0a2a16";
let bulbs = 0;
for (let y = 98; y < BOTTOM; y += 45) {
  const half = spread(y) * 0.95;
  const count = Math.round(half / 8.5);
  wire.beginPath();
  for (let i = 0; i <= count; i++) {
    const across = (i / count) * 2 - 1;
    const lx = 200 + across * half;
    const ly = y + (1 - across * across) * half * 0.2 + across * 9;
    wire.lineTo(lx, ly);
    if (SPOTS.some(([x, y]) => Math.hypot(x - lx, y - ly - 6) < 27)) continue;
    const bulb = document.createElement("i");
    bulb.className = "bulb";
    bulb.style.cssText = `left:${lx / 4}%;top:${ly / 5.6}%;rotate:${Math.random() * 50 - 25}deg;` +
      `--glow:${BULBS[bulbs++ % BULBS.length]};--pace:${1.4 + Math.random() * 2}s;--shift:-${Math.random() * 4}s`;
    $("tree").append(bulb);
  }
  wire.stroke();
}

// Toys
let topToy = 1;
SPOTS.forEach(([x, y], i) => {
  const toy = document.createElement("button");
  const [color, ink] = COLORS[i % COLORS.length];
  const name = NAMES[i];
  const letters = Math.max(...name.split(/[ \u00AD]/).map((word) => word.length)); // the longest word sets the text size
  toy.type = "button";
  toy.className = "toy";
  toy.ariaLabel = `Closed toy ${i + 1}`;
  toy.style.cssText = `left:${x / 4}%;top:${y / 5.6}%;--color:${color};--ink:${ink};--letters:${letters};--wink:${-(i * 0.9) % 2.4}s`;
  toy.innerHTML = '<span></span><i class="glint"></i>'; // the text, and a sparkle on the glass
  toy.onclick = () => {
    // First click: the name. After that each click swaps the name and a heart.
    const heart = toy.textContent === name;
    toy.classList.add("open");
    toy.style.zIndex = ++topToy; // opened toys touch: the last one clicked stays in front
    toy.classList.toggle("heart", heart);
    toy.firstChild.textContent = heart ? "♥\uFE0E" : name;
    toy.ariaLabel = heart ? `${name}: heart` : name;
  };
  $("tree").append(toy);
});

// At the start the toys open by themselves, one after another: the name for a second, then the heart.
// After that each toy swaps its heart and its name every two seconds until the music stops.
async function openToys() {
  for (const toy of document.querySelectorAll(".toy")) {
    if (!toy.classList.contains("open")) {
      toy.click();
      await wait(1000);
    }
    if (songOver) return;
    if (!toy.classList.contains("heart")) toy.click();
    keepSwapping(toy);
  }
}

async function keepSwapping(toy) {
  while (!songOver) {
    await wait(2000);
    if (!songOver) toy.click();
  }
}

// The words stay on the page
function sayThanks() {
  $("thanks").textContent = "Thank You";
  $("thanks").animate([
    { opacity: 0, transform: "translate(-50%, 60%) scale(.2)" },
    { opacity: 1, transform: "translate(-50%, 0) scale(1.15)", offset: 0.7 },
    { opacity: 1, transform: "translate(-50%, 0)" },
  ], 600);
}

// Wishes that fall with the snowflakes. Keep them to one or two short words.
const WISHES = [
  "Love", "Good health", "Happiness", "Peace", "Big dreams", "Good luck", "Joy",
  "Success", "True friends", "Laughter", "Courage", "Warm hugs", "New trips", "Kindness",
  "Hope", "Sunny days", "Music", "Family time", "Miracles", "Smiles", "Adventure",
  "Sweet dreams", "Harmony",
];

// Snowfall: snowflakes carrying wishes, spread evenly across the page and over time
const FLAKES = 60;
for (let i = 0; i < FLAKES; i++) {
  const flake = document.createElement("i");
  const seconds = 10 + Math.random() * 8;
  flake.textContent = WISHES[i % WISHES.length];
  // 7 shares no factor with 60, so neighbouring columns fall at different times.
  flake.style.cssText = `left:${(i / FLAKES) * 90}%;scale:${0.8 + Math.random() * 0.5};` +
    `animation-duration:${seconds}s;animation-delay:-${((i * 7) % FLAKES) / FLAKES * seconds}s`;
  $("snow").append(flake);
}

// Dance moves. Each takes the time in beats and returns where the body should be:
// hips and feet as offsets from standing still, hands relative to the chest.
// The arms and legs then bend at the elbows and knees to reach those points.
const up = (v) => Math.max(0, v);
const MOVES = [
  // Side step, arms pumping
  (s, bounce) => ({
    hips: [20 * s, 8 - 12 * bounce], lean: 7 * s, head: -10 * s,
    footL: [-8, -16 * up(s)], footR: [8, -16 * up(-s)],
    handL: [-52, 12 - 60 * s], handR: [52, 12 + 60 * s],
  }),
  // Twist, knees low
  (s, bounce) => ({
    hips: [-14 * s, 24 - 8 * bounce], lean: 12 * s, head: 6 * s,
    footL: [-10 + 6 * s, 0], footR: [10 + 6 * s, 0],
    handL: [-34 + 34 * s, 34], handR: [34 + 34 * s, 34],
  }),
  // Hands in the air, swaying
  (s, bounce) => ({
    hips: [22 * s, 12 - 12 * bounce], lean: -9 * s, head: 14 * s,
    footL: [-14, 0], footR: [14, 0],
    handL: [-52 + 24 * s, -72], handR: [52 + 24 * s, -72],
  }),
  // Kicks, opposite arm up
  (s, bounce) => ({
    hips: [8 * s, 6 - 14 * bounce], lean: 5 * s, head: -6 * s,
    footL: [-44 * up(s), -46 * up(s)], footR: [44 * up(-s), -46 * up(-s)],
    handL: [-60, 20 - 85 * up(-s)], handR: [60, 20 - 85 * up(s)],
  }),
];
const BEATS_PER_MOVE = 8;
const BEAT_MS = calm ? 1200 : 405; // 148 bpm

const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : a + (b - a) * t);

function poseAt(beat) {
  const s = Math.sin(Math.PI * beat);
  const bounce = Math.abs(s);
  const n = Math.floor(beat / BEATS_PER_MOVE);
  const from = MOVES[n % MOVES.length](s, bounce);
  const to = MOVES[(n + 1) % MOVES.length](s, bounce);
  const t = up((beat % BEATS_PER_MOVE) - BEATS_PER_MOVE + 1); // blend during the last beat
  return Object.fromEntries(Object.keys(from).map((k) => [k, mix(from[k], to[k], t * t * (3 - 2 * t))]));
}

// Two-bone limb from `a` towards `target`; `side` is which way the middle joint
// bends, from -1 to 1. Values in between point it at the viewer, so an elbow never snaps across.
function drawLimb(limb, end, a, target, bone, side, turnEnd) {
  const dx = target[0] - a[0];
  const dy = target[1] - a[1];
  const reach = Math.min(Math.hypot(dx, dy), bone * 2 - 1);
  const angle = Math.atan2(dy, dx);
  const bulge = Math.sqrt(bone ** 2 - (reach / 2) ** 2) * side;
  const mid = [
    a[0] + reach / 2 * Math.cos(angle) - bulge * Math.sin(angle),
    a[1] + reach / 2 * Math.sin(angle) + bulge * Math.cos(angle),
  ];
  const tip = [a[0] + reach * Math.cos(angle), a[1] + reach * Math.sin(angle)];
  const d = `M${a} L${mix(a, mid, 0.7)} Q${mid} ${mix(mid, tip, 0.3)} L${tip}`; // rounded joint
  $(limb).setAttribute("d", d);
  $(limb + "-edge").setAttribute("d", d);
  $(end).setAttribute("transform", `translate(${tip}) ` + turnEnd(Math.atan2(tip[1] - mid[1], tip[0] - mid[0]) * 180 / Math.PI));
}

const at = ([x, y], [ox, oy]) => [x + ox, y + oy];

// Turns a point on a leaning torso, given relative to the hips, into sled coordinates.
function torsoPoints(hips, degrees) {
  const lean = degrees * Math.PI / 180;
  return (x, y) => [
    hips[0] + x * Math.cos(lean) - y * Math.sin(lean),
    hips[1] + x * Math.sin(lean) + y * Math.cos(lean),
  ];
}

// Elbows hang below a low hand and point outwards under a raised one.
const elbow = (hand, chest) => Math.max(-1, Math.min(1, (hand[1] - chest[1] + 20) / 25));

// `who` is the prefix of the ids: "" for the snowman, "boy-", "woman3-"... for the people
function pose(who, p) {
  const hips = [165 + p.hips[0], 238 + p.hips[1]];
  // A bow towards the viewer: the upper body looks shorter and the head comes down in front of it
  const tall = 1 - 0.45 * (p.bow ?? 0);
  const upright = torsoPoints(hips, p.lean);
  const onTorso = (x, y) => upright(x, y * tall);
  const chest = onTorso(0, -84);
  const handL = at(chest, p.handL);
  const handR = at(chest, p.handR);

  $(who + "torso").setAttribute("transform", `translate(${hips}) rotate(${p.lean}) scale(1 ${tall})`);
  $(who + "head").setAttribute("transform", `translate(0 -134) scale(1 ${1 / tall}) rotate(${p.head} 0 30)`);
  drawLimb(who + "leg-l", who + "boot-l", [hips[0] - 14, hips[1] + 6], at([147, 327], p.footL), 47, 1, () => "");
  drawLimb(who + "leg-r", who + "boot-r", [hips[0] + 14, hips[1] + 6], at([183, 327], p.footR), 47, -1, () => "scale(-1 1)");
  drawLimb(who + "arm-l", who + "hand-l", onTorso(-33, -86), handL, 40, elbow(handL, chest), (deg) => `rotate(${deg})`);
  drawLimb(who + "arm-r", who + "hand-r", onTorso(33, -86), handR, 40, -elbow(handR, chest), (deg) => `rotate(${deg}) scale(1 -1)`);
}

// People who walk in and join the dance: the leader when the snowman has sung "Feliz Navidad"
// three times, then the boy, and nine women ten seconds after him.
// Seconds into the song; measure again if VIDEO_ID changes.
const LEADER_AT = 21;
const BOY_AT = 25;
const WOMEN_AT = 35;
const WALK_MS = 3000; // same as the transition of .person

const SKIN = "#ffd3b0";
// left: place on the stage in %; clothes, hair and hairstyle
const PEOPLE = [
  { id: "leader", at: LEADER_AT, left: 45.5, clothes: "#e23645", hair: "#4a2817", style: "long" },
  { id: "boy", at: BOY_AT, left: 55, clothes: "#ffb52e", hair: "#6b3b1f" },
  ...[
    [4, "#ff5fa8", "#6b3b1f", "long"], [12, "#8e5be8", "#e0a030", "bob"], [20, "#2f9e62", "#2b1c14", "bun"],
    [28, "#2fb3c9", "#b5522b", "long"], [36, "#ff9a2e", "#2b1c14", "bob"], [65, "#2f7fd6", "#e0a030", "long"],
    [75, "#d94fa0", "#2b1c14", "bun"], [85, "#23a466", "#6b3b1f", "bob"], [95, "#b04fd0", "#b5522b", "long"],
  ].map(([left, clothes, hair, style], i) => ({ id: `woman${i}`, at: WOMEN_AT, left, clothes, hair, style, back: i % 2 === 1 })),
];

const HAIR_BEHIND = {
  long: "M-30 -14 Q-44 30 -34 52 H34 Q44 30 30 -14Z",
  bob: "M-31 -12 Q-42 18 -34 28 H34 Q42 18 31 -12Z",
  bun: "M-14 -34 Q-18 -60 0 -60 Q18 -60 14 -34Z",
};

function drawPerson({ id, clothes, hair, style }) {
  const limb = (name) => `<path id="${id}-${name}-edge"/><path id="${id}-${name}"/>`;
  const shoe = style
    ? '<path d="M-20 9 Q-20 0 -6 -5 L-8 -10 H9 V9 H4 L1 3 L-6 9Z"/>'
    : '<path d="M-22 9 Q-24 -3 -9 -6 L-11 -14 H12 V9Z"/><path d="M-22 7 H12" stroke="#fff"/>';
  const outfit = style
    ? `<path class="ink" d="M-33 -84 Q-36 -99 -18 -101 Q0 -86 18 -101 Q36 -99 33 -84 L21 -42 L40 34 Q0 48 -40 34 L-21 -42Z" fill="${clothes}"/>
      <path d="M-20 -42 H20" stroke="${id === "leader" ? "#ffd21f" : "#fff"}" stroke-width="7"/>
      ${id === "leader" ? '<path d="M-15 -99 Q0 -76 15 -99" fill="none" stroke="#ffd21f" stroke-width="4"/><circle cy="-84" r="5" fill="#ffd21f"/>' : ""}`
    : `<path class="ink" d="M-24 -14 H24 L27 12 Q0 24 -27 12Z" fill="#33456f"/>
      <path class="ink" d="M-36 -82 Q-40 -99 -20 -101 Q0 -90 20 -101 Q40 -99 36 -82 L27 -34 V-6 H-27 V-34Z" fill="${clothes}"/>
      <path d="M-30 -58 H30 M-28 -44 H28" stroke="#fff" stroke-width="6"/>`;
  const face = style
    ? `<path class="ink fringe" d="M-31 0 Q-37 -39 0 -40 Q37 -39 31 0 Q27 -18 8 -25 Q-10 -12 -26 -12 Q-30 -8 -31 0Z" fill="${hair}"/>
      <path class="face" d="M-18 -3 L-13 -6 M18 -3 L13 -6" stroke="#1d2733" stroke-width="2.5"/>
      <path class="face smile" d="M-10 13 Q0 16 10 13 Q7 23 0 23 Q-7 23 -10 13Z" fill="#fff" stroke="#c4263a" stroke-width="3"/>`
    : `<path class="ink fringe" d="M-34 -2 Q-40 -42 0 -43 Q40 -42 34 -2 Q28 -16 18 -20 Q-2 -8 -24 -19 Q-31 -14 -34 -2Z" fill="${hair}"/>
      <path class="ink face smile" d="M-12 13 Q0 17 12 13 Q9 26 0 26 Q-9 26 -12 13Z" fill="#fff"/>`;
  return `<svg viewBox="40 20 250 325">
    <g class="leg">${limb("leg-l")}</g><g class="leg">${limb("leg-r")}</g>
    <g class="ink" fill="${style ? clothes : "#e23645"}"><g id="${id}-boot-l">${shoe}</g><g id="${id}-boot-r">${shoe}</g></g>
    <g id="${id}-torso">
      ${style ? `<path class="ink" transform="translate(0 -134)" d="${HAIR_BEHIND[style]}" fill="${hair}"/>` : ""}
      <path class="ink" d="M-9 -112 H9 V-92 H-9Z" fill="${SKIN}"/>
      ${outfit}
      <g id="${id}-head">
        <circle class="ink" r="${style ? 30 : 33}" fill="${SKIN}"/>
        <g class="face" fill="#ff9aa8" opacity=".7"><circle cx="-19" cy="11" r="6"/><circle cx="19" cy="11" r="6"/></g>
        <g class="face eyes" fill="#1d2733"><ellipse cx="-11" cy="2" rx="4" ry="5.5"/><ellipse cx="11" cy="2" rx="4" ry="5.5"/></g>
        ${face}
        <circle class="ink nape" r="${style ? 31 : 34}" fill="${hair}"/>
        <ellipse class="song" cy="18" rx="7" ry="7.5" fill="#7d1f2a" stroke="${style ? "#c4263a" : "#16243a"}" stroke-width="3"/>
      </g>
    </g>
    <g class="arm">${limb("arm-l")}</g><g class="arm">${limb("arm-r")}</g>
    <g class="ink" fill="${SKIN}"><g id="${id}-hand-l"><circle cx="7" r="9"/></g><g id="${id}-hand-r"><circle cx="7" r="9"/></g></g>
  </svg>`;
}

for (const person of PEOPLE) {
  const el = document.createElement("div");
  el.className = `person${person.back ? " back" : ""}`;
  el.id = person.id;
  // They come from the nearer side; the boy from the right, to meet the leader in the middle.
  el.style.cssText = `left:${person.left}%;--from:${person.left < 50 ? -60 : 60}cqw;` +
    `--sleeve:${person.clothes};--leg:${person.style ? SKIN : "#33456f"}`;
  el.innerHTML = drawPerson(person);
  $("people").append(el);
}

// Their dance: moves of eight beats with jumps, big steps, kicks and turns.
// Same numbers as in MOVES; left and right are the viewer's.
const step = (hips, lean, head, footL, footR, handL, handR) => ({ hips, lean, head, footL, footR, handL, handR });
const flip = ({ hips, lean, head, footL, footR, handL, handR }) => {
  const x = ([a, b]) => [-a, b];
  return step(x(hips), -lean, -head, x(footR), x(footL), x(handR), x(handL));
};
const flipAll = (steps) => steps.map(flip);
const STAND = [0, 0];
const WIDE_L = [-28, 0];
const WIDE_R = [28, 0];

// Arms crossed on the chest like a hug, swaying slowly
const hug = step([-13, 2], -7, -12, WIDE_L, WIDE_R, [20, 0], [-18, 6]);
const hugLow = step([-6, 7], -3, -6, WIDE_L, WIDE_R, [20, 2], [-18, 8]);
const hugs = [hug, hugLow, flip(hug), flip(hugLow), hug, hugLow, flip(hug), flip(hugLow)];
// Clapping on one side
const clap = step([12, 0], 6, 8, WIDE_L, WIDE_R, [44, -14], [62, -22]);
const clapOpen = step([6, 3], 2, 2, WIDE_L, WIDE_R, [6, 4], [96, -46]);

// Each move gets the beat, 0 to 8, and returns a pose. Extra numbers move the whole person:
// travel = to the side and jump = up, in drawing units; turn = degrees around the own axis.
const REST = { bow: 0, travel: 0, jump: 0, turn: 0 };
const blend = (from, to, t) => {
  from = { ...REST, ...from };
  to = { ...REST, ...to };
  const smooth = t >= 1 ? 1 : t * t * (3 - 2 * t);
  return Object.fromEntries(Object.keys(to).map((k) => [k, mix(from[k], to[k], smooth)]));
};
const fromList = (poses) => (beat) => {
  const n = Math.min(7, Math.floor(beat));
  return blend(poses[n], poses[(n + 1) % 8], Math.min(1, (beat - n) * 1.4)); // arrive early and hold a moment
};

// Star jumps: feet and arms fly apart and come together
function starJumps(beat) {
  const height = Math.abs(Math.sin(Math.PI * beat));
  const wide = (1 - Math.cos(Math.PI * beat)) / 2;
  return {
    hips: [0, 6 - 14 * height], lean: 0, head: 0, jump: 46 * height,
    footL: [-36 * wide, 0], footR: [36 * wide, 0],
    handL: mix([-42, 56], [-58, -84], wide), handR: mix([42, 56], [58, -84], wide),
  };
}

// Four big steps to the right and four back, both arms waving overhead
const bigSteps = (side) => (beat) => {
  const stride = Math.sin(Math.PI * beat);
  const swing = Math.cos(Math.PI * beat);
  const wave = Math.sin(Math.PI * beat / 2);
  return {
    hips: [8 * wave, -4 - 6 * Math.abs(stride)], lean: 10 * wave, head: 10 * wave,
    travel: side * 60 * (1 - Math.cos(Math.PI * beat / 4)),
    footL: [-10 + 26 * stride, -26 * up(swing)], footR: [10 - 26 * stride, -26 * up(-swing)],
    handL: [-34 + 44 * wave, -78], handR: [34 + 44 * wave, -78],
  };
};

// A full turn with the arms over the head, a stop with open arms, then the same the other way round
function turns(beat) {
  const half = beat % 4;
  const t = Math.min(1, half / 3);
  const around = 360 * t * t * (3 - 2 * t);
  const open = up(Math.sin(Math.PI * Math.max(0, half - 2.6) / 1.4));
  return {
    hips: [0, -9 + 10 * open], lean: 0, head: 0, turn: (beat < 4 ? around : -around) % 360, jump: 10 * Math.sin(Math.PI * t),
    footL: [-26 * open, 0], footR: [26 * open, 0],
    handL: mix([-22, -90], [-112, -14], open), handR: mix([22, -90], [112, -14], open),
  };
}

// High kicks to the right and to the left, hands on the hips
function kicks(beat) {
  const kick = Math.sin(Math.PI * (beat % 1));
  const right = Math.floor(beat) % 2 === 0;
  const pose = {
    hips: [-8 * kick, -6], lean: -9 * kick, head: -4 * kick, jump: 16 * kick,
    footL: [0, 0], footR: [82 * kick, -78 * kick], handL: [-44, 48], handR: [44, 48],
  };
  return right ? pose : { ...flip(pose), jump: pose.jump };
}

const claps = fromList([clap, clapOpen, clap, clapOpen, ...flipAll([clap, clapOpen, clap, clapOpen])]);
const jumpingClaps = (beat) => ({ ...claps(beat), jump: 24 * Math.abs(Math.sin(Math.PI * beat)) });

// 64 beats. The dance begins at second 24 of the song, and the words about the heart come every
// 32 beats, so both hugs must stay at the end of their half.
const DANCE = [
  starJumps, bigSteps(1), turns, fromList(hugs),
  kicks, jumpingClaps, bigSteps(-1), fromList(hugs),
];

// The leader is an older lady: she dances to the same beat, but without jumps, kicks and turns.
const swayAt = (beat) => {
  const sway = Math.sin(Math.PI * beat / 2);
  return { hips: [9 * sway, -4], lean: 4 * sway, head: 6 * sway, footL: [0, -7 * up(sway)], footR: [0, -7 * up(-sway)] };
};
function liftArms(beat) {
  const lift = (1 - Math.cos(Math.PI * beat / 2)) / 2;
  return { ...swayAt(beat), handL: mix([-42, 54], [-66, -44], lift), handR: mix([42, 54], [66, -44], lift) };
}
const smallSteps = (side) => (beat) => {
  const sway = Math.sin(Math.PI * beat / 2);
  return { ...swayAt(beat), travel: side * 18 * (1 - Math.cos(Math.PI * beat / 4)), handL: [-62 + 14 * sway, 14], handR: [62 + 14 * sway, 14] };
};
function waveHand(beat) {
  const other = beat >= 4;
  const pose = { ...swayAt(beat), handL: [-44, 48], handR: [58 + 14 * Math.sin(Math.PI * beat), -52] };
  return other ? { ...pose, handL: [-pose.handR[0], -52], handR: [44, 48] } : pose;
}
function toeTaps(beat) {
  const tap = Math.sin(Math.PI * (beat % 1));
  const right = Math.floor(beat) % 2 === 0;
  return {
    hips: [0, -4], lean: 0, head: right ? 4 * tap : -4 * tap,
    footL: right ? [0, 0] : [-28 * tap, 0], footR: right ? [28 * tap, 0] : [0, 0], handL: [-44, 48], handR: [44, 48],
  };
}
const LEADER_DANCE = [
  liftArms, smallSteps(1), waveHand, fromList(hugs),
  toeTaps, claps, smallSteps(-1), fromList(hugs),
];

function danceAt(beat, moves) {
  const n = Math.floor(beat / 8);
  const now = moves[n % 8](beat % 8);
  return n ? blend(moves[(n - 1) % 8](7.999), now, beat % 8 / 0.6) : now;
}

function walkAt(beat) {
  const stride = Math.sin(Math.PI * beat);
  const swing = Math.cos(Math.PI * beat);
  return {
    hips: [0, -3 - 6 * Math.abs(swing)], lean: 0, head: 0,
    footL: [18 + 30 * stride, -18 * up(-swing)], footR: [-18 - 30 * stride, -18 * up(swing)],
    handL: [-30 - 24 * stride, 48], handR: [30 - 24 * stride, 48],
  };
}

// Draws one person: the joints, and the whole figure moved, lifted or turned
function show(person, p) {
  pose(person.id + "-", p);
  const { travel, jump, turn } = { ...REST, ...p };
  const facing = Math.cos(turn * Math.PI / 180); // 1 = to the viewer, -1 = the back
  const svg = $(person.id).firstElementChild;
  svg.style.transform =
    `translate(${travel / 2.5}%, ${-jump / 3.25}%) scaleX(${Math.max(0.12, Math.abs(facing))})`;
  svg.classList.toggle("turned", facing < 0);
}

// Couples: two seconds after Santa appears the second time, everyone but the leader finds a partner.
// Two seconds after he appears the third time, everyone goes back and dances alone again.
// Left partner, right partner, middle of the couple in % of the stage, back row or not
const COUPLES = [
  ["woman0", "woman1", 8, false], ["woman2", "woman3", 24, true], ["woman4", "boy", 40, false],
  ["woman5", "woman6", 69, true], ["woman7", "woman8", 88, false],
];
const LEADER_SPOT = 54.5; // she dances alone between them
const PAIR_MS = 1500; // same as the transitions of .coupled and .apart
const santaBack = []; // when Santa appeared the second time, the third time...
let coupled = 0; // when the couples formed
let apart = 0; // when they parted

function place(id, spot, side, back) {
  const person = PEOPLE.find((one) => one.id === id);
  person.side = side; // -1 = left partner, 1 = right partner, 0 = alone
  $(id).style.setProperty("--move", `${spot - person.left}cqw`);
  $(id).style.setProperty("--beside", `${side * 24}%`); // the partners stand 120 drawing units apart
  $(id).style.setProperty("--row", back ? "7%" : "1%");
  $(id).style.setProperty("--depth", back ? 4 : 5);
}
place("leader", LEADER_SPOT, 0, false);
for (const [left, right, spot, back] of COUPLES) {
  place(left, spot, -1, back);
  place(right, spot, 1, back);
}
$("santa").addEventListener("animationiteration", () => santaBack.push(showTime()));

// Joins the inner hands of two partners at a point: x from the middle of the couple, y in the drawing.
// side: -1 = left partner, 1 = right partner; free = the outer hand, seen from the chest
function holdHands(body, side, [x, y], free) {
  const chest = torsoPoints([165 + body.hips[0], 238 + body.hips[1]], body.lean)(0, -84);
  const joined = [165 - side * 60 + x - (body.travel ?? 0) - chest[0], y - chest[1]];
  return { ...body, handL: side < 0 ? free : joined, handR: side < 0 ? joined : free };
}

// The partners sway. Every eight beats they lift the joined hands or lower them.
function pairSway(beat, side) {
  const sway = Math.sin(Math.PI * beat / 2);
  const lift = Math.max(0, Math.min(1, 0.5 - 1.5 * Math.cos(Math.PI * beat / 8)));
  const body = {
    hips: [10 * sway, -4 - 5 * Math.abs(Math.cos(Math.PI * beat / 2))], lean: 5 * sway, head: 6 * sway,
    footL: [0, -16 * up(sway)], footR: [0, -16 * up(-sway)],
  };
  return holdHands(body, side, [8 * sway, mix(188, 86, lift)], [side * mix(40, 80, lift), mix(50, -12, lift)]);
}

// They jump hand in hand, the arms fly up with every second jump
function pairJumps(beat, side) {
  const height = Math.abs(Math.sin(Math.PI * beat));
  const wide = (1 - Math.cos(Math.PI * beat)) / 2;
  const body = {
    hips: [0, 6 - 14 * height], lean: 0, head: 0, jump: 42 * height,
    footL: [-24 * wide, 0], footR: [24 * wide, 0],
  };
  return holdHands(body, side, [0, mix(190, 78, wide)], [side * mix(44, 62, wide), mix(50, -78, wide)]);
}

// One turns under the lifted hands of the other, then they change; four beats each
function pairTurns(beat, side) {
  const turner = Math.floor(beat / 4) % 2 ? -1 : 1;
  const part = beat % 4;
  const near = Math.min(1, 1.6 * Math.sin(Math.PI * part / 4));
  const t = Math.max(0, Math.min(1, (part - 0.6) / 2.8));
  const turning = side === turner;
  const body = {
    hips: [0, -7], lean: 0, head: 0, footL: [0, turning ? 0 : -10 * up(Math.sin(Math.PI * beat))], footR: [0, 0],
    turn: turning ? turner * 360 * t * t * (3 - 2 * t) % 360 : 0,
    travel: turning ? 0 : -side * 44 * near,
  };
  return holdHands(body, side, [turner * 60 * near, mix(130, 66, near)], [side * 42, 50]);
}

// Arms on each other's shoulders, kicking the outer legs up on every second beat
function pairKicks(beat, side) {
  const kick = up(Math.sin(Math.PI * beat));
  const hop = Math.abs(Math.sin(Math.PI * beat));
  const foot = [side * 80 * kick, -74 * kick];
  const body = {
    hips: [-side * 5 * kick, -6], lean: -side * 7 * kick, head: 0, jump: 14 * hop,
    footL: side < 0 ? foot : [0, 0], footR: side < 0 ? [0, 0] : foot,
  };
  return holdHands(body, side, [side * -28, 150], [side * 44, 48]);
}

// Hand in hand they run three big steps to the right and back, waving the free hand
function pairRun(beat, side) {
  const stride = Math.sin(Math.PI * beat);
  const swing = Math.cos(Math.PI * beat);
  const travel = 25 * Math.sin(Math.PI * beat / 3);
  const body = {
    hips: [0, -4 - 6 * Math.abs(stride)], lean: 6 * Math.cos(Math.PI * beat / 3), head: 0, travel,
    footL: [28 * stride, -26 * up(swing)], footR: [-28 * stride, -26 * up(-swing)],
  };
  return holdHands(body, side, [travel, 182], [side * (62 + 16 * stride), -56]);
}

const PAIR_DANCE = [pairSway, pairJumps, pairTurns, pairKicks, pairRun];
const STYLE_BEATS = 12; // 12 beats of the song = 5 seconds
function pairAt(beat, side) {
  const n = Math.floor(beat / STYLE_BEATS);
  const style = (k) => PAIR_DANCE[k % PAIR_DANCE.length];
  const now = style(n)(beat % STYLE_BEATS, side);
  return n ? blend(style(n - 1)(STYLE_BEATS - 0.001, side), now, beat % STYLE_BEATS / 0.6) : now;
}

function dancePeople(ms) {
  const time = player?.getCurrentTime?.() ?? 0;
  const walking = walkAt(ms / BEAT_MS);
  const allDance = PEOPLE.every((person) => person.came && ms - person.came > WALK_MS);
  const [second, third] = santaBack;
  if (!coupled && !third && allDance && ms - second > 2000) {
    coupled = ms;
    document.body.classList.add("coupled"); // style.css moves them to their partners
  }
  if (coupled && !apart && ms - third > 2000) {
    apart = ms;
    document.body.classList.replace("coupled", "apart");
  }
  const moving = coupled && ms - (apart || coupled) < PAIR_MS;
  for (const person of PEOPLE) {
    if (!person.came && time >= person.at) {
      person.came = ms;
      $(person.id).classList.add("in");
    }
    if (!person.came) continue;
    // Everyone counts from the first step of the leader, so they all keep the same beat.
    const dancing = ms - person.came > WALK_MS && !moving;
    const paired = dancing && coupled && !apart && person.side;
    const doing = paired ? "pair" : dancing ? "dance" : "walk";
    if (doing !== person.doing) Object.assign(person, { doing, since: ms, before: person.pose ?? walking });
    const target = paired ? pairAt((ms - coupled - PAIR_MS) / BEAT_MS, person.side)
      : dancing ? danceAt((ms - PEOPLE[0].came - WALK_MS) / BEAT_MS, person.id === "leader" ? LEADER_DANCE : DANCE) : walking;
    person.pose = blend(person.before, target, (ms - person.since) / 300);
    show(person, person.pose);
  }
}

// The end: everyone stands straight, bends down from the waist with one arm out, waits, and stands up again
const STRAIGHT = { hips: [0, -11], lean: 0, head: 0, footL: [0, 0], footR: [0, 0], handL: [-46, 58], handR: [46, 58], bow: 0 };
const BOW = { ...STRAIGHT, handL: [-100, 24], handR: [0, 38], bow: 1 };
async function takeBow() {
  await moveEveryone(STRAIGHT, 700);
  document.body.classList.add("bowing"); // style.css turns the faces down
  await moveEveryone(BOW, 900);
  await wait(1000);
  document.body.classList.remove("bowing");
  await moveEveryone(STRAIGHT, 900);
}

// Then they all walk off to the right together, clapping once on every beat
const LEAVE_MS = 6000; // same as the transition of .leaving .person.in
function walkAway() {
  document.body.classList.add("leaving");
  let start;
  requestAnimationFrame(function step(ms) {
    start ??= ms;
    if (ms - start > LEAVE_MS) return PEOPLE.forEach((person) => $(person.id).classList.remove("in"));
    const beat = (ms - start) / BEAT_MS;
    const apart = 5 + 32 * Math.abs(Math.sin(Math.PI * beat));
    const clapping = { ...walkAt(beat), handL: [-apart, 8], handR: [apart, 8] };
    PEOPLE.forEach((person) => show(person, clapping));
    requestAnimationFrame(step);
  });
}

function moveEveryone(target, duration) {
  const people = PEOPLE.filter((person) => person.pose).map((person) => ({ person, from: person.pose }));
  return new Promise((done) => {
    let start;
    requestAnimationFrame(function step(ms) {
      start ??= ms;
      const t = Math.min(1, (ms - start) / duration);
      for (const { person, from } of people) {
        person.pose = blend(from, target, t);
        show(person, person.pose);
      }
      if (t < 1) requestAnimationFrame(step);
      else done();
    });
  });
}

// Seconds of the song in which words are sung; measure again if VIDEO_ID changes.
const WORDS = [
  [12.6, 14.1], [15.7, 17.3], [19, 23.4], [25.5, 27], [28.6, 30.1], [31.9, 36.2],
  [37.9, 40.7], [41.1, 43.8], [44.3, 46.6], [47.1, 50.3], [50.8, 53.6], [54.1, 56.8],
  [57.3, 59.6], [60.1, 63.9], [64.7, 66.2], [67.8, 69.3], [71, 75.5], [77.6, 79.1],
  [80.7, 82.2], [83.9, 88.3], [89.8, 92.6], [93.1, 95.8], [96.3, 98.6], [99.1, 102.3],
  [102.8, 105.6], [106.1, 108.7], [109.3, 111.5], [112.1, 115.4], [116.3, 117.8], [119.4, 120.9],
  [122.5, 127.1], [129.1, 130.6], [132.2, 133.7], [135.5, 139.8], [141.3, 144.1], [144.7, 147.3],
  [147.8, 150.1], [150.6, 153.8], [154.4, 157.1], [157.7, 160.3], [160.8, 162.7], [163.2, 167],
  [167.8, 169.3], [170.9, 172.1],
];
function wordsNow() {
  // YouTube loads later than the page, so the player may not exist yet
  if (!player?.getPlayerState || player.getPlayerState() !== YT.PlayerState.PLAYING) return false;
  const time = player.getCurrentTime();
  return WORDS.some(([from, to]) => time >= from && time < to);
}

// Candies Santa drops from the reindeer sleigh. They land on the snow, lie there and fade away.
const CANDIES = [
  // Wrapped candy
  (color) => `<path d="M10 20 L1 11 Q5 20 1 29Z M30 20 L39 11 Q35 20 39 29Z" fill="${color}"/><circle cx="20" cy="20" r="11" fill="${color}"/><path d="M14 12 Q20 20 15 29 M22 10 Q28 20 23 30" fill="none" stroke="#fff" stroke-width="3.5"/>`,
  // Candy cane
  (color) => `<path d="M15 36 V14 Q15 5 23 5 Q31 5 31 14" fill="none" stroke-width="11"/><path d="M15 36 V14 Q15 5 23 5 Q31 5 31 14" fill="none" stroke="#fff" stroke-width="6.5"/><path d="M15 36 V14 Q15 5 23 5 Q31 5 31 14" fill="none" stroke="${color}" stroke-width="6.5" stroke-linecap="butt" stroke-dasharray="5 5"/>`,
  // Lollipop
  (color) => `<path d="M20 24 V38" stroke-width="7"/><path d="M20 24 V37" stroke="#fff" stroke-width="3"/><circle cx="20" cy="15" r="12" fill="${color}"/><path d="M20 15 Q24 11 26 16 Q25 23 18 22 Q11 19 14 11 Q18 6 24 7" fill="none" stroke="#fff" stroke-width="2.5"/>`,
];
function dropCandy() {
  const scene = $("scene").getBoundingClientRect();
  const santa = $("santa").getBoundingClientRect();
  const x = santa.x - scene.x + santa.width * between(0.05, 0.3); // under the sleigh, not the reindeer
  if (!document.querySelector("#title.on") || x < 0 || x > scene.width - 40) return;
  const candy = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  candy.setAttribute("viewBox", "0 0 40 40");
  candy.setAttribute("class", "candy");
  candy.innerHTML = pick(CANDIES)(pick(["#ff4d5e", "#2f9e62", "#ff6fb5", "#8e5be8", "#ff9a2e", "#2f8fe0"]));
  const top = scene.height * between(0.84, 0.93);
  const fall = santa.y - scene.y + santa.height * 0.75 - top;
  const turn = between(-60, 60);
  candy.style.cssText = `left:${x}px;top:${top}px`;
  $("tree").before(candy);
  candy.animate([
    { transform: `translateY(${fall}px) rotate(${turn * 6}deg)`, easing: "ease-in" },
    { transform: `rotate(${turn}deg)`, offset: 0.3, easing: "ease-out" },
    { transform: `translateY(-14px) rotate(${turn}deg)`, offset: 0.33, easing: "ease-in" },
    { transform: `rotate(${turn}deg)`, offset: 0.36 },
    { transform: `rotate(${turn}deg)`, opacity: 1, offset: 0.9 },
    { transform: `rotate(${turn}deg)`, opacity: 0 },
  ], 8000).onfinish = () => candy.remove();
}

// The sled circles the tree: in front of it for half the lap, behind it for the other half.
let previous = 0;
let nextCandy = 0;
let hurry = 0; // extra time added to the sled's lap
function animate(now) {
  if (songOver) return;
  if (pausedAt) return void requestAnimationFrame(animate);
  const ms = now - pausedFor;
  const passed = Math.max(0, Math.min(ms - previous, 50));
  if (celebrating) drawFireworks(passed / 1000);
  previous = ms;
  pose("", poseAt(ms / BEAT_MS));
  dancePeople(ms);
  document.body.classList.toggle("singing", wordsNow());
  ride(calm ? 1000 : ms);

  // When the boy comes in, he rushes behind the tree (3 seconds at most) and stays hidden there.
  const leaving = $("boy").classList.contains("in");
  if (leaving) hurry += $("snowman").classList.contains("gone") ? -passed : passed * 5; // once hidden he stands still
  const lap = (ms + hurry) / 2600;
  const angle = lap + 0.5 * Math.cos(lap); // slower in front, faster behind, so the dance is easy to see
  const depth = Math.sin(angle); // 1 = nearest to the viewer, -1 = farthest
  const { clientWidth: w, clientHeight: h } = $("scene");
  const x = Math.cos(angle) * Math.min((w - $("snowman").offsetWidth) / 2, h * 0.5);
  // The sled is drawn facing left. It travels left in front and right behind, turning at the ends.
  const facing = Math.max(-1, Math.min(1, depth * 4));
  $("snowman").style.transform =
    `translateX(-50%) translate(${x}px, ${depth * h * 0.04}px) scale(${1 + depth * 0.15}) scaleX(${facing})`;
  $("snowman").style.zIndex = depth > 0 ? 3 : 1;
  if (leaving && depth < 0 && Math.abs(Math.cos(angle)) < 0.15) $("snowman").classList.add("gone");
  if (!calm && ms > nextCandy && !$("boy").classList.contains("in")) { // no more candies once the boy is here
    dropCandy();
    nextCandy = ms + 450;
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// Music. Browsers usually block sound until the visitor clicks, so we try to
// autoplay and keep the present on screen as the click that starts the song.
let player;
let ready = false;
let opened = false;
let songOver = false;
const SONG_END = 116; // 1:56, in seconds

function showMusicError() {
  $("music-error").innerHTML =
    `The song could not load here. <a href="https://www.youtube.com/watch?v=${VIDEO_ID}" target="_blank" rel="noopener">Play it on YouTube</a>`;
  $("music-error").hidden = false;
}

window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("player", {
    videoId: VIDEO_ID,
    playerVars: { autoplay: 1, loop: 1, playlist: VIDEO_ID, playsinline: 1 },
    events: {
      onReady() {
        ready = true;
        if (opened) player.playVideo();
      },
      onStateChange({ data }) {
        const playing = data === YT.PlayerState.PLAYING;
        if (playing) {
          $("start").hidden = true;
          startShow();
          resumeShow();
        }
        if (data === YT.PlayerState.PAUSED) pauseShow();
      },
      onError: showMusicError,
    },
  });
};

// A timer and not animate(), because browsers stop animate() while the page is in a background tab
const ending = setInterval(() => {
  if ((player?.getCurrentTime?.() ?? 0) < SONG_END) return;
  clearInterval(ending);
  endShow();
}, 200);

// Everything stops, Santa disappears, the people bow, the star says thank you and the people leave
async function endShow() {
  resumeShow(); // in case the visitor paused and then jumped to the end
  songOver = true; // stops animate() and the swapping toys
  celebrating = false; // a tap on the sky sends no more rockets
  player.pauseVideo();
  document.body.classList.remove("singing", "coupled"); // for the bow everyone goes back to the own place
  document.body.classList.add("over");
  $("hint").textContent = "";
  for (const toy of document.querySelectorAll(".toy")) {
    if (!toy.classList.contains("open")) toy.click();
    if (!toy.classList.contains("heart")) toy.click(); // every toy ends as a heart
  }
  for (const animation of document.getAnimations()) {
    if (!(animation instanceof CSSTransition)) animation.pause();
  }
  await takeBow();
  sayThanks();
  walkAway();
}

$("start").onclick = () => {
  opened = true;
  $("start").hidden = true;
  startShow();
  if (ready) player.playVideo();
};

const api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
api.onerror = showMusicError;
document.head.append(api);
