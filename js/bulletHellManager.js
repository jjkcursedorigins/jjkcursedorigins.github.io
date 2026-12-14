(function (global) {
  'use strict';

  class BulletHellManager {
    constructor(audio, particles, collision) {
      this.audio = audio;
      this.particles = particles;
      this.collision = collision;

      this.active = false;
      this.patternName = '';
      this.timer = 0;
      this.duration = 7.5;
      this.phase = 1;
      this.hpRatio = 1.0;

      this.bullets = [];
      this.telegraphs = [];
      this.emitters = [];
      this.slashZones = [];
      this.gravityWells = [];
      this.gravityForce = { x: 0, y: 0, timer: 0 };
      this.spawnClock = 0;
      this.waveCount = 0;
      this.infinityActive = false;
      this.survivalTime = 0;

      this.soul = {
        x: 480,
        y: 440,
        radius: 5.5,
        speed: 225,
        slowSpeed: 108,
        invulnTimer: 0,
        defending: false,
        precision: false
      };

      this.onPlayerDamaged = null;
      this.onPatternEnd = null;
      this.onInstantTransfiguration = null;
      this.mahitoOrbSpawned = false;
      this.lastPattern = '';
      this.isSoulAttack = true;
      this.character = 'yuji';
      this.bossId = 'mahito';
      this.dismantleCooldown = 0;
    }

    start(arena, phase, hpRatio, defending, callbacks, opts = {}) {
      this.active = true;
      this.phase = phase;
      this.hpRatio = hpRatio;
      this.timer = 0;
      this.spawnClock = 0.35;
      this.waveCount = 0;
      this.bullets = [];
      this.telegraphs = [];
      this.emitters = [];
      this.slashZones = [];
      this.gravityWells = [];
      this.gravityForce = { x: 0, y: 0, timer: 0 };

      this.character = opts.character || 'yuji';
      this.bossId = opts.bossId || 'mahito';
      this.dismantleCooldown = opts.dismantleCooldown || 0;
      this.infinityActive = !!opts.infinityActive;
      this.survivalTime = opts.survivalTime || 0;
      this.forcePattern = opts.forcePattern || null;
      this.worldSlashUnlocked = !!opts.worldSlashUnlocked;

      this.soul.x = arena.x + arena.w / 2;
      this.soul.y = arena.y + arena.h / 2;
      this.soul.invulnTimer = 0.25; // brief grace on start
      this.soul.defending = defending;

      this.onPlayerDamaged = callbacks.onPlayerDamaged;
      this.onPatternEnd = callbacks.onPatternEnd;
      this.onInstantTransfiguration = callbacks.onInstantTransfiguration || null;
      this.mahitoOrbSpawned = false;

      this.patternName = this.forcePattern || this._pickPattern(phase);
      this.isSoulAttack = this.bossId === 'mahito';
      this.duration =
        this.patternName === 'SUKUNA_SHRINE_PUNISH'
          ? 5.2
          : this.bossId === 'sukuna_boss'
          ? Math.min(11.5, 7.2 + this.survivalTime / 35)
          : phase === 4
          ? 10.5
          : phase === 3
          ? 9.0
          : phase === 2
          ? 8.2
          : 7.2;

      this._setupPattern(arena);
      return this.patternName;
    }

    interruptWithDismantle() {
      if (!this.active) return;
      for (const b of this.bullets) {
        this.particles.spawnBurst(b.x, b.y, 6, ['#ff1e3c', '#ffffff', '#120509'], 80, 260, 0.35, 3);
      }
      this.active = false;
      this.bullets = [];
      this.telegraphs = [];
      this.emitters = [];
      this.slashZones = [];
      this.gravityWells = [];
      this.gravityForce = { x: 0, y: 0, timer: 0 };
    }

    _pickPattern(phase) {
      let pool;
      if (this.bossId === 'sukuna_final') {
        pool = ['SUKUNA_DA_STRIKE', 'SUKUNA_DA_RUSH', 'SUKUNA_DA_TEMPEST', 'SUKUNA_WORLD_CUTTING_SLASH'];
      } else if (this.bossId === 'sukuna_mahoraga') {
        pool = this.worldSlashUnlocked
          ? ['SUKUNA_WORLD_CUTTING_SLASH', 'SUKUNA_DA_STRIKE', 'SUKUNA_DA_RUSH', 'SUKUNA_DA_TEMPEST']
          : ['SUKUNA_DA_STRIKE', 'SUKUNA_DA_RUSH', 'SUKUNA_DA_TEMPEST'];
      } else if (this.bossId === 'sukuna_unsealed') {
        pool = ['SUKUNA_DA_STRIKE', 'SUKUNA_DA_RUSH', 'SUKUNA_DA_TEMPEST'];
      } else if (this.bossId === 'sukuna_boss') {
        pool = [
          'SUKUNA_CROSS_CLEAVE',
          'SUKUNA_GRID_DISMANTLE',
          'SUKUNA_CIRCULAR_CLEAVE',
          'SUKUNA_TRIPLE_ARC',
          'SUKUNA_PINCER_SLASH',
          'SUKUNA_WORLD_CUTTING_SLASH',
          'SOUL_MANIPULATION',
          'IDLE_TRANSFIGURATION',
          'SOUL_BARRAGE',
          'YUTA_SWORD_SLASH',
          'YUTA_CURSED_BARRAGE',
          'RIKA_SLAM',
          'RIKA_GRASP',
          'PROJECTION_SORCERY',
          'HIGH_SPEED_ASSAULT',
          'CHOSO_BLOOD_PIERCING',
          'CHOSO_BLOOD_WHIP',
          'KENJAKU_CURSED_SPREAD',
          'KENJAKU_GRAVITY_WELL',
          'KENJAKU_UZUMAKI_SPIRAL'
        ];
      } else if (this.bossId === 'kenjaku') {
        if (phase === 1) {
          pool = ['KENJAKU_CURSED_SPREAD', 'KENJAKU_DELAYED_VOLLEY', 'KENJAKU_TARGETED_STRIKE'];
        } else if (phase === 2) {
          pool = ['KENJAKU_GRAVITY_WELL', 'KENJAKU_DOWNWARD_PRESSURE', 'KENJAKU_GRAVITY_ORBS'];
        } else if (phase >= 4) {
          pool = ['KENJAKU_TRUE_UZUMAKI'];
        } else {
          pool = ['KENJAKU_UZUMAKI_SPIRAL', 'KENJAKU_UZUMAKI_BARRAGE', 'KENJAKU_FINAL_UZUMAKI'];
        }
      } else if (this.bossId === 'choso') {
        if (phase === 1) {
          pool = [
            'CHOSO_BLOOD_PIERCING',
            'CHOSO_BLOOD_BARRAGE',
            'CHOSO_CONVERGENCE_SHOT',
            'CHOSO_BLOOD_WHIP',
            'CHOSO_BLOOD_ORBS'
          ];
        } else if (phase === 2) {
          pool = [
            'CHOSO_CROSS_MANIPULATION',
            'CHOSO_CONVERGENCE_SHOT',
            'CHOSO_BLOOD_WHIP',
            'CHOSO_BLOOD_BARRAGE'
          ];
        } else {
          pool = [
            'CHOSO_PIERCING_BLOOD',
            'CHOSO_CRIMSON_STORM',
            'CHOSO_CROSS_MANIPULATION',
            'CHOSO_PIERCING_BLOOD'
          ];
        }
      } else if (this.bossId === 'naoya') {
        if (phase === 1) {
          pool = ['PROJECTION_SORCERY', 'HIGH_SPEED_ASSAULT', 'ZENIN_SPEED', 'PROJECTION_BARRAGE'];
        } else if (phase === 2) {
          pool = ['HIGH_SPEED_ASSAULT', 'ZENIN_SPEED', 'PROJECTION_BARRAGE', 'PROJECTION_SORCERY'];
        } else {
          pool = ['MAXIMUM_SPEED', 'PROJECTION_BARRAGE', 'ZENIN_SPEED', 'MAXIMUM_SPEED'];
        }
      } else if (this.bossId === 'yuta') {
        if (phase === 1) {
          pool = ['YUTA_SWORD_SLASH', 'YUTA_DOUBLE_SLASH', 'YUTA_CURSED_STRIKE', 'YUTA_PRECISION_BARRAGE'];
        } else if (phase === 2) {
          pool = ['RIKA_SLAM', 'RIKA_GRASP', 'YUTA_CURSED_BARRAGE', 'SWORD_AND_RIKA'];
        } else {
          pool = ['SWORD_AND_RIKA', 'RIKA_SLAM', 'RIKA_GRASP', 'YUTA_CURSED_BARRAGE'];
        }
      } else {
        if (phase === 1) {
          pool = ['SOUL_MANIPULATION', 'IDLE_TRANSFIGURATION', 'TRANSFIGURED_HUMANS', 'SOUL_BARRAGE'];
        } else if (phase === 2) {
          pool = ['IDLE_TRANSFIGURATION', 'TRANSFIGURED_HUMANS', 'SOUL_BARRAGE', 'SOUL_MANIPULATION'];
        } else {
          pool = ['DOMAIN_EXPANSION', 'SOUL_BARRAGE', 'IDLE_TRANSFIGURATION', 'DOMAIN_EXPANSION'];
        }
      }
      const filtered = pool.filter((p) => p !== this.lastPattern);
      const choice = filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
      this.lastPattern = choice;
      return choice;
    }

    getPatternDisplayName() {
      const map = {
        SOUL_MANIPULATION: 'SOUL MANIPULATION',
        IDLE_TRANSFIGURATION: 'IDLE TRANSFIGURATION',
        TRANSFIGURED_HUMANS: 'TRANSFIGURED HUMANS',
        SOUL_BARRAGE: 'SOUL BARRAGE',
        DOMAIN_EXPANSION: 'SELF-EMBODIMENT OF PERFECTION',
        YUTA_SWORD_SLASH: 'SWORD SLASH',
        YUTA_DOUBLE_SLASH: 'DOUBLE SLASH',
        YUTA_CURSED_STRIKE: 'CURSED ENERGY STRIKE',
        YUTA_PRECISION_BARRAGE: 'PRECISION BARRAGE',
        RIKA_SLAM: "RIKA'S SLAM",
        RIKA_GRASP: "RIKA'S GRASP",
        YUTA_CURSED_BARRAGE: 'CURSED ENERGY BARRAGE',
        SWORD_AND_RIKA: 'SWORD & RIKA COMBINATION',
        PROJECTION_SORCERY: 'PROJECTION SORCERY',
        HIGH_SPEED_ASSAULT: 'HIGH-SPEED ASSAULT',
        ZENIN_SPEED: 'ZENIN SPEED',
        PROJECTION_BARRAGE: 'PROJECTION BARRAGE',
        MAXIMUM_SPEED: 'MAXIMUM SPEED',
        CHOSO_BLOOD_PIERCING: 'BLOOD PIERCING',
        CHOSO_BLOOD_BARRAGE: 'BLOOD BARRAGE',
        CHOSO_CONVERGENCE_SHOT: 'CONVERGENCE SHOT',
        CHOSO_BLOOD_WHIP: 'BLOOD WHIP',
        CHOSO_BLOOD_ORBS: 'BLOOD ORBS',
        CHOSO_CROSS_MANIPULATION: 'CRIMSON CROSS',
        CHOSO_PIERCING_BLOOD: 'PIERCING BLOOD',
        CHOSO_CRIMSON_STORM: 'CRIMSON STORM',
        KENJAKU_CURSED_SPREAD: 'CURSED TECHNIQUE: SPREAD',
        KENJAKU_DELAYED_VOLLEY: 'DELAYED CURSE VOLLEY',
        KENJAKU_TARGETED_STRIKE: 'CALCULATED STRIKE',
        KENJAKU_GRAVITY_WELL: 'ANTI-GRAVITY: WELL',
        KENJAKU_DOWNWARD_PRESSURE: 'GRAVITY PRESSURE',
        KENJAKU_GRAVITY_ORBS: 'GRAVITY ORBIT',
        KENJAKU_UZUMAKI_SPIRAL: 'MAXIMUM: UZUMAKI',
        KENJAKU_UZUMAKI_BARRAGE: 'UZUMAKI BARRAGE',
        KENJAKU_FINAL_UZUMAKI: 'CONCENTRATED UZUMAKI',
        KENJAKU_TRUE_UZUMAKI: 'TRUE UZUMAKI',
        SUKUNA_CROSS_CLEAVE: 'CLEAVE: CROSS',
        SUKUNA_GRID_DISMANTLE: 'DISMANTLE: LATTICE',
        SUKUNA_CIRCULAR_CLEAVE: 'MALEVOLENT CLEAVE RING',
        SUKUNA_TRIPLE_ARC: 'TRIPLE CRESCENT SLASH',
        SUKUNA_PINCER_SLASH: 'PINCER GUILLOTINE',
        SUKUNA_WORLD_CUTTING_SLASH: 'WORLD CUTTING SLASH',
        SUKUNA_DA_STRIKE: 'DOMAIN AMPLIFICATION: SURGE',
        SUKUNA_DA_RUSH: 'DOMAIN AMPLIFICATION: BARRAGE',
        SUKUNA_DA_TEMPEST: 'DOMAIN AMPLIFICATION: TEMPEST',
        SUKUNA_SHRINE_PUNISH: 'MALEVOLENT SHRINE',
        MAHORAGA_WHEEL_BARRAGE: 'MAHORAGA: DHARMA BARRAGE',
        MAHORAGA_SWORD_SWEEP: 'MAHORAGA: SWORD OF EXTERMINATION',
        MAHORAGA_ADAPTIVE_ORBS: 'MAHORAGA: ADAPTIVE SURGE'
      };
      return map[this.patternName] || 'CURSED ATTACK';
    }

    _setupPattern(arena) {
      // Initial gentle telegraph setup per pattern
      if (
        this.patternName === 'SOUL_BARRAGE' ||
        this.patternName === 'YUTA_CURSED_BARRAGE' ||
        this.patternName === 'PROJECTION_BARRAGE' ||
        this.patternName === 'CHOSO_CRIMSON_STORM' ||
        this.patternName === 'KENJAKU_UZUMAKI_SPIRAL' ||
        this.patternName === 'KENJAKU_TRUE_UZUMAKI' ||
        this.patternName === 'SUKUNA_DA_RUSH'
      ) {
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 42;
        if (this.patternName === 'KENJAKU_UZUMAKI_SPIRAL') {
          this.gravityWells.push({ x: cx, y: cy + 35, strength: 62, radius: 130, life: this.duration });
        } else if (this.patternName === 'KENJAKU_TRUE_UZUMAKI') {
          this.gravityWells.push({ x: cx, y: arena.y + arena.h / 2, strength: 42, radius: 130, life: this.duration });
        }
        this.telegraphs.push({
          type: 'circle',
          x: cx,
          y: cy,
          radius: 20,
          timer: 0.65,
          maxTimer: 0.65,
          color:
            this.patternName === 'SUKUNA_DA_RUSH'
              ? '#7dd3fc'
              : this.bossId === 'kenjaku'
              ? '#9333ea'
              : this.bossId === 'choso'
              ? '#ef4444'
              : this.bossId === 'mahito'
              ? '#c084fc'
              : '#38bdf8',
          onTrigger: () => {
            this.emitters.push({
              type: 'spiral',
              x: cx,
              y: cy,
              angle: Math.random() * Math.PI * 2,
              fireTimer: 0
            });
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'DOMAIN_EXPANSION') {
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + arena.h / 2;
        this.telegraphs.push({
          type: 'ringWarning',
          x: cx,
          y: cy,
          radius: Math.min(arena.w, arena.h) * 0.42,
          timer: 0.7,
          maxTimer: 0.7,
          color: '#f43f5e',
          onTrigger: () => {
            this.audio.playBulletFire(1.2);
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_BLOOD_PIERCING') {
        this.spawnClock = Math.max(0.48, 0.8 - this.phase * 0.12);
        const shots = this.phase >= 2 ? 3 : 2;
        for (let i = 0; i < shots; i++) {
          const pt = this._randomPerimeterPoint(arena, 22);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (i - (shots - 1) / 2) * 0.12;
          const spd = 235 + this.phase * 35;
          this.telegraphs.push({
            type: 'line',
            x1: pt.x,
            y1: pt.y,
            x2: pt.x + Math.cos(ang) * 160,
            y2: pt.y + Math.sin(ang) * 160,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#ef4444',
            onTrigger: () => {
              this.audio.playBulletFire(0.5);
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: 6.5,
                damage: 14 + this.phase * 3,
                color: '#dc2626',
                coreColor: '#fecaca'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_BLOOD_BARRAGE') {
        this.spawnClock = Math.max(0.68, 1.05 - this.phase * 0.12);
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 30;
        const count = 8 + this.phase * 2;
        const spd = 165 + this.phase * 25;
        this.audio.playBulletFire(0.7);
        for (let k = 0; k < count; k++) {
          const ang = this.waveCount * 0.36 + (Math.PI * 2 * k) / count;
          if (this.waveCount % 2 === 0 && Math.abs(ang - Math.PI / 2) < 0.35) continue;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 6.5,
            damage: 14 + this.phase * 3,
            color: '#b91c1c',
            coreColor: '#ffffff'
          });
        }
      } else if (this.patternName === 'CHOSO_CONVERGENCE_SHOT') {
        this.spawnClock = 1.05;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 0;
        const sx = fromLeft ? arena.x - 14 : arena.x + arena.w + 14;
        const sy = arena.y + 42 + Math.random() * (arena.h - 84);
        const ang = Math.atan2(this.soul.y - sy, this.soul.x - sx);
        this.telegraphs.push({
          type: 'line',
          x1: sx,
          y1: sy,
          x2: sx + Math.cos(ang) * 140,
          y2: sy + Math.sin(ang) * 140,
          timer: 0.48,
          maxTimer: 0.48,
          color: '#f87171',
          onTrigger: () => {
            this.audio.playConvergence();
            this._spawnBullet({
              kind: 'convOrb',
              x: sx,
              y: sy,
              vx: Math.cos(ang) * 165,
              vy: Math.sin(ang) * 165,
              radius: 10.5,
              damage: 16 + this.phase * 3,
              color: '#991b1b',
              coreColor: '#ffffff',
              splitAt: 0.72,
              life: 3.5
            });
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_BLOOD_WHIP') {
        this.spawnClock = 0.85;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 1;
        const baseY = arena.y + 40 + Math.random() * (arena.h - 80);
        const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
        const dir = fromLeft ? 1 : -1;
        for (let k = 0; k < 4; k++) {
          const delay = 0.35 + k * 0.08;
          const sy = Math.max(arena.y + 20, Math.min(arena.y + arena.h - 20, baseY + (k - 1.5) * 18));
          this.telegraphs.push({
            type: 'handWarn',
            x: sx,
            y: sy,
            timer: delay,
            maxTimer: delay,
            color: '#ef4444',
            onTrigger: () => {
              if (k === 0) this.audio.playBulletFire(0.8);
              this._spawnBullet({
                kind: 'bloodCurve',
                x: sx,
                y: sy,
                vx: dir * (205 + this.phase * 25),
                vy: (k % 2 === 0 ? 1 : -1) * 55,
                curveRate: dir * (k % 2 === 0 ? 0.65 : -0.65),
                radius: 7,
                damage: 14 + this.phase * 3,
                color: '#ef4444',
                coreColor: '#fee2e2',
                life: 3.2
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_BLOOD_ORBS') {
        this.spawnClock = 0.75;
        this.waveCount++;
        const pt = this._randomPerimeterPoint(arena, 18);
        const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
        const spd = 175 + this.phase * 25;
        this.audio.playBulletFire(0.4);
        for (let s = -1; s <= 1; s++) {
          const a = ang + s * 0.25;
          this._spawnBullet({
            kind: 'bloodCurve',
            x: pt.x,
            y: pt.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            curveRate: s * 0.75,
            radius: 7.5,
            damage: 14 + this.phase * 2,
            color: '#dc2626',
            coreColor: '#fecaca',
            life: 3.6
          });
        }
      } else if (this.patternName === 'CHOSO_CROSS_MANIPULATION') {
        this.spawnClock = 1.05;
        this.waveCount++;
        const isHoriz = this.waveCount % 2 === 1;
        const count = 4;
        const safe = Math.floor(Math.random() * count);
        for (let i = 0; i < count; i++) {
          if (i === safe) continue;
          const sx = isHoriz ? arena.x - 16 : arena.x + 36 + (i * (arena.w - 72)) / (count - 1);
          const sy = isHoriz ? arena.y + 30 + (i * (arena.h - 60)) / (count - 1) : arena.y - 16;
          const delay = 0.45 + (i === count - 1 ? 0.16 : 0); // subtle staggered hesitation
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: isHoriz ? arena.x + arena.w + 20 : sx,
            y2: isHoriz ? sy : arena.y + arena.h + 20,
            timer: delay,
            maxTimer: delay,
            color: '#ef4444',
            onTrigger: () => {
              this.audio.playBulletFire(0.6);
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx: isHoriz ? 225 : 0,
                vy: isHoriz ? 0 : 210,
                radius: 7.5,
                damage: 17,
                color: '#dc2626',
                coreColor: '#ffffff',
                life: 3.0
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_PIERCING_BLOOD') {
        this.spawnClock = 1.05;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 0;
        const sy = Math.max(arena.y + 24, Math.min(arena.y + arena.h - 24, this.soul.y + (Math.random() - 0.5) * 32));
        const x1 = fromLeft ? arena.x - 12 : arena.x + arena.w + 12;
        const x2 = fromLeft ? arena.x + arena.w + 12 : arena.x - 12;
        this.telegraphs.push({
          type: 'line',
          x1,
          y1: sy,
          x2,
          y2: sy,
          timer: 0.62,
          maxTimer: 0.62,
          color: '#ff1e3c',
          onTrigger: () => {
            this.audio.playPiercingBlood();
            this.particles.triggerShake(10, 0.22);
            this._spawnBullet({
              kind: 'piercingBeam',
              shape: 'line',
              x: (x1 + x2) / 2,
              y: sy,
              x1,
              y1: sy,
              x2,
              y2: sy,
              radius: 7,
              damage: 24,
              color: '#ef4444',
              coreColor: '#ffffff',
              life: 0.26
            });
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_CRIMSON_STORM') {
        this.spawnClock = 0.78;
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 38;
        const count = 12;
        const safeIdx = Math.floor(Math.random() * count);
        this.audio.playBulletFire(1.0);
        for (let k = 0; k < count; k++) {
          if (k === safeIdx || k === (safeIdx + 1) % count) continue;
          const ang = this.waveCount * 0.3 + (Math.PI * 2 * k) / count;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 205,
            vy: Math.sin(ang) * 205,
            radius: 6.5,
            damage: 20,
            color: '#ef4444',
            coreColor: '#ffffff'
          });
        }
      } else if (this.patternName === 'KENJAKU_CURSED_SPREAD') {
        this.spawnClock = 0.78;
        this.waveCount++;
        const pt = this._randomPerimeterPoint(arena, 20);
        const aim = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
        this.telegraphs.push({
          type: 'line',
          x1: pt.x,
          y1: pt.y,
          x2: pt.x + Math.cos(aim) * 140,
          y2: pt.y + Math.sin(aim) * 140,
          timer: 0.48,
          maxTimer: 0.48,
          color: '#a78bfa',
          onTrigger: () => {
            this.audio.playBulletFire(0.5);
            for (let s = -2; s <= 2; s++) {
              const ang = aim + s * 0.16;
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * 185,
                vy: Math.sin(ang) * 185,
                radius: 6.5,
                damage: 14,
                color: '#9333ea',
                coreColor: '#ede9fe'
              });
            }
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_DELAYED_VOLLEY') {
        this.spawnClock = 0.95;
        this.waveCount++;
        for (let i = 0; i < 4; i++) {
          const sx = arena.x + 40 + (i * (arena.w - 80)) / 3;
          const sy = arena.y - 16;
          const delay = 0.4 + i * 0.12;
          const aim = Math.atan2(this.soul.y - sy, this.soul.x - sx);
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: sx + Math.cos(aim) * 140,
            y2: sy + Math.sin(aim) * 140,
            timer: delay,
            maxTimer: delay,
            color: '#c4b5fd',
            onTrigger: () => {
              this.audio.playBulletFire(0.4);
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx: Math.cos(aim) * 215,
                vy: Math.sin(aim) * 215,
                radius: 7,
                damage: 14,
                color: '#7c3aed',
                coreColor: '#ffffff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_TARGETED_STRIKE') {
        this.spawnClock = 0.72;
        const shots = 3;
        for (let i = 0; i < shots; i++) {
          const pt = this._randomPerimeterPoint(arena, 22);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (i - 1) * 0.12;
          this.telegraphs.push({
            type: 'line',
            x1: pt.x,
            y1: pt.y,
            x2: pt.x + Math.cos(ang) * 160,
            y2: pt.y + Math.sin(ang) * 160,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#a78bfa',
            onTrigger: () => {
              this.audio.playBulletFire(0.6);
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * 230,
                vy: Math.sin(ang) * 230,
                radius: 7,
                damage: 15,
                color: '#6d28d9',
                coreColor: '#ffffff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_GRAVITY_WELL') {
        this.spawnClock = 1.25;
        this.waveCount++;
        const gx = arena.x + 70 + Math.random() * (arena.w - 140);
        const gy = arena.y + 55 + Math.random() * (arena.h - 110);
        this.telegraphs.push({
          type: 'circle',
          x: gx,
          y: gy,
          radius: 42,
          timer: 0.55,
          maxTimer: 0.55,
          color: '#818cf8',
          onTrigger: () => {
            this.audio.playGravityPulse();
            this.gravityWells.push({ x: gx, y: gy, strength: 88, radius: 145, life: 2.3 });
            const count = 8;
            for (let k = 0; k < count; k++) {
              const ang = (Math.PI * 2 * k) / count + this.waveCount * 0.25;
              this._spawnBullet({
                kind: 'orb',
                x: gx,
                y: gy,
                vx: Math.cos(ang) * 155,
                vy: Math.sin(ang) * 155,
                radius: 6.5,
                damage: 16,
                color: '#4f46e5',
                coreColor: '#e0e7ff'
              });
            }
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_DOWNWARD_PRESSURE') {
        this.spawnClock = 1.15;
        this.waveCount++;
        this.audio.playGravityPulse();
        this.gravityForce = { x: 0, y: 92, timer: 0.75 };
        this.particles.triggerShake(8, 0.25);
        // Horizontal lanes leaving top & middle gaps so player can jump/recover against downward pull
        const rows = 4;
        const safe = Math.floor(Math.random() * 2); // Keep upper gap accessible
        const fromLeft = this.waveCount % 2 === 0;
        for (let r = 0; r < rows; r++) {
          if (r === safe) continue;
          const sy = arena.y + 28 + (r * (arena.h - 56)) / (rows - 1);
          const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: fromLeft ? arena.x + arena.w + 20 : arena.x - 20,
            y2: sy,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#818cf8',
            onTrigger: () => {
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx: fromLeft ? 215 : -215,
                vy: 0,
                radius: 7,
                damage: 17,
                color: '#312e81',
                coreColor: '#c7d2fe',
                life: 3.0
              });
            }
          });
        }
      } else if (this.patternName === 'KENJAKU_GRAVITY_ORBS') {
        this.spawnClock = 0.88;
        this.waveCount++;
        const pt = this._randomPerimeterPoint(arena, 18);
        const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
        this.audio.playBulletFire(0.7);
        for (let s = -1; s <= 1; s++) {
          const a = ang + s * 0.24;
          this._spawnBullet({
            kind: 'bloodCurve',
            x: pt.x,
            y: pt.y,
            vx: Math.cos(a) * 185,
            vy: Math.sin(a) * 185,
            curveRate: s * 0.75,
            radius: 7.5,
            damage: 16,
            color: '#6366f1',
            coreColor: '#ffffff',
            life: 3.5
          });
        }
      } else if (this.patternName === 'KENJAKU_UZUMAKI_SPIRAL') {
        this.spawnClock = 0.95;
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 42;
        const count = 10;
        const safe = Math.floor(Math.random() * count);
        this.audio.playBulletFire(1.0);
        for (let k = 0; k < count; k++) {
          if (k === safe || k === (safe + 1) % count) continue;
          const ang = this.waveCount * 0.32 + (Math.PI * 2 * k) / count;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 195,
            vy: Math.sin(ang) * 195,
            radius: 7,
            damage: 20,
            color: '#9333ea',
            coreColor: '#f3e8ff'
          });
        }
      } else if (this.patternName === 'KENJAKU_UZUMAKI_BARRAGE') {
        this.spawnClock = 0.76;
        this.waveCount++;
        if (this.waveCount % 2 === 1) {
          this.audio.playGravityPulse();
          this.gravityForce = { x: 0, y: 78, timer: 0.55 };
        }
        const shots = 4;
        for (let i = 0; i < shots; i++) {
          const pt = this._randomPerimeterPoint(arena, 20);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (i - 1.5) * 0.14;
          this.telegraphs.push({
            type: 'line',
            x1: pt.x,
            y1: pt.y,
            x2: pt.x + Math.cos(ang) * 150,
            y2: pt.y + Math.sin(ang) * 150,
            timer: 0.45,
            maxTimer: 0.45,
            color: '#a78bfa',
            onTrigger: () => {
              this.audio.playBulletFire(0.9);
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * 235,
                vy: Math.sin(ang) * 235,
                radius: 7,
                damage: 20,
                color: '#7e22ce',
                coreColor: '#ffffff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_FINAL_UZUMAKI') {
        this.spawnClock = 0.85;
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + arena.h / 2;
        if (this.waveCount === 1) {
          this.gravityWells.push({ x: cx, y: cy, strength: 75, radius: 160, life: this.duration - 1.2 });
        }
        const count = 14;
        const gap = Math.floor(Math.random() * count);
        this.audio.playBulletFire(1.1);
        for (let i = 0; i < count; i++) {
          if (i === gap || i === (gap + 1) % count || i === (gap + 2) % count) continue;
          const ang = (Math.PI * 2 * i) / count + this.waveCount * 0.25;
          const px = cx + Math.cos(ang) * (arena.w * 0.56);
          const py = cy + Math.sin(ang) * (arena.h * 0.56);
          this._spawnBullet({
            kind: 'orb',
            x: px,
            y: py,
            vx: -Math.cos(ang) * 165,
            vy: -Math.sin(ang) * 165,
            radius: 6.5,
            damage: 21,
            color: i % 2 === 0 ? '#9333ea' : '#4f46e5',
            coreColor: '#ffffff',
            life: 2.6
          });
        }
      }
    }

    _spawnBullet(opts) {
      if (this.bullets.length >= 340 && !opts.instantKill) return;
      this.bullets.push({
        active: true,
        kind: opts.kind || 'orb', // 'orb', 'hand', 'human', 'shard'
        shape: opts.shape || 'circle',
        x: opts.x,
        y: opts.y,
        x1: opts.x1 || 0,
        y1: opts.y1 || 0,
        x2: opts.x2 || 0,
        y2: opts.y2 || 0,
        vx: opts.vx || 0,
        vy: opts.vy || 0,
        ax: opts.ax || 0,
        ay: opts.ay || 0,
        radius: opts.radius || 7,
        damage: opts.damage || 12,
        color: opts.color || '#a855f7',
        coreColor: opts.coreColor || '#f5d0fe',
        life: opts.life || 8,
        maxLife: opts.maxLife || opts.life || 8,
        age: 0,
        angle: opts.angle || 0,
        curveRate: opts.curveRate || 0,
        splitAt: opts.splitAt || 0,
        hasSplit: false,
        bounce: !!opts.bounce,
        instantKill: !!opts.instantKill,
        bypassesInfinity: !!opts.bypassesInfinity,
        isDomainAmp: !!opts.isDomainAmp,
        trackTime: opts.trackTime || 0
      });
    }

    update(dt, keys, arena) {
      if (!this.active) return;

      this.timer += dt;
      if (this.soul.invulnTimer > 0) {
        this.soul.invulnTimer = Math.max(0, this.soul.invulnTimer - dt);
      }

      // Move Player Soul
      this.soul.precision = !!(keys['ShiftLeft'] || keys['ShiftRight'] || keys['key:shift']);
      let mx = 0;
      let my = 0;
      if (keys['ArrowLeft'] || keys['KeyA'] || keys['key:arrowleft'] || keys['key:a']) mx -= 1;
      if (keys['ArrowRight'] || keys['KeyD'] || keys['key:arrowright'] || keys['key:d']) mx += 1;
      if (keys['ArrowUp'] || keys['KeyW'] || keys['key:arrowup'] || keys['key:w']) my -= 1;
      if (keys['ArrowDown'] || keys['KeyS'] || keys['key:arrowdown'] || keys['key:s']) my += 1;

      if (mx !== 0 && my !== 0) {
        const inv = 1 / Math.SQRT2;
        mx *= inv;
        my *= inv;
      }

      const spd = this.soul.precision ? this.soul.slowSpeed : this.soul.speed;
      this.soul.x += mx * spd * dt;
      this.soul.y += my * spd * dt;

      // Apply active Gravity Wells & Gravity Pulses (Kenjaku Phase 2 & 3)
      for (let i = this.gravityWells.length - 1; i >= 0; i--) {
        const gw = this.gravityWells[i];
        gw.life -= dt;
        const dx = gw.x - this.soul.x;
        const dy = gw.y - this.soul.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6 && dist < gw.radius) {
          const pull = gw.strength * (1 - dist / gw.radius) + 22;
          this.soul.x += (dx / dist) * pull * dt;
          this.soul.y += (dy / dist) * pull * dt;
        }
        if (gw.life <= 0) this.gravityWells.splice(i, 1);
      }

      if (this.gravityForce.timer > 0) {
        this.gravityForce.timer = Math.max(0, this.gravityForce.timer - dt);
        this.soul.x += this.gravityForce.x * dt;
        this.soul.y += this.gravityForce.y * dt;
        if (this.gravityForce.timer === 0) {
          this.gravityForce.x = 0;
          this.gravityForce.y = 0;
        }
      }

      const pad = 14;
      const minX = arena.x + pad;
      const maxX = Math.max(minX, arena.x + arena.w - pad);
      const minY = arena.y + pad;
      const maxY = Math.max(minY, arena.y + arena.h - pad);
      this.soul.x = Math.max(minX, Math.min(maxX, this.soul.x));
      this.soul.y = Math.max(minY, Math.min(maxY, this.soul.y));

      // Pattern Spawners (stop spawning new waves 1.1s before end so screen clears cleanly)
      if (this.timer < this.duration - 1.15) {
        this._updateSpawners(dt, arena);
      }

      // Update Telegraphs
      for (let i = this.telegraphs.length - 1; i >= 0; i--) {
        const tg = this.telegraphs[i];
        tg.timer -= dt;
        if (tg.timer <= 0) {
          if (tg.onTrigger) tg.onTrigger();
          this.telegraphs.splice(i, 1);
        }
      }

      // Update Emitters
      for (const em of this.emitters) {
        this._updateEmitter(em, dt, arena);
      }

      // Update Sukuna 6 Slashing Hazard Zones
      for (let i = this.slashZones.length - 1; i >= 0; i--) {
        const sz = this.slashZones[i];
        if (sz.warnTimer > 0) {
          sz.warnTimer -= dt;
          if (sz.warnTimer <= 0) {
            if (sz.isDomainAmp) {
              this.audio.playDomainAmpImpact();
              this.particles.triggerShake(11, 0.24);
            } else if (sz.bypassesInfinity) {
              this.audio.playWorldCuttingSlash();
              this.particles.triggerShake(16, 0.36);
            } else {
              this.audio.playDismantleSlash();
              this.particles.triggerShake(8, 0.2);
            }
            if (sz.shape === 'line') {
              this.particles.addSlash(
                sz.x1,
                sz.y1,
                sz.x2,
                sz.y2,
                0.25,
                sz.bypassesInfinity ? 7 : 5,
                sz.bypassesInfinity ? '#ffffff' : '#ff1e3c'
              );
            } else if (sz.shape === 'circle') {
              this.particles.spawnRing(sz.x, sz.y, sz.radius, '#ff1e3c', 5, 0.28);
            }
            let hit = false;
            if (sz.shape === 'line') {
              const dSq = this.collision.pointSegmentDistSq(this.soul.x, this.soul.y, sz.x1, sz.y1, sz.x2, sz.y2);
              const r = this.soul.radius + sz.halfW;
              hit = dSq <= r * r;
            } else if (sz.shape === 'circle') {
              hit = this.collision.circleCircle(this.soul.x, this.soul.y, this.soul.radius, sz.x, sz.y, sz.radius);
            } else if (sz.shape === 'rect') {
              hit =
                this.soul.x + this.soul.radius >= sz.x &&
                this.soul.x - this.soul.radius <= sz.x + sz.w &&
                this.soul.y + this.soul.radius >= sz.y &&
                this.soul.y - this.soul.radius <= sz.y + sz.h;
            }
            if (hit && !sz.hitDone) {
              sz.hitDone = true;
              if (this.infinityActive && !sz.bypassesInfinity) {
                this.audio.playInfinityBlock();
                this.particles.spawnDamageText(this.soul.x, this.soul.y - 16, 'INFINITY!', '#38bdf8', 13);
              } else if (this.soul.invulnTimer <= 0 || sz.bypassesInfinity) {
                this.soul.invulnTimer = 0.85;
                let dmg = sz.damage;
                if (this.soul.defending) dmg = Math.max(4, Math.floor(dmg * 0.4));
                this.audio.playPlayerHit();
                this.particles.triggerShake(10, 0.25);
                this.particles.spawnBurst(this.soul.x, this.soul.y, 18, ['#ff1e3c', '#ffffff'], 70, 240, 0.35, 4);
                this.particles.spawnDamageText(
                  this.soul.x,
                  this.soul.y - 16,
                  sz.bypassesInfinity
                    ? sz.isDomainAmp
                      ? `-${dmg} DOMAIN AMP!`
                      : `-${dmg} WORLD SLASH!`
                    : `-${dmg}`,
                  sz.bypassesInfinity ? '#ffffff' : '#ff2957',
                  15
                );
                if (this.onPlayerDamaged) this.onPlayerDamaged(dmg);
              }
            }
          }
        } else {
          sz.activeTimer -= dt;
          if (sz.activeTimer <= 0) {
            this.slashZones.splice(i, 1);
          }
        }
      }

      // Update Bullets
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.age += dt;
        b.life -= dt;

        if (b.kind === 'domainAmpOrb' && b.curveRate !== 0) {
          if (b.trackTime > 0) {
            b.trackTime -= dt;
            const toSoul = Math.atan2(this.soul.y - b.y, this.soul.x - b.x);
            const curAng = Math.atan2(b.vy, b.vx);
            let diff = toSoul - curAng;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const speed = Math.hypot(b.vx, b.vy);
            const nextAng = curAng + Math.max(-b.curveRate * dt, Math.min(b.curveRate * dt, diff));
            b.vx = Math.cos(nextAng) * speed;
            b.vy = Math.sin(nextAng) * speed;
          } else {
            const curAng = Math.atan2(b.vy, b.vx);
            const speed = Math.hypot(b.vx, b.vy);
            const nextAng = curAng + b.curveRate * dt;
            b.vx = Math.cos(nextAng) * speed;
            b.vy = Math.sin(nextAng) * speed;
          }
        }

        // Unpredictable curving for Idle Transfiguration hands, Rika claws, Blood Whip, and Mahito Orb
        if (
          (b.kind === 'hand' || b.kind === 'rikaClaw' || b.kind === 'mahitoOrb') &&
          b.curveRate !== 0
        ) {
          const toSoul = Math.atan2(this.soul.y - b.y, this.soul.x - b.x);
          const curAng = Math.atan2(b.vy, b.vx);
          let diff = toSoul - curAng;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const speed = Math.hypot(b.vx, b.vy);
          const nextAng = curAng + Math.max(-b.curveRate * dt, Math.min(b.curveRate * dt, diff));
          b.vx = Math.cos(nextAng) * speed;
          b.vy = Math.sin(nextAng) * speed;
          if (b.kind !== 'mahitoOrb') {
            b.angle = nextAng + Math.PI / 2;
          }
        } else if (b.kind === 'bloodCurve' && b.curveRate !== 0) {
          const curAng = Math.atan2(b.vy, b.vx);
          const speed = Math.hypot(b.vx, b.vy);
          const nextAng = curAng + b.curveRate * dt;
          b.vx = Math.cos(nextAng) * speed;
          b.vy = Math.sin(nextAng) * speed;
        }

        // Splitting for Transfigured Humans & Choso Convergence Shots
        if (
          (b.kind === 'human' || b.kind === 'convOrb') &&
          b.splitAt > 0 &&
          !b.hasSplit &&
          b.age >= b.splitAt
        ) {
          b.hasSplit = true;
          const isConv = b.kind === 'convOrb';
          this.particles.spawnBurst(
            b.x,
            b.y,
            10,
            isConv ? ['#ef4444', '#ffffff'] : ['#c084fc', '#f43f5e'],
            40,
            140,
            0.3,
            3
          );
          this.audio.playBulletFire(0.5);
          const base = isConv ? 0 : Math.PI / 4;
          const count = isConv ? 4 : this.phase >= 2 ? 4 : 3;
          for (let k = 0; k < count; k++) {
            const ang = base + (Math.PI * 2 * k) / count;
            const s = isConv ? 165 + this.phase * 25 : 145 + (this.phase - 1) * 28;
            this._spawnBullet({
              kind: 'shard',
              x: b.x,
              y: b.y,
              vx: Math.cos(ang) * s,
              vy: Math.sin(ang) * s,
              radius: 5.5,
              damage: isConv ? 14 + this.phase * 2 : 11 + this.phase * 2,
              color: isConv ? '#ef4444' : '#f43f5e',
              coreColor: isConv ? '#fecaca' : '#ffe4e6',
              life: 3.5
            });
          }
        }

        b.vx += b.ax * dt;
        b.vy += b.ay * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.bounce) {
          const bPad = b.kind === 'mahitoOrb' ? b.radius : 12;
          if (b.x < arena.x + bPad) {
            b.x = arena.x + bPad;
            b.vx = Math.abs(b.vx);
          } else if (b.x > arena.x + arena.w - bPad) {
            b.x = arena.x + arena.w - bPad;
            b.vx = -Math.abs(b.vx);
          }
          if (b.y < arena.y + bPad) {
            b.y = arena.y + bPad;
            b.vy = Math.abs(b.vy);
          } else if (b.y > arena.y + arena.h - bPad) {
            b.y = arena.y + arena.h - bPad;
            b.vy = -Math.abs(b.vy);
          }
        }

        const margin = 90;
        const outOfBounds =
          b.shape !== 'line' &&
          (b.x < arena.x - margin ||
            b.x > arena.x + arena.w + margin ||
            b.y < arena.y - margin ||
            b.y > arena.y + arena.h + margin);
        if (b.life <= 0 || outOfBounds) {
          if (b.kind === 'mahitoOrb') {
            this.particles.spawnBurst(b.x, b.y, 24, ['#a855f7', '#1e0b36', '#f43f5e'], 60, 220, 0.55, 4);
            this.particles.spawnDamageText(b.x, b.y - 16, 'ORB DISSIPATED', '#c084fc', 12);
          }
          this.bullets.splice(i, 1);
        }
      }

      // Instant Transfiguration Check (Mahito Orb bypasses invuln frames & Defend)
      const instantHit = this.collision.checkInstantKillHit(this.soul, this.bullets);
      if (instantHit) {
        this.active = false;
        this.bullets = [];
        this.telegraphs = [];
        this.emitters = [];
        this.gravityWells = [];
        this.gravityForce = { x: 0, y: 0, timer: 0 };
        if (this.onInstantTransfiguration) {
          this.onInstantTransfiguration(this.soul.x, this.soul.y);
        }
        return;
      }

      // Infinity Barrier Deflection for normal bullets
      if (this.infinityActive) {
        const sx = this.soul.x;
        const sy = this.soul.y;
        for (const b of this.bullets) {
          if (!b.active || b.bypassesInfinity || b.instantKill) continue;
          if (b.deflectCooldown > 0) {
            b.deflectCooldown -= dt;
            continue;
          }
          const dx = b.x - sx;
          const dy = b.y - sy;
          const hitR = b.radius + 18;
          const dSq = dx * dx + dy * dy;
          if (dSq <= hitR * hitR) {
            const dist = Math.sqrt(dSq) || 1;
            const nx = dx / dist;
            const ny = dy / dist;
            const spd = Math.hypot(b.vx, b.vy) || 160;
            b.vx = nx * spd;
            b.vy = ny * spd;
            b.x = sx + nx * (hitR + 4);
            b.y = sy + ny * (hitR + 4);
            b.deflectCooldown = 0.16;
            b.color = '#38bdf8';
            b.coreColor = '#ffffff';
            this.audio.playInfinityBlock();
            this.particles.spawnBurst(b.x, b.y, 4, ['#38bdf8', '#ffffff'], 40, 140, 0.25, 3);
          }
        }
      }

      // Collision Check
      const hitBullet = this.collision.checkSoulHit(this.soul, this.bullets, this.infinityActive);
      if (hitBullet) {
        this.soul.invulnTimer = 1.05;
        let dmg = hitBullet.damage;
        if (this.soul.defending) {
          dmg = Math.max(3, Math.floor(dmg * 0.4));
        }
        if (hitBullet.isDomainAmp) {
          this.audio.playDomainAmpImpact();
          this.particles.triggerShake(9, 0.24);
          this.particles.spawnBurst(this.soul.x, this.soul.y, 18, ['#7dd3fc', '#38bdf8', '#ffffff'], 80, 240, 0.36, 4);
          this.particles.spawnDamageText(
            this.soul.x,
            this.soul.y - 16,
            this.soul.defending ? `-${dmg} DA GUARD` : `-${dmg} DA!`,
            '#7dd3fc',
            14
          );
        } else {
          this.audio.playPlayerHit();
          this.particles.triggerShake(7, 0.22);
          this.particles.spawnBurst(this.soul.x, this.soul.y, 16, ['#ff2957', '#ffffff', '#a855f7'], 70, 210, 0.35, 4);
          this.particles.spawnDamageText(
            this.soul.x,
            this.soul.y - 16,
            this.soul.defending ? `-${dmg} GUARD` : `-${dmg}`,
            this.soul.defending ? '#38bdf8' : '#ff2957',
            14
          );
        }
        if (this.onPlayerDamaged) {
          this.onPlayerDamaged(dmg);
        }
      }

      // End Pattern
      if (this.timer >= this.duration) {
        this.active = false;
        this.bullets = [];
        this.telegraphs = [];
        this.emitters = [];
        this.slashZones = [];
        this.gravityWells = [];
        this.gravityForce = { x: 0, y: 0, timer: 0 };
        if (this.onPatternEnd) this.onPatternEnd();
      }
    }

    _updateSpawners(dt, arena) {
      const rushScale = this.bossId === 'sukuna_boss' ? 1 + Math.min(0.85, this.survivalTime / 90) : 1;
      this.spawnClock -= dt * rushScale;
      if (this.spawnClock > 0) return;

      const rageBoost = 1 + (1 - this.hpRatio) * 0.35;

      if (this.patternName === 'SOUL_MANIPULATION') {
        this.spawnClock = Math.max(0.45, 0.88 - this.phase * 0.14);
        this.waveCount++;

        const shots = this.phase === 1 ? 3 : this.phase === 2 ? 4 : 5;
        for (let i = 0; i < shots; i++) {
          const pt = this._randomPerimeterPoint(arena, 24);
          const aimAng = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
          const spread = (i - (shots - 1) / 2) * 0.18;
          const ang = aimAng + spread;
          const speed = (165 + this.phase * 35) * rageBoost * 0.85;

          this.telegraphs.push({
            type: 'line',
            x1: pt.x,
            y1: pt.y,
            x2: pt.x + Math.cos(ang) * 140,
            y2: pt.y + Math.sin(ang) * 140,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#c084fc',
            onTrigger: () => {
              this.audio.playBulletFire(0.2);
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                radius: 7,
                damage: 11 + this.phase * 2,
                color: '#a855f7',
                coreColor: '#f3e8ff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'IDLE_TRANSFIGURATION') {
        this.spawnClock = Math.max(0.5, 0.92 - this.phase * 0.14);
        const hands = this.phase === 1 ? 2 : 3;
        for (let i = 0; i < hands; i++) {
          const pt = this._randomPerimeterPoint(arena, 18);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (Math.random() - 0.5) * 0.22;
          const speed = (185 + this.phase * 35) * (0.9 + (1 - this.hpRatio) * 0.25);
          const curve = this.phase === 1 ? 0.45 : this.phase === 2 ? 1.15 : 1.55;

          this.telegraphs.push({
            type: 'handWarn',
            x: pt.x,
            y: pt.y,
            angle: ang,
            timer: 0.52,
            maxTimer: 0.52,
            color: '#e879f9',
            onTrigger: () => {
              this.audio.playBulletFire(0.6);
              this._spawnBullet({
                kind: 'hand',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                angle: ang + Math.PI / 2,
                curveRate: curve * (Math.random() < 0.75 ? 1 : -0.6),
                radius: 11,
                damage: 13 + this.phase * 2,
                color: '#d946ef',
                life: 3.4
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'TRANSFIGURED_HUMANS') {
        this.spawnClock = Math.max(0.7, 1.18 - this.phase * 0.15);
        this.waveCount++;

        const lanes = this.phase === 1 ? 2 : 3;
        for (let i = 0; i < lanes; i++) {
          const fromTop = (this.waveCount + i) % 2 === 0;
          const sx = fromTop ? arena.x + 36 + Math.random() * (arena.w - 72) : (i % 2 === 0 ? arena.x - 10 : arena.x + arena.w + 10);
          const sy = fromTop ? arena.y - 10 : arena.y + 32 + Math.random() * (arena.h - 64);
          const tx = fromTop ? sx : (sx < arena.x + arena.w / 2 ? arena.x + arena.w + 20 : arena.x - 20);
          const ty = fromTop ? arena.y + arena.h + 20 : sy;
          const ang = Math.atan2(ty - sy, tx - sx);
          const speed = 135 + this.phase * 25;

          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: tx,
            y2: ty,
            timer: 0.55,
            maxTimer: 0.55,
            color: '#fb7185',
            onTrigger: () => {
              this.audio.playBulletFire(0.4);
              this._spawnBullet({
                kind: 'human',
                x: sx,
                y: sy,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                radius: 11,
                damage: 13 + this.phase * 2,
                splitAt: 0.75 + Math.random() * 0.45,
                life: 4.5
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'SOUL_BARRAGE') {
        // Periodic ring waves on top of emitter spiral
        this.spawnClock = Math.max(0.85, 1.45 - this.phase * 0.2);
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 42;
        const count = 8 + this.phase * 3;
        const offset = this.waveCount * 0.33;
        const spd = 145 + (1 - this.hpRatio) * 75;
        this.audio.playBulletFire(0.8);
        for (let k = 0; k < count; k++) {
          const ang = offset + (Math.PI * 2 * k) / count;
          // Leave a clear dodgeable wedge pointing down every other wave
          if (this.waveCount % 2 === 0 && Math.abs(ang - Math.PI / 2) < 0.35) continue;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 6.5,
            damage: 11 + this.phase * 2,
            color: '#8b5cf6',
            coreColor: '#ddd6fe'
          });
        }
      } else if (this.patternName === 'DOMAIN_EXPANSION') {
        // Phase 3 signature pattern: sweeping Domain hands + shrinking ring gaps
        this.spawnClock = 0.72;
        this.waveCount++;

        if (this.waveCount % 2 === 1) {
          // Interlocking left/right hand sweep with staggered vertical gap
          const gapY = arena.y + 42 + Math.random() * (arena.h - 84);
          const rows = 5;
          for (let r = 0; r < rows; r++) {
            const hy = arena.y + 24 + (r * (arena.h - 48)) / (rows - 1);
            if (Math.abs(hy - gapY) < 34) continue; // Guaranteed safe corridor!
            const fromLeft = (this.waveCount + r) % 2 === 0;
            const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
            const vx = fromLeft ? 195 : -195;

            this.telegraphs.push({
              type: 'handWarn',
              x: sx,
              y: hy,
              angle: fromLeft ? 0 : Math.PI,
              timer: 0.44,
              maxTimer: 0.44,
              color: '#f43f5e',
              onTrigger: () => {
                this._spawnBullet({
                  kind: 'hand',
                  x: sx,
                  y: hy,
                  vx,
                  vy: 0,
                  angle: fromLeft ? Math.PI / 2 : -Math.PI / 2,
                  radius: 10.5,
                  damage: 16,
                  color: '#c084fc',
                  life: 3.5
                });
              }
            });
          }
          this.audio.playTelegraph();
        } else {
          // Concentric Domain burst from center-top with clear safe gap
          const cx = arena.x + arena.w / 2;
          const cy = arena.y + 28;
          const total = 14;
          const safeIndex = Math.floor(Math.random() * total);
          this.audio.playBulletFire(1.1);
          for (let i = 0; i < total; i++) {
            if (i === safeIndex || i === (safeIndex + 1) % total) continue;
            const ang = (Math.PI * 2 * i) / total + this.waveCount * 0.25;
            this._spawnBullet({
              kind: 'orb',
              x: cx,
              y: cy,
              vx: Math.cos(ang) * 185,
              vy: Math.sin(ang) * 185,
              radius: 6.5,
              damage: 15,
              color: '#f43f5e',
              coreColor: '#ffffff'
            });
          }
        }
      } else if (this.patternName === 'YUTA_SWORD_SLASH') {
        this.spawnClock = 0.62;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 1;
        const sy = Math.max(arena.y + 24, Math.min(arena.y + arena.h - 24, this.soul.y + (Math.random() - 0.5) * 40));
        const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
        const tx = fromLeft ? arena.x + arena.w + 20 : arena.x - 20;
        const vx = fromLeft ? 285 : -285;
        this.telegraphs.push({
          type: 'line',
          x1: sx,
          y1: sy,
          x2: tx,
          y2: sy,
          timer: 0.44,
          maxTimer: 0.44,
          color: '#38bdf8',
          onTrigger: () => {
            this.audio.playKatanaSlash();
            this._spawnBullet({
              kind: 'katanaWave',
              x: sx,
              y: sy,
              vx,
              vy: 0,
              angle: fromLeft ? 0 : Math.PI,
              radius: 12,
              damage: 14,
              life: 2.5
            });
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'YUTA_DOUBLE_SLASH') {
        this.spawnClock = 0.85;
        this.waveCount++;
        for (let k = 0; k < 2; k++) {
          const fromLeft = (this.waveCount + k) % 2 === 0;
          const sy = arena.y + 34 + ((k * 0.55 + Math.random() * 0.35) * (arena.h - 68));
          const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
          const tx = fromLeft ? arena.x + arena.w + 20 : arena.x - 20;
          const vx = fromLeft ? 265 : -265;
          const delay = 0.42 + k * 0.24;
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: tx,
            y2: sy,
            timer: delay,
            maxTimer: delay,
            color: '#bae6fd',
            onTrigger: () => {
              this.audio.playKatanaSlash();
              this._spawnBullet({
                kind: 'katanaWave',
                x: sx,
                y: sy,
                vx,
                vy: 0,
                angle: fromLeft ? 0 : Math.PI,
                radius: 12,
                damage: 14,
                life: 2.6
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'YUTA_CURSED_STRIKE') {
        this.spawnClock = 0.72;
        const shots = 4;
        for (let i = 0; i < shots; i++) {
          const pt = this._randomPerimeterPoint(arena, 22);
          const aim = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (i - 1.5) * 0.14;
          const spd = 195;
          this.telegraphs.push({
            type: 'line',
            x1: pt.x,
            y1: pt.y,
            x2: pt.x + Math.cos(aim) * 120,
            y2: pt.y + Math.sin(aim) * 120,
            timer: 0.46,
            maxTimer: 0.46,
            color: '#38bdf8',
            onTrigger: () => {
              this.audio.playBulletFire(0.3);
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(aim) * spd,
                vy: Math.sin(aim) * spd,
                radius: 7,
                damage: 13,
                color: '#0284c7',
                coreColor: '#ffffff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'YUTA_PRECISION_BARRAGE') {
        this.spawnClock = 0.92;
        this.waveCount++;
        const rows = 4;
        const safeRow = Math.floor(Math.random() * rows);
        const fromLeft = this.waveCount % 2 === 0;
        for (let r = 0; r < rows; r++) {
          if (r === safeRow) continue;
          const sy = arena.y + 30 + (r * (arena.h - 60)) / (rows - 1);
          const sx = fromLeft ? arena.x - 18 : arena.x + arena.w + 18;
          const tx = fromLeft ? arena.x + arena.w + 20 : arena.x - 20;
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: tx,
            y2: sy,
            timer: 0.5,
            maxTimer: 0.5,
            color: '#38bdf8',
            onTrigger: () => {
              if (r === 0 || (safeRow === 0 && r === 1)) this.audio.playKatanaSlash();
              this._spawnBullet({
                kind: 'katanaWave',
                x: sx,
                y: sy,
                vx: fromLeft ? 250 : -250,
                vy: 0,
                angle: fromLeft ? 0 : Math.PI,
                radius: 11,
                damage: 14,
                life: 2.8
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'RIKA_SLAM') {
        this.spawnClock = this.phase === 3 ? 0.88 : 1.08;
        this.waveCount++;
        const sx = arena.x + 50 + Math.random() * (arena.w - 100);
        const sy = arena.y + 45 + Math.random() * (arena.h - 90);
        this.telegraphs.push({
          type: 'circle',
          x: sx,
          y: sy,
          radius: 36,
          timer: 0.58,
          maxTimer: 0.58,
          color: '#c084fc',
          onTrigger: () => {
            this.audio.playGreat();
            this.particles.triggerShake(10, 0.25);
            this.particles.spawnRing(sx, sy, 120, '#a855f7', 5, 0.35);
            const count = this.phase === 3 ? 12 : 8;
            const spd = this.phase === 3 ? 210 : 170;
            for (let k = 0; k < count; k++) {
              const ang = (Math.PI * 2 * k) / count + this.waveCount * 0.2;
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: 7.5,
                damage: this.phase === 3 ? 22 : 16,
                color: '#7c3aed',
                coreColor: '#f5d0fe'
              });
            }
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'RIKA_GRASP') {
        this.spawnClock = this.phase === 3 ? 0.58 : 0.78;
        const count = this.phase === 3 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const pt = this._randomPerimeterPoint(arena, 18);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
          const spd = this.phase === 3 ? 255 : 210;
          this.telegraphs.push({
            type: 'handWarn',
            x: pt.x,
            y: pt.y,
            angle: ang,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#c084fc',
            onTrigger: () => {
              this.audio.playBulletFire(0.9);
              this._spawnBullet({
                kind: 'rikaClaw',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                angle: ang + Math.PI / 2,
                curveRate: this.phase === 3 ? 1.35 : 0.9,
                radius: 12,
                damage: this.phase === 3 ? 24 : 18,
                life: 3.2
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'YUTA_CURSED_BARRAGE') {
        this.spawnClock = this.phase === 3 ? 0.78 : 1.05;
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 42;
        const count = this.phase === 3 ? 12 : 9;
        const spd = this.phase === 3 ? 215 : 175;
        this.audio.playBulletFire(1.0);
        for (let k = 0; k < count; k++) {
          const ang = this.waveCount * 0.4 + (Math.PI * 2 * k) / count;
          if (this.waveCount % 2 === 0 && Math.abs(ang - Math.PI / 2) < 0.35) continue;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 6.5,
            damage: this.phase === 3 ? 22 : 16,
            color: k % 2 === 0 ? '#38bdf8' : '#7c3aed',
            coreColor: '#ffffff'
          });
        }
      } else if (this.patternName === 'SWORD_AND_RIKA') {
        this.spawnClock = this.phase === 3 ? 0.65 : 0.85;
        this.waveCount++;
        // Yuta horizontal katana wave
        const fromLeft = this.waveCount % 2 === 0;
        const sy = arena.y + 32 + Math.random() * (arena.h - 64);
        const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
        const tx = fromLeft ? arena.x + arena.w + 20 : arena.x - 20;
        const waveSpd = this.phase === 3 ? 305 : 260;
        this.telegraphs.push({
          type: 'line',
          x1: sx,
          y1: sy,
          x2: tx,
          y2: sy,
          timer: 0.44,
          maxTimer: 0.44,
          color: '#38bdf8',
          onTrigger: () => {
            this.audio.playKatanaSlash();
            this._spawnBullet({
              kind: 'katanaWave',
              x: sx,
              y: sy,
              vx: fromLeft ? waveSpd : -waveSpd,
              vy: 0,
              angle: fromLeft ? 0 : Math.PI,
              radius: 12,
              damage: this.phase === 3 ? 24 : 18,
              life: 2.5
            });
          }
        });
        // Simultaneous Rika claw from top/bottom
        const fromTop = this.waveCount % 3 !== 0;
        const rx = arena.x + 40 + Math.random() * (arena.w - 80);
        const ry = fromTop ? arena.y - 16 : arena.y + arena.h + 16;
        const rAng = Math.atan2(this.soul.y - ry, this.soul.x - rx);
        const clawSpd = this.phase === 3 ? 235 : 190;
        this.telegraphs.push({
          type: 'handWarn',
          x: rx,
          y: ry,
          angle: rAng,
          timer: 0.48,
          maxTimer: 0.48,
          color: '#c084fc',
          onTrigger: () => {
            this._spawnBullet({
              kind: 'rikaClaw',
              x: rx,
              y: ry,
              vx: Math.cos(rAng) * clawSpd,
              vy: Math.sin(rAng) * clawSpd,
              angle: rAng + Math.PI / 2,
              curveRate: 0.65,
              radius: 11.5,
              damage: this.phase === 3 ? 24 : 18,
              life: 3.0
            });
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'PROJECTION_SORCERY') {
        this.spawnClock = Math.max(0.45, 0.78 - this.phase * 0.12);
        this.waveCount++;
        const pts = 2 + (this.phase >= 2 ? 1 : 0);
        for (let i = 0; i < pts; i++) {
          const pt = this._randomPerimeterPoint(arena, 20);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
          const spd = 235 + this.phase * 40;
          this.telegraphs.push({
            type: 'afterimage',
            x: pt.x,
            y: pt.y,
            x2: pt.x + Math.cos(ang) * 150,
            y2: pt.y + Math.sin(ang) * 150,
            timer: 0.44,
            maxTimer: 0.44,
            color: '#38bdf8',
            onTrigger: () => {
              this.audio.playNaoyaDash();
              for (let s = -1; s <= 1; s += 2) {
                const a = ang + s * 0.14;
                this._spawnBullet({
                  kind: 'orb',
                  x: pt.x,
                  y: pt.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  radius: 6,
                  damage: 11 + this.phase * 2,
                  color: '#38bdf8',
                  coreColor: '#ffffff'
                });
              }
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'HIGH_SPEED_ASSAULT') {
        this.spawnClock = Math.max(0.5, 0.78 - this.phase * 0.1);
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 0;
        const rows = this.phase >= 2 ? 4 : 3;
        const safeRow = Math.floor(Math.random() * rows);
        for (let r = 0; r < rows; r++) {
          if (r === safeRow) continue;
          const sy = arena.y + 28 + (r * (arena.h - 56)) / Math.max(1, rows - 1);
          const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
          const tx = fromLeft ? arena.x + arena.w + 20 : arena.x - 20;
          const spd = 265 + this.phase * 38;
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: tx,
            y2: sy,
            timer: 0.42,
            maxTimer: 0.42,
            color: '#bae6fd',
            onTrigger: () => {
              if (r === 0 || (safeRow === 0 && r === 1)) this.audio.playNaoyaDash();
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx: fromLeft ? spd : -spd,
                vy: 0,
                radius: 7,
                damage: 12 + this.phase * 2,
                color: '#0284c7',
                coreColor: '#ffffff',
                life: 2.6
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'ZENIN_SPEED') {
        this.spawnClock = 0.85;
        this.waveCount++;
        // Spawn 4 afterimages: 2 decoys, 2 real high-speed strikes clearly telegraphed
        for (let i = 0; i < 4; i++) {
          const pt = this._randomPerimeterPoint(arena, 18);
          const isReal = i % 2 === 0;
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
          const spd = 260 + this.phase * 35;
          this.telegraphs.push({
            type: isReal ? 'afterimage' : 'decoy',
            x: pt.x,
            y: pt.y,
            x2: pt.x + Math.cos(ang) * 140,
            y2: pt.y + Math.sin(ang) * 140,
            timer: 0.52,
            maxTimer: 0.52,
            color: isReal ? '#38bdf8' : '#475569',
            onTrigger: () => {
              if (!isReal) return;
              this.audio.playNaoyaDash();
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: 7,
                damage: 13 + this.phase * 2,
                color: '#38bdf8',
                coreColor: '#ffffff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'PROJECTION_BARRAGE') {
        this.spawnClock = Math.max(0.7, 1.1 - this.phase * 0.14);
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 42;
        const count = 9 + this.phase * 2;
        const spd = 190 + this.phase * 28;
        this.audio.playNaoyaDash();
        for (let k = 0; k < count; k++) {
          const ang = this.waveCount * 0.35 + (Math.PI * 2 * k) / count;
          if (this.waveCount % 2 === 0 && Math.abs(ang - Math.PI / 2) < 0.35) continue;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 6,
            damage: 12 + this.phase * 2,
            color: '#0ea5e9',
            coreColor: '#ffffff'
          });
        }
      } else if (this.patternName === 'MAXIMUM_SPEED') {
        this.spawnClock = 0.58;
        this.waveCount++;
        const fromTop = this.waveCount % 2 === 1;
        const lanes = 4;
        const safe = Math.floor(Math.random() * lanes);
        for (let i = 0; i < lanes; i++) {
          if (i === safe) continue;
          const sx = fromTop
            ? arena.x + 30 + (i * (arena.w - 60)) / (lanes - 1)
            : this.waveCount % 4 === 0
            ? arena.x - 16
            : arena.x + arena.w + 16;
          const sy = fromTop
            ? arena.y - 16
            : arena.y + 28 + (i * (arena.h - 56)) / (lanes - 1);
          const vx = fromTop ? 0 : sx < arena.x + arena.w / 2 ? 330 : -330;
          const vy = fromTop ? 300 : 0;
          this.telegraphs.push({
            type: 'afterimage',
            x: sx,
            y: sy,
            x2: sx + (vx !== 0 ? Math.sign(vx) * 180 : 0),
            y2: sy + (vy !== 0 ? 180 : 0),
            timer: 0.42,
            maxTimer: 0.42,
            color: '#e0f2fe',
            onTrigger: () => {
              if (i === 0 || (safe === 0 && i === 1)) this.audio.playNaoyaDash();
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx,
                vy,
                radius: 7,
                damage: 16,
                color: '#38bdf8',
                coreColor: '#ffffff',
                life: 2.5
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_BLOOD_PIERCING') {
        this.spawnClock = Math.max(0.48, 0.8 - this.phase * 0.12);
        const shots = this.phase >= 2 ? 3 : 2;
        for (let i = 0; i < shots; i++) {
          const pt = this._randomPerimeterPoint(arena, 22);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (i - (shots - 1) / 2) * 0.12;
          const spd = 235 + this.phase * 35;
          this.telegraphs.push({
            type: 'line',
            x1: pt.x,
            y1: pt.y,
            x2: pt.x + Math.cos(ang) * 160,
            y2: pt.y + Math.sin(ang) * 160,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#ef4444',
            onTrigger: () => {
              this.audio.playBulletFire(0.5);
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: 6.5,
                damage: 14 + this.phase * 3,
                color: '#dc2626',
                coreColor: '#fecaca'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_BLOOD_BARRAGE') {
        this.spawnClock = Math.max(0.68, 1.05 - this.phase * 0.12);
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 30;
        const count = 8 + this.phase * 2;
        const spd = 165 + this.phase * 25;
        this.audio.playBulletFire(0.7);
        for (let k = 0; k < count; k++) {
          const ang = this.waveCount * 0.36 + (Math.PI * 2 * k) / count;
          if (this.waveCount % 2 === 0 && Math.abs(ang - Math.PI / 2) < 0.35) continue;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 6.5,
            damage: 14 + this.phase * 3,
            color: '#b91c1c',
            coreColor: '#ffffff'
          });
        }
      } else if (this.patternName === 'CHOSO_CONVERGENCE_SHOT') {
        this.spawnClock = 1.05;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 0;
        const sx = fromLeft ? arena.x - 14 : arena.x + arena.w + 14;
        const sy = arena.y + 42 + Math.random() * (arena.h - 84);
        const ang = Math.atan2(this.soul.y - sy, this.soul.x - sx);
        this.telegraphs.push({
          type: 'line',
          x1: sx,
          y1: sy,
          x2: sx + Math.cos(ang) * 140,
          y2: sy + Math.sin(ang) * 140,
          timer: 0.48,
          maxTimer: 0.48,
          color: '#f87171',
          onTrigger: () => {
            this.audio.playConvergence();
            this._spawnBullet({
              kind: 'convOrb',
              x: sx,
              y: sy,
              vx: Math.cos(ang) * 165,
              vy: Math.sin(ang) * 165,
              radius: 10.5,
              damage: 16 + this.phase * 3,
              color: '#991b1b',
              coreColor: '#ffffff',
              splitAt: 0.72,
              life: 3.5
            });
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_BLOOD_WHIP') {
        this.spawnClock = 0.85;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 1;
        const baseY = arena.y + 40 + Math.random() * (arena.h - 80);
        const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
        const dir = fromLeft ? 1 : -1;
        for (let k = 0; k < 4; k++) {
          const delay = 0.35 + k * 0.08;
          const sy = Math.max(arena.y + 20, Math.min(arena.y + arena.h - 20, baseY + (k - 1.5) * 18));
          this.telegraphs.push({
            type: 'handWarn',
            x: sx,
            y: sy,
            timer: delay,
            maxTimer: delay,
            color: '#ef4444',
            onTrigger: () => {
              if (k === 0) this.audio.playBulletFire(0.8);
              this._spawnBullet({
                kind: 'bloodCurve',
                x: sx,
                y: sy,
                vx: dir * (205 + this.phase * 25),
                vy: (k % 2 === 0 ? 1 : -1) * 55,
                curveRate: dir * (k % 2 === 0 ? 0.65 : -0.65),
                radius: 7,
                damage: 14 + this.phase * 3,
                color: '#ef4444',
                coreColor: '#fee2e2',
                life: 3.2
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_BLOOD_ORBS') {
        this.spawnClock = 0.75;
        this.waveCount++;
        const pt = this._randomPerimeterPoint(arena, 18);
        const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
        const spd = 175 + this.phase * 25;
        this.audio.playBulletFire(0.4);
        for (let s = -1; s <= 1; s++) {
          const a = ang + s * 0.25;
          this._spawnBullet({
            kind: 'bloodCurve',
            x: pt.x,
            y: pt.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            curveRate: s * 0.75,
            radius: 7.5,
            damage: 14 + this.phase * 2,
            color: '#dc2626',
            coreColor: '#fecaca',
            life: 3.6
          });
        }
      } else if (this.patternName === 'CHOSO_CROSS_MANIPULATION') {
        this.spawnClock = 1.05;
        this.waveCount++;
        const isHoriz = this.waveCount % 2 === 1;
        const count = 4;
        const safe = Math.floor(Math.random() * count);
        for (let i = 0; i < count; i++) {
          if (i === safe) continue;
          const sx = isHoriz ? arena.x - 16 : arena.x + 36 + (i * (arena.w - 72)) / (count - 1);
          const sy = isHoriz ? arena.y + 30 + (i * (arena.h - 60)) / (count - 1) : arena.y - 16;
          const delay = 0.45 + (i === count - 1 ? 0.16 : 0); // subtle staggered hesitation
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: isHoriz ? arena.x + arena.w + 20 : sx,
            y2: isHoriz ? sy : arena.y + arena.h + 20,
            timer: delay,
            maxTimer: delay,
            color: '#ef4444',
            onTrigger: () => {
              this.audio.playBulletFire(0.6);
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx: isHoriz ? 225 : 0,
                vy: isHoriz ? 0 : 210,
                radius: 7.5,
                damage: 17,
                color: '#dc2626',
                coreColor: '#ffffff',
                life: 3.0
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_PIERCING_BLOOD') {
        this.spawnClock = 1.05;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 0;
        const sy = Math.max(arena.y + 24, Math.min(arena.y + arena.h - 24, this.soul.y + (Math.random() - 0.5) * 32));
        const x1 = fromLeft ? arena.x - 12 : arena.x + arena.w + 12;
        const x2 = fromLeft ? arena.x + arena.w + 12 : arena.x - 12;
        this.telegraphs.push({
          type: 'line',
          x1,
          y1: sy,
          x2,
          y2: sy,
          timer: 0.62,
          maxTimer: 0.62,
          color: '#ff1e3c',
          onTrigger: () => {
            this.audio.playPiercingBlood();
            this.particles.triggerShake(10, 0.22);
            this._spawnBullet({
              kind: 'piercingBeam',
              shape: 'line',
              x: (x1 + x2) / 2,
              y: sy,
              x1,
              y1: sy,
              x2,
              y2: sy,
              radius: 7,
              damage: 24,
              color: '#ef4444',
              coreColor: '#ffffff',
              life: 0.26
            });
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'CHOSO_CRIMSON_STORM') {
        this.spawnClock = 0.78;
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 38;
        const count = 12;
        const safeIdx = Math.floor(Math.random() * count);
        this.audio.playBulletFire(1.0);
        for (let k = 0; k < count; k++) {
          if (k === safeIdx || k === (safeIdx + 1) % count) continue;
          const ang = this.waveCount * 0.3 + (Math.PI * 2 * k) / count;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 205,
            vy: Math.sin(ang) * 205,
            radius: 6.5,
            damage: 20,
            color: '#ef4444',
            coreColor: '#ffffff'
          });
        }
      } else if (this.patternName === 'KENJAKU_CURSED_SPREAD') {
        this.spawnClock = 0.78;
        this.waveCount++;
        const pt = this._randomPerimeterPoint(arena, 20);
        const aim = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
        this.telegraphs.push({
          type: 'line',
          x1: pt.x,
          y1: pt.y,
          x2: pt.x + Math.cos(aim) * 140,
          y2: pt.y + Math.sin(aim) * 140,
          timer: 0.48,
          maxTimer: 0.48,
          color: '#a78bfa',
          onTrigger: () => {
            this.audio.playBulletFire(0.5);
            for (let s = -2; s <= 2; s++) {
              const ang = aim + s * 0.16;
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * 185,
                vy: Math.sin(ang) * 185,
                radius: 6.5,
                damage: 14,
                color: '#9333ea',
                coreColor: '#ede9fe'
              });
            }
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_DELAYED_VOLLEY') {
        this.spawnClock = 0.95;
        this.waveCount++;
        for (let i = 0; i < 4; i++) {
          const sx = arena.x + 40 + (i * (arena.w - 80)) / 3;
          const sy = arena.y - 16;
          const delay = 0.4 + i * 0.12;
          const aim = Math.atan2(this.soul.y - sy, this.soul.x - sx);
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: sx + Math.cos(aim) * 140,
            y2: sy + Math.sin(aim) * 140,
            timer: delay,
            maxTimer: delay,
            color: '#c4b5fd',
            onTrigger: () => {
              this.audio.playBulletFire(0.4);
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx: Math.cos(aim) * 215,
                vy: Math.sin(aim) * 215,
                radius: 7,
                damage: 14,
                color: '#7c3aed',
                coreColor: '#ffffff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_TARGETED_STRIKE') {
        this.spawnClock = 0.72;
        const shots = 3;
        for (let i = 0; i < shots; i++) {
          const pt = this._randomPerimeterPoint(arena, 22);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (i - 1) * 0.12;
          this.telegraphs.push({
            type: 'line',
            x1: pt.x,
            y1: pt.y,
            x2: pt.x + Math.cos(ang) * 160,
            y2: pt.y + Math.sin(ang) * 160,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#a78bfa',
            onTrigger: () => {
              this.audio.playBulletFire(0.6);
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * 230,
                vy: Math.sin(ang) * 230,
                radius: 7,
                damage: 15,
                color: '#6d28d9',
                coreColor: '#ffffff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_GRAVITY_WELL') {
        this.spawnClock = 1.25;
        this.waveCount++;
        const gx = arena.x + 70 + Math.random() * (arena.w - 140);
        const gy = arena.y + 55 + Math.random() * (arena.h - 110);
        this.telegraphs.push({
          type: 'circle',
          x: gx,
          y: gy,
          radius: 42,
          timer: 0.55,
          maxTimer: 0.55,
          color: '#818cf8',
          onTrigger: () => {
            this.audio.playGravityPulse();
            this.gravityWells.push({ x: gx, y: gy, strength: 88, radius: 145, life: 2.3 });
            const count = 8;
            for (let k = 0; k < count; k++) {
              const ang = (Math.PI * 2 * k) / count + this.waveCount * 0.25;
              this._spawnBullet({
                kind: 'orb',
                x: gx,
                y: gy,
                vx: Math.cos(ang) * 155,
                vy: Math.sin(ang) * 155,
                radius: 6.5,
                damage: 16,
                color: '#4f46e5',
                coreColor: '#e0e7ff'
              });
            }
          }
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_DOWNWARD_PRESSURE') {
        this.spawnClock = 1.15;
        this.waveCount++;
        this.audio.playGravityPulse();
        this.gravityForce = { x: 0, y: 92, timer: 0.75 };
        this.particles.triggerShake(8, 0.25);
        // Horizontal lanes leaving top & middle gaps so player can jump/recover against downward pull
        const rows = 4;
        const safe = Math.floor(Math.random() * 2); // Keep upper gap accessible
        const fromLeft = this.waveCount % 2 === 0;
        for (let r = 0; r < rows; r++) {
          if (r === safe) continue;
          const sy = arena.y + 28 + (r * (arena.h - 56)) / (rows - 1);
          const sx = fromLeft ? arena.x - 16 : arena.x + arena.w + 16;
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: fromLeft ? arena.x + arena.w + 20 : arena.x - 20,
            y2: sy,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#818cf8',
            onTrigger: () => {
              this._spawnBullet({
                kind: 'orb',
                x: sx,
                y: sy,
                vx: fromLeft ? 215 : -215,
                vy: 0,
                radius: 7,
                damage: 17,
                color: '#312e81',
                coreColor: '#c7d2fe',
                life: 3.0
              });
            }
          });
        }
      } else if (this.patternName === 'KENJAKU_GRAVITY_ORBS') {
        this.spawnClock = 0.88;
        this.waveCount++;
        const pt = this._randomPerimeterPoint(arena, 18);
        const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
        this.audio.playBulletFire(0.7);
        for (let s = -1; s <= 1; s++) {
          const a = ang + s * 0.24;
          this._spawnBullet({
            kind: 'bloodCurve',
            x: pt.x,
            y: pt.y,
            vx: Math.cos(a) * 185,
            vy: Math.sin(a) * 185,
            curveRate: s * 0.75,
            radius: 7.5,
            damage: 16,
            color: '#6366f1',
            coreColor: '#ffffff',
            life: 3.5
          });
        }
      } else if (this.patternName === 'KENJAKU_UZUMAKI_SPIRAL') {
        this.spawnClock = 0.95;
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 42;
        const count = 10;
        const safe = Math.floor(Math.random() * count);
        this.audio.playBulletFire(1.0);
        for (let k = 0; k < count; k++) {
          if (k === safe || k === (safe + 1) % count) continue;
          const ang = this.waveCount * 0.32 + (Math.PI * 2 * k) / count;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 195,
            vy: Math.sin(ang) * 195,
            radius: 7,
            damage: 20,
            color: '#9333ea',
            coreColor: '#f3e8ff'
          });
        }
      } else if (this.patternName === 'KENJAKU_UZUMAKI_BARRAGE') {
        this.spawnClock = 0.76;
        this.waveCount++;
        if (this.waveCount % 2 === 1) {
          this.audio.playGravityPulse();
          this.gravityForce = { x: 0, y: 78, timer: 0.55 };
        }
        const shots = 4;
        for (let i = 0; i < shots; i++) {
          const pt = this._randomPerimeterPoint(arena, 20);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (i - 1.5) * 0.14;
          this.telegraphs.push({
            type: 'line',
            x1: pt.x,
            y1: pt.y,
            x2: pt.x + Math.cos(ang) * 150,
            y2: pt.y + Math.sin(ang) * 150,
            timer: 0.45,
            maxTimer: 0.45,
            color: '#a78bfa',
            onTrigger: () => {
              this.audio.playBulletFire(0.9);
              this._spawnBullet({
                kind: 'orb',
                x: pt.x,
                y: pt.y,
                vx: Math.cos(ang) * 235,
                vy: Math.sin(ang) * 235,
                radius: 7,
                damage: 20,
                color: '#7e22ce',
                coreColor: '#ffffff'
              });
            }
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'KENJAKU_FINAL_UZUMAKI') {
        this.spawnClock = 0.85;
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + arena.h / 2;
        if (this.waveCount === 1) {
          this.gravityWells.push({ x: cx, y: cy, strength: 75, radius: 160, life: this.duration - 1.2 });
        }
        const count = 14;
        const gap = Math.floor(Math.random() * count);
        this.audio.playBulletFire(1.1);
        for (let i = 0; i < count; i++) {
          if (i === gap || i === (gap + 1) % count || i === (gap + 2) % count) continue;
          const ang = (Math.PI * 2 * i) / count + this.waveCount * 0.25;
          const px = cx + Math.cos(ang) * (arena.w * 0.56);
          const py = cy + Math.sin(ang) * (arena.h * 0.56);
          this._spawnBullet({
            kind: 'orb',
            x: px,
            y: py,
            vx: -Math.cos(ang) * 165,
            vy: -Math.sin(ang) * 165,
            radius: 6.5,
            damage: 21,
            color: i % 2 === 0 ? '#9333ea' : '#4f46e5',
            coreColor: '#ffffff',
            life: 2.6
          });
        }
      } else if (this.patternName === 'KENJAKU_TRUE_UZUMAKI') {
        this.spawnClock = 0.62;
        this.waveCount++;

        // Spawn massive Mahito Orb once per True Uzumaki phase (despawns after 4 seconds)
        if (this.waveCount === 2 && !this.mahitoOrbSpawned) {
          this.mahitoOrbSpawned = true;
          const fromLeft = this.soul.x > arena.x + arena.w / 2;
          const sx = fromLeft ? arena.x + 28 : arena.x + arena.w - 28;
          const sy = arena.y + 34;
          const ang = Math.atan2(this.soul.y - sy, this.soul.x - sx);
          this.audio.playMahitoOrbSpawn();
          this.telegraphs.push({
            type: 'mahitoOrbWarn',
            x: sx,
            y: sy,
            x2: sx + Math.cos(ang) * 140,
            y2: sy + Math.sin(ang) * 140,
            radius: 30,
            timer: 0.85,
            maxTimer: 0.85,
            color: '#f43f5e',
            onTrigger: () => {
              this.audio.playMahitoOrbSpawn();
              this._spawnBullet({
                kind: 'mahitoOrb',
                instantKill: true,
                x: sx,
                y: sy,
                vx: Math.cos(ang) * 102,
                vy: Math.sin(ang) * 102,
                curveRate: 1.15,
                radius: 24,
                damage: 999999,
                color: '#7e22ce',
                coreColor: '#f43f5e',
                life: 4.0,
                maxLife: 4.0,
                bounce: true
              });
            }
          });
        }

        if (this.waveCount % 2 === 1) {
          const fromLeft = ((this.waveCount + 1) / 2) % 2 === 0;
          const sx = fromLeft ? arena.x - 12 : arena.x + arena.w + 12;
          const vx = fromLeft ? 195 : -195;
          const gapY = arena.y + 44 + Math.random() * (arena.h - 88);
          this.audio.playBulletFire(1.0);
          const rows = 7;
          for (let r = 0; r < rows; r++) {
            const py = arena.y + 20 + (r * (arena.h - 40)) / (rows - 1);
            if (Math.abs(py - gapY) < 30) continue;
            this._spawnBullet({
              kind: 'orb',
              x: sx,
              y: py,
              vx,
              vy: 0,
              radius: 6,
              damage: 18,
              color: '#a855f7',
              coreColor: '#ffffff',
              life: 3.2
            });
          }
        } else {
          for (let side = 0; side < 2; side++) {
            const sx = side === 0 ? arena.x + 12 : arena.x + arena.w - 12;
            const sy = arena.y + 30 + Math.random() * (arena.h - 60);
            const baseAng = Math.atan2(this.soul.y - sy, this.soul.x - sx);
            this.telegraphs.push({
              type: 'line',
              x1: sx,
              y1: sy,
              x2: sx + Math.cos(baseAng) * 145,
              y2: sy + Math.sin(baseAng) * 145,
              timer: 0.48,
              maxTimer: 0.48,
              color: '#f43f5e',
              onTrigger: () => {
                if (side === 0) this.audio.playBulletFire(1.1);
                for (let k = -1; k <= 1; k++) {
                  const a = baseAng + k * 0.22;
                  this._spawnBullet({
                    kind: 'orb',
                    x: sx,
                    y: sy,
                    vx: Math.cos(a) * 205,
                    vy: Math.sin(a) * 205,
                    radius: 6,
                    damage: 18,
                    color: '#f43f5e',
                    coreColor: '#ffe4e6',
                    life: 3.0
                  });
                }
              }
            });
          }
          this.audio.playTelegraph();
        }
      } else if (this.patternName === 'SUKUNA_CROSS_CLEAVE') {
        const warn = Math.max(0.5, 0.78 - Math.min(0.24, this.survivalTime / 240));
        this.spawnClock = 0.95;
        const tx = this.soul.x;
        const ty = this.soul.y;
        const len = 140;
        this.slashZones.push(
          { shape: 'line', x1: tx - len, y1: ty - len, x2: tx + len, y2: ty + len, halfW: 15, warnTimer: warn, maxWarnTimer: warn, activeTimer: 0.22, damage: 28, bypassesInfinity: false, hitDone: false },
          { shape: 'line', x1: tx + len, y1: ty - len, x2: tx - len, y2: ty + len, halfW: 15, warnTimer: warn, maxWarnTimer: warn, activeTimer: 0.22, damage: 28, bypassesInfinity: false, hitDone: false }
        );
        this.audio.playTelegraph();
      } else if (this.patternName === 'SUKUNA_GRID_DISMANTLE') {
        const warn = Math.max(0.52, 0.8 - Math.min(0.24, this.survivalTime / 240));
        this.spawnClock = 1.05;
        const tx = this.soul.x;
        const ty = this.soul.y;
        this.slashZones.push(
          { shape: 'line', x1: arena.x, y1: ty, x2: arena.x + arena.w, y2: ty, halfW: 13, warnTimer: warn, maxWarnTimer: warn, activeTimer: 0.22, damage: 26, bypassesInfinity: false, hitDone: false },
          { shape: 'line', x1: tx - 26, y1: arena.y, x2: tx - 26, y2: arena.y + arena.h, halfW: 12, warnTimer: warn, maxWarnTimer: warn, activeTimer: 0.22, damage: 26, bypassesInfinity: false, hitDone: false },
          { shape: 'line', x1: tx + 26, y1: arena.y, x2: tx + 26, y2: arena.y + arena.h, halfW: 12, warnTimer: warn, maxWarnTimer: warn, activeTimer: 0.22, damage: 26, bypassesInfinity: false, hitDone: false }
        );
        this.audio.playTelegraph();
      } else if (this.patternName === 'SUKUNA_CIRCULAR_CLEAVE') {
        const warn = Math.max(0.5, 0.78 - Math.min(0.24, this.survivalTime / 240));
        this.spawnClock = 0.9;
        this.slashZones.push({
          shape: 'circle',
          x: this.soul.x,
          y: this.soul.y,
          radius: 56,
          warnTimer: warn,
          maxWarnTimer: warn,
          activeTimer: 0.24,
          damage: 30,
          bypassesInfinity: false,
          hitDone: false
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'SUKUNA_TRIPLE_ARC') {
        const warn = Math.max(0.5, 0.76 - Math.min(0.22, this.survivalTime / 240));
        this.spawnClock = 1.0;
        const tx = this.soul.x;
        const ty = this.soul.y;
        for (let k = -1; k <= 1; k++) {
          const off = k * 34;
          this.slashZones.push({
            shape: 'line',
            x1: arena.x,
            y1: ty + off - 28,
            x2: arena.x + arena.w,
            y2: ty + off + 28,
            halfW: 11,
            warnTimer: warn + (k + 1) * 0.12,
            maxWarnTimer: warn + (k + 1) * 0.12,
            activeTimer: 0.22,
            damage: 26,
            bypassesInfinity: false,
            hitDone: false
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'SUKUNA_PINCER_SLASH') {
        const warn = Math.max(0.52, 0.8 - Math.min(0.24, this.survivalTime / 240));
        this.spawnClock = 0.98;
        const tx = this.soul.x;
        const ty = this.soul.y;
        this.slashZones.push(
          { shape: 'rect', x: tx - 66, y: ty - 55, w: 50, h: 110, warnTimer: warn, maxWarnTimer: warn, activeTimer: 0.24, damage: 30, bypassesInfinity: false, hitDone: false },
          { shape: 'rect', x: tx + 16, y: ty - 55, w: 50, h: 110, warnTimer: warn, maxWarnTimer: warn, activeTimer: 0.24, damage: 30, bypassesInfinity: false, hitDone: false }
        );
        this.audio.playTelegraph();
      } else if (this.patternName === 'SUKUNA_WORLD_CUTTING_SLASH') {
        const warn = Math.max(0.58, 0.88 - Math.min(0.22, this.survivalTime / 240));
        this.spawnClock = 1.25;
        const tx = this.soul.x;
        const ty = this.soul.y;
        const ang = Math.random() * Math.PI;
        const dx = Math.cos(ang) * 300;
        const dy = Math.sin(ang) * 300;
        this.slashZones.push({
          shape: 'line',
          x1: tx - dx,
          y1: ty - dy,
          x2: tx + dx,
          y2: ty + dy,
          halfW: 20,
          warnTimer: warn,
          maxWarnTimer: warn,
          activeTimer: 0.28,
          damage: 44,
          bypassesInfinity: true,
          hitDone: false
        });
        this.audio.playTelegraph();
      } else if (this.patternName === 'SUKUNA_DA_STRIKE') {
        // Dense multi-directional light-blue Domain Amplification fans + bending flankers
        this.spawnClock = 0.46;
        this.waveCount++;
        for (let side = 0; side < 2; side++) {
          const fromLeft = (this.waveCount + side) % 2 === 0;
          const sx = side === 0 ? (fromLeft ? arena.x - 10 : arena.x + arena.w + 10) : arena.x + 30 + Math.random() * (arena.w - 60);
          const sy = side === 0 ? arena.y + 24 + Math.random() * (arena.h - 48) : (this.waveCount % 2 === 0 ? arena.y - 10 : arena.y + arena.h + 10);
          const baseAng = Math.atan2(this.soul.y - sy, this.soul.x - sx);
          this.telegraphs.push({
            type: 'line',
            x1: sx,
            y1: sy,
            x2: sx + Math.cos(baseAng) * 130,
            y2: sy + Math.sin(baseAng) * 130,
            timer: 0.34,
            maxTimer: 0.34,
            color: '#7dd3fc',
            onTrigger: () => {
              if (side === 0) this.audio.playBulletFire(1.0);
              for (let k = -2; k <= 2; k++) {
                const a = baseAng + k * 0.21;
                const spd = 205 + Math.abs(k) * 12;
                this._spawnBullet({
                  kind: 'domainAmpOrb',
                  x: sx,
                  y: sy,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  curveRate: k === 0 ? 0 : (k > 0 ? -0.45 : 0.45),
                  radius: 6.5,
                  damage: 16,
                  color: '#38bdf8',
                  coreColor: '#ffffff',
                  life: 3.2,
                  bypassesInfinity: true,
                  isDomainAmp: true
                });
              }
            }
          });
        }
        // Stray ordinary purple orbs that harmlessly deflect off Gojo's Infinity
        if (this.waveCount % 2 === 0) {
          const pt = this._randomPerimeterPoint(arena, 14);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
          this._spawnBullet({
            kind: 'orb',
            x: pt.x,
            y: pt.y,
            vx: Math.cos(ang) * 195,
            vy: Math.sin(ang) * 195,
            radius: 6,
            damage: 12,
            color: '#9333ea',
            coreColor: '#f3e8ff',
            life: 3.0,
            bypassesInfinity: false
          });
        }
        this.audio.playTelegraph();
      } else if (this.patternName === 'SUKUNA_DA_RUSH') {
        // Overlapping spiral + horizontal lane walls with a narrow safe corridor
        this.spawnClock = 0.62;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 0;
        const sx = fromLeft ? arena.x - 12 : arena.x + arena.w + 12;
        const vx = fromLeft ? 215 : -215;
        const gapY = arena.y + 42 + Math.random() * (arena.h - 84);
        this.audio.playBulletFire(1.0);
        const rows = 8;
        for (let r = 0; r < rows; r++) {
          const py = arena.y + 18 + (r * (arena.h - 36)) / (rows - 1);
          if (Math.abs(py - gapY) < 26) continue;
          this._spawnBullet({
            kind: 'domainAmpOrb',
            x: sx,
            y: py,
            vx,
            vy: 0,
            radius: 6.5,
            damage: 16,
            color: '#7dd3fc',
            coreColor: '#ffffff',
            life: 3.0,
            bypassesInfinity: true,
            isDomainAmp: true
          });
        }
      } else if (this.patternName === 'SUKUNA_DA_TEMPEST') {
        // Rapid perimeter radial burst + 3 tracking light-blue darts
        this.spawnClock = 0.52;
        this.waveCount++;
        const pt = this._randomPerimeterPoint(arena, 10);
        const count = 10;
        const gap = Math.floor(Math.random() * count);
        this.audio.playBulletFire(1.1);
        for (let i = 0; i < count; i++) {
          if (i === gap || i === (gap + 1) % count) continue;
          const a = (Math.PI * 2 * i) / count + this.waveCount * 0.3;
          this._spawnBullet({
            kind: 'domainAmpOrb',
            x: pt.x,
            y: pt.y,
            vx: Math.cos(a) * 185,
            vy: Math.sin(a) * 185,
            radius: 6.5,
            damage: 16,
            color: '#38bdf8',
            coreColor: '#e0f2fe',
            life: 3.2,
            bypassesInfinity: true,
            isDomainAmp: true
          });
        }
        const aimAng = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x);
        for (let k = -1; k <= 1; k++) {
          const a = aimAng + k * 0.28;
          this._spawnBullet({
            kind: 'domainAmpOrb',
            x: pt.x,
            y: pt.y,
            vx: Math.cos(a) * 235,
            vy: Math.sin(a) * 235,
            curveRate: 1.05,
            trackTime: 0.75,
            radius: 7,
            damage: 18,
            color: '#bae6fd',
            coreColor: '#ffffff',
            life: 3.0,
            bypassesInfinity: true,
            isDomainAmp: true
          });
        }
      } else if (this.patternName === 'MAHORAGA_WHEEL_BARRAGE') {
        this.spawnClock = 0.72;
        this.waveCount++;
        const cx = arena.x + arena.w / 2;
        const cy = arena.y + 32;
        const count = 10;
        this.audio.playBulletFire(0.9);
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + this.waveCount * 0.35;
          this._spawnBullet({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 185,
            vy: Math.sin(ang) * 185,
            radius: 7,
            damage: 16,
            color: '#facc15',
            coreColor: '#ffffff',
            life: 3.2,
            bypassesInfinity: false
          });
        }
      } else if (this.patternName === 'MAHORAGA_SWORD_SWEEP') {
        this.spawnClock = 0.68;
        this.waveCount++;
        const fromLeft = this.waveCount % 2 === 0;
        const sx = fromLeft ? arena.x - 14 : arena.x + arena.w + 14;
        const vx = fromLeft ? 235 : -235;
        this.audio.playBulletFire(1.0);
        for (let k = 0; k < 5; k++) {
          const sy = arena.y + 28 + (k * (arena.h - 56)) / 4;
          this._spawnBullet({
            kind: 'orb',
            x: sx,
            y: sy,
            vx,
            vy: 0,
            radius: 7.5,
            damage: 18,
            color: '#e2e8f0',
            coreColor: '#facc15',
            life: 3.0,
            bypassesInfinity: false
          });
        }
      } else if (this.patternName === 'MAHORAGA_ADAPTIVE_ORBS') {
        this.spawnClock = 0.62;
        this.waveCount++;
        this.audio.playBulletFire(0.8);
        for (let i = 0; i < 4; i++) {
          const pt = this._randomPerimeterPoint(arena, 16);
          const ang = Math.atan2(this.soul.y - pt.y, this.soul.x - pt.x) + (i - 1.5) * 0.12;
          this._spawnBullet({
            kind: 'orb',
            x: pt.x,
            y: pt.y,
            vx: Math.cos(ang) * 205,
            vy: Math.sin(ang) * 205,
            radius: 6.5,
            damage: 16,
            color: '#fb923c',
            coreColor: '#ffffff',
            life: 3.0,
            bypassesInfinity: false
          });
        }
      } else if (this.patternName === 'SUKUNA_SHRINE_PUNISH') {
        this.spawnClock = 0.24;
        this.waveCount++;
        const sx = arena.x + 20 + Math.random() * (arena.w - 40);
        const sy = arena.y + 20 + Math.random() * (arena.h - 40);
        const ang = Math.random() * Math.PI;
        const dx = Math.cos(ang) * 260;
        const dy = Math.sin(ang) * 260;
        this.slashZones.push({
          shape: 'line',
          x1: sx - dx,
          y1: sy - dy,
          x2: sx + dx,
          y2: sy + dy,
          halfW: 14,
          warnTimer: 0.26,
          maxWarnTimer: 0.26,
          activeTimer: 0.2,
          damage: 18,
          bypassesInfinity: true,
          hitDone: false
        });
      }
    }

    _updateEmitter(em, dt) {
      if (em.type !== 'spiral') return;
      em.fireTimer -= dt;
      em.angle += (1.7 + this.phase * 0.45) * dt;
      if (em.fireTimer <= 0 && this.timer < this.duration - 1.2) {
        em.fireTimer = Math.max(0.11, 0.21 - this.phase * 0.03);
        const arms =
          this.bossId === 'sukuna_unsealed'
            ? 5
            : this.bossId === 'kenjaku'
            ? this.phase >= 4
              ? 6
              : 4
            : this.bossId === 'choso'
            ? 4
            : this.bossId === 'naoya'
            ? this.phase === 3
              ? 4
              : 3
            : this.bossId === 'yuta'
            ? this.phase === 3
              ? 4
              : 3
            : this.phase === 1
            ? 2
            : this.phase === 2
            ? 3
            : 4;
        const spd =
          this.bossId === 'sukuna_unsealed'
            ? 190
            : this.bossId === 'kenjaku'
            ? this.phase >= 4
              ? 162
              : 195
            : this.bossId === 'choso'
            ? 190
            : this.bossId === 'naoya'
            ? 195 + this.phase * 25
            : this.bossId === 'yuta'
            ? this.phase === 3
              ? 205
              : 170
            : 145 + (1 - this.hpRatio) * 70;
        for (let a = 0; a < arms; a++) {
          const ang = em.angle + (Math.PI * 2 * a) / arms;
          const isDA = this.bossId === 'sukuna_unsealed';
          this._spawnBullet({
            kind: isDA ? 'domainAmpOrb' : 'orb',
            x: em.x,
            y: em.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 6,
            damage:
              isDA
                ? 16
                : this.bossId === 'kenjaku'
                ? 20
                : this.bossId === 'choso'
                ? 20
                : this.bossId === 'naoya'
                ? 12 + this.phase * 2
                : this.bossId === 'yuta'
                ? this.phase === 3
                  ? 20
                  : 15
                : 10 + this.phase * 2,
            color:
              isDA
                ? '#38bdf8'
                : this.bossId === 'kenjaku'
                ? this.phase >= 4
                  ? a % 2 === 0
                    ? '#9333ea'
                    : '#f43f5e'
                  : a % 2 === 0
                  ? '#9333ea'
                  : '#4f46e5'
                : this.bossId === 'choso'
                ? a % 2 === 0
                  ? '#ef4444'
                  : '#991b1b'
                : this.bossId === 'naoya'
                ? '#38bdf8'
                : this.bossId === 'yuta'
                ? a % 2 === 0
                  ? '#38bdf8'
                  : '#7c3aed'
                : a % 2 === 0
                ? '#a855f7'
                : '#38bdf8',
            coreColor: '#ffffff',
            bypassesInfinity: isDA,
            isDomainAmp: isDA
          });
        }
      }
    }

    _randomPerimeterPoint(arena, offset) {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) return { x: arena.x + Math.random() * arena.w, y: arena.y - offset };
      if (side === 1) return { x: arena.x + arena.w + offset, y: arena.y + Math.random() * arena.h };
      if (side === 2) return { x: arena.x + Math.random() * arena.w, y: arena.y + arena.h + offset };
      return { x: arena.x - offset, y: arena.y + Math.random() * arena.h };
    }

    draw(ctx, arena, time) {
      if (!this.active) return;
      const Sprites = global.Game.Sprites;

      ctx.save();
      // Clip bullets & telegraphs cleanly inside/near arena
      ctx.beginPath();
      ctx.rect(arena.x - 28, arena.y - 28, arena.w + 56, arena.h + 56);
      ctx.clip();

      // Draw Gravity Wells (Kenjaku Phase 2/3)
      for (const gw of this.gravityWells) {
        const pulse = (time * 2.2) % 1;
        ctx.save();
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gw.x, gw.y, gw.radius * (1 - pulse * 0.7), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(49, 46, 129, 0.5)';
        ctx.beginPath();
        ctx.arc(gw.x, gw.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (this.gravityForce.timer > 0) {
        ctx.save();
        ctx.font = 'bold 9px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#818cf8';
        ctx.fillText('v GRAVITY PRESSURE v', arena.x + arena.w / 2, arena.y + 18);
        ctx.restore();
      }

      // Draw Telegraphs
      for (const tg of this.telegraphs) {
        const ratio = Math.max(0, tg.timer / tg.maxTimer);
        const blink = Math.sin(time * 32) > 0 ? 0.85 : 0.35;
        ctx.save();
        ctx.globalAlpha = blink;
        ctx.strokeStyle = tg.color;
        ctx.fillStyle = tg.color;

        if (tg.type === 'line') {
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(tg.x1, tg.y1);
          ctx.lineTo(tg.x2, tg.y2);
          ctx.stroke();
        } else if (tg.type === 'circle' || tg.type === 'ringWarning') {
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(tg.x, tg.y, tg.radius * (0.4 + 0.6 * ratio), 0, Math.PI * 2);
          ctx.stroke();
        } else if (tg.type === 'handWarn') {
          ctx.font = 'bold 14px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          const wx = Math.max(arena.x + 14, Math.min(arena.x + arena.w - 14, tg.x));
          const wy = Math.max(arena.y + 18, Math.min(arena.y + arena.h - 10, tg.y));
          ctx.fillText('!', wx, wy);
        } else if (tg.type === 'afterimage') {
          Sprites.drawNaoyaAfterimage(ctx, tg.x, tg.y, 0.75);
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(tg.x, tg.y);
          ctx.lineTo(tg.x2, tg.y2);
          ctx.stroke();
        } else if (tg.type === 'mahitoOrbWarn') {
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(tg.x, tg.y, tg.radius * (0.45 + 0.55 * ratio), 0, Math.PI * 2);
          ctx.stroke();

          ctx.setLineDash([6, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(tg.x, tg.y);
          ctx.lineTo(tg.x2, tg.y2);
          ctx.stroke();

          ctx.font = 'bold 9px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('! MAHITO ORB !', tg.x, Math.max(arena.y + 18, tg.y - 34));
        } else if (tg.type === 'decoy') {
          ctx.globalAlpha = 0.25;
          Sprites.drawNaoyaAfterimage(ctx, tg.x, tg.y, 0.3);
        }
        ctx.restore();
      }

      // Draw Sukuna 6 Original Slashing Hazard Zones
      if (this.slashZones.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        let showWcsWarn = false;
        for (const sz of this.slashZones) {
          const isWarn = sz.warnTimer > 0;
          const fillCol = isWarn
            ? sz.bypassesInfinity
              ? 'rgba(255, 255, 255, 0.24)'
              : 'rgba(255, 30, 60, 0.22)'
            : '#ffffff';
          const strokeCol = isWarn
            ? sz.bypassesInfinity
              ? '#ffffff'
              : '#ff1e3c'
            : sz.bypassesInfinity
            ? '#000000'
            : '#ff1e3c';

          if (sz.shape === 'line') {
            ctx.setLineDash([]);
            ctx.strokeStyle = fillCol;
            ctx.lineWidth = sz.halfW * 2;
            ctx.beginPath();
            ctx.moveTo(sz.x1, sz.y1);
            ctx.lineTo(sz.x2, sz.y2);
            ctx.stroke();

            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = isWarn ? 2 : 5;
            if (isWarn) ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(sz.x1, sz.y1);
            ctx.lineTo(sz.x2, sz.y2);
            ctx.stroke();
          } else if (sz.shape === 'circle') {
            ctx.setLineDash([]);
            ctx.fillStyle = fillCol;
            ctx.beginPath();
            ctx.arc(sz.x, sz.y, sz.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = isWarn ? 3 : 5;
            ctx.stroke();
          } else if (sz.shape === 'rect') {
            ctx.setLineDash([]);
            ctx.fillStyle = fillCol;
            ctx.fillRect(sz.x, sz.y, sz.w, sz.h);
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = isWarn ? 2 : 5;
            ctx.strokeRect(sz.x, sz.y, sz.w, sz.h);
          }

          if (isWarn && sz.bypassesInfinity) {
            showWcsWarn = sz.isDomainAmp ? 'DA' : 'WCS';
          }
        }
        if (showWcsWarn) {
          ctx.setLineDash([]);
          ctx.font = 'bold 9px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = showWcsWarn === 'DA' ? '#ff4d6d' : '#ffffff';
          ctx.fillText(
            showWcsWarn === 'DA'
              ? '! DOMAIN AMPLIFICATION (BYPASSES INFINITY) !'
              : '! WORLD CUTTING SLASH (BYPASSES INFINITY) !',
            arena.x + arena.w / 2,
            arena.y + 18
          );
        }
        ctx.restore();
      }

      // Draw Bullets
      for (const b of this.bullets) {
        if (b.shape === 'line') {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = b.color;
          ctx.lineWidth = (b.radius || 7) * 2.2;
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();

          ctx.strokeStyle = b.coreColor || '#ffffff';
          ctx.lineWidth = Math.max(3, (b.radius || 7) * 0.75);
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
          ctx.restore();
        } else if (b.kind === 'hand') {
          Sprites.drawIdleHand(ctx, b.x, b.y, b.angle, 2, this.phase >= 2);
        } else if (b.kind === 'rikaClaw') {
          Sprites.drawRikaClaw(ctx, b.x, b.y, b.angle, 2.2);
        } else if (b.kind === 'katanaWave') {
          Sprites.drawKatanaWave(ctx, b.x, b.y, b.angle, 2.4);
        } else if (b.kind === 'mahitoOrb') {
          Sprites.drawMahitoOrb(ctx, b.x, b.y, b.radius, time, b.life / (b.maxLife || 4.0));
        } else if (b.kind === 'domainAmpOrb') {
          const bx = Math.round(b.x);
          const by = Math.round(b.y);
          // Velocity streak trail (zero particle allocation overhead)
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = b.radius * 1.1;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(Math.round(b.x - b.vx * 0.045), Math.round(b.y - b.vy * 0.045));
          ctx.stroke();

          // Outer glowing light-blue halo
          ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.beginPath();
          ctx.arc(bx, by, b.radius + 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = b.color || '#38bdf8';
          ctx.beginPath();
          ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = b.coreColor || '#ffffff';
          ctx.beginPath();
          ctx.arc(bx, by, Math.max(2.5, b.radius * 0.48), 0, Math.PI * 2);
          ctx.fill();
        } else if (b.kind === 'human') {
          Sprites.drawTransfiguredHuman(ctx, b.x, b.y, 2.5, Math.sin(time * 18));
        } else {
          // Glowing pixel-styled orb/shard
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(Math.round(b.x), Math.round(b.y), b.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = b.coreColor;
          ctx.beginPath();
          ctx.arc(Math.round(b.x), Math.round(b.y), Math.max(2, b.radius * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Player Soul (flash during i-frames)
      const showSoul = this.soul.invulnTimer <= 0 || Math.floor(time * 24) % 2 === 0;
      if (showSoul) {
        Sprites.drawSoul(ctx, this.soul.x, this.soul.y, 2, {
          hurtFlash: this.soul.invulnTimer > 0.8,
          defending: this.soul.defending,
          precision: this.soul.precision,
          sukuna: this.character === 'sukuna',
          choso: this.character === 'choso',
          yuki: this.character === 'yuki',
          gojo: this.character === 'gojo',
          infinity: this.infinityActive
        });
      }

      ctx.restore();

      // Attack Timer Bar & Name above arena
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '9px "Press Start 2P", monospace';
      ctx.fillStyle = '#e9d5ff';
      ctx.fillText(this.getPatternDisplayName(), arena.x + arena.w / 2, arena.y - 12);

      const rem = Math.max(0, 1 - this.timer / this.duration);
      const tW = Math.min(200, arena.w - 40);
      const tX = Math.round(arena.x + (arena.w - tW) / 2);
      const tY = arena.y + arena.h + 10;
      ctx.fillStyle = '#1a1229';
      ctx.fillRect(tX, tY, tW, 6);
      ctx.fillStyle = this.phase === 3 ? '#f43f5e' : '#a855f7';
      ctx.fillRect(tX, tY, Math.round(tW * rem), 6);

      if (this.character === 'sukuna' && this.isSoulAttack) {
        ctx.font = '8px "Press Start 2P", monospace';
        if (this.dismantleCooldown <= 0) {
          ctx.fillStyle = Math.sin(time * 14) > 0 ? '#ff4d6d' : '#ffffff';
          ctx.fillText('[E] DISMANTLE READY — CUT SOUL ATTACK!', arena.x + arena.w / 2, tY + 20);
        } else {
          ctx.fillStyle = '#9ca3af';
          ctx.fillText(`DISMANTLE COOLDOWN: ${this.dismantleCooldown} TURN(S)`, arena.x + arena.w / 2, tY + 20);
        }
      }
      ctx.restore();
    }
  }

  global.Game = global.Game || {};
  global.Game.BulletHellManager = BulletHellManager;
})(window);
