/**
 * Transparent Desktop Pet Overlay Renderer (Multi-Monitor + Multi-Cat Y-Sorted).
 * Renders 1 to 10 cats cleanly in back-to-front depth order with crisp shadows & particles!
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

  function drawFrames(frames, style, originX, originY) {
    const ox = originX || 0;
    const oy = originY || 0;

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!frames || !frames.length) return;

    // Pass 1: Draw all soft ground shadows underneath all cats
    ctx.save();
    ctx.fillStyle = 'rgba(18, 16, 28, 0.22)';
    for (const r of frames) {
      const localX = r.x - ox;
      const localRawY = (r.rawY !== undefined ? r.rawY : r.y) - oy;
      const spritePx = window.NekoSprites.SIZE * r.scale;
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
    }
    ctx.restore();

    // Pass 2: Draw all cats in back-to-front Y-depth order
    for (const r of frames) {
      const localX = r.x - ox;
      const localY = r.y - oy;
      const localRawY = (r.rawY !== undefined ? r.rawY : r.y) - oy;
      const spritePx = window.NekoSprites.SIZE * r.scale;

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
      } else {
        ctx.imageSmoothingEnabled = false;
        const intScale = Math.max(1, Math.round(r.scale));
        const intPx = window.NekoSprites.SIZE * intScale;
        const drawX = Math.round(localX - intPx / 2);
        const drawY = Math.round(localY - intPx / 2);
        const rgba = window.NekoSprites.renderPoseRGBA(r.breedId, r.pose, {
          flipX: r.flipX,
          collar: r.collar
        });
        window.NekoSprites.drawSpriteToCanvas(ctx, rgba, drawX, drawY, intScale);
      }
    }

    // Pass 3: Draw all particles on top so hearts/Zzz/sparkles are never hidden behind cats
    for (const r of frames) {
      for (const p of r.particles) {
        const localPt = { ...p, x: p.x - ox, y: p.y - oy };
        if (style === 'anime' && window.NekoAnime) {
          window.NekoAnime.drawAnimeParticle(ctx, localPt, r.scale);
        } else {
          window.NekoParticles.drawParticle(ctx, localPt, Math.max(1, Math.round(r.scale)));
        }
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
      const list = Array.isArray(payload.frames)
        ? payload.frames
        : (payload.frame ? [payload.frame] : []);
      drawFrames(list, style, payload.originX, payload.originY);
    });
  } else {
    // Standalone browser fallback
    const swarm = new window.NekoEngine.CatSwarmManager({
      bounds: { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }
    });
    window.addEventListener('resize', () => {
      swarm.setBounds({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight });
    });
    window.addEventListener('mousemove', (e) => swarm.setTarget(e.clientX, e.clientY));
    window.addEventListener('mousedown', (e) => swarm.onMouseClick(e.button === 2 ? 'right' : 'left'));

    let lastTs = performance.now();
    function tick(ts) {
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      swarm.update(dt);
      drawFrames(swarm.getRenderFrames(), renderStyle, 0, 0);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
