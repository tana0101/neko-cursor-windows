/**
 * 32x32 Pixel-Art Windows Cursor Themes (5 Toys/Styles x Multiple Windows Cursor Roles + Animated Frames).
 * Works in both Node.js (for .CUR/.ANI binary export) and Browser (for CSS custom cursor preview).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./breeds'));
  } else {
    root.NekoCursors = factory(root.NekoBreeds);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (NekoBreeds) {
  'use strict';

  const SIZE = 32;

  const CURSOR_STYLES = [
    {
      id: 'paw',
      name: '貓咪肉球',
      enName: 'Cat Paw',
      desc: '自動搭配所選貓咪的毛色與肉球色',
      excitement: 1.0,
      hotspot: { x: 5, y: 4 }
    },
    {
      id: 'teaser',
      name: '羽毛逗貓棒',
      enName: 'Feather Wand',
      desc: '會輕微擺動的羽毛棒，小貓最愛撲',
      excitement: 1.25,
      hotspot: { x: 4, y: 4 }
    },
    {
      id: 'fish',
      name: '小魚乾',
      enName: 'Dried Fish',
      desc: '香噴噴小魚乾，抓到還會冒愛心',
      excitement: 1.15,
      hotspot: { x: 4, y: 10 }
    },
    {
      id: 'laser',
      name: '雷射紅點',
      enName: 'Laser Dot',
      desc: '發光紅點，讓小貓進入極速暴衝模式',
      excitement: 1.4,
      hotspot: { x: 15, y: 15 }
    },
    {
      id: 'yarn',
      name: '毛線球',
      enName: 'Yarn Ball',
      desc: '滾動的粉嫩毛線球，可愛又療癒',
      excitement: 1.1,
      hotspot: { x: 7, y: 7 }
    }
  ];

  const STYLE_MAP = Object.create(null);
  for (const s of CURSOR_STYLES) STYLE_MAP[s.id] = s;

  function getCursorStyle(id) {
    return STYLE_MAP[id] || CURSOR_STYLES[0];
  }

  function hexToRgba(hex, alphaOverride) {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
      alphaOverride !== undefined ? alphaOverride : 255
    ];
  }

  function createBlank() {
    return new Uint8ClampedArray(SIZE * SIZE * 4);
  }

  function setPx(buf, x, y, rgba) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= SIZE || iy < 0 || iy >= SIZE) return;
    const idx = (iy * SIZE + ix) * 4;
    // Simple alpha blend for translucent halos (laser glow)
    const srcA = rgba[3] / 255;
    if (srcA <= 0) return;
    if (srcA >= 1 || buf[idx + 3] === 0) {
      buf[idx] = rgba[0];
      buf[idx + 1] = rgba[1];
      buf[idx + 2] = rgba[2];
      buf[idx + 3] = rgba[3];
    } else {
      const dstA = buf[idx + 3] / 255;
      const outA = srcA + dstA * (1 - srcA);
      buf[idx] = Math.round((rgba[0] * srcA + buf[idx] * dstA * (1 - srcA)) / outA);
      buf[idx + 1] = Math.round((rgba[1] * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA);
      buf[idx + 2] = Math.round((rgba[2] * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA);
      buf[idx + 3] = Math.round(outA * 255);
    }
  }

  function fillCircle(buf, cx, cy, r, rgba) {
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          setPx(buf, x, y, rgba);
        }
      }
    }
  }

  function drawLine(buf, x0, y0, x1, y1, rgba, thickness) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    const t = thickness || 1;
    for (let i = 0; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps;
      const y = y0 + ((y1 - y0) * i) / steps;
      if (t <= 1) {
        setPx(buf, x, y, rgba);
      } else {
        fillCircle(buf, x, y, t * 0.5, rgba);
      }
    }
  }

  function addOutline(buf, outlineRgba) {
    const copy = new Uint8ClampedArray(buf);
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const idx = (y * SIZE + x) * 4;
        if (copy[idx + 3] > 20) continue;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE) {
            if (copy[(ny * SIZE + nx) * 4 + 3] > 180) {
              setPx(buf, x, y, outlineRgba);
              break;
            }
          }
        }
      }
    }
  }

  function drawSparkle(buf, cx, cy, size, rgba) {
    for (let i = -size; i <= size; i++) {
      setPx(buf, cx + i, cy, rgba);
      setPx(buf, cx, cy + i, rgba);
    }
  }

  // --- Cursor Renderers (32x32 RGBA) ---

  function drawPawCursor(breedId, role, frameIdx) {
    const buf = createBlank();
    const breed = NekoBreeds.getBreed(breedId);
    const pat = breed.pattern;
    const furHex = breed.palette.paw === '#221e21' ? '#363035' : breed.palette.paw;
    const fur = hexToRgba(furHex);
    const furShade = hexToRgba(breed.palette.shadow);
    const pad = hexToRgba(breed.palette.padColor || '#f59ab1');
    const padDark = hexToRgba(breed.palette.padDark || breed.palette.padColor || '#f59ab1');
    const padLight = [Math.min(255, pad[0] + 35), Math.min(255, pad[1] + 30), Math.min(255, pad[2] + 30), 255];
    const outline = hexToRgba(breed.palette.outline);
    const white = [255, 255, 255, 255];

    const bounce = role === 'Wait' || role === 'AppStarting' ? (frameIdx % 2 === 0 ? 0 : -1) : 0;

    // Cute tilted cat paw pointer pointing to top-left (hotspot 5,4)
    fillCircle(buf, 6, 6 + bounce, 2.7, fur);
    fillCircle(buf, 12, 5 + bounce, 2.6, fur);
    fillCircle(buf, 17, 9 + bounce, 2.5, fur);
    fillCircle(buf, 4, 12 + bounce, 2.4, fur);

    // Main palm
    fillCircle(buf, 11, 13 + bounce, 5.4, fur);
    fillCircle(buf, 14, 18 + bounce, 4.6, fur);
    // Wrist handle
    drawLine(buf, 14, 18 + bounce, 21, 25 + bounce, fur, 5.2);
    drawLine(buf, 17, 20 + bounce, 22, 25 + bounce, furShade, 2.2);

    // Coat details on paw wrist!
    if (pat === 'tortie') {
      const darkSpot = hexToRgba(breed.palette.base);
      const goldSpot = hexToRgba(breed.palette.patchB);
      fillCircle(buf, 16, 17 + bounce, 2.4, darkSpot);
      fillCircle(buf, 19, 23 + bounce, 2.2, darkSpot);
      fillCircle(buf, 13, 21 + bounce, 1.8, goldSpot);
    } else if (pat === 'orange_tabby' || pat === 'brown_tabby') {
      const stripe = hexToRgba(breed.palette.patchA);
      drawLine(buf, 15, 21 + bounce, 19, 17 + bounce, stripe, 1.4);
      drawLine(buf, 18, 24 + bounce, 22, 20 + bounce, stripe, 1.4);
    } else if (pat === 'silver_shaded') {
      const mist = hexToRgba(breed.palette.patchB);
      drawLine(buf, 15, 21 + bounce, 20, 18 + bounce, mist, 2.2);
      drawLine(buf, 18, 25 + bounce, 22, 21 + bounce, hexToRgba(breed.palette.patchA), 1.6);
    } else if (pat === 'blue_siamese') {
      const pointShade = hexToRgba(breed.palette.patchA);
      fillCircle(buf, 11, 13 + bounce, 4.4, pointShade);
    } else if (pat === 'black_persian') {
      const smokeFluff = hexToRgba(breed.palette.belly);
      drawLine(buf, 17, 23 + bounce, 22, 25 + bounce, smokeFluff, 2.6);
    }

    // Crisp outline
    addOutline(buf, outline);

    // Cute toe beans (pads)! Tortie gets realistic mixed pink + black beans from Photo 7!
    fillCircle(buf, 6, 6 + bounce, 1.3, pat === 'tortie' ? padDark : pad);
    fillCircle(buf, 12, 5 + bounce, 1.3, pad);
    fillCircle(buf, 17, 9 + bounce, 1.2, pat === 'tortie' ? padDark : pad);
    fillCircle(buf, 4, 12 + bounce, 1.1, pad);

    // Main heart-ish palm pad
    fillCircle(buf, 11, 13 + bounce, 2.8, pad);
    fillCircle(buf, 9, 14 + bounce, 1.7, pat === 'tortie' ? padDark : pad);
    fillCircle(buf, 13, 14 + bounce, 1.7, pad);
    setPx(buf, 10, 12 + bounce, padLight);

    if (role === 'Hand') {
      drawSparkle(buf, 22, 6, 2, [255, 222, 89, 255]);
      setPx(buf, 22, 6, white);
    } else if (role === 'Wait' || role === 'AppStarting') {
      const angles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
      const a = angles[frameIdx % 4];
      const sx = Math.round(23 + Math.cos(a) * 5);
      const sy = Math.round(10 + Math.sin(a) * 5);
      drawSparkle(buf, sx, sy, 2, [255, 214, 102, 255]);
      setPx(buf, sx, sy, white);
    } else if (role === 'Help') {
      drawQuestionBadge(buf, 21, 4);
    }
    return buf;
  }

  function drawTeaserCursor(role, frameIdx) {
    const buf = createBlank();
    const outline = [38, 22, 34, 255];
    const stick = [217, 155, 98, 255];
    const stickDark = [166, 108, 60, 255];
    const feather1 = [255, 112, 150, 255];
    const feather2 = [255, 190, 92, 255];
    const feather3 = [125, 211, 252, 255];
    const bell = [255, 218, 92, 255];
    const sway = (role === 'Wait' || role === 'AppStarting') ? [0, 2, 0, -2][frameIdx % 4] : 0;

    // Wand handle from bottom-right to near top-left
    drawLine(buf, 27, 27, 10, 10, stick, 2.4);
    drawLine(buf, 28, 28, 20, 20, stickDark, 2.2);

    // Colorful bouncy feathers at tip (hotspot 4,4)
    drawLine(buf, 10, 10, 3 + sway, 3, feather1, 3.2);
    drawLine(buf, 10, 10, 4, 10 + sway, feather2, 2.6);
    drawLine(buf, 10, 10, 11 + sway, 3, feather3, 2.6);
    fillCircle(buf, 5 + Math.round(sway * 0.5), 5, 2.4, feather1);

    // Little gold bell at knot
    fillCircle(buf, 11, 11, 2.2, bell);

    addOutline(buf, outline);
    setPx(buf, 10, 10, [255, 255, 255, 255]);

    if (role === 'Hand' || role === 'Wait' || role === 'AppStarting') {
      drawSparkle(buf, 23, 8 + Math.round(sway * 0.5), 2, [255, 224, 102, 255]);
    }
    if (role === 'Help') drawQuestionBadge(buf, 22, 4);
    return buf;
  }

  function drawFishCursor(role, frameIdx) {
    const buf = createBlank();
    const outline = [28, 42, 68, 255];
    const body = [110, 185, 245, 255];
    const belly = [228, 244, 255, 255];
    const stripe = [66, 128, 196, 255];
    const fin = [255, 179, 107, 255];
    const wag = (role === 'Wait' || role === 'AppStarting') ? [0, -2, 0, 2][frameIdx % 4] : 0;

    // Angled cute fish pointing to (4, 10)
    fillCircle(buf, 11, 13, 5.2, body);
    fillCircle(buf, 15, 16, 4.4, body);
    fillCircle(buf, 7, 11, 3.4, body);

    // Belly highlight
    fillCircle(buf, 11, 15, 2.8, belly);

    // Tail fin (wags when busy!)
    drawLine(buf, 19, 19, 25, 17 + wag, fin, 3.0);
    drawLine(buf, 19, 19, 23, 25 + wag, fin, 3.0);
    // Top dorsal fin
    drawLine(buf, 12, 8, 17, 10, fin, 2.2);

    addOutline(buf, outline);

    // Cute eye & stripes
    fillCircle(buf, 7, 10, 1.1, outline);
    setPx(buf, 7, 9, [255, 255, 255, 255]);
    drawLine(buf, 12, 10, 10, 15, stripe, 1.0);
    drawLine(buf, 15, 12, 13, 17, stripe, 1.0);

    if (role === 'Hand') {
      drawSparkle(buf, 22, 6, 2, [255, 130, 169, 255]);
    }
    if (role === 'Help') drawQuestionBadge(buf, 22, 4);
    return buf;
  }

  function drawLaserCursor(role, frameIdx) {
    const buf = createBlank();
    const pulse = (role === 'Wait' || role === 'AppStarting') ? [0, 2, 3, 1][frameIdx % 4] : 0;
    const cx = 15;
    const cy = 15;

    // Soft outer glow rings
    fillCircle(buf, cx, cy, 8 + pulse, [255, 40, 70, 55]);
    fillCircle(buf, cx, cy, 5.5 + pulse * 0.5, [255, 45, 75, 125]);
    fillCircle(buf, cx, cy, 3.4, [255, 55, 85, 255]);
    fillCircle(buf, cx, cy, 1.6, [255, 225, 230, 255]);
    setPx(buf, cx, cy, [255, 255, 255, 255]);

    if (role === 'Hand') {
      // Target crosshair ticks
      drawLine(buf, cx - 11, cy, cx - 8, cy, [255, 80, 105, 230], 1);
      drawLine(buf, cx + 8, cy, cx + 11, cy, [255, 80, 105, 230], 1);
      drawLine(buf, cx, cy - 11, cx, cy - 8, [255, 80, 105, 230], 1);
      drawLine(buf, cx, cy + 8, cx, cy + 11, [255, 80, 105, 230], 1);
    }
    if (role === 'Help') drawQuestionBadge(buf, 23, 3);
    return buf;
  }

  function drawYarnCursor(role, frameIdx) {
    const buf = createBlank();
    const outline = [66, 26, 46, 255];
    const yarn = [255, 130, 165, 255];
    const yarnDark = [214, 78, 122, 255];
    const yarnLight = [255, 186, 208, 255];
    const rot = (role === 'Wait' || role === 'AppStarting') ? frameIdx % 4 : 0;

    // Trailing yarn thread
    drawLine(buf, 18, 18, 25, 22, yarn, 2.0);
    drawLine(buf, 25, 22, 28, 26, yarn, 1.8);

    // Round fluffy yarn ball (hotspot 7,7)
    fillCircle(buf, 12, 12, 7.2, yarn);
    addOutline(buf, outline);

    // Yarn criss-cross texture lines (rotate slightly during busy!)
    const offset = rot - 1;
    drawLine(buf, 7, 10 + offset, 17, 12 + offset, yarnDark, 1);
    drawLine(buf, 8, 15 - offset, 17, 9 - offset, yarnDark, 1);
    drawLine(buf, 10 + offset, 6, 13 + offset, 17, yarnLight, 1);
    fillCircle(buf, 9, 9, 1.5, yarnLight);

    if (role === 'Hand') {
      drawSparkle(buf, 24, 7, 2, [255, 222, 89, 255]);
    }
    if (role === 'Help') drawQuestionBadge(buf, 22, 4);
    return buf;
  }

  function drawIBeamCursor(breedId) {
    const buf = createBlank();
    const breed = NekoBreeds.getBreed(breedId);
    const outline = hexToRgba(breed.palette.outline);
    const accent = hexToRgba(breed.palette.padColor || '#f59ab1');
    const white = [255, 255, 255, 255];

    // Delicate vertical I-beam with cute little cat-ear serifs
    drawLine(buf, 15, 6, 15, 25, white, 2.0);
    drawLine(buf, 11, 5, 19, 5, accent, 2.0);
    drawLine(buf, 11, 26, 19, 26, accent, 2.0);
    addOutline(buf, outline);
    return buf;
  }

  function drawQuestionBadge(buf, x, y) {
    const c = [255, 214, 102, 255];
    const o = [40, 28, 48, 255];
    const pts = [
      [1, 0], [2, 0], [3, 0],
      [0, 1], [4, 1],
      [4, 2],
      [2, 3], [3, 3],
      [2, 4],
      [2, 6]
    ];
    for (const [dx, dy] of pts) {
      setPx(buf, x + dx - 1, y + dy, o);
      setPx(buf, x + dx + 1, y + dy, o);
      setPx(buf, x + dx, y + dy - 1, o);
      setPx(buf, x + dx, y + dy + 1, o);
    }
    for (const [dx, dy] of pts) {
      setPx(buf, x + dx, y + dy, c);
    }
  }

  /**
   * Subtle anti-alias smoothing pass used for 'anime' renderStyle so cursors look soft and rounded.
   */
  function smoothForAnime(src) {
    const out = new Uint8ClampedArray(src);
    for (let y = 1; y < SIZE - 1; y++) {
      for (let x = 1; x < SIZE - 1; x++) {
        const idx = (y * SIZE + x) * 4;
        const a = src[idx + 3];
        if (a === 0) {
          // Soft anti-aliased edge pixel where 2+ cardinal neighbors are opaque
          let sumR = 0, sumG = 0, sumB = 0, count = 0;
          const neighbors = [[-1, 0], [1, 0], [0, -1], [0, 1]];
          for (const [dx, dy] of neighbors) {
            const nIdx = ((y + dy) * SIZE + (x + dx)) * 4;
            if (src[nIdx + 3] > 200) {
              sumR += src[nIdx];
              sumG += src[nIdx + 1];
              sumB += src[nIdx + 2];
              count++;
            }
          }
          if (count >= 2) {
            out[idx] = Math.round(sumR / count);
            out[idx + 1] = Math.round(sumG / count);
            out[idx + 2] = Math.round(sumB / count);
            out[idx + 3] = count >= 3 ? 135 : 75;
          }
        }
      }
    }
    return out;
  }

  /**
   * Renders a 32x32 RGBA frame for a given cursor style, breed, Windows role, animation frame, and renderStyle ('pixel'|'anime').
   */
  function renderCursorFrame(styleId, breedId, role, frameIdx, renderStyle) {
    const r = role || 'Arrow';
    const f = frameIdx || 0;
    const smooth = renderStyle === 'anime';
    if (r === 'IBeam') {
      const raw = drawIBeamCursor(breedId);
      return {
        rgba: smooth ? smoothForAnime(raw) : raw,
        hotspot: { x: 15, y: 15 }
      };
    }

    const style = getCursorStyle(styleId);
    let rgba;
    switch (style.id) {
      case 'teaser':
        rgba = drawTeaserCursor(r, f);
        break;
      case 'fish':
        rgba = drawFishCursor(r, f);
        break;
      case 'laser':
        rgba = drawLaserCursor(r, f);
        break;
      case 'yarn':
        rgba = drawYarnCursor(r, f);
        break;
      case 'paw':
      default:
        rgba = drawPawCursor(breedId, r, f);
        break;
    }

    return {
      rgba: smooth ? smoothForAnime(rgba) : rgba,
      hotspot: { x: style.hotspot.x, y: style.hotspot.y }
    };
  }

  /**
   * Generates a CSS `url(...) x y, auto` string for live web preview!
   */
  function renderCursorCSS(styleId, breedId, role, renderStyle) {
    if (typeof document === 'undefined') return 'auto';
    const { rgba, hotspot } = renderCursorFrame(styleId, breedId, role || 'Arrow', 0, renderStyle);
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(SIZE, SIZE);
    img.data.set(rgba);
    ctx.putImageData(img, 0, 0);
    return `url("${canvas.toDataURL('image/png')}") ${hotspot.x} ${hotspot.y}, auto`;
  }

  return {
    SIZE,
    CURSOR_STYLES,
    getCursorStyle,
    renderCursorFrame,
    renderCursorCSS
  };
});
