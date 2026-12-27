/**
 * Transparent Desktop Pet Overlay Renderer.
 * Supports seamless live switching between Pixel Art mode ('pixel') and Smooth Anime mode ('anime').
 */
(function () {
  'use strict';

  const canvas = document.getElementById('petCanvas');
  const ctx = canvas.getContext('2d');
  let renderStyle = 'anime';

  const engine = new window.NekoEngine.CatCompanionEngine({
    bounds: { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }
  });

  function applyConfig(cfg) {
    if (!cfg) return;
    if (cfg.renderStyle === 'pixel' || cfg.renderStyle === 'anime') {
      renderStyle = cfg.renderStyle;
      canvas.classList.toggle('pixel-mode', renderStyle === 'pixel');
    }
    engine.setConfig(cfg);
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    engine.setBounds({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight });
  }

  window.addEventListener('resize', resize);
  resize();

  if (window.nekoAPI) {
    window.nekoAPI.getConfig().then(applyConfig);
    window.nekoAPI.onConfig(applyConfig);
    window.nekoAPI.onCursor((pt) => engine.setTarget(pt.x, pt.y));
    window.nekoAPI.onClick((btn) => engine.onMouseClick(btn));
    window.nekoAPI.onAction((action) => engine.triggerPlayfulAction(action));
  } else {
    window.addEventListener('mousemove', (e) => engine.setTarget(e.clientX, e.clientY));
    window.addEventListener('mousedown', (e) => {
      engine.onMouseClick(e.button === 2 ? 'right' : 'left');
    });
  }

  let lastTs = performance.now();
  function tick(ts) {
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    engine.update(dt);

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    const r = engine.getRenderState();
    const spritePx = window.NekoSprites.SIZE * r.scale;
    const drawX = Math.round(r.x - spritePx / 2);
    const drawY = Math.round(r.y - spritePx / 2);

    // Subtle soft ground shadow under the cat
    ctx.save();
    ctx.fillStyle = 'rgba(18, 16, 28, 0.22)';
    ctx.beginPath();
    ctx.ellipse(
      Math.round(r.x),
      Math.round((r.rawY !== undefined ? r.rawY : r.y) + spritePx * 0.37),
      Math.round(spritePx * 0.34),
      Math.round(spritePx * 0.09),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    if (renderStyle === 'anime' && window.NekoAnime) {
      ctx.imageSmoothingEnabled = true;
      window.NekoAnime.drawAnimeCat(ctx, r);
      for (const p of r.particles) {
        window.NekoAnime.drawAnimeParticle(ctx, p, r.scale);
      }
    } else {
      ctx.imageSmoothingEnabled = false;
      const rgba = window.NekoSprites.renderPoseRGBA(r.breedId, r.pose, {
        flipX: r.flipX,
        collar: r.collar
      });
      window.NekoSprites.drawSpriteToCanvas(ctx, rgba, drawX, drawY, r.scale);
      for (const p of r.particles) {
        window.NekoParticles.drawParticle(ctx, p, r.scale);
      }
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
