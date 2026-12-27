/**
 * Transparent Desktop Pet Overlay Renderer (Multi-Monitor Synchronized).
 * In Electron, receives 60fps synced virtual-desktop frames from main.js so the cat
 * crosses seamlessly across multiple monitors with native per-monitor DPI!
 */
(function () {
  'use strict';

  const canvas = document.getElementById('petCanvas');
  const ctx = canvas.getContext('2d');
  let renderStyle = 'anime';

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  function drawFrame(r, style, originX, originY) {
    const ox = originX || 0;
    const oy = originY || 0;
    const localX = r.x - ox;
    const localY = r.y - oy;
    const localRawY = (r.rawY !== undefined ? r.rawY : r.y) - oy;
    const spritePx = window.NekoSprites.SIZE * r.scale;
    const drawX = Math.round(localX - spritePx / 2);
    const drawY = Math.round(localY - spritePx / 2);

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    // Subtle soft ground shadow under the cat
    ctx.save();
    ctx.fillStyle = 'rgba(18, 16, 28, 0.22)';
    ctx.beginPath();
    ctx.ellipse(
      Math.round(localX),
      Math.round(localRawY + spritePx * 0.37),
      Math.round(spritePx * 0.34),
      Math.round(spritePx * 0.09),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    if (style === 'anime' && window.NekoAnime) {
      ctx.imageSmoothingEnabled = true;
      window.NekoAnime.drawAnimeCat(ctx, {
        ...r,
        x: localX,
        y: localY,
        rawY: localRawY,
        targetX: (r.targetX !== undefined ? r.targetX : r.x) - ox,
        targetY: (r.targetY !== undefined ? r.targetY : r.y) - oy
      });
      for (const p of r.particles) {
        window.NekoAnime.drawAnimeParticle(ctx, { ...p, x: p.x - ox, y: p.y - oy }, r.scale);
      }
    } else {
      ctx.imageSmoothingEnabled = false;
      const rgba = window.NekoSprites.renderPoseRGBA(r.breedId, r.pose, {
        flipX: r.flipX,
        collar: r.collar
      });
      window.NekoSprites.drawSpriteToCanvas(ctx, rgba, drawX, drawY, r.scale);
      for (const p of r.particles) {
        window.NekoParticles.drawParticle(ctx, { ...p, x: p.x - ox, y: p.y - oy }, r.scale);
      }
    }
  }

  if (window.nekoAPI && typeof window.nekoAPI.onFrame === 'function') {
    window.nekoAPI.onConfig((cfg) => {
      if (cfg && (cfg.renderStyle === 'pixel' || cfg.renderStyle === 'anime')) {
        renderStyle = cfg.renderStyle;
        canvas.classList.toggle('pixel-mode', renderStyle === 'pixel');
      }
    });

    window.nekoAPI.onFrame((payload) => {
      if (!payload || !payload.visible) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        return;
      }
      const style = payload.renderStyle || renderStyle;
      canvas.classList.toggle('pixel-mode', style === 'pixel');
      drawFrame(payload.frame, style, payload.originX, payload.originY);
    });
  } else {
    // Standalone browser fallback
    const engine = new window.NekoEngine.CatCompanionEngine({
      bounds: { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }
    });
    window.addEventListener('resize', () => {
      engine.setBounds({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight });
    });
    window.addEventListener('mousemove', (e) => engine.setTarget(e.clientX, e.clientY));
    window.addEventListener('mousedown', (e) => engine.onMouseClick(e.button === 2 ? 'right' : 'left'));

    let lastTs = performance.now();
    function tick(ts) {
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      engine.update(dt);
      drawFrame(engine.getRenderState(), renderStyle, 0, 0);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
