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
async function startShow() {
  if (showStarted) return;
  showStarted = true;
  for (let n = 10; n > 0; n--) {
    $("countdown").replaceChildren(...[...String(n)].map((digit) => figure(digit)));
    await new Promise((done) => setTimeout(done, 1000));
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
  toy.style.cssText = `left:${x / 4}%;top:${y / 5.6}%;--color:${color};--ink:${ink};--letters:${letters}`;
  toy.onclick = () => {
    // First click: the name. After that each click swaps the name and a heart.
    const heart = toy.textContent === name;
    toy.classList.add("open");
    toy.style.zIndex = ++topToy; // opened toys touch: the last one clicked stays in front
    toy.classList.toggle("heart", heart);
    toy.textContent = heart ? "♥\uFE0E" : name;
    toy.ariaLabel = heart ? `${name}: heart` : name;
  };
  $("tree").append(toy);
});

// The star says thank you
$("star-button").onclick = () => {
  $("thanks").textContent = "Thank You";
  $("thanks").getAnimations().forEach((a) => a.cancel());
  $("thanks").animate([
    { opacity: 0, transform: "translate(-50%, 60%) scale(.2)" },
    { opacity: 1, transform: "translate(-50%, 0) scale(1.15)", offset: 0.08 },
    { opacity: 1, transform: "translate(-50%, 0)", offset: 0.12 },
    { opacity: 1, transform: "translate(-50%, 0)", offset: 0.9 },
    { opacity: 0, transform: "translate(-50%, 0)" },
  ], 5000).onfinish = () => { $("thanks").textContent = ""; };
};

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

function dance(ms) {
  const p = poseAt(ms / BEAT_MS);
  const hips = [165 + p.hips[0], 238 + p.hips[1]];
  const onTorso = torsoPoints(hips, p.lean);
  const chest = onTorso(0, -84);
  const handL = at(chest, p.handL);
  const handR = at(chest, p.handR);

  $("torso").setAttribute("transform", `translate(${hips}) rotate(${p.lean})`);
  $("head").setAttribute("transform", `translate(0 -134) rotate(${p.head} 0 30)`);
  drawLimb("leg-l", "boot-l", [hips[0] - 14, hips[1] + 6], at([147, 327], p.footL), 47, 1, () => "");
  drawLimb("leg-r", "boot-r", [hips[0] + 14, hips[1] + 6], at([183, 327], p.footR), 47, -1, () => "scale(-1 1)");
  drawLimb("arm-l", "hand-l", onTorso(-33, -86), handL, 40, elbow(handL, chest), (deg) => `rotate(${deg})`);
  drawLimb("arm-r", "hand-r", onTorso(33, -86), handR, 40, -elbow(handR, chest), (deg) => `rotate(${deg}) scale(1 -1)`);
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
function animate(ms) {
  if (celebrating) drawFireworks(Math.min(ms - previous, 50) / 1000);
  previous = ms;
  dance(ms);
  ride(calm ? 1000 : ms);

  const lap = ms / 2600;
  const angle = lap + 0.5 * Math.cos(lap); // slower in front, faster behind, so the dance is easy to see
  const depth = Math.sin(angle); // 1 = nearest to the viewer, -1 = farthest
  const { clientWidth: w, clientHeight: h } = $("scene");
  const x = Math.cos(angle) * Math.min((w - $("snowman").offsetWidth) / 2, h * 0.5);
  // The sled is drawn facing left. It travels left in front and right behind, turning at the ends.
  const facing = Math.max(-1, Math.min(1, depth * 4));
  $("snowman").style.transform =
    `translateX(-50%) translate(${x}px, ${depth * h * 0.04}px) scale(${1 + depth * 0.15}) scaleX(${facing})`;
  $("snowman").style.zIndex = depth > 0 ? 3 : 1;
  if (!calm && ms > nextCandy) {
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
        document.body.classList.toggle("singing", playing);
        if (playing) {
          $("start").hidden = true;
          startShow();
        }
      },
      onError: showMusicError,
    },
  });
};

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
