/**
 * Electron Main Process for NekoCursor (Windows Cat Cursor + Multi-Monitor & Multi-Cat Desktop Companion).
 * Enforces single-instance lock, runs one authoritative CatSwarmManager in main, and synchronizes
 * per-display native-DPI transparent click-through overlays for 1 to 10 cats simultaneously!
 */
'use strict';

const fs = require('fs');
const path = require('path');
const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  ipcMain,
  screen,
  nativeImage,
  dialog
} = require('electron');

const NekoBreeds = require('../shared/breeds');
const NekoSprites = require('../shared/pixel-sprites');
const NekoCursors = require('../shared/cursor-sprites');
const { CatSwarmManager } = require('../shared/cat-engine');
const { encodePNG } = require('./cursor-binary');
const { WindowsCursorManager } = require('./windows-cursor');
const { WindowsMouseHook } = require('./win-mouse-hook');

const DEFAULT_CONFIG = {
  breedId: 'white_orange',
  multiCatMode: false,
  activeBreeds: ['white_orange'],
  formation: 'surround', // 'surround' | 'train'
  sizeVariation: true,
  autoPounce: true,
  orderlyPounce: true,
  cursorStyleId: 'teaser',
  renderStyle: 'anime', // 'pixel' | 'anime'
  scale: 3,
  speedSetting: 1.0,
  collar: true,
  petEnabled: true,
  systemCursorEnabled: false,
  edgeSitEnabled: true,
  restoreOnQuit: true
};

let config = { ...DEFAULT_CONFIG };
// Map<displayId, { win: BrowserWindow, area: Rectangle, hadContent: boolean }>
const overlays = new Map();
let catSwarm = null;
let settingsWin = null;
let tray = null;
let animTimer = null;
let lastTickMs = Date.now();
let cursorManager = null;
let mouseHook = null;
let isQuitting = false;

function normalizeConfig(raw) {
  const merged = { ...DEFAULT_CONFIG, ...(raw || {}) };
  merged.breedId = NekoBreeds.getBreed(merged.breedId).id;
  merged.multiCatMode = Boolean(merged.multiCatMode);
  merged.formation = merged.formation === 'train' ? 'train' : 'surround';
  merged.sizeVariation = merged.sizeVariation !== false;
  merged.autoPounce = merged.autoPounce !== false;
  merged.orderlyPounce = merged.orderlyPounce !== false;

  const validList = [];
  const seen = new Set();
  if (Array.isArray(merged.activeBreeds)) {
    for (const id of merged.activeBreeds) {
      const valid = NekoBreeds.getBreed(id).id;
      if (!seen.has(valid)) {
        seen.add(valid);
        validList.push(valid);
      }
    }
  }
  if (!validList.length) validList.push(merged.breedId);
  if (!merged.multiCatMode) {
    merged.activeBreeds = [merged.breedId];
  } else {
    merged.activeBreeds = validList;
    if (!seen.has(merged.breedId)) {
      merged.breedId = validList[0];
    }
  }
  return merged;
}

function getConfigPath() {
  return path.join(app.getPath('userData'), 'config.json');
}

function loadConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf8');
    config = normalizeConfig(JSON.parse(raw));
  } catch (_) {
    config = normalizeConfig(DEFAULT_CONFIG);
  }
}

function saveConfig() {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save config:', err);
  }
}

function buildBreedTrayIcon(breedId) {
  const rgba = NekoSprites.renderPoseRGBA(breedId, 'sit_0', { collar: config.collar });
  const png = encodePNG(rgba, NekoSprites.SIZE, NekoSprites.SIZE);
  return nativeImage.createFromBuffer(png);
}

function broadcastConfig() {
  if (catSwarm) catSwarm.setConfig(config);
  for (const entry of overlays.values()) {
    if (entry.win && !entry.win.isDestroyed()) {
      entry.win.webContents.send('neko:config', config);
    }
  }
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.webContents.send('neko:config', config);
  }
}

function syncOverlayVisibility() {
  for (const entry of overlays.values()) {
    if (!entry.win || entry.win.isDestroyed()) continue;
    if (config.petEnabled) {
      entry.win.showInactive();
    } else {
      entry.win.hide();
    }
  }
}

function toggleBreedInMultiCat(breedId) {
  const current = config.activeBreeds.slice();
  const idx = current.indexOf(breedId);
  if (idx >= 0) {
    if (current.length <= 1) return; // Always keep at least 1 cat
    current.splice(idx, 1);
    const nextLead = current.includes(config.breedId) ? config.breedId : current[0];
    applyConfigUpdate({ multiCatMode: true, activeBreeds: current, breedId: nextLead });
  } else {
    current.push(breedId);
    applyConfigUpdate({ multiCatMode: true, activeBreeds: current, breedId });
  }
}

function updateTrayMenu() {
  if (!tray) return;
  tray.setImage(buildBreedTrayIcon(config.breedId));
  const currentBreed = NekoBreeds.getBreed(config.breedId);
  const currentStyle = NekoCursors.getCursorStyle(config.cursorStyleId);
  const modeLabel = config.renderStyle === 'anime' ? '動畫版' : '像素版';
  const catSummary = config.multiCatMode && config.activeBreeds.length > 1
    ? `${config.activeBreeds.length} 隻貓同屏`
    : currentBreed.name;

  tray.setToolTip(`NekoCursor 貓咪游標夥伴 — ${catSummary} (${modeLabel}) × ${currentStyle.name}`);

  const menu = Menu.buildFromTemplate([
    {
      label: `🐱 打開控制面板 (${catSummary}・${modeLabel})`,
      click: () => openSettingsWindow()
    },
    { type: 'separator' },
    {
      label: '視覺風格（像素版 / 動畫版）',
      submenu: [
        {
          label: '✨ 動畫版（Q版手繪平滑 60fps）',
          type: 'radio',
          checked: config.renderStyle === 'anime',
          click: () => applyConfigUpdate({ renderStyle: 'anime' })
        },
        {
          label: '👾 像素版（復古精緻 Pixel Art）',
          type: 'radio',
          checked: config.renderStyle === 'pixel',
          click: () => applyConfigUpdate({ renderStyle: 'pixel' })
        }
      ]
    },
    {
      label: '多貓同屏設定',
      submenu: [
        {
          label: '開啟多貓同屏模式',
          type: 'checkbox',
          checked: config.multiCatMode,
          click: (item) => {
            if (item.checked) {
              applyConfigUpdate({ multiCatMode: true, activeBreeds: config.activeBreeds });
            } else {
              applyConfigUpdate({ multiCatMode: false, activeBreeds: [config.breedId] });
            }
          }
        },
        { type: 'separator' },
        {
          label: '⭕ 隊形：圍觀游標',
          type: 'radio',
          checked: config.formation === 'surround',
          click: () => applyConfigUpdate({ formation: 'surround' })
        },
        {
          label: '🚂 隊形：跟屁蟲小火車',
          type: 'radio',
          checked: config.formation === 'train',
          click: () => applyConfigUpdate({ formation: 'train' })
        },
        { type: 'separator' },
        {
          label: '自動搖屁股飛撲',
          type: 'checkbox',
          checked: config.autoPounce,
          click: (item) => applyConfigUpdate({ autoPounce: item.checked })
        },
        {
          label: '多貓有序飛撲（不亂衝隊形）',
          type: 'checkbox',
          enabled: config.autoPounce,
          checked: config.orderlyPounce,
          click: (item) => applyConfigUpdate({ orderlyPounce: item.checked })
        },
        { type: 'separator' },
        {
          label: '🎉 10 隻主子全開派對！',
          click: () => applyConfigUpdate({
            multiCatMode: true,
            activeBreeds: NekoBreeds.BREEDS.map((b) => b.id)
          })
        },
        {
          label: '🐱 回到單貓模式',
          click: () => applyConfigUpdate({
            multiCatMode: false,
            activeBreeds: [config.breedId]
          })
        }
      ]
    },
    {
      label: config.multiCatMode ? '勾選上場貓咪（多選）' : '切換貓咪品種',
      submenu: NekoBreeds.BREEDS.map((b) => (
        config.multiCatMode
          ? {
              label: `${b.name} (${b.enName})`,
              type: 'checkbox',
              checked: config.activeBreeds.includes(b.id),
              click: () => toggleBreedInMultiCat(b.id)
            }
          : {
              label: `${b.name} (${b.enName})`,
              type: 'radio',
              checked: config.breedId === b.id,
              click: () => applyConfigUpdate({ breedId: b.id, activeBreeds: [b.id] })
            }
      ))
    },
    {
      label: '切換游標玩具',
      submenu: NekoCursors.CURSOR_STYLES.map((s) => ({
        label: `${s.name} (${s.enName})`,
        type: 'radio',
        checked: config.cursorStyleId === s.id,
        click: () => applyConfigUpdate({ cursorStyleId: s.id })
      }))
    },
    {
      label: '貓咪大小',
      submenu: [2, 3, 4].map((scale) => ({
        label: `${scale}x (${scale * 24}px)`,
        type: 'radio',
        checked: config.scale === scale,
        click: () => applyConfigUpdate({ scale })
      }))
    },
    { type: 'separator' },
    {
      label: '顯示桌面跟隨小貓',
      type: 'checkbox',
      checked: config.petEnabled,
      click: (item) => applyConfigUpdate({ petEnabled: item.checked })
    },
    {
      label: '啟用游標玩具（Windows 系統游標）',
      type: 'checkbox',
      checked: config.systemCursorEnabled,
      click: (item) => toggleSystemCursor(item.checked)
    },
    {
      label: '安全還原 Windows 預設游標',
      click: () => restoreSystemCursor()
    },
    { type: 'separator' },
    {
      label: '逗逗小貓',
      submenu: [
        { label: '💕 摸摸頭', click: () => sendAction('pet') },
        { label: '⚡ 搖屁股飛撲', click: () => sendAction('pounce') },
        { label: '🧼 舔爪洗臉', click: () => sendAction('groom') },
        { label: '💤 哄睡成貓咪麵包', click: () => sendAction('sleep') }
      ]
    },
    { type: 'separator' },
    {
      label: '結束程式',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(menu);
}

function sendAction(action) {
  if (catSwarm) {
    catSwarm.triggerPlayfulAction(action);
  }
}

async function applyConfigUpdate(partial) {
  const prevBreed = config.breedId;
  const prevStyle = config.cursorStyleId;
  const prevRender = config.renderStyle;
  config = normalizeConfig({ ...config, ...partial });
  saveConfig();
  syncOverlayVisibility();
  broadcastConfig();
  updateTrayMenu();

  if (
    config.systemCursorEnabled &&
    (config.breedId !== prevBreed || config.cursorStyleId !== prevStyle || config.renderStyle !== prevRender)
  ) {
    try {
      await cursorManager.applyCursorTheme(config.breedId, config.cursorStyleId, config.renderStyle);
    } catch (err) {
      console.error('Failed to refresh Windows cursor:', err);
    }
  }
  return config;
}

async function toggleSystemCursor(enable) {
  if (enable) {
    const res = await cursorManager.applyCursorTheme(config.breedId, config.cursorStyleId, config.renderStyle);
    config.systemCursorEnabled = true;
    saveConfig();
    broadcastConfig();
    updateTrayMenu();
    return res;
  } else {
    return restoreSystemCursor();
  }
}

async function restoreSystemCursor() {
  const res = await cursorManager.restoreDefaultCursors();
  config.systemCursorEnabled = false;
  saveConfig();
  broadcastConfig();
  updateTrayMenu();
  return res;
}

function createSingleDisplayOverlay(display) {
  const area = display.workArea;
  const win = new BrowserWindow({
    x: area.x,
    y: area.y,
    width: area.width,
    height: area.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    focusable: false,
    hasShadow: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setIgnoreMouseEvents(true, { forward: true });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  win.loadFile(path.join(__dirname, '../renderer/overlay.html'));
  win.webContents.once('did-finish-load', () => {
    if (win.isDestroyed()) return;
    win.setBounds(area);
    win.webContents.send('neko:config', config);
    if (config.petEnabled) {
      win.showInactive();
    }
  });

  return { win, area, hadContent: false };
}

function syncAllDisplayOverlays() {
  const displays = screen.getAllDisplays();
  const activeIds = new Set(displays.map((d) => d.id));

  for (const [id, entry] of overlays.entries()) {
    if (!activeIds.has(id)) {
      if (entry.win && !entry.win.isDestroyed()) {
        entry.win.destroy();
      }
      overlays.delete(id);
    }
  }

  for (const d of displays) {
    const existing = overlays.get(d.id);
    if (!existing || !existing.win || existing.win.isDestroyed()) {
      overlays.set(d.id, createSingleDisplayOverlay(d));
    } else {
      existing.area = d.workArea;
      existing.win.setBounds(d.workArea);
    }
  }

  const workAreas = displays.map((d) => d.workArea);
  if (!catSwarm) {
    catSwarm = new CatSwarmManager({
      bounds: screen.getPrimaryDisplay().workArea,
      displays: workAreas,
      breedId: config.breedId,
      activeBreeds: config.activeBreeds,
      formation: config.formation,
      sizeVariation: config.sizeVariation,
      autoPounce: config.autoPounce,
      orderlyPounce: config.orderlyPounce,
      cursorStyleId: config.cursorStyleId,
      scale: config.scale,
      speedSetting: config.speedSetting,
      collar: config.collar,
      edgeSitEnabled: config.edgeSitEnabled
    });
  } else {
    catSwarm.setDisplays(workAreas);
  }
}

function startMultiMonitorLoop() {
  lastTickMs = Date.now();
  animTimer = setInterval(() => {
    if (!catSwarm || !config.petEnabled) return;

    const now = Date.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - lastTickMs) / 1000));
    lastTickMs = now;

    const pt = screen.getCursorScreenPoint();
    catSwarm.setTarget(pt.x, pt.y);
    catSwarm.update(dt);

    const allFrames = catSwarm.getRenderFrames();

    for (const entry of overlays.values()) {
      if (!entry.win || entry.win.isDestroyed() || entry.win.webContents.isLoading()) continue;
      const a = entry.area;

      const visibleFrames = allFrames.filter((frame) => {
        const margin = 24 * frame.scale + 48;
        const catInArea =
          frame.x >= a.x - margin &&
          frame.x <= a.x + a.width + margin &&
          frame.y >= a.y - margin &&
          frame.y <= a.y + a.height + margin;
        if (catInArea) return true;
        return frame.particles.some(
          (p) => p.x >= a.x - 40 && p.x <= a.x + a.width + 40 && p.y >= a.y - 40 && p.y <= a.y + a.height + 40
        );
      });

      if (visibleFrames.length > 0) {
        entry.hadContent = true;
        entry.win.webContents.send('neko:frame', {
          visible: true,
          originX: a.x,
          originY: a.y,
          renderStyle: config.renderStyle,
          frames: visibleFrames
        });
      } else if (entry.hadContent) {
        entry.hadContent = false;
        entry.win.webContents.send('neko:frame', { visible: false });
      }
    }
  }, 16);
}

function openSettingsWindow() {
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.show();
    settingsWin.focus();
    return;
  }

  settingsWin = new BrowserWindow({
    width: 980,
    height: 780,
    minWidth: 760,
    minHeight: 620,
    title: 'NekoCursor — 可愛貓咪 Windows 游標夥伴',
    icon: buildBreedTrayIcon(config.breedId),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  settingsWin.loadFile(path.join(__dirname, '../renderer/settings.html'));
  settingsWin.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      settingsWin.hide();
    }
  });
}

function registerIpc() {
  ipcMain.handle('neko:get-config', () => config);
  ipcMain.handle('neko:update-config', (_, partial) => applyConfigUpdate(partial));
  ipcMain.handle('neko:apply-system-cursor', () => toggleSystemCursor(true));
  ipcMain.handle('neko:restore-system-cursor', () => restoreSystemCursor());
  ipcMain.handle('neko:trigger-action', (_, action) => {
    sendAction(action);
    return { ok: true };
  });
  ipcMain.handle('neko:export-pack', async () => {
    const result = await dialog.showOpenDialog(settingsWin, {
      title: '選擇匯出 Windows 游標安裝包的資料夾',
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || !result.filePaths.length) {
      return { ok: false, canceled: true };
    }
    const breed = NekoBreeds.getBreed(config.breedId);
    const folderName = `NekoCursor-${breed.id}-${config.cursorStyleId}-${config.renderStyle}`;
    const outDir = path.join(result.filePaths[0], folderName);
    cursorManager.exportStandalonePack(config.breedId, config.cursorStyleId, outDir, config.renderStyle);
    return {
      ok: true,
      outputDir: outDir,
      message: `已匯出至 ${outDir}`
    };
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    openSettingsWindow();
    if (settingsWin && !settingsWin.isDestroyed()) {
      if (settingsWin.isMinimized()) settingsWin.restore();
      settingsWin.show();
      settingsWin.focus();
    }
  });

  app.whenReady().then(() => {
    loadConfig();
    cursorManager = new WindowsCursorManager(app.getPath('userData'));
    registerIpc();

    tray = new Tray(buildBreedTrayIcon(config.breedId));
    tray.on('double-click', () => openSettingsWindow());
    updateTrayMenu();

    syncAllDisplayOverlays();
    screen.on('display-added', syncAllDisplayOverlays);
    screen.on('display-removed', syncAllDisplayOverlays);
    screen.on('display-metrics-changed', syncAllDisplayOverlays);

    startMultiMonitorLoop();
    openSettingsWindow();

    if (config.systemCursorEnabled) {
      cursorManager.applyCursorTheme(config.breedId, config.cursorStyleId, config.renderStyle).catch((err) => {
        console.error('Failed to restore active cursor theme on startup:', err);
      });
    }

    mouseHook = new WindowsMouseHook();
    mouseHook.on('click', (btn) => {
      if (catSwarm && config.petEnabled) {
        catSwarm.onMouseClick(btn);
      }
    });
    mouseHook.start();
  });

  app.on('before-quit', async (e) => {
    isQuitting = true;
    if (animTimer) clearInterval(animTimer);
    if (mouseHook) mouseHook.stop();

    for (const entry of overlays.values()) {
      if (entry.win && !entry.win.isDestroyed()) {
        entry.win.destroy();
      }
    }
    overlays.clear();

    if (config.systemCursorEnabled && config.restoreOnQuit && cursorManager) {
      e.preventDefault();
      config.systemCursorEnabled = false;
      saveConfig();
      try {
        await cursorManager.restoreDefaultCursors();
      } catch (_) {
        // ignore on exit
      }
      app.exit(0);
    }
  });

  app.on('window-all-closed', () => {
    // Keep running in system tray
  });
}
