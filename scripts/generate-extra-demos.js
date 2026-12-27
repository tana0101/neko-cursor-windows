#!/usr/bin/env node
/**
 * Generates extra README showcase assets using our real live engines & renderers
 * inside headless Chrome, then packs GIFs with Python Pillow:
 *
 * Output:
 *   assets/demos/demo-multi-surround.gif  (⭕ 多貓圍觀游標 — 6 隻主子)
 *   assets/demos/demo-multi-train.gif     (🚂 跟屁蟲小火車 — 6 隻主子排隊追雷射紅點)
 *   assets/demos/demo-style-compare.gif   (✨ 動畫版 vs 👾 像素版 左右同框對比)
 *   assets/demos/cats-roster.png          (🐾 10 隻真實主子全員大合照：動畫＋像素雙版本)
 */
'use strict';

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'demos');
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'neko-extra-demos-'));

fs.mkdirSync(OUT_DIR, { recursive: true });

const RECORDER_HTML = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <style>
    body { margin: 0; background: #fff; }
  </style>
</head>
<body>
  <canvas id="c" width="420" height="250"></canvas>
  <script src="/shared/breeds.js"></script>
  <script src="/shared/pixel-sprites.js"></script>
  <script src="/shared/anime-renderer.js"></script>
  <script src="/shared/particle-renderer.js"></script>
  <script src="/shared/cursor-sprites.js"></script>
  <script src="/shared/cat-engine.js"></script>
  <script>
  (async function () {
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    const FONT_UI = '"Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';

    function setCanvasSize(w, h) {
      canvas.width = w;
      canvas.height = h;
    }

    function drawCursor(styleId, breedId, x, y, scale, mode) {
      const { rgba, hotspot } = window.NekoCursors.renderCursorFrame(styleId, breedId, 'Arrow', 0, mode || 'anime');
      const tmp = document.createElement('canvas');
      tmp.width = 32; tmp.height = 32;
      const tctx = tmp.getContext('2d');
      const img = tctx.createImageData(32, 32);
      img.data.set(rgba);
      tctx.putImageData(img, 0, 0);
      const s = scale || 1.25;
      ctx.save();
      ctx.imageSmoothingEnabled = (mode !== 'pixel');
      ctx.drawImage(tmp, Math.round(x - hotspot.x * s), Math.round(y - hotspot.y * s), Math.round(32 * s), Math.round(32 * s));
      ctx.restore();
    }

    function drawPill(x, y, text, bg, border, fg) {
      ctx.save();
      ctx.font = 'bold 12px ' + FONT_UI;
      const pillW = Math.ceil(ctx.measureText(text).width) + 22;
      ctx.fillStyle = bg || 'rgba(255, 253, 249, 0.95)';
      ctx.strokeStyle = border || '#ebd3ba';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, pillW, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fg || '#5c3d2e';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + 11, y + 12.5);
      ctx.restore();
    }

    function drawBackdrop(W, H, tagText, subText) {
      ctx.fillStyle = '#fff9f0';
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(216, 179, 144, 0.35)';
      for (let gx = 16; gx < W; gx += 20) {
        for (let gy = 16; gy < H - 24; gy += 20) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // Bottom simulated taskbar
      ctx.fillStyle = '#332c38';
      ctx.fillRect(0, H - 22, W, 22);
      ctx.fillStyle = '#e76f51';
      ctx.fillRect(10, H - 15, 8, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '600 11px ' + FONT_UI;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(subText, 25, H - 11);

      if (tagText) {
        drawPill(10, 10, tagText);
      }
    }

    function drawShadow(x, y, scale) {
      const sp = 24 * scale;
      ctx.save();
      ctx.fillStyle = 'rgba(72, 46, 32, 0.16)';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + sp * 0.37), Math.round(sp * 0.34), Math.round(sp * 0.09), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function renderSwarmFrame(frames) {
      // Pass 1: Shadows
      for (const f of frames) {
        drawShadow(f.x, f.rawY !== undefined ? f.rawY : f.y, f.scale);
      }
      // Pass 2: Y-sorted Anime Cats
      for (const f of frames) {
        ctx.imageSmoothingEnabled = true;
        window.NekoAnime.drawAnimeCat(ctx, f);
      }
      // Pass 3: Particles on top
      for (const f of frames) {
        for (const p of (f.particles || [])) {
          window.NekoAnime.drawAnimeParticle(ctx, p, f.scale);
        }
      }
    }

    async function sendFrame(sceneName, frameIdx) {
      const dataUrl = canvas.toDataURL('image/png');
      await fetch('/frame?scene=' + encodeURIComponent(sceneName) + '&idx=' + frameIdx, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: dataUrl
      });
    }

    async function sendStatic(filename) {
      const dataUrl = canvas.toDataURL('image/png');
      await fetch('/static?name=' + encodeURIComponent(filename), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: dataUrl
      });
    }

    // =========================================================================
    // Scene A: ⭕ 多貓圍觀游標 (6 cats: black, tabby, tuxedo_classic, tuxedo_white, tortie, siamese)
    // =========================================================================
    {
      const W = 420, H = 250;
      setCanvasSize(W, H);
      const swarm = new window.NekoEngine.CatSwarmManager({
        bounds: { x: 0, y: 28, width: W, height: H - 52 },
        activeBreeds: ['black', 'tabby', 'tuxedo_classic', 'tuxedo_white', 'tortie', 'siamese'],
        formation: 'surround',
        sizeVariation: true,
        autoPounce: false,
        cursorStyleId: 'teaser',
        scale: 2.35,
        speedSetting: 1.25,
        collar: true,
        edgeSitEnabled: false
      });

      // Pre-warm cats into a clean starting cluster on left-center
      swarm.setTarget(145, 132);
      for (let w = 0; w < 55; w++) swarm.update(0.05);

      const total = 48;
      for (let i = 0; i < total; i++) {
        let curX, curY;
        if (i < 22) {
          const p = i / 21;
          curX = 145 + Math.sin(p * Math.PI * 0.5) * 145;
          curY = 132 - Math.sin(p * Math.PI) * 26;
        } else if (i < 34) {
          // Pause gently at right-center so cats surround and look up
          curX = 290 + Math.sin((i - 22) * 0.5) * 3;
          curY = 132 + Math.cos((i - 22) * 0.6) * 3;
          if (i === 27) swarm.onMouseClick('left');
        } else {
          // Glide smoothly back toward center-left to loop seamlessly!
          const p = (i - 34) / (total - 34);
          curX = 290 - p * 145;
          curY = 132 + Math.sin(p * Math.PI) * 20;
        }

        swarm.setTarget(curX, curY);
        swarm.update(0.062);

        drawBackdrop(W, H, '⭕ 多貓同屏・圍觀游標', '6 隻主子示範（最多可開 10 隻）・防重疊站位＋自然體型差');
        renderSwarmFrame(swarm.getRenderFrames());
        drawCursor('teaser', 'tuxedo_classic', curX, curY, 1.25, 'anime');
        await sendFrame('demo-multi-surround', i);
      }
    }

    // =========================================================================
    // Scene B: 🚂 跟屁蟲小火車 (6 cats trailing leader chasing Laser Dot!)
    // =========================================================================
    {
      const W = 420, H = 250;
      setCanvasSize(W, H);
      const trainBreeds = ['orange', 'tuxedo_classic', 'white_orange', 'siamese', 'tortie', 'silver_shaded'];
      const swarm = new window.NekoEngine.CatSwarmManager({
        bounds: { x: 0, y: 30, width: W, height: H - 54 },
        activeBreeds: trainBreeds,
        formation: 'train',
        sizeVariation: true,
        autoPounce: false,
        cursorStyleId: 'laser',
        scale: 2.25,
        speedSetting: 1.35,
        collar: true,
        edgeSitEnabled: false
      });

      // Arrange neat starting train on the left heading right
      swarm.cats.forEach((entry, idx) => {
        entry.engine.x = 185 - idx * 30;
        entry.engine.y = 148;
        entry.engine.facing = 1;
        entry.engine.vx = 120;
      });
      swarm.setTarget(210, 148);
      for (let w = 0; w < 6; w++) swarm.update(0.04);

      const total = 54;
      for (let i = 0; i < total; i++) {
        // Closed wide loop path so the 6-cat train snakes cleanly in a clear line!
        const ang = (i / total) * Math.PI * 2;
        const curX = 210 + Math.cos(ang - 0.35) * 155;
        const curY = 132 + Math.sin(ang - 0.35) * 62;

        swarm.setTarget(curX, curY);
        swarm.update(0.062);

        drawBackdrop(W, H, '🚂 多貓同屏・跟屁蟲小火車', '雷射紅點游標・隊長帶頭追，後面排隊跟尾巴！');
        renderSwarmFrame(swarm.getRenderFrames());
        drawCursor('laser', 'orange', curX, curY, 1.25, 'anime');
        await sendFrame('demo-multi-train', i);
      }
    }

    // =========================================================================
    // Scene C: ✨ 動畫版 vs 👾 像素版 左右同框對比 (黑面賓士貓)
    // =========================================================================
    {
      const W = 560, H = 220;
      const HALF = W / 2;
      setCanvasSize(W, H);
      const breedId = 'tuxedo_classic';
      const total = 44;
      const particlesL = [];
      const particlesR = [];

      for (let i = 0; i < total; i++) {
        const t = i / 16;
        let state = 'walk';
        let st = t;
        let localX = 76;
        const localY = 132;
        let isBlink = false;
        let curLocalX = 205 + Math.sin(t * 5) * 3;
        let curLocalY = 114 + Math.cos(t * 6) * 4;

        if (i < 16) {
          state = 'walk';
          localX = 68 + (i / 15) * 86;
          st = i / 16;
        } else if (i < 24) {
          state = 'paw';
          localX = 154;
          st = (i - 16) / 16;
          if (i === 17 || i === 21) {
            const p = { type: 'heart', x: localX + 10, y: localY - 38, vx: i === 17 ? -6 : 10, vy: -26, life: 0, maxLife: 0.95 };
            particlesL.push({ ...p });
            particlesR.push({ ...p, x: localX + HALF + 10 });
          }
        } else {
          state = 'sit';
          localX = 154;
          st = (i - 24) / 16;
          isBlink = (i >= 30 && i <= 33) || (i >= 39 && i <= 41);
        }

        // Warm backdrop across full canvas
        drawBackdrop(W, H, null, '一鍵即時切換雙風格：左 ✨ 動畫版（60fps 平滑手繪） ｜ 右 👾 像素版（24×24 Pixel Art）');

        // Subtle cool tint on right half to distinguish panels cleanly
        ctx.save();
        ctx.fillStyle = 'rgba(235, 224, 248, 0.16)';
        ctx.fillRect(HALF, 0, HALF, H - 22);
        ctx.strokeStyle = '#d9bfa5';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(HALF, 8);
        ctx.lineTo(HALF, H - 28);
        ctx.stroke();
        ctx.restore();

        drawPill(10, 10, '✨ 動畫版（60fps 手繪）');
        drawPill(HALF + 10, 10, '👾 像素版（Pixel Art）', 'rgba(248, 244, 255, 0.95)', '#d7c4eb', '#4d3666');

        // --- LEFT: Anime mode ---
        const animeScale = 3.2;
        drawShadow(localX, localY, animeScale);
        ctx.imageSmoothingEnabled = true;
        window.NekoAnime.drawAnimeCat(ctx, {
          breedId,
          state,
          x: localX,
          y: localY,
          rawY: localY,
          targetX: curLocalX,
          targetY: curLocalY,
          flipX: false,
          scale: animeScale,
          collar: true,
          isBlinking: isBlink,
          time: t,
          stateTime: st
        });
        for (const p of particlesL) {
          p.life += 1 / 16; p.x += p.vx / 16; p.y += p.vy / 16;
          if (p.life < p.maxLife) window.NekoAnime.drawAnimeParticle(ctx, p, animeScale);
        }
        drawCursor('teaser', breedId, curLocalX, curLocalY, 1.25, 'anime');

        // --- RIGHT: Pixel mode ---
        const pxScale = 3;
        const rx = HALF + localX;
        const frameIdx = Math.floor(st / (state === 'walk' ? 0.13 : state === 'paw' ? 0.14 : 0.48)) % 4;
        let pose = 'sit_0';
        if (state === 'walk') pose = 'walk_' + (frameIdx % 4);
        else if (state === 'paw') pose = 'paw_' + (frameIdx % 2);
        else pose = isBlink ? 'sit_blink' : ('sit_' + (frameIdx % 2));
        const bounceY = state === 'walk' && frameIdx % 2 === 1 ? -3 : 0;

        drawShadow(rx, localY, pxScale);
        const rgba = window.NekoSprites.renderPoseRGBA(breedId, pose, { collar: true });
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const sp = 24 * pxScale;
        window.NekoSprites.drawSpriteToCanvas(ctx, rgba, Math.round(rx - sp / 2), Math.round(localY + bounceY - sp / 2), pxScale);
        ctx.restore();

        for (const p of particlesR) {
          p.life += 1 / 16; p.x += p.vx / 16; p.y += p.vy / 16;
          if (p.life < p.maxLife) window.NekoParticles.drawParticle(ctx, p, pxScale);
        }
        drawCursor('teaser', breedId, HALF + curLocalX, curLocalY, 1.25, 'pixel');

        await sendFrame('demo-style-compare', i);
      }
    }

    // =========================================================================
    // Static Banner: 🐾 10 隻真實主子全員大合照 (動畫版 + 像素版雙版本對照圖)
    // =========================================================================
    {
      const W = 880, H = 370;
      setCanvasSize(W, H);

      const SHORT_TAGS = {
        orange: '暖橘M字虎斑・金綠眼',
        white_orange: '雪白小肉肚・橘帽橘耳',
        black: '漆黑亮毛・發光黃綠眼',
        tabby: '棕黑虎斑・純白小下巴',
        tuxedo_classic: '倒V黑面罩・白手套',
        tuxedo_white: '純白圓臉・金黃大眼',
        tortie: '黑金碎花毛・花色肉球',
        siamese: '重點色發腮・湛藍水眼',
        silver_shaded: '黑眼線綠眼・黑炭肉球',
        black_persian: '蓬鬆長毛・銀白雲朵尾'
      };

      // Warm cream card background
      ctx.fillStyle = '#fff9f0';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(216, 179, 144, 0.25)';
      for (let gx = 16; gx < W; gx += 22) {
        for (let gy = 16; gy < H; gy += 22) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // Header title
      ctx.fillStyle = '#4a3123';
      ctx.font = 'bold 17px ' + FONT_UI;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('🐾 NekoCursor — 10 隻真實主子全員大合照', 20, 26);

      ctx.fillStyle = '#8b6852';
      ctx.font = '600 12px ' + FONT_UI;
      ctx.textAlign = 'right';
      ctx.fillText('每隻均支援 ✨ 動畫版（左） × 👾 像素版（右）即時切換', W - 20, 26);

      const breeds = window.NekoBreeds.BREEDS;
      const cols = 5;
      const padX = 18;
      const gap = 12;
      const cardW = Math.floor((W - padX * 2 - gap * (cols - 1)) / cols);
      const cardH = 148;
      const startY = 48;

      breeds.forEach((b, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = padX + col * (cardW + gap);
        const y = startY + row * (cardH + gap);

        // Card container
        ctx.save();
        ctx.fillStyle = '#fffdf9';
        ctx.strokeStyle = '#ebd3ba';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 14);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Left: Anime Avatar (72x72)
        const aCanvas = document.createElement('canvas');
        aCanvas.width = 72; aCanvas.height = 72;
        const actx = aCanvas.getContext('2d');
        actx.imageSmoothingEnabled = true;
        window.NekoAnime.drawAvatar(actx, b.id, 72, 72, { collar: true });
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(aCanvas, x + 10, y + 18, 72, 72);
        ctx.restore();

        // Right: Pixel Sprite (24x24 @ 2x = 48x48, razor-sharp!)
        const rgba = window.NekoSprites.renderPoseRGBA(b.id, 'sit_0', { collar: true });
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        window.NekoSprites.drawSpriteToCanvas(ctx, rgba, x + cardW - 60, y + 34, 2);
        ctx.restore();

        // Tiny style micro-labels
        ctx.fillStyle = '#b48a6b';
        ctx.font = '600 10px ' + FONT_UI;
        ctx.textAlign = 'center';
        ctx.fillText('✨ 動畫', x + 46, y + 14);
        ctx.fillText('👾 像素', x + cardW - 36, y + 14);

        // Breed name & complete short tagline
        ctx.fillStyle = '#3d261a';
        ctx.font = 'bold 13px ' + FONT_UI;
        ctx.textAlign = 'center';
        ctx.fillText(b.name, x + cardW / 2, y + 109);

        ctx.fillStyle = '#8b6852';
        ctx.font = '500 10.5px ' + FONT_UI;
        ctx.fillText(SHORT_TAGS[b.id] || b.tagline, x + cardW / 2, y + 129);
      });

      await sendStatic('cats-roster.png');
    }

    await fetch('/done', { method: 'POST' });
  })();
  </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, 'http://127.0.0.1');

  if (req.method === 'GET' && urlObj.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(RECORDER_HTML);
    return;
  }

  if (req.method === 'GET' && urlObj.pathname.startsWith('/shared/')) {
    const filePath = path.join(ROOT, 'src', urlObj.pathname);
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    res.end(fs.readFileSync(filePath));
    return;
  }

  if (req.method === 'POST' && urlObj.pathname === '/frame') {
    const scene = urlObj.searchParams.get('scene');
    const idx = String(urlObj.searchParams.get('idx')).padStart(3, '0');
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const b64 = body.replace(/^data:image\/png;base64,/, '');
      const dir = path.join(TMP_DIR, scene);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `frame-${idx}.png`), Buffer.from(b64, 'base64'));
      res.writeHead(200);
      res.end('ok');
    });
    return;
  }

  if (req.method === 'POST' && urlObj.pathname === '/static') {
    const name = path.basename(urlObj.searchParams.get('name') || 'out.png');
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const b64 = body.replace(/^data:image\/png;base64,/, '');
      const dest = path.join(OUT_DIR, name);
      fs.writeFileSync(dest, Buffer.from(b64, 'base64'));
      console.log(`Saved ${dest} (${Math.round(fs.statSync(dest).size / 1024)} KB)`);
      res.writeHead(200);
      res.end('ok');
    });
    return;
  }

  if (req.method === 'POST' && urlObj.pathname === '/done') {
    res.writeHead(200);
    res.end('done');
    server.close();
    compileGifs();
    return;
  }

  res.writeHead(404);
  res.end('not found');
});

function compileGifs() {
  const py = `
import glob, os, sys
from PIL import Image

tmp_dir = sys.argv[1]
out_dir = sys.argv[2]
scenes = ['demo-multi-surround', 'demo-multi-train', 'demo-style-compare']

for sc in scenes:
    files = sorted(glob.glob(os.path.join(tmp_dir, sc, 'frame-*.png')))
    frames = [Image.open(f).convert('RGBA').convert('P', palette=Image.ADAPTIVE, colors=256) for f in files]
    out_path = os.path.join(out_dir, f'{sc}.gif')
    frames[0].save(
        out_path,
        save_all=True,
        append_images=frames[1:],
        duration=65,
        loop=0,
        optimize=True,
        disposal=2
    )
    print(f'Saved {out_path} ({len(frames)} frames, {os.path.getsize(out_path)//1024} KB)')

# Build a QA contact sheet showing keyframes from all 3 new GIFs
sheet = Image.new('RGB', (840, 470), (255, 255, 255))
im1 = Image.open(os.path.join(tmp_dir, 'demo-multi-surround', 'frame-028.png')).convert('RGB')
im2 = Image.open(os.path.join(tmp_dir, 'demo-multi-train', 'frame-024.png')).convert('RGB')
im3 = Image.open(os.path.join(tmp_dir, 'demo-style-compare', 'frame-020.png')).convert('RGB')
sheet.paste(im1, (0, 0))
sheet.paste(im2, (420, 0))
sheet.paste(im3, (140, 250))
qa_path = '/tmp/neko-extra-qa.png'
sheet.save(qa_path)
print('Saved QA sheet:', qa_path)
`;
  try {
    const out = execFileSync('python3', ['-c', py, TMP_DIR, OUT_DIR], { encoding: 'utf8' });
    console.log(out.trim());
  } finally {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
    process.exit(0);
  }
}

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const chrome = spawn('/usr/bin/google-chrome', [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--window-size=920,460',
    `http://127.0.0.1:${port}/`
  ], { stdio: 'ignore' });

  chrome.on('error', (err) => {
    console.error('Failed to launch Chrome:', err);
    process.exit(1);
  });

  setTimeout(() => {
    try { chrome.kill(); } catch (_) {}
  }, 45000);
});
