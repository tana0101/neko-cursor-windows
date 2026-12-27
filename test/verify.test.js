'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const NekoBreeds = require('../src/shared/breeds');
const NekoSprites = require('../src/shared/pixel-sprites');
const NekoAnime = require('../src/shared/anime-renderer');
const NekoCursors = require('../src/shared/cursor-sprites');
const { CatCompanionEngine, CatSwarmManager } = require('../src/shared/cat-engine');
const { encodeCUR, encodeANI, encodePNG } = require('../src/main/cursor-binary');
const { WindowsCursorManager, REGISTRY_ROLES } = require('../src/main/windows-cursor');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

function createMockCanvasCtx() {
  const ops = [];
  const noop = (name) => (...args) => ops.push([name, args.length]);
  return {
    ops,
    save: noop('save'),
    restore: noop('restore'),
    translate: noop('translate'),
    rotate: noop('rotate'),
    scale: noop('scale'),
    beginPath: noop('beginPath'),
    closePath: noop('closePath'),
    moveTo: noop('moveTo'),
    lineTo: noop('lineTo'),
    quadraticCurveTo: noop('quadraticCurveTo'),
    bezierCurveTo: noop('bezierCurveTo'),
    arc: noop('arc'),
    arcTo: noop('arcTo'),
    ellipse: noop('ellipse'),
    rect: noop('rect'),
    clearRect: noop('clearRect'),
    fillRect: noop('fillRect'),
    fill: noop('fill'),
    stroke: noop('stroke'),
    clip: noop('clip'),
    setLineDash: noop('setLineDash'),
    fillText: noop('fillText'),
    strokeText: noop('strokeText')
  };
}

console.log('Running NekoCursor verification suite (10 photo cats x Pixel & Anime modes)...\n');

test('1. All 10 photo-matched cat breeds are defined with exact Chinese names', () => {
  const expected = [
    '純橘貓', '白橘貓', '黑貓', '虎斑貓', '黑面賓士貓',
    '白臉賓士貓', '玳瑁貓', '暹羅貓', '銀漸層', '黑波斯貓'
  ];
  assert.strictEqual(NekoBreeds.BREEDS.length, 10);
  assert.deepStrictEqual(NekoBreeds.BREEDS.map((b) => b.name), expected);
});

test('2. Every breed x every pixel pose renders valid, visually distinct 24x24 RGBA sprites', () => {
  const signatures = new Set();
  const countOpaque = (buf) => {
    let n = 0;
    for (let i = 3; i < buf.length; i += 4) if (buf[i] > 0) n++;
    return n;
  };

  for (const breed of NekoBreeds.BREEDS) {
    const sitRgba = NekoSprites.renderPoseRGBA(breed.id, 'sit_0', { collar: false });
    assert.strictEqual(sitRgba.length, 24 * 24 * 4);
    let opaqueCount = 0;
    let hash = 0;
    for (let i = 0; i < sitRgba.length; i += 4) {
      if (sitRgba[i + 3] > 0) {
        opaqueCount++;
        hash = (hash * 31 + sitRgba[i] * 3 + sitRgba[i + 1] * 7 + sitRgba[i + 2] * 13) >>> 0;
      }
    }
    assert.ok(opaqueCount > 120, `${breed.id} sit_0 should have >120 opaque pixels, got ${opaqueCount}`);
    signatures.add(hash);

    for (const pose of NekoSprites.POSE_NAMES) {
      const buf = NekoSprites.renderPoseRGBA(breed.id, pose, { flipX: true, collar: true });
      assert.strictEqual(buf.length, 24 * 24 * 4);
    }
  }
  assert.strictEqual(signatures.size, 10, 'All 10 photo breeds must produce distinct pixel signatures');

  // Verify Black Smoke Persian is visibly fluffier than sleek short-haired Black Cat!
  const persianPx = countOpaque(NekoSprites.renderPoseRGBA('black_persian', 'sit_0'));
  const blackPx = countOpaque(NekoSprites.renderPoseRGBA('black', 'sit_0'));
  assert.ok(persianPx > blackPx, `Expected black_persian (${persianPx}) to be fluffier than black (${blackPx})`);
});

test('3. Anime renderer draws all 10 breeds across all 14 states, avatars, and all 7 particle types cleanly', () => {
  const states = [
    'sit', 'walk', 'run', 'wiggle', 'pounce', 'paw', 'curious',
    'groom', 'scratch', 'yawn', 'sleep', 'wake', 'stretch', 'peek'
  ];
  const particleTypes = ['heart', 'sparkle', 'alert', 'question', 'pawprint', 'dust', 'zzz'];

  for (const breed of NekoBreeds.BREEDS) {
    for (const st of states) {
      const ctx = createMockCanvasCtx();
      NekoAnime.drawAnimeCat(ctx, {
        breedId: breed.id,
        state: st,
        x: 200,
        y: 150,
        rawY: 150,
        targetX: 300,
        targetY: 120,
        flipX: st === 'run',
        scale: 3,
        collar: true,
        isBlinking: st === 'sit',
        time: 1.5,
        stateTime: 0.25
      });
      assert.ok(ctx.ops.length > 25, `Anime draw for ${breed.id}/${st} emitted too few ops (${ctx.ops.length})`);
    }
    const avCtx = createMockCanvasCtx();
    NekoAnime.drawAvatar(avCtx, breed.id, 72, 72, { collar: true });
    assert.ok(avCtx.ops.length > 25);
  }

  for (const pt of particleTypes) {
    const pCtx = createMockCanvasCtx();
    NekoAnime.drawAnimeParticle(pCtx, { type: pt, x: 50, y: 50, life: 0.2, maxLife: 1.0 }, 3);
    assert.ok(pCtx.ops.length > 5, `Anime particle ${pt} emitted too few ops`);
  }
});

test('4. Windows .CUR binary encoder produces spec-compliant 32x32 CUR for both pixel & anime modes', () => {
  const pixelFrame = NekoCursors.renderCursorFrame('paw', 'tortie', 'Arrow', 0, 'pixel');
  const animeFrame = NekoCursors.renderCursorFrame('paw', 'tortie', 'Arrow', 0, 'anime');

  // Verify anime smoothing creates translucent anti-aliased edge pixels
  let pixelSemi = 0, animeSemi = 0;
  for (let i = 3; i < pixelFrame.rgba.length; i += 4) {
    if (pixelFrame.rgba[i] > 0 && pixelFrame.rgba[i] < 255) pixelSemi++;
    if (animeFrame.rgba[i] > 0 && animeFrame.rgba[i] < 255) animeSemi++;
  }
  assert.ok(animeSemi > pixelSemi, `Expected anime cursor anti-aliasing (${animeSemi}) > pixel (${pixelSemi})`);

  const cur = encodeCUR(animeFrame.rgba, 32, 32, animeFrame.hotspot.x, animeFrame.hotspot.y);
  assert.strictEqual(cur.length, 4286);
  assert.strictEqual(cur.readUInt16LE(2), 2);
  assert.strictEqual(cur.readUInt8(6), 32);
  assert.strictEqual(cur.readUInt8(7), 32);
  assert.strictEqual(cur.readUInt16LE(10), animeFrame.hotspot.x);
  assert.strictEqual(cur.readUInt16LE(12), animeFrame.hotspot.y);
});

test('5. Windows .ANI binary encoder produces spec-compliant RIFF ACON animated cursor', () => {
  const frames = [0, 1, 2, 3].map((f) => NekoCursors.renderCursorFrame('teaser', 'white_orange', 'Wait', f, 'anime'));
  const ani = encodeANI(frames, 32, 32, 10);

  assert.strictEqual(ani.toString('ascii', 0, 4), 'RIFF');
  assert.strictEqual(ani.readUInt32LE(4), ani.length - 8);
  assert.strictEqual(ani.toString('ascii', 8, 12), 'ACON');
  assert.strictEqual(ani.readUInt32LE(24), 4);
  assert.strictEqual(ani.readUInt32LE(72), 4286);
});

test('6. Pure Node PNG encoder generates valid Tray icon PNG for both Tuxedo breeds', () => {
  for (const id of ['tuxedo_classic', 'tuxedo_white']) {
    const rgba = NekoSprites.renderPoseRGBA(id, 'sit_0', { collar: true });
    const png = encodePNG(rgba, 24, 24);
    assert.deepStrictEqual(Array.from(png.slice(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.strictEqual(png.readUInt32BE(16), 24);
    assert.strictEqual(png.readUInt32BE(20), 24);
  }
});

test('7. CatCompanionEngine chases cursor, reacts to clicks, naps, wakes, sits on taskbar, and exposes smooth time/target', () => {
  const engine = new CatCompanionEngine({
    bounds: { x: 0, y: 0, width: 1000, height: 600 },
    breedId: 'orange',
    cursorStyleId: 'laser',
    scale: 3
  });

  engine.setTarget(900, 300);
  engine.update(0.05);
  const rs = engine.getRenderState();
  assert.ok(rs.time > 0 && rs.targetX === 900 && rs.targetY === 300);
  assert.ok(engine.state === 'run' || engine.state === 'walk');

  engine.onMouseClick('left');
  assert.strictEqual(engine.state, 'paw');
  assert.ok(engine.particles.some((p) => p.type === 'heart'));

  engine.onMouseClick('right');
  assert.strictEqual(engine.state, 'curious');
  assert.ok(engine.particles.some((p) => p.type === 'question'));

  engine.setTarget(engine.x, engine.y);
  engine.enterState('sit');
  engine.cursorIdleSeconds = 25;
  engine.update(0.05);
  assert.strictEqual(engine.state, 'yawn');
  for (let i = 0; i < 35; i++) engine.update(0.05);
  assert.strictEqual(engine.state, 'sleep');
  for (let i = 0; i < 30; i++) engine.update(0.05);
  assert.ok(engine.particles.some((p) => p.type === 'zzz'));

  engine.setTarget(100, 100);
  assert.strictEqual(engine.state, 'wake');
  assert.ok(engine.particles.some((p) => p.type === 'alert'));

  engine.x = 400;
  engine.y = 570;
  engine.setTarget(400, 570);
  engine.enterState('sit');
  engine.cursorIdleSeconds = 3.0;
  engine.update(0.05);
  assert.strictEqual(engine.state, 'peek');
});

test('8. WindowsCursorManager exports standalone packs cleanly in both pixel and anime modes', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'neko-cursor-test-'));
  try {
    const mgr = new WindowsCursorManager(tmpDir);
    for (const mode of ['pixel', 'anime']) {
      const outDir = path.join(tmpDir, `pack-tuxedo_white-paw-${mode}`);
      mgr.exportStandalonePack('tuxedo_white', 'paw', outDir, mode);
      for (const role of REGISTRY_ROLES) {
        const f = path.join(outDir, `${role.key}.${role.ext}`);
        assert.ok(fs.existsSync(f), `Missing ${f}`);
        assert.ok(fs.statSync(f).size > 4000, `Unexpected tiny cursor file ${f}`);
      }
      assert.ok(fs.existsSync(path.join(outDir, 'Install-Cursor.ps1')));
      assert.ok(fs.existsSync(path.join(outDir, 'Restore-Default.ps1')));
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('9. Multi-monitor CatCompanionEngine crosses seamlessly into secondary monitors (right & negative-X left) and sits on secondary taskbar', () => {
  const displays = [
    { x: -1920, y: 0, width: 1920, height: 1040 }, // Left secondary monitor (negative X)
    { x: 0, y: 0, width: 1920, height: 1040 },     // Primary monitor
    { x: 1920, y: 0, width: 1920, height: 1040 }   // Right secondary monitor
  ];
  const engine = new CatCompanionEngine({
    bounds: displays[1],
    displays,
    breedId: 'silver_shaded',
    cursorStyleId: 'teaser',
    scale: 3
  });

  // Start near right edge of primary monitor, move cursor onto right monitor (x=2400)
  engine.x = 1850;
  engine.y = 500;
  engine.setTarget(2400, 500);
  for (let i = 0; i < 60; i++) engine.update(0.05);
  assert.ok(engine.x > 2050, `Cat should cross into right monitor, got x=${engine.x}`);

  // Now move cursor far left into negative-X monitor (x=-500)
  engine.x = 50;
  engine.y = 500;
  engine.setTarget(-500, 500);
  for (let i = 0; i < 60; i++) engine.update(0.05);
  assert.ok(engine.x < -150, `Cat should cross into negative-X left monitor, got x=${engine.x}`);

  // Taskbar peek works on secondary monitor bottom edge too!
  engine.x = 2400;
  engine.y = 1010;
  engine.setTarget(2400, 1010);
  engine.enterState('sit');
  engine.cursorIdleSeconds = 3.0;
  engine.update(0.05);
  assert.strictEqual(engine.state, 'peek', 'Cat should peek on secondary monitor taskbar');
});

test('10. CatSwarmManager supports 10-cat party with Surround & Train formations, separation avoidance, size variation, and Y-sorting', () => {
  const allIds = NekoBreeds.BREEDS.map((b) => b.id);
  const swarm = new CatSwarmManager({
    bounds: { x: 0, y: 0, width: 1280, height: 720 },
    activeBreeds: allIds,
    formation: 'surround',
    sizeVariation: true,
    scale: 3
  });

  assert.strictEqual(swarm.cats.length, 10);

  // Natural size variation produces distinct scales across breeds
  const uniqueScales = new Set(swarm.cats.map((c) => c.engine.scale));
  assert.ok(uniqueScales.size >= 5, `Expected natural size variation across breeds, got ${uniqueScales.size} scales`);

  // Run Surround formation -> cats settle around cursor without stacking on exact same point
  swarm.setTarget(640, 360);
  for (let i = 0; i < 120; i++) swarm.update(0.05);

  const frames = swarm.getRenderFrames();
  assert.strictEqual(frames.length, 10);

  // Verify Y-sorting (back-to-front)
  for (let i = 1; i < frames.length; i++) {
    assert.ok(frames[i].rawY >= frames[i - 1].rawY, 'Frames must be Y-sorted ascending');
  }

  // Verify pairwise separation keeps cats clearly spread out (no exact stacking)
  let minPairDist = Infinity;
  for (let i = 0; i < frames.length; i++) {
    for (let j = i + 1; j < frames.length; j++) {
      const d = Math.hypot(frames[i].x - frames[j].x, frames[i].y - frames[j].y);
      if (d < minPairDist) minPairDist = d;
    }
  }
  assert.ok(minPairDist > 30, `Cats should stay separated, min pair dist was ${minPairDist.toFixed(1)}`);

  // Switch to Train formation & move cursor right -> cats line up trailing leader!
  swarm.setConfig({ formation: 'train', sizeVariation: false });
  assert.ok(swarm.cats.every((c) => c.engine.scale === 3), 'Disabling sizeVariation resets all scales to baseScale');
  swarm.setTarget(1100, 360);
  for (let i = 0; i < 80; i++) swarm.update(0.05);
  assert.ok(swarm.cats[0].engine.x > 900, 'Train leader should reach near cursor');
  assert.ok(swarm.cats[1].engine.x > 640, 'Second cat in train should follow leader');
});

test('11. Train mode wakes all sleeping cats in a rapid micro-ripple, and autoPounce / orderlyPounce toggles work cleanly', () => {
  const allIds = NekoBreeds.BREEDS.map((b) => b.id);
  const swarm = new CatSwarmManager({
    bounds: { x: 0, y: 0, width: 1280, height: 720 },
    activeBreeds: allIds,
    formation: 'train',
    autoPounce: true,
    orderlyPounce: true,
    scale: 3
  });

  // Put all 10 cats to sleep in train mode
  swarm.triggerPlayfulAction('sleep');
  assert.ok(swarm.cats.every((c) => c.engine.state === 'sleep'), 'All 10 cats should be sleeping');

  // Nudge real mouse cursor once -> all 10 cats wake within ~0.35s instead of slow domino chain!
  swarm.setTarget(swarm.cursorX + 40, swarm.cursorY + 10);
  for (let i = 0; i < 8; i++) swarm.update(0.05); // 0.40s total
  const stillSleeping = swarm.cats.filter((c) => c.engine.state === 'sleep').length;
  assert.strictEqual(stillSleeping, 0, `Expected 0 cats still sleeping in train mode after 0.4s, got ${stillSleeping}`);

  // Verify autoPounce: false prevents automatic wiggle/pounce even if Math.random() always returns 0
  const origRandom = Math.random;
  try {
    Math.random = () => 0;

    swarm.setConfig({ autoPounce: false, formation: 'surround' });
    for (const c of swarm.cats) {
      c.engine.x = 200;
      c.engine.y = 300;
      c.engine.enterState('walk');
      c.engine.stateTime = 1.0;
      c.engine.pounceCooldown = 0;
    }
    swarm.setTarget(295, 300);
    for (let i = 0; i < 15; i++) swarm.update(0.05);
    assert.ok(
      swarm.cats.every((c) => c.engine.state !== 'wiggle' && c.engine.state !== 'pounce'),
      'No cat should auto-pounce when autoPounce is false'
    );

    // Manual pounce trigger still works even when autoPounce is false!
    swarm.triggerPlayfulAction('pounce');
    assert.ok(swarm.cats.every((c) => c.engine.state === 'wiggle'), 'Manual pounce action should still work');

    // Orderly pounce in train mode: only leader (#0) is permitted to auto-pounce
    swarm.setConfig({ autoPounce: true, orderlyPounce: true, formation: 'train' });
    swarm.update(0.05);
    assert.strictEqual(swarm.cats[0].engine.canAutoPounce, true, 'Train leader should be allowed to auto-pounce');
    assert.ok(
      swarm.cats.slice(1).every((c) => c.engine.canAutoPounce === false),
      'Train followers must not auto-pounce when orderlyPounce is true'
    );

    // Orderly pounce in surround mode: at most 1 cat enters wiggle/pounce at a time
    swarm.setConfig({ autoPounce: true, orderlyPounce: true, formation: 'surround' });
    swarm.swarmPounceCooldown = 0;
    swarm.setTarget(640, 360);
    for (const c of swarm.cats) {
      c.engine.enterState('walk');
      c.engine.stateTime = 1.0;
      c.engine.pounceCooldown = 0;
      c.engine.x = 640;
      c.engine.y = 360;
    }
    swarm.update(0.05);
    const orderlyPouncers = swarm.cats.filter(
      (c) => c.engine.state === 'wiggle' || c.engine.state === 'pounce'
    ).length;
    assert.ok(orderlyPouncers <= 1, `Orderly surround should allow at most 1 pouncing cat, got ${orderlyPouncers}`);

    // Free-for-all mode (orderlyPounce: false): multiple cats can auto-pounce freely
    swarm.setConfig({ autoPounce: true, orderlyPounce: false, formation: 'surround' });
    for (const c of swarm.cats) {
      c.engine.enterState('walk');
      c.engine.stateTime = 1.0;
      c.engine.pounceCooldown = 0;
      c.engine.x = 640;
      c.engine.y = 360;
      c.pendingX = 640 + 85;
      c.pendingY = 360;
    }
    swarm.update(0.05);
    const freePouncers = swarm.cats.filter(
      (c) => c.engine.state === 'wiggle' || c.engine.state === 'pounce'
    ).length;
    assert.ok(freePouncers > 1, `Free party mode should allow multiple cats to pounce, got ${freePouncers}`);
  } finally {
    Math.random = origRandom;
  }
});

if (!process.exitCode) {
  console.log(`\nAll ${passed} verification tests passed!`);
}
