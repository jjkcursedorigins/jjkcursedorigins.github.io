(function (global) {
  'use strict';

  const STORAGE_KEY = 'jjk_bf_secret_unlocked';

  class SecretManager {
    constructor(audio, particles) {
      this.audio = audio;
      this.particles = particles;

      this.unlocked = false;
      try {
        this.unlocked = global.localStorage && global.localStorage.getItem(STORAGE_KEY) === '1';
      } catch (_) {
        this.unlocked = false;
      }

      this.character = 'yuji'; // 'yuji' | 'sukuna' | 'choso'
      this.savedCharacter = 'yuji';
      this.pendingCharacter = 'yuji';
      this.menuOpen = false;
      this.missionRestricted = false;
      this.forcedCharacter = null;

      // 777 input buffer
      this.sevenCount = 0;
      this.sevenTimer = 0;

      // Unlock cutscene ("AN UNWELCOME GUEST...")
      this.unlockCutscene = null; // { timer, duration, onComplete }
      this.onOpenMenu = null;
    }

    isSukuna() {
      return !this.missionRestricted && this.character === 'sukuna';
    }

    setMissionRestricted(restricted, forcedChar = null) {
      this.missionRestricted = !!restricted;
      this.forcedCharacter = this.missionRestricted ? (forcedChar || 'yuji') : null;
      if (this.missionRestricted) {
        this.character = this.forcedCharacter;
        this.pendingCharacter = this.forcedCharacter;
        this.menuOpen = false;
        this.sevenCount = 0;
      } else {
        this.character = this.savedCharacter;
        this.pendingCharacter = this.savedCharacter;
      }
    }

    setCharacter(charId) {
      const next = charId === 'sukuna' ? 'sukuna' : 'yuji';
      this.savedCharacter = next;
      if (this.missionRestricted) {
        this.character = this.forcedCharacter || 'yuji';
        this.pendingCharacter = this.character;
      } else {
        this.character = next;
        this.pendingCharacter = next;
      }
    }

    handleKeyInput(e, onTriggerCutscene) {
      // Blocked during Mission 2 (Yuta) and while menu/cutscene active
      if (this.missionRestricted || this.menuOpen || this.unlockCutscene) return false;

      const isSeven = e.key === '7' || e.code === 'Digit7' || e.code === 'Numpad7';
      if (isSeven) {
        if (e.repeat) return false;
        this.sevenCount++;
        this.sevenTimer = 2.5;
        if (this.sevenCount >= 3) {
          this.sevenCount = 0;
          this.sevenTimer = 0;
          this.triggerSecretSequence(onTriggerCutscene);
          return true;
        }
        return false;
      }

      // Reset streak on any non-modifier key
      if (
        e.key !== 'Shift' &&
        e.key !== 'Control' &&
        e.key !== 'Alt' &&
        e.key !== 'Meta'
      ) {
        this.sevenCount = 0;
      }
      return false;
    }

    triggerSecretSequence(onComplete) {
      this.unlocked = true;
      try {
        if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, '1');
      } catch (_) {}

      this.audio.init();
      this.audio.playSecretUnlock();
      this.particles.triggerShake(12, 1.4);
      this.particles.spawnBlackFlashExplosion(480, 340);

      this.unlockCutscene = {
        timer: 1.85,
        duration: 1.85,
        onComplete
      };
    }

    update(dt) {
      if (this.sevenTimer > 0) {
        this.sevenTimer -= dt;
        if (this.sevenTimer <= 0) {
          this.sevenCount = 0;
        }
      }

      if (this.unlockCutscene) {
        this.unlockCutscene.timer -= dt;
        if (this.unlockCutscene.timer <= 0) {
          const cb = this.unlockCutscene.onComplete;
          this.unlockCutscene = null;
          if (cb) cb();
        }
      }
    }

    drawUnlockOverlay(ctx, time) {
      if (!this.unlockCutscene) return;

      const prog = 1 - this.unlockCutscene.timer / this.unlockCutscene.duration;
      const alpha = prog < 0.15 ? prog / 0.15 : prog > 0.88 ? (1 - prog) / 0.12 : 1;

      ctx.save();
      ctx.fillStyle = `rgba(4, 0, 6, ${0.88 * alpha})`;
      ctx.fillRect(0, 0, 960, 680);

      // Mysterious crimson & black distortion bands
      ctx.fillStyle = `rgba(255, 20, 50, ${0.25 * alpha})`;
      for (let i = 0; i < 8; i++) {
        const y = ((i * 87 + Math.floor(time * 280)) % 680);
        ctx.fillRect(0, y, 960, 4 + (i % 3) * 3);
      }

      // Crimson slashes framing the text
      ctx.strokeStyle = `rgba(255, 30, 60, ${0.85 * alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(140, 260);
      ctx.lineTo(820, 420);
      ctx.moveTo(820, 250);
      ctx.lineTo(140, 430);
      ctx.stroke();

      // Main secret text
      const jx = (Math.random() - 0.5) * 4;
      const jy = (Math.random() - 0.5) * 4;
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.font = 'bold 26px "Press Start 2P", monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText('AN UNWELCOME GUEST...', 484 + jx, 344 + jy);
      ctx.fillStyle = Math.sin(time * 28) > 0 ? '#ff1e3c' : '#ffe4e6';
      ctx.fillText('AN UNWELCOME GUEST...', 480 + jx, 340 + jy);

      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('777 // SECRET VESSEL AWAKENED', 480, 382);
      ctx.restore();
    }
  }

  global.Game = global.Game || {};
  global.Game.SecretManager = SecretManager;
})(window);
