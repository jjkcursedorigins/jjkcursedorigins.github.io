(function (global) {
  'use strict';

  class ParticleManager {
    constructor() {
      this.particles = [];
      this.bolts = [];
      this.rings = [];
      this.slashes = [];
      this.beams = [];
      this.floatingTexts = [];
      this._particlePool = [];
      this._slashPool = [];
      this._ringPool = [];
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.impactFrameTimer = 0;
      this.impactFrameColor = '#000000';
      this.ambientCursed = [];

      // Seed ambient dark-purple floating cursed motes
      for (let i = 0; i < 36; i++) {
        this.ambientCursed.push({
          x: Math.random() * 960,
          y: Math.random() * 680,
          vy: -14 - Math.random() * 24,
          vx: (Math.random() - 0.5) * 10,
          size: Math.random() < 0.5 ? 2 : 4,
          alpha: 0.15 + Math.random() * 0.35,
          color: Math.random() < 0.7 ? '#9333ea' : '#38bdf8'
        });
      }
    }

    clearCombatEffects() {
      this.particles = [];
      this.bolts = [];
      this.rings = [];
      this.slashes = [];
      this.beams = [];
      this.floatingTexts = [];
      this._particlePool = [];
      this._slashPool = [];
      this._ringPool = [];
      this.shakeTimer = 0;
      this.impactFrameTimer = 0;
    }

    triggerShake(intensity, duration) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }

    triggerImpactFrame(duration, color = '#120008') {
      this.impactFrameTimer = duration;
      this.impactFrameColor = color;
    }

    spawnBurst(x, y, count, colors, speedMin = 60, speedMax = 280, life = 0.45, size = 4) {
      const cap = 420;
      const numColors = colors.length;
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= cap) {
          const recycled = this.particles.shift();
          this._particlePool.push(recycled);
        }
        const ang = Math.random() * Math.PI * 2;
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        const p = this._particlePool.length > 0 ? this._particlePool.pop() : {};
        p.x = x;
        p.y = y;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
        p.life = life;
        p.maxLife = life;
        p.size = size + (Math.random() < 0.3 ? 2 : 0);
        p.color = colors[Math.floor(Math.random() * numColors)];
        p.gravity = 160;
        this.particles.push(p);
      }
    }

    spawnRing(x, y, maxRadius, color, lineWidth = 4, life = 0.4) {
      if (this.rings.length >= 28) {
        const recycled = this.rings.shift();
        this._ringPool.push(recycled);
      }
      const r = this._ringPool.length > 0 ? this._ringPool.pop() : {};
      r.x = x;
      r.y = y;
      r.radius = 8;
      r.maxRadius = maxRadius;
      r.color = color;
      r.lineWidth = lineWidth;
      r.life = life;
      r.maxLife = life;
      this.rings.push(r);
    }

    addSlash(x1, y1, x2, y2, life = 0.25, width = 5, color = '#ff1e3c') {
      if (this.slashes.length >= 48) {
        const recycled = this.slashes.shift();
        this._slashPool.push(recycled);
      }
      const s = this._slashPool.length > 0 ? this._slashPool.pop() : {};
      s.x1 = x1;
      s.y1 = y1;
      s.x2 = x2;
      s.y2 = y2;
      s.life = life;
      s.maxLife = life;
      s.width = width;
      s.color = color;
      this.slashes.push(s);
    }

    spawnLightningBolt(x1, y1, x2, y2, colorOuter = '#ff1e3c', colorInner = '#050208', life = 0.35) {
      const segments = 9;
      const pts = [{ x: x1, y: y1 }];
      const dx = x2 - x1;
      const dy = y2 - y1;
      for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const jitter = (1 - Math.abs(t - 0.5) * 1.4) * 38;
        pts.push({
          x: x1 + dx * t + (Math.random() - 0.5) * jitter,
          y: y1 + dy * t + (Math.random() - 0.5) * jitter
        });
      }
      pts.push({ x: x2, y: y2 });
      this.bolts.push({ pts, colorOuter, colorInner, life, maxLife: life });
    }

    spawnDismantleSlashes(x, y, wide = false) {
      this.triggerImpactFrame(0.06, '#140005');
      this.triggerShake(wide ? 16 : 12, 0.42);

      const count = wide ? 12 : 7;
      const spreadX = wide ? 260 : 120;
      const spreadY = wide ? 160 : 95;
      for (let i = 0; i < count; i++) {
        const cx = x + (Math.random() - 0.5) * spreadX * 1.3;
        const cy = y + (Math.random() - 0.5) * spreadY * 1.3;
        const ang = (Math.random() - 0.5) * 1.8 + (i % 2 === 0 ? 0.55 : -0.55);
        const len = (wide ? 220 : 140) + Math.random() * 120;
        this.slashes.push({
          x1: cx - Math.cos(ang) * len * 0.5,
          y1: cy - Math.sin(ang) * len * 0.5,
          x2: cx + Math.cos(ang) * len * 0.5,
          y2: cy + Math.sin(ang) * len * 0.5,
          life: 0.34 + Math.random() * 0.14,
          maxLife: 0.48,
          width: 4 + Math.random() * 3
        });
      }
      this.spawnBurst(x, y, wide ? 55 : 32, ['#ff1e3c', '#ffffff', '#7f1d1d', '#090205'], 120, 440, 0.45, 4);
    }

    spawnKatanaSlashes(x, y, wide = false) {
      this.triggerImpactFrame(0.05, '#041224');
      this.triggerShake(wide ? 16 : 10, 0.38);

      const count = wide ? 10 : 5;
      const spreadX = wide ? 260 : 110;
      const spreadY = wide ? 160 : 85;
      for (let i = 0; i < count; i++) {
        const cx = x + (Math.random() - 0.5) * spreadX * 1.2;
        const cy = y + (Math.random() - 0.5) * spreadY * 1.2;
        const ang = (Math.random() - 0.5) * 1.6 + (i % 2 === 0 ? 0.45 : -0.45);
        const len = (wide ? 260 : 150) + Math.random() * 100;
        this.slashes.push({
          x1: cx - Math.cos(ang) * len * 0.5,
          y1: cy - Math.sin(ang) * len * 0.5,
          x2: cx + Math.cos(ang) * len * 0.5,
          y2: cy + Math.sin(ang) * len * 0.5,
          life: 0.34,
          maxLife: 0.42,
          width: 4,
          color: '#38bdf8'
        });
      }
      this.spawnBurst(x, y, wide ? 50 : 28, ['#38bdf8', '#ffffff', '#bae6fd'], 110, 400, 0.45, 4);
    }

    spawnConvergenceImpact(x, y, chainLevel = 1) {
      this.triggerImpactFrame(0.06, '#1a0004');
      this.triggerShake(chainLevel >= 2 ? 20 : 14, 0.48);
      this.spawnRing(x, y, 220, '#ef4444', 6, 0.45);
      this.spawnRing(x, y, 150, '#7f1d1d', 8, 0.35);
      this.spawnBurst(x, y, 52, ['#ef4444', '#991b1b', '#ffffff', '#140204'], 100, 420, 0.55, 5);
    }

    spawnPiercingBloodBeam(x1, y1, x2, y2, width = 18, life = 0.55) {
      this.triggerImpactFrame(0.065, '#190003');
      this.triggerShake(20, 0.52);
      this.beams.push({ x1, y1, x2, y2, width, life, maxLife: life });
      this.spawnRing(x2, y2, 240, '#ef4444', 6, 0.48);
      this.spawnBurst(x2, y2, 65, ['#ef4444', '#dc2626', '#ffffff', '#450a0a'], 120, 520, 0.6, 5);
    }

    spawnPlasmaWaveBlast(x1, y1, x2, y2) {
      this.triggerImpactFrame(0.14, '#140002');
      this.triggerShake(28, 0.95);
      this.beams.push({ x1, y1, x2, y2, width: 46, life: 0.95, maxLife: 0.95 });
      this.spawnRing(x2, y2, 380, '#ef4444', 8, 0.72);
      this.spawnRing(x2, y2, 280, '#ffffff', 5, 0.55);
      this.spawnBurst(x2, y2, 120, ['#ef4444', '#b91c1c', '#ffffff', '#090103'], 140, 620, 0.85, 6);
    }

    spawnStarRageExplosion(x, y, chainLevel = 1) {
      const lvl = Math.max(1, Math.min(4, chainLevel || 1));
      const impactDur = lvl === 4 ? 0.16 : lvl === 3 ? 0.1 : 0.06;
      const shakeMag = lvl === 4 ? 32 : lvl === 3 ? 25 : lvl === 2 ? 20 : 17;
      const shakeDur = lvl === 4 ? 1.0 : lvl === 3 ? 0.75 : 0.55;

      this.triggerImpactFrame(impactDur, lvl >= 3 ? '#1a0c02' : '#241203');
      this.triggerShake(shakeMag, shakeDur);

      // Virtual-mass golden/orange shockwave rings
      this.spawnRing(x, y, 260, '#facc15', 8, 0.48);
      this.spawnRing(x, y, 190, '#f97316', 10, 0.38);
      this.spawnRing(x, y, 340, '#ffffff', 3, 0.32);
      if (lvl >= 3) {
        this.spawnRing(x, y, 470, '#f97316', 7, 0.62);
      }
      if (lvl === 4) {
        this.spawnRing(x, y, 650, '#facc15', 9, 0.78);
        this.spawnRing(x, y, 730, '#ffffff', 5, 0.72);
      }

      const burstCount = lvl === 4 ? 140 : lvl === 3 ? 105 : lvl === 2 ? 82 : 60;
      this.spawnBurst(
        x,
        y,
        burstCount,
        ['#facc15', '#f97316', '#fde047', '#ffffff'],
        130,
        540 + lvl * 45,
        0.65 + lvl * 0.08,
        6
      );
    }

    spawnBlackFlashExplosion(x, y, chainLevel = 1) {
      const lvl = Math.max(1, Math.min(4, chainLevel || 1));
      const impactDur = lvl === 4 ? 0.15 : lvl === 3 ? 0.1 : 0.055;
      const shakeMag = lvl === 4 ? 30 : lvl === 3 ? 24 : lvl === 2 ? 20 : 18;
      const shakeDur = lvl === 4 ? 0.95 : lvl === 3 ? 0.72 : 0.55;

      this.triggerImpactFrame(impactDur, lvl >= 3 ? '#000000' : '#050105');
      this.triggerShake(shakeMag, shakeDur);

      this.spawnRing(x, y, 280, '#ff1e3c', 7, 0.48);
      this.spawnRing(x, y, 200, '#000000', 10, 0.36);
      this.spawnRing(x, y, 340, '#ffffff', 3, 0.3);
      if (lvl >= 3) {
        this.spawnRing(x, y, 460, '#ff1e3c', 6, 0.62);
      }
      if (lvl === 4) {
        this.spawnRing(x, y, 640, '#ffffff', 5, 0.75);
        this.spawnRing(x, y, 720, '#000000', 12, 0.7);
      }

      const boltCount = lvl === 4 ? 40 : lvl === 3 ? 30 : lvl === 2 ? 24 : 16;
      for (let i = 0; i < boltCount; i++) {
        const ang = (Math.PI * 2 * i) / boltCount + (Math.random() - 0.5) * 0.28;
        const dist = (lvl >= 3 ? 210 : 130) + Math.random() * (lvl === 4 ? 320 : 190);
        this.spawnLightningBolt(
          x,
          y,
          x + Math.cos(ang) * dist,
          y + Math.sin(ang) * dist,
          '#ff1e3c',
          '#050205',
          0.42 + lvl * 0.08
        );
      }

      const burstCount = lvl === 4 ? 140 : lvl === 3 ? 105 : lvl === 2 ? 85 : 64;
      this.spawnBurst(x, y, burstCount, ['#ff1e3c', '#0b0408', '#ff4d6d', '#ffffff'], 110, 520 + lvl * 45, 0.65 + lvl * 0.08, 5);
    }

    spawnLimitlessEffect(x, y, stage = 1) {
      if (stage === 1) {
        this.triggerShake(10, 0.35);
        this.spawnRing(x, y, 160, '#38bdf8', 5, 0.4);
        this.spawnBurst(x, y, 28, ['#38bdf8', '#0284c7', '#e0f2fe'], 70, 280, 0.5, 4);
      } else if (stage === 2) {
        this.triggerShake(13, 0.4);
        this.spawnRing(x, y, 190, '#ef4444', 6, 0.42);
        this.spawnRing(x, y, 110, '#ffffff', 4, 0.3);
        this.spawnBurst(x, y, 36, ['#ef4444', '#f97316', '#ffffff'], 90, 340, 0.55, 5);
      } else if (stage === 3) {
        this.triggerShake(15, 0.48);
        this.triggerImpactFrame(0.08, '#1a0526');
        this.spawnRing(x, y, 220, '#a855f7', 7, 0.5);
        this.spawnBurst(x, y, 42, ['#a855f7', '#38bdf8', '#ef4444', '#ffffff'], 100, 360, 0.6, 5);
      } else {
        this.triggerShake(24, 0.8);
        this.triggerImpactFrame(0.14, '#140424');
        this.spawnRing(x, y, 300, '#c084fc', 9, 0.65);
        this.spawnRing(x, y, 210, '#38bdf8', 6, 0.5);
        this.spawnRing(x, y, 140, '#ffffff', 5, 0.38);
        this.spawnBurst(x, y, 70, ['#a855f7', '#c084fc', '#38bdf8', '#f43f5e', '#ffffff'], 110, 440, 0.75, 5);
      }
    }

    spawnSoulStrikeExplosion(x, y) {
      this.triggerImpactFrame(0.08, '#041226');
      this.triggerShake(18, 0.55);
      this.spawnRing(x, y, 260, '#38bdf8', 7, 0.48);
      this.spawnRing(x, y, 175, '#ffffff', 5, 0.36);
      this.spawnRing(x, y, 320, '#6366f1', 4, 0.54);
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.2;
        const dist = 140 + Math.random() * 140;
        this.spawnLightningBolt(
          x,
          y,
          x + Math.cos(ang) * dist,
          y + Math.sin(ang) * dist,
          '#38bdf8',
          '#ffffff',
          0.38
        );
      }
      this.spawnBurst(x, y, 64, ['#38bdf8', '#bae6fd', '#6366f1', '#ffffff'], 100, 460, 0.62, 5);
    }

    spawnUltimateWorldSlashFX() {
      this.triggerImpactFrame(0.24, '#000000');
      this.triggerShake(32, 1.15);
      this.addSlash(40, 440, 920, 120, 0.85, 16, '#ffffff');
      this.addSlash(40, 446, 920, 126, 0.75, 8, '#000000');
      this.spawnRing(280, 260, 380, '#ffffff', 9, 0.7);
      this.spawnRing(280, 260, 260, '#ff1e3c', 6, 0.55);
      this.spawnBurst(280, 260, 95, ['#ffffff', '#38bdf8', '#ff1e3c', '#09050a'], 120, 560, 0.85, 5);
    }

    spawnKamehamehaCharge(x, y) {
      this.spawnRing(x, y, 120, '#38bdf8', 5, 0.35);
      this.spawnRing(x, y, 75, '#ffffff', 4, 0.25);
      this.spawnBurst(x, y, 22, ['#38bdf8', '#7dd3fc', '#bae6fd', '#ffffff'], 40, 160, 0.38, 4);
    }

    spawnKamehamehaBeam(x1, y1, x2, y2) {
      this.triggerImpactFrame(0.14, '#0284c7');
      this.triggerShake(26, 0.9);
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        width: 48,
        life: 0.9,
        maxLife: 0.9,
        outerColor: '#0284c7',
        innerColor: '#38bdf8'
      });
      this.spawnRing(x2, y2, 290, '#38bdf8', 8, 0.58);
      this.spawnRing(x2, y2, 180, '#ffffff', 6, 0.42);
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        this.spawnLightningBolt(
          x2,
          y2,
          x2 + Math.cos(ang) * 140,
          y2 + Math.sin(ang) * 140,
          '#38bdf8',
          '#ffffff',
          0.32
        );
      }
      this.spawnBurst(x2, y2, 64, ['#38bdf8', '#7dd3fc', '#0ea5e9', '#ffffff'], 110, 480, 0.65, 5);
    }

    spawnDamageText(x, y, text, color = '#ffffff', size = 22) {
      this.floatingTexts.push({
        x,
        y,
        vy: -58,
        text,
        color,
        size,
        life: 1.05,
        maxLife: 1.05
      });
    }

    update(dt, domainActive = false) {
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        if (this.shakeTimer === 0) this.shakeIntensity = 0;
      }
      if (this.impactFrameTimer > 0) {
        this.impactFrameTimer = Math.max(0, this.impactFrameTimer - dt);
      }

      // Ambient motes
      for (const m of this.ambientCursed) {
        m.x += m.vx * dt;
        m.y += m.vy * dt * (domainActive ? 1.8 : 1.0);
        if (m.y < -10) {
          m.y = 690;
          m.x = Math.random() * 960;
          m.color = domainActive
            ? (Math.random() < 0.5 ? '#c084fc' : '#f43f5e')
            : (Math.random() < 0.7 ? '#9333ea' : '#38bdf8');
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          if (this._particlePool.length < 450) this._particlePool.push(p);
        }
      }

      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life -= dt;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const prog = 1 - r.life / r.maxLife;
        r.radius = 8 + (r.maxRadius - 8) * (1 - Math.pow(1 - prog, 2));
        if (r.life <= 0) {
          this.rings.splice(i, 1);
          if (this._ringPool.length < 32) this._ringPool.push(r);
        }
      }

      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const s = this.slashes[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.slashes.splice(i, 1);
          if (this._slashPool.length < 64) this._slashPool.push(s);
        }
      }

      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const f = this.floatingTexts[i];
        f.y += f.vy * dt;
        f.vy *= 0.94;
        f.life -= dt;
        if (f.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    getShakeOffset() {
      if (this.shakeTimer <= 0) return { x: 0, y: 0 };
      const mag = this.shakeIntensity;
      return {
        x: Math.round((Math.random() * 2 - 1) * mag),
        y: Math.round((Math.random() * 2 - 1) * mag)
      };
    }

    drawAmbient(ctx) {
      ctx.save();
      for (const m of this.ambientCursed) {
        ctx.globalAlpha = m.alpha;
        ctx.fillStyle = m.color;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
      }
      ctx.restore();
    }

    drawEffects(ctx) {
      ctx.save();

      // Shockwave rings
      for (const r of this.rings) {
        const alpha = Math.max(0, r.life / r.maxLife);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(Math.round(r.x), Math.round(r.y), Math.round(r.radius), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Black Flash / cursed lightning bolts
      for (const b of this.bolts) {
        const alpha = Math.max(0, b.life / b.maxLife);
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'square';

        ctx.strokeStyle = b.colorOuter;
        ctx.lineWidth = 6;
        ctx.beginPath();
        b.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();

        ctx.strokeStyle = b.colorInner;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        b.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
      }

      // Dismantle / Katana slash streaks
      for (const s of this.slashes) {
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'butt';
        ctx.strokeStyle = s.color || '#ff1e3c';
        ctx.lineWidth = s.width + 4;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, s.width * 0.45);
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }

      // Piercing Blood / Plasma Wave / Kamehameha beams
      for (const bm of this.beams) {
        const alpha = Math.max(0, bm.life / bm.maxLife);
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';
        ctx.strokeStyle = bm.outerColor || '#991b1b';
        ctx.lineWidth = bm.width * 1.45;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();

        ctx.strokeStyle = bm.innerColor || '#ef4444';
        ctx.lineWidth = bm.width;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(4, bm.width * 0.35);
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
      }

      // Pixel particles
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      }

      // Floating damage texts
      for (const f of this.floatingTexts) {
        ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.4);
        ctx.font = `bold ${f.size}px "Press Start 2P", monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(f.text, Math.round(f.x) + 3, Math.round(f.y) + 3);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
      }

      ctx.restore();
    }

    drawImpactOverlay(ctx) {
      if (this.impactFrameTimer <= 0) return;
      ctx.save();
      ctx.fillStyle = this.impactFrameColor;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(0, 0, 960, 680);

      // Dramatic white-red inverted flash bars
      ctx.fillStyle = '#ff1e3c';
      ctx.globalAlpha = 0.55;
      ctx.fillRect(0, 290, 960, 12);
      ctx.fillRect(0, 360, 960, 6);
      ctx.restore();
    }
  }

  global.Game = global.Game || {};
  global.Game.ParticleManager = ParticleManager;
})(window);
