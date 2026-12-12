(function (global) {
  'use strict';

  class QTEManager {
    constructor(audio, particles) {
      this.audio = audio;
      this.particles = particles;

      this.baseDamage = 80;
      this.active = false;
      this.resolved = false;

      this.cursor = 0;
      this.speed = 0.88;
      this.targetPos = 0.65;
      this.chainCount = 0;
      this.character = 'yuji';
      this.mode = 'blackflash'; // 'blackflash' | 'convergence'

      this.blackFlashHalf = 0.025;
      this.greatHalf = 0.075;
      this.goodHalf = 0.15;

      this.result = null;
      this.resolveHoldTimer = 0;
      this.onComplete = null;
      this.tickMilestone = 0;
      this.targetTickPlayed = false;
    }

    start(phase, onComplete, opts = {}) {
      this.active = true;
      this.resolved = false;
      this.cursor = 0;
      this.result = null;
      this.resolveHoldTimer = 0;
      this.onComplete = onComplete;
      this.tickMilestone = 0;
      this.targetTickPlayed = false;

      this.chainCount = opts.chainCount || 0;
      this.character = opts.character || 'yuji';
      this.mode =
        opts.mode ||
        (this.character === 'yuki'
          ? 'starrage'
          : this.character === 'choso'
          ? 'convergence'
          : 'blackflash');

      if (this.mode === 'starrage') {
        const srConfigs = [
          { bfHalf: 0.025, greatHalf: 0.075, goodHalf: 0.15, speedMult: 1.0 },
          { bfHalf: 0.018, greatHalf: 0.068, goodHalf: 0.14, speedMult: 1.08 },
          { bfHalf: 0.012, greatHalf: 0.060, goodHalf: 0.13, speedMult: 1.16 },
          { bfHalf: 0.0075, greatHalf: 0.052, goodHalf: 0.12, speedMult: 1.24 }
        ];
        const cfg = srConfigs[Math.min(this.chainCount, srConfigs.length - 1)];
        this.blackFlashHalf = cfg.bfHalf;
        this.greatHalf = cfg.greatHalf;
        this.goodHalf = cfg.goodHalf;
        const baseSpeed = phase === 3 ? 1.08 : phase === 2 ? 0.98 : 0.88;
        this.speed = baseSpeed * cfg.speedMult;
        this.targetPos = 0.44 + Math.random() * 0.36;
      } else if (this.mode === 'limitless' || this.mode === 'limitless_c2m2' || this.mode === 'gojo_fight') {
        const chainConfigs = [
          { bfHalf: 0.025, greatHalf: 0.075, goodHalf: 0.15, speedMult: 1.0 },
          { bfHalf: 0.018, greatHalf: 0.068, goodHalf: 0.14, speedMult: 1.08 },
          { bfHalf: 0.012, greatHalf: 0.060, goodHalf: 0.13, speedMult: 1.15 },
          { bfHalf: 0.0075, greatHalf: 0.052, goodHalf: 0.12, speedMult: 1.22 }
        ];
        const cfg = chainConfigs[Math.min(this.chainCount, chainConfigs.length - 1)];
        this.blackFlashHalf = cfg.bfHalf;
        this.greatHalf = cfg.greatHalf;
        this.goodHalf = cfg.goodHalf;
        const baseSpeed = phase === 3 ? 1.06 : phase === 2 ? 0.96 : 0.86;
        this.speed = baseSpeed * cfg.speedMult;
        this.targetPos = 0.44 + Math.random() * 0.36;
      } else if (this.mode === 'soulstrike') {
        this.blackFlashHalf = 0.026;
        this.greatHalf = 0.078;
        this.goodHalf = 0.155;
        this.speed = 0.90;
        this.targetPos = 0.44 + Math.random() * 0.36;
      } else if (this.mode === 'convergence') {
        const convCfg =
          this.chainCount >= 1
            ? { bfHalf: 0.015, greatHalf: 0.062, goodHalf: 0.135, speedMult: 1.14 }
            : { bfHalf: 0.025, greatHalf: 0.075, goodHalf: 0.15, speedMult: 1.0 };
        this.blackFlashHalf = convCfg.bfHalf;
        this.greatHalf = convCfg.greatHalf;
        this.goodHalf = convCfg.goodHalf;
        const baseSpeed = phase === 3 ? 1.08 : phase === 2 ? 0.98 : 0.88;
        this.speed = baseSpeed * convCfg.speedMult;
        // Central accuracy zone for Choso's Convergence
        this.targetPos = 0.48 + Math.random() * 0.16;
      } else {
        const chainConfigs = [
          { bfHalf: 0.025, greatHalf: 0.075, goodHalf: 0.15, speedMult: 1.0 },
          { bfHalf: 0.018, greatHalf: 0.068, goodHalf: 0.14, speedMult: 1.08 },
          { bfHalf: 0.012, greatHalf: 0.060, goodHalf: 0.13, speedMult: 1.15 },
          { bfHalf: 0.0075, greatHalf: 0.052, goodHalf: 0.12, speedMult: 1.22 }
        ];
        const cfg = chainConfigs[Math.min(this.chainCount, chainConfigs.length - 1)];
        this.blackFlashHalf = cfg.bfHalf;
        this.greatHalf = cfg.greatHalf;
        this.goodHalf = cfg.goodHalf;
        const baseSpeed = phase === 3 ? 1.06 : phase === 2 ? 0.96 : 0.86;
        this.speed = baseSpeed * cfg.speedMult;
        this.targetPos = 0.44 + Math.random() * 0.36;
      }

      this.audio.playQTEStart();
    }

    triggerInput() {
      if (!this.active || this.resolved) return false;
      this._evaluate(this.cursor);
      return true;
    }

    _evaluate(pos) {
      this.resolved = true;
      const dist = Math.abs(pos - this.targetPos);

      let grade = 'MISS';
      let multiplier = 0;
      let damage = 0;
      let color = '#94a3b8';

      if (this.mode === 'limitless' || this.mode === 'limitless_c2m2') {
        if (dist <= this.blackFlashHalf) {
          grade = 'LAPSE_BLUE';
          const stage = Math.min(4, this.chainCount + 1);
          const isC2M2 = this.mode === 'limitless_c2m2';
          if (stage === 1) {
            damage = isC2M2 ? 100 : 150;
            color = '#38bdf8';
          } else if (stage === 2) {
            damage = isC2M2 ? 150 : 220;
            color = '#ef4444';
          } else if (stage === 3) {
            damage = isC2M2 ? 200 : 20;
            color = '#a855f7';
          } else {
            damage = isC2M2 ? 300 : 60;
            color = '#c084fc';
          }
          multiplier = 1;
          this.audio.playLimitlessTechnique(stage);
        } else {
          grade = 'MISS';
          damage = 0;
          multiplier = 0;
          color = '#9ca3af';
          this.audio.playMiss();
        }
        this.result = { grade, damage, multiplier, color, accuracyDist: dist };
        this.resolveHoldTimer = grade === 'LAPSE_BLUE' ? 0.45 : 0.3;
        return;
      }

      if (this.mode === 'gojo_fight') {
        const gojoBase = 80;
        if (dist <= this.blackFlashHalf) {
          grade = 'CRITICAL';
          multiplier = 2.5;
          damage = 200;
          color = '#38bdf8';
          this.audio.playGreat();
        } else if (dist <= this.greatHalf) {
          grade = 'GREAT';
          multiplier = 1.5;
          damage = 120;
          color = '#fde047';
          this.audio.playGreat();
        } else if (dist <= this.goodHalf) {
          grade = 'GOOD';
          multiplier = 1.0;
          damage = gojoBase;
          color = '#38bdf8';
          this.audio.playGood();
        } else {
          grade = 'MISS';
          damage = 0;
          color = '#9ca3af';
          this.audio.playMiss();
        }
        this.result = { grade, damage, multiplier, color, accuracyDist: dist };
        this.resolveHoldTimer = 0.32;
        return;
      }

      if (this.mode === 'soulstrike') {
        const ssBase = 120;
        if (dist <= this.blackFlashHalf) {
          grade = 'SOUL_STRIKE';
          multiplier = 3.16;
          damage = 380;
          color = '#38bdf8';
          this.audio.playSoulStrike();
        } else if (dist <= this.greatHalf) {
          grade = 'GREAT';
          multiplier = 1.67;
          damage = 200;
          color = '#818cf8';
          this.audio.playGreat();
        } else if (dist <= this.goodHalf) {
          grade = 'GOOD';
          multiplier = 1.0;
          damage = ssBase;
          color = '#bae6fd';
          this.audio.playGood();
        } else {
          grade = 'MISS';
          if (pos < 0.99 && dist <= 0.25) {
            const prox = 1 - (dist - this.goodHalf) / (0.25 - this.goodHalf);
            damage = Math.round(ssBase * Math.max(0.03, Math.min(0.1, prox * 0.1)));
          } else {
            damage = 0;
          }
          color = '#9ca3af';
          this.audio.playMiss();
        }
        this.result = { grade, damage, multiplier, color, accuracyDist: dist };
        this.resolveHoldTimer = grade === 'SOUL_STRIKE' ? 0.48 : 0.32;
        return;
      }

      if (this.mode === 'starrage') {
        const yukiBase = 500;
        if (dist <= this.blackFlashHalf) {
          grade = 'STAR_RAGE';
          multiplier = 2.5;
          damage = 1250; // Exact 2.5x of 500 base
          color = '#facc15';
        } else if (dist <= this.greatHalf) {
          grade = 'GREAT';
          multiplier = 1.5;
          damage = 750;
          color = '#f97316';
        } else if (dist <= this.goodHalf) {
          grade = 'GOOD';
          multiplier = 1.0;
          damage = yukiBase;
          color = '#fde047';
        } else {
          grade = 'MISS';
          if (pos < 0.99 && dist <= 0.25) {
            const prox = 1 - (dist - this.goodHalf) / (0.25 - this.goodHalf);
            damage = Math.round(yukiBase * Math.max(0.03, Math.min(0.1, prox * 0.1)));
          } else {
            damage = 0;
          }
          color = '#9ca3af';
        }

        this.result = { grade, damage, multiplier, color, accuracyDist: dist };
        this.resolveHoldTimer = grade === 'STAR_RAGE' ? 0.45 : 0.32;

        if (grade === 'STAR_RAGE') this.audio.playStarRage(this.chainCount + 1);
        else if (grade === 'GREAT') this.audio.playGreat();
        else if (grade === 'GOOD') this.audio.playGood();
        else this.audio.playMiss();
        return;
      }

      if (this.mode === 'convergence') {
        const chosoBase = 650;
        if (dist <= this.blackFlashHalf) {
          grade = 'CONVERGENCE';
          multiplier = 2.62;
          damage = 1700; // Distinct Convergence damage (NOT Black Flash 2.5x)
          color = '#ef4444';
        } else if (dist <= this.greatHalf) {
          grade = 'GREAT';
          multiplier = 1.6;
          damage = 1050;
          color = '#fb923c';
        } else if (dist <= this.goodHalf) {
          grade = 'GOOD';
          multiplier = 1.0;
          damage = chosoBase;
          color = '#fca5a5';
        } else {
          grade = 'MISS';
          if (pos < 0.99 && dist <= 0.25) {
            const prox = 1 - (dist - this.goodHalf) / (0.25 - this.goodHalf);
            damage = Math.round(chosoBase * Math.max(0.03, Math.min(0.1, prox * 0.1)));
          } else {
            damage = 0;
          }
          color = '#9ca3af';
        }

        this.result = { grade, damage, multiplier, color, accuracyDist: dist };
        this.resolveHoldTimer = grade === 'CONVERGENCE' ? 0.45 : 0.32;

        if (grade === 'CONVERGENCE') this.audio.playConvergence();
        else if (grade === 'GREAT') this.audio.playGreat();
        else if (grade === 'GOOD') this.audio.playGood();
        else this.audio.playMiss();
        return;
      }

      // Yuji / Sukuna Black Flash QTE
      if (dist <= this.blackFlashHalf) {
        grade = 'BLACK_FLASH';
        multiplier = 2.5;
        damage = Math.round(this.baseDamage * 2.5);
        color = '#ff1e3c';
      } else if (dist <= this.greatHalf) {
        grade = 'GREAT';
        multiplier = 1.5;
        damage = Math.round(this.baseDamage * 1.5);
        color = '#facc15';
      } else if (dist <= this.goodHalf) {
        grade = 'GOOD';
        multiplier = 1.0;
        damage = this.baseDamage;
        color = '#38bdf8';
      } else {
        grade = 'MISS';
        if (pos < 0.99 && dist <= 0.25) {
          const prox = 1 - (dist - this.goodHalf) / (0.25 - this.goodHalf);
          multiplier = Math.max(0.02, Math.min(0.1, prox * 0.1));
          damage = Math.round(this.baseDamage * multiplier);
        } else {
          multiplier = 0;
          damage = 0;
        }
        color = '#9ca3af';
      }

      this.result = { grade, damage, multiplier, color, accuracyDist: dist };
      this.resolveHoldTimer = grade === 'BLACK_FLASH' ? 0.45 : 0.32;

      if (grade === 'BLACK_FLASH') this.audio.playBlackFlash();
      else if (grade === 'GREAT') this.audio.playGreat();
      else if (grade === 'GOOD') this.audio.playGood();
      else this.audio.playMiss();
    }

    update(dt) {
      if (!this.active) return;

      if (!this.resolved) {
        this.cursor += this.speed * dt;

        if (this.tickMilestone === 0 && this.cursor >= 0.25) {
          this.tickMilestone = 1;
          this.audio.playQTETick();
        } else if (this.tickMilestone === 1 && this.cursor >= 0.5) {
          this.tickMilestone = 2;
          this.audio.playQTETick();
        }

        if (
          this.mode === 'convergence' &&
          !this.targetTickPlayed &&
          Math.abs(this.cursor - this.targetPos) <= 0.04
        ) {
          this.targetTickPlayed = true;
          this.audio.playTelegraph();
        }

        if (this.cursor >= 1.0) {
          this.cursor = 1.0;
          this._evaluate(1.0);
        }
      } else {
        this.resolveHoldTimer -= dt;
        if (this.resolveHoldTimer <= 0) {
          const res = this.result;
          const cb = this.onComplete;
          this.active = false;
          if (cb) cb(res);
        }
      }
    }

    draw(ctx, arena, time) {
      if (!this.active) return;

      const cx = arena.x + arena.w / 2;
      const cy = arena.y + arena.h / 2;
      const isConv = this.mode === 'convergence';
      const isStar = this.mode === 'starrage';
      const isLim = this.mode === 'limitless' || this.mode === 'limitless_c2m2';
      const isGojoFight = this.mode === 'gojo_fight';
      const isSoulStrike = this.mode === 'soulstrike';

      ctx.save();

      ctx.fillStyle = isStar
        ? 'rgba(18, 10, 3, 0.93)'
        : isLim || isGojoFight || isSoulStrike
        ? 'rgba(5, 10, 22, 0.94)'
        : isConv
        ? 'rgba(14, 3, 6, 0.94)'
        : 'rgba(8, 4, 14, 0.92)';
      ctx.fillRect(arena.x + 4, arena.y + 4, arena.w - 8, arena.h - 8);

      // Speed lines
      ctx.strokeStyle = isStar
        ? 'rgba(250, 204, 21, 0.16)'
        : isConv
        ? 'rgba(239, 68, 68, 0.16)'
        : 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const yLine = arena.y + 18 + ((i * 29 + Math.floor(time * 240)) % (arena.h - 36));
        ctx.beginPath();
        ctx.moveTo(arena.x + 12, yLine);
        ctx.lineTo(arena.x + arena.w - 12, yLine);
        ctx.stroke();
      }

      // Attacker Sprite
      const Sprites = global.Game.Sprites;
      const isTopHit =
        this.result &&
        (this.result.grade === 'BLACK_FLASH' ||
          this.result.grade === 'CONVERGENCE' ||
          this.result.grade === 'STAR_RAGE' ||
          this.result.grade === 'LAPSE_BLUE' ||
          this.result.grade === 'CRITICAL' ||
          this.result.grade === 'SOUL_STRIKE');
      const pose =
        this.resolved && this.result.grade !== 'MISS'
          ? isConv
            ? 'convergence'
            : isLim
            ? ['blue', 'red', 'imaginary', 'hollow'][Math.min(3, this.chainCount)]
            : 'punch'
          : 'windup';
      const charX = this.resolved ? cx - 95 : cx - 145 + Math.sin(time * 18) * 3;
      if (this.character === 'gojo') {
        Sprites.drawGojo(ctx, charX, cy - 18, 5, pose, isTopHit);
      } else if (this.character === 'yuki') {
        Sprites.drawYuki(ctx, charX, cy - 18, 5, pose, isTopHit);
      } else if (this.character === 'choso') {
        Sprites.drawChoso(ctx, charX, cy - 18, 5, pose, isTopHit);
      } else if (this.character === 'sukuna') {
        Sprites.drawSukunaAttack(ctx, charX, cy - 18, 5, pose, isTopHit);
      } else {
        Sprites.drawYujiAttack(ctx, charX, cy - 18, 5, pose, isTopHit);
      }

      // Prompt label above bar
      ctx.textAlign = 'center';
      ctx.font = '11px "Press Start 2P", monospace';
      if (isLim) {
        const techNames = ['LAPSE BLUE', 'REVERSAL RED', 'IMAGINARY PURPLE', 'HOLLOW PURPLE'];
        const tech = techNames[Math.min(3, this.chainCount)];
        ctx.fillStyle = this.chainCount >= 2 ? '#c084fc' : this.chainCount === 1 ? '#ef4444' : '#38bdf8';
        ctx.fillText(`LIMITLESS // HIT CORE FOR ${tech}!`, cx, arena.y + 30);
      } else if (isSoulStrike) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('SOUL STRIKE! PRESS [SPACE] OR [CLICK] AT CORE!', cx, arena.y + 30);
      } else if (isGojoFight) {
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('GOJO MARTIAL ARTS! PRESS [SPACE] OR [CLICK]!', cx, arena.y + 30);
      } else if (isStar) {
        ctx.fillStyle = this.chainCount > 0 ? '#f97316' : '#fde047';
        const label =
          this.chainCount > 0
            ? `STAR RAGE CHAIN #${this.chainCount + 1}: HIT THE GOLDEN CORE!`
            : 'VIRTUAL MASS! PRESS [SPACE] OR [CLICK] AT CORE!';
        ctx.fillText(label, cx, arena.y + 30);
      } else if (isConv) {
        ctx.fillStyle = this.chainCount > 0 ? '#ef4444' : '#fca5a5';
        const label =
          this.chainCount > 0
            ? '2ND CONVERGENCE: HIT CORE FOR PIERCING BLOOD!'
            : 'COMPRESS BLOOD! PRESS [SPACE] OR [CLICK] AT CORE!';
        ctx.fillText(label, cx, arena.y + 30);
      } else {
        ctx.fillStyle = this.chainCount > 0 ? '#ff6b81' : '#e2e8f0';
        const label =
          this.chainCount > 0
            ? `CHAIN #${this.chainCount + 1}: HIT THE NARROW BLACK FLASH CORE!`
            : 'PRESS [SPACE] OR [CLICK] AT THE CORE!';
        ctx.fillText(label, cx, arena.y + 30);
      }

      // QTE Timing Meter
      const barW = Math.min(480, arena.w - 60);
      const barH = 34;
      const barX = Math.round(cx - barW / 2);
      const barY = Math.round(arena.y + arena.h - 68);

      // Animated blood particles surrounding meter for Convergence
      if (isConv) {
        for (let i = 0; i < 14; i++) {
          const bx = barX + ((i * 39 + Math.floor(time * 50)) % barW);
          const by = barY + (i % 2 === 0 ? -12 : barH + 10) + Math.sin(time * 7 + i) * 4;
          ctx.fillStyle = i % 3 === 0 ? '#ef4444' : '#991b1b';
          ctx.fillRect(Math.round(bx), Math.round(by), 4, 4);
        }
      }

      ctx.fillStyle = isStar ? '#1c1002' : isConv ? '#190306' : '#0c0814';
      ctx.fillRect(barX - 4, barY - 4, barW + 8, barH + 8);
      ctx.strokeStyle = isStar ? '#facc15' : isConv ? '#ef4444' : '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(barX - 2, barY - 2, barW + 4, barH + 4);

      ctx.fillStyle = isStar ? '#291704' : isConv ? '#2b090e' : '#1f162e';
      ctx.fillRect(barX, barY, barW, barH);

      const drawZone = (halfW, fill, border) => {
        const x1 = barX + Math.max(0, this.targetPos - halfW) * barW;
        const x2 = barX + Math.min(1, this.targetPos + halfW) * barW;
        ctx.fillStyle = fill;
        ctx.fillRect(Math.round(x1), barY + 2, Math.max(4, Math.round(x2 - x1)), barH - 4);
        if (border) {
          ctx.strokeStyle = border;
          ctx.lineWidth = 2;
          ctx.strokeRect(Math.round(x1), barY + 2, Math.max(4, Math.round(x2 - x1)), barH - 4);
        }
      };

      if (isLim) {
        const pulse = Math.sin(time * 24) > 0;
        const coreColor =
          this.chainCount >= 2 ? '#a855f7' : this.chainCount === 1 ? '#ef4444' : '#0ea5e9';
        drawZone(this.blackFlashHalf, coreColor, pulse ? '#ffffff' : '#38bdf8');
      } else if (isSoulStrike) {
        drawZone(this.goodHalf, '#0369a1', '#38bdf8');
        drawZone(this.greatHalf, '#4338ca', '#818cf8');
        const pulse = Math.sin(time * 24) > 0;
        drawZone(this.blackFlashHalf, '#0f172a', pulse ? '#ffffff' : '#38bdf8');
      } else if (isGojoFight) {
        drawZone(this.goodHalf, '#0284c7', '#38bdf8');
        drawZone(this.greatHalf, '#ca8a04', '#fde047');
        drawZone(this.blackFlashHalf, '#0f172a', '#ffffff');
      } else if (isStar) {
        drawZone(this.goodHalf, '#9a3412', '#f97316');
        drawZone(this.greatHalf, '#d97706', '#fbbf24');
        const pulse = Math.sin(time * 24) > 0;
        drawZone(this.blackFlashHalf, '#facc15', pulse ? '#ffffff' : '#f97316');
      } else if (isConv) {
        drawZone(this.goodHalf, '#7f1d1d', '#ef4444');
        drawZone(this.greatHalf, '#dc2626', '#fb923c');
        const pulse = Math.sin(time * 24) > 0;
        drawZone(this.blackFlashHalf, '#450a0a', pulse ? '#ffffff' : '#ff1e3c');
      } else {
        drawZone(this.goodHalf, '#0284c7', '#38bdf8');
        drawZone(this.greatHalf, '#ca8a04', '#fde047');
        const pulse = Math.sin(time * 24) > 0;
        drawZone(this.blackFlashHalf, '#090205', pulse ? '#ff1e3c' : '#ffffff');
      }

      const tpx = Math.round(barX + this.targetPos * barW);
      ctx.fillStyle = isStar ? '#facc15' : isConv ? '#ef4444' : '#ff1e3c';
      ctx.fillRect(tpx - 2, barY - 10, 4, 8);
      ctx.fillRect(tpx - 2, barY + barH + 2, 4, 8);

      // Moving indicator
      const curX = Math.round(barX + this.cursor * barW);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(curX - 3, barY - 7, 6, barH + 14);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.strokeRect(curX - 4, barY - 8, 8, barH + 16);

      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillStyle = isLim || isSoulStrike ? '#7dd3fc' : isGojoFight ? '#38bdf8' : isStar ? '#fde047' : isConv ? '#fca5a5' : '#ff4d6d';
      const coreLabel = isSoulStrike
        ? 'SOUL STRIKE'
        : isLim
        ? ['LAPSE BLUE', 'REVERSAL RED', 'IMAGINARY PURPLE', 'HOLLOW PURPLE'][Math.min(3, this.chainCount)]
        : isGojoFight
        ? 'CRITICAL 2.5x'
        : isStar
        ? 'STAR RAGE 2.5x'
        : isConv
        ? 'CONVERGENCE'
        : 'BLACK FLASH 2.5x';
      ctx.fillText(coreLabel, tpx, barY + barH + 22);

      if (this.resolved && this.result) {
        ctx.font = 'bold 18px "Press Start 2P", monospace';
        const txt =
          this.result.grade === 'SOUL_STRIKE'
            ? 'SOUL STRIKE!!'
            : this.result.grade === 'LAPSE_BLUE'
            ? `${['LAPSE BLUE', 'REVERSAL RED', 'IMAGINARY PURPLE', 'HOLLOW PURPLE'][Math.min(3, this.chainCount)]}!!`
            : this.result.grade === 'BLACK_FLASH'
            ? 'BLACK FLASH!!'
            : this.result.grade === 'STAR_RAGE'
            ? 'STAR RAGE!!'
            : this.result.grade === 'CONVERGENCE'
            ? 'CONVERGENCE!'
            : this.result.grade + '!';
        ctx.fillStyle = '#000000';
        ctx.fillText(txt, cx + 63, cy - 12);
        ctx.fillStyle = this.result.color;
        ctx.fillText(txt, cx + 60, cy - 15);
      }

      ctx.restore();
    }
  }

  global.Game = global.Game || {};
  global.Game.QTEManager = QTEManager;
})(window);
