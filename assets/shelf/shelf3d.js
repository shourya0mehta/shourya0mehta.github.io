// Shourya's shelf, in Todd's style: flat colors from the frog's palette, chunky rounded things, soft round shadows.
// It is 3D underneath only so things can roll, spin, slide and bounce for real. The canvas only draws; the buttons
// laid over each thing handle hover, focus and taps, so it works with a keyboard and a screen reader.
import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/RoundedBoxGeometry.js";

const D = 0.6;                // shelf depth (the wall is z = 0, the front edge z = D)
const T = 0.085;              // shelf thickness
const TILT = 9 * Math.PI / 180;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
// the frog's palette, plus two neutrals
const C = { ink: 0x26262B, green: 0x1EB85A, orange: 0xFF5B1F, orangeLite: 0xFF8A57, yellow: 0xFFC83D, blue: 0x7CC8FF, sky: 0xA9CCF5, pad: 0x9AD9A8, leaf: 0x6FC189, shelf: 0xEEEDF1, white: 0xFBFBF9, paper: 0xF4EEDF,
  denim: 0x2C3868, denimLite: 0x6070A4, taro: 0xB9A0E6, taroDeep: 0xA286DC, pearl: 0x3A2C38, brownDark: 0x6E452D, brown: 0x9E6845, brownLite: 0xC99462,
  copper: 0xC98B4A, cream: 0xEFDCC2, creamDark: 0xE0C6A3, blush: 0xF2A7A2, metal: 0xB8BCC6, wood: 0xF0D3A8, lead: 0x3B3B42, vinyl: 0x1E1E22, purple: 0x8B45C9,
  berry: 0xE45B66, lime: 0xA6C23A, butter: 0xF6E28C };
const css = c => "#" + c.toString(16).padStart(6, "0");

// ---------- little helpers ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// a texture painted per pixel on a sphere (three's sphere UVs), f(x, y, z) -> [r, g, b]
function sphereTex(w, h, f) {
  return canvasTex(w, h, (g) => {
    const img = g.createImageData(w, h), d = img.data;
    for (let py = 0; py < h; py++) {
      const th = (py + 0.5) / h * Math.PI, st = Math.sin(th), ct = Math.cos(th);
      for (let px = 0; px < w; px++) {
        const ph = (px + 0.5) / w * Math.PI * 2;
        const c = f(-Math.cos(ph) * st, ct, Math.sin(ph) * st, px, py);
        const i = (py * w + px) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  });
}
const std = (color, roughness = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const rbox = (w, h, d, r = 0.012, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.max(0.0005, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)));
function mesh(geo, mat, cast = true, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = c => [c >> 16 & 255, c >> 8 & 255, c & 255];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function rrect(w, h, rt, rb) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + rb, y); s.lineTo(x + w - rb, y);
  if (rb) s.quadraticCurveTo(x + w, y, x + w, y + rb);
  s.lineTo(x + w, y + h - rt);
  if (rt) s.quadraticCurveTo(x + w, y + h, x + w - rt, y + h);
  s.lineTo(x + rt, y + h);
  if (rt) s.quadraticCurveTo(x, y + h, x, y + h - rt);
  s.lineTo(x, y + rb);
  if (rb) s.quadraticCurveTo(x, y, x + rb, y);
  return s;
}
// a flat shape pushed into a slab with soft rounded edges; w/h are the finished size
function slab(w, h, depth, rt, rb, bevel) {
  const g = new THREE.ExtrudeGeometry(rrect(w - 2 * bevel, h - 2 * bevel, Math.max(0, rt - bevel), Math.max(0, rb - bevel)), { depth: Math.max(0.001, depth - 2 * bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 18 });
  g.translate(0, 0, -(depth - 2 * bevel) / 2);
  g.computeVertexNormals();
  return g;
}

// a damped spring for anything that should settle the way a real object does
class Spring {
  constructor(x = 0, f = 3, z = 0.5) { this.x = x; this.t = x; this.v = 0; this.f = f; this.z = z; }
  step(dt) { const w = Math.PI * 2 * this.f; this.v += (-w * w * (this.x - this.t) - 2 * this.z * w * this.v) * dt; this.x += this.v * dt; }
  get moving() { return Math.abs(this.x - this.t) > 1e-4 || Math.abs(this.v) > 1e-3; }
  kick(v) { this.v += v; }
}
// Something standing on a flat base (the big pinecone, the cup) rocks about whichever edge of its base it leans on.
// Gravity pulls it back upright with a nearly steady pull, and each time it passes upright it lands on the other edge
// and keeps only part of its speed (e). So each rock is smaller and quicker than the last until it stops, the way a
// real block rocks to rest (a spring would sway evenly instead).
class Rocker {
  constructor(acc, e = 0.75) { this.a = 0; this.w = 0; this.acc = acc; this.e = e; }
  kick(w) { this.w += w; }
  get moving() { return this.a !== 0 || this.w !== 0; }
  step(dt) {
    if (!this.moving) return;
    const side = this.a > 0 || (this.a === 0 && this.w > 0) ? 1 : -1;
    this.w -= side * this.acc * dt;
    const a = this.a + this.w * dt;
    if (a * side < 0) {
      this.w *= this.e; this.a = 0;
      if (Math.abs(this.w) < 0.3) this.w = 0;
    } else this.a = a;
  }
}
const TAU = Math.PI * 2;
// where C ends up when the body turns by a about the point P (in the x-y plane, seen from the front)
const pivotAbout = (out, P, C, a) => { const dx = C.x - P.x, dy = C.y - P.y, c = Math.cos(a), s = Math.sin(a); return out.set(P.x + dx * c - dy * s, P.y + dx * s + dy * c, C.z); };

const flat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });

// ---------- textures: flat fills only, like the frog ----------
function spineTex(color, band, vertical) {
  const [w, h] = vertical ? [64, 256] : [256, 64];
  return canvasTex(w, h, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = band;
    if (vertical) { g.fillRect(0, h * 0.1, w, h * 0.05); g.fillRect(0, h * 0.85, w, h * 0.03); }
    else { g.fillRect(w * 0.08, 0, w * 0.045, h); g.fillRect(w * 0.88, 0, w * 0.03, h); }
  });
}
function pagesTex(color, vertical) {
  return canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = "#F4EEDF";
    if (vertical) g.fillRect(w * 0.12, 0, w * 0.76, h * 0.92); else g.fillRect(0, h * 0.14, w * 0.92, h * 0.72);
  });
}
function basketballTex() {
  const base = hex(C.orangeLite), seam = hex(0x2A2320);
  return sphereTex(512, 256, (x, y) => {
    const ax = Math.abs(x);
    const d = Math.min(ax, Math.abs(y), Math.abs(ax - 0.62) * 0.8);
    return mix(base, seam, 1 - smooth(0.02, 0.03, d));
  });
}
function pickleTex() {
  const holes = [];
  const n = 26;
  for (let i = 0; i < n; i++) { const yy = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - yy * yy), a = i * 2.39996; holes.push([Math.cos(a) * r, yy, Math.sin(a) * r]); }
  const base = hex(C.yellow), hole = hex(0xE0A21C);
  return sphereTex(256, 128, (x, y, z) => {
    let m = -1;
    for (const h of holes) { const d = h[0] * x + h[1] * y + h[2] * z; if (d > m) m = d; }
    return mix(base, hole, smooth(0.968, 0.974, m));
  });
}
// ---------- textures for the new things ----------
const FONT = '"Mona Sans", ui-sans-serif, system-ui, sans-serif';
// Safari can't set a width on canvas text (no fontStretch, and it ignores "condensed" in the font), so its spines came
// out in the wide cut, unlike everywhere else and unlike the picture that stands in for the shelf. There the titles use a
// 5 kB condensed cut of the same font, just its capitals and digits (cut with fontTools: wdth 75, weight 780).
const NO_STRETCH = !("fontStretch" in CanvasRenderingContext2D.prototype);
const SPINE = NO_STRETCH ? '"Mona Sans Spine", ' + FONT : FONT;
const spineFont = NO_STRETCH && typeof FontFace === "function"
  ? new FontFace("Mona Sans Spine", `url(${new URL("../fonts/mona-sans-spine.woff2", import.meta.url).href})`, { weight: "780" })
      .load().then(f => { document.fonts.add(f); }, () => {})
  : Promise.resolve();
const redraws = [];
// a spine with just the title, set as big as the spine allows (condensed caps, one line)
function spineTitleTex(b) {
  const w = 128, h = Math.round(128 * b.h / b.w);
  const t = canvasTex(w, h, () => {});
  const draw = () => {
    const g = t.image.getContext("2d");
    g.fillStyle = css(b.c); g.fillRect(0, 0, w, h);
    g.fillStyle = b.ink; g.globalAlpha = 0.26; g.fillRect(0, h * 0.04, w, h * 0.011); g.fillRect(0, h * 0.949, w, h * 0.011); g.globalAlpha = 1;
    const title = b.t.toUpperCase(), room = h * 0.8, across = w * 0.62;
    const setFont = f => { g.font = `780 ${f}px ${SPINE}`; if (!NO_STRETCH) g.fontStretch = "condensed"; };
    let f = Math.floor(across);
    for (; f > 8; f--) { setFont(f); if (g.measureText(title).width <= room) break; }
    setFont(f);
    const cap = g.measureText("H").actualBoundingBoxAscent || f * 0.72;
    g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 2);
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = b.ink;
    g.fillText(title, 0, cap / 2);
    g.restore();
    t.needsUpdate = true;
  };
  draw(); redraws.push(draw);
  return t;
}
function recordSleeveTex(onReady) {
  // Flat Blond artwork on the existing sleeve; the disc and its motion stay the same.
  const texture = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#EBEBEB"; g.fillRect(0, 0, w, h);
  });
  const art = new Image();
  art.onload = () => {
    const canvas = texture.image;
    canvas.getContext("2d").drawImage(art, 0, 0, canvas.width, canvas.height);
    texture.needsUpdate = true;
    onReady(true);
  };
  art.onerror = () => onReady(false);
  art.src = new URL("./blond-cover-v4.webp", import.meta.url).href;
  return texture;
}
function recordDiscTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = css(C.vinyl); g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 1.5;
    for (let r = w * 0.2; r < w * 0.49; r += 7) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = "#EDDD9F"; g.beginPath(); g.arc(w / 2, h / 2, w * 0.17, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#B9A55E"; g.fillRect(w * 0.43, h * 0.4, w * 0.14, h * 0.03);   // a mark on the label, so you can see it turn
    g.fillStyle = css(C.vinyl); g.beginPath(); g.arc(w / 2, h / 2, w * 0.018, 0, Math.PI * 2); g.fill();
  });
}
// ---------- a thrifted dad cap ----------
// A six-panel crown: a low dome over an oval base (heads are longer than wide), the soft front panels sitting a
// little lower, soft seams running from the button to the base.
// Built with the brim pointing along +z and the base on y = 0. u runs round from the front centre seam, v down.
function capCrownGeo(Rx, Rz, H, nu = 72, nv = 22) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) {
    const t = j / nv, c = Math.cos(t * Math.PI / 2), sn = Math.sin(t * Math.PI / 2);
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, ph = u * Math.PI * 2;
      const sag = 1 - 0.08 * Math.max(0, Math.cos(ph)) * Math.sin(Math.PI * t);
      pos.push(Rx * sn * Math.sin(ph), H * sag * Math.pow(c, 0.78), Rz * sn * Math.cos(ph) - 0.018 * (1 - t));
      uv.push(u, 1 - t);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;   // close the seam at the front, and point the top straight up
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1), b = a + nu;
    if (j === 0) { for (let i = 0; i <= nu; i++) n.setXYZ(a + i, 0, 1, 0); continue; }
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z);
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}
// The brim: a crescent that grows out of the front of the crown, pre-curved so its sides bend down toward the edge.
// It has a top, an underside, and a rounded front edge.
function capBrimGeo(Rx, Rz, phiB, Lb, th, ns = 48, nl = 12) {
  const z0 = Rz * Math.cos(phiB), Ax = Rx * Math.sin(phiB), Az = Rz - z0 + Lb;
  const P = (s, l) => {
    const ph = s * phiB, ix = Rx * 0.97 * Math.sin(ph), iz = Rz * 0.97 * Math.cos(ph) - 0.018 * 0;
    const ox = Ax * Math.sin(s * Math.PI / 2), oz = z0 + Az * Math.cos(s * Math.PI / 2);
    const drop = (0.012 + 0.05 * s * s) * (1 - Math.pow(Math.abs(s), 4));
    return [lerp(ix, ox, l), 0.012 - drop * l * l, lerp(iz, oz, l)];
  };
  const pos = [], uv = [], idx = [], groups = [];
  const grid = (dy, flip) => {
    const base = pos.length / 3;
    for (let i = 0; i <= ns; i++) for (let j = 0; j <= nl; j++) { const s = -1 + 2 * i / ns, l = j / nl, q = P(s, l); pos.push(q[0], q[1] + dy, q[2]); uv.push(i / ns, l); }
    const start = idx.length;
    for (let i = 0; i < ns; i++) for (let j = 0; j < nl; j++) {
      const a = base + i * (nl + 1) + j, b = a + nl + 1, d = a + 1, c = b + 1;
      if (flip) idx.push(a, b, d, b, c, d); else idx.push(a, d, b, d, c, b);
    }
    groups.push([start, idx.length - start]);
  };
  grid(th / 2, false);   // top
  grid(-th / 2, true);   // underside
  const base = pos.length / 3, start = idx.length;   // the front edge, rounded a little
  for (let i = 0; i <= ns; i++) {
    const s = -1 + 2 * i / ns, q = P(s, 1);
    for (let k = 0; k <= 4; k++) { const a = Math.PI / 2 - k / 4 * Math.PI; const o = P(s, 0.985); const dx = q[0] - o[0], dz = q[2] - o[2], L = Math.hypot(dx, dz) || 1; pos.push(q[0] + dx / L * th / 2 * Math.cos(a) * 0.6, q[1] + th / 2 * Math.sin(a), q[2] + dz / L * th / 2 * Math.cos(a) * 0.6); uv.push(i / ns, 1); }
  }
  for (let i = 0; i < ns; i++) for (let k = 0; k < 4; k++) { const a = base + i * 5 + k, b = a + 5; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  groups.push([start, idx.length - start]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  groups.forEach(([st, n], m) => g.addGroup(st, n, m));
  g.computeVertexNormals();
  return g;
}
function capCrownTex(col) {
  // flat like everything else on the shelf: the six panels meet in soft seams, no topstitching or eyelets
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = css(col); g.fillRect(0, 0, w, h);
    for (let k = 0; k <= 6; k++) { g.fillStyle = "rgba(0,0,0,.13)"; g.fillRect(k / 6 * w - 1.5, 0, 3, h); }
    for (let k = 0; k < 6; k++) {                                    // an eyelet in each panel
      const x = (k + 0.5) / 6 * w, y = 0.34 * h;
      g.fillStyle = "rgba(0, 0, 0, .16)"; g.beginPath(); g.ellipse(x, y, 12, 7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(14, 18, 16, .78)"; g.beginPath(); g.ellipse(x, y, 7, 4.2, 0, 0, Math.PI * 2); g.fill();
    }
    // the back: an arched opening over the adjustable strap, with its little metal slider
    g.fillStyle = "rgba(24, 52, 38, .7)"; g.beginPath(); g.moveTo(w * 0.42, h); g.lineTo(w * 0.42, h * 0.8); g.quadraticCurveTo(w * 0.5, h * 0.5, w * 0.58, h * 0.8); g.lineTo(w * 0.58, h); g.fill();
    g.fillStyle = css(col); g.fillRect(w * 0.42, h * 0.86, w * 0.16, h * 0.1);
    g.fillStyle = "#C9CCD2"; g.fillRect(w * 0.488, h * 0.845, w * 0.024, h * 0.13);
  });
}
function capBrimTex(col) {
  return canvasTex(512, 128, (g, w, h) => { g.fillStyle = css(col); g.fillRect(0, 0, w, h); });
}
// ---------- the things ----------
// Books are seen straight from the side: only the spine faces you, and their tops are the cover colour, so the
// shelf never looks like you are peering over the books. They stand shallow (about 0.2 deep), like real paperbacks.
const BOOKS = [
  { t: "Looking for Alaska", c: C.blue, ink: "#26262B", h: 0.97, w: 0.17, d: 0.22 },
  { t: "The Creative Act", c: C.ink, ink: "#F4EEDF", h: 0.88, w: 0.15, d: 0.21 },
  { t: "When Breath Becomes Air", c: C.paper, ink: "#26262B", h: 0.95, w: 0.18, d: 0.23 },
  { t: "Dreams from My Father", c: C.orangeLite, ink: "#FFFFFF", h: 0.8, w: 0.14, d: 0.19 },
  { t: "Tao Te Ching", c: C.yellow, ink: "#26262B", h: 1.0, w: 0.17, d: 0.22 },
  { t: "Norwegian Wood", c: C.green, ink: "#FFFFFF", h: 0.87, w: 0.15, d: 0.21 },
];
function makeBook(b) {
  const cover = flat(b.c);
  const sp = flat(0xffffff, { map: spineTitleTex(b) });
  return mesh(rbox(b.w, b.h, b.d, 0.008), [cover, cover, cover, cover, sp, cover]);
}
// A pinecone, built standing on its stem (+y): woody scales on a golden-angle spiral around a thin core,
// opening downward near the stem, straight out in the middle and closing toward the tip. Each scale is narrow
// where it grows from the core, wide and thick at its tip, and lighter there.
const scaleGeo = (() => {
  const g = new THREE.SphereGeometry(1, 12, 8);
  g.translate(0, 1, 0);                                   // grows from y = 0 out to y = 2
  const pos = g.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) * (0.45 + 0.55 * smooth(0, 1.35, y)));
    pos.setZ(i, pos.getZ(i) * (0.7 + 0.5 * smooth(0.9, 1.8, y)));
    const k = 0.5 + 0.5 * smooth(0.3, 1.9, y); col.push(k, k, k);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
function makeCone(len, rad, n, seed, o = {}) {
  const R = rng(seed), g = new THREE.Group();
  const open = o.open ?? 0.8;
  const core = mesh(new THREE.CylinderGeometry(rad * 0.1, rad * 0.24, len * 0.9, 10), flat(0x4E301E)); core.position.y = len * 0.47;
  const im = new THREE.InstancedMesh(scaleGeo, flat(0xffffff, { vertexColors: true }), n);
  im.castShadow = im.receiveShadow = true;
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), base = new THREE.Color(o.color ?? 0xB27A4C), col = new THREE.Color();
  const phi0 = lerp(0.95, 1.95, open), phi1 = 0.42;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, th = i * 2.39996;
    const prof = Math.sin(Math.PI * Math.pow(t, 0.78));
    const sz = rad * (0.34 + 0.7 * prof);
    const phi = lerp(phi0, phi1, smooth(0.22, 1, t));
    const cr = rad * 0.18 * (1 - 0.55 * t), rx = Math.cos(th), rz = Math.sin(th);
    Y.set(Math.sin(phi) * rx, Math.cos(phi), Math.sin(phi) * rz);
    X.set(-rz, 0, rx);
    Z.crossVectors(X, Y);
    M.makeBasis(X.multiplyScalar(sz * 0.4), Y.multiplyScalar(sz * 0.5), Z.multiplyScalar(sz * 0.15));
    M.setPosition(cr * rx, len * (0.05 + 0.88 * t), cr * rz);
    im.setMatrixAt(i, M);
    col.copy(base).offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.08, (R() - 0.5) * 0.07); im.setColorAt(i, col);
  }
  g.add(core, im);
  return g;
}

// Is WebGL running on the CPU? (SwiftShader, llvmpipe, Windows' basic render driver)
function softwareGL() {
  try {
    const g = document.createElement("canvas").getContext("webgl");
    if (!g) return false;
    const ext = g.getExtension("WEBGL_debug_renderer_info");
    const name = String(g.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    g.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch (e) { return false; }
}

// Setting the shelf up yields to the page between its parts (shelves, books, each thing on them), so building it never
// holds the page for long: built in one go it was a single block of over half a second on a phone.
// Between the pieces of the setup it waits on pause(): by default just a turn of the event loop; the page passes its own,
// which also waits for a quiet moment (see the page's script).
const yieldNow = () => (globalThis.scheduler && typeof scheduler.yield === "function" ? scheduler.yield() : new Promise(r => setTimeout(r, 0)));
let pause = yieldNow;
export async function mountShelf(host, opts = {}) {
  pause = typeof opts.pause === "function" ? opts.pause : yieldNow;
  let built = false;
  const cv = host.querySelector("canvas");
  let renderer;
  const lite = softwareGL();
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !lite, alpha: true, stencil: true, powerPreference: "low-power" }); }
  catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  camera.layers.enableAll();
  const L = new THREE.Vector3(0.24, -0.5, -1).normalize();
  const hemi = new THREE.HemisphereLight(0xffffff, 0xE4DFD6, 2.85);
  const key = new THREE.DirectionalLight(0xffffff, 0.42);
  scene.add(hemi, key, key.target);

  // ---------- soft shadows: a blurred silhouette on the page, and contact shadows on each shelf ----------
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
      void main() {
        vec4 s = texture2D(tex, vUv) * 0.2270270;
        s += (texture2D(tex, vUv + dir * 1.3846153) + texture2D(tex, vUv - dir * 1.3846153)) * 0.3162162;
        s += (texture2D(tex, vUv + dir * 3.2307692) + texture2D(tex, vUv - dir * 3.2307692)) * 0.0702702;
        gl_FragColor = s;
      }`,
    depthTest: false, depthWrite: false,
  });
  const quadScene = new THREE.Scene(); quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat));
  function blur(a, b, steps) {
    for (const k of steps) {
      blurMat.uniforms.tex.value = a.texture; blurMat.uniforms.dir.value.set(k / a.width, 0);
      renderer.setRenderTarget(b); renderer.render(quadScene, quadCam);
      blurMat.uniforms.tex.value = b.texture; blurMat.uniforms.dir.value.set(0, k / a.height);
      renderer.setRenderTarget(a); renderer.render(quadScene, quadCam);
    }
  }
  const rtOpts = { type: THREE.HalfFloatType, depthBuffer: true };
  const occA = new THREE.WebGLRenderTarget(512, 640, rtOpts), occB = new THREE.WebGLRenderTarget(512, 640, rtOpts);
  const occCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  occCam.layers.set(3); [10, 11, 12].forEach(n => occCam.layers.enable(n));
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  const wallMat = new THREE.ShaderMaterial({
    uniforms: { occ: { value: occA.texture }, occMat: { value: new THREE.Matrix4() }, dark: { value: 0.11 } },
    vertexShader: `uniform mat4 occMat; varying vec4 vO;
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vO = occMat * wp; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform sampler2D occ; uniform float dark; varying vec4 vO;
      void main() {
        vec2 uv = vO.xy / vO.w * 0.5 + 0.5;
        float o = (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? 1.0 - texture2D(occ, uv).r : 0.0;
        gl_FragColor = vec4(0.16, 0.16, 0.2, o * dark);
      }`,
    transparent: true, depthWrite: false,
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), wallMat);
  wall.layers.set(4); wall.renderOrder = -1;
  scene.add(wall);
  const contactMat = new THREE.ShaderMaterial({
    vertexShader: "void main() {\n  vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n  p = instanceMatrix * p;\n#endif\n  gl_Position = projectionMatrix * modelViewMatrix * p;\n}",
    fragmentShader: "void main() { float a = 1.0 - gl_FragCoord.z; gl_FragColor = vec4(0.0, 0.0, 0.0, a * a); }",
    side: THREE.DoubleSide,
  });
  const contacts = [0, 1, 2].map(k => {
    const a = new THREE.WebGLRenderTarget(512, 128, rtOpts), b = new THREE.WebGLRenderTarget(512, 128, rtOpts);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 0.3);
    cam.rotation.x = Math.PI / 2; cam.layers.set(10 + k);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: a.texture, transparent: true, depthWrite: false, opacity: 0.42, side: THREE.DoubleSide, color: 0x24242C }));
    plane.rotation.x = -Math.PI / 2; plane.layers.set(4);
    scene.add(plane);
    return { a, b, cam, plane };
  });
  function shadows() {
    const keepBg = renderer.getClearColor(new THREE.Color()), keepA = renderer.getClearAlpha();
    scene.overrideMaterial = black;
    renderer.setClearColor(0xffffff, 1);
    renderer.setRenderTarget(occA); renderer.clear(); renderer.render(scene, occCam);
    blur(occA, occB, [1.4, 3]);
    scene.overrideMaterial = contactMat;
    renderer.setClearColor(0x000000, 0);
    for (const c of contacts) { renderer.setRenderTarget(c.a); renderer.clear(); renderer.render(scene, c.cam); blur(c.a, c.b, [1.2]); }
    scene.overrideMaterial = null;
    renderer.setRenderTarget(null);
    renderer.setClearColor(keepBg, keepA);
  }

  await pause();
  // ---------- shelves ----------
  const shelfMat = flat(C.shelf);
  const shelves = [0, 1, 2].map(() => { const m = mesh(rbox(4, T, D, 0.03, 4), shelfMat); m.layers.set(3); scene.add(m); return m; });

  const sp = {};   // springs, by name
  const spring = (name, f, z) => (sp[name] = new Spring(0, f, z));

  await pause();
  // ---------- books: five standing, the last leaning on them (Looking for Alaska first: its line sets up that the
  // things here tell you about him, then reactions and anecdotes alternate); each slot keeps the original row's size,
  // so the skyline stays the same whichever book stands there each one slides up out of the row while you point at it ----------
  const books = new THREE.Group();
  const bookParts = [];
  let bx = 0;
  BOOKS.forEach((b, i) => {
    const m = makeBook(b);
    const slot = new THREE.Group(); slot.add(m);
    m.position.y = b.h / 2;
    spring("book" + i, 2.6, 1);
    if (i < BOOKS.length - 1) { slot.position.set(bx + b.w / 2, 0, 0.09 + b.d / 2); bx += b.w + 0.008; }
    else {
      const leanA = 0.26, xr = bx - 0.008;
      m.position.x = b.w / 2;
      slot.position.set(xr + b.h * Math.sin(leanA), 0, 0.1 + b.d / 2); slot.rotation.z = leanA;
      bx = slot.position.x + b.w * Math.cos(leanA);
    }
    books.add(slot);
    bookParts.push({ m, b });
  });
  const booksW = bx;

  await pause();
  // ---------- a little pile of pinecones from different trees ----------
  // A big open one standing on its scales, a long slender one lying behind it, a small one beside them.
  // All of them stay behind z = 0.5, so the pencil can lie in front. Each sits in wrappers so it can rock or roll.
  const cones = new THREE.Group();
  const lift = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
  const c1 = makeCone(0.4, 0.17, 72, 3, { open: 0.85 });
  const c1w = new THREE.Group(); c1w.add(c1); c1.position.y = -lift(c1).min.y;
  const c1X = 0.18, c1Z = 0.3, c1Base = 0.08; c1w.position.set(c1X, 0, c1Z);
  // lying cones: the cone's axis is the roll group's x axis, so rolling is a turn about x plus a slide along z
  const lying = (c) => { const roll = new THREE.Group(), w = new THREE.Group(); c.rotation.z = -Math.PI / 2; roll.add(c); w.add(roll); const bb = lift(roll); roll.position.y = -bb.min.y; return { roll, w, r: -bb.min.y }; };
  const c2 = makeCone(0.46, 0.1, 84, 5, { open: 0.6, color: 0xA56E44 });
  const L2 = lying(c2); L2.w.position.set(0.27, 0, 0.08); L2.w.rotation.y = -0.56;
  const c3 = makeCone(0.16, 0.08, 30, 9, { open: 0.95, color: 0xBC8455 });
  const L3 = lying(c3); const c3X = 0.56, c3Z = 0.4; L3.w.position.set(c3X, 0, c3Z); L3.w.rotation.y = Math.PI / 2 - 0.25;
  cones.add(c1w, L2.w, L3.w);
  const conesR = lift(cones).max.x;
  const c1R = new Rocker(22, 0.76); spring("c2Roll", 1.5, 0.35); spring("coneRoll", 1.6, 0.4);
  const coneHit = { right: true, left: true };   // set false by a flick, so each knock happens once

  await pause();
  // ---------- a pencil lying in front ----------
  const pencil = new THREE.Group();
  const pl = 0.52, pr = 0.034;
  const roll = new THREE.Group();
  const pBody = mesh(new THREE.CylinderGeometry(pr, pr, pl, 6), flat(C.yellow)); pBody.rotation.z = Math.PI / 2;
  const ferr = mesh(new THREE.CylinderGeometry(pr * 1.06, pr * 1.06, 0.045, 18), flat(C.metal)); ferr.rotation.z = Math.PI / 2; ferr.position.x = -pl / 2 - 0.0225;
  const erase = mesh(new THREE.CylinderGeometry(pr, pr, 0.055, 18), flat(C.blush)); erase.rotation.z = Math.PI / 2; erase.position.x = -pl / 2 - 0.045 - 0.0275;
  const woodTip = mesh(new THREE.ConeGeometry(pr, 0.09, 6), flat(C.wood)); woodTip.rotation.z = -Math.PI / 2; woodTip.position.x = pl / 2 + 0.045;
  const lead = mesh(new THREE.ConeGeometry(pr * 0.38, 0.034, 12), flat(C.lead)); lead.rotation.z = -Math.PI / 2; lead.position.x = pl / 2 + 0.09 - 0.017;
  roll.add(pBody, ferr, erase, woodTip, lead);
  roll.rotation.x = Math.PI / 6;
  const apothem = pr * Math.cos(Math.PI / 6);
  roll.position.y = apothem;
  // picked up by the eraser end, it pivots on the shelf where the body meets the sharpened tip
  const tipX = pl / 2, liftG = new THREE.Group(), liftIn = new THREE.Group();
  liftG.position.x = tipX; liftIn.position.x = -tipX; liftIn.add(roll); liftG.add(liftIn); pencil.add(liftG);
  pencil.rotation.y = 0.03;
  spring("pencilRoll", 2.2, 0.42);
  const pLift = { on: false, t: 0, a: 0, w: 0, falling: false, rolled: false };

  await pause();
  // ---------- a thrifted dad cap, side on, brim to the right ----------
  // sage green, one flat color
  const capCol = 0x5E9E78, Rx = 0.24, Rz = 0.27, Hc = 0.23, Lb = 0.2, phiB = 1.3;
  const cap = new THREE.Group();                                             // where it sits on the shelf
  const capFlip = new THREE.Group(), capFlipIn = new THREE.Group();          // turns about the cap's middle when tossed
  const capTurn = new THREE.Group(); capTurn.rotation.y = 1.2;               // side on, brim to the right
  const capTip = new THREE.Group(); capTip.position.z = Rz + Lb;          // tips forward on the brim's edge, like tipping a hat
  const capBody = new THREE.Group(); capBody.position.z = -(Rz + Lb);
  const crown = mesh(capCrownGeo(Rx, Rz, Hc), flat(0xffffff, { map: capCrownTex(capCol), side: THREE.DoubleSide }));
  const capBrim = mesh(capBrimGeo(Rx, Rz, phiB, Lb, 0.012), [flat(0xffffff, { map: capBrimTex(capCol) }), flat(0x8E9A92), flat(capCol)]);
  const capButton = mesh(new THREE.SphereGeometry(0.021, 16, 10), flat(capCol)); capButton.scale.set(1, 0.5, 1); capButton.position.set(0, Hc + 0.003, -0.018);
  const capShape = new THREE.Group(); capShape.add(crown, capBrim, capButton);
  capShape.rotation.x = -0.05;                                                // rests on the back of its base and the bent brim
  capBody.add(capShape); capTip.add(capBody); capTurn.add(capTip); capFlipIn.add(capTurn); capFlip.add(capFlipIn); cap.add(capFlip);
  { cap.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(capShape); capShape.position.y -= bb.min.y; }
  const capBox = (() => { cap.updateMatrixWorld(true); return new THREE.Box3().setFromObject(cap); })();
  spring("capTip", 2.4, 0.42);
  // The toss: it rocks back onto the back of its base (the brim comes up), pops up turning one full turn about the
  // middle of its outline, and comes down upright where it was. Worked out once from the cap's size.
  const capC = capBox.getCenter(new THREE.Vector3()), capBack = new THREE.Vector3(capBox.min.x + 0.03, 0, capC.z);
  capFlip.position.copy(capC); capFlipIn.position.copy(capC).negate();
  const capR = Math.max(...[capBox.min.x, capBox.max.x].flatMap(x => [capBox.min.y, capBox.max.y].map(y => Math.hypot(x - capC.x, y - capC.y))));
  const TOSS = { t0: 0.15, back: 0.22, g: 20, h: 0.34 };
  {
    const L = pivotAbout(new THREE.Vector3(), capBack, capC, TOSS.back);
    TOSS.x0 = L.x; TOSS.y0 = L.y; TOSS.v = Math.sqrt(2 * TOSS.g * TOSS.h);
    TOSS.tf = (TOSS.v + Math.sqrt(TOSS.v * TOSS.v - 2 * TOSS.g * (capC.y - TOSS.y0))) / TOSS.g;   // back down to its resting height
    TOSS.peak = TOSS.y0 + TOSS.v * TOSS.v / (2 * TOSS.g);
  }
  const toss = { on: false, t: 0 };

  await pause();
  // ---------- taro boba in a clear cup: the lavender tea fills it, pearls settled at the bottom against the cup ----------
  const boba = new THREE.Group();
  const cupH = 0.48, rT = 0.152, rB = 0.122;
  const cupR = y => rB + (rT - rB) * y / cupH;
  const clear = flat(0xF4F0FB, { transparent: true, opacity: 0.3, depthWrite: false });
  const cupWall = mesh(new THREE.CylinderGeometry(rT, rB, cupH, 48, 1, true), clear); cupWall.position.y = cupH / 2;
  const fillY = cupH - 0.022, teaGap = 0.006;
  // The tea marks where it is drawn (stencil), and the pearls are drawn only there, so seen from any side they stay
  // inside the cup's outline instead of poking past it at the edges.
  const tea = mesh(new THREE.CylinderGeometry(cupR(fillY) - teaGap, cupR(0.004) - teaGap, fillY - 0.004, 48),
    flat(C.taro, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
  tea.position.y = (fillY + 0.004) / 2; tea.renderOrder = 1;
  // The tea fills every gap, so a pearl only shows where it presses against the cup, like in a real cup:
  // each one is a slightly flattened bead whose outer side sits just inside the wall, poking out of the tea.
  const pR = 0.03, pts = [], Rp = rng(11);
  for (let ring = 0; ring < 3; ring++) {
    const y = 0.006 + pR + ring * pR * 1.72, n = Math.floor(Math.PI * 2 * cupR(y) / (pR * 2.1));
    for (let i = 0; i < n; i++) {
      if (ring === 2 && Rp() < 0.4) continue;   // the top row is only partly full
      pts.push([(i + ring * 0.5 + (Rp() - 0.5) * 0.22) / n * Math.PI * 2, y + (Rp() - 0.5) * 0.008]);
    }
  }
  const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshLambertMaterial({ color: C.pearl,   // matte like everything else on the shelf, no glints
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp }), pts.length);
  pearls.renderOrder = 2;
  {
    const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
    pts.forEach(([an, y], i) => {
      const c = Math.cos(an), sn = Math.sin(an), rc = cupR(y) - 0.0015 - pR * 0.5;
      M.makeBasis(X.set(sn, 0, -c).multiplyScalar(pR), Y.set(0, pR, 0), Z.set(c, 0, sn).multiplyScalar(pR * 0.5));
      M.setPosition(c * rc, y, sn * rc);
      pearls.setMatrixAt(i, M);
    });
  }
  pearls.castShadow = pearls.receiveShadow = true;
  const lid = mesh(new THREE.CylinderGeometry(rT, rT, 0.008, 48), flat(0xFBF9FE, { transparent: true, opacity: 0.75, depthWrite: false })); lid.position.y = cupH - 0.004;
  const rim = mesh(new THREE.TorusGeometry(rT, 0.007, 8, 48), flat(0xFBF9FE)); rim.rotation.x = Math.PI / 2; rim.position.y = cupH;
  const strawPivot = new THREE.Group(); strawPivot.position.set(0.03, cupH, 0);
  const straw = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 18), flat(C.orangeLite)); straw.position.y = 0.1;
  strawPivot.add(straw); strawPivot.rotation.z = -0.2;
  const pearlSpin = new THREE.Group(); pearlSpin.add(pearls);               // the pearls swirl round the cup together
  const cupBody = new THREE.Group(); cupBody.add(tea, pearlSpin, cupWall, lid, rim, strawPivot);
  boba.add(cupBody);
  const cupRk = new Rocker(16, 0.66); spring("straw", 2.8, 0.22);
  const swirl = { t: -1, w: 0, a: 0 };   // t: time into a swirl (or -1), w and a: how fast and how far the tea has turned

  await pause();
  // ---------- the plush: his strawberry bird ----------
  // Kept as plain as everything else on the shelf: a red pear of a body sitting on the shelf, a green tuft on top, two
  // white eyes with dot pupils looking in at a little beak, three yellow seeds, two stubby wings and two round feet
  // poking out at the front. Pointing at it makes it squish and hop, the wings flap and the tuft sways, then it settles.
  const plush = new THREE.Group();
  const berry = flat(C.berry), eyeM = flat(C.white), inkM = flat(C.ink), seedM = flat(C.yellow), softM = flat(C.butter);
  const BH = 0.38, RW = 0.1835, ZS = 0.94;   // body height, widest radius, front-to-back squash
  // its outline, measured off a photo of the real one: half-width and height as fractions, bottom centre to top centre
  const OUTLINE = [[0, 0], [0.42, 0], [0.6, 0.012], [0.71, 0.04], [0.8, 0.074], [0.864, 0.103], [0.911, 0.131], [0.944, 0.16], [0.967, 0.189], [0.988, 0.246], [1, 0.303],
    [0.99, 0.36], [0.972, 0.41], [0.945, 0.46], [0.905, 0.515], [0.845, 0.575], [0.765, 0.63], [0.697, 0.674], [0.61, 0.731], [0.52, 0.789], [0.43, 0.846], [0.355, 0.9], [0.315, 0.935], [0.255, 0.965], [0.16, 0.988], [0, 1]];
  const prof = new THREE.CatmullRomCurve3(OUTLINE.map(([w, h]) => new THREE.Vector3(w * RW, h * BH, 0)), false, "centripetal").getSpacedPoints(180).map(q => new THREE.Vector2(Math.max(0, q.x), Math.max(0, q.y)));
  const pBodyM = mesh(new THREE.LatheGeometry(prof, 72, Math.PI), berry);   // starting at PI puts the seam at the back
  pBodyM.scale.z = ZS;
  // a point on the body at height fraction h, turned ph from the front, and the way the surface faces there
  const onBody = (h, ph) => {
    const y = h * BH;
    let i = 1; while (i < prof.length - 1 && !(prof[i].y >= y && prof[i - 1].y < y)) i++;
    const a = prof[i - 1], b = prof[i], r = lerp(a.x, b.x, (y - a.y) / (b.y - a.y)), dr = (b.x - a.x) / (b.y - a.y);
    return { p: new THREE.Vector3(r * Math.sin(ph), y, r * Math.cos(ph) * ZS), n: new THREE.Vector3(Math.sin(ph), -dr, Math.cos(ph) / ZS).normalize() };
  };
  // turn a thing so its +z faces along n and its +y runs up the surface
  const face = (m, n) => { const X = new THREE.Vector3(0, 1, 0).cross(n).normalize(), Y = n.clone().cross(X); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, n)); return m; };
  const dome = new THREE.SphereGeometry(1, 28, 18);
  // eyes: white domes that touch, each with a dot pupil sitting in toward the beak
  const eyeParts = [-1, 1].flatMap(sg => {
    const { p, n: f } = onBody(0.893, sg * 0.421);
    const e = face(mesh(dome, eyeM), f); e.scale.set(0.027, 0.028, 0.02); e.position.copy(p).addScaledVector(f, -0.005);
    const X = new THREE.Vector3(1, 0, 0).applyQuaternion(e.quaternion);
    const pu = face(mesh(dome, inkM), f); pu.scale.set(0.0115, 0.012, 0.0035);
    pu.position.copy(e.position).addScaledVector(f, 0.0185).addScaledVector(X, -sg * 0.006); pu.rotateY(-sg * 0.2);
    return [e, pu];
  });
  // the beak: a soft little cone pointing down between the eyes
  const beakGeo = new THREE.SphereGeometry(1, 20, 14);
  { const q = beakGeo.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 - 0.45 * smooth(-0.7, 1, q.getY(i)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } beakGeo.computeVertexNormals(); }
  const beak = mesh(beakGeo, softM);
  { const { p, n } = onBody(0.888, 0), dir = new THREE.Vector3(0, -0.86, 0.5).normalize();
    beak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); beak.scale.set(0.016, 0.027, 0.015);
    beak.position.copy(p).addScaledVector(n, 0.016).addScaledVector(dir, 0.019); }
  // the green tuft on top: three soft bumps (low, tall, middling) standing up off the crown; it sways when tapped
  const tuft = new THREE.Group(); tuft.position.set(0, BH - 0.006, 0); tuft.rotation.x = -0.12;
  const limeM = flat(C.lime);
  for (const [x, y, rx, ry, rz] of [[-0.026, 0.004, 0.016, 0.014, 0.012], [0, 0.012, 0.022, 0.022, 0.014], [0.024, 0.008, 0.016, 0.016, 0.012]]) {
    const lump = mesh(dome, limeM); lump.scale.set(rx, ry, rz); lump.position.set(x, y, 0); tuft.add(lump);
  }
  // three yellow seeds, where they sit on the real one
  const seeds = [[0.603, 0.655, -0.18], [0.467, -0.424, 0.12], [0.317, 0.373, -0.08]].map(([h, ph, tw]) => {
    const { p, n } = onBody(h, ph), m = face(mesh(dome, seedM), n);
    m.scale.set(0.012, 0.0155, 0.0045); m.position.copy(p).addScaledVector(n, -0.0015); m.rotateZ(tw); return m;
  });
  // stubby wings from the front of the sides, drooping a little; each turns at the shoulder to flap
  const wings = [-1, 1].map(sg => {
    const { p, n } = onBody(0.58, sg * 1.25);
    const pivot = new THREE.Group(); pivot.position.copy(p).addScaledVector(n, -0.01);
    const w = mesh(dome, berry); w.scale.set(0.05, 0.03, 0.022);
    w.rotation.set(0, sg * 0.15, -sg * 0.5); w.position.set(sg * 0.034 * Math.cos(0.5), -0.034 * Math.sin(0.5), 0);
    pivot.add(w); return pivot;
  });
  // two round feet poking out at the front, turned out a little
  const feet = [-1, 1].map(sg => {
    const f = mesh(dome, softM); f.scale.set(0.033, 0.016, 0.045); f.rotation.set(-0.12, sg * 0.5, 0); f.position.set(sg * 0.105, 0.015, 0.12);
    return f;
  });
  const plushBody = new THREE.Group(); plushBody.add(pBodyM, ...eyeParts, beak, tuft, ...seeds, ...wings, ...feet);
  plush.add(plushBody);
  plush.rotation.y = -0.1; plush.scale.setScalar(1.3);   // the real one is a big plush, so it stands taller than the cup
  const plushBox = (() => { plush.updateMatrixWorld(true); return new THREE.Box3().setFromObject(plush, true); })();
  spring("plushSq", 3.2, 0.3); spring("plushPress", 2.4, 0.78); spring("plushFlap", 4.4, 0.18); spring("plushTuft", 3.4, 0.24);

  await pause();
  // ---------- a record half out of its sleeve ----------
  let sleeveDone = null;
  const sleeveReady = new Promise(r => { sleeveDone = r; });
  const record = new THREE.Group();
  const sw = 0.74, lean = 0.12;
  const sleeveLean = new THREE.Group();
  const paper = flat(0xEBEBEB);
  const sleeve = mesh(rbox(sw, sw, 0.03, 0.012), [paper, paper, paper, paper, flat(0xffffff, { map: recordSleeveTex(ok => { if (ok) fit(); sleeveDone(); }) }), paper]);
  sleeve.position.set(0, sw / 2, -0.015);
  const discSlide = new THREE.Group(); discSlide.position.set(0.09, sw / 2 + 0.1, -0.04);
  const discFace = new THREE.Group(); discFace.rotation.x = Math.PI / 2;
  const discTex = recordDiscTex();
  const disc = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.012, 72), [flat(C.vinyl), flat(0xffffff, { map: discTex }), flat(0xffffff, { map: discTex })]);
  discFace.add(disc); discSlide.add(discFace);
  sleeveLean.add(sleeve, discSlide);
  sleeveLean.rotation.x = -lean;
  record.add(sleeveLean);
  record.position.z = Math.sin(lean) * sw + 0.03;
  spring("discOut", 2.1, 1);
  let discSpin = 0, discAng = 0;
  const play = { on: false, t: 0, hov: false };

  await pause();
  // ---------- basketball and pickleball ----------
  const br = 0.28;
  const bb = new THREE.Group();
  const bbMesh = mesh(new THREE.SphereGeometry(br, 64, 40), flat(0xffffff, { map: basketballTex() }));
  bbMesh.rotation.set(0.32, 0.62, 0.1);
  const bbSquash = new THREE.Group(); bbSquash.add(bbMesh); bbMesh.position.y = br;
  bb.add(bbSquash);
  const pkr = 0.1;
  const pk = new THREE.Group();
  const pkMesh = mesh(new THREE.SphereGeometry(pkr, 40, 24), flat(0xffffff, { map: pickleTex() })); pkMesh.position.y = pkr; pkMesh.rotation.set(0.4, 0.3, 0);
  const pkSquash = new THREE.Group(); pkSquash.add(pkMesh); pk.add(pkSquash);
  spring("ballPress", 3.2, 0.6); spring("pkRoll", 1.4, 0.5); spring("pkPress", 4, 0.6);
  const ballP = { y: 0, v: 0, air: false, w: 0, rot: 0, sq: 0 }, pkP = { y: 0, v: 0, air: false, w: 0, rot: 0, sq: 0 };

  await pause();
  // ---------- layout: which things sit on which shelf ----------
  const items = {
    books: { g: books, l: 0, r: booksW, z: 0, h: 1.0 },
    cones: { g: cones, l: 0, r: conesR, z: 0, h: 0.42 },
    cap: { g: cap, l: capBox.min.x, r: capBox.max.x, z: 0.3, h: 0.3 },
    boba: { g: boba, l: -rT, r: rT + 0.06, z: 0.33, h: 0.78 },
    plush: { g: plush, l: plushBox.min.x, r: plushBox.max.x, z: 0.3, h: plushBox.max.y },
    record: { g: record, l: -sw / 2, r: sw / 2 + 0.06, z: record.position.z, h: 1.0 },
    ball: { g: bb, l: -br, r: br, z: 0.38, h: 0.56 },
    pickle: { g: pk, l: -pkr, r: pkr, z: 0.44, h: 0.2 },
  };
  for (const it of Object.values(items)) scene.add(it.g);
  scene.add(pencil);
  const TIERS = [[["books", 0], ["cones", 0.08]], [["cap", 0], ["boba", 0.11], ["plush", 0.115]], [["record", 0], ["ball", 0.1], ["pickle", 0.08]]];
  const TIER_H = [1.02, 0.8, 1.02];
  let W = 2.4, ys = [0, -1.3, -2.6], pkBase = 0;
  const spans = () => TIERS.map(spec => { let x = 0; spec.forEach(([n, gap], i) => { const it = items[n]; x += (i ? gap : 0) + (it.r - it.l); }); return x; });
  function arrange() {
    const sw0 = spans(), widest = Math.max(...sw0);
    const len = Math.min(W, widest + 0.32), cx = W / 2;
    TIERS.forEach((spec, k) => {
      let x = cx - sw0[k] / 2;
      spec.forEach(([n, gap], i) => {
        const it = items[n];
        if (i) x += gap;
        it.g.position.x = x - it.l; x = it.g.position.x + it.r;
        it.g.position.y = ys[k]; it.g.position.z = it.z;
        it.g.traverse(m => m.layers.set(10 + k));
      });
      const m = shelves[k]; m.scale.x = len / 4; m.position.set(cx, ys[k] - T / 2, D / 2);
    });
    // the pencil lies in front of the cones, clear of every book (their fronts stop at z = 0.5)
    pencil.position.set(cones.position.x + 0.3, ys[0], 0.548); pencil.traverse(m => m.layers.set(10));
    pkBase = pk.position.x;
    // light, shadow cameras and contact shadows follow the layout
    const top = ys[0] + 1.2, bot = ys[2] - 0.3, Cc = new THREE.Vector3(cx, (top + bot) / 2, 0.3);
    key.position.copy(Cc).addScaledVector(L, -10); key.target.position.copy(Cc);
    occCam.position.copy(Cc).addScaledVector(L, -12); occCam.up.set(0, 1, 0); occCam.lookAt(Cc);
    const hw = W / 2 + 0.8, hh = Math.max(hw * occA.height / occA.width, (top - bot) / 2 + 0.8);
    Object.assign(occCam, { left: -hw, right: hw, top: hh, bottom: -hh }); occCam.updateProjectionMatrix(); occCam.updateMatrixWorld();
    wallMat.uniforms.occMat.value.multiplyMatrices(occCam.projectionMatrix, occCam.matrixWorldInverse);
    wall.position.set(cx, Cc.y, 0);
    contacts.forEach((c, k) => {
      const cwid = len + 0.2;
      Object.assign(c.cam, { left: -cwid / 2, right: cwid / 2, top: D / 2, bottom: -D / 2 });
      c.cam.position.set(cx, ys[k], D / 2); c.cam.updateProjectionMatrix(); c.cam.updateMatrixWorld();
      c.plane.scale.set(cwid, -D, 1); c.plane.position.set(cx, ys[k] + 0.002, D / 2);
    });
  }

  // ---------- camera: shelves land on the given pixel lines ----------
  const pad = { l: 28, r: 44, t: 36, b: 64 };
  let size = { w: 0, h: 0 }, a = 100, lastH = 0;
  function fit() {
    if (!built) return;
    const r = host.getBoundingClientRect();
    if (!r.width) return;
    const tg = opts.targets ? opts.targets() : null;
    const widest = Math.max(...spans()) + 0.3;
    let px;
    if (tg && tg.length === 3 && tg[0] > 40) {
      if (lastH) { lastH = 0; host.style.height = ""; }
      const room = [tg[0] + 16, tg[1] - tg[0] - 10, tg[2] - tg[1] - 10];
      a = Math.min(r.width / widest, ...room.map((rm, k) => rm / TIER_H[k]));
      px = tg;
    } else {
      a = r.width / widest;
      // room between shelves: the boba's straw and the record's disc (when it slides out) clear the shelf above
      const p0 = a * (TIER_H[0] + 0.08), p1 = p0 + a * (TIER_H[1] + 0.36), p2 = p1 + a * (TIER_H[2] + 0.28);
      px = [p0, p1, p2];
      const want = Math.round(p2 + a * 0.32);
      if (Math.abs(want - lastH) > 1) { lastH = want; host.style.height = want + "px"; }
    }
    W = r.width / a;
    ys = px.map(p => (px[0] - p) / (a * Math.cos(TILT)));
    arrange();
    const hostH = host.getBoundingClientRect().height;
    const roomR = Math.max(0, innerWidth - r.right - 2), pr2 = Math.min(pad.r, roomR);
    const cw = r.width + pad.l + pr2, ch = Math.max(hostH, px[2] + 20) + pad.t + pad.b;
    Object.assign(cv.style, { left: -pad.l + "px", top: -pad.t + "px", width: cw + "px", height: ch + "px" });
    renderer.setSize(cw, ch, false);
    const midY = (ys[0] + ys[2]) / 2;
    camera.position.set(W / 2, midY + 20 * Math.sin(TILT), 20 * Math.cos(TILT));
    camera.lookAt(W / 2, midY, 0);
    camera.updateMatrixWorld();
    const p = new THREE.Vector3(0, ys[0], D).applyMatrix4(camera.matrixWorldInverse);
    camera.top = p.y + (pad.t + px[0]) / a; camera.bottom = camera.top - ch / a;
    camera.left = p.x - pad.l / a; camera.right = camera.left + cw / a;
    camera.updateProjectionMatrix();
    size = { w: cw, h: ch };
    placeHits();
    draw();
  }

  // ---------- the buttons over each thing ----------
  const box = new THREE.Box3(), v = new THREE.Vector3();
  function rectOf(obj) {
    box.setFromObject(obj, true);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
      const x = (v.x + 1) / 2 * size.w - pad.l, y = (1 - v.y) / 2 * size.h - pad.t;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { x: x0, y: y0, x1, y1 };
  }
  const HIT = { cones: () => rectOf(cones), pencil: () => rectOf(pencil), cap: () => rectOf(cap), boba: () => rectOf(boba), plush: () => rectOf(plush), record: () => rectOf(record), ball: () => rectOf(bb), pickle: () => rectOf(pk) };
  bookParts.forEach((p, i) => { HIT["b" + i] = () => rectOf(p.m); });
  function placeHits() {
    for (const b of host.querySelectorAll("[data-k]")) {
      const f = HIT[b.dataset.k];
      if (!f) continue;
      const q = f(), w0 = q.x1 - q.x, h0 = q.y1 - q.y, w = Math.max(30, w0), h = Math.max(30, h0);
      Object.assign(b.style, { left: q.x - (w - w0) / 2 + "px", top: q.y - (h - h0) / 2 + "px", width: w + "px", height: h + "px" });
    }
  }

  // ---------- motion ----------
  // Each thing has two moves. Pointing at it is a light touch: it notices (a rock, a jiggle, a lift that lasts while you
  // point). Clicking or tapping is something you'd do with it: flick the pinecone, pick up the pencil, toss the cap,
  // swirl the boba, squeeze the plush, play the record, dribble the ball, bounce the pickleball off a paddle.
  // The moves follow the physics of the thing: rocking about the edge it leans on, falling under gravity, bouncing
  // lower each time, rolling as far as it turns, settling slowly when it's soft.
  let running = false, last = 0;
  const moving = () => Object.values(sp).some(s => s.moving) || c1R.moving || cupRk.moving || pLift.on || toss.on || swirl.t >= 0 || swirl.w !== 0 ||
    play.on || ballP.air || ballP.sq > 0 || pkP.air || pkP.sq > 0 || discSpin !== 0;
  const bounce = (P, dt, g, rest, onLand) => {
    if (P.air) {
      P.v -= g * dt; P.y += P.v * dt;
      if (P.y <= 0) {
        P.y = 0;
        if (P.v < -0.9) { P.sq = clamp(-P.v * 0.035, 0, 0.14); if (onLand) onLand(-P.v); P.v = -P.v * rest; }
        else { P.v = 0; P.air = false; }
      }
    }
    P.sq = Math.max(0, P.sq - dt * 1.6);
  };
  const sq = (g, s, kx = 0.05, ky = 0.07) => g.scale.set(1 + s * kx, 1 - s * ky, 1 + s * kx);
  const fp = new THREE.Vector3();
  function update(dt) {
    for (const s of Object.values(sp)) s.step(dt);
    c1R.step(dt); cupRk.step(dt);
    // books slide up out of the row, easing to a stop (friction from the books beside them, so no bounce)
    bookParts.forEach((p, i) => { p.m.position.y = p.b.h / 2 + Math.max(0, sp["book" + i].x) * p.b.h * 0.36; });
    // cones: the big one rocks on the edge of its scales. A flick tips it hard to the right, where it knocks the small
    // one (which rolls out a little and rocks back onto its side); on the way back it bumps the long one behind it.
    {
      const th = c1R.a, ex = th > 0 ? -c1Base : c1Base;
      c1w.rotation.z = th; c1w.position.x = c1X + ex * (1 - Math.cos(th)); c1w.position.y = -ex * Math.sin(th);
      if (!coneHit.right && th < -0.15) { coneHit.right = true; sp.coneRoll.kick(1.7); }
      if (coneHit.right && !coneHit.left && th > 0.05) { coneHit.left = true; sp.c2Roll.kick(-1.1); }
    }
    { const al = sp.c2Roll.x * 3.4; L2.roll.rotation.x = al; L2.roll.position.z = al * L2.r; }
    { const d = sp.coneRoll.x * 0.55; L3.roll.rotation.x = d / L3.r; L3.roll.position.z = d; }
    // pencil: rocks onto an edge of its hexagon (its middle rises as it does). Picked up by the eraser end, it pivots
    // on the tip end, then drops back under gravity, bounces once and rolls toward a face from the knock.
    if (pLift.on) {
      pLift.t += dt;
      if (!pLift.falling) {
        const k = Math.min(1, pLift.t / 0.22); pLift.a = 0.2 * k * k * (3 - 2 * k);
        if (pLift.t >= 0.3) { pLift.falling = true; pLift.w = 0; }
      } else {
        pLift.w -= 42 * Math.cos(pLift.a) * dt; pLift.a += pLift.w * dt;
        if (pLift.a <= 0) {
          pLift.a = 0;
          if (pLift.w < -1.1) { if (!pLift.rolled) { pLift.rolled = true; sp.pencilRoll.kick(-2.6); } pLift.w *= -0.28; }
          else { pLift.on = false; pLift.w = 0; }
        }
      }
    }
    liftG.rotation.z = -pLift.a;
    { const r0 = sp.pencilRoll.x, e = Math.min(Math.PI / 6, Math.abs(r0)); roll.rotation.x = Math.PI / 6 + r0; roll.position.y = pr * Math.cos(Math.PI / 6 - e); }
    // cap: rocks forward onto its brim and back. Tossed: rocks back onto the back of its base, pops up turning once and
    // lands upright with a little rock onto the brim.
    let fa = 0; fp.copy(capC);
    if (toss.on) {
      toss.t += dt; const t = toss.t;
      if (t < TOSS.t0) { const k = t / TOSS.t0; fa = TOSS.back * k * k * (3 - 2 * k); pivotAbout(fp, capBack, capC, fa); }
      else if (t < TOSS.t0 + TOSS.tf) { const u = t - TOSS.t0, k = u / TOSS.tf; fa = TOSS.back + (TAU - TOSS.back) * k; fp.set(lerp(TOSS.x0, capC.x, k), TOSS.y0 + TOSS.v * u - TOSS.g * u * u / 2, capC.z); }
      else { toss.on = false; fa = 0; sp.capTip.kick(1.5); }
    }
    capFlip.rotation.z = fa; capFlip.position.copy(fp);
    capTip.rotation.x = Math.max(0, sp.capTip.x) * 2.2;
    // boba: rocks on the rim of its base. Swirled, the cup circles on the shelf; the tea and pearls swirl with it and
    // keep turning after the cup stops (the pearls ride up the wall a little while they spin), and the straw lags.
    let ox = 0, oz = 0;
    if (swirl.t >= 0) {
      swirl.t += dt;
      const T = 1.05, k = swirl.t / T;
      if (k >= 1) swirl.t = -1;
      else {
        const env = Math.sin(Math.PI * k) ** 2 * 0.036, ph = TAU * 1.7 * swirl.t;
        ox = env * Math.sin(ph); oz = env * Math.cos(ph);
        swirl.w += (7 - swirl.w) * (1 - Math.exp(-2.6 * dt)) * Math.sin(Math.PI * k);
      }
    }
    if (swirl.t < 0) { swirl.w *= Math.exp(-1.25 * dt); if (Math.abs(swirl.w) < 0.03) swirl.w = 0; }
    swirl.a += swirl.w * dt;
    pearlSpin.rotation.y = swirl.a; pearlSpin.position.y = 0.016 * Math.min(1, Math.abs(swirl.w) / 6);
    { const th = cupRk.a, ex = th > 0 ? -rB : rB; cupBody.rotation.z = th; cupBody.position.set(ox + ex * (1 - Math.cos(th)), -ex * Math.sin(th), oz); }
    sp.straw.t = -ox * 14; strawPivot.rotation.z = -0.2 + sp.straw.x * 0.3;
    // plush: poked, it jiggles; squeezed, it squashes and bulges, holds, then fills back out slowly like stuffing does,
    // the wings pushed out by the squeeze and flapping as it lets go, the tuft springing
    sq(plushBody, sp.plushSq.x + sp.plushPress.x * 1.7, 0.06, 0.09);
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (sp.plushFlap.x * 1.1 + Math.max(0, sp.plushPress.x) * 0.4); });
    tuft.rotation.z = sp.plushTuft.x * 1.2;
    // record: while you point at it, it slides partway out of the sleeve. Played, it comes all the way out and spins up
    // like it's on a turntable, then winds down and slides back in.
    if (play.on) {
      play.t += dt;
      const target = play.t < 1.9 ? 13 : 0;
      discSpin += (target - discSpin) * (1 - Math.exp(-(target ? 3.2 : 1.3) * dt));
      if (!target && !play.hov) sp.discOut.t = 0;   // nobody pointing at it: it slides back in while it winds down
      if (play.t > 1.9 && Math.abs(discSpin) < 0.5) { play.on = false; sp.discOut.t = play.hov ? 0.45 : 0; }
    }
    if (!play.on) { discSpin *= Math.exp(-2 * dt); if (Math.abs(discSpin) < 0.05) discSpin = 0; }
    discAng += discSpin * dt; disc.rotation.y = discAng;
    discSlide.position.set(0.09 + sp.discOut.x * 0.12, sw / 2 + 0.1 + sp.discOut.x * 0.18, -0.04);
    // basketball: pressed, it gives a little under your hand. Dribbled, it's pushed down, springs up spinning and bounces
    // lower each time; its first hard landing makes the light pickleball beside it hop.
    bounce(ballP, dt, 22, 0.7, v => { ballP.w *= 0.55; if (v > 2.2 && !pkP.air) { pkP.air = true; pkP.v = 0.9 + v * 0.12; } });
    if (ballP.air) ballP.rot += ballP.w * dt;
    { const s2 = ballP.sq + Math.max(0, sp.ballPress.x) * 0.05; bbSquash.scale.set(1 + s2 * 0.6, 1 - s2, 1 + s2 * 0.6); }
    bb.position.y = ys[2] + ballP.y;
    bbMesh.rotation.z = 0.1 + ballP.rot;
    // pickleball: rolls a little when you point at it. Tapped down with a paddle, it squashes, pops up spinning and
    // bounces low (it's a light plastic ball, so it doesn't bounce back much).
    bounce(pkP, dt, 26, 0.45, () => { pkP.w *= 0.5; });
    if (pkP.air) pkP.rot += pkP.w * dt;
    { const s3 = pkP.sq + Math.max(0, sp.pkPress.x) * 0.08; pkSquash.scale.set(1 + s3 * 0.6, 1 - s3, 1 + s3 * 0.6); }
    pk.position.y = ys[2] + pkP.y; pk.position.x = pkBase + sp.pkRoll.x; pkMesh.rotation.z = -sp.pkRoll.x / pkr + pkP.rot;
    return moving();
  }
  // On software-rendered WebGL (no graphics card, some VMs) a frame with the soft shadows takes ~150 ms, so there the
  // shadows are redrawn only when things come to rest and motion stays smooth. With a graphics card they're redrawn at
  // most every 30 ms while things move (every other frame at 60 Hz): the shadow pass is five extra renders of the scene
  // and ten blurs, about as much work as the frame itself, and shadows this soft look the same updated at half rate.
  // Once things come to rest they're drawn again at full quality.
  let shAt = -1e9, shown = false;
  function draw(full = true) {
    // nothing is drawn until the shelf is shown (its canvas is invisible until then, so earlier frames were wasted)
    if (!shown) return;
    const now = performance.now();
    if (full || (!lite && now - shAt >= 30)) { shadows(); shAt = now; }
    renderer.render(scene, camera);
  }
  // While the shelf is scrolled out of view, moves keep their timing but nothing is drawn; it draws again on return.
  // Out of view means out of view: with a 120 px margin it kept drawing every frame of a move while it sat just off the
  // top of the screen, which on a phone was most of the work while you tapped the rows below it.
  let seen = true;
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) draw(); }, { rootMargin: "0px" }).observe(host);
  function loop(now) {
    const dt = Math.min(0.034, (now - last) / 1000); last = now;
    const more = update(dt);
    if (seen) draw(!more);
    if (more) requestAnimationFrame(loop); else running = false;
  }
  function go() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
  const timers = {};
  const after = (key, ms, f) => { clearTimeout(timers[key]); timers[key] = setTimeout(() => { f(); go(); }, ms); };
  // the light touch, played once each time the pointer arrives (books and the record instead stay out while you point)
  const HOVER = {
    cones() { c1R.kick(-1.5); sp.coneRoll.kick(0.45); },
    pencil() { sp.pencilRoll.kick(2.5); },
    cap() { sp.capTip.kick(0.9); },
    boba() { cupRk.kick(1.3); sp.straw.kick(1.6); },
    plush() { sp.plushSq.kick(1.1); sp.plushTuft.kick(-2.4); },
    ball() { if (ballP.air) return; sp.ballPress.t = 1; after("ball", 160, () => { sp.ballPress.t = 0; }); },
    pickle() { if (!pkP.air) sp.pkRoll.kick(0.32); },
  };
  // the interaction; each returns how long it lasts (ms), so the page can move the card back once it's over
  const CLICK = {
    cones() { coneHit.right = coneHit.left = false; c1R.kick(-3.6); return 1700; },
    pencil() { if (!pLift.on) Object.assign(pLift, { on: true, t: 0, a: 0, w: 0, falling: false, rolled: false }); return 1000; },
    cap() { if (!toss.on) { toss.on = true; toss.t = 0; } return 1050; },
    boba() { swirl.t = 0; return 2300; },
    plush() { sp.plushPress.t = 1; after("plush", 200, () => { sp.plushPress.t = 0; sp.plushFlap.kick(8); sp.plushTuft.kick(-4.2); }); return 1400; },
    record() { play.on = true; play.t = 0; sp.discOut.t = 1; return 3700; },
    ball() { if (ballP.air) return 1200; sp.ballPress.t = 2.4; after("ball", 110, () => { sp.ballPress.t = 0; ballP.air = true; ballP.v = 3.75; ballP.w = -3.2; }); return 1900; },
    pickle() { if (pkP.air) return 800; sp.pkPress.t = 1.6; after("pk", 90, () => { sp.pkPress.t = 0; pkP.air = true; pkP.v = 3.3; pkP.w = -15; }); return 1100; },
  };
  const pulled = BOOKS.map(() => false), lastHover = {};
  // where each thing can get to while it moves (its resting box grown by its reach), in the host's pixels, so a card
  // can sit clear of it. Reach is [up, right, down, left] in shelf units: [pointing, clicked].
  const REACH = {
    cones: [[0.01, 0.02, 0, 0.02], [0.01, 0.11, 0, 0.05]],
    pencil: [[0.012, 0, 0, 0], [0.16, 0, 0, 0.01]],
    cap: [[0.04, 0.02, 0, 0.02], null],
    boba: [[0.01, 0.03, 0, 0.03], [0.01, 0.09, 0, 0.05]],
    plush: [[0.01, 0.02, 0, 0.02], [0.01, 0.05, 0, 0.05]],
    record: [[0.09, 0.06, 0, 0], [0.19, 0.13, 0, 0]],
    ball: [[0.01, 0.02, 0, 0.02], [0.35, 0.03, 0, 0.03]],
    pickle: [[0.01, 0.05, 0, 0.01], [0.26, 0.05, 0, 0.02]],
  };
  // resting boxes, measured once while everything is still at the origin, relative to each thing's group
  const restOf = {}, groupOf = { cones, pencil, cap, boba, plush, record, ball: bb, pickle: pk };
  for (const [k, g] of Object.entries(groupOf)) { g.updateMatrixWorld(true); restOf[k] = new THREE.Box3().setFromObject(g, true); }
  bookParts.forEach((p, i) => { books.updateMatrixWorld(true); restOf["b" + i] = new THREE.Box3().setFromObject(p.m, true); groupOf["b" + i] = books; });
  const tierOf = { cones: 0, pencil: 0, cap: 1, boba: 1, plush: 1, record: 2, ball: 2, pickle: 2 };
  const rb = new THREE.Box3();
  function reach(k, phase = "hover") {
    const r0 = restOf[k]; if (!r0) return null;
    const g = groupOf[k];
    const at = new THREE.Vector3(k === "pickle" ? pkBase : g.position.x, k in tierOf ? ys[tierOf[k]] : g.position.y, g.position.z);
    rb.copy(r0).translate(at);
    if (!reduce) {
      const m = /^b(\d)$/.exec(k);
      if (m) {   // a book slides up its own length (the leaning one up and a little left)
        const b = BOOKS[+m[1]], up = 0.126 * b.h + 0.01;
        if (+m[1] === BOOKS.length - 1) { rb.max.y += up * Math.cos(0.26); rb.min.x -= up * Math.sin(0.26); } else rb.max.y += up;
      } else if (k === "cap" && phase === "click") {   // the toss: a full turn about the middle, at the top of its flight
        rb.max.y = Math.max(rb.max.y, at.y + TOSS.peak + capR); rb.min.x = Math.min(rb.min.x, at.x + capC.x - capR); rb.max.x = Math.max(rb.max.x, at.x + capC.x + capR);
      } else {
        const e = REACH[k][phase === "click" ? 1 : 0] || REACH[k][0];
        rb.max.y += e[0]; rb.max.x += e[1]; rb.min.y -= e[2]; rb.min.x -= e[3];
      }
    }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? rb.max.x : rb.min.x, i & 2 ? rb.max.y : rb.min.y, i & 4 ? rb.max.z : rb.min.z).project(camera);
      const x = (v.x + 1) / 2 * size.w - pad.l, y = (1 - v.y) / 2 * size.h - pad.t;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { x: x0, y: y0, x1, y1 };
  }
  const api = {
    // the pointer arrived (on = true) or left; books and the record stay out while it's there
    hover(k, on) {
      if (reduce) return;
      const m = /^b(\d)$/.exec(k);
      if (m) { const i = +m[1]; pulled[i] = on; clearTimeout(timers["book" + i]); sp["book" + i].t = on ? 0.35 : 0; go(); return; }
      if (k === "record") {
        play.hov = on;
        if (!play.on) sp.discOut.t = on ? 0.45 : 0;
        else if (!on) { play.t = Math.max(play.t, 1.9); sp.discOut.t = 0; }   // moved on mid-play: it winds down and slides back now
        go(); return;
      }
      if (!on || !HOVER[k]) return;
      const now = performance.now();
      if (now - (lastHover[k] || 0) < 700) return;
      lastHover[k] = now; HOVER[k](); go();
    },
    // a click or tap; returns how long the move lasts in ms
    poke(k) {
      if (reduce) return 0;
      const m = /^b(\d)$/.exec(k);
      if (m) {   // a tap with no pointer to hover with slides the book up for a moment
        const i = +m[1];
        if (!pulled[i]) { sp["book" + i].t = 0.35; after("book" + i, 1100, () => { if (!pulled[i]) sp["book" + i].t = 0; }); }
        go(); return 0;
      }
      const ms = CLICK[k] ? CLICK[k]() : 0; go(); return ms;
    },
    reach,
    // whether a thing's click move is still going (on a slow device the move can run behind the clock)
    busy(k) {
      switch (k) {
        case "cones": return c1R.moving || sp.coneRoll.moving || sp.c2Roll.moving;
        case "pencil": return pLift.on;
        case "cap": return toss.on;
        case "boba": return swirl.t >= 0;
        case "plush": return sp.plushPress.t > 0 || sp.plushPress.moving;
        case "record": return play.on;
        case "ball": return ballP.air || sp.ballPress.t > 0;
        case "pickle": return pkP.air || sp.pkPress.t > 0;
        default: return false;
      }
    },
    // where a thing is drawn right now, in the host's pixels (for checks)
    rect: k => (HIT[k] ? HIT[k]() : null),
    // where shelf k's front edge is drawn, in page pixels (on phones Todd stands on the bottom one)
    ledge(k = 2) {
      const m = shelves[k], half = m.scale.x * 2, r = host.getBoundingClientRect();
      const at = x => { v.set(x, ys[k], D).project(camera); return [(v.x + 1) / 2 * size.w - pad.l + r.left + scrollX, (1 - v.y) / 2 * size.h - pad.t + r.top + scrollY]; };
      const [x0, y] = at(m.position.x - half), [x1] = at(m.position.x + half);
      return { x0, x1, y };
    },
    fit,
  };
  // The shaders compile where the browser can do it off the main thread (KHR_parallel_shader_compile) and the textures
  // are sent to the graphics card a few at a time in idle moments, all before the first frame: drawing first made the
  // page stop while the driver compiled and uploaded everything at once.
  const compiled = (typeof renderer.compileAsync === "function"
    ? Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(quadScene, quadCam)]) : Promise.resolve())
    .catch(() => {})
    .then(async () => {
      if (typeof renderer.initTexture !== "function") return;
      const texes = new Set();
      scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ["map", "alphaMap", "bumpMap", "normalMap", "roughnessMap"]) if (m[k] && m[k].isTexture) texes.add(m[k]); });
      let n = 0;
      for (const t of texes) {
        if (n++ % 2 === 0) await pause();
        renderer.initTexture(t);
      }
    })
    .catch(() => {});
  function show() { if (shown) return; shown = true; draw(); }
  api.show = show;
  built = true;
  fit();
  // a frame later: fit() can set the host's height, and doing that inside the observer's own callback made browsers
  // report "ResizeObserver loop completed with undelivered notifications" as a page error
  new ResizeObserver(() => requestAnimationFrame(fit)).observe(host);
  const fontsReady = document.fonts ? Promise.all([document.fonts.ready, spineFont]).then(() => { redraws.forEach(f => f()); fit(); }) : Promise.resolve();
  // ready: the fonts are in (the titles redrawn in them, the page's columns settled) and the sleeve art has loaded or
  // failed, so the first look at the shelf is its final one; capped in case something hangs
  api.ready = Promise.race([Promise.all([fontsReady, sleeveReady, compiled]), new Promise(r => setTimeout(r, 2500))])
    .then(() => pause()).then(show)
    .then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  return api;
}
