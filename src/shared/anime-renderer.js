/**
 * Smooth 60fps Q-Style Hand-Drawn Anime Cat Renderer (動畫版引擎).
 * Renders all 7 photo-accurate cats with fluid Bezier curves, cursor-tracking eyes,
 * dynamic swaying tails, twitching ears, squash-and-stretch movement, and glossy anime particles.
 * Works in Browser (window.NekoAnime) and Node.js (CommonJS).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./breeds'));
  } else {
    root.NekoAnime = factory(root.NekoBreeds);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (NekoBreeds) {
  'use strict';

  // --- Organic Tortoiseshell mottled patches (normalized coords) ---
  const TORTIE_BODY_SPOTS = [
    [-11, -4, 7.5, 5.2, 0.3, 'A'],
    [-2, -8, 6.2, 4.5, -0.2, 'B'],
    [9, -5, 6.8, 4.8, 0.4, 'A'],
    [-8, 5, 6.5, 4.5, -0.3, 'B'],
    [4, 4, 7.2, 5.0, 0.25, 'A'],
    [12, 6, 4.8, 3.8, -0.4, 'B'],
    [-14, 4, 5.2, 4.0, 0.5, 'A']
  ];

  const TORTIE_HEAD_SPOTS = [
    [-11, -9, 6.5, 4.8, -0.35, 'A'],
    [8, -10, 5.8, 4.5, 0.4, 'B'],
    [-12, 1, 5.5, 4.2, 0.2, 'B'],
    [11, 0, 6.2, 4.5, -0.2, 'A'],
    [2, -12, 4.8, 3.2, 0.1, 'A'],
    [-4, -7, 4.0, 3.0, -0.3, 'B']
  ];

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawTail(ctx, breed, opts) {
    const p = breed.palette;
    const pat = breed.pattern;
    const { startX, startY, cp1x, cp1y, cp2x, cp2y, endX, endY, width } = opts;
    const w = breed.fluffy ? width * 1.55 : width;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer dark contour
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = w + 4.2;
    ctx.stroke();

    // Base tail fill
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    ctx.strokeStyle = p.tailBase;
    ctx.lineWidth = w;
    ctx.stroke();

    // Pattern stripes / rings / spots / fluff along tail
    if (pat === 'orange_tabby' || pat === 'brown_tabby' || pat === 'white_orange') {
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
      ctx.strokeStyle = pat === 'white_orange' ? p.patchB : p.patchA;
      ctx.lineWidth = w * 0.92;
      ctx.setLineDash([3.2, 4.2]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (pat === 'tortie') {
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
      ctx.strokeStyle = p.patchA;
      ctx.lineWidth = w * 0.85;
      ctx.setLineDash([4.2, 5.5]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (pat === 'black_persian') {
      // Cloud-like plush feathering puffs along the smoky-white Persian plume tail!
      const midX = (startX + cp1x + cp2x + endX) * 0.25;
      const midY = (startY + cp1y + cp2y + endY) * 0.25;
      ctx.fillStyle = p.tailTip;
      ctx.beginPath();
      ctx.arc(midX, midY, w * 0.56, 0, Math.PI * 2);
      ctx.arc((midX + endX) * 0.5, (midY + endY) * 0.5, w * 0.62, 0, Math.PI * 2);
      ctx.arc(endX, endY, w * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.patchB;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
      ctx.stroke();
    } else if (pat === 'silver_shaded') {
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
      ctx.strokeStyle = p.patchA;
      ctx.lineWidth = w * 0.45;
      ctx.stroke();
    }

    // Distinct tail tip
    if (p.tailTip && p.tailTip !== p.tailBase && pat !== 'black_persian') {
      ctx.beginPath();
      ctx.arc(endX, endY, w * 0.46, 0, Math.PI * 2);
      ctx.fillStyle = p.tailTip;
      ctx.fill();
    }

    // Subtle sheen on jet black tail
    if (pat === 'solid_black' || pat === 'tuxedo_classic') {
      ctx.beginPath();
      ctx.moveTo(startX, startY - 1);
      ctx.bezierCurveTo(cp1x, cp1y - 1, cp2x, cp2y - 1, endX, endY - 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = Math.max(1.2, w * 0.24);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBodyMarkings(ctx, breed, bodyW, bodyH, isSide) {
    const p = breed.palette;
    const pat = breed.pattern;

    if (pat === 'orange_tabby' || pat === 'brown_tabby') {
      ctx.fillStyle = p.belly;
      ctx.beginPath();
      ctx.ellipse(isSide ? 2 : 0, bodyH * 0.28, bodyW * 0.56, bodyH * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      if (pat === 'brown_tabby') {
        ctx.fillStyle = p.chinWhite;
        ctx.beginPath();
        ctx.ellipse(isSide ? bodyW * 0.55 : 0, -bodyH * 0.36, bodyW * 0.34, bodyH * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = p.patchA;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.6;
      const xs = isSide ? [-11, -5, 1, 7] : [-10, -4, 4, 10];
      for (const sx of xs) {
        ctx.beginPath();
        ctx.moveTo(sx, -bodyH * 0.95);
        ctx.quadraticCurveTo(sx + (isSide ? -2 : 0), -bodyH * 0.2, sx + (isSide ? -3 : 0), bodyH * 0.22);
        ctx.stroke();
      }
    } else if (pat === 'white_orange') {
      ctx.fillStyle = p.patchA;
      ctx.beginPath();
      ctx.ellipse(isSide ? -4 : 7, -bodyH * 0.35, bodyW * 0.62, bodyH * 0.55, isSide ? -0.15 : 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.patchB;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      for (const ox of (isSide ? [-9, -3, 3] : [4, 9])) {
        ctx.beginPath();
        ctx.moveTo(ox, -bodyH * 0.85);
        ctx.lineTo(ox - 1.5, -bodyH * 0.15);
        ctx.stroke();
      }
    } else if (pat === 'tuxedo_classic') {
      ctx.fillStyle = p.belly;
      ctx.beginPath();
      ctx.ellipse(isSide ? bodyW * 0.52 : 0, isSide ? bodyH * 0.1 : bodyH * 0.08, bodyW * 0.45, bodyH * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'tuxedo_white') {
      ctx.fillStyle = p.patchA;
      ctx.beginPath();
      ctx.ellipse(isSide ? -6 : 8, -bodyH * 0.18, bodyW * 0.68, bodyH * 0.72, isSide ? -0.2 : 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.patchB;
      ctx.beginPath();
      ctx.ellipse(isSide ? -9 : 11, -bodyH * 0.32, bodyW * 0.36, bodyH * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'tortie') {
      for (const [sx, sy, rx, ry, rot, col] of TORTIE_BODY_SPOTS) {
        ctx.fillStyle = col === 'A' ? p.patchA : p.patchB;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pat === 'solid_black') {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.ellipse(isSide ? -3 : -4, -bodyH * 0.42, bodyW * 0.44, bodyH * 0.22, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'blue_siamese') {
      // Soft misty dove-grey back shading & lighter silvery-cream chest!
      ctx.fillStyle = p.shadow;
      ctx.beginPath();
      ctx.ellipse(isSide ? -4 : 0, -bodyH * 0.45, bodyW * 0.72, bodyH * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.belly;
      ctx.beginPath();
      ctx.ellipse(isSide ? bodyW * 0.42 : 0, bodyH * 0.16, bodyW * 0.54, bodyH * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'silver_shaded') {
      // Airy silvery-grey dusted back over pure luminous pearl-white belly!
      ctx.fillStyle = p.patchB;
      ctx.beginPath();
      ctx.ellipse(isSide ? -2 : 0, -bodyH * 0.42, bodyW * 0.84, bodyH * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.patchA;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(isSide ? -4 : 0, -bodyH * 0.68, bodyW * 0.65, bodyH * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.belly;
      ctx.beginPath();
      ctx.ellipse(isSide ? 3 : 0, bodyH * 0.28, bodyW * 0.64, bodyH * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'black_persian') {
      // Signature Black Smoke Persian: fluffy smoky silver-white undercoat belly & flanks beneath dark smoky shoulders!
      ctx.fillStyle = p.belly;
      ctx.beginPath();
      ctx.ellipse(isSide ? -1 : 0, bodyH * 0.26, bodyW * 0.76, bodyH * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.patchB;
      ctx.beginPath();
      ctx.ellipse(isSide ? -5 : 0, 0, bodyW * 0.68, bodyH * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.base;
      ctx.beginPath();
      ctx.ellipse(isSide ? 4 : 0, -bodyH * 0.58, bodyW * 0.72, bodyH * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPaw(ctx, breed, x, y, rX, rY, showBeans, angle) {
    const p = breed.palette;
    const pat = breed.pattern;
    const prX = breed.persian ? rX * 1.14 : rX;
    const prY = breed.persian ? rY * 1.1 : rY;
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);

    ctx.fillStyle = p.paw;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 0, prX, prY, 0, 0, Math.PI * 2);
    ctx.fill();

    if (pat === 'tortie') {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = p.base;
      ctx.beginPath();
      ctx.arc(-prX * 0.4, -prY * 0.2, prX * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.patchB;
      ctx.beginPath();
      ctx.arc(prX * 0.35, prY * 0.2, prX * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (pat === 'orange_tabby' || pat === 'brown_tabby') {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = p.patchA;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-prX, -1);
      ctx.lineTo(prX, -1);
      ctx.stroke();
      ctx.restore();
    } else if (pat === 'silver_shaded') {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = p.patchB;
      ctx.beginPath();
      ctx.ellipse(0, -prY * 0.45, prX * 0.9, prY * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (pat === 'black_persian') {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = p.highlight;
      ctx.beginPath();
      ctx.arc(-prX * 0.25, -prY * 0.2, prX * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.stroke();

    if (showBeans) {
      const beanColor = p.padColor || '#f5a1b3';
      const darkBean = p.padDark || beanColor;
      ctx.fillStyle = beanColor;
      ctx.beginPath();
      ctx.ellipse(0, 1.3, prX * 0.42, prY * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      const toes = [[-2.4, -1.6], [0, -2.5], [2.4, -1.6]];
      toes.forEach(([tx, ty], i) => {
        ctx.fillStyle = (pat === 'tortie' && i === 1) ? darkBean : beanColor;
        ctx.beginPath();
        ctx.arc(tx, ty, 1.25, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-prX * 0.28, prY * 0.35);
      ctx.lineTo(-prX * 0.28, prY * 0.85);
      ctx.moveTo(prX * 0.28, prY * 0.35);
      ctx.lineTo(prX * 0.28, prY * 0.85);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawEar(ctx, breed, side, earDroop, twitchAngle) {
    const p = breed.palette;
    const pat = breed.pattern;
    const isPersian = Boolean(breed.persian);
    ctx.save();
    ctx.translate(side * (isPersian ? 12.6 : 11.5), isPersian ? -12.6 : -13.5);
    ctx.rotate(side * ((isPersian ? 0.3 : 0.22) + earDroop) + twitchAngle);

    let earFill = p.base;
    if (pat === 'white_orange' || pat === 'tuxedo_white' || pat === 'blue_siamese') earFill = p.patchA;
    else if (pat === 'orange_tabby' || pat === 'brown_tabby' || pat === 'silver_shaded') earFill = p.patchB;
    else if (pat === 'tortie') earFill = side < 0 ? p.base : p.patchA;
    else if (pat === 'black_persian') earFill = p.shadow;

    const tipY = isPersian ? -9.5 : -11.2;
    ctx.beginPath();
    ctx.moveTo(-6.2, 4.5);
    ctx.quadraticCurveTo(-5.8, tipY + 2.5, 0, tipY);
    ctx.quadraticCurveTo(5.8, tipY + 2.5, 6.2, 4.5);
    ctx.closePath();

    ctx.fillStyle = earFill;
    ctx.fill();

    if (pat === 'tortie') {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = side < 0 ? p.patchB : p.base;
      ctx.beginPath();
      ctx.arc(side * 2, -4, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Inner ear
    ctx.beginPath();
    ctx.moveTo(-3.2, 2.5);
    ctx.quadraticCurveTo(-2.5, -5.0, 0, tipY + 3.8);
    ctx.quadraticCurveTo(2.5, -5.0, 3.2, 2.5);
    ctx.closePath();
    ctx.fillStyle = p.earInner;
    ctx.fill();

    // Fluffy inner ear fur tufts for Black Smoke Persian!
    if (isPersian) {
      ctx.strokeStyle = p.highlight;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-1.8, 1.5); ctx.lineTo(1.2, -1.8);
      ctx.moveTo(0.8, 2.0); ctx.lineTo(-1.2, -0.8);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawHead(ctx, breed, opts) {
    const p = breed.palette;
    const pat = breed.pattern;
    const {
      x, y, tilt, lookX, lookY,
      eyeMode, // 'open' | 'blink' | 'happy' | 'sleep' | 'wide' | 'wink'
      mouthMode, // 'smile' | 'open' | 'yawn' | 'o'
      earDroop, earTwitch, showBlush
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    if (tilt) ctx.rotate(tilt);

    // Ears behind head outline
    drawEar(ctx, breed, -1, earDroop || 0, earTwitch || 0);
    drawEar(ctx, breed, 1, earDroop || 0, -(earTwitch || 0) * 0.5);

    // Plump adorable Q-style cat head path (extra chubby cheeks for Silver Shaded/Siamese, fluffy fur tufts for Persian!)
    const cheekW = breed.chubby ? 20.4 : (breed.persian ? 20.6 : 18.5);
    const headPath = () => {
      if (breed.persian) {
        // Fluffy scalloped longhair Persian head silhouette!
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.bezierCurveTo(13, -16, 19.5, -8, 19.2, -1);
        ctx.quadraticCurveTo(22.5, 2.2, 19.8, 5.5);
        ctx.quadraticCurveTo(21.8, 9.2, 16.2, 11.8);
        ctx.quadraticCurveTo(11, 16.8, 0, 17.2);
        ctx.quadraticCurveTo(-11, 16.8, -16.2, 11.8);
        ctx.quadraticCurveTo(-21.8, 9.2, -19.8, 5.5);
        ctx.quadraticCurveTo(-22.5, 2.2, -19.2, -1);
        ctx.bezierCurveTo(-19.5, -8, -13, -16, 0, -16);
        ctx.closePath();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.bezierCurveTo(13.5, -16, cheekW + 1.0, -5.5, cheekW, 4.8);
        ctx.bezierCurveTo(cheekW - 1.0, 13.8, 9.5, 16.8, 0, 16.4);
        ctx.bezierCurveTo(-9.5, 16.8, -(cheekW - 1.0), 13.8, -cheekW, 4.8);
        ctx.bezierCurveTo(-(cheekW + 1.0), -5.5, -13.5, -16, 0, -16);
        ctx.closePath();
      }
    };

    // Extra Persian fluffy lion-mane chin ruff behind head!
    if (breed.persian) {
      ctx.save();
      ctx.fillStyle = p.patchA;
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-14, 11);
      ctx.quadraticCurveTo(-11, 21, -5, 18.5);
      ctx.quadraticCurveTo(0, 22.8, 5, 18.5);
      ctx.quadraticCurveTo(11, 21, 14, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Fill head base + clipped breed face markings!
    headPath();
    ctx.fillStyle = p.base;
    ctx.fill();

    ctx.save();
    headPath();
    ctx.clip();

    if (pat === 'orange_tabby' || pat === 'brown_tabby') {
      ctx.fillStyle = p.muzzle;
      ctx.beginPath();
      ctx.ellipse(0, 9.2, 9.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      if (pat === 'brown_tabby') {
        ctx.fillStyle = p.chinWhite;
        ctx.beginPath();
        ctx.ellipse(0, 14.2, 7.5, 4.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b9773f';
        ctx.beginPath();
        ctx.ellipse(0, 2.5, 3.6, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = p.patchA;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -15.5); ctx.lineTo(0, -6.5);
      ctx.moveTo(-4.8, -14.5); ctx.quadraticCurveTo(-4.2, -9.5, -2.5, -7.2);
      ctx.moveTo(4.8, -14.5); ctx.quadraticCurveTo(4.2, -9.5, 2.5, -7.2);
      ctx.moveTo(-18.5, 2.0); ctx.lineTo(-12.2, 3.2);
      ctx.moveTo(-18.0, 6.2); ctx.lineTo(-12.5, 6.4);
      ctx.moveTo(18.5, 2.0); ctx.lineTo(12.2, 3.2);
      ctx.moveTo(18.0, 6.2); ctx.lineTo(12.5, 6.4);
      ctx.stroke();
    } else if (pat === 'white_orange') {
      ctx.fillStyle = p.patchA;
      ctx.beginPath();
      ctx.moveTo(-22, -18); ctx.lineTo(22, -18); ctx.lineTo(22, 4);
      ctx.quadraticCurveTo(14, 6, 10, -2); ctx.quadraticCurveTo(4, -5.5, 0, -2.5);
      ctx.quadraticCurveTo(-4, -5.5, -10, -2); ctx.quadraticCurveTo(-14, 6, -22, 4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = p.patchB;
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -15); ctx.lineTo(-2.5, -8.5);
      ctx.moveTo(0, -15.5); ctx.lineTo(0, -8);
      ctx.moveTo(4, -15); ctx.lineTo(2.5, -8.5);
      ctx.stroke();
    } else if (pat === 'tuxedo_classic') {
      ctx.fillStyle = p.muzzle;
      ctx.beginPath();
      ctx.moveTo(0, -4.8);
      ctx.quadraticCurveTo(5.5, 2.2, 13.5, 5.8);
      ctx.quadraticCurveTo(15.5, 13, 9, 17);
      ctx.lineTo(-9, 17);
      ctx.quadraticCurveTo(-15.5, 13, -13.5, 5.8);
      ctx.quadraticCurveTo(-5.5, 2.2, 0, -4.8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.ellipse(-4.5, -11.2, 5.5, 2.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'tuxedo_white') {
      ctx.fillStyle = p.patchA;
      ctx.beginPath();
      ctx.ellipse(-11.5, -15.2, 6.5, 3.6, -0.35, 0, Math.PI * 2);
      ctx.ellipse(11.5, -15.2, 6.5, 3.6, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'tortie') {
      for (const [sx, sy, rx, ry, rot, col] of TORTIE_HEAD_SPOTS) {
        ctx.fillStyle = col === 'A' ? p.patchA : p.patchB;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = p.muzzle;
      ctx.beginPath();
      ctx.ellipse(-5.2, 9.2, 5.2, 4.2, 0, 0, Math.PI * 2);
      ctx.ellipse(5.2, 9.2, 5.2, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.base;
      ctx.beginPath();
      ctx.ellipse(0, 2.8, 3.2, 5.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'solid_black') {
      ctx.fillStyle = 'rgba(255,255,255,0.11)';
      ctx.beginPath();
      ctx.ellipse(-4.5, -10.5, 6.0, 2.4, -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'blue_siamese') {
      // Soft blue-point forehead & smoky slate muzzle mask (Photo 2!)
      ctx.fillStyle = p.patchB;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(0, -10.5, 14.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = p.patchB;
      ctx.beginPath();
      ctx.ellipse(0, 4.2, 11.8, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // Deeper smoky slate-charcoal nose & center muzzle mask
      ctx.fillStyle = p.muzzle;
      ctx.beginPath();
      ctx.ellipse(0, 6.2, 7.8, 5.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Lighter chin rim right below mouth
      ctx.fillStyle = p.belly;
      ctx.beginPath();
      ctx.ellipse(0, 14.5, 6.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'silver_shaded') {
      // Delicate misty silver-grey cap across crown + wispy forehead M ticking (Photo 1!)
      ctx.fillStyle = p.patchB;
      ctx.beginPath();
      ctx.ellipse(0, -10.5, 16.5, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.patchA;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -15); ctx.lineTo(0, -7.8);
      ctx.moveTo(-4.2, -14.2); ctx.lineTo(-2.5, -8.5);
      ctx.moveTo(4.2, -14.2); ctx.lineTo(2.5, -8.5);
      ctx.stroke();
      // Luminous snow-white chubby muzzle pads
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-4.6, 9.5, 5.8, 4.4, 0, 0, Math.PI * 2);
      ctx.ellipse(4.6, 9.5, 5.8, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pat === 'black_persian') {
      // Fluffy smoky dark-espresso texture + soft silvery smoke cheek wisps (Photo 3!)
      ctx.fillStyle = p.highlight;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(-11, 6, 7.5, 5.5, 0.2, 0, Math.PI * 2);
      ctx.ellipse(11, 6, 7.5, 5.5, -0.2, 0, Math.PI * 2);
      ctx.ellipse(0, -10, 9.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // Deeper smoky charcoal mask around flat Persian nose
      ctx.fillStyle = p.shadow;
      ctx.beginPath();
      ctx.ellipse(0, 5.2, 7.2, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Head outer contour
    headPath();
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 2.3;
    ctx.stroke();

    // --- Soft Blush Cheeks ---
    if (showBlush !== false) {
      ctx.fillStyle = (pat === 'solid_black' || pat === 'black_persian')
        ? 'rgba(255, 130, 160, 0.20)'
        : 'rgba(255, 135, 165, 0.34)';
      ctx.beginPath();
      ctx.ellipse(-12.0, 7.2, 3.4, 2.0, 0, 0, Math.PI * 2);
      ctx.ellipse(12.0, 7.2, 3.4, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- Expressive Anime Eyes (with Cursor Tracking!) ---
    const eyeY = breed.persian ? 1.8 : 1.6;
    const eyeOffsets = [-7.6, 7.6];
    const lx = Math.max(-1.6, Math.min(1.6, lookX || 0));
    const ly = Math.max(-1.3, Math.min(1.3, lookY || 0));
    const darkFace = pat === 'solid_black' || pat === 'tuxedo_classic' || pat === 'black_persian';

    eyeOffsets.forEach((ex, idx) => {
      const isRightEye = idx === 1;
      const singleMode = (eyeMode === 'wink' && isRightEye) ? 'happy' : eyeMode;

      if (singleMode === 'happy') {
        ctx.strokeStyle = darkFace ? '#f3ece4' : p.outline;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, eyeY + 1.4, 3.8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (singleMode === 'sleep' || singleMode === 'blink') {
        ctx.strokeStyle = darkFace ? '#dfd7cf' : p.outline;
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, eyeY - 0.6, 3.7, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      } else {
        const r = singleMode === 'wide' ? 5.0 : (pat === 'silver_shaded' || pat === 'blue_siamese' ? 4.7 : 4.4);
        // Dark rim (extra iconic dark eyeliner for Silver Shaded!)
        ctx.fillStyle = pat === 'silver_shaded' ? '#1c1d21' : p.outline;
        ctx.beginPath();
        ctx.arc(ex, eyeY, r + (pat === 'silver_shaded' ? 1.15 : 0.7), 0, Math.PI * 2);
        ctx.fill();

        // Luminous iris color matching photo!
        ctx.fillStyle = p.eye;
        ctx.beginPath();
        ctx.arc(ex, eyeY, r, 0, Math.PI * 2);
        ctx.fill();

        // Big shiny pupil (Siamese & Silver Shaded have huge adorable dilated doll-like pupils in photos!)
        const bigPupil = pat === 'blue_siamese' || pat === 'silver_shaded';
        const prX = singleMode === 'wide' ? r * 0.72 : (bigPupil ? r * 0.68 : r * 0.56);
        const prY = singleMode === 'wide' ? r * 0.75 : (bigPupil ? r * 0.72 : r * 0.66);
        ctx.fillStyle = p.pupil || '#141214';
        ctx.beginPath();
        ctx.ellipse(ex + lx, eyeY + ly, prX, prY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dual anime sparkle highlights!
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + lx - 1.3, eyeY + ly - 1.5, 1.48, 0, Math.PI * 2);
        ctx.arc(ex + lx + 1.5, eyeY + ly + 1.3, 0.78, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // --- Cute Nose & Mouth ---
    const noseY = breed.persian ? 5.6 : 6.6;
    ctx.fillStyle = p.nose;
    ctx.beginPath();
    ctx.moveTo(-2.5, noseY - 1.2);
    ctx.lineTo(2.5, noseY - 1.2);
    ctx.lineTo(0, noseY + 1.7);
    ctx.closePath();
    ctx.fill();
    if (pat === 'brown_tabby' || pat === 'orange_tabby' || pat === 'silver_shaded') {
      ctx.strokeStyle = pat === 'silver_shaded' ? '#252429' : p.outline;
      ctx.lineWidth = pat === 'silver_shaded' ? 1.0 : 0.8;
      ctx.stroke();
    }

    const mouthColor = (pat === 'solid_black' || pat === 'black_persian') ? '#d8c5c8' : p.outline;
    if (mouthMode === 'yawn') {
      ctx.fillStyle = '#eb7c98';
      ctx.strokeStyle = mouthColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, noseY + 4.8, 3.8, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffadc2';
      ctx.beginPath();
      ctx.ellipse(0, noseY + 6.4, 2.2, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mouthMode === 'open') {
      ctx.fillStyle = '#f0829d';
      ctx.strokeStyle = mouthColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, noseY + 3.2, 2.7, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = mouthColor;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, noseY + 1.6);
      ctx.lineTo(0, noseY + 3.1);
      ctx.moveTo(-3.8, noseY + 3.0);
      ctx.quadraticCurveTo(-2.0, noseY + 5.2, 0, noseY + 3.0);
      ctx.quadraticCurveTo(2.0, noseY + 5.2, 3.8, noseY + 3.0);
      ctx.stroke();
    }

    // --- Delicate Whiskers (bright crisp white whiskers on Siamese, Black Persian, Black Cat!) ---
    const lightWhiskers = pat === 'solid_black' || pat === 'blue_siamese' || pat === 'black_persian';
    ctx.strokeStyle = lightWhiskers ? 'rgba(245, 242, 245, 0.78)' : 'rgba(55, 40, 35, 0.55)';
    ctx.lineWidth = pat === 'blue_siamese' ? 1.25 : 1.1;
    ctx.lineCap = 'round';
    const wReach = pat === 'blue_siamese' ? 23.0 : 21.5;
    ctx.beginPath();
    ctx.moveTo(-13.5, 5.5); ctx.lineTo(-wReach, 4.2);
    ctx.moveTo(-13.5, 8.2); ctx.lineTo(-(wReach - 0.5), 9.4);
    ctx.moveTo(13.5, 5.5); ctx.lineTo(wReach, 4.2);
    ctx.moveTo(13.5, 8.2); ctx.lineTo(wReach - 0.5, 9.4);
    ctx.stroke();

    ctx.restore();
  }

  function drawCollar(ctx, breed, cx, cy, width) {
    const p = breed.palette;
    ctx.save();
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.5, cy);
    ctx.quadraticCurveTo(cx, cy + 4.2, cx + width * 0.5, cy);
    ctx.stroke();

    ctx.strokeStyle = p.collar;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.5, cy);
    ctx.quadraticCurveTo(cx, cy + 4.2, cx + width * 0.5, cy);
    ctx.stroke();

    // Little gleaming gold bell!
    ctx.fillStyle = p.bell;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy + 4.4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 1.0, cy + 3.3, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Main 60fps Anime Cat Draw Function.
   * Accepts the exact renderState returned by CatCompanionEngine.getRenderState().
   */
  function drawAnimeCat(ctx, renderState) {
    const r = renderState;
    const breed = NekoBreeds.getBreed(r.breedId);
    const p = breed.palette;
    const t = r.time || 0;
    const st = r.stateTime || 0;
    const unit = (24 * (r.scale || 3)) / 72; // scale=3 -> unit=1.0 (~72px tall)
    const state = r.state || 'sit';
    const flipX = Boolean(r.flipX);

    // Compute smooth cursor look direction relative to cat's facing
    const relDx = ((r.targetX !== undefined ? r.targetX : r.x) - r.x) * (flipX ? -1 : 1);
    const relDy = (r.targetY !== undefined ? r.targetY : r.y) - r.y;
    const lookLen = Math.hypot(relDx, relDy) || 1;
    const lookX = (relDx / lookLen) * Math.min(1.5, lookLen / 45);
    const lookY = (relDy / lookLen) * Math.min(1.2, lookLen / 45);

    ctx.save();
    ctx.translate(Math.round(r.x), Math.round(r.rawY !== undefined ? r.rawY : r.y));
    ctx.scale(flipX ? -unit : unit, unit);

    // Subtle ear twitch every few seconds
    const earTwitch = (Math.sin(t * 1.9) > 0.94) ? Math.sin(t * 28) * 0.16 : 0;

    // --- 1. SLEEPING CURLED LOAF ---
    if (state === 'sleep') {
      const breath = Math.sin(t * 2.2) * 0.04;
      ctx.save();
      ctx.translate(0, 12);
      ctx.scale(1 + breath, 1 - breath * 0.8);

      // Curled body oval
      ctx.beginPath();
      ctx.ellipse(2, 4, 24, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.base;
      ctx.fill();
      ctx.save();
      ctx.clip();
      drawBodyMarkings(ctx, breed, 24, 15, true);
      ctx.restore();
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Tail curled snugly around front
      drawTail(ctx, breed, {
        startX: 21, startY: 7,
        cp1x: 24, cp1y: 19,
        cp2x: 8, cp2y: 21,
        endX: -5, endY: 16 + Math.sin(t * 1.8) * 1.2,
        width: 6.2
      });

      // Tucked sleepy head
      drawHead(ctx, breed, {
        x: -11, y: 1,
        tilt: -0.14,
        eyeMode: 'sleep',
        mouthMode: 'smile',
        earDroop: 0.18
      });
      if (r.collar) drawCollar(ctx, breed, -7, 13, 14);
      ctx.restore();
      ctx.restore();
      return;
    }

    // --- 2. TASKBAR PEEKING ---
    if (state === 'peek') {
      const bob = Math.sin(t * 2.6) * 1.4;
      const tailWag = Math.sin(t * 3.0) * 7;
      drawTail(ctx, breed, {
        startX: 14, startY: 22,
        cp1x: 25, cp1y: 16,
        cp2x: 24 + tailWag * 0.5, cp2y: 2,
        endX: 19 + tailWag, endY: -5,
        width: 6.0
      });

      // Lower peeking torso
      roundedRectPath(ctx, -18, 12, 36, 17, 10);
      ctx.fillStyle = p.base;
      ctx.fill();
      ctx.save();
      ctx.clip();
      drawBodyMarkings(ctx, breed, 18, 12, false);
      ctx.restore();
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      drawHead(ctx, breed, {
        x: 0, y: 2 + bob,
        tilt: Math.sin(t * 1.3) * 0.05,
        lookX, lookY,
        eyeMode: r.isBlinking ? 'blink' : 'open',
        mouthMode: 'smile',
        earTwitch
      });
      if (r.collar) drawCollar(ctx, breed, 0, 15 + bob * 0.5, 16);
      // Two chubby front paws perched right on the taskbar edge!
      drawPaw(ctx, breed, -10.5, 25, 5.2, 3.8, false);
      drawPaw(ctx, breed, 10.5, 25, 5.2, 3.8, false);
      ctx.restore();
      return;
    }

    // --- 3. WALK / RUN / POUNCE / WIGGLE / STRETCH (Side-3/4 Athletic Poses) ---
    if (state === 'walk' || state === 'run' || state === 'wiggle' || state === 'pounce' || state === 'stretch') {
      const isRun = state === 'run';
      const isWiggle = state === 'wiggle';
      const isPounce = state === 'pounce';
      const isStretch = state === 'stretch';

      const freq = isRun ? 19 : 11;
      const phase = t * freq;
      const bounceY = isRun
        ? Math.sin(phase) * -4.2
        : (state === 'walk' ? Math.abs(Math.sin(phase)) * -3.0 : 0);
      const leapY = isPounce ? Math.sin(Math.min(1, st / 0.42) * Math.PI) * -14 : 0;
      const wiggleOsc = isWiggle ? Math.sin(st * 30) * 3.8 : 0;
      const bodyTilt = isWiggle ? 0.24 : (isStretch ? 0.28 : (isPounce ? -0.18 : (isRun ? -0.06 : 0)));

      // Dynamic expressive tail!
      const tailSway = isWiggle
        ? Math.sin(st * 34) * 9
        : (isRun ? Math.sin(phase) * 4 : Math.sin(t * 5) * 6);
      drawTail(ctx, breed, {
        startX: -17, startY: 5 + bounceY * 0.5 + (isWiggle || isStretch ? -6 : 0),
        cp1x: -28, cp1y: (isRun || isPounce) ? 4 : -8,
        cp2x: -32, cp2y: (isRun || isPounce) ? 2 + tailSway * 0.4 : -18 + tailSway * 0.4,
        endX: (isRun || isPounce) ? -34 : -22 + tailSway * 0.5,
        endY: (isRun || isPounce) ? 1 + tailSway * 0.6 : -24,
        width: 6.2
      });

      // Back legs (behind torso)
      const backLegSwing = (isRun || state === 'walk') ? Math.sin(phase + Math.PI) * (isRun ? 9 : 6) : 0;
      const frontLegSwing = (isRun || state === 'walk') ? Math.sin(phase) * (isRun ? 10 : 6) : 0;

      if (isPounce) {
        drawPaw(ctx, breed, -18, 17 + leapY, 5.2, 3.6, false, 0.5);
        drawPaw(ctx, breed, 22, 10 + leapY, 5.4, 3.8, true, -0.4);
      } else if (isWiggle) {
        drawPaw(ctx, breed, -13 + wiggleOsc * 0.6, 21, 5.0, 3.8, false);
        drawPaw(ctx, breed, 13, 22, 5.2, 3.5, false);
      } else if (isStretch) {
        drawPaw(ctx, breed, -14, 21, 5.0, 3.8, false);
        drawPaw(ctx, breed, 21, 22, 5.5, 3.5, false);
      } else {
        drawPaw(ctx, breed, -12 - backLegSwing * 0.7, 21 + Math.max(0, Math.cos(phase + Math.PI) * -4), 4.6, 3.6, false);
        drawPaw(ctx, breed, 11 - frontLegSwing * 0.7, 21 + Math.max(0, Math.cos(phase) * -4), 4.6, 3.6, false);
      }

      // Sleek torso with squash & stretch
      ctx.save();
      ctx.translate(isWiggle ? wiggleOsc * 0.4 : 0, 9 + bounceY + leapY);
      ctx.rotate(bodyTilt);
      const bw = isRun || isPounce || isStretch ? 22 : 19;
      const bh = isRun || isPounce ? 11.5 : 12.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, bw, bh, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.base;
      ctx.fill();
      ctx.save();
      ctx.clip();
      drawBodyMarkings(ctx, breed, bw, bh, true);
      ctx.restore();
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      ctx.restore();

      // Front foreground legs
      if (!isPounce && !isWiggle && !isStretch) {
        drawPaw(ctx, breed, -10 + backLegSwing, 22 + Math.max(0, Math.cos(phase) * -5), 5.0, 3.8, false);
        drawPaw(ctx, breed, 12 + frontLegSwing, 22 + Math.max(0, Math.cos(phase + Math.PI) * -5), 5.0, 3.8, false);
      } else if (isWiggle) {
        drawPaw(ctx, breed, -9 + wiggleOsc, 22, 5.0, 3.8, false);
        drawPaw(ctx, breed, 17, 22, 5.2, 3.5, false);
      } else if (isStretch) {
        drawPaw(ctx, breed, 16, 23, 5.5, 3.5, false);
      }

      // Head positioned forward
      const headX = isRun || isPounce ? 16 : (isStretch ? 15 : 13);
      const headY = (isWiggle ? 5 : (isStretch ? 7 : -6)) + bounceY * 0.8 + leapY;
      if (r.collar) drawCollar(ctx, breed, headX - 3, headY + 12, 14);
      drawHead(ctx, breed, {
        x: headX,
        y: headY,
        tilt: isWiggle ? 0.08 : (isRun ? 0.06 : 0),
        lookX: Math.max(0.4, lookX),
        lookY,
        eyeMode: isStretch ? 'happy' : ((isRun || isWiggle || isPounce) ? 'wide' : (r.isBlinking ? 'blink' : 'open')),
        mouthMode: isPounce ? 'open' : 'smile',
        earDroop: (isRun || isPounce || isWiggle) ? 0.25 : 0.02,
        earTwitch
      });

      ctx.restore();
      return;
    }

    // --- 4. SITTING / PAW SWAT / CURIOUS / GROOM / SCRATCH / YAWN / WAKE (Front-3/4 Cuddle Poses) ---
    const breath = Math.sin(t * 2.5) * 0.025;
    const tailWag = Math.sin(t * (state === 'wake' ? 16 : 3.2)) * (state === 'wake' ? 10 : 7);
    const hopY = state === 'wake' ? Math.sin(Math.min(1, st / 0.32) * Math.PI) * -11 : 0;

    // Expressive tail curling behind right hip
    drawTail(ctx, breed, {
      startX: 12, startY: 20 + hopY,
      cp1x: 26, cp1y: 18 + hopY,
      cp2x: 27 + tailWag * 0.5, cp2y: 2 + hopY,
      endX: 21 + tailWag, endY: -5 + hopY,
      width: 6.2
    });

    // Cute sitting pear-shaped body
    ctx.save();
    ctx.translate(0, 12 + hopY);
    ctx.scale(1 + breath, 1 - breath);
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.bezierCurveTo(13, -11, 17, 2, 15.5, 11);
    ctx.bezierCurveTo(14, 15.5, -14, 15.5, -15.5, 11);
    ctx.bezierCurveTo(-17, 2, -13, -11, 0, -12);
    ctx.closePath();
    ctx.fillStyle = p.base;
    ctx.fill();
    ctx.save();
    ctx.clip();
    drawBodyMarkings(ctx, breed, 16, 14, false);
    ctx.restore();
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.restore();

    // Head expression & tilt per state
    let headTilt = 0;
    let eyeMode = r.isBlinking ? (breed.personality.affectionateWink ? 'wink' : 'blink') : 'open';
    let mouthMode = 'smile';
    let earDroop = 0;

    if (state === 'curious') {
      headTilt = Math.sin(st * 3.5) * 0.08 + 0.22;
      eyeMode = 'wide';
      earDroop = -0.1;
    } else if (state === 'groom') {
      headTilt = Math.sin(t * 7) * 0.07;
      eyeMode = 'happy';
    } else if (state === 'scratch') {
      headTilt = -0.22;
      eyeMode = 'happy';
    } else if (state === 'yawn') {
      headTilt = -0.06;
      eyeMode = 'happy';
      mouthMode = 'yawn';
      earDroop = 0.22;
    } else if (state === 'wake') {
      eyeMode = 'wide';
      mouthMode = 'open';
      earDroop = -0.14;
    } else if (state === 'paw') {
      eyeMode = 'wide';
      mouthMode = 'open';
    }

    drawHead(ctx, breed, {
      x: 0,
      y: -7 + hopY,
      tilt: headTilt,
      lookX,
      lookY,
      eyeMode,
      mouthMode,
      earDroop,
      earTwitch
    });

    if (r.collar) drawCollar(ctx, breed, 0, 6 + hopY, 17);

    // Sitting paws + special interactive paw animations!
    if (state === 'paw') {
      const swipe = Math.sin(st * 22) * 5;
      drawPaw(ctx, breed, -8, 25 + hopY, 5.0, 3.8, false);
      // Raised adorable waving/swatting paw showing toe beans!
      drawPaw(ctx, breed, 14, 5 + swipe + hopY, 5.8, 5.2, true, -0.35);
    } else if (state === 'groom') {
      const rub = Math.sin(t * 9.5) * 4.5;
      drawPaw(ctx, breed, -8, 25, 5.0, 3.8, false);
      drawPaw(ctx, breed, 8 + Math.cos(t * 9.5) * 2.5, 3 + rub, 5.2, 4.6, true, -0.5);
    } else if (state === 'scratch') {
      const tap = Math.sin(t * 28) * 3.2;
      drawPaw(ctx, breed, -15, -4 + tap, 5.0, 4.2, true, 0.7);
      drawPaw(ctx, breed, -5, 25, 4.8, 3.7, false);
      drawPaw(ctx, breed, 8, 25, 4.8, 3.7, false);
    } else {
      drawPaw(ctx, breed, -7.2, 25 + hopY, 5.2, 3.9, false);
      drawPaw(ctx, breed, 7.2, 25 + hopY, 5.2, 3.9, false);
    }

    ctx.restore();
  }

  /**
   * Renders glossy Q-style vector particles matching Anime mode!
   */
  function drawAnimeParticle(ctx, pt, scale) {
    const prog = Math.min(1, pt.life / pt.maxLife);
    const alpha = prog < 0.7 ? 1 : Math.max(0, 1 - (prog - 0.7) / 0.3);
    const s = ((scale || 3) / 3) * (0.85 + Math.sin(Math.min(1, prog * 3) * Math.PI * 0.5) * 0.25);

    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(s, s);
    ctx.globalAlpha = alpha;

    if (pt.type === 'heart') {
      ctx.fillStyle = '#ff6596';
      ctx.strokeStyle = '#731d3c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.bezierCurveTo(-9, -1, -9, -9, -4, -9);
      ctx.bezierCurveTo(-1, -9, 0, -6.2, 0, -5);
      ctx.bezierCurveTo(0, -6.2, 1, -9, 4, -9);
      ctx.bezierCurveTo(9, -9, 9, -1, 0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(-3.5, -5.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.type === 'sparkle') {
      ctx.fillStyle = '#ffd659';
      ctx.strokeStyle = '#9c6b12';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? 7.5 : 2.5;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pt.type === 'alert' || pt.type === 'question') {
      // Cute rounded speech bubble
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pt.type === 'alert' ? '#e63946' : '#3a86ff';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pt.type === 'alert' ? '#e63946' : '#3a86ff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pt.type === 'alert' ? '!' : '?', 0, 1);
    } else if (pt.type === 'zzz') {
      ctx.fillStyle = '#6eb8ff';
      ctx.strokeStyle = '#244b75';
      ctx.lineWidth = 2.6;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText('Z', 0, 0);
      ctx.fillText('Z', 0, 0);
    } else if (pt.type === 'pawprint') {
      ctx.fillStyle = '#ff9ebb';
      ctx.beginPath();
      ctx.ellipse(0, 2, 4.2, 3.2, 0, 0, Math.PI * 2);
      ctx.arc(-4.2, -2.5, 1.8, 0, Math.PI * 2);
      ctx.arc(0, -4.0, 1.8, 0, Math.PI * 2);
      ctx.arc(4.2, -2.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.type === 'dust') {
      ctx.fillStyle = 'rgba(220, 224, 232, 0.85)';
      ctx.beginPath();
      ctx.arc(-2.5, 0, 3.5, 0, Math.PI * 2);
      ctx.arc(2.5, -1, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Draws a crisp static cute portrait of any breed (for breed cards / hero avatar).
   */
  function drawAvatar(ctx, breedId, width, height, options) {
    const opts = options || {};
    ctx.clearRect(0, 0, width, height);
    drawAnimeCat(ctx, {
      breedId,
      state: opts.state || 'sit',
      x: width * 0.5,
      y: height * 0.54,
      rawY: height * 0.54,
      targetX: width * 0.5,
      targetY: height * 0.54,
      scale: (Math.min(width, height) / 72) * 2.9,
      collar: Boolean(opts.collar),
      isBlinking: Boolean(opts.isBlinking),
      time: opts.time || 0.3,
      stateTime: 0
    });
  }

  return {
    drawAnimeCat,
    drawAnimeParticle,
    drawAvatar
  };
});
