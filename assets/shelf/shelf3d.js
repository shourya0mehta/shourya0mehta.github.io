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
  berry: 0xE45B66, lime: 0xA6C23A, pupil: 0x3A2416, butter: 0xF6E28C, beak: 0xF2DA85, seed: 0xF0CF55 };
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
    const setFont = f => { g.font = `780 ${f}px ${FONT}`; if ("fontStretch" in g) g.fontStretch = "condensed"; };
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
function recordSleeveTex() {
  // original sleeve art: a flat sunset over water
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#F4EEDF"; g.fillRect(0, 0, w, h);
    const m = 26;
    g.fillStyle = css(C.yellow); g.fillRect(m, m, w - 2 * m, h * 0.58 - m);
    g.fillStyle = css(C.orangeLite); g.beginPath(); g.arc(w * 0.5, h * 0.58, w * 0.24, Math.PI, 0); g.fill();
    g.fillStyle = css(C.blue); g.fillRect(m, h * 0.58, w - 2 * m, h * 0.42 - m);
    g.fillStyle = "#FFFFFF"; g.globalAlpha = 0.8;
    for (const [y, l] of [[0.66, 0.34], [0.74, 0.22], [0.82, 0.12]]) g.fillRect(w * (0.5 - l / 2), h * y, w * l, 7);
    g.globalAlpha = 1;
  });
}
function recordDiscTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = css(C.vinyl); g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 1.5;
    for (let r = w * 0.2; r < w * 0.49; r += 7) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = css(C.orange); g.beginPath(); g.arc(w / 2, h / 2, w * 0.17, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#F4EEDF"; g.fillRect(w * 0.43, h * 0.4, w * 0.14, h * 0.03);   // a mark on the label, so you can see it turn
    g.fillStyle = css(C.vinyl); g.beginPath(); g.arc(w / 2, h / 2, w * 0.018, 0, Math.PI * 2); g.fill();
  });
}
// ---------- a thrifted dad cap ----------
// A six-panel crown: a low dome over an oval base (heads are longer than wide), the soft front panels sitting a
// little lower, seams running from the button to the base with topstitching beside them, an eyelet in each panel.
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
// It has a top (stitched in rows that follow its edge), an underside, and a rounded front edge.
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
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = css(col); g.fillRect(0, 0, w, h);
    for (let k = 0; k <= 6; k++) {                                   // seams, with topstitching either side
      const x = k / 6 * w;
      g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(x - 1.5, 0, 3, h);
      g.strokeStyle = "rgba(246, 240, 226, .85)"; g.lineWidth = 1.6; g.setLineDash([6, 4]);
      for (const o of [-7, 7]) { g.beginPath(); g.moveTo(x + o, 6); g.lineTo(x + o, h); g.stroke(); }
      g.setLineDash([]);
    }
    for (let k = 0; k < 6; k++) {                                    // an eyelet in each panel
      const x = (k + 0.5) / 6 * w, y = 0.34 * h;
      g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(x, y, 9, 5, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(246, 240, 226, .8)"; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, 12, 7, 0, 0, Math.PI * 2); g.stroke();
    }
    g.strokeStyle = "rgba(246, 240, 226, .85)"; g.lineWidth = 1.6; g.setLineDash([6, 4]);
    g.beginPath(); g.moveTo(0, h * 0.95); g.lineTo(w, h * 0.95); g.stroke(); g.setLineDash([]);
    // the back: an arched opening over the adjustable strap, with its little metal slider
    g.fillStyle = "rgba(24, 52, 38, .7)"; g.beginPath(); g.moveTo(w * 0.42, h); g.lineTo(w * 0.42, h * 0.8); g.quadraticCurveTo(w * 0.5, h * 0.5, w * 0.58, h * 0.8); g.lineTo(w * 0.58, h); g.fill();
    g.fillStyle = css(col); g.fillRect(w * 0.42, h * 0.86, w * 0.16, h * 0.1);
    g.fillStyle = "#C9CCD2"; g.fillRect(w * 0.488, h * 0.845, w * 0.024, h * 0.13);
  });
}
function capBrimTex(col) {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = css(col); g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(246, 240, 226, .85)"; g.lineWidth = 1.6; g.setLineDash([6, 4]);
    for (const l of [0.32, 0.47, 0.62, 0.76, 0.89]) { g.beginPath(); g.moveTo(0, (1 - l) * h); g.lineTo(w, (1 - l) * h); g.stroke(); }
  });
}
// ---------- the things ----------
const BOOKS = [
  { t: "The Creative Act", c: C.ink, ink: "#F4EEDF", h: 0.97, w: 0.17, d: 0.4 },
  { t: "Norwegian Wood", c: C.green, ink: "#FFFFFF", h: 0.88, w: 0.15, d: 0.38 },
  { t: "Dreams from My Father", c: C.orangeLite, ink: "#FFFFFF", h: 0.95, w: 0.18, d: 0.41 },
  { t: "Tao Te Ching", c: C.yellow, ink: "#26262B", h: 0.8, w: 0.14, d: 0.36 },
  { t: "When Breath Becomes Air", c: C.paper, ink: "#26262B", h: 1.0, w: 0.17, d: 0.4 },
  { t: "Looking for Alaska", c: C.blue, ink: "#26262B", h: 0.87, w: 0.15, d: 0.38 },
];
function makeBook(b) {
  const cover = flat(b.c);
  const sp = flat(0xffffff, { map: spineTitleTex(b) });
  const pg = flat(0xffffff, { map: pagesTex(css(b.c), true) });
  return mesh(rbox(b.w, b.h, b.d, 0.02), [cover, cover, pg, cover, sp, cover]);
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

export function mountShelf(host, opts = {}) {
  const cv = host.querySelector("canvas");
  let renderer;
  const lite = softwareGL();
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !lite, alpha: true, powerPreference: "low-power" }); }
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

  // ---------- shelves ----------
  const shelfMat = flat(C.shelf);
  const shelves = [0, 1, 2].map(() => { const m = mesh(rbox(4, T, D, 0.03, 4), shelfMat); m.layers.set(3); scene.add(m); return m; });

  const sp = {};   // springs, by name
  const spring = (name, f, z) => (sp[name] = new Spring(0, f, z));

  // ---------- books: five standing, the last leaning on them; each one slides up when you point at it ----------
  const books = new THREE.Group();
  const bookParts = [];
  let bx = 0;
  BOOKS.forEach((b, i) => {
    const m = makeBook(b);
    const slot = new THREE.Group(); slot.add(m);
    m.position.y = b.h / 2;
    spring("book" + i, 3.2, 0.62);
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
  spring("c1Rock", 1.8, 0.28); spring("c2Roll", 1.5, 0.35); spring("coneRoll", 1.6, 0.34);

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
  pencil.add(roll);
  pencil.rotation.y = 0.03;
  spring("pencilRoll", 2.2, 0.5); spring("pencilHop", 3.4, 0.42);

  // ---------- a thrifted dad cap, side on, brim to the right ----------
  const capCol = 0x5E9E78, Rx = 0.24, Rz = 0.27, Hc = 0.23, Lb = 0.2, phiB = 1.3;
  const cap = new THREE.Group(); cap.rotation.y = 1.2;
  const capTip = new THREE.Group(); capTip.position.z = Rz + Lb;          // tips forward on the brim's edge, like tipping a hat
  const capBody = new THREE.Group(); capBody.position.z = -(Rz + Lb);
  const crown = mesh(capCrownGeo(Rx, Rz, Hc), flat(0xffffff, { map: capCrownTex(capCol), side: THREE.DoubleSide }));
  const capBrim = mesh(capBrimGeo(Rx, Rz, phiB, Lb, 0.012), [flat(0xffffff, { map: capBrimTex(capCol) }), flat(0x8E9A92), flat(capCol)]);
  const capButton = mesh(new THREE.SphereGeometry(0.021, 16, 10), flat(capCol)); capButton.scale.set(1, 0.5, 1); capButton.position.set(0, Hc + 0.003, -0.018);
  const capShape = new THREE.Group(); capShape.add(crown, capBrim, capButton);
  capShape.rotation.x = -0.05;                                                // rests on the back of its base and the bent brim
  capBody.add(capShape); capTip.add(capBody); cap.add(capTip);
  { cap.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(capShape); capShape.position.y -= bb.min.y; }
  const capBox = (() => { cap.updateMatrixWorld(true); return new THREE.Box3().setFromObject(cap); })();
  spring("capTip", 2.4, 0.42);

  // ---------- taro boba in a clear cup: the lavender tea fills it, pearls settled at the bottom against the cup ----------
  const boba = new THREE.Group();
  const cupH = 0.48, rT = 0.152, rB = 0.122;
  const cupR = y => rB + (rT - rB) * y / cupH;
  const clear = flat(0xF4F0FB, { transparent: true, opacity: 0.3, depthWrite: false });
  const cupWall = mesh(new THREE.CylinderGeometry(rT, rB, cupH, 48, 1, true), clear); cupWall.position.y = cupH / 2;
  const fillY = cupH - 0.022, teaGap = 0.006;
  const tea = mesh(new THREE.CylinderGeometry(cupR(fillY) - teaGap, cupR(0.004) - teaGap, fillY - 0.004, 48), flat(C.taro)); tea.position.y = (fillY + 0.004) / 2;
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
  const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhongMaterial({ color: 0x2A1B22, specular: 0x8A7C84, shininess: 60 }), pts.length);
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
  const cupBody = new THREE.Group(); cupBody.add(tea, pearls, cupWall, lid, rim, strawPivot);
  boba.add(cupBody);
  spring("bobaHop", 3.2, 0.32); spring("straw", 3.6, 0.2);

  // ---------- the plush: his strawberry bird ----------
  // Sitting the way a soft toy sits: a pear of a body flat on the shelf, a green felt cap down to its eyes, two
  // fluffy white eyes that touch (brown pupils looking in at the beak), three yellow seeds, stubby wings, and puffy
  // duck feet poking out at the front with their toes fanned up. Pointing at it still makes it squish and hop; now
  // the wings flap and the cap jiggles too, then everything settles.
  const plush = new THREE.Group();
  const berry = flat(C.berry), eyeM = flat(C.white), pupilM = flat(C.pupil), seedM = flat(C.seed), footM = flat(C.butter);
  const BH = 0.38, RW = 0.1835, ZS = 0.94;   // body height, widest radius, front-to-back squash
  // its outline, measured off a photo of the real one: half-width and height as fractions, bottom centre to top centre
  const OUTLINE = [[0, 0], [0.42, 0], [0.6, 0.012], [0.71, 0.04], [0.8, 0.074], [0.864, 0.103], [0.911, 0.131], [0.944, 0.16], [0.967, 0.189], [0.988, 0.246], [1, 0.303],
    [0.99, 0.36], [0.972, 0.41], [0.945, 0.46], [0.905, 0.515], [0.845, 0.575], [0.765, 0.63], [0.697, 0.674], [0.61, 0.731], [0.52, 0.789], [0.43, 0.846], [0.345, 0.903], [0.29, 0.935], [0.22, 0.965], [0.13, 0.99], [0, 1]];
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
  // a soft drop: a sphere drawn in to a rounded point at +y (the beak and the seeds)
  const drop = pinch => {
    const g = new THREE.SphereGeometry(1, 22, 16), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const k = 1 - pinch * smooth(-0.7, 1, q.getY(i)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); }
    g.computeVertexNormals(); return g;
  };
  // eyes: big white domes that touch, turned a little toward you; each pupil sits in toward the beak
  const eyeParts = [-1, 1].flatMap(sg => {
    const { p, n: f } = onBody(0.888, sg * 0.412);
    const e = face(mesh(dome, eyeM), f); e.scale.set(0.027, 0.028, 0.021); e.position.copy(p).addScaledVector(f, -0.005);
    const X = new THREE.Vector3(1, 0, 0).applyQuaternion(e.quaternion);
    const pu = face(mesh(dome, pupilM), f); pu.scale.set(0.0115, 0.012, 0.0035);
    pu.position.copy(e.position).addScaledVector(f, 0.0195).addScaledVector(X, -sg * 0.006); pu.rotateY(-sg * 0.2);
    return [e, pu];
  });
  // the beak: a soft yellow drop pointing down from between the eyes, over their inner edges
  const beak = mesh(drop(0.5), flat(C.beak));
  { const { p, n } = onBody(0.885, 0), dir = new THREE.Vector3(0, -0.86, 0.5).normalize();
    beak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); beak.scale.set(0.016, 0.028, 0.015);
    beak.position.copy(p).addScaledVector(n, 0.016).addScaledVector(dir, 0.019); }
  // the green felt cap: a puffy dome over the top of the head, down to the eyes at the front, its edge a little wavy
  const leafGeo = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, 1.5);
  { const q = leafGeo.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = smooth(0.5, 1.5, Math.acos(clamp(y, -1, 1))), az = Math.atan2(x, z);
      q.setY(i, y + k * (0.3 * Math.pow(Math.max(0, Math.cos(az)), 1.5) - 0.12 * (0.5 + 0.5 * Math.cos(az * 6))));
    }
    leafGeo.computeVertexNormals(); }
  const leafCap = new THREE.Group(); leafCap.position.y = 0.3505;
  const leafM = mesh(leafGeo, flat(C.lime, { side: THREE.DoubleSide })); leafM.scale.set(0.058, 0.042, 0.058 * ZS);
  leafCap.add(leafM);
  // three yellow seeds, little drops pointing up, where they sit on the real one
  const seedGeo = drop(0.55);
  const seeds = [[0.603, 0.655, -0.18], [0.467, -0.424, 0.12], [0.317, 0.373, -0.08]].map(([h, ph, tw]) => {
    const { p, n } = onBody(h, ph), m = face(mesh(seedGeo, seedM), n);
    m.scale.set(0.0125, 0.0165, 0.0045); m.position.copy(p).addScaledVector(n, -0.0015); m.rotateZ(tw); return m;
  });
  // stubby wings from the front of the sides, pointing out and a little down; each turns at the shoulder to flap
  const wingGeo = drop(0.32);
  const wings = [-1, 1].map(sg => {
    const { p, n } = onBody(0.58, sg * 1.25);
    const pivot = new THREE.Group(); pivot.position.copy(p).addScaledVector(n, -0.01);
    const w = mesh(wingGeo, berry); w.scale.set(0.034, 0.056, 0.023);   // a drop on its side: fat at the root, rounder and thinner out at the tip
    w.rotation.set(0, sg * 0.15, -sg * (Math.PI / 2 + 0.6)); w.position.set(sg * 0.036 * Math.cos(0.6), -0.036 * Math.sin(0.6), 0);
    pivot.add(w); return pivot;
  });
  // puffy duck feet poking out under the front, toes fanned up and out
  const footShape = new THREE.Shape(Array.from({ length: 121 }, (_, i) => {
    const a = -Math.PI + i / 120 * Math.PI * 2;   // round from the heel, through the toes (+y), back to the heel
    const r = 0.013 + 0.036 * [-0.8, 0, 0.8].reduce((s, c) => s + Math.exp(-Math.pow(Math.abs(a - c) / 0.3, 2.4)), 0);
    return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r);
  }));
  const footGeo = new THREE.ExtrudeGeometry(footShape, { depth: 0.011, bevelEnabled: true, bevelThickness: 0.0065, bevelSize: 0.0065, bevelSegments: 4, curveSegments: 4 });
  footGeo.translate(0, 0, -0.0055);
  const feet = [-1, 1].map(sg => {
    const f = mesh(footGeo, footM); f.rotation.set(-0.3, sg * 0.2, -sg * 0.8); f.position.set(sg * 0.112, 0, 0.13);
    f.updateMatrixWorld(); f.position.y -= new THREE.Box3().setFromObject(f, true).min.y - 0.001; return f;
  });
  const plushBody = new THREE.Group(); plushBody.add(pBodyM, ...eyeParts, beak, leafCap, ...seeds, ...wings, ...feet);
  plush.add(plushBody);
  plush.rotation.y = -0.1; plush.scale.setScalar(1.12);   // a touch bigger than the measurements, so its face reads at shelf size
  const plushBox = (() => { plush.updateMatrixWorld(true); return new THREE.Box3().setFromObject(plush, true); })();
  spring("plushSq", 3.4, 0.28); spring("plushHop", 3.0, 0.3); spring("plushFlap", 4.4, 0.15); spring("plushCap", 3.6, 0.22);

  // ---------- a record half out of its sleeve (original sleeve art) ----------
  const record = new THREE.Group();
  const sw = 0.74, lean = 0.12;
  const sleeveLean = new THREE.Group();
  const paper = flat(C.paper);
  const sleeve = mesh(rbox(sw, sw, 0.03, 0.012), [paper, paper, paper, paper, flat(0xffffff, { map: recordSleeveTex() }), paper]);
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
  spring("discOut", 2.6, 0.55);
  let discSpin = 0, discAng = 0;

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
  spring("ballHop", 4, 0.5); spring("pkRoll", 1.4, 0.5);
  const ballP = { y: 0, v: 0, air: false, rot: 0, sq: 0 }, pkP = { y: 0, v: 0, air: false, sq: 0 };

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
  const TIERS = [[["books", 0], ["cones", 0.08]], [["cap", 0], ["boba", 0.16], ["plush", 0.12]], [["record", 0], ["ball", 0.1], ["pickle", 0.08]]];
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
      const p0 = a * (TIER_H[0] + 0.08), p1 = p0 + a * (TIER_H[1] + 0.24), p2 = p1 + a * (TIER_H[2] + 0.2);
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
  let running = false, last = 0;
  const moving = () => Object.values(sp).some(s => s.moving) || ballP.air || ballP.sq > 0 || pkP.air || pkP.sq > 0 || Math.abs(discSpin) > 0.02;
  const bounce = (P, dt, g, rest, onLand) => {
    if (P.air) {
      P.v -= g * dt; P.y += P.v * dt;
      if (P.y <= 0) {
        P.y = 0;
        if (P.v < -0.9) { P.sq = clamp(-P.v * 0.035, 0, 0.14); if (onLand) onLand(-P.v); P.v = -P.v * rest; }
        else { P.v = 0; P.air = false; }
      }
    }
    P.sq = Math.max(0, P.sq - dt * 1.2);
  };
  const sq = (g, s, kx = 0.05, ky = 0.07) => g.scale.set(1 + s * kx, 1 - s * ky, 1 + s * kx);
  function update(dt) {
    for (const s of Object.values(sp)) s.step(dt);
    bookParts.forEach((p, i) => { p.m.position.y = p.b.h / 2 + Math.max(0, sp["book" + i].x) * p.b.h * 0.36; });
    // cones: the big one rocks on the edge of its scales, the long one rolls a little, the small one rolls off the pile and back
    { const th = sp.c1Rock.x * 0.75, ex = th > 0 ? -c1Base : c1Base; c1w.rotation.z = th; c1w.position.x = c1X + ex * (1 - Math.cos(th)); c1w.position.y = -ex * Math.sin(th); }
    { const al = sp.c2Roll.x * 3.4; L2.roll.rotation.x = al; L2.roll.position.z = al * L2.r; }
    { const d = sp.coneRoll.x * 0.55; L3.roll.rotation.x = d / L3.r; L3.roll.position.z = d; }
    // pencil: hops and turns one face, in place
    roll.rotation.x = Math.PI / 6 + sp.pencilRoll.x; roll.position.y = apothem + Math.max(0, sp.pencilHop.x) * 0.35;
    // cap: tips forward like a hat and settles
    capTip.rotation.x = Math.max(0, sp.capTip.x) * 2.2;
    // boba: hops, the straw bobs
    cupBody.position.y = Math.max(0, sp.bobaHop.x) * 0.1; sq(cupBody, Math.max(0, -sp.bobaHop.x) * 1.5, 0.04, 0.06); strawPivot.rotation.z = -0.2 + sp.straw.x * 0.3;
    // plush: squish and a happy hop; the wings flap and the cap jiggles, then both settle
    plushBody.position.y = Math.max(0, sp.plushHop.x) * 0.12; sq(plushBody, sp.plushSq.x + Math.max(0, -sp.plushHop.x) * 1.2, 0.06, 0.09);
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * sp.plushFlap.x * 1.1; });
    { const s = sp.plushCap.x * 0.5; leafCap.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5); }
    // record: slides out of the sleeve, spins while out
    discSlide.position.set(0.09 + sp.discOut.x * 0.12, sw / 2 + 0.1 + sp.discOut.x * 0.18, -0.04);
    if (Math.abs(discSpin) > 0.02) { discAng += discSpin * dt; discSpin *= Math.exp(-1.1 * dt); } else discSpin = 0;
    disc.rotation.y = discAng;
    // basketball and pickleball: real bounces; the ball's landing nudges the pickleball
    bounce(ballP, dt, 22, 0.52, v => { if (v > 2.2) sp.pkRoll.kick(0.35); });
    bbSquash.scale.set(1 + ballP.sq * 0.6, 1 - ballP.sq, 1 + ballP.sq * 0.6);
    bb.position.y = ys[2] + ballP.y + sp.ballHop.x;
    bbMesh.rotation.z = 0.1 - ballP.y * 0.4;
    bounce(pkP, dt, 26, 0.5);
    pkSquash.scale.set(1 + pkP.sq * 0.6, 1 - pkP.sq, 1 + pkP.sq * 0.6);
    pk.position.y = ys[2] + pkP.y; pk.position.x = pkBase + sp.pkRoll.x; pkMesh.rotation.z = -sp.pkRoll.x / pkr;
    return moving();
  }
  // On software-rendered WebGL (no graphics card, some VMs) a frame with the soft shadows takes ~150 ms, so there the
  // shadows are redrawn only when things come to rest and motion stays smooth. Graphics cards redraw them every frame.
  function draw(full = true) { if (full || !lite) shadows(); renderer.render(scene, camera); }
  function loop(now) {
    const dt = Math.min(0.034, (now - last) / 1000); last = now;
    const more = update(dt);
    draw(!more);
    if (more) requestAnimationFrame(loop); else running = false;
  }
  function go() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
  const timers = {};
  const after = (key, ms, f) => { clearTimeout(timers[key]); timers[key] = setTimeout(() => { f(); go(); }, ms); };
  const ACT = {
    cones() { sp.c1Rock.kick(2.6); after("c2", 90, () => sp.c2Roll.kick(-2.4)); after("c3", 170, () => sp.coneRoll.kick(2.4)); },
    pencil() { sp.pencilHop.kick(3); sp.pencilRoll.t += Math.PI / 3; },
    cap() { sp.capTip.kick(2.6); },
    boba() { sp.bobaHop.kick(2.6); sp.straw.kick(2.4); },
    plush() { sp.plushHop.kick(2.8); sp.plushSq.kick(1.6); sp.plushFlap.kick(10); sp.plushCap.kick(-4); },
    record() { sp.discOut.t = 1; discSpin = Math.min(discSpin + 7, 12); after("disc", 1500, () => { sp.discOut.t = 0; }); },
    ball() { if (!ballP.air) { ballP.air = true; ballP.v = 4.4; } },
    pickle() { if (!pkP.air) { pkP.air = true; pkP.v = 3.2; } },
  };
  // a book slides up while you point at it; a tap (no pointer to hover with) slides it up for a moment
  const pulled = BOOKS.map(() => false);
  BOOKS.forEach((b, i) => {
    ACT["b" + i] = () => { if (pulled[i]) return; sp["book" + i].t = 0.35; after("book" + i, 1100, () => { if (!pulled[i]) sp["book" + i].t = 0; }); };
  });
  const api = {
    poke(k) { if (reduce) return; ACT[k] && ACT[k](); go(); },
    hover(k, on) {
      if (reduce) return;
      const m = /^b(\d)$/.exec(k); if (!m) return;
      const i = +m[1]; pulled[i] = on; clearTimeout(timers["book" + i]); sp["book" + i].t = on ? 0.35 : 0; go();
    },
    fit,
  };
  fit();
  new ResizeObserver(() => fit()).observe(host);
  if (document.fonts) document.fonts.ready.then(() => { redraws.forEach(f => f()); fit(); });
  return api;
}
