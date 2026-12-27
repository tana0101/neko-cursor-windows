/**
 * Cat Companion Physics & Rich Behavior State Machine.
 * Handles chasing, speed tiers, butt-wiggle pouncing, click/wheel reactions,
 * progressive idle (sit -> blink -> groom/scratch -> yawn -> loaf sleep -> startled wake + stretch),
 * taskbar edge sitting, and cute pixel particles.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./breeds'), require('./cursor-sprites'));
  } else {
    root.NekoEngine = factory(root.NekoBreeds, root.NekoCursors);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (NekoBreeds, NekoCursors) {
  'use strict';

  class CatCompanionEngine {
    constructor(options) {
      const opts = options || {};
      this.bounds = opts.bounds || { x: 0, y: 0, width: 1280, height: 720 };
      this.displays = Array.isArray(opts.displays) && opts.displays.length
        ? opts.displays.slice()
        : [this.bounds];
      this.breedId = opts.breedId || 'white_orange';
      this.cursorStyleId = opts.cursorStyleId || 'teaser';
      this.scale = opts.scale || 3; // 24 * 3 = 72px default
      this.speedSetting = opts.speedSetting || 1.0;
      this.collar = Boolean(opts.collar);
      this.edgeSitEnabled = opts.edgeSitEnabled !== false;
      this.autoPounce = opts.autoPounce !== false;
      this.canAutoPounce = true;

      this.x = this.bounds.x + this.bounds.width * 0.5;
      this.y = this.bounds.y + this.bounds.height * 0.5;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1; // 1 = right, -1 = left

      this.targetX = this.x + 80;
      this.targetY = this.y;
      this.lastTargetX = this.targetX;
      this.lastTargetY = this.targetY;
      this.cursorIdleSeconds = 0;
      this.totalTime = 0;

      // State machine:
      // 'sit', 'walk', 'run', 'wiggle', 'pounce', 'paw', 'curious',
      // 'groom', 'scratch', 'yawn', 'sleep', 'wake', 'stretch', 'peek'
      this.state = 'sit';
      this.stateTime = 0;
      this.animTimer = 0;
      this.frameIndex = 0;
      this.blinkTimer = 2.4;
      this.isBlinking = false;
      this.pounceCooldown = 0;
      this.dustTimer = 0;
      this.zzzTimer = 0;
      this.pounceTargetX = this.x;
      this.pounceTargetY = this.y;

      this.particles = [];
    }

    setBounds(bounds) {
      this.bounds = bounds;
      this.displays = [bounds];
      this.clampPosition();
    }

    setDisplays(displays) {
      if (!Array.isArray(displays) || !displays.length) return;
      this.displays = displays.map((d) => ({ x: d.x, y: d.y, width: d.width, height: d.height }));
      this.bounds = this.displays[0];
      this.clampPosition();
    }

    isPointInAnyDisplay(px, py) {
      for (const d of this.displays) {
        if (px >= d.x && px <= d.x + d.width && py >= d.y && py <= d.y + d.height) {
          return true;
        }
      }
      return false;
    }

    getCurrentDisplay(px, py) {
      const x = px !== undefined ? px : this.x;
      const y = py !== undefined ? py : this.y;
      for (const d of this.displays) {
        if (x >= d.x && x <= d.x + d.width && y >= d.y && y <= d.y + d.height) {
          return d;
        }
      }
      // Return nearest display rect
      let best = this.displays[0];
      let bestDist = Infinity;
      for (const d of this.displays) {
        const cx = Math.max(d.x, Math.min(d.x + d.width, x));
        const cy = Math.max(d.y, Math.min(d.y + d.height, y));
        const dist = Math.hypot(x - cx, y - cy);
        if (dist < bestDist) {
          bestDist = dist;
          best = d;
        }
      }
      return best;
    }

    clampPosition() {
      const half = this.getSpritePixelSize() * 0.45;
      const d = this.getCurrentDisplay(this.x, this.y);
      const probe = half + 6;

      // Only clamp against outer edges — allow seamless crossing over seams shared with another monitor!
      if (!this.isPointInAnyDisplay(d.x - probe, this.y)) {
        this.x = Math.max(d.x + half, this.x);
      }
      if (!this.isPointInAnyDisplay(d.x + d.width + probe, this.y)) {
        this.x = Math.min(d.x + d.width - half, this.x);
      }
      if (!this.isPointInAnyDisplay(this.x, d.y - probe)) {
        this.y = Math.max(d.y + half, this.y);
      }
      if (!this.isPointInAnyDisplay(this.x, d.y + d.height + probe)) {
        this.y = Math.min(d.y + d.height - half, this.y);
      }
    }

    setConfig(cfg) {
      if (!cfg) return;
      if (cfg.breedId && cfg.breedId !== this.breedId) {
        this.breedId = cfg.breedId;
        this.spawnParticle('heart', this.x, this.y - this.getSpritePixelSize() * 0.45);
        this.spawnParticle('sparkle', this.x + 14, this.y - this.getSpritePixelSize() * 0.3);
      }
      if (cfg.cursorStyleId) this.cursorStyleId = cfg.cursorStyleId;
      if (typeof cfg.scale === 'number') this.scale = cfg.scale;
      if (typeof cfg.speedSetting === 'number') this.speedSetting = cfg.speedSetting;
      if (typeof cfg.collar === 'boolean') this.collar = cfg.collar;
      if (typeof cfg.edgeSitEnabled === 'boolean') this.edgeSitEnabled = cfg.edgeSitEnabled;
      if (typeof cfg.autoPounce === 'boolean') this.autoPounce = cfg.autoPounce;
    }

    getSpritePixelSize() {
      return 24 * this.scale;
    }

    getBreed() {
      return NekoBreeds.getBreed(this.breedId);
    }

    getCursorStyle() {
      return NekoCursors.getCursorStyle(this.cursorStyleId);
    }

    wakeFromSleep() {
      this.cursorIdleSeconds = 0;
      if (this.state === 'sleep' || this.state === 'yawn') {
        this.enterState('wake');
        this.spawnParticle('alert', this.x, this.y - this.getSpritePixelSize() * 0.52);
        return true;
      }
      return false;
    }

    setTarget(x, y) {
      const moved = Math.hypot(x - this.lastTargetX, y - this.lastTargetY);
      this.targetX = x;
      this.targetY = y;
      if (moved > 3) {
        this.lastTargetX = x;
        this.lastTargetY = y;
        this.wakeFromSleep();
      }
    }

    onMouseClick(button) {
      this.cursorIdleSeconds = 0;
      const topY = this.y - this.getSpritePixelSize() * 0.48;

      if (button === 'right') {
        this.enterState('curious');
        this.spawnParticle('question', this.x + this.facing * 8, topY);
        return;
      }

      if (button === 'wheel') {
        this.enterState('paw');
        this.spawnParticle('sparkle', this.x + this.facing * 18, this.y - 6);
        return;
      }

      // Left click: cute paw swipe + hearts/paw prints!
      if (this.targetX < this.x) this.facing = -1;
      else this.facing = 1;

      this.enterState('paw');
      this.spawnParticle('heart', this.x + this.facing * 10, topY);
      this.spawnParticle('pawprint', this.targetX, this.targetY);
    }

    triggerPlayfulAction(action) {
      const topY = this.y - this.getSpritePixelSize() * 0.48;
      if (action === 'sleep') {
        this.cursorIdleSeconds = 20;
        this.enterState('sleep');
      } else if (action === 'pounce') {
        this.enterState('wiggle');
      } else if (action === 'groom') {
        this.enterState('groom');
      } else if (action === 'pet') {
        this.enterState('sit');
        this.isBlinking = true;
        this.blinkTimer = 0.7;
        for (let i = -1; i <= 1; i++) {
          this.spawnParticle('heart', this.x + i * 14, topY - Math.abs(i) * 4);
        }
      }
    }

    enterState(newState) {
      this.state = newState;
      this.stateTime = 0;
      this.animTimer = 0;
      this.frameIndex = 0;
    }

    spawnParticle(type, x, y) {
      const vx = (Math.random() - 0.5) * (type === 'dust' ? 40 : 24);
      const vy = type === 'dust' ? -12 - Math.random() * 14 : -32 - Math.random() * 18;
      this.particles.push({
        type,
        x,
        y,
        vx,
        vy,
        life: 0,
        maxLife: type === 'zzz' ? 1.8 : type === 'dust' ? 0.48 : 0.95
      });
      if (this.particles.length > 36) {
        this.particles.shift();
      }
    }

    update(dt) {
      const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);
      this.totalTime += clampedDt;
      this.stateTime += clampedDt;
      this.animTimer += clampedDt;
      this.cursorIdleSeconds += clampedDt;
      if (this.pounceCooldown > 0) this.pounceCooldown -= clampedDt;

      const breed = this.getBreed();
      const pers = breed.personality;
      const toy = this.getCursorStyle();
      const spriteSize = this.getSpritePixelSize();
      const stopScale = typeof this.stopDistScale === 'number' ? this.stopDistScale : 1.0;
      const stopDist = Math.max(18, Math.max(42, spriteSize * 0.68) * stopScale);
      const sprintDist = Math.max(165, spriteSize * 2.4);

      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const dist = Math.hypot(dx, dy);

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        if (p.type === 'zzz') {
          p.x += Math.sin(p.life * 4) * 8 * clampedDt;
        }
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }

      // Blink timer during calm states
      this.blinkTimer -= clampedDt;
      if (this.blinkTimer <= 0) {
        this.isBlinking = !this.isBlinking;
        this.blinkTimer = this.isBlinking ? 0.16 : 2.2 + Math.random() * 2.8;
      }

      // --- State Transitions & Physics ---
      switch (this.state) {
        case 'wake': {
          this.vx *= 0.8;
          this.vy *= 0.8;
          if (this.stateTime > 0.35) {
            this.enterState('stretch');
          }
          break;
        }

        case 'stretch': {
          if (this.stateTime > 0.55) {
            this.enterState(dist > stopDist ? 'walk' : 'sit');
          }
          break;
        }

        case 'paw': {
          if (this.stateTime > 0.45) {
            this.enterState(dist > stopDist * 1.1 ? 'walk' : 'sit');
          }
          break;
        }

        case 'curious': {
          if (this.stateTime > 0.85) {
            this.enterState(dist > stopDist * 1.1 ? 'walk' : 'sit');
          }
          break;
        }

        case 'wiggle': {
          // Butt-wiggle蓄力 before pouncing!
          if (dx !== 0) this.facing = dx > 0 ? 1 : -1;
          if (this.stateTime > 0.58) {
            this.pounceTargetX = this.targetX;
            this.pounceTargetY = this.targetY;
            this.enterState('pounce');
            this.spawnParticle('dust', this.x - this.facing * 14, this.y + spriteSize * 0.32);
          }
          break;
        }

        case 'pounce': {
          const pdx = this.pounceTargetX - this.x;
          const pdy = this.pounceTargetY - this.y;
          const pdist = Math.hypot(pdx, pdy);
          const pounceSpeed = 480 * pers.speedMult * this.speedSetting;
          if (pdist > 28 && this.stateTime < 0.34) {
            this.x += (pdx / pdist) * pounceSpeed * clampedDt;
            this.y += (pdy / pdist) * pounceSpeed * clampedDt;
          }
          if (this.stateTime > 0.48) {
            this.pounceCooldown = 3.2;
            if (toy.id === 'fish') {
              this.spawnParticle('heart', this.x, this.y - spriteSize * 0.45);
            } else {
              this.spawnParticle('sparkle', this.x + this.facing * 12, this.y - 8);
            }
            this.enterState('sit');
          }
          break;
        }

        case 'walk':
        case 'run': {
          if (dist <= stopDist) {
            // Sudden skid dust if coming from a sprint!
            if (this.state === 'run') {
              this.spawnParticle('dust', this.x + this.facing * 10, this.y + spriteSize * 0.32);
            }
            this.vx = 0;
            this.vy = 0;
            this.enterState('sit');
            break;
          }

          // Chance to butt-wiggle pounce when getting within mid-range!
          if (
            this.autoPounce &&
            this.canAutoPounce !== false &&
            this.pounceCooldown <= 0 &&
            dist > stopDist + 24 &&
            dist < stopDist + 115 &&
            this.stateTime > 0.35 &&
            Math.random() < pers.pounceChance * toy.excitement * clampedDt * 2.2
          ) {
            this.enterState('wiggle');
            break;
          }

          const shouldRun = dist > sprintDist || (toy.id === 'laser' && dist > stopDist + 45);
          if (shouldRun && this.state !== 'run') {
            this.state = 'run';
          } else if (!shouldRun && this.state !== 'walk') {
            this.state = 'walk';
          }

          const baseSpeed = this.state === 'run' ? 350 : 175;
          const speed = baseSpeed * pers.speedMult * toy.excitement * this.speedSetting;
          const nx = dx / dist;
          const ny = dy / dist;

          // Smooth acceleration
          this.vx += (nx * speed - this.vx) * Math.min(1, clampedDt * 12);
          this.vy += (ny * speed - this.vy) * Math.min(1, clampedDt * 12);
          this.x += this.vx * clampedDt;
          this.y += this.vy * clampedDt;

          if (Math.abs(dx) > 4) {
            this.facing = dx > 0 ? 1 : -1;
          }

          // Dust puffs when sprinting!
          if (this.state === 'run') {
            this.dustTimer += clampedDt;
            if (this.dustTimer > 0.16) {
              this.dustTimer = 0;
              this.spawnParticle('dust', this.x - this.facing * 14, this.y + spriteSize * 0.34);
            }
          }
          break;
        }

        case 'sit':
        case 'peek':
        case 'groom':
        case 'scratch':
        case 'yawn':
        case 'sleep': {
          // If cursor moved far away, chase it!
          if (dist > stopDist + 18) {
            if (this.state === 'sleep' || this.state === 'yawn') {
              this.enterState('wake');
              this.spawnParticle('alert', this.x, this.y - spriteSize * 0.52);
            } else {
              this.enterState(dist > sprintDist ? 'run' : 'walk');
            }
            break;
          }

          // Check bottom-edge taskbar sitting on whichever monitor the cat is currently on!
          const curDisp = this.getCurrentDisplay(this.x, this.y);
          const nearBottom = this.edgeSitEnabled &&
            !this.isPointInAnyDisplay(this.x, curDisp.y + curDisp.height + spriteSize * 0.5) &&
            (curDisp.y + curDisp.height - this.y) <= spriteSize * 0.72;
          if (nearBottom && this.state === 'sit' && this.cursorIdleSeconds > 2.0 && this.cursorIdleSeconds < 14) {
            this.enterState('peek');
            break;
          }

          // Progressive idle evolution!
          const sleepMult = pers.sleepSpeed || 1.0;
          if (this.state === 'sit' || this.state === 'peek') {
            if (this.cursorIdleSeconds > 16 / sleepMult) {
              this.enterState('yawn');
            } else if (this.cursorIdleSeconds > 6.5 && this.stateTime > 3.5) {
              const r = Math.random();
              if (r < 0.5) this.enterState('groom');
              else if (r < 0.8) this.enterState('scratch');
              else if (r < 0.8 + pers.curiousFreq * 0.2) this.enterState('curious');
            }
          } else if (this.state === 'groom' && this.stateTime > 3.2) {
            this.enterState('sit');
          } else if (this.state === 'scratch' && this.stateTime > 2.0) {
            this.enterState('sit');
          } else if (this.state === 'yawn' && this.stateTime > 1.25) {
            this.enterState('sleep');
          } else if (this.state === 'sleep') {
            this.zzzTimer += clampedDt;
            if (this.zzzTimer > 1.15) {
              this.zzzTimer = 0;
              this.spawnParticle('zzz', this.x + this.facing * 12, this.y - spriteSize * 0.25);
            }
          }
          break;
        }
      }

      // Clamp cleanly inside outer monitor edges while allowing smooth cross-monitor movement
      this.clampPosition();

      // Advance sprite frame index based on state cadence
      const frameDurations = {
        sit: 0.48,
        peek: 0.55,
        walk: 0.13,
        run: 0.085,
        wiggle: 0.11,
        pounce: 0.24,
        paw: 0.14,
        curious: 0.32,
        groom: 0.26,
        scratch: 0.16,
        yawn: 0.4,
        sleep: 0.75,
        wake: 0.3,
        stretch: 0.4
      };
      const fd = frameDurations[this.state] || 0.25;
      if (this.animTimer >= fd) {
        this.animTimer -= fd;
        this.frameIndex = (this.frameIndex + 1) % 4;
      }
    }

    /**
     * Returns the current semantic pose name & horizontal flip flag for rendering.
     */
    getRenderState() {
      let pose = 'sit_0';
      let flipX = this.facing < 0;

      switch (this.state) {
        case 'sit':
          if (this.isBlinking) pose = 'sit_blink';
          else pose = this.frameIndex % 2 === 0 ? 'sit_0' : 'sit_1';
          break;
        case 'peek':
          pose = this.frameIndex % 2 === 0 ? 'peek_0' : 'peek_1';
          break;
        case 'walk':
          pose = `walk_${this.frameIndex % 4}`;
          break;
        case 'run':
          pose = `run_${this.frameIndex % 4}`;
          break;
        case 'wiggle':
          pose = `wiggle_${this.frameIndex % 2}`;
          break;
        case 'pounce':
          pose = this.stateTime < 0.25 ? 'pounce_0' : 'pounce_1';
          break;
        case 'paw':
          pose = `paw_${this.frameIndex % 2}`;
          break;
        case 'curious':
          pose = `curious_${this.frameIndex % 2}`;
          break;
        case 'groom':
          pose = `groom_${this.frameIndex % 2}`;
          break;
        case 'scratch':
          pose = `scratch_${this.frameIndex % 2}`;
          break;
        case 'yawn':
          pose = 'yawn_0';
          break;
        case 'sleep':
          pose = `sleep_${this.frameIndex % 2}`;
          break;
        case 'wake':
          pose = 'wake_0';
          break;
        case 'stretch':
          pose = 'stretch_0';
          break;
      }

      const breed = this.getBreed();
      const bounceOffsetY = (this.state === 'walk' || this.state === 'run')
        ? (this.frameIndex % 2 === 1 ? -Math.round(this.scale * breed.personality.bounceAmp) : 0)
        : 0;

      return {
        pose,
        flipX,
        x: this.x,
        y: this.y + bounceOffsetY,
        rawY: this.y,
        vx: this.vx,
        vy: this.vy,
        targetX: this.targetX,
        targetY: this.targetY,
        facing: this.facing,
        state: this.state,
        stateTime: this.stateTime,
        time: this.totalTime,
        isBlinking: this.isBlinking,
        breedId: this.breedId,
        collar: this.collar,
        scale: this.scale,
        particles: this.particles
      };
    }

    getStateLabelZh() {
      const labels = {
        sit: '乖乖坐著看你',
        peek: '趴在工作列偷看',
        walk: '小碎步跟著跑',
        run: '全力暴衝追游標！',
        wiggle: '搖屁股蓄力中…',
        pounce: '飛撲抓抓！',
        paw: '伸出貓掌拍拍！',
        curious: '歪頭好奇中？',
        groom: '舔爪洗臉中',
        scratch: '後腳抓抓耳朵',
        yawn: '打一個大哈欠…',
        sleep: '貓咪麵包睡覺 Zzz',
        wake: '嚇一跳驚醒！',
        stretch: '伸個大懶腰～'
      };
      return labels[this.state] || '陪伴中';
    }
  }

  // Subtle natural size personality per breed (when sizeVariation is enabled)
  const BREED_SIZE_FACTORS = {
    orange: 1.08,
    white_orange: 0.96,
    black: 0.92,
    tabby: 1.03,
    tuxedo_classic: 0.98,
    tuxedo_white: 1.04,
    tortie: 0.90,
    siamese: 0.95,
    silver_shaded: 1.06,
    black_persian: 1.11
  };

  /**
   * Multi-Cat Swarm Manager (1 to 10 cats simultaneously!).
   * Supports two playful formations:
   *   - 'surround': Cats fan out into a cozy non-overlapping ring (or double-ring for 7-10 cats) around the cursor.
   *   - 'train': Leader chases the cursor; each following cat chases the tail of the cat ahead like a cat train!
   * Includes soft pairwise separation (prevents overlap), staggered reaction delays,
   * natural size variation, and Y-depth sorting so foreground cats cleanly overlap background cats.
   */
  class CatSwarmManager {
    constructor(options) {
      const opts = options || {};
      this.bounds = opts.bounds || { x: 0, y: 0, width: 1280, height: 720 };
      this.displays = Array.isArray(opts.displays) && opts.displays.length
        ? opts.displays.map((d) => ({ x: d.x, y: d.y, width: d.width, height: d.height }))
        : [{ ...this.bounds }];
      this.cursorStyleId = opts.cursorStyleId || 'teaser';
      this.baseScale = opts.scale || 3;
      this.speedSetting = opts.speedSetting || 1.0;
      this.collar = Boolean(opts.collar);
      this.edgeSitEnabled = opts.edgeSitEnabled !== false;
      this.formation = opts.formation === 'train' ? 'train' : 'surround';
      this.sizeVariation = opts.sizeVariation !== false;
      this.autoPounce = opts.autoPounce !== false;
      this.orderlyPounce = opts.orderlyPounce !== false;
      this.swarmPounceCooldown = 0;

      this.cursorX = this.bounds.x + this.bounds.width * 0.5 + 80;
      this.cursorY = this.bounds.y + this.bounds.height * 0.5;
      this.prevCursorX = this.cursorX;
      this.prevCursorY = this.cursorY;
      this.cursorSpeed = 0;
      this.swarmTime = 0;

      // Array<{ breedId, engine, reactionDelay, reactionAccum, pendingX, pendingY, wakeDelayTimer }>
      this.cats = [];

      const initialBreeds = Array.isArray(opts.activeBreeds) && opts.activeBreeds.length
        ? opts.activeBreeds
        : [opts.breedId || 'white_orange'];
      this.setActiveBreeds(initialBreeds, true);
    }

    getEffectiveScale(breedId) {
      if (!this.sizeVariation || this.cats.length <= 1) return this.baseScale;
      const factor = BREED_SIZE_FACTORS[breedId] || 1.0;
      return Number((this.baseScale * factor).toFixed(2));
    }

    syncAllScales() {
      for (const entry of this.cats) {
        entry.engine.scale = this.getEffectiveScale(entry.breedId);
      }
    }

    setActiveBreeds(breedIds, silent) {
      const unique = [];
      const seen = new Set();
      for (const id of (breedIds || [])) {
        const valid = NekoBreeds.getBreed(id).id;
        if (!seen.has(valid)) {
          seen.add(valid);
          unique.push(valid);
        }
      }
      if (!unique.length) unique.push('white_orange');

      const existingMap = new Map();
      for (const entry of this.cats) {
        existingMap.set(entry.breedId, entry);
      }

      const leader = this.cats[0] ? this.cats[0].engine : null;
      const anchorX = leader ? leader.x : this.bounds.x + this.bounds.width * 0.5;
      const anchorY = leader ? leader.y : this.bounds.y + this.bounds.height * 0.5;

      const nextCats = unique.map((breedId, idx) => {
        if (existingMap.has(breedId)) {
          const existing = existingMap.get(breedId);
          existing.reactionDelay = idx === 0 ? 0 : Math.min(0.26, 0.045 * idx);
          return existing;
        }

        const eng = new CatCompanionEngine({
          bounds: this.bounds,
          displays: this.displays,
          breedId,
          cursorStyleId: this.cursorStyleId,
          scale: this.baseScale,
          speedSetting: this.speedSetting,
          collar: this.collar,
          edgeSitEnabled: this.edgeSitEnabled,
          autoPounce: this.autoPounce
        });

        // Spread newly spawned cats nicely around anchor so they never pop on top of each other
        const spawnAngle = (idx * 2.39996) % (Math.PI * 2); // golden angle!
        const spawnRad = idx === 0 ? 0 : 48 + Math.min(90, idx * 14);
        eng.x = anchorX + Math.cos(spawnAngle) * spawnRad;
        eng.y = anchorY + Math.sin(spawnAngle) * spawnRad;
        eng.blinkTimer = 1.2 + ((idx * 0.73) % 3.0);
        eng.totalTime = idx * 0.65;
        eng.clampPosition();

        if (!silent) {
          eng.spawnParticle('heart', eng.x, eng.y - eng.getSpritePixelSize() * 0.45);
          eng.spawnParticle('sparkle', eng.x + 12, eng.y - eng.getSpritePixelSize() * 0.3);
        }

        return {
          breedId,
          engine: eng,
          reactionDelay: idx === 0 ? 0 : Math.min(0.26, 0.045 * idx),
          reactionAccum: 0,
          pendingX: this.cursorX,
          pendingY: this.cursorY,
          wakeDelayTimer: -1
        };
      });

      this.cats = nextCats;
      this.syncAllScales();
    }

    setBounds(bounds) {
      this.bounds = bounds;
      this.displays = [{ x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }];
      for (const entry of this.cats) {
        entry.engine.setBounds(bounds);
      }
    }

    setDisplays(displays) {
      if (!Array.isArray(displays) || !displays.length) return;
      this.displays = displays.map((d) => ({ x: d.x, y: d.y, width: d.width, height: d.height }));
      this.bounds = this.displays[0];
      for (const entry of this.cats) {
        entry.engine.setDisplays(this.displays);
      }
    }

    setConfig(cfg) {
      if (!cfg) return;
      if (cfg.cursorStyleId) this.cursorStyleId = cfg.cursorStyleId;
      if (typeof cfg.scale === 'number') this.baseScale = cfg.scale;
      if (typeof cfg.speedSetting === 'number') this.speedSetting = cfg.speedSetting;
      if (typeof cfg.collar === 'boolean') this.collar = cfg.collar;
      if (typeof cfg.edgeSitEnabled === 'boolean') this.edgeSitEnabled = cfg.edgeSitEnabled;
      if (cfg.formation === 'surround' || cfg.formation === 'train') this.formation = cfg.formation;
      if (typeof cfg.sizeVariation === 'boolean') this.sizeVariation = cfg.sizeVariation;
      if (typeof cfg.autoPounce === 'boolean') this.autoPounce = cfg.autoPounce;
      if (typeof cfg.orderlyPounce === 'boolean') this.orderlyPounce = cfg.orderlyPounce;

      if (Array.isArray(cfg.activeBreeds) && cfg.activeBreeds.length) {
        this.setActiveBreeds(cfg.activeBreeds, false);
      } else if (cfg.breedId && !cfg.multiCatMode && this.cats.length === 1 && this.cats[0].breedId !== cfg.breedId) {
        // Single-cat mode instant swap in place (keeps exact position!)
        this.cats[0].breedId = NekoBreeds.getBreed(cfg.breedId).id;
        this.cats[0].engine.setConfig({ breedId: this.cats[0].breedId });
      }

      for (const entry of this.cats) {
        entry.engine.setConfig({
          cursorStyleId: this.cursorStyleId,
          scale: this.getEffectiveScale(entry.breedId),
          speedSetting: this.speedSetting,
          collar: this.collar,
          edgeSitEnabled: this.edgeSitEnabled,
          autoPounce: this.autoPounce
        });
      }
    }

    setTarget(x, y) {
      this.cursorX = x;
      this.cursorY = y;
    }

    onMouseClick(button) {
      if (!this.cats.length) return;
      if (this.cats.length === 1) {
        this.cats[0].engine.onMouseClick(button);
        return;
      }
      // React with up to 3 nearest cats so clicks feel lively without particle overload!
      const sorted = this.cats
        .slice()
        .sort((a, b) =>
          Math.hypot(a.engine.x - this.cursorX, a.engine.y - this.cursorY) -
          Math.hypot(b.engine.x - this.cursorX, b.engine.y - this.cursorY)
        );
      const count = Math.min(3, sorted.length);
      for (let i = 0; i < count; i++) {
        sorted[i].engine.onMouseClick(button);
      }
    }

    triggerPlayfulAction(action) {
      for (let i = 0; i < this.cats.length; i++) {
        const eng = this.cats[i].engine;
        this.cats[i].wakeDelayTimer = -1;
        eng.triggerPlayfulAction(action);
        // Slightly stagger stateTime so they don't move like synchronized robots!
        eng.stateTime = Math.min(0.22, i * 0.035);
      }
    }

    update(dt) {
      const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);
      this.swarmTime += clampedDt;
      if (this.swarmPounceCooldown > 0) this.swarmPounceCooldown -= clampedDt;

      const moved = Math.hypot(this.cursorX - this.prevCursorX, this.cursorY - this.prevCursorY);
      this.cursorSpeed = this.cursorSpeed * 0.8 + (moved / clampedDt) * 0.2;
      this.prevCursorX = this.cursorX;
      this.prevCursorY = this.cursorY;

      const n = this.cats.length;

      // Real cursor movement wakes ALL sleeping cats across both Surround & Train modes
      // in a quick, natural micro-ripple (0 to 0.26s) instead of a slow domino chain!
      if (moved > 3) {
        for (let i = 0; i < n; i++) {
          const entry = this.cats[i];
          const eng = entry.engine;
          eng.cursorIdleSeconds = 0;
          if ((eng.state === 'sleep' || eng.state === 'yawn') && entry.wakeDelayTimer < 0) {
            entry.wakeDelayTimer = entry.reactionDelay;
          }
        }
      }

      let swarmPouncing = this.cats.some(
        (c) => c.engine.state === 'wiggle' || c.engine.state === 'pounce'
      );

      for (let i = 0; i < n; i++) {
        const entry = this.cats[i];
        const eng = entry.engine;

        // Fire scheduled micro-ripple wake-up
        if (entry.wakeDelayTimer >= 0) {
          entry.wakeDelayTimer -= clampedDt;
          if (entry.wakeDelayTimer <= 0) {
            entry.wakeDelayTimer = -1;
            eng.wakeFromSleep();
          }
        }

        let goalX = this.cursorX;
        let goalY = this.cursorY;

        if (n === 1) {
          eng.stopDistScale = 1.0;
        } else if (this.formation === 'train') {
          if (i === 0) {
            eng.stopDistScale = 1.0;
            goalX = this.cursorX;
            goalY = this.cursorY;
          } else {
            const prev = this.cats[i - 1].engine;
            const followGap = Math.max(46, ((eng.getSpritePixelSize() + prev.getSpritePixelSize()) * 0.5) * 0.92);
            // Aim just behind the previous cat's tail along its travel/facing axis
            const prevSpeed = Math.hypot(prev.vx, prev.vy);
            let dirX = prev.facing;
            let dirY = 0;
            if (prevSpeed > 30) {
              dirX = prev.vx / prevSpeed;
              dirY = prev.vy / prevSpeed;
            }
            goalX = prev.x - dirX * followGap;
            goalY = prev.y - dirY * followGap;
            eng.stopDistScale = 0.42;
          }
        } else {
          // 'surround' formation: fan out into a cozy non-overlapping ring (double-ring for 7-10 cats)
          const avgSize = eng.getSpritePixelSize();
          const innerCount = Math.min(n, 6);
          const isOuter = i >= 6;
          const ringIdx = isOuter ? i - 6 : i;
          const ringTotal = isOuter ? n - 6 : innerCount;
          const baseRadius = isOuter
            ? Math.max(125, avgSize * 2.05)
            : Math.max(66, avgSize * (innerCount <= 3 ? 1.0 : 1.24));
          // Slightly tighten pack while chasing a fast cursor, then fan out gracefully when slowing down
          const chaseTighten = this.cursorSpeed > 220 ? 0.82 : 1.0;
          const angle = (ringIdx / ringTotal) * Math.PI * 2 + (isOuter ? Math.PI / ringTotal : -Math.PI * 0.5);
          goalX = this.cursorX + Math.cos(angle) * baseRadius * chaseTighten;
          goalY = this.cursorY + Math.sin(angle) * baseRadius * chaseTighten;
          eng.stopDistScale = 0.38;
        }

        // Control automatic pouncing per-cat (global toggle + optional multi-cat orderliness)
        if (!this.autoPounce) {
          eng.canAutoPounce = false;
        } else if (n > 1 && this.orderlyPounce) {
          if (this.formation === 'train') {
            eng.canAutoPounce = (i === 0);
          } else {
            eng.canAutoPounce = !swarmPouncing && this.swarmPounceCooldown <= 0;
          }
        } else {
          eng.canAutoPounce = true;
        }

        // Slight natural reaction lag for followers so the swarm looks organic!
        entry.reactionAccum += clampedDt;
        if (entry.reactionDelay <= 0 || entry.reactionAccum >= entry.reactionDelay) {
          entry.reactionAccum = 0;
          entry.pendingX = goalX;
          entry.pendingY = goalY;
        }

        const prevState = eng.state;
        eng.setTarget(entry.pendingX, entry.pendingY);
        eng.update(clampedDt);

        if (
          this.orderlyPounce &&
          prevState !== 'wiggle' &&
          (eng.state === 'wiggle' || eng.state === 'pounce')
        ) {
          swarmPouncing = true;
          this.swarmPounceCooldown = 1.4;
        }
      }

      // Soft pairwise separation pass so cats NEVER stack on top of each other!
      if (n > 1) {
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const a = this.cats[i].engine;
            const b = this.cats[j].engine;
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let dist = Math.hypot(dx, dy);
            const minDist = ((a.getSpritePixelSize() + b.getSpritePixelSize()) * 0.5) * 0.78;
            if (dist < minDist) {
              if (dist < 0.01) {
                dx = (i % 2 === 0 ? 1 : -1);
                dy = 0.2;
                dist = Math.hypot(dx, dy);
              }
              const push = (minDist - dist) * Math.min(1, clampedDt * 8.5) * 0.55;
              const nx = dx / dist;
              const ny = dy / dist;
              // If sitting on the taskbar bottom edge, slide gently sideways shoulder-to-shoulder!
              const aPeek = a.state === 'peek';
              const bPeek = b.state === 'peek';
              a.x -= nx * push;
              b.x += nx * push;
              if (!aPeek) a.y -= ny * push;
              if (!bPeek) b.y += ny * push;
            }
          }
        }
        for (const entry of this.cats) {
          entry.engine.clampPosition();
        }
      }
    }

    /**
     * Returns Y-sorted render frames (back-to-front) for all active cats.
     */
    getRenderFrames() {
      return this.cats
        .map((entry) => entry.engine.getRenderState())
        .sort((a, b) => (a.rawY !== undefined ? a.rawY : a.y) - (b.rawY !== undefined ? b.rawY : b.y));
    }

    getSummaryLabelZh() {
      if (!this.cats.length) return '陪伴中';
      if (this.cats.length === 1) {
        const eng = this.cats[0].engine;
        return `${eng.getBreed().name}・${eng.getStateLabelZh()}`;
      }
      const formLabel = this.formation === 'train' ? '小火車隊形' : '圍觀隊形';
      return `${this.cats.length} 隻主子同屏・${formLabel}`;
    }
  }

  return {
    CatCompanionEngine,
    CatSwarmManager
  };
});
