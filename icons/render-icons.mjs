// Renders icons/icon.svg's mark to the PNGs the manifest and iOS home screen use.
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(w, h, rgba) {
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function draw(size) {
  const img = Buffer.alloc(size * size * 4);
  const set = (x, y, r, g, b, a) => {
    x = x | 0; y = y | 0;
    if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
    const i = (y * size + x) * 4;
    const aa = Math.max(0, Math.min(255, a)) / 255;
    const ia = 1 - aa;
    img[i] = img[i] * ia + r * aa;
    img[i + 1] = img[i + 1] * ia + g * aa;
    img[i + 2] = img[i + 2] * ia + b * aa;
    img[i + 3] = 255;
  };
  const fill = (r, g, b) => { for (let i = 0; i < img.length; i += 4) { img[i] = r; img[i + 1] = g; img[i + 2] = b; img[i + 3] = 255; } };
  fill(16, 23, 20);
  const s = size;
  const cx = s * 0.5, cy = s * 0.57, R = s * 0.33;
  for (let y = (cy - R - 2) | 0; y <= cy + R + 2; y++) {
    for (let x = (cx - R - 2) | 0; x <= cx + R + 2; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > R + 0.8) continue;
      const edge = Math.max(0, Math.min(1, R + 0.6 - d));
      const t = Math.max(0, Math.min(1, d / R));
      const light = Math.max(0, 1 - Math.hypot(dx + R * 0.35, dy + R * 0.42) / (R * 1.4));
      const rr = 22 + t * 10 + light * 48;
      const gg = 64 + (1 - t) * 40 + light * 70;
      const bb = 42 + light * 28;
      set(x, y, rr, gg, bb, edge * 255);
    }
  }
  // cup rim + hole
  const cup = (rx, ry, y0, r, g, b) => {
    for (let y = (y0 - ry - 1) | 0; y <= y0 + ry + 1; y++) {
      for (let x = (cx - rx - 1) | 0; x <= cx + rx + 1; x++) {
        const e = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - y0) / ry) ** 2;
        if (e > 1.05) continue;
        const a = Math.max(0, Math.min(1, (1.05 - e) / 0.12));
        set(x, y, r, g, b, a * 255);
      }
    }
  };
  cup(s * 0.085, s * 0.052, cy + s * 0.01, 244, 241, 234);
  cup(s * 0.052, s * 0.031, cy + s * 0.01, 14, 18, 16);
  // pole, planted in the cup
  const px = cx;
  const y1 = cy - s * 0.34, y2 = cy + s * 0.02;
  const pw = Math.max(1.6, s * 0.016);
  for (let y = y1 | 0; y <= y2; y++) {
    for (let x = (px - pw) | 0; x <= px + pw; x++) {
      const a = Math.max(0, 1 - Math.abs(x + 0.5 - px) / pw);
      set(x, y, 244, 241, 234, a * 255);
    }
  }
  // flag
  const fy = y1;
  const fh = s * 0.145, fw = s * 0.20;
  for (let y = fy | 0; y <= fy + fh; y++) {
    const u = (y - fy) / fh;
    const x0 = px, x1 = px + fw;
    for (let x = x0 | 0; x <= x1; x++) {
      const shade = u < 0.55 ? 1 : 0.82;
      set(x, y, 215 * shade, 181 * shade, 109 * shade, 255);
    }
  }
  return img;
}

function boxDown(src, sw, size) {
  const out = Buffer.alloc(size * size * 4);
  const n = sw / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0, c = 0;
      const x0 = (x * n) | 0, x1 = Math.min(sw, ((x + 1) * n) | 0);
      const y0 = (y * n) | 0, y1 = Math.min(sw, ((y + 1) * n) | 0);
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * sw + xx) * 4;
          r += src[i]; g += src[i + 1]; b += src[i + 2]; a += src[i + 3]; c++;
        }
      }
      const o = (y * size + x) * 4;
      out[o] = r / c; out[o + 1] = g / c; out[o + 2] = b / c; out[o + 3] = a / c;
    }
  }
  return out;
}

function writeSize(name, size) {
  const big = size * 3;
  const rgba = boxDown(draw(big), big, size);
  fs.writeFileSync(path.join(dir, name), encodePNG(size, size, rgba));
}

writeSize('apple-touch-icon.png', 180);
writeSize('icon-192.png', 192);
writeSize('icon-512.png', 512);
writeSize('favicon-32.png', 32);
console.log('icons written');
