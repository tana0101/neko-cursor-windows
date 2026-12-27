#!/usr/bin/env node
/**
 * Renders 4 genuine live-engine animated GIFs for README.md using our real
 * anime-renderer.js, cursor-sprites.js, and breeds.js inside headless Chrome,
 * then packs frames with Python Pillow into crisp, optimized looping GIFs!
 *
 * Output:
 *   assets/demos/demo-pet.gif     (摸摸頭 — 白橘貓)
 *   assets/demos/demo-pounce.gif  (搖屁股飛撲 — 純橘貓)
 *   assets/demos/demo-groom.gif   (舔爪洗臉 — 銀漸層)
 *   assets/demos/demo-sleep.gif   (貓咪麵包睡覺 — 黑波斯貓)
 */
'use strict';

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'demos');
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'neko-gif-frames-'));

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
  <canvas id="c" width="360" height="220"></canvas>
  <script src="/shared/breeds.js"></script>
  <script src="/shared/pixel-sprites.js"></script>
  <script src="/shared/anime-renderer.js"></script>
  <script src="/shared/cursor-sprites.js"></script>
  <script>
  (async function () {
    const W = 360, H = 220;
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');

    function drawCursor(styleId, breedId, x, y, scale) {
      const { rgba, hotspot } = window.NekoCursors.renderCursorFrame(styleId, breedId, 'Arrow', 0, 'anime');
      const tmp = document.createElement('canvas');
      tmp.width = 32; tmp.height = 32;
      const tctx = tmp.getContext('2d');
      const img = tctx.createImageData(32, 32);
      img.data.set(rgba);
      tctx.putImageData(img, 0, 0);
      const s = scale || 1.25;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(tmp, Math.round(x - hotspot.x * s), Math.round(y - hotspot.y * s), Math.round(32 * s), Math.round(32 * s));
      ctx.restore();
    }

    function drawBackdrop(tagText, subText) {
      // Warm cozy desktop card backdrop
      ctx.fillStyle = '#fff9f0';
      ctx.fillRect(0, 0, W, H);

      // Soft pastel dot grid
      ctx.fillStyle = 'rgba(216, 179, 144, 0.35)';
      for (let gx = 16; gx < W; gx += 20) {
        for (let gy = 16; gy < H - 24; gy += 20) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // Simulated subtle bottom taskbar
      ctx.fillStyle = '#332c38';
      ctx.fillRect(0, H - 22, W, 22);
      ctx.fillStyle = '#e76f51';
      ctx.fillRect(10, H - 15, 8, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '600 11px "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(subText, 25, H - 11);

      // Top-left cute breed & mode pill (auto-sized to text!)
      ctx.save();
      ctx.font = 'bold 12px "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';
      const pillW = Math.ceil(ctx.measureText(tagText).width) + 22;
      ctx.fillStyle = 'rgba(255, 253, 249, 0.94)';
      ctx.strokeStyle = '#ebd3ba';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(10, 10, pillW, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5c3d2e';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, 21, 22.5);
      ctx.restore();
    }

    function drawShadow(x, y, scale) {
      const sp = 24 * scale;
      ctx.save();
      ctx.fillStyle = 'rgba(72, 46, 32, 0.16)';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + sp * 0.37), Math.round(sp * 0.35), Math.round(sp * 0.095), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    async function sendFrame(sceneName, frameIdx) {
      const dataUrl = canvas.toDataURL('image/png');
      await fetch('/frame?scene=' + encodeURIComponent(sceneName) + '&idx=' + frameIdx, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: dataUrl
      });
    }

    // =========================================================================
    // Scene 1: 摸摸頭 (Petting — 白橘貓 + 貓咪肉球游標 + 愛心連發)
    // =========================================================================
    {
      const total = 36;
      const scale = 3.5;
      const particles = [];
      for (let i = 0; i < total; i++) {
        const t = i / 16;
        const cx = 180, cy = 132;
        // Cursor gently strokes back and forth above cat's head!
        const curX = 180 + Math.sin(t * Math.PI * 1.6) * 28;
        const curY = 72 + Math.cos(t * Math.PI * 3.2) * 5;

        if (i === 4 || i === 12 || i === 20 || i === 28) {
          particles.push({ type: 'heart', x: cx + (i % 8 === 4 ? -22 : 22), y: cy - 38, vx: (i % 8 === 4 ? -8 : 8), vy: -28, life: 0, maxLife: 1.0 });
        }
        if (i === 8 || i === 24) {
          particles.push({ type: 'sparkle', x: cx + 2, y: cy - 48, vx: 0, vy: -20, life: 0, maxLife: 0.85 });
        }

        const isPaw = (i >= 14 && i <= 21);
        const isBlink = (i >= 5 && i <= 12) || (i >= 24 && i <= 32);

        drawBackdrop('白橘貓・摸摸頭', 'NekoCursor — 動畫版');
        drawShadow(cx, cy, scale);
        window.NekoAnime.drawAnimeCat(ctx, {
          breedId: 'white_orange',
          state: isPaw ? 'paw' : 'sit',
          x: cx, y: cy, rawY: cy,
          targetX: curX, targetY: curY,
          flipX: false, scale, collar: true,
          isBlinking: isBlink, time: t, stateTime: isPaw ? (i - 14) / 16 : t
        });

        for (const p of particles) {
          p.life += 1 / 16;
          p.x += p.vx / 16;
          p.y += p.vy / 16;
          if (p.life < p.maxLife) window.NekoAnime.drawAnimeParticle(ctx, p, scale);
        }
        drawCursor('paw', 'white_orange', curX, curY, 1.3);
        await sendFrame('demo-pet', i);
      }
    }

    // =========================================================================
    // Scene 2: 搖屁股飛撲 (Butt-Wiggle Pounce — 純橘貓追羽毛逗貓棒!)
    // =========================================================================
    {
      const total = 44;
      const scale = 3.3;
      const particles = [];
      let catX = 92;
      const catY = 136;
      for (let i = 0; i < total; i++) {
        const t = i / 16;
        const curX = 278 + Math.sin(t * 6) * 4;
        const curY = 122 + Math.cos(t * 8) * 6;
        let state = 'walk';
        let st = t;

        if (i < 10) {
          state = 'walk';
          catX = 82 + i * 3.5;
          st = i / 16;
        } else if (i < 24) {
          state = 'wiggle';
          catX = 117;
          st = (i - 10) / 16;
        } else if (i < 34) {
          state = 'pounce';
          const prog = (i - 24) / 9;
          catX = 117 + Math.sin(prog * Math.PI * 0.5) * 126;
          st = (i - 24) / 16;
          if (i === 24) {
            particles.push({ type: 'dust', x: 100, y: 158, vx: -28, vy: -12, life: 0, maxLife: 0.55 });
            particles.push({ type: 'dust', x: 108, y: 162, vx: -18, vy: -16, life: 0, maxLife: 0.5 });
          }
          if (i === 32) {
            particles.push({ type: 'sparkle', x: 268, y: 102, vx: 12, vy: -24, life: 0, maxLife: 0.85 });
            particles.push({ type: 'heart', x: 248, y: 88, vx: -6, vy: -26, life: 0, maxLife: 0.9 });
          }
        } else {
          state = 'sit';
          catX = 243;
          st = (i - 34) / 16;
        }

        drawBackdrop('純橘貓・搖屁股飛撲', 'NekoCursor — 羽毛逗貓棒');
        drawShadow(catX, catY, scale);
        window.NekoAnime.drawAnimeCat(ctx, {
          breedId: 'orange',
          state, x: catX, y: catY, rawY: catY,
          targetX: curX, targetY: curY,
          flipX: false, scale, collar: true,
          isBlinking: false, time: t, stateTime: st
        });

        for (const p of particles) {
          p.life += 1 / 16;
          p.x += p.vx / 16;
          p.y += p.vy / 16;
          if (p.life < p.maxLife) window.NekoAnime.drawAnimeParticle(ctx, p, scale);
        }
        drawCursor('teaser', 'orange', curX, curY, 1.35);
        await sendFrame('demo-pounce', i);
      }
    }

    // =========================================================================
    // Scene 3: 舔爪洗臉 (Grooming — 銀漸層 + 小魚乾游標)
    // =========================================================================
    {
      const total = 36;
      const scale = 3.5;
      const particles = [];
      const cx = 172, cy = 132;
      const curX = 266, curY = 148;
      for (let i = 0; i < total; i++) {
        const t = i / 16;
        const isGroom = i >= 5 && i <= 31;
        if (i === 10 || i === 22) {
          particles.push({ type: 'sparkle', x: cx + 28, y: cy - 30, vx: 10, vy: -20, life: 0, maxLife: 0.85 });
        }
        drawBackdrop('銀漸層・舔爪洗臉', 'NekoCursor — 小魚乾游標');
        drawShadow(cx, cy, scale);
        window.NekoAnime.drawAnimeCat(ctx, {
          breedId: 'silver_shaded',
          state: isGroom ? 'groom' : 'sit',
          x: cx, y: cy, rawY: cy,
          targetX: curX, targetY: curY,
          flipX: false, scale, collar: true,
          isBlinking: i === 2 || i === 33,
          time: t, stateTime: isGroom ? (i - 5) / 16 : t
        });
        for (const p of particles) {
          p.life += 1 / 16;
          p.x += p.vx / 16;
          p.y += p.vy / 16;
          if (p.life < p.maxLife) window.NekoAnime.drawAnimeParticle(ctx, p, scale);
        }
        drawCursor('fish', 'silver_shaded', curX, curY, 1.35);
        await sendFrame('demo-groom', i);
      }
    }

    // =========================================================================
    // Scene 4: 貓咪麵包睡覺 (Yawn -> Cat Loaf Sleep — 黑波斯貓 + 毛線球)
    // =========================================================================
    {
      const total = 44;
      const scale = 3.4;
      const particles = [];
      const cx = 176, cy = 134;
      const curX = 278, curY = 152;
      for (let i = 0; i < total; i++) {
        const t = i / 16;
        const state = i < 12 ? 'yawn' : 'sleep';
        if (i === 15 || i === 27 || i === 38) {
          particles.push({ type: 'zzz', x: cx - 8, y: cy - 12, vx: 14, vy: -22, life: 0, maxLife: 1.45 });
        }

        drawBackdrop('黑波斯貓・貓咪麵包睡覺', 'NekoCursor — 毛線球游標');
        drawShadow(cx, cy + (state === 'sleep' ? 8 : 0), scale);
        window.NekoAnime.drawAnimeCat(ctx, {
          breedId: 'black_persian',
          state, x: cx, y: cy, rawY: cy,
          targetX: curX, targetY: curY,
          flipX: false, scale, collar: true,
          isBlinking: false, time: t, stateTime: state === 'yawn' ? i / 16 : (i - 12) / 16
        });
        for (const p of particles) {
          p.life += 1 / 16;
          p.x += p.vx / 16 + Math.sin(p.life * 4) * 0.6;
          p.y += p.vy / 16;
          if (p.life < p.maxLife) window.NekoAnime.drawAnimeParticle(ctx, p, scale);
        }
        drawCursor('yarn', 'black_persian', curX, curY, 1.3);
        await sendFrame('demo-sleep', i);
      }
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
scenes = ['demo-pet', 'demo-pounce', 'demo-groom', 'demo-sleep']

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

# Also save a 2x2 contact sheet PNG of mid-action keyframes for visual QA!
sheet = Image.new('RGB', (720, 440), (255, 255, 255))
picks = [('demo-pet', 18), ('demo-pounce', 20), ('demo-groom', 16), ('demo-sleep', 28)]
coords = [(0, 0), (360, 0), (0, 220), (360, 220)]
for (sc, idx), (ox, oy) in zip(picks, coords):
    im = Image.open(os.path.join(tmp_dir, sc, f'frame-{idx:03d}.png')).convert('RGB')
    sheet.paste(im, (ox, oy))
sheet.save(os.path.join(tmp_dir, 'contact-sheet.png'))
print('Contact sheet:', os.path.join(tmp_dir, 'contact-sheet.png'))
`;
  try {
    const out = execFileSync('python3', ['-c', py, TMP_DIR, OUT_DIR], { encoding: 'utf8' });
    console.log(out.trim());
    // Copy contact sheet temporarily so we can inspect it, or print path
    fs.copyFileSync(path.join(TMP_DIR, 'contact-sheet.png'), '/tmp/neko-demo-contact-sheet.png');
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
    '--window-size=400,300',
    `http://127.0.0.1:${port}/`
  ], { stdio: 'ignore' });

  chrome.on('error', (err) => {
    console.error('Failed to launch Chrome:', err);
    process.exit(1);
  });

  setTimeout(() => {
    try { chrome.kill(); } catch (_) {}
  }, 30000);
});
