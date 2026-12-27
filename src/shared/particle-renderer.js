/**
 * Crisp pixel-art particle renderer shared by the Electron transparent overlay and Web Playground.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NekoParticles = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PIXEL_ICONS = {
    heart: {
      palette: { r: '#ff5c8a', h: '#ffadc4', o: '#5c1a33' },
      grid: [
        '.oo.oo.',
        'orrhroo',
        'orrrrro',
        '.orrro.',
        '..oro..',
        '...o...'
      ]
    },
    sparkle: {
      palette: { y: '#ffd659', w: '#ffffff', o: '#b37b17' },
      grid: [
        '..y..',
        '..w..',
        'ywywy',
        '..w..',
        '..y..'
      ]
    },
    alert: {
      palette: { r: '#ff595e', w: '#ffffff', o: '#3a1520' },
      grid: [
        '.ooo.',
        'orwro',
        'orwro',
        '.oro.',
        '.ooo.',
        '.oro.',
        '..o..'
      ]
    },
    question: {
      palette: { b: '#52b2ff', w: '#ffffff', o: '#1d3557' },
      grid: [
        '.oooo.',
        'obwwbo',
        'oo..bo',
        '..obo.',
        '..oo..',
        '..ob..',
        '..oo..'
      ]
    },
    pawprint: {
      palette: { p: '#ff9ebb', o: '#7a3e54' },
      grid: [
        '.o.o.o.',
        'opopopo',
        '.o.o.o.',
        '.oopoo.',
        'opppppo',
        '.ooooo.'
      ]
    },
    dust: {
      palette: { d: '#e9ecef', s: '#cbd5e1' },
      grid: [
        '.dd.',
        'ddds',
        '.ss.'
      ]
    },
    zzz: {
      palette: { z: '#7cc6fe', o: '#284b63' },
      grid: [
        'ooooo',
        'zzzzz',
        '..zz.',
        '.zz..',
        'zzzzz',
        'ooooo'
      ]
    }
  };

  function drawParticle(ctx, particle, baseScale) {
    const icon = PIXEL_ICONS[particle.type];
    if (!icon) return;
    const progress = Math.min(1, particle.life / particle.maxLife);
    const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
    const px = Math.max(2, Math.round((baseScale || 3) * (particle.type === 'zzz' ? 0.7 : 0.75)));
    const grid = icon.grid;
    const h = grid.length;
    const w = grid[0].length;
    const ox = Math.round(particle.x - (w * px) / 2);
    const oy = Math.round(particle.y - (h * px) / 2);

    ctx.save();
    ctx.globalAlpha = alpha;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = grid[y][x];
        if (ch === '.') continue;
        const color = icon.palette[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(ox + x * px, oy + y * px, px, px);
      }
    }
    ctx.restore();
  }

  return {
    drawParticle
  };
});
