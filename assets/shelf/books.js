import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/RoundedBoxGeometry.js";

// Six title treatments, printed on solid-color, spine-facing book shapes.
export const BOOKS = [
  { t: "The Creative Act", c: "#4D62AD", ink: "#FFF5DC", font: "Baskerville", weight: 600, h: 0.97, w: 0.17, d: 0.22 },
  { t: "Norwegian Wood", c: "#C94B39", ink: "#FFF8EF", font: "Gill Sans", weight: 600, h: 0.88, w: 0.15, d: 0.21 },
  { t: "Dreams from My Father", c: "#F4C264", ink: "#382B22", font: "Georgia", weight: 700, h: 0.95, w: 0.18, d: 0.23 },
  { t: "Tao Te Ching", c: "#34785A", ink: "#FCF2DA", font: "Baskerville", weight: 600, caps: true, tracking: 5, h: 0.8, w: 0.14, d: 0.19 },
  { t: "When Breath Becomes Air", c: "#C9A6DE", ink: "#2F253D", font: "Avenir Next Condensed", weight: 600, h: 1.0, w: 0.17, d: 0.22 },
  { t: "Looking for Alaska", c: "#7DBFDE", ink: "#1E303C", font: "Arial Narrow", weight: 700, h: 0.87, w: 0.15, d: 0.21 },
];

const FALLBACKS = {
  Baskerville: 'Georgia, "Times New Roman", serif',
  "Gill Sans": '"Trebuchet MS", Arial, sans-serif',
  Georgia: '"Times New Roman", serif',
  "Avenir Next Condensed": '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif',
  "Arial Narrow": '"Liberation Sans Narrow", "Helvetica Neue", Arial, sans-serif',
};
const redraws = [];

function spineTexture(book) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = Math.round(canvas.width * book.h / book.w);
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const title = book.caps ? book.t.toUpperCase() : book.t;
  const draw = () => {
    const { width, height } = canvas;
    ctx.fillStyle = book.c;
    ctx.fillRect(0, 0, width, height);
    const edgeShade = ctx.createLinearGradient(0, 0, width, 0);
    edgeShade.addColorStop(0, "rgba(255, 255, 255, 0.17)");
    edgeShade.addColorStop(0.13, "rgba(255, 255, 255, 0)");
    edgeShade.addColorStop(0.84, "rgba(0, 0, 0, 0)");
    edgeShade.addColorStop(1, "rgba(0, 0, 0, 0.15)");
    ctx.fillStyle = edgeShade;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = book.ink;
    const bandHeight = width * 0.042;
    const bandInset = height * 0.041;
    for (const center of [bandInset, height - bandInset]) {
      ctx.fillRect(0, center - bandHeight / 2, width, bandHeight);
    }
    ctx.restore();

    let size = width * 0.63;
    const setFont = () => { ctx.font = `${book.weight} ${size}px "${book.font}", ${FALLBACKS[book.font]}`; };
    setFont();
    const tracking = book.tracking || 0;
    const gapWidth = tracking * (title.length - 1);
    const titleWidth = ctx.measureText(title).width;
    const titleInset = bandInset + bandHeight / 2 + width * 0.23;
    const room = Math.min(height * 0.84, height - 2 * titleInset) - gapWidth;
    if (titleWidth > room) { size *= room / titleWidth; setFont(); }
    const metrics = ctx.measureText(title);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = book.ink;
    const baseline = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
    let x = -(metrics.width + gapWidth) / 2;
    if (tracking) {
      for (const char of title) {
        ctx.fillText(char, x, baseline);
        x += ctx.measureText(char).width + tracking;
      }
    } else ctx.fillText(title, x, baseline);
    ctx.restore();
    texture.needsUpdate = true;
  };
  draw();
  redraws.push(draw);
  return texture;
}

export function makeBook(book) {
  const solid = new THREE.MeshLambertMaterial({ color: book.c });
  const spine = new THREE.MeshLambertMaterial({ map: spineTexture(book) });
  const geometry = new RoundedBoxGeometry(book.w, book.h, book.d, 3, 0.008);
  const mesh = new THREE.Mesh(geometry, [solid, solid, solid, solid, spine, solid]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function redrawBookTextures() { redraws.forEach(draw => draw()); }
