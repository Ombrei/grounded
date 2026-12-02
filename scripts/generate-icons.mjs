import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter none
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min = 0, max = 255) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function drawGroundedIcon(size, transparentCorners = true) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const cornerRadius = size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = x / size;
      const ny = y / size;

      // Rounded rect SDF
      const qx = Math.abs(x + 0.5 - cx) - (cx - cornerRadius);
      const qy = Math.abs(y + 0.5 - cy) - (cy - cornerRadius);
      const outDist =
        Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
        Math.min(Math.max(qx, qy), 0) -
        cornerRadius;

      let alpha = 255;
      if (transparentCorners) {
        if (outDist > 0.7) alpha = 0;
        else if (outDist > -0.7) alpha = clamp((0.7 - outDist) * 180);
      }

      // Deep glassmorphic dark backdrop gradient
      let r = 10 + nx * 16 + (1 - ny) * 10;
      let g = 14 + nx * 14 + ny * 12;
      let b = 28 + nx * 28 + (1 - ny) * 20;

      // Subtle indigo/teal radial glow
      const glowDist = Math.hypot(nx - 0.5, ny - 0.48);
      const glow = Math.max(0, 1 - glowDist * 1.9);
      r += glow * 32;
      g += glow * 58;
      b += glow * 92;

      // Outer luminous ring
      const ringDist = Math.abs(Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - size * 0.31);
      const ringThick = size * 0.045;
      if (ringDist < ringThick) {
        const k = Math.max(0, 1 - ringDist / ringThick);
        const mix = Math.min(1, k * 1.25);
        const tr = 99 + nx * 30;
        const tg = 165 + ny * 55;
        const tb = 241;
        r = r * (1 - mix) + tr * mix;
        g = g * (1 - mix) + tg * mix;
        b = b * (1 - mix) + tb * mix;
      }

      // Inner grounded check / anchor mark
      const d1 = distToSegment(
        x + 0.5,
        y + 0.5,
        size * 0.36,
        size * 0.51,
        size * 0.46,
        size * 0.61
      );
      const d2 = distToSegment(
        x + 0.5,
        y + 0.5,
        size * 0.46,
        size * 0.61,
        size * 0.65,
        size * 0.40
      );
      const dCheck = Math.min(d1, d2);
      const checkThick = size * 0.042;
      if (dCheck < checkThick) {
        const k = Math.max(0, 1 - dCheck / checkThick);
        const mix = Math.min(1, k * 1.4);
        r = r * (1 - mix) + 186 * mix;
        g = g * (1 - mix) + 245 * mix;
        b = b * (1 - mix) + 235 * mix;
      }

      rgba[idx] = clamp(r);
      rgba[idx + 1] = clamp(g);
      rgba[idx + 2] = clamp(b);
      rgba[idx + 3] = alpha;
    }
  }
  return encodePng(size, size, rgba);
}

const root = path.resolve(import.meta.dirname, '..');
const webIconsDir = path.join(root, 'apps', 'web', 'public', 'icons');
const desktopAssetsDir = path.join(root, 'apps', 'desktop', 'assets');
fs.mkdirSync(webIconsDir, { recursive: true });
fs.mkdirSync(desktopAssetsDir, { recursive: true });

fs.writeFileSync(path.join(webIconsDir, 'icon-192.png'), drawGroundedIcon(192, true));
fs.writeFileSync(path.join(webIconsDir, 'icon-512.png'), drawGroundedIcon(512, true));
fs.writeFileSync(path.join(webIconsDir, 'apple-touch-icon.png'), drawGroundedIcon(180, false));
fs.writeFileSync(path.join(desktopAssetsDir, 'icon.png'), drawGroundedIcon(256, true));
fs.writeFileSync(path.join(desktopAssetsDir, 'tray.png'), drawGroundedIcon(32, true));

console.log('Generated Grounded PNG icons in apps/web/public/icons and apps/desktop/assets');
