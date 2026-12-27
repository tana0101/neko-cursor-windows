/**
 * Electron Main Process for NekoCursor (Windows Cat Cursor + Multi-Monitor Desktop Pet Companion).
 * Runs one authoritative CatCompanionEngine in main and synchronizes per-display transparent
 * click-through overlays so the cat roams seamlessly across all connected monitors with native DPI!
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
const { CatCompanionEngine } = require('../shared/cat-engine');
const { encodePNG } = require('./cursor-binary');
const { WindowsCursorManager } = require('./windows-cursor');
const { WindowsMouseHook } = require('./win-mouse-hook');

const DEFAULT_CONFIG = {
  breedId: 'white_orange',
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
let catEngine = null;
let settingsWin = null;
let tray = null;
let animTimer = null;
let lastTickMs = Date.now();
let cursorManager = null;
let mouseHook = null;
let isQuitting = false;

function getConfigPath() {
  return path.join(app.getPath('userData'), 'config.json');
}

function loadConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf8');
    const parsed = JSON.parse(raw);
    config = { ...DEFAULT_CONFIG, ...parsed };
    config.breedId = NekoBreeds.getBreed(config.breedId).id;
  } catch (_) {
    config = { ...DEFAULT_CONFIG };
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
  if (catEngine) catEngine.setConfig(config);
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

function updateTrayMenu() {
  if (!tray) return;
  tray.setImage(buildBreedTrayIcon(config.breedId));
  const currentBreed = NekoBreeds.getBreed(config.breedId);
  const currentStyle = NekoCursors.getCursorStyle(config.cursorStyleId);
  const modeLabel = config.renderStyle === 'anime' ? '動畫版' : '像素版';
  tray.setToolTip(`NekoCursor 貓咪游標夥伴 — ${currentBreed.name} (${modeLabel}) × ${currentStyle.name}`);

  const menu = Menu.buildFromTemplate([
    {
      label: `🐱 打開控制面板 (${currentBreed.name}・${modeLabel})`,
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
      label: '切換貓咪品種',
      submenu: NekoBreeds.BREEDS.map((b) => ({
        label: `${b.name} (${b.enName})`,
        type: 'radio',
        checked: config.breedId === b.id,
        click: () => applyConfigUpdate({ breedId: b.id })
      }))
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
  if (catEngine) {
    catEngine.triggerPlayfulAction(action);
  }
}

async function applyConfigUpdate(partial) {
  const prevBreed = config.breedId;
  const prevStyle = config.cursorStyleId;
  const prevRender = config.renderStyle;
  config = { ...config, ...partial };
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

  // Ensure click-through across the whole transparent overlay!
  win.setIgnoreMouseEvents(true, { forward: true });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  win.loadFile(path.join(__dirname, '../renderer/overlay.html'));
  win.webContents.once('did-finish-load', () => {
    if (win.isDestroyed()) return;
    // Re-apply bounds after load to ensure exact mixed-DPI placement on secondary Windows monitors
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

  // Remove overlays for disconnected monitors
  for (const [id, entry] of overlays.entries()) {
    if (!activeIds.has(id)) {
      if (entry.win && !entry.win.isDestroyed()) {
        entry.win.destroy();
      }
      overlays.delete(id);
    }
  }

  // Create or update overlays for every active monitor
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
  if (!catEngine) {
    catEngine = new CatCompanionEngine({
      bounds: screen.getPrimaryDisplay().workArea,
      displays: workAreas,
      breedId: config.breedId,
      cursorStyleId: config.cursorStyleId,
      scale: config.scale,
      speedSetting: config.speedSetting,
      collar: config.collar,
      edgeSitEnabled: config.edgeSitEnabled
    });
  } else {
    catEngine.setDisplays(workAreas);
  }
}

function startMultiMonitorLoop() {
  lastTickMs = Date.now();
  animTimer = setInterval(() => {
    if (!catEngine || !config.petEnabled) return;

    const now = Date.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - lastTickMs) / 1000));
    lastTickMs = now;

    const pt = screen.getCursorScreenPoint();
    catEngine.setTarget(pt.x, pt.y);
    catEngine.update(dt);

    const frame = catEngine.getRenderState();
    const margin = 24 * frame.scale + 48;

    for (const entry of overlays.values()) {
      if (!entry.win || entry.win.isDestroyed() || entry.win.webContents.isLoading()) continue;
      const a = entry.area;

      const catInArea =
        frame.x >= a.x - margin &&
        frame.x <= a.x + a.width + margin &&
        frame.y >= a.y - margin &&
        frame.y <= a.y + a.height + margin;

      const anyParticleInArea = frame.particles.some(
        (p) => p.x >= a.x - 40 && p.x <= a.x + a.width + 40 && p.y >= a.y - 40 && p.y <= a.y + a.height + 40
      );

      if (catInArea || anyParticleInArea) {
        entry.hadContent = true;
        entry.win.webContents.send('neko:frame', {
          visible: true,
          originX: a.x,
          originY: a.y,
          renderStyle: config.renderStyle,
          frame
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
    width: 960,
    height: 760,
    minWidth: 760,
    minHeight: 600,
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
      if (catEngine && config.petEnabled) {
        catEngine.onMouseClick(btn);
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
