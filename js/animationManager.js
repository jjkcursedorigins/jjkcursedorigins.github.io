(function (global) {
  'use strict';

  class AnimationManager {
    constructor(particles) {
      this.particles = particles;

      // Current smoothly interpolated battle box (arena)
      this.arena = { x: 130, y: 400, w: 700, h: 160 };
      this.targetArena = { x: 130, y: 400, w: 700, h: 160 };

      this.mahitoHitFlash = 0;
      this.mahitoExpr = 'idle';
      this.mahitoExprTimer = 0;

      // Black Flash / Attack / Dismantle / Blood Manipulation Cinematic Overlay
      this.attackAnim = null;
      this.hitStopTimer = 0;
      this.blackFlashBannerTimer = 0;
      this.blackFlashChainLevel = 1;
      this.maxChainBannerTimer = 0;
      this.dismantleBannerTimer = 0;
      this.convergenceBannerTimer = 0;
      this.piercingBannerTimer = 0;
      this.plasmaBannerTimer = 0;
      this.starRageBannerTimer = 0;
      this.starRageChainLevel = 1;
      this.maxStarRageBannerTimer = 0;
      this.soulStrikeBannerTimer = 0;
      this.wheelSpinBannerTimer = 0;
      this.wheelSpinText = '';
      this.wheelSpinColor = '#facc15';

      // Phase transition / Victory / Mission 2, 3, 4 & 5 cinematics
      this.phaseCutscene = null;
      this.victoryAnim = null;
      this.domainIntensity = 0;
      this.rikaIntensity = 0;
      this.m2IntroActive = false;
      this.m2IntroTimer = 0;
      this.m5IntroActive = false;
      this.m5IntroTimer = 0;
      this.yutaEnding = null;
      this.piercingAnim = null;  // { stage: 'CHARGE'|'FIRE', timer, duration, damage, onDone }
      this.plasmaAnim = null;    // { stage: 'CHARGE'|'FIRE', timer, duration, damage, onDone }
      this.m3YutaCutscene = null; // { stage: 'SHOVE'|'DIALOGUE'|'FADE', timer, duration, fadeAlpha, onDone }
      this.m4Flashback = null;   // { timer, duration, onDone }
      this.m4Story = null;       // { stage: 'MEMORY'|'REFUSAL'|'TURN_AWAY'|'FADE'|'DONE', timer, duration, fadeAlpha, onDone }
      this.transfigurationAnim = null; // { x, y, timer, duration, onDone }
      this.c2m1Intro = null;           // { stage, timer, kenjakuAlpha, onDone }
      this.c2m1Stagger = null;         // { stage, fadeAlpha, timer, duration, onDone }
      this.c2m2Intro = null;           // { stage: 'RECOVER'|'SUMMON', mahoragaAlpha }
      this.c2m2AdaptCutscene = null;   // { stage: 'WHEEL'|'DEMO'|'LEARN' }
      this.c2m2Stagger = null;         // { stage: 'DIALOGUE'|'FADE'|'DONE', fadeAlpha, timer, duration, onDone }
      this.mahoragaState = { active: false, spins: 0, wheelAngle: 0, targetWheelAngle: 0, adapted: false };
      this.shrineClash = null;         // { count, target, timer, maxTimer, result }
      this.chosoRegenVisual = 0;
      this.c2m3Intro = null;           // { stage: 'REALIZATION'|'RESOLVE', timer }
      this.c2m3FakePurple = null;      // { timer, duration, fadeAlpha, onDone }
      this.c2m3Twist = null;           // { stage: 'SURVIVE'|'SLASH'|'FALLEN'|'FADE'|'DONE', timer, duration, fadeAlpha, onDone }
      this.kamehamehaAnim = null;      // { stage: 'CHARGE'|'FIRE', timer, duration, damage, character, hitApplied, onHitApplied, onDone }
      this.kamehamehaBannerTimer = 0;
    }

    setArenaMode(mode, phase, bossId = 'mahito') {
      if (mode === 'MENU' || mode === 'DIALOGUE') {
        this.targetArena = { x: 120, y: 410, w: 720, h: 155 };
      } else if (mode === 'QTE') {
        this.targetArena = { x: 170, y: 365, w: 620, h: 215 };
      } else if (mode === 'DODGE') {
        if (phase === 3 && bossId === 'mahito') {
          // Domain Expansion: noticeably smaller battle arena!
          this.targetArena = { x: 325, y: 345, w: 310, h: 210 };
        } else if (phase === 3 && bossId === 'yuta') {
          this.targetArena = { x: 295, y: 340, w: 370, h: 220 };
        } else if (phase === 4 && bossId === 'kenjaku') {
          this.targetArena = { x: 280, y: 335, w: 400, h: 230 };
        } else {
          this.targetArena = { x: 270, y: 335, w: 420, h: 230 };
        }
      }
    }

    triggerMahitoHit(duration = 0.25, expr = 'hit') {
      this.mahitoHitFlash = duration;
      this.mahitoExpr = expr;
      this.mahitoExprTimer = Math.max(duration + 0.5, 0.8);
    }

    playPlayerAttackAnimation(grade, damage, onDone, opts = {}) {
      const isBF = grade === 'BLACK_FLASH';
      const isConv = grade === 'CONVERGENCE';
      const isSR = grade === 'STAR_RAGE';
      const isLim = grade === 'LAPSE_BLUE';
      const isCrit = grade === 'CRITICAL';
      const isSoulStrike = grade === 'SOUL_STRIKE';
      const chainLevel = opts.chainLevel || 1;
      const character = opts.character || 'yuji';
      const duration = isBF || isSR || isLim || isSoulStrike ? (chainLevel === 4 ? 1.5 : 1.25) : isConv ? 1.05 : 0.65;

      if (isSoulStrike) {
        this.hitStopTimer = 0.28;
        this.soulStrikeBannerTimer = 1.2;
        this.particles.spawnSoulStrikeExplosion(480, 210);
      } else if (isLim) {
        this.hitStopTimer = chainLevel >= 3 ? 0.3 : 0.22;
        this.particles.spawnLimitlessEffect(480, 210, chainLevel);
      } else if (isBF) {
        this.hitStopTimer = chainLevel === 4 ? 0.36 : chainLevel === 3 ? 0.3 : 0.26;
        this.blackFlashBannerTimer = chainLevel >= 3 ? 1.45 : 1.15;
        this.blackFlashChainLevel = chainLevel;
        if (chainLevel >= 4) {
          this.maxChainBannerTimer = 1.85;
        }
        this.particles.spawnBlackFlashExplosion(480, 210, chainLevel);
      } else if (isSR) {
        this.hitStopTimer = chainLevel === 4 ? 0.36 : chainLevel === 3 ? 0.3 : 0.24;
        this.starRageBannerTimer = chainLevel >= 3 ? 1.45 : 1.15;
        this.starRageChainLevel = chainLevel;
        if (chainLevel >= 4) {
          this.maxStarRageBannerTimer = 1.85;
        }
        this.particles.spawnStarRageExplosion(480, 210, chainLevel);
      } else if (isConv) {
        this.hitStopTimer = 0.22;
        this.convergenceBannerTimer = 1.05;
        this.particles.spawnConvergenceImpact(480, 210, chainLevel);
      } else if (grade === 'GREAT') {
        this.particles.triggerShake(9, 0.25);
        const ringCol =
          character === 'yuki'
            ? '#facc15'
            : character === 'choso'
            ? '#ef4444'
            : character === 'sukuna'
            ? '#ff1e3c'
            : '#facc15';
        const burstCols =
          character === 'yuki'
            ? ['#facc15', '#f97316', '#ffffff']
            : character === 'choso'
            ? ['#ef4444', '#991b1b', '#ffffff']
            : character === 'sukuna'
            ? ['#ff1e3c', '#ffffff', '#1c050a']
            : ['#facc15', '#38bdf8', '#ffffff'];
        this.particles.spawnRing(480, 210, 140, ringCol, 4, 0.35);
        this.particles.spawnBurst(480, 210, 28, burstCols, 90, 320, 0.4, 4);
      } else if (grade === 'GOOD') {
        this.particles.triggerShake(5, 0.18);
        const cols =
          character === 'yuki'
            ? ['#fde047', '#f97316']
            : character === 'choso'
            ? ['#ef4444', '#fca5a5']
            : character === 'sukuna'
            ? ['#ff4d6d', '#ffffff']
            : ['#38bdf8', '#ffffff'];
        this.particles.spawnBurst(480, 210, 16, cols, 70, 220, 0.32, 3);
      } else {
        this.particles.spawnBurst(480, 225, 6, ['#94a3b8'], 40, 110, 0.25, 3);
      }

      if (damage > 0) {
        this.triggerMahitoHit(isBF || isConv || isSR || isLim || isCrit || isSoulStrike ? 0.45 : 0.22, 'hit');
        const limNames = opts.noUnhealable
          ? ['LAPSE BLUE!', 'REVERSAL RED!', 'IMAGINARY PURPLE!', 'HOLLOW PURPLE!']
          : ['LAPSE BLUE!', 'REVERSAL RED!', 'IMAGINARY PURPLE! (UNHEALABLE)', 'HOLLOW PURPLE! (UNHEALABLE)'];
        const limColors = ['#38bdf8', '#ef4444', '#a855f7', '#c084fc'];
        this.particles.spawnDamageText(
          480,
          140,
          isSoulStrike
            ? `-${damage} SOUL STRIKE!`
            : isLim
            ? `-${damage} ${limNames[Math.min(3, chainLevel - 1)]}`
            : isBF
            ? `-${damage} (2.5x!)`
            : isSR
            ? `-${damage} STAR RAGE!`
            : isConv
            ? `-${damage} CONVERGENCE!`
            : `-${damage}`,
          isSoulStrike
            ? '#38bdf8'
            : isLim
            ? limColors[Math.min(3, chainLevel - 1)]
            : isBF
            ? '#ff1e3c'
            : isSR
            ? '#facc15'
            : isConv
            ? '#ef4444'
            : grade === 'GREAT' || isCrit
            ? character === 'yuki'
              ? '#f97316'
              : '#facc15'
            : grade === 'GOOD'
            ? '#ffffff'
            : '#94a3b8',
          isBF || isConv || isSR || isLim || isSoulStrike ? 22 : 18
        );
      } else {
        this.particles.spawnDamageText(480, 150, 'MISS!', '#94a3b8', 16);
      }

      const limPoses = ['blue', 'red', 'imaginary', 'hollow'];
      this.attackAnim = {
        timer: duration,
        duration,
        grade,
        damage,
        character,
        pose: isLim
          ? limPoses[Math.min(3, chainLevel - 1)]
          : isConv
          ? 'convergence'
          : character === 'choso'
          ? 'attack'
          : 'punch',
        onDone
      };
    }

    playKamehamehaAnimation(damage, character, onHitApplied, onDone) {
      this.kamehamehaAnim = {
        stage: 'CHARGE',
        timer: 0.55,
        duration: 0.55,
        damage,
        character: character || 'yuji',
        hitApplied: false,
        onHitApplied,
        onDone
      };
      this.particles.spawnKamehamehaCharge(275, 224);
    }

    playPiercingBloodAnimation(damage, onHitApplied, onDone) {
      this.piercingAnim = {
        stage: 'CHARGE',
        timer: 0.45,
        duration: 0.45,
        damage,
        onHitApplied,
        onDone
      };
    }

    playPlasmaWaveAnimation(damage, onHitApplied, onDone) {
      this.plasmaAnim = {
        stage: 'CHARGE',
        timer: 1.05,
        duration: 1.05,
        damage,
        onHitApplied,
        onDone
      };
    }

    startM3YutaCutscene() {
      this.particles.triggerShake(18, 0.5);
      this.m3YutaCutscene = {
        stage: 'SHOVE',
        timer: 0.9,
        duration: 0.9,
        fadeAlpha: 0,
        onDone: null
      };
    }

    fadeM3YutaCutsceneOut(onDone) {
      this.m3YutaCutscene = {
        stage: 'FADE',
        timer: 1.4,
        duration: 1.4,
        fadeAlpha: 0,
        onDone
      };
    }

    playM4Flashback(onDone) {
      this.m4Flashback = {
        timer: 2.5,
        duration: 2.5,
        onDone
      };
    }

    startM4MemoryStage() {
      this.m4Story = {
        stage: 'MEMORY',
        timer: 0,
        duration: 1,
        fadeAlpha: 0,
        onDone: null
      };
    }

    setM4RefusalStage(turnAway = false) {
      if (!this.m4Story) this.m4Story = { stage: 'REFUSAL', timer: 0, duration: 1, fadeAlpha: 0, onDone: null };
      this.m4Story.stage = turnAway ? 'TURN_AWAY' : 'REFUSAL';
    }

    fadeM4StoryOut(onDone) {
      this.m4Story = {
        stage: 'FADE',
        timer: 1.45,
        duration: 1.45,
        fadeAlpha: 0,
        onDone
      };
    }

    playDismantleAnimation(damage, isCounter, onDone) {
      const duration = isCounter ? 1.15 : 0.95;
      this.hitStopTimer = 0.18;
      this.dismantleBannerTimer = 1.1;
      this.particles.spawnDismantleSlashes(480, 210, false);
      if (isCounter) {
        this.particles.spawnDismantleSlashes(480, 440, true);
      }
      this.triggerMahitoHit(0.45, 'hit');
      this.particles.spawnDamageText(480, 140, `-${damage} DISMANTLE!`, '#ff1e3c', 22);
      this.attackAnim = {
        timer: duration,
        duration,
        grade: 'DISMANTLE',
        damage,
        character: 'sukuna',
        pose: 'dismantle',
        onDone
      };
    }

    playPhaseCutscene(targetPhase, onDone, bossId = 'mahito') {
      const isYuta = bossId === 'yuta';
      const isNaoya = bossId === 'naoya';
      const isTrueUzumaki = bossId === 'kenjaku' && targetPhase === 4;
      this.particles.triggerShake(isTrueUzumaki ? 22 : targetPhase === 3 ? 16 : 11, isTrueUzumaki ? 1.4 : 1.1);
      this.particles.spawnRing(
        480,
        210,
        isTrueUzumaki ? 360 : 280,
        isYuta || isNaoya ? '#38bdf8' : isTrueUzumaki || targetPhase === 3 ? '#f43f5e' : '#a855f7',
        isTrueUzumaki ? 9 : 6,
        0.8
      );
      this.particles.spawnBurst(
        480,
        210,
        isTrueUzumaki ? 72 : 48,
        isYuta || isNaoya ? ['#38bdf8', '#bae6fd', '#082f49'] : ['#a855f7', '#f43f5e', '#1e102e'],
        90,
        isTrueUzumaki ? 440 : 360,
        0.85,
        5
      );
      const dur = isTrueUzumaki ? 1.8 : 1.45;
      this.phaseCutscene = { timer: dur, duration: dur, targetPhase, bossId, onDone };
    }

    playTransfigurationDefeat(x, y, onDone) {
      this.hitStopTimer = 0.28;
      this.particles.triggerShake(26, 1.35);
      this.particles.spawnRing(x, y, 220, '#c084fc', 8, 0.65);
      this.particles.spawnRing(x, y, 160, '#f43f5e', 6, 0.55);
      this.particles.spawnBurst(x, y, 64, ['#a855f7', '#f43f5e', '#ffffff', '#1e0b36'], 110, 420, 0.9, 5);
      this.particles.spawnDamageText(x, y - 24, 'IDLE TRANSFIGURATION!', '#f43f5e', 18);
      this.transfigurationAnim = {
        x,
        y,
        timer: 1.5,
        duration: 1.5,
        onDone
      };
    }

    startYutaEnding() {
      this.yutaEnding = {
        stage: 'DIALOGUE',
        timer: 0,
        duration: 1,
        fadeAlpha: 0,
        onDone: null
      };
    }

    playYutaEndingFinisher(onDone) {
      this.particles.spawnKatanaSlashes(480, 250, true);
      this.yutaEnding = {
        stage: 'FINISHER',
        timer: 2.1,
        duration: 2.1,
        fadeAlpha: 0.85,
        onDone
      };
    }

    playVictoryFinisher(onDone, character = 'yuji', isDismantle = false) {
      this.hitStopTimer = 0.28;
      if (character === 'yuki') {
        this.starRageBannerTimer = 1.25;
        this.starRageChainLevel = 4;
        this.particles.spawnStarRageExplosion(480, 210, 4);
      } else if (isDismantle) {
        this.dismantleBannerTimer = 1.2;
        this.particles.spawnDismantleSlashes(480, 210, true);
      } else {
        this.blackFlashBannerTimer = 1.2;
        this.blackFlashChainLevel = 4;
        this.particles.spawnBlackFlashExplosion(480, 210, 4);
      }
      this.victoryAnim = { timer: 2.2, duration: 2.2, character, isDismantle, onDone };
    }

    update(dt, currentPhase, bossId = 'mahito') {
      // Smoothly interpolate arena bounds
      const lerp = Math.min(1, dt * 11);
      this.arena.x += (this.targetArena.x - this.arena.x) * lerp;
      this.arena.y += (this.targetArena.y - this.arena.y) * lerp;
      this.arena.w += (this.targetArena.w - this.arena.w) * lerp;
      this.arena.h += (this.targetArena.h - this.arena.h) * lerp;

      // Domain / Rika background intensities
      const targetDomain = bossId === 'mahito' && currentPhase === 3 ? 1 : 0;
      this.domainIntensity += (targetDomain - this.domainIntensity) * Math.min(1, dt * 2.5);

      const targetRika = bossId === 'yuta' ? (currentPhase === 3 ? 1 : currentPhase === 2 ? 0.6 : 0) : 0;
      this.rikaIntensity += (targetRika - this.rikaIntensity) * Math.min(1, dt * 2.5);

      if (this.m2IntroActive) {
        this.m2IntroTimer += dt;
      }
      if (this.m5IntroActive) {
        this.m5IntroTimer += dt;
      }

      if (this.yutaEnding) {
        if (this.yutaEnding.stage === 'DIALOGUE') {
          this.yutaEnding.fadeAlpha = Math.min(0.88, this.yutaEnding.fadeAlpha + dt * 0.9);
        } else if (this.yutaEnding.stage === 'FINISHER') {
          this.yutaEnding.timer -= dt;
          if (this.yutaEnding.timer <= 0) {
            const cb = this.yutaEnding.onDone;
            this.yutaEnding.stage = 'DONE';
            if (cb) cb();
          }
        }
      }

      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      }
      if (this.blackFlashBannerTimer > 0) {
        this.blackFlashBannerTimer = Math.max(0, this.blackFlashBannerTimer - dt);
      }
      if (this.maxChainBannerTimer > 0) {
        this.maxChainBannerTimer = Math.max(0, this.maxChainBannerTimer - dt);
      }
      if (this.dismantleBannerTimer > 0) {
        this.dismantleBannerTimer = Math.max(0, this.dismantleBannerTimer - dt);
      }
      if (this.convergenceBannerTimer > 0) {
        this.convergenceBannerTimer = Math.max(0, this.convergenceBannerTimer - dt);
      }
      if (this.piercingBannerTimer > 0) {
        this.piercingBannerTimer = Math.max(0, this.piercingBannerTimer - dt);
      }
      if (this.plasmaBannerTimer > 0) {
        this.plasmaBannerTimer = Math.max(0, this.plasmaBannerTimer - dt);
      }
      if (this.starRageBannerTimer > 0) {
        this.starRageBannerTimer = Math.max(0, this.starRageBannerTimer - dt);
      }
      if (this.maxStarRageBannerTimer > 0) {
        this.maxStarRageBannerTimer = Math.max(0, this.maxStarRageBannerTimer - dt);
      }
      if (this.soulStrikeBannerTimer > 0) {
        this.soulStrikeBannerTimer = Math.max(0, this.soulStrikeBannerTimer - dt);
      }
      if (this.wheelSpinBannerTimer > 0) {
        this.wheelSpinBannerTimer = Math.max(0, this.wheelSpinBannerTimer - dt);
      }
      if (this.kamehamehaBannerTimer > 0) {
        this.kamehamehaBannerTimer = Math.max(0, this.kamehamehaBannerTimer - dt);
      }
      if (this.mahoragaState.active) {
        this.mahoragaState.wheelAngle +=
          (this.mahoragaState.targetWheelAngle - this.mahoragaState.wheelAngle) * Math.min(1, dt * 8);
      }
      if (this.c2m2Intro && this.c2m2Intro.stage === 'SUMMON') {
        this.c2m2Intro.mahoragaAlpha = Math.min(1, this.c2m2Intro.mahoragaAlpha + dt * 1.4);
      }
      if (this.c2m2Stagger && this.c2m2Stagger.stage === 'FADE') {
        this.c2m2Stagger.timer -= dt;
        this.c2m2Stagger.fadeAlpha = Math.min(1, 1 - this.c2m2Stagger.timer / this.c2m2Stagger.duration);
        if (this.c2m2Stagger.timer <= 0) {
          const cb = this.c2m2Stagger.onDone;
          this.c2m2Stagger.stage = 'DONE';
          if (cb) cb();
        }
      }

      if (this.c2m1Intro) {
        this.c2m1Intro.timer += dt;
        if (this.c2m1Intro.stage === 'RED_FIRE') {
          this.c2m1Intro.kenjakuAlpha = Math.max(0, this.c2m1Intro.kenjakuAlpha - dt * 1.15);
        }
      }

      if (this.c2m1Stagger && this.c2m1Stagger.stage === 'FADE') {
        this.c2m1Stagger.timer -= dt;
        this.c2m1Stagger.fadeAlpha = Math.min(1, 1 - this.c2m1Stagger.timer / this.c2m1Stagger.duration);
        if (this.c2m1Stagger.timer <= 0) {
          const cb = this.c2m1Stagger.onDone;
          this.c2m1Stagger.stage = 'DONE';
          if (cb) cb();
        }
      }

      if (this.c2m3Intro) {
        this.c2m3Intro.timer += dt;
      }

      if (this.c2m3FakePurple) {
        this.c2m3FakePurple.timer -= dt;
        const p = 1 - Math.max(0, this.c2m3FakePurple.timer) / this.c2m3FakePurple.duration;
        this.c2m3FakePurple.fadeAlpha = p > 0.65 ? Math.min(0.85, (p - 0.65) / 0.35 * 0.85) : 0;
        if (Math.random() < 0.7) {
          this.particles.spawnBurst(
            480 + (Math.random() - 0.5) * 260,
            215 + (Math.random() - 0.5) * 140,
            3,
            ['#c084fc', '#a855f7', '#ffffff', '#7e22ce'],
            60,
            280,
            0.45,
            5
          );
        }
        if (this.c2m3FakePurple.timer <= 0) {
          const cb = this.c2m3FakePurple.onDone;
          this.c2m3FakePurple = null;
          if (cb) cb();
        }
      }

      if (this.c2m3Twist) {
        if (this.c2m3Twist.stage === 'SLASH') {
          this.c2m3Twist.timer -= dt;
          if (this.c2m3Twist.timer <= 0) {
            const cb = this.c2m3Twist.onDone;
            this.c2m3Twist.stage = 'FALLEN';
            this.c2m3Twist.onDone = null;
            if (cb) cb();
          }
        } else if (this.c2m3Twist.stage === 'FADE') {
          this.c2m3Twist.timer -= dt;
          this.c2m3Twist.fadeAlpha = Math.min(1, 1 - this.c2m3Twist.timer / this.c2m3Twist.duration);
          if (this.c2m3Twist.timer <= 0) {
            const cb = this.c2m3Twist.onDone;
            this.c2m3Twist.stage = 'DONE';
            if (cb) cb();
          }
        }
      }

      if (this.kamehamehaAnim) {
        this.kamehamehaAnim.timer -= dt;
        if (this.kamehamehaAnim.stage === 'CHARGE') {
          if (this.kamehamehaAnim.timer <= 0) {
            this.kamehamehaAnim.stage = 'FIRE';
            this.kamehamehaAnim.timer = 1.0;
            this.kamehamehaAnim.duration = 1.0;
            this.kamehamehaBannerTimer = 1.25;
            this.hitStopTimer = 0.16;
            this.particles.spawnKamehamehaBeam(280, 226, 515, 214);
            this.triggerMahitoHit(0.55, 'hit');
            this.particles.spawnDamageText(480, 138, `-${this.kamehamehaAnim.damage} KAMEHAMEHA!`, '#38bdf8', 22);
            if (!this.kamehamehaAnim.hitApplied) {
              this.kamehamehaAnim.hitApplied = true;
              if (this.kamehamehaAnim.onHitApplied) this.kamehamehaAnim.onHitApplied();
            }
          }
        } else if (this.kamehamehaAnim.timer <= 0) {
          const cb = this.kamehamehaAnim.onDone;
          this.kamehamehaAnim = null;
          if (cb) cb();
        }
      }

      if (this.piercingAnim) {
        this.piercingAnim.timer -= dt;
        if (this.piercingAnim.timer <= 0) {
          if (this.piercingAnim.stage === 'CHARGE') {
            this.piercingAnim.stage = 'FIRE';
            this.piercingAnim.timer = 0.78;
            this.piercingAnim.duration = 0.78;
            this.piercingBannerTimer = 1.0;
            this.hitStopTimer = 0.14;
            this.particles.spawnPiercingBloodBeam(295, 224, 520, 212, 20, 0.6);
            this.triggerMahitoHit(0.45, 'hit');
            this.particles.spawnDamageText(480, 140, `-${this.piercingAnim.damage} PIERCING BLOOD!`, '#ef4444', 20);
            if (this.piercingAnim.onHitApplied) this.piercingAnim.onHitApplied();
          } else {
            const cb = this.piercingAnim.onDone;
            this.piercingAnim = null;
            if (cb) cb();
          }
        }
      }

      if (this.plasmaAnim) {
        if (this.plasmaAnim.stage === 'CHARGE') {
          if (Math.random() < 0.75) {
            const ang = Math.random() * Math.PI * 2;
            const r = 130 + Math.random() * 90;
            this.particles.spawnBurst(
              260 + Math.cos(ang) * r,
              225 + Math.sin(ang) * r,
              2,
              ['#ef4444', '#991b1b', '#ffffff'],
              20,
              60,
              0.25,
              4
            );
          }
          this.plasmaAnim.timer -= dt;
          if (this.plasmaAnim.timer <= 0) {
            this.plasmaAnim.stage = 'FIRE';
            this.plasmaAnim.timer = 1.15;
            this.plasmaAnim.duration = 1.15;
            this.plasmaBannerTimer = 1.35;
            this.hitStopTimer = 0.24;
            this.particles.spawnPlasmaWaveBlast(270, 225, 515, 215);
            this.triggerMahitoHit(0.65, 'hit');
            this.particles.spawnDamageText(480, 136, `-${this.plasmaAnim.damage} PLASMA WAVE!`, '#ff1e3c', 22);
            if (this.plasmaAnim.onHitApplied) this.plasmaAnim.onHitApplied();
          }
        } else {
          this.plasmaAnim.timer -= dt;
          if (this.plasmaAnim.timer <= 0) {
            const cb = this.plasmaAnim.onDone;
            this.plasmaAnim = null;
            if (cb) cb();
          }
        }
      }

      if (this.m3YutaCutscene) {
        if (this.m3YutaCutscene.stage === 'SHOVE') {
          this.m3YutaCutscene.timer -= dt;
          if (this.m3YutaCutscene.timer <= 0) {
            this.m3YutaCutscene.stage = 'DIALOGUE';
          }
        } else if (this.m3YutaCutscene.stage === 'FADE') {
          this.m3YutaCutscene.timer -= dt;
          this.m3YutaCutscene.fadeAlpha = Math.min(1, 1 - this.m3YutaCutscene.timer / this.m3YutaCutscene.duration);
          if (this.m3YutaCutscene.timer <= 0) {
            const cb = this.m3YutaCutscene.onDone;
            this.m3YutaCutscene.stage = 'DONE';
            if (cb) cb();
          }
        }
      }

      if (this.chosoRegenVisual > 0) {
        this.chosoRegenVisual = Math.max(0, this.chosoRegenVisual - dt);
      }

      if (this.m4Flashback) {
        this.m4Flashback.timer -= dt;
        if (this.m4Flashback.timer <= 0) {
          const cb = this.m4Flashback.onDone;
          this.m4Flashback = null;
          if (cb) cb();
        }
      }

      if (this.m4Story && this.m4Story.stage === 'FADE') {
        this.m4Story.timer -= dt;
        this.m4Story.fadeAlpha = Math.min(1, 1 - this.m4Story.timer / this.m4Story.duration);
        if (this.m4Story.timer <= 0) {
          const cb = this.m4Story.onDone;
          this.m4Story.stage = 'DONE';
          if (cb) cb();
        }
      }
      if (this.mahitoHitFlash > 0) {
        this.mahitoHitFlash = Math.max(0, this.mahitoHitFlash - dt);
      }
      if (this.mahitoExprTimer > 0) {
        this.mahitoExprTimer -= dt;
        if (this.mahitoExprTimer <= 0) {
          this.mahitoExpr = 'idle';
        }
      }

      if (this.attackAnim) {
        this.attackAnim.timer -= dt;
        if (this.attackAnim.timer <= 0) {
          const cb = this.attackAnim.onDone;
          this.attackAnim = null;
          if (cb) cb();
        }
      }

      if (this.phaseCutscene) {
        this.phaseCutscene.timer -= dt;
        if (this.phaseCutscene.timer <= 0) {
          const cb = this.phaseCutscene.onDone;
          this.phaseCutscene = null;
          if (cb) cb();
        }
      }

      if (this.transfigurationAnim) {
        this.transfigurationAnim.timer -= dt;
        if (Math.random() < 0.65) {
          this.particles.spawnBurst(
            this.transfigurationAnim.x,
            this.transfigurationAnim.y,
            4,
            ['#c084fc', '#f43f5e', '#1e0b36'],
            40,
            180,
            0.35,
            4
          );
        }
        if (this.transfigurationAnim.timer <= 0) {
          const cb = this.transfigurationAnim.onDone;
          this.transfigurationAnim = null;
          if (cb) cb();
        }
      }

      if (this.victoryAnim) {
        this.victoryAnim.timer -= dt;
        if (this.victoryAnim.timer <= 0) {
          const cb = this.victoryAnim.onDone;
          this.victoryAnim = null;
          if (cb) cb();
        }
      }
    }

    drawBackdrop(ctx, time, phase, bossId = 'mahito') {
      // Base void black
      ctx.fillStyle =
        bossId === 'sukuna_final'
          ? '#05060d'
          : bossId === 'kenjaku'
          ? '#070512'
          : bossId === 'choso'
          ? '#090507'
          : bossId === 'naoya'
          ? '#0a0305'
          : bossId === 'yuta'
          ? '#030610'
          : '#040307';
      ctx.fillRect(0, 0, 960, 680);

      // Subtle retro perspective grid lines / subway station tiles
      ctx.save();
      if (bossId === 'sukuna_final') {
        ctx.strokeStyle =
          this.c2m3Twist
            ? 'rgba(220, 38, 38, 0.24)'
            : phase === 3
            ? 'rgba(148, 163, 184, 0.16)'
            : 'rgba(96, 165, 250, 0.12)';
      } else if (bossId === 'kenjaku') {
        ctx.strokeStyle =
          phase >= 4
            ? 'rgba(244, 63, 94, 0.34)'
            : phase === 3
            ? 'rgba(147, 51, 234, 0.24)'
            : phase === 2
            ? 'rgba(79, 70, 229, 0.22)'
            : 'rgba(167, 139, 250, 0.14)';
      } else if (bossId === 'choso') {
        // Underground subway tiled wall & concrete pillars
        ctx.fillStyle = 'rgba(30, 22, 26, 0.55)';
        ctx.fillRect(60, 40, 48, 560);
        ctx.fillRect(852, 40, 48, 560);
        ctx.strokeStyle =
          phase === 3 ? 'rgba(239, 68, 68, 0.22)' : 'rgba(153, 27, 27, 0.16)';
      } else if (bossId === 'naoya') {
        ctx.strokeStyle =
          phase === 3
            ? 'rgba(239, 68, 68, 0.22)'
            : 'rgba(185, 28, 28, 0.16)';
      } else if (bossId === 'yuta') {
        ctx.strokeStyle =
          phase === 3
            ? 'rgba(56, 189, 248, 0.2)'
            : phase === 2
            ? 'rgba(124, 58, 237, 0.18)'
            : 'rgba(56, 189, 248, 0.12)';
      } else {
        ctx.strokeStyle = phase === 3 ? 'rgba(244, 63, 94, 0.16)' : 'rgba(139, 92, 246, 0.14)';
      }
      ctx.lineWidth = 1;
      const scroll = (time * 28) % 48;
      for (let y = 0; y < 680; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y + scroll);
        ctx.lineTo(960, y + scroll);
        ctx.stroke();
      }
      for (let x = 0; x < 960; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 680);
        ctx.stroke();
      }

      // Naoya Phase 3 Maximum Speed streaks + Plasma Wave darkening
      if (bossId === 'naoya' && phase === 3) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const sy = ((i * 73 + Math.floor(time * 420)) % 660);
          ctx.beginPath();
          ctx.moveTo(0, sy);
          ctx.lineTo(960, sy);
          ctx.stroke();
        }
      }
      if (this.plasmaAnim) {
        ctx.fillStyle = 'rgba(15, 0, 2, 0.72)';
        ctx.fillRect(0, 0, 960, 680);
      }

      // Yuta Phase 2/3 Rika atmosphere
      if (bossId === 'yuta' && this.rikaIntensity > 0.02) {
        ctx.globalAlpha = this.rikaIntensity * 0.65;
        const grad = ctx.createRadialGradient(480, 210, 40, 480, 280, 520);
        grad.addColorStop(0, phase === 3 ? 'rgba(30, 58, 138, 0.55)' : 'rgba(76, 29, 149, 0.5)');
        grad.addColorStop(0.65, 'rgba(10, 8, 28, 0.55)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0.95)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 960, 680);
      }

      // Phase 3 Domain Expansion: Self-Embodiment of Perfection backdrop
      if (this.domainIntensity > 0.02) {
        ctx.globalAlpha = this.domainIntensity * 0.65;
        const grad = ctx.createRadialGradient(480, 240, 40, 480, 280, 520);
        grad.addColorStop(0, 'rgba(88, 28, 135, 0.55)');
        grad.addColorStop(0.6, 'rgba(30, 10, 45, 0.45)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0.95)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 960, 680);

        // Interlocking pixel hands framing the Domain
        const Sprites = global.Game.Sprites;
        ctx.globalAlpha = this.domainIntensity * 0.42;
        for (let i = 0; i < 6; i++) {
          const sway = Math.sin(time * 2.2 + i) * 10;
          Sprites.drawIdleHand(ctx, 88 + (i % 2) * 35, 110 + i * 90 + sway, Math.PI / 2, 3, true);
          Sprites.drawIdleHand(ctx, 872 - (i % 2) * 35, 110 + i * 90 - sway, -Math.PI / 2, 3, true);
        }
      }
      ctx.restore();
    }

    drawBossAndCombatants(ctx, time, phase, bossHp, bossMaxHp, gameOverOrVictory, character = 'yuji', bossId = 'mahito') {
      const Sprites = global.Game.Sprites;

      // Chapter 2 Mission 3 Opening Cutscene (Megumi Vessel Realization)
      if (this.c2m3Intro && bossId === 'sukuna_final') {
        ctx.save();
        ctx.fillStyle = 'rgba(4, 6, 16, 0.45)';
        ctx.fillRect(0, 0, 960, 680);
        const gojoPose = this.c2m3Intro.stage === 'RESOLVE' ? 'windup' : 'idle';
        Sprites.drawGojo(ctx, 275, 240, 5, gojoPose, false);
        Sprites.drawSukunaBoss(ctx, 565, 220, 1, 'smug', time, false, false);
        // Faint blue-shadow memory silhouette around Sukuna hinting at Megumi
        ctx.globalAlpha = 0.22 + 0.1 * Math.sin(time * 2.6);
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 2;
        ctx.strokeRect(508, 134, 114, 168);
        ctx.restore();
        return;
      }

      // Chapter 2 Mission 3 Fake Victory Hollow Purple Explosion
      if (this.c2m3FakePurple && bossId === 'sukuna_final') {
        const prog = 1 - Math.max(0, this.c2m3FakePurple.timer) / this.c2m3FakePurple.duration;
        const bossAlpha = Math.max(0, 1 - prog * 1.35);
        Sprites.drawGojo(ctx, 270, 240, 5, 'hollow', true);
        if (bossAlpha > 0) {
          ctx.save();
          ctx.globalAlpha = bossAlpha;
          Sprites.drawSukunaBoss(ctx, 520, 220, phase, 'hit', time, prog < 0.55, false);
          ctx.restore();
        }
        // Expanding massive Hollow Purple sphere
        ctx.save();
        const r = 38 + prog * 360;
        const grad = ctx.createRadialGradient(490, 215, r * 0.15, 490, 215, r);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        grad.addColorStop(0.38, 'rgba(192, 132, 252, 0.85)');
        grad.addColorStop(0.75, 'rgba(126, 34, 206, 0.52)');
        grad.addColorStop(1, 'rgba(88, 28, 135, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(490, 215, r, 0, Math.PI * 2);
        ctx.fill();
        if (this.c2m3FakePurple.fadeAlpha > 0) {
          ctx.fillStyle = `rgba(18, 6, 32, ${this.c2m3FakePurple.fadeAlpha})`;
          ctx.fillRect(0, 0, 960, 680);
        }
        ctx.restore();
        return;
      }

      // Chapter 2 Mission 3 Twist & Ultimate World Cutting Slash
      if (this.c2m3Twist && bossId === 'sukuna_final') {
        const st = this.c2m3Twist.stage;
        ctx.save();
        ctx.fillStyle = 'rgba(4, 2, 6, 0.72)';
        ctx.fillRect(0, 0, 960, 680);

        // Sukuna standing tattered, victorious
        Sprites.drawSukunaBoss(ctx, 575, 216, 3, st === 'SURVIVE' ? 'attack' : 'smug', time, false, false);

        if (st === 'SURVIVE') {
          Sprites.drawGojo(ctx, 275, 240, 5, 'windup', false);
        } else if (st === 'SLASH') {
          const prog = 1 - Math.max(0, this.c2m3Twist.timer) / this.c2m3Twist.duration;
          Sprites.drawGojo(ctx, 275, 240, 5, 'windup', false);
          // Reality-cleaving flash and colossal spatial cut
          if (prog < 0.28) {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.42 * (1 - prog / 0.28)})`;
            ctx.fillRect(0, 0, 960, 680);
          }
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 34;
          ctx.beginPath();
          ctx.moveTo(0, 395);
          ctx.lineTo(960, 75);
          ctx.stroke();

          ctx.strokeStyle = '#ff1e3c';
          ctx.lineWidth = 18;
          ctx.beginPath();
          ctx.moveTo(0, 395);
          ctx.lineTo(960, 75);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(0, 395);
          ctx.lineTo(960, 75);
          ctx.stroke();

          // Orthogonal secondary cleave across Gojo
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(95, 115);
          ctx.lineTo(445, 345);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.font = 'bold 20px "Press Start 2P", monospace';
          ctx.fillStyle = '#000000';
          ctx.fillText('ULTIMATE WORLD CUTTING SLASH', 483, 83);
          ctx.fillStyle = Math.sin(time * 42) > 0 ? '#ff1e3c' : '#ffffff';
          ctx.fillText('ULTIMATE WORLD CUTTING SLASH', 480, 80);
        } else {
          // Fallen Gojo silhouette on the dark floor
          ctx.fillStyle = '#0b1020';
          ctx.fillRect(210, 294, 130, 26);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(218, 286, 36, 22);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(256, 296, 78, 20);
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(244, 314, 52, 10);
        }

        if (st === 'FADE' || st === 'DONE') {
          ctx.fillStyle = `rgba(0, 0, 0, ${this.c2m3Twist.fadeAlpha})`;
          ctx.fillRect(0, 0, 960, 680);
        }
        ctx.restore();
        return;
      }

      // Chapter 2 Mission 1 Opening Cutscene (Unsealing -> Red -> Kenjaku Reappears -> Sukuna Arrives)
      if (this.c2m1Intro && bossId === 'sukuna_unsealed') {
        const st = this.c2m1Intro.stage;
        if (st === 'UNSEAL') {
          Sprites.drawGojo(ctx, 310, 240, 5, 'windup', false);
          Sprites.drawKenjaku(ctx, 680, 220, 1, 'smug', time, false);
        } else if (st === 'RED_FIRE') {
          Sprites.drawGojo(ctx, 310, 240, 5, 'red', true);
          ctx.save();
          ctx.globalAlpha = this.c2m1Intro.kenjakuAlpha;
          Sprites.drawKenjaku(ctx, 680, 220, 1, 'hit', time, this.c2m1Intro.kenjakuAlpha > 0.6);
          ctx.restore();
        } else if (st === 'KENJAKU_TOP') {
          Sprites.drawGojo(ctx, 310, 250, 5, 'windup', false);
          Sprites.drawKenjaku(ctx, 310, 114, 1, 'smug', time, false);
        } else if (st === 'SUKUNA_ARRIVES') {
          Sprites.drawGojo(ctx, 270, 245, 5, 'windup', false);
          Sprites.drawSukunaBoss(ctx, 560, 222, 1, 'attack', time, false, false);
        }
        return;
      }

      // Chapter 2 Mission 2 Opening Cutscene & Adaptation Complete Cutscene
      if (this.c2m2Intro && bossId === 'sukuna_mahoraga') {
        Sprites.drawGojo(ctx, 240, 218, 5, 'windup', false);
        Sprites.drawSukunaBoss(ctx, 470, 216, 1, 'attack', time, false, false);
        if (this.c2m2Intro.stage === 'SUMMON') {
          ctx.save();
          ctx.globalAlpha = this.c2m2Intro.mahoragaAlpha;
          Sprites.drawMahoraga(ctx, 650, 218, time, 0, this.mahoragaState.wheelAngle, false);
          ctx.restore();
        }
        return;
      }

      if (this.c2m2AdaptCutscene && bossId === 'sukuna_mahoraga') {
        Sprites.drawGojo(ctx, 240, 218, 5, 'windup', this.c2m2AdaptCutscene.stage === 'DEMO');
        Sprites.drawSukunaBoss(ctx, 470, 216, 1, 'attack', time, false, false);
        Sprites.drawMahoraga(ctx, 640, 218, time, 3, this.mahoragaState.wheelAngle, true);
        if (this.c2m2AdaptCutscene.stage === 'DEMO') {
          ctx.save();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(150, 285);
          ctx.lineTo(350, 155);
          ctx.stroke();
          ctx.restore();
        }
        return;
      }

      if (this.c2m2Stagger && bossId === 'sukuna_mahoraga') {
        Sprites.drawGojo(ctx, 240, 218, 5, 'windup', false);
        Sprites.drawSukunaBoss(ctx, 435, 232, 1, 'hit', time, false, false);
        Sprites.drawMahoraga(
          ctx,
          625,
          220,
          time,
          this.mahoragaState.spins,
          this.mahoragaState.wheelAngle,
          this.mahoragaState.adapted
        );
        if (this.c2m2Stagger.stage === 'FADE' || this.c2m2Stagger.stage === 'DONE') {
          ctx.save();
          ctx.fillStyle = `rgba(0, 0, 0, ${this.c2m2Stagger.fadeAlpha})`;
          ctx.fillRect(0, 0, 960, 680);
          ctx.restore();
        }
        return;
      }

      // Chapter 2 Mission 1 Stagger Ending
      if (this.c2m1Stagger && bossId === 'sukuna_unsealed') {
        Sprites.drawGojo(ctx, 270, 245, 5, 'windup', false);
        Sprites.drawSukunaBoss(ctx, 540, 234, 1, 'hit', time, false, false);
        if (this.c2m1Stagger.stage === 'FADE' || this.c2m1Stagger.stage === 'DONE') {
          ctx.save();
          ctx.fillStyle = `rgba(0, 0, 0, ${this.c2m1Stagger.fadeAlpha})`;
          ctx.fillRect(0, 0, 960, 680);
          ctx.restore();
        }
        return;
      }

      // Mission 5 Introduction Cutscene: Yuki vs Kenjaku
      if (this.m5IntroActive && bossId === 'kenjaku') {
        const approach = Math.min(1, this.m5IntroTimer / 1.2);
        const yukiX = Math.round(210 + approach * 100);
        const kenjakuX = Math.round(750 - approach * 100);
        Sprites.drawYuki(ctx, yukiX, 240, 5, 'windup', false);
        Sprites.drawKenjaku(ctx, kenjakuX, 226, 1, 'smug', time, false);

        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 14px "Press Start 2P", monospace';
        ctx.fillStyle = '#facc15';
        ctx.fillText('YUKI TSUKUMO VS. KENJAKU', 480, 74);
        ctx.restore();
        return;
      }

      // Mission 2 Introduction Cutscene: Yuji vs approaching Yuta
      if (this.m2IntroActive && bossId === 'yuta') {
        const approach = Math.min(1, this.m2IntroTimer / 1.4);
        const yutaX = Math.round(760 - approach * 130);
        Sprites.drawYujiAttack(ctx, 310, 245, 5, 'windup', false);
        Sprites.drawYuta(ctx, yutaX, 230, 1, 'idle', time, false);
        return;
      }

      // Mission 2 Scripted Ending Cinematic
      if (this.yutaEnding && bossId === 'yuta') {
        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${this.yutaEnding.fadeAlpha})`;
        ctx.fillRect(0, 0, 960, 680);

        if (this.yutaEnding.stage === 'DIALOGUE') {
          Sprites.drawYujiKneeling(ctx, 325, 275, 5);
          Sprites.drawYuta(ctx, 610, 235, 3, 'attack', time, false);
        } else if (this.yutaEnding.stage === 'FINISHER') {
          const prog = 1 - this.yutaEnding.timer / this.yutaEnding.duration;
          if (prog < 0.48) {
            Sprites.drawYujiKneeling(ctx, 360, 275, 5);
            Sprites.drawYuta(ctx, 520 - prog * 140, 235, 3, 'attack', time, false);
          }
          // Dramatic slash flash and fade to black
          const blackFade = prog > 0.45 ? Math.min(1, (prog - 0.45) / 0.45) : 0;
          ctx.fillStyle = `rgba(0, 0, 0, ${blackFade})`;
          ctx.fillRect(0, 0, 960, 680);
          if (prog > 0.35 && prog < 0.65) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(120, 100);
            ctx.lineTo(840, 420);
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, 960, 680);
        }
        ctx.restore();
        return;
      }

      // Mission 4 Flashback Title Overlay
      if (this.m4Flashback) {
        const prog = 1 - this.m4Flashback.timer / this.m4Flashback.duration;
        const alpha = prog < 0.18 ? prog / 0.18 : prog > 0.8 ? (1 - prog) / 0.2 : 1;
        ctx.save();
        ctx.fillStyle = `rgba(10, 6, 4, ${0.95 * alpha})`;
        ctx.fillRect(0, 0, 960, 680);

        // Warm sepia scanlines
        ctx.fillStyle = `rgba(217, 160, 91, ${0.08 * alpha})`;
        for (let y = 0; y < 680; y += 8) {
          ctx.fillRect(0, y, 960, 2);
        }

        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.font = 'bold 34px "Press Start 2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('FLASHBACK', 484, 304);
        ctx.fillStyle = '#fef3c7';
        ctx.fillText('FLASHBACK', 480, 300);

        ctx.font = '14px "Press Start 2P", monospace';
        ctx.fillStyle = '#d97706';
        ctx.fillText('Somewhere in the past...', 480, 355);
        ctx.restore();
        return;
      }

      // Mission 4 Invasive Memories & Refusal Sequence
      if (this.m4Story && bossId === 'choso') {
        ctx.save();
        if (this.m4Story.stage === 'MEMORY') {
          ctx.fillStyle = 'rgba(5, 3, 10, 0.84)';
          ctx.fillRect(0, 0, 960, 680);

          // Subtle memory distortion bars
          ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
          for (let i = 0; i < 6; i++) {
            const dy = ((i * 113 + Math.floor(time * 95)) % 640);
            ctx.fillRect(0, dy, 960, 6);
          }

          this._drawM4MemoryPanels(ctx, time);
          Sprites.drawChosoBoss(ctx, 480, 232, phase, 'confused', time, false, false);
        } else if (this.m4Story.stage === 'REFUSAL' || this.m4Story.stage === 'TURN_AWAY') {
          ctx.fillStyle = 'rgba(6, 4, 8, 0.65)';
          ctx.fillRect(0, 0, 960, 680);
          Sprites.drawYujiKneeling(ctx, 315, 272, 5);
          const chosoX = this.m4Story.stage === 'TURN_AWAY' ? 635 : 535;
          Sprites.drawChosoBoss(ctx, chosoX, 235, 1, 'confused', time, false, false);
        } else {
          ctx.fillStyle = `rgba(0, 0, 0, ${this.m4Story.fadeAlpha})`;
          ctx.fillRect(0, 0, 960, 680);
        }
        ctx.restore();
        return;
      }

      // Mission 3 Yuta Interruption Cutscene
      if (this.m3YutaCutscene && bossId === 'naoya') {
        ctx.save();
        ctx.fillStyle = 'rgba(4, 2, 8, 0.72)';
        ctx.fillRect(0, 0, 960, 680);

        // Dramatic lighting cone on Yuta
        const grad = ctx.createRadialGradient(475, 220, 20, 475, 220, 240);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 960, 680);

        const shoveProg =
          this.m3YutaCutscene.stage === 'SHOVE'
            ? 1 - this.m3YutaCutscene.timer / this.m3YutaCutscene.duration
            : 1;
        const chosoX = Math.round(350 - shoveProg * 145);
        const yutaX = Math.round(620 - shoveProg * 155);

        Sprites.drawChoso(ctx, chosoX, 245, 5, 'windup', false);
        Sprites.drawYuta(ctx, yutaX, 232, 1, 'idle', time, false);
        Sprites.drawNaoya(ctx, 730, 250, 1, 'hit', time, false, 0);

        if (this.m3YutaCutscene.stage === 'FADE' || this.m3YutaCutscene.stage === 'DONE') {
          ctx.fillStyle = `rgba(0, 0, 0, ${this.m3YutaCutscene.fadeAlpha})`;
          ctx.fillRect(0, 0, 960, 680);
        }
        ctx.restore();
        return;
      }

      // Draw Boss unless defeated in final moment of victoryAnim
      const bossDeadFade = this.victoryAnim ? Math.max(0, this.victoryAnim.timer / this.victoryAnim.duration) : 1;
      if (gameOverOrVictory !== 'VICTORY') {
        ctx.save();
        if (this.victoryAnim) {
          ctx.globalAlpha = bossDeadFade;
        }
        const shakeX = this.mahitoHitFlash > 0 ? Math.round((Math.random() - 0.5) * 14) : 0;
        if (bossId === 'sukuna_mahoraga') {
          Sprites.drawSukunaBoss(
            ctx,
            415 + shakeX,
            218,
            phase,
            this.mahitoExpr,
            time,
            this.mahitoHitFlash > 0,
            false
          );
          const ms = this.mahoragaState;
          Sprites.drawMahoraga(ctx, 615, 222, time, ms.spins, ms.wheelAngle, ms.adapted);
        } else if (bossId === 'sukuna_boss' || bossId === 'sukuna_unsealed' || bossId === 'sukuna_final') {
          Sprites.drawSukunaBoss(
            ctx,
            480 + shakeX,
            218,
            phase,
            this.mahitoExpr,
            time,
            this.mahitoHitFlash > 0,
            this.chosoRegenVisual > 0
          );
        } else if (bossId === 'kenjaku') {
          Sprites.drawKenjaku(
            ctx,
            480 + shakeX,
            218,
            phase,
            this.mahitoExpr,
            time,
            this.mahitoHitFlash > 0
          );
        } else if (bossId === 'choso') {
          Sprites.drawChosoBoss(
            ctx,
            480 + shakeX,
            218,
            phase,
            this.mahitoExpr,
            time,
            this.mahitoHitFlash > 0,
            this.chosoRegenVisual > 0
          );
        } else if (bossId === 'naoya') {
          const dashOff = Math.round(Math.sin(time * (phase === 3 ? 6 : 3)) * (phase === 3 ? 42 : 18));
          Sprites.drawNaoya(
            ctx,
            480 + shakeX,
            218,
            phase,
            this.mahitoExpr,
            time,
            this.mahitoHitFlash > 0,
            dashOff
          );
        } else if (bossId === 'yuta') {
          Sprites.drawYuta(
            ctx,
            480 + shakeX,
            222,
            phase,
            this.mahitoExpr,
            time,
            this.mahitoHitFlash > 0
          );
        } else {
          Sprites.drawMahito(
            ctx,
            480 + shakeX,
            215,
            phase,
            this.mahitoExpr,
            time,
            this.mahitoHitFlash > 0
          );
        }
        ctx.restore();
      } else {
        // Victory screen on canvas: active character standing victorious in center!
        if (character === 'gojo') {
          Sprites.drawGojo(ctx, 480, 225, 6, 'punch', false);
        } else if (character === 'yuki') {
          Sprites.drawYuki(ctx, 480, 225, 6, 'victory', false);
        } else if (character === 'choso') {
          Sprites.drawChoso(ctx, 480, 225, 6, 'victory', false);
        } else if (character === 'sukuna') {
          Sprites.drawSukunaAttack(ctx, 480, 225, 6, 'victory', false);
        } else {
          Sprites.drawYujiAttack(ctx, 480, 225, 6, 'victory', false);
        }
      }

      // Piercing Blood / Plasma Wave / Kamehameha animations
      if (this.kamehamehaAnim) {
        const ka = this.kamehamehaAnim;
        const kaChar = ka.character || character;
        const kaPose = ka.stage === 'CHARGE' ? 'windup' : kaChar === 'gojo' ? 'blue' : 'punch';
        if (kaChar === 'gojo') {
          Sprites.drawGojo(ctx, 248, 236, 5, kaPose, true);
        } else if (kaChar === 'yuki') {
          Sprites.drawYuki(ctx, 248, 236, 5, kaPose, true);
        } else if (kaChar === 'choso') {
          Sprites.drawChoso(ctx, 248, 236, 5, ka.stage === 'CHARGE' ? 'charge' : 'piercing', true);
        } else if (kaChar === 'sukuna') {
          Sprites.drawSukunaAttack(ctx, 248, 236, 5, ka.stage === 'CHARGE' ? 'windup' : 'dismantle', true);
        } else {
          Sprites.drawYujiAttack(ctx, 248, 236, 5, kaPose, true);
        }
        if (ka.stage === 'CHARGE') {
          const prog = 1 - Math.max(0, ka.timer) / ka.duration;
          const r = 10 + prog * 24;
          ctx.save();
          const grad = ctx.createRadialGradient(275, 224, 2, 275, 224, r * 1.8);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.45, '#38bdf8');
          grad.addColorStop(1, 'rgba(2, 132, 199, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(275, 224, r * 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (this.piercingAnim) {
        const pose = this.piercingAnim.stage === 'CHARGE' ? 'charge' : 'piercing';
        Sprites.drawChoso(ctx, 255, 232, 5, pose, true);
      } else if (this.plasmaAnim) {
        const pose = this.plasmaAnim.stage === 'CHARGE' ? 'charge' : 'piercing';
        Sprites.drawChoso(ctx, 240, 235, 5.5, pose, true);
      } else if ((this.attackAnim && this.attackAnim.grade !== 'MISS') || this.victoryAnim) {
        const animObj = this.attackAnim || this.victoryAnim;
        const activeChar = animObj.character || character;
        const prog = 1 - animObj.timer / animObj.duration;
        const lungeX = prog < 0.2 ? 250 + (prog / 0.2) * 140 : 390;
        const isTopHit = this.victoryAnim
          ? !this.victoryAnim.isDismantle
          : this.attackAnim.grade === 'BLACK_FLASH' ||
            this.attackAnim.grade === 'CONVERGENCE' ||
            this.attackAnim.grade === 'STAR_RAGE';
        const pose = animObj.pose || (this.victoryAnim && this.victoryAnim.isDismantle ? 'dismantle' : 'punch');

        if (activeChar === 'gojo') {
          Sprites.drawGojo(ctx, lungeX, 240, 5, pose, isTopHit);
        } else if (activeChar === 'yuki') {
          Sprites.drawYuki(ctx, lungeX, 240, 5, pose, isTopHit);
        } else if (activeChar === 'choso') {
          Sprites.drawChoso(ctx, lungeX, 240, 5, pose, isTopHit);
        } else if (activeChar === 'sukuna') {
          Sprites.drawSukunaAttack(ctx, lungeX, 240, 5, pose, isTopHit);
        } else {
          Sprites.drawYujiAttack(ctx, lungeX, 240, 5, 'punch', isTopHit);
        }
      }
    }

    drawArenaBox(ctx, phase) {
      const a = this.arena;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 4, 12, 0.92)';
      ctx.fillRect(Math.round(a.x), Math.round(a.y), Math.round(a.w), Math.round(a.h));

      ctx.strokeStyle = phase === 3 ? '#fda4af' : '#f8f7ff';
      ctx.lineWidth = 4;
      ctx.strokeRect(Math.round(a.x), Math.round(a.y), Math.round(a.w), Math.round(a.h));
      ctx.restore();
    }

    drawBlackFlashOverlay(ctx, time) {
      if (this.kamehamehaBannerTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.kamehamehaBannerTimer * 2.2);
        ctx.fillStyle = 'rgba(2, 16, 36, 0.88)';
        ctx.fillRect(190, 54, 580, 62);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.strokeRect(190, 54, 580, 62);
        ctx.textAlign = 'center';
        ctx.font = 'bold 28px "Press Start 2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('KAMEHAMEHA!', 484, 95);
        ctx.fillStyle = Math.sin(time * 38) > 0 ? '#38bdf8' : '#ffffff';
        ctx.fillText('KAMEHAMEHA!', 480, 91);
        ctx.restore();
      }

      if (this.soulStrikeBannerTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.soulStrikeBannerTimer * 2.2);
        ctx.fillStyle = 'rgba(4, 14, 32, 0.9)';
        ctx.fillRect(180, 54, 600, 62);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.strokeRect(180, 54, 600, 62);
        ctx.textAlign = 'center';
        ctx.font = 'bold 28px "Press Start 2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('SOUL STRIKE!', 484, 95);
        ctx.fillStyle = Math.sin(time * 38) > 0 ? '#38bdf8' : '#ffffff';
        ctx.fillText('SOUL STRIKE!', 480, 91);
        ctx.restore();
      }

      if (this.wheelSpinBannerTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.wheelSpinBannerTimer * 2.2);
        ctx.fillStyle = 'rgba(18, 12, 4, 0.9)';
        ctx.fillRect(150, 124, 660, 44);
        ctx.strokeStyle = this.wheelSpinColor;
        ctx.lineWidth = 3;
        ctx.strokeRect(150, 124, 660, 44);
        ctx.textAlign = 'center';
        ctx.font = 'bold 13px "Press Start 2P", monospace';
        ctx.fillStyle = this.wheelSpinColor;
        ctx.fillText(this.wheelSpinText, 480, 152);
        ctx.restore();
      }

      if (this.shrineClash) {
        ctx.save();
        ctx.fillStyle = 'rgba(18, 2, 6, 0.78)';
        ctx.fillRect(0, 0, 960, 680);

        const boxW = 580;
        const boxH = 190;
        const bx = (960 - boxW) / 2;
        const by = 220;
        ctx.fillStyle = 'rgba(12, 6, 20, 0.95)';
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeStyle = this.shrineClash.result === 'SUCCESS' ? '#38bdf8' : '#ff1e3c';
        ctx.lineWidth = 4;
        ctx.strokeRect(bx, by, boxW, boxH);

        ctx.textAlign = 'center';
        ctx.font = 'bold 14px "Press Start 2P", monospace';
        ctx.fillStyle = '#ff4d6d';
        ctx.fillText('DOMAIN EXPANSION: MALEVOLENT SHRINE', 480, by + 34);

        ctx.font = '12px "Press Start 2P", monospace';
        ctx.fillStyle = '#ffffff';
        if (this.shrineClash.result === 'SUCCESS') {
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('DOMAIN CLASH SUCCESS!! SHRINE INTERRUPTED!', 480, by + 76);
        } else if (this.shrineClash.result === 'FAIL') {
          ctx.fillStyle = '#ff1e3c';
          ctx.fillText('CLASH FAILED — INFINITY BYPASSED!!', 480, by + 76);
        } else {
          ctx.fillText('MASH [SPACEBAR] TO FORCE A DOMAIN CLASH!', 480, by + 68);
        }

        // Progress bar
        const pW = 460;
        const pH = 26;
        const px = (960 - pW) / 2;
        const py = by + 94;
        const ratio = Math.min(1, this.shrineClash.count / this.shrineClash.target);
        ctx.fillStyle = '#1f0b14';
        ctx.fillRect(px, py, pW, pH);
        ctx.fillStyle = this.shrineClash.result === 'SUCCESS' ? '#38bdf8' : '#ff1e3c';
        ctx.fillRect(px, py, Math.round(pW * ratio), pH);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(px, py, pW, pH);

        ctx.font = 'bold 12px "Press Start 2P", monospace';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${this.shrineClash.count} / ${this.shrineClash.target}`, 480, py + 19);

        ctx.font = '11px "Press Start 2P", monospace';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`TIME LEFT: ${Math.max(0, this.shrineClash.timer).toFixed(2)}s`, 480, by + 158);
        ctx.restore();
      }

      if (this.starRageBannerTimer > 0 || this.maxStarRageBannerTimer > 0) {
        ctx.save();
        if (this.starRageChainLevel >= 3 && this.starRageBannerTimer > 0) {
          ctx.fillStyle =
            this.starRageChainLevel >= 4 ? 'rgba(32, 16, 2, 0.42)' : 'rgba(24, 12, 2, 0.25)';
          ctx.fillRect(0, 0, 960, 680);
        }
        if (this.starRageBannerTimer > 0) {
          ctx.globalAlpha = Math.min(1, this.starRageBannerTimer * 2.2);
          ctx.fillStyle = 'rgba(24, 12, 2, 0.88)';
          ctx.fillRect(180, 54, 600, 62);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 4;
          ctx.strokeRect(180, 54, 600, 62);

          ctx.textAlign = 'center';
          ctx.font = 'bold 28px "Press Start 2P", monospace';
          ctx.fillStyle = '#000000';
          ctx.fillText('STAR RAGE', 484, 95);
          ctx.fillStyle = Math.sin(time * 38) > 0 ? '#facc15' : '#f97316';
          ctx.fillText('STAR RAGE', 480, 91);

          ctx.font = '10px "Press Start 2P", monospace';
          ctx.fillStyle = '#fde047';
          const sub =
            this.starRageChainLevel > 1
              ? `2.5x VIRTUAL MASS // CHAIN x${this.starRageChainLevel}`
              : '2.5x VIRTUAL MASS';
          ctx.fillText(sub, 480, 111);
        }
        if (this.maxStarRageBannerTimer > 0) {
          ctx.globalAlpha = Math.min(1, this.maxStarRageBannerTimer * 2);
          ctx.fillStyle = 'rgba(28, 14, 2, 0.92)';
          ctx.fillRect(110, 126, 740, 36);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.strokeRect(110, 126, 740, 36);

          ctx.textAlign = 'center';
          ctx.font = 'bold 14px "Press Start 2P", monospace';
          ctx.fillStyle = Math.sin(time * 26) > 0 ? '#facc15' : '#f97316';
          ctx.fillText('STAR RAGE CHAIN: MAXIMUM!', 480, 150);
        }
        ctx.restore();
      }

      if (this.convergenceBannerTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.convergenceBannerTimer * 2.2);
        ctx.fillStyle = 'rgba(20, 0, 4, 0.84)';
        ctx.fillRect(190, 58, 580, 58);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.strokeRect(190, 58, 580, 58);
        ctx.textAlign = 'center';
        ctx.font = 'bold 28px "Press Start 2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('CONVERGENCE', 484, 98);
        ctx.fillStyle = Math.sin(time * 32) > 0 ? '#ef4444' : '#ffffff';
        ctx.fillText('CONVERGENCE', 480, 94);
        ctx.restore();
      }

      if (this.piercingBannerTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.piercingBannerTimer * 2.2);
        ctx.fillStyle = 'rgba(22, 0, 3, 0.88)';
        ctx.fillRect(160, 56, 640, 62);
        ctx.strokeStyle = '#ff1e3c';
        ctx.lineWidth = 4;
        ctx.strokeRect(160, 56, 640, 62);
        ctx.textAlign = 'center';
        ctx.font = 'bold 26px "Press Start 2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('PIERCING BLOOD!', 484, 98);
        ctx.fillStyle = Math.sin(time * 36) > 0 ? '#ef4444' : '#ffffff';
        ctx.fillText('PIERCING BLOOD!', 480, 94);
        ctx.restore();
      }

      if (this.plasmaBannerTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.plasmaBannerTimer * 2.2);
        ctx.fillStyle = 'rgba(28, 0, 4, 0.9)';
        ctx.fillRect(150, 52, 660, 66);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.strokeRect(150, 52, 660, 66);
        ctx.textAlign = 'center';
        ctx.font = 'bold 28px "Press Start 2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('PLASMA WAVE!', 484, 96);
        ctx.fillStyle = Math.sin(time * 38) > 0 ? '#ff1e3c' : '#fca5a5';
        ctx.fillText('PLASMA WAVE!', 480, 92);
        ctx.restore();
      }

      if (this.transfigurationAnim) {
        ctx.save();
        const prog = 1 - this.transfigurationAnim.timer / this.transfigurationAnim.duration;
        ctx.fillStyle = `rgba(26, 4, 38, ${0.42 + prog * 0.48})`;
        ctx.fillRect(0, 0, 960, 680);

        if (prog < 0.65) {
          ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
          for (let i = 0; i < 8; i++) {
            ctx.fillRect(0, Math.floor(Math.random() * 660), 960, 6 + Math.random() * 14);
          }
        }

        ctx.fillStyle = 'rgba(14, 2, 22, 0.9)';
        ctx.fillRect(150, 56, 660, 62);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 4;
        ctx.strokeRect(150, 56, 660, 62);
        ctx.textAlign = 'center';
        ctx.font = 'bold 24px "Press Start 2P", monospace';
        ctx.fillStyle = Math.sin(time * 38) > 0 ? '#f43f5e' : '#c084fc';
        ctx.fillText('IDLE TRANSFIGURATION!', 480, 96);
        ctx.restore();
      }

      if (this.dismantleBannerTimer > 0) {
        ctx.save();
        const alpha = Math.min(1, this.dismantleBannerTimer * 2.2);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(18, 0, 4, 0.84)';
        ctx.fillRect(220, 62, 520, 58);
        ctx.strokeStyle = '#ff1e3c';
        ctx.lineWidth = 4;
        ctx.strokeRect(220, 62, 520, 58);

        ctx.textAlign = 'center';
        ctx.font = 'bold 28px "Press Start 2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('DISMANTLE!', 484, 102);
        ctx.fillStyle = Math.sin(time * 36) > 0 ? '#ff1e3c' : '#ffffff';
        ctx.fillText('DISMANTLE!', 480, 98);
        ctx.restore();
      }

      if (this.blackFlashBannerTimer <= 0 && this.maxChainBannerTimer <= 0) return;

      ctx.save();
      // Darker full-screen distortion for Chain 3 & 4
      if (this.blackFlashChainLevel >= 3 && this.blackFlashBannerTimer > 0) {
        ctx.fillStyle =
          this.blackFlashChainLevel >= 4 ? 'rgba(0, 0, 0, 0.45)' : 'rgba(10, 0, 4, 0.28)';
        ctx.fillRect(0, 0, 960, 680);
      }

      // Distortion horizontal glitch strips during hit-stop
      if (this.hitStopTimer > 0) {
        ctx.fillStyle = 'rgba(255, 30, 60, 0.26)';
        const strips = this.blackFlashChainLevel >= 3 ? 11 : 6;
        for (let i = 0; i < strips; i++) {
          const gy = Math.floor(Math.random() * 660);
          ctx.fillRect(0, gy, 960, 8 + Math.random() * 14);
        }
      }

      if (this.blackFlashBannerTimer > 0) {
        const alpha = Math.min(1, this.blackFlashBannerTimer * 2.2);
        ctx.globalAlpha = alpha;
        const jitterX = this.hitStopTimer > 0 ? (Math.random() - 0.5) * 10 : 0;
        const jitterY = this.hitStopTimer > 0 ? (Math.random() - 0.5) * 8 : 0;

        ctx.fillStyle = 'rgba(5, 0, 4, 0.82)';
        ctx.fillRect(190, 54, 580, 62);
        ctx.strokeStyle = '#ff1e3c';
        ctx.lineWidth = 4;
        ctx.strokeRect(190, 54, 580, 62);

        ctx.textAlign = 'center';
        ctx.font = 'bold 30px "Press Start 2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('BLACK FLASH', 484 + jitterX, 95 + jitterY);
        ctx.fillStyle = Math.sin(time * 40) > 0 ? '#ff1e3c' : '#ffffff';
        ctx.fillText('BLACK FLASH', 480 + jitterX, 91 + jitterY);

        ctx.font = '10px "Press Start 2P", monospace';
        ctx.fillStyle = '#fde047';
        const sub =
          this.blackFlashChainLevel > 1
            ? `2.5x CURSED IMPACT // CHAIN x${this.blackFlashChainLevel}`
            : '2.5x CURSED IMPACT';
        ctx.fillText(sub, 480, 111);
      }

      if (this.maxChainBannerTimer > 0) {
        ctx.globalAlpha = Math.min(1, this.maxChainBannerTimer * 2);
        ctx.fillStyle = 'rgba(18, 0, 6, 0.9)';
        ctx.fillRect(110, 126, 740, 36);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.strokeRect(110, 126, 740, 36);

        ctx.textAlign = 'center';
        ctx.font = 'bold 14px "Press Start 2P", monospace';
        ctx.fillStyle = Math.sin(time * 26) > 0 ? '#fde047' : '#ff4d6d';
        ctx.fillText('FOUR CONSECUTIVE BLACK FLASHES!', 480, 150);
      }
      ctx.restore();
    }

    _drawM4MemoryPanels(ctx, time) {
      const Sprites = global.Game.Sprites;
      const glow = 0.65 + 0.2 * Math.sin(time * 3);

      // Panel 1: Warm memory of the three brothers together
      ctx.save();
      ctx.globalAlpha = glow;
      ctx.fillStyle = 'rgba(120, 72, 24, 0.35)';
      ctx.fillRect(90, 95, 210, 130);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.strokeRect(90, 95, 210, 130);
      Sprites.drawChoso(ctx, 155, 165, 3, 'victory', false);
      Sprites.drawYujiAttack(ctx, 235, 168, 3, 'victory', false);
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef3c7';
      ctx.fillText('BROTHERS...', 195, 214);

      // Panel 2: Fragmented panel linking Yuji to Choso's family
      ctx.fillStyle = 'rgba(145, 86, 30, 0.38)';
      ctx.fillRect(660, 95, 210, 130);
      ctx.strokeStyle = '#fde68a';
      ctx.strokeRect(660, 95, 210, 130);
      Sprites.drawPortrait(ctx, 'yuji', 1, 725, 155, 48);
      Sprites.drawPortrait(ctx, 'choso', 1, 805, 155, 48);
      ctx.fillText('MY BROTHER?', 765, 214);
      ctx.restore();
    }

    drawPhaseCutsceneBanner(ctx) {
      if (!this.phaseCutscene) return;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 4, 22, 0.85)';
      ctx.fillRect(140, 275, 680, 68);
      const isYuta = this.phaseCutscene.bossId === 'yuta';
      const isNaoya = this.phaseCutscene.bossId === 'naoya';
      const isChoso = this.phaseCutscene.bossId === 'choso';
      const isKenjaku = this.phaseCutscene.bossId === 'kenjaku';
      ctx.strokeStyle = isKenjaku
        ? this.phaseCutscene.targetPhase === 4
          ? '#f43f5e'
          : this.phaseCutscene.targetPhase === 3
          ? '#9333ea'
          : '#818cf8'
        : isChoso
        ? '#ef4444'
        : isYuta || isNaoya
        ? '#38bdf8'
        : this.phaseCutscene.targetPhase === 3
        ? '#f43f5e'
        : '#a855f7';
      ctx.lineWidth = 4;
      ctx.strokeRect(140, 275, 680, 68);

      ctx.textAlign = 'center';
      ctx.font = 'bold 18px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffffff';
      const msg = isKenjaku
        ? this.phaseCutscene.targetPhase === 4
          ? 'TRUE UZUMAKI!'
          : this.phaseCutscene.targetPhase === 3
          ? 'MAXIMUM: UZUMAKI!'
          : 'GRAVITY MANIPULATION!'
        : isChoso
        ? this.phaseCutscene.targetPhase === 3
          ? 'PIERCING BLOOD!'
          : 'FOCUSED CHOSO!'
        : isNaoya
        ? this.phaseCutscene.targetPhase === 3
          ? 'MAXIMUM SPEED!'
          : 'NAOYA ZENIN — SERIOUS!'
        : isYuta
        ? this.phaseCutscene.targetPhase === 3
          ? 'EXECUTION PROTOCOL!'
          : 'RIKA MANIFESTATION!'
        : this.phaseCutscene.targetPhase === 3
        ? 'DOMAIN EXPANSION!'
        : 'MAHITO EVOLVED!';
      ctx.fillText(msg, 480, 316);
      ctx.restore();
    }
  }

  global.Game = global.Game || {};
  global.Game.AnimationManager = AnimationManager;
})(window);
