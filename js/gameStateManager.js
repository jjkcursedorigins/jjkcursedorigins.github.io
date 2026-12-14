(function (global) {
  'use strict';

  class GameStateManager {
    constructor(canvas, managers) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.audio = managers.audio;
      this.particles = managers.particles;
      this.dialogue = managers.dialogue;
      this.qte = managers.qte;
      this.bulletHell = managers.bulletHell;
      this.anim = managers.anim;
      this.ui = managers.ui;
      this.secret = managers.secret;
      this.missions = managers.missions;
      this.battle = managers.battle;

      this.state = 'TITLE'; // TITLE, MISSIONS, PLAYING, GAME_OVER, VICTORY, VICTORY_YUTA_SCRIPTED
      this.elapsed = 0;
      this.fakeVictoryTimer = 0;
      this._cheatBuffer = [];
      this._cheatLastKeyTime = 0;

      this.ui.bindHandlers({
        onStart: () => this.startGame(this.missions.selectedMissionId),
        onRetry: () => this.startGame(this.missions.selectedMissionId),
        onRestart: () => {
          if (this.state === 'VICTORY_C2M3_FAKE') return;
          this.startGame(this.missions.selectedMissionId);
        },
        onAttack: () => this.battle.chooseAttack(),
        onDismantle: () => this.battle.chooseDismantle(),
        onLimitless: () => this.battle.chooseLimitless(),
        onRCT: () => this.battle.chooseRCT(),
        onInfinity: () => this.battle.chooseInfinity(),
        onDefend: () => this.battle.chooseDefend(),
        onOpenSecretMenu: () => this.openSecretMenu(),
        onPickCharacter: (charId) => {
          this.secret.pendingCharacter = charId;
          this.ui.syncSecretUI(this.secret, this.missions.selectedMissionId);
        },
        onConfirmSecretMenu: () => this.confirmSecretMenu(),
        onOpenMissions: () => this.openMissionSelect(),
        onCloseMissions: () => this.closeMissionSelect(),
        onSelectChapter: (ch) => this.selectChapter(ch),
        onSelectMission: (id) => this.selectMission(id),
        onStartSelectedMission: () => this.startGame(this.missions.selectedMissionId),
        onVictoryContinue: () => {
          if (this.state === 'VICTORY_C2M3_FAKE') return;
          this.openMissionSelect();
        }
      });

      this._syncAllUI();
      this.ui.showOverlay('TITLE', null, this.secret.character);
    }

    _syncAllUI() {
      const mId = this.missions.selectedMissionId;
      const activeMId = this.state === 'PLAYING' ? this.battle.missionId : mId;
      if (this.state === 'PLAYING') {
        if (
          activeMId === 'mission6' ||
          activeMId === 'mission7' ||
          activeMId === 'mission8' ||
          activeMId === 'mission_limitless'
        ) {
          this.secret.setMissionRestricted(true, 'gojo');
        }
        else if (activeMId === 'mission5') this.secret.setMissionRestricted(true, 'yuki');
        else if (activeMId === 'mission4') this.secret.setMissionRestricted(true, 'yuji');
        else if (activeMId === 'mission3') this.secret.setMissionRestricted(true, 'choso');
        else if (activeMId === 'mission2') this.secret.setMissionRestricted(true, 'yuji');
        else this.secret.setMissionRestricted(false);
      } else {
        this.secret.setMissionRestricted(false);
      }
      this.ui.syncSecretUI(this.secret, activeMId);
      this.ui.renderMissions(this.missions, {
        onSelectMission: (id) => this.selectMission(id)
      });
    }

    openMissionSelect() {
      // Leaving Mission 2 restores normal character selection for eligible missions
      this.secret.setMissionRestricted(false);
      this.battle.turnState = 'ENDED';
      this.bulletHell.active = false;
      this.audio.stopMusic();
      this.state = 'MISSIONS';
      this._syncAllUI();
      this.ui.showOverlay('MISSIONS');
    }

    closeMissionSelect() {
      this.state = 'TITLE';
      this._syncAllUI();
      this.ui.showOverlay('TITLE', null, this.secret.character);
    }

    selectChapter(chapter) {
      if (this.missions.selectChapter(chapter)) {
        this._syncAllUI();
      }
    }

    selectMission(missionId) {
      if (this.missions.selectMission(missionId)) {
        this._syncAllUI();
      }
    }

    openSecretMenu() {
      if (!this.secret.unlocked) return;
      if (
        this.state === 'PLAYING' &&
        (this.battle.missionId === 'mission2' ||
          this.battle.missionId === 'mission3' ||
          this.battle.missionId === 'mission4' ||
          this.battle.missionId === 'mission5' ||
          this.battle.missionId === 'mission6' ||
          this.battle.missionId === 'mission7' ||
          this.battle.missionId === 'mission8' ||
          this.battle.missionId === 'mission_limitless')
      ) {
        return;
      }
      this.secret.pendingCharacter = this.secret.character;
      this.secret.menuOpen = true;
      this._syncAllUI();
    }

    _restoreNonPlayingOverlay() {
      if (this.state === 'TITLE') {
        this.ui.showOverlay('TITLE', null, this.secret.character);
      } else if (this.state === 'MISSIONS') {
        this.ui.showOverlay('MISSIONS');
      } else if (
        this.state === 'GAME_OVER' ||
        this.state === 'VICTORY' ||
        this.state === 'VICTORY_YUTA_SCRIPTED' ||
        this.state === 'VICTORY_CHOSO_M3' ||
        this.state === 'VICTORY_YUJI_M4' ||
        this.state === 'VICTORY_YUKI_M5' ||
        this.state === 'VICTORY_C2M1' ||
        this.state === 'VICTORY_C2M2' ||
        this.state === 'VICTORY_C2M3_FAKE' ||
        this.state === 'VICTORY_C2M3_REAL'
      ) {
        const snap = this.battle.getSnapshot();
        this.ui.showOverlay(this.state, snap, snap.character);
      }
    }

    confirmSecretMenu() {
      this.secret.setCharacter(this.secret.pendingCharacter);
      this.secret.menuOpen = false;
      this._syncAllUI();
      this._restoreNonPlayingOverlay();

      if (this.state === 'PLAYING') {
        const mode = this.battle.getMenuMode();
        if (mode === 'NORMAL') {
          if (!this.secret.isSukuna() && this.ui.selectedMenuIndex === 1) {
            this.ui.setMenuSelection(0);
          }
          const hint = this.secret.isSukuna()
            ? 'Sukuna awakened! FIGHT, DISMANTLE (3.5x), or DEFEND.'
            : 'Yuji in control. Land a Black Flash for 2.5x damage!';
          this.dialogue.setImmediate('system', hint);
        }
      }
    }

    startGame(missionId = 'mission1') {
      if (!this.missions.isMissionUnlocked(missionId)) {
        missionId = 'mission1';
      }
      this.missions.selectMission(missionId);
      this.state = 'PLAYING';
      this.fakeVictoryTimer = 0;
      this._cheatBuffer = [];
      this.ui.showOverlay('NONE');

      this.battle.startBattle((outcome, stats) => {
        if (outcome === 'VICTORY') {
          this.missions.completeMission('mission1');
          this.state = 'VICTORY';
          this._syncAllUI();
          this.ui.showOverlay('VICTORY', stats, stats.character);
        } else if (outcome === 'VICTORY_YUTA_SCRIPTED') {
          this.missions.completeMission('mission2');
          this.state = 'VICTORY_YUTA_SCRIPTED';
          this._syncAllUI();
          this.ui.showOverlay('VICTORY_YUTA_SCRIPTED', stats, 'yuji');
        } else if (outcome === 'VICTORY_CHOSO_M3') {
          this.missions.completeMission('mission3');
          this.state = 'VICTORY_CHOSO_M3';
          this._syncAllUI();
          this.ui.showOverlay('VICTORY_CHOSO_M3', stats, 'choso');
        } else if (outcome === 'VICTORY_YUJI_M4') {
          this.missions.completeMission('mission4');
          this.state = 'VICTORY_YUJI_M4';
          this._syncAllUI();
          this.ui.showOverlay('VICTORY_YUJI_M4', stats, 'yuji');
        } else if (outcome === 'VICTORY_YUKI_M5') {
          this.missions.completeMission('mission5');
          this.state = 'VICTORY_YUKI_M5';
          this._syncAllUI();
          this.ui.showOverlay('VICTORY_YUKI_M5', stats, 'yuki');
        } else if (outcome === 'VICTORY_C2M1') {
          this.missions.completeMission('mission6');
          this.state = 'VICTORY_C2M1';
          this._syncAllUI();
          this.ui.showOverlay('VICTORY_C2M1', stats, 'gojo');
        } else if (outcome === 'VICTORY_C2M2') {
          this.missions.completeMission('mission7');
          this.state = 'VICTORY_C2M2';
          this._syncAllUI();
          this.ui.showOverlay('VICTORY_C2M2', stats, 'gojo');
        } else if (outcome === 'VICTORY_C2M3_FAKE') {
          // Fake victory: do NOT complete mission8 yet, disable buttons/keyboard, wait for twist
          this.state = 'VICTORY_C2M3_FAKE';
          this.fakeVictoryTimer = 3.2;
          this.ui.showOverlay('VICTORY_C2M3_FAKE', stats, 'gojo');
        } else if (outcome === 'VICTORY_C2M3_REAL') {
          this.missions.completeMission('mission8');
          this.state = 'VICTORY_C2M3_REAL';
          this._syncAllUI();
          this.ui.showOverlay('VICTORY_C2M3_REAL', stats, 'gojo');
        } else {
          this.state = 'GAME_OVER';
          this.ui.showOverlay('GAME_OVER', stats, stats.character);
        }
      }, missionId);

      this._syncAllUI();
    }

    _getAvailableMenuIndices() {
      const mode = this.battle.getMenuMode();
      if (
        mode === 'BF_MAX_FORCED_DEFEND' ||
        mode === 'STAR_MAX_FORCED_DEFEND' ||
        mode === 'LIMITLESS_MAX_FORCED_DEFEND'
      ) {
        return [2];
      }
      if (
        mode === 'BF_FOLLOWUP' ||
        mode === 'CONV_FOLLOWUP' ||
        mode === 'STAR_FOLLOWUP' ||
        mode === 'LIMITLESS_FOLLOWUP'
      ) {
        if (
          mode === 'LIMITLESS_FOLLOWUP' &&
          this.battle.infinityCharges > 0 &&
          this.battle.infinityTimer <= 0
        ) {
          return [0, 5, 2];
        }
        return [0, 2];
      }
      if (mode === 'NORMAL') {
        if (this.battle.missionId === 'mission8') {
          return this.battle.c2m3LimitlessUnlocked ? [0, 3, 2] : [0, 2];
        }
        if (this.battle.missionId === 'mission7') {
          return [0, 3, 2];
        }
        if (this.battle.missionId === 'mission_limitless') {
          const list = [0, 3];
          if (this.battle.rctCooldown === 0) list.push(4);
          if (this.battle.infinityCharges > 0 && this.battle.infinityTimer <= 0) list.push(5);
          list.push(2);
          return list;
        }
        if (
          this.battle.missionId === 'mission1' &&
          this.secret.isSukuna() &&
          this.battle.dismantleCooldown === 0
        ) {
          return [0, 1, 2];
        }
        return [0, 2];
      }
      return [];
    }

    _handleHiddenCheatInput(e) {
      if (this.state !== 'PLAYING') return false;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return false;
      if (!e.key || e.key.length !== 1) return false;

      const now = performance.now();
      if (now - this._cheatLastKeyTime > 2500) {
        this._cheatBuffer = [];
      }
      this._cheatLastKeyTime = now;

      const code = e.key.toLowerCase().charCodeAt(0);
      this._cheatBuffer.push(code);
      if (this._cheatBuffer.length > 6) {
        this._cheatBuffer.shift();
      }

      const seq = [115, 101, 110, 115, 101, 105];
      if (this._cheatBuffer.length === 6) {
        for (let i = 0; i < 6; i++) {
          if (this._cheatBuffer[i] !== seq[i]) return false;
        }
        this._cheatBuffer = [];
        return this.battle.triggerHiddenBeamAttack();
      }
      return false;
    }

    handleKeyDown(e, keys) {
      if (this.state === 'VICTORY_C2M3_FAKE') {
        e.preventDefault();
        return;
      }

      if (e.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.ui.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
        return;
      }

      // Check secret 777 sequence (disabled during Missions 2, 3, 4, 5, 6, & Limitless)
      const isRestrictedMission =
        (this.state === 'PLAYING' &&
          (this.battle.missionId === 'mission2' ||
            this.battle.missionId === 'mission3' ||
            this.battle.missionId === 'mission4' ||
            this.battle.missionId === 'mission5' ||
            this.battle.missionId === 'mission6' ||
            this.battle.missionId === 'mission7' ||
            this.battle.missionId === 'mission8' ||
            this.battle.missionId === 'mission_limitless')) ||
        (this.state !== 'PLAYING' &&
          (this.missions.selectedMissionId === 'mission2' ||
            this.missions.selectedMissionId === 'mission3' ||
            this.missions.selectedMissionId === 'mission4' ||
            this.missions.selectedMissionId === 'mission5' ||
            this.missions.selectedMissionId === 'mission6' ||
            this.missions.selectedMissionId === 'mission7' ||
            this.missions.selectedMissionId === 'mission8' ||
            this.missions.selectedMissionId === 'mission_limitless'));
      if (
        !isRestrictedMission &&
        this.secret.handleKeyInput(e, () => {
          this.openSecretMenu();
        })
      ) {
        if (this.state !== 'PLAYING') {
          this.ui.showOverlay('NONE');
        }
        this._syncAllUI();
        return;
      }

      if (this.secret.unlockCutscene) return;

      if (this.secret.menuOpen) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          this.audio.playMenuMove();
          this.secret.pendingCharacter = 'yuji';
          this._syncAllUI();
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          this.audio.playMenuMove();
          this.secret.pendingCharacter = 'sukuna';
          this._syncAllUI();
        } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          e.preventDefault();
          this.audio.playMenuSelect();
          this.confirmSecretMenu();
        } else if (e.code === 'Escape') {
          e.preventDefault();
          this.secret.menuOpen = false;
          this._syncAllUI();
          this._restoreNonPlayingOverlay();
        }
        return;
      }

      if (this.state === 'MISSIONS') {
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          e.preventDefault();
          if (
            this.missions.selectedChapter !== 1 &&
            this.missions.selectedChapter !== 2 &&
            this.missions.selectedChapter !== 'limitless'
          ) {
            return;
          }
          const sel = this.missions.getSelectedMission();
          if (!sel || sel.comingSoon || !this.missions.isMissionUnlocked(sel.id)) return;
          this.audio.init();
          this.audio.playMenuSelect();
          this.startGame(this.missions.selectedMissionId);
        }
        return;
      }

      if (this.state !== 'PLAYING') {
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          e.preventDefault();
          this.audio.init();
          this.audio.playMenuSelect();
          if (
            this.state === 'VICTORY' ||
            this.state === 'VICTORY_YUTA_SCRIPTED' ||
            this.state === 'VICTORY_CHOSO_M3' ||
            this.state === 'VICTORY_YUJI_M4' ||
            this.state === 'VICTORY_YUKI_M5' ||
            this.state === 'VICTORY_C2M1' ||
            this.state === 'VICTORY_C2M2' ||
            this.state === 'VICTORY_C2M3_REAL'
          ) {
            this.openMissionSelect();
          } else {
            this.startGame(this.missions.selectedMissionId);
          }
        }
        return;
      }

      if (this._handleHiddenCheatInput(e)) {
        return;
      }

      const ts = this.battle.turnState;

      if (ts === 'SHRINE_CLASH') {
        if (e.code === 'Space' && !e.repeat) {
          e.preventDefault();
          this.battle.registerShrineMash();
        }
        return;
      }

      if (ts === 'QTE') {
        if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          this.qte.triggerInput();
        }
        return;
      }

      if (ts === 'DODGE') {
        if ((e.code === 'KeyE' || e.code === 'Digit2') && !e.repeat) {
          this.battle.chooseDismantle();
        }
        if (e.code === 'KeyF' && !e.repeat) {
          this.battle.chooseInfinity();
        }
        return;
      }

      if (
        ts === 'PLAYER_MENU' ||
        ts === 'BF_FOLLOWUP' ||
        ts === 'CONV_FOLLOWUP' ||
        ts === 'STAR_FOLLOWUP' ||
        ts === 'LIMITLESS_FOLLOWUP'
      ) {
        const avail = this._getAvailableMenuIndices();
        if (avail.length === 0) return;

        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          if (avail.length > 1) {
            this.audio.playMenuMove();
            const pos = avail.indexOf(this.ui.selectedMenuIndex);
            const nextPos = pos <= 0 ? avail.length - 1 : pos - 1;
            this.ui.setMenuSelection(avail[nextPos]);
          }
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          if (avail.length > 1) {
            this.audio.playMenuMove();
            const pos = avail.indexOf(this.ui.selectedMenuIndex);
            const nextPos = pos < 0 || pos >= avail.length - 1 ? 0 : pos + 1;
            this.ui.setMenuSelection(avail[nextPos]);
          }
        } else if (e.code === 'Digit1' && avail.includes(0)) {
          this.battle.chooseAttack();
        } else if (e.code === 'Digit2') {
          if (avail.includes(1)) this.battle.chooseDismantle();
          else if (avail.includes(2)) this.battle.chooseDefend();
        } else if (e.code === 'Digit3' && avail.includes(2)) {
          this.battle.chooseDefend();
        } else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          const chosen = avail.includes(this.ui.selectedMenuIndex)
            ? this.ui.selectedMenuIndex
            : avail[0];
          if (chosen === 0) this.battle.chooseAttack();
          else if (chosen === 1) this.battle.chooseDismantle();
          else if (chosen === 3) this.battle.chooseLimitless();
          else if (chosen === 4) this.battle.chooseRCT();
          else if (chosen === 5) this.battle.chooseInfinity();
          else if (chosen === 2) this.battle.chooseDefend();
        }
        return;
      }

      if (
        (this.dialogue.isActive() ||
          ts === 'INTRO' ||
          ts === 'BOSS_DIALOGUE' ||
          ts === 'PHASE_TRANSITION' ||
          ts === 'YUTA_ENDING' ||
          ts === 'M3_YUTA_CUTSCENE' ||
          ts === 'M4_MEMORY' ||
          ts === 'M4_REFUSAL' ||
          ts === 'C2M1_INTRO' ||
          ts === 'C2M1_STAGGER' ||
          ts === 'C2M2_INTRO' ||
          ts === 'C2M2_ADAPT' ||
          ts === 'C2M2_STAGGER' ||
          ts === 'C2M3_INTRO' ||
          ts === 'C2M3_TWIST') &&
        (e.code === 'Space' || e.code === 'Enter') &&
        !e.repeat
      ) {
        e.preventDefault();
        this.dialogue.advance();
      }
    }

    handleCanvasClick() {
      this.audio.init();
      if (this.secret.menuOpen || this.secret.unlockCutscene) return;
      if (this.state !== 'PLAYING') return;

      const ts = this.battle.turnState;
      if (ts === 'QTE') {
        this.qte.triggerInput();
      } else if (
        this.dialogue.isActive() ||
        ts === 'INTRO' ||
        ts === 'BOSS_DIALOGUE' ||
        ts === 'PHASE_TRANSITION' ||
        ts === 'YUTA_ENDING' ||
        ts === 'M3_YUTA_CUTSCENE' ||
        ts === 'M4_MEMORY' ||
        ts === 'M4_REFUSAL' ||
        ts === 'C2M1_INTRO' ||
        ts === 'C2M1_STAGGER' ||
        ts === 'C2M2_INTRO' ||
        ts === 'C2M2_ADAPT' ||
        ts === 'C2M2_STAGGER' ||
        ts === 'C2M3_INTRO' ||
        ts === 'C2M3_TWIST'
      ) {
        this.dialogue.advance();
      }
    }

    update(dt, keys) {
      this.elapsed += dt;
      this.secret.update(dt);

      const snap = this.battle.getSnapshot();

      if (this.secret.unlockCutscene || this.secret.menuOpen) {
        this.particles.update(dt * 0.35, snap.bossId === 'mahito' && snap.phase === 3);
        this.ui.updateHUD(snap, 'NONE');
        return;
      }

      if (this.state === 'VICTORY_C2M3_FAKE') {
        this.particles.update(dt, false);
        this.anim.update(dt, snap.phase, snap.bossId);
        this.fakeVictoryTimer -= dt;
        if (this.fakeVictoryTimer <= 0.9 && this.fakeVictoryTimer > 0) {
          this.ui.overlayVictory.style.opacity = String(Math.max(0, this.fakeVictoryTimer / 0.9));
        }
        if (this.fakeVictoryTimer <= 0) {
          this.fakeVictoryTimer = 0;
          this.ui.overlayVictory.style.opacity = '';
          this.state = 'PLAYING';
          this.ui.showOverlay('NONE');
          this.battle.startC2M3Twist();
        }
        return;
      }

      if (this.anim.hitStopTimer > 0) {
        this.anim.hitStopTimer = Math.max(0, this.anim.hitStopTimer - dt);
        this.particles.update(dt * 0.2, snap.bossId === 'mahito' && snap.phase === 3);
      } else {
        this.particles.update(dt, snap.bossId === 'mahito' && snap.phase === 3);
        this.anim.update(dt, snap.phase, snap.bossId);
        if (this.state === 'PLAYING') {
          this.battle.update(dt, keys);
        }
      }

      const menuMode = this.state === 'PLAYING' ? this.battle.getMenuMode() : 'NONE';
      this.ui.updateHUD(snap, menuMode);
    }

    render() {
      const ctx = this.ctx;
      const snap = this.battle.getSnapshot();
      const shake = this.particles.getShakeOffset();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(shake.x, shake.y);

      // 1. Dark Atmospheric / Domain / Rika Backdrop
      this.anim.drawBackdrop(ctx, this.elapsed, snap.phase, snap.bossId);
      this.particles.drawAmbient(ctx);

      // 2. Boss & Active Character Sprites
      const endState =
        this.state === 'VICTORY' ||
        this.state === 'VICTORY_YUTA_SCRIPTED' ||
        this.state === 'VICTORY_CHOSO_M3' ||
        this.state === 'VICTORY_YUJI_M4' ||
        this.state === 'VICTORY_YUKI_M5' ||
        this.state === 'VICTORY_C2M1' ||
        this.state === 'VICTORY_C2M2' ||
        this.state === 'VICTORY_C2M3_FAKE' ||
        this.state === 'VICTORY_C2M3_REAL'
          ? 'VICTORY'
          : this.state === 'GAME_OVER'
          ? 'GAME_OVER'
          : null;
      this.anim.drawBossAndCombatants(
        ctx,
        this.elapsed,
        snap.phase,
        snap.mahitoHp,
        snap.mahitoMaxHp,
        endState,
        snap.character,
        snap.bossId
      );

      // 3. White-Bordered Battle Arena Box (hidden during flashback / final fade)
      if (
        !this.anim.m4Flashback &&
        !this.anim.c2m3FakePurple &&
        (!this.anim.c2m3Twist || this.dialogue.isActive()) &&
        (!this.anim.c2m1Intro || this.dialogue.isActive()) &&
        (!this.anim.c2m1Stagger || this.anim.c2m1Stagger.stage === 'DIALOGUE') &&
        (!this.anim.c2m2Stagger || this.anim.c2m2Stagger.stage === 'DIALOGUE') &&
        (!this.anim.yutaEnding || this.anim.yutaEnding.stage === 'DIALOGUE') &&
        (!this.anim.m3YutaCutscene || this.anim.m3YutaCutscene.stage === 'DIALOGUE') &&
        (!this.anim.m4Story ||
          this.anim.m4Story.stage === 'MEMORY' ||
          this.anim.m4Story.stage === 'REFUSAL')
      ) {
        this.anim.drawArenaBox(ctx, snap.phase);
      }

      // 4. Inside Arena: QTE, Bullet Hell, or Dialogue
      if (snap.turnState === 'QTE') {
        this.qte.draw(ctx, this.anim.arena, this.elapsed);
      } else if (snap.turnState === 'DODGE') {
        this.bulletHell.draw(ctx, this.anim.arena, this.elapsed);
      } else {
        this.dialogue.draw(ctx, this.anim.arena, snap.phase);
      }

      // 5. Particles, Slashes, Lightning, Damage Texts, and HUD
      this.particles.drawEffects(ctx);
      this.ui.drawCanvasHUD(ctx, snap);

      // 6. Cinematic Overlays
      this.anim.drawBlackFlashOverlay(ctx, this.elapsed);
      this.anim.drawPhaseCutsceneBanner(ctx);
      this.particles.drawImpactOverlay(ctx);
      this.secret.drawUnlockOverlay(ctx, this.elapsed);

      ctx.restore();
    }
  }

  global.Game = global.Game || {};
  global.Game.GameStateManager = GameStateManager;
})(window);
