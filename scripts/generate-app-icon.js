#!/usr/bin/env node
/**
 * Generates crisp 256x256 PNG and multi-resolution Windows .ICO app icon
 * from our cute White & Orange cat pixel sprite on a warm pastel badge!
 */
'use strict';

const fs = require('fs');
const path = require('path');
const NekoSprites = require('../src/shared/pixel-sprites');
const { encodePNG } = require('../src/main/cursor-binary');

function renderBadgeIcon(size) {
  const rgba = new Uint8ClampedArray(size * size * 4);
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const radius = size * 0.47;
  const borderR = size * 0.44;

  // Warm peach rounded badge background
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= radius) {
        const idx = (y * size + x) * 4;
        if (d > borderR) {
          // Warm terracotta border
          rgba[idx] = 231;
          rgba[idx + 1] = 111;
          rgba[idx + 2] = 81;
          rgba[idx + 3] = 255;
        } else {
          // Soft cream center
          rgba[idx] = 255;
          rgba[idx + 1] = 244;
          rgba[idx + 2] = 228;
          rgba[idx + 3] = 255;
        }
      }
    }
  }

  // Draw crisp upscaled 24x24 White & Orange cat centered inside the badge
  const catRgba = NekoSprites.renderPoseRGBA('white_orange', 'sit_0', { collar: true });
  const scale = Math.max(1, Math.floor((size * 0.78) / 24));
  const ox = Math.floor((size - 24 * scale) / 2);
  const oy = Math.floor((size - 24 * scale) / 2);

  for (let py = 0; py < 24; py++) {
    for (let px = 0; px < 24; px++) {
      const sIdx = (py * 24 + px) * 4;
      if (catRgba[sIdx + 3] === 0) continue;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const x = ox + px * scale + dx;
          const y = oy + py * scale + dy;
          if (x < 0 || x >= size || y < 0 || y >= size) continue;
          const dIdx = (y * size + x) * 4;
          rgba[dIdx] = catRgba[sIdx];
          rgba[dIdx + 1] = catRgba[sIdx + 1];
          rgba[dIdx + 2] = catRgba[sIdx + 2];
          rgba[dIdx + 3] = 255;
        }
      }
    }
  }

  return encodePNG(rgba, size, size);
}

/**
 * Encodes multiple PNG sizes into a valid Windows Vista+/10/11 .ICO file (PNG-in-ICO format).
 */
function encodeICO(entries) {
  const headerSize = 6;
  const dirEntrySize = 16;
  const count = entries.length;
  let offset = headerSize + count * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);     // reserved
  header.writeUInt16LE(1, 2);     // type = 1 (ICO)
  header.writeUInt16LE(count, 4); // count

  const dirEntries = [];
  for (const e of entries) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(e.size >= 256 ? 0 : e.size, 0);
    entry.writeUInt8(e.size >= 256 ? 0 : e.size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);  // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(e.png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += e.png.length;
    dirEntries.push(entry);
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.png)]);
}

const buildDir = path.resolve(__dirname, '..', 'build');
fs.mkdirSync(buildDir, { recursive: true });

const sizes = [256, 128, 64, 48, 32];
const pngEntries = sizes.map((size) => ({ size, png: renderBadgeIcon(size) }));

fs.writeFileSync(path.join(buildDir, 'icon.png'), pngEntries[0].png);
fs.writeFileSync(path.join(buildDir, 'icon.ico'), encodeICO(pngEntries));

console.log(`Generated build/icon.png (256x256) and build/icon.ico (${sizes.join(', ')}px)`);
