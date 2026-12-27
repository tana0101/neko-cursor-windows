/**
 * Pure Node.js Binary Encoders for:
 *  - Windows .CUR (32-bit BGRA BMP DIB + 1-bit AND mask + hotspot)
 *  - Windows .ANI (RIFF ACON animated cursor containing embedded .CUR frames)
 *  - Minimal uncompressed-zlib PNG (for Electron Tray icons without native image deps!)
 */
'use strict';

const zlib = require('zlib');

/**
 * Encodes an RGBA pixel buffer (width x height, top-down) into a valid Windows .CUR file Buffer.
 * @param {Uint8ClampedArray|Buffer} rgba
 * @param {number} width
 * @param {number} height
 * @param {number} hotspotX
 * @param {number} hotspotY
 * @returns {Buffer}
 */
function encodeCUR(rgba, width, height, hotspotX, hotspotY) {
  if (rgba.length !== width * height * 4) {
    throw new Error(`Invalid RGBA length: expected ${width * height * 4}, got ${rgba.length}`);
  }

  const xorBytesPerRow = width * 4;
  const xorSize = xorBytesPerRow * height;
  // AND mask: 1 bit per pixel, each row padded to 32-bit (4-byte) boundary
  const andBytesPerRow = Math.ceil(width / 32) * 4;
  const andSize = andBytesPerRow * height;
  const dibHeaderSize = 40;
  const imageDataSize = dibHeaderSize + xorSize + andSize;

  const iconDirSize = 6;
  const iconEntrySize = 16;
  const totalSize = iconDirSize + iconEntrySize + imageDataSize;
  const buf = Buffer.alloc(totalSize);

  // ICONDIR (6 bytes)
  buf.writeUInt16LE(0, 0); // idReserved
  buf.writeUInt16LE(2, 2); // idType = 2 (CUR)
  buf.writeUInt16LE(1, 4); // idCount = 1

  // ICONDIRENTRY (16 bytes)
  buf.writeUInt8(width >= 256 ? 0 : width, 6);
  buf.writeUInt8(height >= 256 ? 0 : height, 7);
  buf.writeUInt8(0, 8);  // bColorCount
  buf.writeUInt8(0, 9);  // bReserved
  buf.writeUInt16LE(Math.max(0, Math.min(width - 1, Math.round(hotspotX || 0))), 10);
  buf.writeUInt16LE(Math.max(0, Math.min(height - 1, Math.round(hotspotY || 0))), 12);
  buf.writeUInt32LE(imageDataSize, 14);
  buf.writeUInt32LE(iconDirSize + iconEntrySize, 18);

  // BITMAPINFOHEADER (40 bytes)
  const dibOffset = iconDirSize + iconEntrySize;
  buf.writeUInt32LE(dibHeaderSize, dibOffset + 0); // biSize
  buf.writeInt32LE(width, dibOffset + 4);          // biWidth
  buf.writeInt32LE(height * 2, dibOffset + 8);     // biHeight = 2 * height (XOR + AND)
  buf.writeUInt16LE(1, dibOffset + 12);            // biPlanes
  buf.writeUInt16LE(32, dibOffset + 14);           // biBitCount
  buf.writeUInt32LE(0, dibOffset + 16);            // biCompression = BI_RGB
  buf.writeUInt32LE(xorSize + andSize, dibOffset + 20); // biSizeImage
  buf.writeInt32LE(0, dibOffset + 24);             // biXPelsPerMeter
  buf.writeInt32LE(0, dibOffset + 28);             // biYPelsPerMeter
  buf.writeUInt32LE(0, dibOffset + 32);            // biClrUsed
  buf.writeUInt32LE(0, dibOffset + 36);            // biClrImportant

  // XOR mask: bottom-up BGRA pixels
  const xorOffset = dibOffset + dibHeaderSize;
  const andOffset = xorOffset + xorSize;

  for (let y = 0; y < height; y++) {
    const srcY = height - 1 - y; // DIB rows are bottom-up
    for (let x = 0; x < width; x++) {
      const srcIdx = (srcY * width + x) * 4;
      const r = rgba[srcIdx];
      const g = rgba[srcIdx + 1];
      const b = rgba[srcIdx + 2];
      const a = rgba[srcIdx + 3];

      const dstIdx = xorOffset + y * xorBytesPerRow + x * 4;
      if (a === 0) {
        buf[dstIdx] = 0;
        buf[dstIdx + 1] = 0;
        buf[dstIdx + 2] = 0;
        buf[dstIdx + 3] = 0;
      } else {
        buf[dstIdx] = b;
        buf[dstIdx + 1] = g;
        buf[dstIdx + 2] = r;
        buf[dstIdx + 3] = a;
      }

      // AND mask bit = 1 if transparent, 0 if opaque
      if (a < 128) {
        const byteIdx = andOffset + y * andBytesPerRow + (x >> 3);
        const bitMask = 0x80 >> (x & 7);
        buf[byteIdx] |= bitMask;
      }
    }
  }

  return buf;
}

/**
 * Encodes an array of frames into a valid Windows .ANI (RIFF ACON) animated cursor Buffer.
 * @param {Array<{ rgba: Uint8ClampedArray, hotspot: { x: number, y: number } }>} frames
 * @param {number} width
 * @param {number} height
 * @param {number} jiffiesPerFrame - 1 jiffy = 1/60 sec (e.g., 10 = ~167ms)
 * @returns {Buffer}
 */
function encodeANI(frames, width, height, jiffiesPerFrame) {
  if (!frames || frames.length === 0) {
    throw new Error('encodeANI requires at least 1 frame');
  }
  const dispRate = Math.max(1, Math.round(jiffiesPerFrame || 10));
  const curBuffers = frames.map((f) =>
    encodeCUR(f.rgba, width, height, f.hotspot.x, f.hotspot.y)
  );

  // Build anih chunk (8 byte header + 36 byte ANIHEADER = 44 bytes)
  const anihChunk = Buffer.alloc(44);
  anihChunk.write('anih', 0, 4, 'ascii');
  anihChunk.writeUInt32LE(36, 4);                // chunk size
  anihChunk.writeUInt32LE(36, 8);                // cbSize
  anihChunk.writeUInt32LE(curBuffers.length, 12); // nFrames
  anihChunk.writeUInt32LE(curBuffers.length, 16); // nSteps
  anihChunk.writeUInt32LE(width, 20);            // iWidth
  anihChunk.writeUInt32LE(height, 24);           // iHeight
  anihChunk.writeUInt32LE(32, 28);               // iBitCount
  anihChunk.writeUInt32LE(1, 32);                // nPlanes
  anihChunk.writeUInt32LE(dispRate, 36);         // iDispRate (jiffies)
  anihChunk.writeUInt32LE(0x01, 40);             // bfAttributes = AF_ICON

  // Build LIST 'fram' chunk
  const iconChunks = curBuffers.map((cur) => {
    const pad = cur.length % 2;
    const chunk = Buffer.alloc(8 + cur.length + pad);
    chunk.write('icon', 0, 4, 'ascii');
    chunk.writeUInt32LE(cur.length, 4);
    cur.copy(chunk, 8);
    return chunk;
  });

  const framesPayload = Buffer.concat(iconChunks);
  const listHeader = Buffer.alloc(12);
  listHeader.write('LIST', 0, 4, 'ascii');
  listHeader.writeUInt32LE(4 + framesPayload.length, 4);
  listHeader.write('fram', 8, 4, 'ascii');

  const body = Buffer.concat([anihChunk, listHeader, framesPayload]);
  const riffHeader = Buffer.alloc(12);
  riffHeader.write('RIFF', 0, 4, 'ascii');
  riffHeader.writeUInt32LE(4 + body.length, 4);
  riffHeader.write('ACON', 8, 4, 'ascii');

  return Buffer.concat([riffHeader, body]);
}

// --- Pure Node PNG encoder (used for crisp dynamic Tray icons) ---
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(rgba, width, height) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter None
    for (let x = 0; x < width * 4; x++) {
      raw[rowStart + 1 + x] = rgba[y * width * 4 + x];
    }
  }
  const compressed = zlib.deflateSync(raw);

  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

module.exports = {
  encodeCUR,
  encodeANI,
  encodePNG
};
