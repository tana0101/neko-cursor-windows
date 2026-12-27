/**
 * NekoCursor Control Panel & Built-in Interactive Playground.
 * Supports Single-Cat & Multi-Cat Party Mode (1-10 cats, Surround & Train formations,
 * natural size variation), Pixel & Smooth Anime dual modes, and Windows cursor toggle!
 */
(function () {
  'use strict';

  const isElectron = Boolean(window.nekoAPI && window.nekoAPI.isElectron);
  const envBadge = document.getElementById('envBadge');
  const stateBadge = document.getElementById('stateBadge');
  const statusToast = document.getElementById('statusToast');
  const heroLogo = document.getElementById('heroLogo');
  const breedGrid = document.getElementById('breedGrid');
  const cursorGrid = document.getElementById('cursorGrid');
  const playgroundWrap = document.getElementById('playgroundWrap');
  const playgroundCanvas = document.getElementById('playgroundCanvas');
  const pCtx = playgroundCanvas.getContext('2d');

  const collarToggle = document.getElementById('collarToggle');
  const scaleRange = document.getElementById('scaleRange');
  const scaleLabel = document.getElementById('scaleLabel');
  const speedRange = document.getElementById('speedRange');
  const speedLabel = document.getElementById('speedLabel');
  const petEnabledToggle = document.getElementById('petEnabledToggle');
  const autoPounceToggle = document.getElementById('autoPounceToggle');
  const edgeSitToggle = document.getElementById('edgeSitToggle');
  const restoreOnQuitToggle = document.getElementById('restoreOnQuitToggle');

  const multiCatBar = document.getElementById('multiCatBar');
  const multiCountBadge = document.getElementById('multiCountBadge');
  const sizeVariationToggle = document.getElementById('sizeVariationToggle');
  const orderlyPouncePill = document.getElementById('orderlyPouncePill');
  const orderlyPounceToggle = document.getElementById('orderlyPounceToggle');
  const selectAllCatsBtn = document.getElementById('selectAllCatsBtn');
  const keepOneCatBtn = document.getElementById('keepOneCatBtn');
  const catModeBtns = document.querySelectorAll('[data-cat-mode]');
  const formationBtns = document.querySelectorAll('[data-formation]');

  const toggleCursorToyBtn = document.getElementById('toggleCursorToyBtn');
  const cursorActivePill = document.getElementById('cursorActivePill');
  const cursorActiveText = document.getElementById('cursorActiveText');
  const restoreWinCursorBtn = document.getElementById('restoreWinCursorBtn');
  const exportPackBtn = document.getElementById('exportPackBtn');
  const renderStyleBtns = document.querySelectorAll('[data-render-style]');

  let state = {
    breedId: 'white_orange',
    multiCatMode: false,
    activeBreeds: ['white_orange'],
    formation: 'surround',
    sizeVariation: true,
    autoPounce: true,
    orderlyPounce: true,
    cursorStyleId: 'teaser',
    renderStyle: 'anime',
    scale: 3,
    speedSetting: 1.0,
    collar: true,
    petEnabled: true,
    systemCursorEnabled: false,
    edgeSitEnabled: true,
    restoreOnQuit: true
  };

  if (isElectron) {
    envBadge.textContent = window.nekoAPI.platform === 'win32'
      ? 'Windows 桌面模式'
      : `Electron 桌面模式 (${window.nekoAPI.platform})`;
  } else {
    envBadge.textContent = '網頁即時試玩模式';
  }

  const swarm = new window.NekoEngine.CatSwarmManager({
    bounds: { x: 0, y: 0, width: 640, height: 222 },
    breedId: state.breedId,
    activeBreeds: state.activeBreeds,
    formation: state.formation,
    sizeVariation: state.sizeVariation,
    autoPounce: state.autoPounce,
    orderlyPounce: state.orderlyPounce,
    cursorStyleId: state.cursorStyleId,
    scale: state.scale,
    collar: state.collar
  });

  function showToast(msg, isError) {
    statusToast.textContent = msg || '';
    statusToast.style.color = isError ? '#c0392b' : '#2a7f62';
  }

  function normalizeState(next) {
    const merged = { ...state, ...next };
    if (!Array.isArray(merged.activeBreeds) || !merged.activeBreeds.length) {
      merged.activeBreeds = [merged.breedId || 'white_orange'];
    }
    if (!merged.multiCatMode) {
      merged.activeBreeds = [merged.breedId || merged.activeBreeds[0]];
    }
    return merged;
  }

  async function updateConfig(partial) {
    state = normalizeState(partial);
    swarm.setConfig(state);
    syncUI();
    if (isElectron) {
      const saved = await window.nekoAPI.updateConfig(partial);
      if (saved) {
        state = normalizeState(saved);
        swarm.setConfig(state);
        syncUI();
      }
    }
  }

  function renderHeroLogo(isBlink) {
    const ctx = heroLogo.getContext('2d');
    ctx.clearRect(0, 0, heroLogo.width, heroLogo.height);
    if (state.renderStyle === 'anime' && window.NekoAnime) {
      heroLogo.classList.remove('pixel-canvas');
      ctx.imageSmoothingEnabled = true;
      window.NekoAnime.drawAvatar(ctx, state.breedId, heroLogo.width, heroLogo.height, {
        collar: state.collar,
        isBlinking: Boolean(isBlink)
      });
    } else {
      heroLogo.classList.add('pixel-canvas');
      ctx.imageSmoothingEnabled = false;
      const rgba = window.NekoSprites.renderPoseRGBA(state.breedId, isBlink ? 'sit_blink' : 'sit_0', {
        collar: state.collar
      });
      window.NekoSprites.drawSpriteToCanvas(ctx, rgba, 2, 2, 3);
    }
  }

  function handleBreedCardClick(breed) {
    if (!state.multiCatMode) {
      updateConfig({ breedId: breed.id, activeBreeds: [breed.id] });
      showToast(`已切換成「${breed.name}」!`);
      return;
    }

    const list = state.activeBreeds.slice();
    const idx = list.indexOf(breed.id);
    if (idx >= 0) {
      if (list.length <= 1) {
        showToast('至少需要保留 1 隻主子陪你喔！');
        return;
      }
      list.splice(idx, 1);
      const nextLead = list.includes(state.breedId) ? state.breedId : list[0];
      updateConfig({ multiCatMode: true, activeBreeds: list, breedId: nextLead });
      showToast(`已收回「${breed.name}」（目前 ${list.length} 隻同屏）`);
    } else {
      list.push(breed.id);
      updateConfig({ multiCatMode: true, activeBreeds: list, breedId: breed.id });
      showToast(`「${breed.name}」加入派對！（目前 ${list.length} 隻同屏）`);
    }
  }

  function renderBreedCards() {
    breedGrid.innerHTML = '';
    for (const breed of window.NekoBreeds.BREEDS) {
      const orderIdx = state.activeBreeds.indexOf(breed.id);
      const isSelected = state.multiCatMode ? orderIdx >= 0 : state.breedId === breed.id;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'breed-card' + (isSelected ? ' active' : '');
      card.dataset.breed = breed.id;

      if (state.multiCatMode && orderIdx >= 0) {
        const badge = document.createElement('span');
        badge.className = 'breed-check';
        badge.textContent = state.formation === 'train' ? `#${orderIdx + 1}` : '✓';
        card.appendChild(badge);
      }

      const c = document.createElement('canvas');
      c.width = 72;
      c.height = 72;
      const ctx = c.getContext('2d');
      if (state.renderStyle === 'anime' && window.NekoAnime) {
        c.style.imageRendering = 'auto';
        ctx.imageSmoothingEnabled = true;
        window.NekoAnime.drawAvatar(ctx, breed.id, 72, 72, { collar: state.collar });
      } else {
        c.style.imageRendering = 'pixelated';
        ctx.imageSmoothingEnabled = false;
        const rgba = window.NekoSprites.renderPoseRGBA(breed.id, 'sit_0', { collar: state.collar });
        window.NekoSprites.drawSpriteToCanvas(ctx, rgba, 0, 0, 3);
      }

      const title = document.createElement('div');
      title.className = 'breed-name';
      title.textContent = breed.name;

      const desc = document.createElement('div');
      desc.className = 'breed-desc';
      desc.textContent = breed.tagline;

      card.append(c, title, desc);
      card.addEventListener('click', () => handleBreedCardClick(breed));
      breedGrid.appendChild(card);
    }
  }

  function renderCursorCards() {
    cursorGrid.innerHTML = '';
    for (const style of window.NekoCursors.CURSOR_STYLES) {
      const card = document.createElement('div');
      card.className = 'cursor-card' + (state.cursorStyleId === style.id ? ' active' : '');
      card.style.cursor = window.NekoCursors.renderCursorCSS(
        style.id,
        state.breedId,
        'Arrow',
        state.renderStyle
      );

      const previewBox = document.createElement('div');
      previewBox.className = 'cursor-preview';
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 32;
      c.style.imageRendering = state.renderStyle === 'pixel' ? 'pixelated' : 'auto';
      const ctx = c.getContext('2d');
      const { rgba } = window.NekoCursors.renderCursorFrame(
        style.id,
        state.breedId,
        'Arrow',
        0,
        state.renderStyle
      );
      const img = ctx.createImageData(32, 32);
      img.data.set(rgba);
      ctx.putImageData(img, 0, 0);
      previewBox.appendChild(c);

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'cursor-title';
      title.textContent = style.name;
      const desc = document.createElement('div');
      desc.className = 'cursor-desc';
      desc.textContent = style.desc;
      info.append(title, desc);

      card.append(previewBox, info);
      card.addEventListener('click', () => {
        updateConfig({ cursorStyleId: style.id });
        showToast(`已選擇「${style.name}」游標！`);
      });
      cursorGrid.appendChild(card);
    }
  }

  function syncUI() {
    renderStyleBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.renderStyle === state.renderStyle);
    });

    catModeBtns.forEach((btn) => {
      const isMulti = btn.dataset.catMode === 'multi';
      btn.classList.toggle('active', Boolean(state.multiCatMode) === isMulti);
    });
    multiCatBar.classList.toggle('hidden', !state.multiCatMode);
    multiCountBadge.textContent = state.multiCatMode ? `(${state.activeBreeds.length}/10)` : '';

    formationBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.formation === state.formation);
    });
    sizeVariationToggle.checked = Boolean(state.sizeVariation);
    autoPounceToggle.checked = Boolean(state.autoPounce);
    orderlyPounceToggle.checked = Boolean(state.orderlyPounce);
    orderlyPounceToggle.disabled = !state.autoPounce;
    if (orderlyPouncePill) {
      orderlyPouncePill.classList.toggle('is-disabled', !state.autoPounce);
    }

    playgroundCanvas.style.imageRendering = state.renderStyle === 'pixel' ? 'pixelated' : 'auto';
    collarToggle.checked = Boolean(state.collar);
    scaleRange.value = String(state.scale);
    scaleLabel.textContent = `${state.scale}x (${state.scale * 24}px)`;
    speedRange.value = String(state.speedSetting);
    speedLabel.textContent = `${Number(state.speedSetting).toFixed(1)}x`;
    petEnabledToggle.checked = Boolean(state.petEnabled);
    edgeSitToggle.checked = Boolean(state.edgeSitEnabled);
    restoreOnQuitToggle.checked = Boolean(state.restoreOnQuit);

    const cursorActive = Boolean(state.systemCursorEnabled);
    toggleCursorToyBtn.classList.toggle('is-active', cursorActive);
    toggleCursorToyBtn.textContent = cursorActive ? '⏹️ 關閉游標玩具' : '✨ 啟用游標玩具';
    cursorActivePill.className = cursorActive
      ? 'status-pill status-pill-on'
      : 'status-pill status-pill-off';
    cursorActiveText.textContent = cursorActive ? '目前啟用中' : '未啟用';

    playgroundWrap.style.cursor = window.NekoCursors.renderCursorCSS(
      state.cursorStyleId,
      state.breedId,
      'Arrow',
      state.renderStyle
    );

    renderHeroLogo(false);
    renderBreedCards();
    renderCursorCards();
  }

  // --- Controls listeners ---
  renderStyleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.renderStyle;
      updateConfig({ renderStyle: next });
      showToast(`已切換成「${next === 'anime' ? '動畫版（平滑 60fps）' : '像素版（復古 Pixel Art）'}」！`);
    });
  });

  catModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const toMulti = btn.dataset.catMode === 'multi';
      if (toMulti === state.multiCatMode) return;
      if (toMulti) {
        // When entering multi-cat mode from single cat, auto-invite a cute buddy if only 1 is selected!
        const nextList = state.activeBreeds.slice();
        if (nextList.length === 1) {
          const buddy = window.NekoBreeds.BREEDS.find((b) => b.id !== nextList[0]);
          if (buddy) nextList.push(buddy.id);
        }
        updateConfig({ multiCatMode: true, activeBreeds: nextList });
        showToast('已開啟多貓同屏模式！點擊卡片可自由新增或收回主子（最多 10 隻）');
      } else {
        updateConfig({ multiCatMode: false, activeBreeds: [state.breedId] });
        showToast(`已切回單貓模式（${window.NekoBreeds.getBreed(state.breedId).name}）`);
      }
    });
  });

  formationBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const form = btn.dataset.formation;
      updateConfig({ formation: form });
      showToast(form === 'train' ? '已切換為「🚂 跟屁蟲小火車」隊形！' : '已切換為「⭕ 圍觀游標」隊形！');
    });
  });

  sizeVariationToggle.addEventListener('change', () => {
    updateConfig({ sizeVariation: sizeVariationToggle.checked });
  });

  orderlyPounceToggle.addEventListener('change', () => {
    updateConfig({ orderlyPounce: orderlyPounceToggle.checked });
    showToast(
      orderlyPounceToggle.checked
        ? '已開啟「有序飛撲」：小火車僅領頭貓飛撲、圍觀不互相搶撲！'
        : '已切為「自由飛撲」：所有主子照各自個性隨時飛撲狂歡！'
    );
  });

  selectAllCatsBtn.addEventListener('click', () => {
    const allIds = window.NekoBreeds.BREEDS.map((b) => b.id);
    updateConfig({ multiCatMode: true, activeBreeds: allIds });
    showToast('🎉 10 隻主子全體出動開派對！');
  });

  keepOneCatBtn.addEventListener('click', () => {
    updateConfig({ multiCatMode: false, activeBreeds: [state.breedId] });
    showToast(`已收起其他主子，只留「${window.NekoBreeds.getBreed(state.breedId).name}」陪你！`);
  });

  collarToggle.addEventListener('change', () => updateConfig({ collar: collarToggle.checked }));
  scaleRange.addEventListener('input', () => updateConfig({ scale: Number(scaleRange.value) }));
  speedRange.addEventListener('input', () => updateConfig({ speedSetting: Number(speedRange.value) }));
  petEnabledToggle.addEventListener('change', () => updateConfig({ petEnabled: petEnabledToggle.checked }));
  autoPounceToggle.addEventListener('change', () => {
    updateConfig({ autoPounce: autoPounceToggle.checked });
    showToast(
      autoPounceToggle.checked
        ? '已開啟「自動搖屁股飛撲」'
        : '已關閉「自動搖屁股飛撲」，貓咪將保持平順跟隨！'
    );
  });
  edgeSitToggle.addEventListener('change', () => updateConfig({ edgeSitEnabled: edgeSitToggle.checked }));
  restoreOnQuitToggle.addEventListener('change', () => updateConfig({ restoreOnQuit: restoreOnQuitToggle.checked }));

  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      swarm.triggerPlayfulAction(action);
      if (isElectron) window.nekoAPI.triggerAction(action);
    });
  });

  toggleCursorToyBtn.addEventListener('click', async () => {
    if (!isElectron) {
      state.systemCursorEnabled = !state.systemCursorEnabled;
      syncUI();
      showToast(
        state.systemCursorEnabled
          ? '預覽模式：已模擬「啟用游標玩具」狀態（Windows 桌面版會即時套用系統游標）'
          : '預覽模式：已切換為「未啟用」狀態'
      );
      return;
    }
    toggleCursorToyBtn.disabled = true;
    try {
      if (state.systemCursorEnabled) {
        const res = await window.nekoAPI.restoreSystemCursor();
        state.systemCursorEnabled = false;
        syncUI();
        showToast(res.message || '已關閉游標玩具，並還原回 Windows 預設游標！');
      } else {
        const res = await window.nekoAPI.applySystemCursor();
        state.systemCursorEnabled = true;
        syncUI();
        showToast(res.message || '已啟用游標玩具！之後切換玩具與貓咪都會即時套用。');
      }
    } catch (err) {
      showToast(`切換失敗：${err.message}`, true);
    } finally {
      toggleCursorToyBtn.disabled = false;
    }
  });

  restoreWinCursorBtn.addEventListener('click', async () => {
    if (!isElectron) {
      state.systemCursorEnabled = false;
      syncUI();
      showToast('網頁預覽模式未改動系統游標。');
      return;
    }
    try {
      const res = await window.nekoAPI.restoreSystemCursor();
      state.systemCursorEnabled = false;
      syncUI();
      showToast(res.message || '已強制還原 Windows 預設游標！');
    } catch (err) {
      showToast(`還原失敗：${err.message}`, true);
    }
  });

  exportPackBtn.addEventListener('click', async () => {
    if (!isElectron) {
      showToast('在專案目錄執行 `npm run generate-cursors` 即可一次匯出全部 10 隻貓咪（像素＋動畫版）的 Windows 游標安裝包！');
      return;
    }
    try {
      const res = await window.nekoAPI.exportPack();
      if (res && res.ok) showToast(res.message);
    } catch (err) {
      showToast(`匯出失敗：${err.message}`, true);
    }
  });

  // --- Playground Canvas Setup & Multi-Cat Loop ---
  function resizePlayground() {
    const rect = playgroundWrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    playgroundCanvas.width = Math.round(rect.width * dpr);
    playgroundCanvas.height = Math.round(rect.height * dpr);
    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    swarm.setBounds({ x: 0, y: 0, width: rect.width, height: Math.max(120, rect.height - 28) });
  }

  window.addEventListener('resize', resizePlayground);

  playgroundWrap.addEventListener('mousemove', (e) => {
    const rect = playgroundWrap.getBoundingClientRect();
    swarm.setTarget(e.clientX - rect.left, e.clientY - rect.top);
  });

  playgroundWrap.addEventListener('mousedown', (e) => {
    const rect = playgroundWrap.getBoundingClientRect();
    swarm.setTarget(e.clientX - rect.left, e.clientY - rect.top);
    swarm.onMouseClick(e.button === 2 ? 'right' : 'left');
  });

  playgroundWrap.addEventListener('contextmenu', (e) => e.preventDefault());

  playgroundWrap.addEventListener('wheel', (e) => {
    e.preventDefault();
    swarm.onMouseClick('wheel');
  }, { passive: false });

  let lastTs = performance.now();
  let heroBlinkTimer = 0;

  function loop(ts) {
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    swarm.update(dt);

    const rect = playgroundWrap.getBoundingClientRect();
    pCtx.clearRect(0, 0, rect.width, rect.height);

    const frames = swarm.getRenderFrames();

    // Pass 1: Soft ground shadows under all cats
    pCtx.save();
    pCtx.fillStyle = 'rgba(72, 46, 32, 0.16)';
    for (const r of frames) {
      const spritePx = window.NekoSprites.SIZE * r.scale;
      pCtx.beginPath();
      pCtx.ellipse(
        Math.round(r.x),
        Math.round((r.rawY !== undefined ? r.rawY : r.y) + spritePx * 0.37),
        Math.round(spritePx * 0.34),
        Math.round(spritePx * 0.09),
        0,
        0,
        Math.PI * 2
      );
      pCtx.fill();
    }
    pCtx.restore();

    // Pass 2: Y-sorted cats
    for (const r of frames) {
      if (state.renderStyle === 'anime' && window.NekoAnime) {
        pCtx.imageSmoothingEnabled = true;
        window.NekoAnime.drawAnimeCat(pCtx, r);
      } else {
        pCtx.imageSmoothingEnabled = false;
        const intScale = Math.max(1, Math.round(r.scale));
        const intPx = window.NekoSprites.SIZE * intScale;
        const drawX = Math.round(r.x - intPx / 2);
        const drawY = Math.round(r.y - intPx / 2);
        const rgba = window.NekoSprites.renderPoseRGBA(r.breedId, r.pose, {
          flipX: r.flipX,
          collar: r.collar
        });
        window.NekoSprites.drawSpriteToCanvas(pCtx, rgba, drawX, drawY, intScale);
      }
    }

    // Pass 3: Particles on top
    for (const r of frames) {
      for (const p of r.particles) {
        if (state.renderStyle === 'anime' && window.NekoAnime) {
          window.NekoAnime.drawAnimeParticle(pCtx, p, r.scale);
        } else {
          window.NekoParticles.drawParticle(pCtx, p, Math.max(1, Math.round(r.scale)));
        }
      }
    }

    const statusText = swarm.getSummaryLabelZh();
    if (stateBadge.textContent !== statusText) {
      stateBadge.textContent = statusText;
      stateBadge.title = statusText;
    }

    heroBlinkTimer += dt;
    if (heroBlinkTimer > 2.6) {
      heroBlinkTimer = 0;
      renderHeroLogo(true);
      setTimeout(() => renderHeroLogo(false), 160);
    }

    requestAnimationFrame(loop);
  }

  if (isElectron) {
    window.nekoAPI.getConfig().then((cfg) => {
      state = normalizeState(cfg);
      swarm.setConfig(state);
      resizePlayground();
      syncUI();
    });
    window.nekoAPI.onConfig((cfg) => {
      state = normalizeState(cfg);
      swarm.setConfig(state);
      syncUI();
    });
  } else {
    resizePlayground();
    syncUI();
  }

  requestAnimationFrame(loop);
})();
