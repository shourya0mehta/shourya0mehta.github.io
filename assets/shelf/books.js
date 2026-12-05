import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/RoundedBoxGeometry.js";

// Edition-inspired jackets. Geometry remains in the shelf's shared camera and light.
// Lettering uses native serif / sans families rather than substituting the site's heavy display face.
const SERIF = 'Baskerville, "Baskerville Old Face", Georgia, serif';
const DISPLAY = '"Bodoni 72", Didot, "Times New Roman", serif';
const SANS = '"Helvetica Neue", Arial, sans-serif';
const NARROW = '"Avenir Next Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
const MONO = '"Courier New", monospace';
const INK = "#262522", WHITE = "#F5F3E9";
const redraws = [];
const css = color => "#" + color.toString(16).padStart(6, "0");
const flat = (color, options = {}) => new THREE.MeshLambertMaterial({ color, ...options });

export const BOOKS = [
  { id: "creative", t: "The Creative Act", author: "Rick Rubin", c: 0xC5C9C5, cover: 0xC5C9C5, h: 0.97, w: 0.17, d: 0.34, hard: true },
  { id: "wood", t: "Norwegian Wood", author: "Haruki Murakami", c: 0xBBA056, cover: 0xB5412C, h: 0.88, w: 0.15, d: 0.32 },
  { id: "dreams", t: "Dreams from My Father", author: "Barack Obama", c: 0xE4DFCC, cover: 0xE4DFCC, h: 0.95, w: 0.18, d: 0.35 },
  { id: "tao", t: "Tao Te Ching", author: "Lao Tzu", c: 0x705247, cover: 0x705247, h: 0.8, w: 0.14, d: 0.30, hard: true },
  { id: "breath", t: "When Breath Becomes Air", author: "Paul Kalanithi", c: 0x7C8DBA, cover: 0x7C8DBA, h: 1.0, w: 0.17, d: 0.34 },
  { id: "alaska", t: "Looking for Alaska", author: "John Green", c: 0x202526, cover: 0x202526, h: 0.87, w: 0.15, d: 0.32, hard: true },
];

function texture(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = () => { paint(canvas.getContext("2d"), w, h); tex.needsUpdate = true; };
  draw(); redraws.push(draw);
  return tex;
}

// Fit by measurement, with optional tracking, so no letters spill across a spine edge.
function lettering(g, text, x, y, font, size, maxWidth, color = INK, weight = 400, tracking = 0) {
  let f = size;
  const set = () => { g.font = `${weight} ${f}px ${font}`; };
  set();
  let width = g.measureText(text).width + Math.max(0, text.length - 1) * tracking;
  if (width > maxWidth) { f *= maxWidth / width; tracking *= maxWidth / width; set(); }
  width = g.measureText(text).width + Math.max(0, text.length - 1) * tracking;
  g.fillStyle = color; g.textAlign = "left"; g.textBaseline = "middle";
  let pen = x - width / 2;
  if (!tracking) { g.fillText(text, pen, y); return; }
  for (const letter of text) { g.fillText(letter, pen, y); pen += g.measureText(letter).width + tracking; }
}

function down(g, text, x, y, font, size, length, color = INK, weight = 400, tracking = 0) {
  g.save(); g.translate(x, y); g.rotate(Math.PI / 2);
  lettering(g, text, 0, 0, font, size, length, color, weight, tracking);
  g.restore();
}

function circle(g, x, y, radius, color, line = 0) {
  g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2);
  if (line) { g.strokeStyle = color; g.lineWidth = line; g.stroke(); }
  else { g.fillStyle = color; g.fill(); }
}

function woodMark(g, x, y, radius) {
  g.save();
  circle(g, x, y, radius, WHITE);
  g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.clip();
  g.strokeStyle = INK; g.lineWidth = radius * 0.15;
  for (let i = -2; i <= 2; i++) {
    g.beginPath(); g.moveTo(x + i * radius * 0.42, y - radius);
    g.lineTo(x + i * radius * 0.42 + radius * 0.2, y + radius * 0.3);
    g.lineTo(x - radius, y + radius * (0.1 + i * 0.24)); g.stroke();
  }
  g.restore();
}

function spineTex(b) {
  return texture(256, Math.round(256 * b.h / b.w), (g, w, h) => {
    g.fillStyle = css(b.c); g.fillRect(0, 0, w, h);
    // Narrow jacket folds run the full height; no colored bars masquerading as page tops.
    g.fillStyle = "rgba(0,0,0,.045)"; g.fillRect(0, 0, w * 0.035, h);
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(w * 0.96, 0, w * 0.025, h);
    if (b.id === "creative") {
      ["The", "Creative", "Act"].forEach((line, i) => lettering(g, line, w / 2, h * 0.21 + i * w * 0.29, SERIF, w * 0.285, w * 0.82, INK, 600));
      circle(g, w / 2, h * 0.47, w * 0.21, INK, w * 0.018);
      circle(g, w / 2, h * 0.47, w * 0.025, INK);
      ["Rick", "Rubin"].forEach((line, i) => lettering(g, line, w / 2, h * 0.62 + i * w * 0.28, SERIF, w * 0.265, w * 0.77, INK, 600));
      g.fillStyle = INK; g.fillRect(w * 0.39, h * 0.91, w * 0.055, h * 0.035); g.fillRect(w * 0.5, h * 0.91, w * 0.1, h * 0.035);
    } else if (b.id === "wood") {
      down(g, "HARUKI MURAKAMI", w * 0.51, h * 0.255, SANS, w * 0.40, h * 0.385, WHITE, 400, w * 0.025);
      woodMark(g, w * 0.51, h * 0.50, w * 0.28);
      down(g, "NORWEGIAN WOOD", w * 0.51, h * 0.72, SANS, w * 0.34, h * 0.34, WHITE, 400, w * 0.018);
      down(g, "VINTAGE", w * 0.51, h * 0.94, SANS, w * 0.16, h * 0.075, INK, 500, w * 0.015);
    } else if (b.id === "dreams") {
      down(g, "BARACK OBAMA", w * 0.5, h * 0.24, SANS, w * 0.34, h * 0.36, INK, 400, w * 0.04);
      down(g, "Dreams from My Father", w * 0.47, h * 0.60, SERIF, w * 0.43, h * 0.39, INK, 500);
      down(g, "A Story of Race and Inheritance", w * 0.79, h * 0.60, SERIF, w * 0.13, h * 0.37, INK);
      g.fillStyle = "#D8B954"; g.fillRect(w * 0.23, h * 0.855, w * 0.54, w * 0.6);
      circle(g, w / 2, h * 0.855 + w * 0.3, w * 0.12, INK, w * 0.026);
      lettering(g, "CANONGATE", w / 2, h * 0.96, SANS, w * 0.105, w * 0.82, INK, 500, w * 0.004);
    } else if (b.id === "tao") {
      const x = w * 0.10, y = h * 0.17, tw = w * 0.8, th = h * 0.64;
      g.fillStyle = "#EAE5D7"; g.fillRect(x, y, tw, th);
      g.strokeStyle = "#A85E5C"; g.lineWidth = w * 0.009; g.strokeRect(x + w * 0.035, y + w * 0.035, tw - w * 0.07, th - w * 0.07);
      lettering(g, "LAO TZU", w / 2, h * 0.235, SERIF, w * 0.145, w * 0.64, INK, 400, w * 0.01);
      ["TAO", "TE", "CHING"].forEach((line, i) => lettering(g, line, w / 2, h * 0.37 + i * w * 0.39, DISPLAY, w * 0.40, w * 0.68, "#A34D50", 400, w * 0.008));
      ["STEPHEN", "MITCHELL"].forEach((line, i) => lettering(g, line, w / 2, h * 0.67 + i * w * 0.20, SERIF, w * 0.15, w * 0.66, INK, 400, w * 0.008));
      lettering(g, "HARPER", w / 2, h * 0.925, SERIF, w * 0.145, w * 0.75, WHITE, 400, w * 0.008);
    } else if (b.id === "breath") {
      down(g, "WHEN BREATH BECOMES AIR", w * 0.51, h * 0.35, SANS, w * 0.40, h * 0.56, WHITE, 400, w * 0.026);
      down(g, "PAUL KALANITHI", w * 0.51, h * 0.78, NARROW, w * 0.31, h * 0.245, WHITE, 400, w * 0.018);
      circle(g, w / 2, h * 0.94, w * 0.12, "#30354B", w * 0.017);
      lettering(g, "V", w / 2, h * 0.94, SERIF, w * 0.14, w * 0.25, "#30354B", 500);
    } else if (b.id === "alaska") {
      down(g, "JOHN", w * 0.72, h * 0.22, SANS, w * 0.39, h * 0.23, WHITE, 700, w * 0.018);
      down(g, "GREEN", w * 0.29, h * 0.22, SANS, w * 0.39, h * 0.26, WHITE, 700, w * 0.018);
      g.strokeStyle = "#C7CFCC"; g.lineWidth = w * 0.012; g.strokeRect(w * 0.23, h * 0.43, w * 0.54, h * 0.39);
      down(g, "looking for alaska", w * 0.51, h * 0.625, MONO, w * 0.205, h * 0.35, WHITE, 700, w * 0.022);
      lettering(g, "DUTTON", w / 2, h * 0.93, SANS, w * 0.18, w * 0.82, WHITE, 500, w * 0.008);
    }
  });
}

function coverTex(b) {
  return texture(384, Math.round(384 * b.h / b.d), (g, w, h) => {
    g.fillStyle = css(b.cover); g.fillRect(0, 0, w, h);
    let ink = b.id === "wood" || b.id === "breath" || b.id === "alaska" ? WHITE : INK;
    if (b.id === "creative") {
      circle(g, w / 2, h * 0.52, w * 0.35, INK, w * 0.027); circle(g, w / 2, h * 0.52, w * 0.045, INK);
      ["The Creative Act", "A Way of Being"].forEach((s, i) => lettering(g, s, w / 2, h * (0.12 + i * 0.045), SERIF, w * 0.082, w * 0.8, INK, 500));
    } else if (b.id === "wood") {
      lettering(g, "MURAKAMI", w / 2, h * 0.13, NARROW, w * 0.13, w * 0.84, WHITE);
      woodMark(g, w / 2, h * 0.49, w * 0.32);
      ["NORWEGIAN", "WOOD"].forEach((s, i) => lettering(g, s, w / 2, h * (0.78 + i * 0.05), NARROW, w * 0.087, w * 0.8, WHITE));
    } else if (b.id === "tao") {
      g.fillStyle = "#EAE5D7"; g.fillRect(w * 0.17, h * 0.22, w * 0.66, h * 0.46);
      ["TAO", "TE CHING"].forEach((s, i) => lettering(g, s, w / 2, h * (0.37 + i * 0.09), DISPLAY, w * 0.145, w * 0.56, "#A34D50", 400));
    } else if (b.id === "alaska") {
      g.strokeStyle = WHITE; g.lineWidth = w * 0.012; g.strokeRect(w * 0.17, h * 0.29, w * 0.66, h * 0.41);
      ["looking", "for", "alaska"].forEach((s, i) => lettering(g, s, w / 2, h * (0.39 + i * 0.10), MONO, w * 0.115, w * 0.57, WHITE, 700));
    } else {
      const lines = b.id === "breath" ? ["WHEN BREATH", "BECOMES AIR"] : ["Dreams from", "My Father"];
      lines.forEach((s, i) => lettering(g, s, w / 2, h * (0.38 + i * 0.10), b.id === "breath" ? NARROW : SERIF, w * 0.13, w * 0.87, ink));
    }
    lettering(g, b.author.toUpperCase(), w / 2, h * 0.88, b.id === "creative" ? SERIF : SANS, w * 0.062, w * 0.81, ink, 500, w * 0.003);
  });
}

let pageTex;
function paperTexture() {
  return pageTex ??= texture(128, 256, (g, w, h) => {
    g.fillStyle = "#E8E5DB"; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(116,109,91,.10)";
    for (let x = 4; x < w; x += 5) g.fillRect(x, 0, 0.75, h);
  });
}

function box(w, h, d, radius = 0.002) {
  return new RoundedBoxGeometry(w, h, d, 2, Math.max(0.0004, Math.min(radius, w / 2 - 0.0001, h / 2 - 0.0001, d / 2 - 0.0001)));
}
function part(geo, material) {
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true; return m;
}

export function makeBook(b) {
  const group = new THREE.Group();
  const board = b.hard ? 0.007 : 0.0045;
  const lip = b.hard ? 0.010 : 0.006;
  const spineDepth = 0.021;
  const jacket = flat(b.cover), spineColor = flat(b.c);
  const spinePrint = flat(0xffffff, { map: spineTex(b) });
  const coverPrint = flat(0xffffff, { map: coverTex(b) });
  const pageMaterial = flat(0xffffff, { map: paperTexture() });

  // The page block is inset at the head and tail and sits BEHIND the spine.
  // Thin cover boards overhang it; the camera can only see a shallow, correctly projected page edge.
  const pages = part(box(b.w - 2 * board - 0.004, b.h - 2 * lip, b.d - spineDepth - 0.012), pageMaterial);
  pages.position.z = -spineDepth / 2 + 0.002;
  group.add(pages);
  const left = part(box(board, b.h, b.d), jacket);
  left.position.x = -b.w / 2 + board / 2;
  const right = part(box(board, b.h, b.d), [coverPrint, jacket, jacket, jacket, jacket, jacket]);
  right.position.x = b.w / 2 - board / 2;
  group.add(left, right);
  const spine = part(box(b.w, b.h, spineDepth, 0.003), [spineColor, spineColor, spineColor, spineColor, spinePrint, spineColor]);
  spine.position.z = b.d / 2 - spineDepth / 2;
  group.add(spine);
  group.userData.bookTitle = b.t;
  return group;
}

export function redrawBookTextures() { redraws.forEach(draw => draw()); }
