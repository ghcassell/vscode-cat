// The cats. Luci: a black ragdoll with green-yellow eyes, a white bib, white feet
// (black right down to them) and a white chin with an off-centre black blob.
// Lili: a fluffy calico tabby with tufted ears, green eyes, a white blaze and ruff,
// ginger striped legs in white socks and a smoky tail. What differs is in COATS.
// Every part that moves gets its own id/class so the stylesheet can play with it.
//
// pose "sit"   — the sidebar cat, sitting on the floor.
// pose "cling" — the same cat hanging off the screen by its front claws, with
//                extra room above the head for the raised paws.

// A filled path tracing a quadratic curve from `root` through control `ctrl` to
// `tip`, `rootWidth` thick at the root and narrowing to `tipWidth` at the tip,
// with round ends. Used for hairs (whiskers, brow) that thin out away from the head.
function taperedHair(root, ctrl, tip, rootWidth, tipWidth, steps = 12) {
  const left = [];
  const right = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = 1 - t;
    const x = s * s * root[0] + 2 * s * t * ctrl[0] + t * t * tip[0];
    const y = s * s * root[1] + 2 * s * t * ctrl[1] + t * t * tip[1];
    const dx = 2 * s * (ctrl[0] - root[0]) + 2 * t * (tip[0] - ctrl[0]);
    const dy = 2 * s * (ctrl[1] - root[1]) + 2 * t * (tip[1] - ctrl[1]);
    const len = Math.hypot(dx, dy) || 1;
    const half = (rootWidth + (tipWidth - rootWidth) * t) / 2;
    const nx = (-dy / len) * half;
    const ny = (dx / len) * half;
    left.push(`${(x + nx).toFixed(2)} ${(y + ny).toFixed(2)}`);
    right.push(`${(x - nx).toFixed(2)} ${(y - ny).toFixed(2)}`);
  }
  const r0 = (rootWidth / 2).toFixed(2);
  const r1 = (tipWidth / 2).toFixed(2);
  return `M${left.join(" L")} A${r1} ${r1} 0 0 0 ${right[steps]}` +
    ` L${right.slice(0, steps).reverse().join(" L")} A${r0} ${r0} 0 0 0 ${left[0]} Z`;
}

// A straight tapered hair: the control point sits halfway along.
function taperedLine(root, tip, rootWidth, tipWidth) {
  const mid = [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2];
  return taperedHair(root, mid, tip, rootWidth, tipWidth, 1);
}

/* ---------- fur ---------- */

// Seeded, so the cat has the same coat every time it is drawn.
function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BLACK_FUR = ["#0d0c11", "#17161c", "#24232b", "#35333e", "#504d5b"];
const WHITE_FUR = ["#aeb4c4", "#cdd2de", "#e4e7ef", "#f6f7fb", "#ffffff"];
const CREAM_FUR = ["#c9b8a8", "#e0d3c6", "#f0e8df", "#faf6f1", "#ffffff"];
const GINGER_FUR = ["#8f5518", "#b37425", "#cb9138", "#dfae5c", "#f0cf94"];
const RUST_FUR = ["#6f3d12", "#864f19", "#9d6322", "#b3772d", "#c78c3f"];
const SAND_FUR = ["#b98b4e", "#d1a96a", "#e5c68f", "#f1ddb7", "#faeed8"];
const TABBY_FUR = ["#55351a", "#7d5325", "#a67434", "#c6974e", "#dfba7c"];
const DARK_FUR = ["#150f0d", "#231916", "#35271f", "#4c392c", "#69513e"];
const SMOKE_FUR = ["#1d1b1f", "#2f2c31", "#464248", "#656067", "#8d878e"];

// Lili's markings: which fur grows at a point on her head, body and legs.
function liliHead(x, y) {
  const d = Math.abs(x - 100);
  if (y < 43 + d * 0.12 && d < 32) return DARK_FUR; // crown
  if (d < 17 && y < 64) return GINGER_FUR;
  if (y > 108) return CREAM_FUR; // jaw, blending into the ruff
  return y > 98 ? GINGER_FUR : TABBY_FUR;
}

function liliBody(x, y) {
  const inside = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  // a dark shoulder on one side, and a dark patch on each hip
  if (inside(68, 130, 16, 15) || inside(54, 161, 9, 9) || inside(147, 162, 7, 9)) return DARK_FUR;
  return y > 150 ? SAND_FUR : GINGER_FUR;
}

function liliLeg(x, y) {
  if (y > 157) return CREAM_FUR; // socks
  if (x < 100 && y < 143) return DARK_FUR;
  return Math.sin(y * 0.75) > 0.45 ? RUST_FUR : GINGER_FUR;
}

// Streaks drawn over her head fur: [palette, hairs, curve, radius, mirrored too].
const LILI_STREAKS = [
  // the dark crown, dipping to a point between the ears
  [DARK_FUR, 70, [[90, 46], [86, 43], [82, 40], [78, 38]], 4, true],
  [DARK_FUR, 60, [[98, 45], [98, 42], [98, 38], [98, 35]], 6],
  // the ginger flame above the blaze, and the darker streaks through it
  [GINGER_FUR, 60, [[92, 61], [90, 56], [89, 50], [88, 45]], 5],
  [GINGER_FUR, 80, [[105, 61], [105, 54], [105, 49], [105, 43]], 6],
  [DARK_FUR, 26, [[97, 55], [97, 50], [96, 45], [95, 40]], 1.3],
  [RUST_FUR, 22, [[110, 60], [112, 56], [113, 50], [113, 46]], 1.4],
  [RUST_FUR, 18, [[90, 60], [88, 57], [87, 52], [86, 49]], 1.2],
  // tabby stripes sweeping back from the eyes
  [DARK_FUR, 40, [[66, 60], [61, 54], [58, 51], [55, 50]], 2, true],
  [DARK_FUR, 46, [[61, 79], [57, 79], [52, 80], [48, 83]], 2, true],
  [DARK_FUR, 46, [[68, 94], [62, 95], [56, 97], [52, 101]], 2, true]
];

function streakFur(rnd, streaks, density) {
  return streaks.map(([palette, count, curve, radius, both]) => {
    const draw = (c) => furAlong(rnd, palette, count * density, c, radius, 6);
    return draw(curve) + (both ? draw(curve.map(([x, y]) => [200 - x, y])) : "");
  }).join("");
}

// Fur entries are a palette, or a function from a point to the palette there.
const COATS = {
  luci: {
    label: "A black ragdoll cat with a white bib",
    head: BLACK_FUR, body: BLACK_FUR, leg: BLACK_FUR, arm: BLACK_FUR, foot: BLACK_FUR, tail: BLACK_FUR,
    white: WHITE_FUR,
    skin: "#1b1a21", // under the fur of the ears, legs and eyelids
    footSkin: "#1b1a21",
    tailSkin: "#17161c",
    furG: ["#34323c", "#1d1c23", "#0f0e13"],
    puffG: ["#454350", "#24232b"],
    eyeG: ["#f9fb9e", "#f0ea3c", "#cdc829", "#6c6d17"],
    spokes: "rgb(255, 255, 28)",
    pupil: [4.4, 11],
    mouth: "#060609",
    bibWidth: 26,
    bibShadow: ["#a9a7b2", "#bcbac4", "#cfcdd6"], // fills the gaps so black doesn't speckle the white
    earG: ["#8a6873", "#33282f"],
    earTufts: ["#57505c", "#7d7480", "#a79fa9"],
    noseG: ["#eeb0ba", "#b8707f"],
    shut: "#a9a6b4",
    earEdge: BLACK_FUR,
    earHeight: 1,
    fluff: 1, // hair length
    thick: 1, // hair count
    chinBlob: true,
    brow: true
  },
  lili: {
    label: "A fluffy calico tabby cat with a white ruff and tufted ears",
    head: liliHead, body: liliBody, leg: liliLeg, foot: CREAM_FUR, tail: SMOKE_FUR,
    arm: (x, y) => (y < 22 ? CREAM_FUR : Math.sin(y * 0.4) > 0.5 ? DARK_FUR : GINGER_FUR),
    white: CREAM_FUR,
    skin: "#8a5c2a",
    footSkin: "#f0e8df",
    tailSkin: "#2f2c31",
    tailFlecks: GINGER_FUR, // a little gold scattered through the smoke
    furG: ["#bb8840", "#8a5c2a", "#55351a"],
    puffG: ["#ffffff", "#f6f1ea"],
    eyeG: ["#4f7a45", "#7da352", "#c3cc74", "#8b9a48"],
    spokes: "rgb(226, 232, 150)",
    pupil: [7.2, 8.6],
    liner: "#e3b468", // pale fur ringing the eyes
    mouth: "#8a4348",
    bibWidth: 37,
    earG: ["#d9b3ab", "#a87f74"],
    earTufts: ["#d8cbc0", "#efe6dd", "#ffffff"],
    noseG: ["#f79aa4", "#d9667a"],
    shut: "#2a1a12",
    earEdge: TABBY_FUR,
    earHeight: 1.18,
    fluff: 1.6,
    thick: 1.8, // enough hairs to keep the patches crisp
    blaze: true,
    ruff: true,
    streaks: LILI_STREAKS,
    // long hairs on the ear tips: one ginger, one dark
    earTips: [GINGER_FUR, DARK_FUR]
  }
};

// `count` tapered hairs. `place(rnd)` returns { x, y, angle, len, light }, with
// light 0..1 picking the shade. Hairs of one shade share a single path, which
// keeps the DOM tiny however thick the coat is. `coat` is a palette, or a function
// from a point to one.
function fur(rnd, coat, count, width, place) {
  const layers = new Map(); // palette -> one path per shade
  for (let i = 0; i < count; i++) {
    const h = place(rnd);
    const a = h.angle + (rnd() - 0.5) * 0.5;
    const len = h.len * (0.7 + rnd() * 0.6);
    const bend = (rnd() - 0.5) * len * 0.35;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const mx = h.x + cos * len * 0.5 - sin * bend;
    const my = h.y + sin * len * 0.5 + cos * bend;
    const wx = -sin * width * 0.5;
    const wy = cos * width * 0.5;
    const p = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const tip = p(h.x + cos * len, h.y + sin * len);
    const shades = typeof coat === "function" ? coat(h.x, h.y) : coat;
    const shade = Math.floor((h.light + (rnd() - 0.5) * 0.55) * shades.length);
    if (!layers.has(shades)) layers.set(shades, shades.map(() => ""));
    const paths = layers.get(shades);
    paths[Math.max(0, Math.min(shades.length - 1, shade))] +=
      `M${p(h.x + wx, h.y + wy)}Q${p(mx + wx, my + wy)} ${tip}` +
      `Q${p(mx - wx, my - wy)} ${p(h.x - wx, h.y - wy)}Z`;
  }
  return [...layers].map(([shades, paths]) =>
    paths.map((d, i) => (d ? `<path d="${d}" fill="${shades[i]}" />` : "")).join("")).join("");
}

// Hairs growing off a cubic curve (tail, raised arms), swept towards its end.
function furAlong(rnd, coat, count, [a, b, c, d], radius, len) {
  return fur(rnd, coat, count, 1.5, () => {
    const t = rnd();
    const s = 1 - t;
    const at = (k) => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k];
    const slope = (k) => s * s * (b[k] - a[k]) + 2 * s * t * (c[k] - b[k]) + t * t * (d[k] - c[k]);
    const heading = Math.atan2(slope(1), slope(0));
    const side = rnd() * 2 - 1;
    return {
      x: at(0) - Math.sin(heading) * side * radius,
      y: at(1) + Math.cos(heading) * side * radius,
      angle: heading + side * 0.7,
      len,
      light: 0.5 - Math.abs(side) * 0.15
    };
  });
}

// Half the body's width at height y.
function bodyHalf(y) {
  return y < 160 ? 48 * Math.sqrt(1 - ((160 - y) / 70) ** 2) : 48 - (y - 160) * 0.3;
}

function bodyFur(rnd, coat, density) {
  const hair = (side, y, len) => ({
    x: 100 + side * bodyHalf(y),
    y,
    angle: Math.PI / 2 - side * 0.5,
    len,
    light: 0.42 - side * 0.14 - (y - 95) / 420
  });
  return (
    fur(rnd, coat.body, 520 * coat.thick * density, 1.5, () => hair(rnd() * 1.9 - 0.95, 96 + rnd() * 80, 11 * coat.fluff)) +
    fur(rnd, coat.body, 110 * density, 1.8, () => hair(rnd() < 0.5 ? -0.97 : 0.97, 104 + rnd() * 70, 10 * coat.fluff))
  );
}

// The bib: long white chest hair, widest under the chin and dropping to a
// narrow point between the front legs.
function bibFur(rnd, coat, density) {
  return fur(rnd, coat.white, 520 * density, 1.9, () => {
    const t = rnd() ** 1.3;
    const side = rnd() * 2 - 1;
    return {
      x: 100 + side * (coat.bibWidth * (1 - t) + 1),
      y: 110 + t * 46,
      angle: Math.PI / 2 - side * 0.55,
      len: 13,
      light: 0.8 - Math.abs(side) * 0.3 - t * 0.15
    };
  });
}

// Lili's ruff: a thick white collar sweeping out past the shoulders.
function ruffFur(rnd, density) {
  return fur(rnd, CREAM_FUR, 620 * density, 2.2, () => {
    const side = rnd() * 2 - 1;
    const t = rnd();
    return {
      x: 100 + side * (50 - t * 12),
      y: 105 + t * 30 * (1 - Math.abs(side) * 0.5),
      angle: Math.PI / 2 - side * 1.05,
      len: 15,
      light: 0.85 - Math.abs(side) * 0.2 - t * 0.2
    };
  });
}

function pawFur(rnd, coat, density, cx, cy, rx, ry) {
  return fur(rnd, coat.white, 75 * density, 1.1, () => {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 0.92;
    const dy = Math.sin(a) * r;
    return {
      x: cx + Math.cos(a) * r * rx,
      y: cy + dy * ry,
      angle: Math.PI / 2 - Math.cos(a) * r * 0.9,
      len: 3.6,
      light: 0.75 - dy * 0.3
    };
  });
}

// Short on the nose, longer towards the cheeks, always lying away from the nose.
function headFur(rnd, coat, density) {
  const hair = (a, r, extra) => {
    const x = 100 + Math.cos(a) * r * 50;
    const y = 79 + Math.sin(a) * r * 43;
    const cheek = Math.max(0, Math.abs(x - 100) / 50 - 0.55) * Math.max(0, (y - 72) / 30);
    return {
      x,
      y,
      angle: Math.atan2(y - 92 + cheek * 26, x - 100),
      len: 3 + Math.hypot(x - 100, y - 92) * 0.09 + cheek * 18 + extra,
      light: 0.5 - (x - 100) / 260 - (y - 60) / 170
    };
  };
  return (
    fur(rnd, coat.head, 760 * coat.thick * density, 1.2, () => hair(rnd() * Math.PI * 2, Math.sqrt(rnd()) * 0.96, 0)) +
    fur(rnd, coat.head, 190 * density, 1.6, () => hair(rnd() * Math.PI * 2, 0.96, 1.5 * coat.fluff ** 3))
  );
}

// Lili's white blaze, widening from between her brows into the muzzle.
function blazeMarkup(rnd, density) {
  return `<path d="M100 55 C 97 63, 94 74, 92 86 C 80 91, 72 99, 74 108 C 78 121, 122 121, 126 108
             C 128 99, 120 91, 108 86 C 106 74, 103 63, 100 55 Z" fill="#f0e8df" />
    ${fur(rnd, CREAM_FUR, 300 * density, 1.3, () => {
      const y = 57 + Math.sqrt(rnd()) * 58;
      const side = rnd() * 2 - 1;
      const half = y < 88 ? 1 + (y - 55) * 0.22 : 24;
      // up the blaze, out over the cheeks
      const angle = y < 88 ? -Math.PI / 2 + side * 0.5 : Math.atan2(y - 94, side * 24);
      return { x: 100 + side * half, y, angle, len: y < 88 ? 5 : 6, light: 0.85 - Math.abs(side) * 0.2 };
    })}
    ${ellipse(100, 89, 5, 7, "rgba(240, 200, 192, .45)")}`;
}

// The white chin, running down into the bib; Luci has a black blob just off centre.
function chinMarkup(rnd, coat, density) {
  return `<path d="M100 107.5 C 106 110, 112 115, 114 121 Q 100 127 86 121 C 88 115, 94 110, 100 107.5 Z" fill="#e4e7ef" />
    ${fur(rnd, coat.white, 150 * density, 1.2, () => {
      const t = rnd();
      const side = rnd() * 2 - 1;
      return {
        x: 100 + side * (3 + t * 11),
        y: 110 + t * 11,
        angle: Math.PI / 2 - side * 0.6,
        len: 4 + t * 4,
        light: 0.85 - Math.abs(side) * 0.2
      };
    })}
    ${coat.chinBlob ? chinBlob(rnd, density) : ""}`;
}

function chinBlob(rnd, density) {
  return `${ellipse(104.5, 115, 4.2, 3.6, "#17161c")}
    ${fur(rnd, BLACK_FUR, 40 * density, 1.1, () => {
      const a = rnd() * Math.PI * 2;
      return { x: 104.5 + Math.cos(a) * 3.4, y: 115 + Math.sin(a) * 2.8, angle: Math.PI / 2 - Math.cos(a) * 0.6, len: 3, light: 0.25 };
    })}`;
}

/* ---------- face ---------- */

// Both ears and both eyes are drawn on the left; `m` mirrors x for the right.
const mirror = (right) => (x) => (right ? 200 - x : x);

function earMarkup(rnd, coat, density, right) {
  const m = mirror(right);
  const h = (y) => 60 - (60 - y) * coat.earHeight;
  const up = right ? -1.25 : -1.89;
  const edge = fur(rnd, coat.earEdge, 90 * density, 1.2, () => {
    // along the outer or the inner edge, root to tip
    const t = rnd();
    const outer = rnd() < 0.5;
    const x = outer ? 55 + t * 6 : 94 - t * 30;
    const y = outer ? 54 - t * 36 : 42 - t * 25;
    return { x: m(x), y: h(y), angle: up, len: 6, light: right ? 0.35 : 0.5 };
  });
  const tufts = fur(rnd, coat.earTufts, 34 * density, 1, () => ({
    x: m(64 + rnd() * 18),
    y: 50 - rnd() * 6,
    angle: -Math.PI / 2 + (right ? -1 : 1) * (rnd() * 0.5 - 0.35),
    len: 15,
    light: rnd()
  }));
  // long hairs standing up off the tip, and white ones sweeping out past the edge
  const tip = !coat.earTips ? "" : fur(rnd, coat.earTips[right ? 1 : 0], 26 * density, 1.1, () => ({
    x: m(60 + rnd() * 5), y: h(17 + rnd() * 4), angle: up, len: 15, light: 0.35
  })) + fur(rnd, coat.earTufts, 46 * density, 0.9, () => {
    const t = rnd(); // fanning from straight up to straight out
    return {
      x: m(82 - t * 14), y: 46 - rnd() * 7 + t * 3,
      angle: -Math.PI / 2 + (right ? 1 : -1) * (0.25 + t * 1.25),
      len: 17 + t * 7, light: 0.3 + rnd() * 0.6
    };
  });
  return `
    <g class="ear ear-${right ? "r" : "l"}">
      <path d="M${m(53)} ${h(60)} C ${m(53)} ${h(40)}, ${m(55)} ${h(24)}, ${m(60)} ${h(14)} Q ${m(62)} ${h(11)}, ${m(65)} ${h(14)}
               C ${m(76)} ${h(22)}, ${m(88)} ${h(32)}, ${m(97)} ${h(44)} Z" fill="${coat.skin}" />
      ${edge}
      <path d="M${m(61)} ${h(54)} C ${m(60)} ${h(40)}, ${m(61)} ${h(30)}, ${m(64)} ${h(22)} C ${m(72)} ${h(28)}, ${m(80)} ${h(36)}, ${m(86)} ${h(45)} Z"
            fill="url(#earG)" />
      ${tufts}${tip}
    </g>`;
}

function eyeMarkup(coat, right, alert) {
  const m = mirror(right);
  const side = right ? "R" : "L";
  const cx = m(79);
  const [prx, pry] = alert ? COATS.luci.pupil : coat.pupil; // the takeover stretches this one round
  // fine spokes in the iris, from the pupil out
  let spokes = "";
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r = i % 2 ? 11 : 13;
    spokes += `M${(cx + Math.cos(a) * 5).toFixed(1)} ${(76 + Math.sin(a) * 6).toFixed(1)}` +
      `L${(cx + Math.cos(a) * r).toFixed(1)} ${(76 + Math.sin(a) * r).toFixed(1)}`;
  }
  return `
      <g class="eye eye-${right ? "r" : "l"}">
        ${coat.liner ? `<path class="rim" d="${eyeShape(m)}" fill="none" stroke="${coat.liner}" stroke-width="8" opacity=".8" />` : ""}
        <path class="rim" d="${eyeShape(m)}" fill="#08080b" stroke="#08080b" stroke-width="4" stroke-linejoin="round" />
        <g class="eyeball" clip-path="url(#eyeClip${side})">
          <circle class="sclera" cx="${cx}" cy="76" r="15" fill="url(#eyeG)" />
          <path d="${spokes}" stroke="${coat.spokes}" stroke-width=".6" opacity=".5" />
          <ellipse class="pupil" cx="${cx}" cy="76" rx="${prx}" ry="${pry}" fill="#060609" />
          <!-- the brow's shadow across the top of the eye -->
          <path d="M60 58 H140 V66 Q 120 70 100 66 Q 80 70 60 66 Z" fill="#000" opacity=".28" />
          <circle class="glint" cx="${cx - 4.5}" cy="70" r="2.7" fill="#fff" opacity=".95" />
          <circle class="glint-sm" cx="${cx + 4.5}" cy="82" r="1.3" fill="#fff" opacity=".5" />
          <!-- upper lid: sits above the eye and slides down over it -->
          <path class="lid" d="M${cx - 17} 57 h34 v33 q -17 10 -34 0 Z" fill="${coat.skin}" />
        </g>
        <path class="shut" d="M${cx - 12} 76 q 12 9 24 0" stroke="${coat.shut}" stroke-width="2"
              fill="none" stroke-linecap="round" />
      </g>`;
}

// A wide, rounded almond.
function eyeShape(m) {
  return `M${m(64.5)} 76 C ${m(67)} 59, ${m(87)} 57, ${m(93.5)} 79 C ${m(88)} 94, ${m(69)} 93, ${m(64.5)} 76 Z`;
}

const TAIL = [[134, 176], [172, 186], [190, 158], [180, 108]];

const ellipse = (cx, cy, rx, ry, fill) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" />`;

// Four toes side by side, the middle two in front. `rise` lifts the outer ones.
function toes(cx, cy, rx, ry, rise) {
  return [-1.5, 1.5, -0.5, 0.5].map((k) => {
    const x = cx + k * rx * 1.45;
    const y = cy + (Math.abs(k) > 1 ? rise : 0);
    // a soft shadow under each toe's edge is what separates it from its neighbour
    return ellipse(x, y, rx + 0.7, ry + 0.5, "#8f96a9") + ellipse(x, y, rx, ry, "url(#toeG)");
  }).join("");
}

// A white foot on the floor, seen from the front. Luci has no socks: the leg is
// black right down to the toes.
function standingPaw(rnd, coat, density, cx) {
  return `${ellipse(cx, 169, 12.5, 11, coat.footSkin)}
      ${toes(cx, 179, 5, 6.2, -1.3)}
      ${fur(rnd, coat.foot, 90 * density, 1.5, () => {
        // the fur of the leg, just brushing the tops of the toes
        const side = rnd() * 2 - 1;
        return { x: cx + side * 12, y: 157 + rnd() * 9, angle: Math.PI / 2 - side * 0.15, len: 8, light: 0.4 };
      })}`;
}

function legFur(rnd, coat, density, cx) {
  return fur(rnd, coat.leg, 130 * density, 1.5, () => {
    const side = rnd() * 2 - 1;
    return {
      x: cx + side * 11.5,
      y: 135 + rnd() * 25,
      angle: Math.PI / 2 - side * 0.12,
      len: 9,
      light: 0.55 - Math.abs(side) * 0.4
    };
  });
}

// A paw pressed flat against the screen, pads towards us.
function grippingPaw(rnd, coat, density, cx, cy) {
  const beans = [[-8.2, -3.6], [-2.9, -6.2], [2.9, -6.2], [8.2, -3.6]]
    .map(([x, y]) => ellipse(cx + x, cy + y, 2.1, 2.7, "url(#noseG)")).join("");
  return `${toes(cx, cy - 5, 4.4, 5.4, 2.4)}
      ${ellipse(cx, cy + 2, 12.5, 9, "url(#bibG)")}
      ${pawFur(rnd, coat, density, cx, cy + 2, 12.5, 9)}
      ${beans}
      <path d="M${cx} ${cy - 1} c 3 0, 3.6 2.4, 5.4 4 c 2.2 2.2, .4 5, -2.2 4.2 q -3.2 -1 -6.4 0
               c -2.6 .8, -4.4 -2, -2.2 -4.2 c 1.8 -1.6, 2.4 -4, 5.4 -4 Z" fill="url(#noseG)" />`;
}

function drawCat(pose, coat) {
  const cling = pose === "cling";
  // The sidebar cat gets the full coat. The takeover animates up to 24 cats at
  // once, so those wear a thinner one.
  const density = pose ? 0.45 : 1;
  const rnd = seededRandom(7);
  const viewBox = cling ? "0 -30 200 222" : "0 0 200 200";
  const [t0, t1, t2, t3] = TAIL.map((p) => p.join(" "));
  return `
<svg class="cat${cling ? " cat-cling" : ""}" viewBox="${viewBox}" role="img" aria-label="${coat.label}">
  <defs>
    <radialGradient id="furG" cx="38%" cy="26%" r="80%">
      <stop offset="0%" stop-color="${coat.furG[0]}" />
      <stop offset="55%" stop-color="${coat.furG[1]}" />
      <stop offset="100%" stop-color="${coat.furG[2]}" />
    </radialGradient>
    <radialGradient id="eyeG" cx="50%" cy="54%" r="50%">
      <stop offset="0%" stop-color="${coat.eyeG[0]}" />
      <stop offset="45%" stop-color="${coat.eyeG[1]}" />
      <stop offset="78%" stop-color="${coat.eyeG[2]}" />
      <stop offset="100%" stop-color="${coat.eyeG[3]}" />
    </radialGradient>
    <linearGradient id="bibG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="100%" stop-color="#c3c8d6" />
    </linearGradient>
    <radialGradient id="toeG" cx="50%" cy="30%" r="75%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="65%" stop-color="#eceef4" />
      <stop offset="100%" stop-color="#b9bfce" />
    </radialGradient>
    <linearGradient id="earG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${coat.earG[0]}" />
      <stop offset="100%" stop-color="${coat.earG[1]}" />
    </linearGradient>
    <linearGradient id="noseG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${coat.noseG[0]}" />
      <stop offset="100%" stop-color="${coat.noseG[1]}" />
    </linearGradient>
    <radialGradient id="puffG" cx="50%" cy="35%" r="65%">
      <stop offset="0%" stop-color="${coat.puffG[0]}" />
      <stop offset="100%" stop-color="${coat.puffG[1]}" stop-opacity="0" />
    </radialGradient>
    <!-- everything inside an eye is clipped to its shape, so the lid and pupil never spill out -->
    <clipPath id="eyeClipL"><path d="${eyeShape(mirror(false))}" /></clipPath>
    <clipPath id="eyeClipR"><path d="${eyeShape(mirror(true))}" /></clipPath>
  </defs>

  ${cling ? "" : `<ellipse class="shadow" cx="100" cy="186" rx="60" ry="9" />`}

  <!-- tail, forever swishing -->
  <g class="tail">
    <path d="M${t0} C ${t1}, ${t2}, ${t3}" fill="none" stroke="${coat.tailSkin}" stroke-width="17" stroke-linecap="round" />
    ${furAlong(rnd, coat.tail, 300 * density, TAIL, 9 * coat.fluff, 13 * coat.fluff)}
    ${fur(rnd, coat.tail, 60 * density, 1.6, () => {
      // a brush at the tip, hiding the round end of the stroke
      const side = rnd() * 2 - 1;
      return { x: 180 + side * 8, y: 112 - rnd() * 10, angle: -1.75 + side * 0.6, len: 12 * coat.fluff, light: 0.45 };
    })}
    ${coat.tailFlecks ? furAlong(seededRandom(11), coat.tailFlecks, 40 * density, TAIL, 9 * coat.fluff, 11 * coat.fluff) : ""}
  </g>

  <!-- body -->
  <path class="body" d="M100 92 C 60 92, 49 130, 52 167 C 53 180, 70 186, 100 186
                        C 130 186, 147 180, 148 167 C 151 130, 140 92, 100 92 Z"
        fill="url(#furG)" />
  ${bodyFur(rnd, coat, density)}
  <g class="bib">${coat.bibShadow ? bibFur(seededRandom(12), { white: coat.bibShadow, bibWidth: coat.bibWidth - 5 }, 2 * density) : ""}${bibFur(rnd, coat, density)}${coat.ruff ? ruffFur(rnd, density) : ""}</g>

  <!-- front legs, ending in white paws -->
  ${legFur(rnd, coat, density, 78)}${legFur(rnd, coat, density, 122)}
  <g class="paws">
    <g class="paw paw-l">${standingPaw(rnd, coat, density, 78)}</g>
    <g class="paw paw-r">${standingPaw(rnd, coat, density, 122)}</g>
  </g>

  ${cling ? clingArms(rnd, coat, density) : ""}

  <!-- head -->
  <g class="head">
    ${earMarkup(rnd, coat, density, false)}
    ${earMarkup(rnd, coat, density, true)}
    <ellipse class="skull" cx="100" cy="79" rx="51" ry="44" fill="url(#furG)" />
    ${headFur(rnd, coat, density)}${streakFur(rnd, coat.streaks || [], density)}${coat.blaze ? blazeMarkup(rnd, density) : ""}

    <g class="eyes">${eyeMarkup(coat, false, !!pose)}${eyeMarkup(coat, true, !!pose)}
    </g>

    <!-- Luci's single curved eyebrow hair above the left eye -->
    ${!coat.brow ? "" : `<path class="brow brow-l" d="${taperedHair([81, 53], [68.5, 37], [55, 41], 1.8, 0.4)}"
          fill="#f2f4f8" opacity=".85" />`}

    <g class="chin">${chinMarkup(rnd, coat, density)}</g>

    <!-- muzzle -->
    <ellipse cx="91" cy="105" rx="13" ry="10" fill="url(#puffG)" />
    <ellipse cx="109" cy="105" rx="13" ry="10" fill="url(#puffG)" />
    <path class="nose" d="M93.5 95 Q 100 92.5 106.5 95 Q 107 98 100 102.5 Q 93 98 93.5 95 Z" fill="url(#noseG)" />
    <path d="M95.5 98 q 1.5 -1.5 2.6 .4 M104.5 98 q -1.5 -1.5 -2.6 .4" stroke="#5c2f3a"
          stroke-width="1.1" fill="none" stroke-linecap="round" />
    <path class="mouth" d="M100 102.5 V106.5 q -5 6.5 -12 2.5 M100 106.5 q 5 6.5 12 2.5"
          stroke="${coat.mouth}" stroke-width="1.8" fill="none" stroke-linecap="round" />
    <g class="whiskers" opacity=".85">
      <path d="${[
        taperedHair([84, 101], [60, 91], [34, 91], 1.2, 0.3),
        taperedHair([84, 105], [58, 102], [33, 109], 1.2, 0.3),
        taperedHair([85, 109], [62, 112], [39, 125], 1.2, 0.3),
        taperedHair([116, 101], [140, 91], [166, 91], 1.2, 0.3),
        taperedHair([116, 105], [142, 102], [167, 109], 1.2, 0.3),
        taperedHair([115, 109], [138, 112], [161, 125], 1.2, 0.3)
      ].join(" ")}" fill="#f2f4f8" />
    </g>
  </g>
</svg>`;
}

// Raised front legs for the "cling" pose, drawn behind the head so the arms
// seem to come up from the shoulders. Claw tips sit at y = -25.
function clingArms(rnd, coat, density) {
  const arm = (right) => {
    const m = mirror(right);
    const curve = [[m(70), 110], [m(46), 96], [m(38), 48], [m(44), -4]];
    const [a, b, c, d] = curve.map((p) => p.join(" "));
    const claws = [[36, -14, 35, -24], [41, -16, 41, -25], [47, -16, 47, -25], [52, -14, 53, -24]]
      .map(([x1, y1, x2, y2]) => `M${m(x1)} ${y1} L${m(x2)} ${y2}`).join(" ");
    return `
    <path d="M${a} C ${b}, ${c}, ${d}" fill="none" stroke="${coat.skin}" stroke-width="19" stroke-linecap="round" />
    ${furAlong(rnd, coat.arm, 170 * coat.thick * density, curve, 9, 8)}
    <g class="grip grip-${right ? "r" : "l"}">
      <path d="${claws}" stroke="#8d8a92" stroke-width="2" stroke-linecap="round" fill="none" />
      ${grippingPaw(rnd, coat, density, m(44), -8)}
    </g>`;
  };
  return `<g class="arms">${arm(false)}${arm(true)}</g>`;
}

// The coat is the same every time, so each cat is only drawn once per pose.
const drawnCats = {};
function catMarkup(pose, cat = "luci") {
  const key = cat + (pose || "full");
  // Gradient ids are shared page-wide, so each cat needs its own set.
  return (drawnCats[key] = drawnCats[key] ||
    drawCat(pose, COATS[cat]).replace(/(id="|url\(#)/g, `$1${cat}-`));
}

// Where the claws of a clinging cat touch the screen, in its viewBox units.
// The takeover drags scratch marks down from these points.
const CAT_CLING_CLAWS = [35, 41, 47, 53, 147, 153, 159, 165];
const CAT_CLING_TIP_Y = -25;
const CAT_CLING_VIEW = { top: -30, width: 200, height: 222 };
