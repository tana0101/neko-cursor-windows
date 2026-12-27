/**
 * Electron Main Process for NekoCursor (Windows Cat Cursor + Desktop Pet Companion).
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
let overlayWin = null;
let settingsWin = null;
let tray = null;
let cursorPollTimer = null;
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
    // Ensure saved breedId exists in current 7 breeds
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
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.webContents.send('neko:config', config);
  }
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.webContents.send('neko:config', config);
  }
}

function syncOverlayVisibility() {
  if (!overlayWin || overlayWin.isDestroyed()) return;
  if (config.petEnabled) {
    overlayWin.showInactive();
  } else {
    overlayWin.hide();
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
      label: '套用 Windows 系統游標',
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
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.webContents.send('neko:action', action);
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

function createOverlayWindow() {
  const display = screen.getPrimaryDisplay();
  const area = display.workArea;

  overlayWin = new BrowserWindow({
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
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Ensure click-through across the whole transparent overlay!
  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  overlayWin.loadFile(path.join(__dirname, '../renderer/overlay.html'));
  overlayWin.webContents.once('did-finish-load', () => {
    overlayWin.webContents.send('neko:config', config);
    syncOverlayVisibility();
  });

  // Keep overlay synced if screen resolution or taskbar changes
  screen.on('display-metrics-changed', () => {
    if (!overlayWin || overlayWin.isDestroyed()) return;
    const nextArea = screen.getPrimaryDisplay().workArea;
    overlayWin.setBounds(nextArea);
  });

  // Stream cursor position to overlay at ~60fps
  cursorPollTimer = setInterval(() => {
    if (!overlayWin || overlayWin.isDestroyed() || !config.petEnabled) return;
    const pt = screen.getCursorScreenPoint();
    const bounds = overlayWin.getBounds();
    overlayWin.webContents.send('neko:cursor', {
      x: pt.x - bounds.x,
      y: pt.y - bounds.y
    });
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
    height: 740,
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

app.whenReady().then(() => {
  loadConfig();
  cursorManager = new WindowsCursorManager(app.getPath('userData'));
  registerIpc();

  tray = new Tray(buildBreedTrayIcon(config.breedId));
  tray.on('double-click', () => openSettingsWindow());
  updateTrayMenu();

  createOverlayWindow();
  openSettingsWindow();

  mouseHook = new WindowsMouseHook();
  mouseHook.on('click', (btn) => {
    if (overlayWin && !overlayWin.isDestroyed() && config.petEnabled) {
      overlayWin.webContents.send('neko:click', btn);
    }
  });
  mouseHook.start();
});

app.on('before-quit', async (e) => {
  isQuitting = true;
  if (cursorPollTimer) clearInterval(cursorPollTimer);
  if (mouseHook) mouseHook.stop();

  if (config.systemCursorEnabled && config.restoreOnQuit && cursorManager) {
    e.preventDefault();
    config.systemCursorEnabled = false;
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
