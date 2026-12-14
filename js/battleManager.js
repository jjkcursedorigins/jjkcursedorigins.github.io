(function (global) {
  'use strict';

  class BattleManager {
    constructor(deps) {
      this.audio = deps.audio;
      this.particles = deps.particles;
      this.dialogue = deps.dialogue;
      this.qte = deps.qte;
      this.bulletHell = deps.bulletHell;
      this.anim = deps.anim;
      this.ui = deps.ui;
      this.secret = deps.secret;

      this.missionId = 'mission1';
      this.bossId = 'mahito';
      this.onBattleEnd = null;
      this.reset();
    }

    getCharacter() {
      if (
        this.missionId === 'mission6' ||
        this.missionId === 'mission7' ||
        this.missionId === 'mission8' ||
        this.missionId === 'mission_limitless'
      ) {
        return 'gojo';
      }
      if (this.missionId === 'mission5') return 'yuki';
      if (this.missionId === 'mission4') return 'yuji';
      if (this.missionId === 'mission3') return 'choso';
      if (this.missionId === 'mission2') return 'yuji';
      return this.secret ? this.secret.character : 'yuji';
    }

    reset() {
      this.yujiMaxHp =
        this.missionId === 'mission_limitless'
          ? 200
          : this.missionId === 'mission6' || this.missionId === 'mission7' || this.missionId === 'mission8'
          ? 150
          : 100;
      this.yujiHp = this.yujiMaxHp;
      this.mahitoMaxHp =
        this.bossId === 'sukuna_final'
          ? 2800
          : this.bossId === 'sukuna_mahoraga'
          ? 3200
          : this.bossId === 'sukuna_unsealed'
          ? 3000
          : this.bossId === 'sukuna_boss'
          ? 2000
          : this.bossId === 'choso'
          ? 3000
          : this.bossId === 'yuta'
          ? 15000
          : this.bossId === 'naoya'
          ? 12000
          : this.bossId === 'kenjaku'
          ? 10000
          : 1000;
      this.mahitoHp = this.mahitoMaxHp;
      this.yutaMinHp = 150;
      this.naoyaFloorHp = 120;
      this.chosoMinHp = 300; // Choso in Mission 4 cannot reach zero HP
      this.sukunaStaggerHp = 1500; // Chapter 2 Mission 1 stagger target (50% of 3000)
      this.sukunaM2StaggerHp = 800; // Chapter 2 Mission 2 stagger target (25% of 3200)
      this.c2m2VictoryTriggered = false;
      this.c2m3LimitlessUnlockHp = 1120; // 40% of 2800 HP
      this.c2m3LimitlessUnlocked = false;
      this.c2m3FakeVictoryTriggered = false;
      this.c2m3TwistTriggered = false;
      this.adaptationSpins = 0;
      this.worldSlashUnlocked = false;
      this.lastWasMahoraga = false;
      this.shrineTurnCounter = 0;
      this.shrineResolveTimer = 0;
      this.sukunaMinHp = 100;
      this.sukunaHealCap = this.mahitoMaxHp;
      this.sukunaRegenTickFx = 0;
      this.chosoRegenDelay = 0;
      this.chosoRegenTickFx = 0;
      this.phase = 1;
      this.defending = false;
      this.turns = 1;
      this.blackFlashes = 0;
      this.convergences = 0;
      this.starRages = 0;
      this.limitlessChains = 0;
      this.totalDamage = 0;
      this.bfChainCount = 0;
      this.convChainCount = 0;
      this.srChainCount = 0;
      this.limChainCount = 0;
      this.dismantleCooldown = 0;
      this.rctCooldown = 0;
      this.rctUsed = 0;
      this.infinityDmgProgress = 0;
      this.infinityCharges = 0;
      this.infinityTimer = 0;
      this.infinityActivations = 0;
      this.survivalTime = 0;
      this.transfigured = false;
      this.turnState = 'INTRO';
    }

    getSnapshot() {
      return {
        missionId: this.missionId,
        bossId: this.bossId,
        yujiHp: this.yujiHp,
        yujiMaxHp: this.yujiMaxHp,
        mahitoHp: this.mahitoHp,
        mahitoMaxHp: this.mahitoMaxHp,
        phase: this.phase,
        defending: this.defending,
        turns: this.turns,
        blackFlashes: this.blackFlashes,
        convergences: this.convergences,
        starRages: this.starRages,
        limitlessChains: this.limitlessChains,
        totalDamage: this.totalDamage,
        bfChainCount: this.bfChainCount,
        convChainCount: this.convChainCount,
        srChainCount: this.srChainCount,
        limChainCount: this.limChainCount,
        dismantleCooldown: this.dismantleCooldown,
        rctCooldown: this.rctCooldown,
        rctUsed: this.rctUsed,
        infinityDmgProgress: this.infinityDmgProgress,
        infinityCharges: this.infinityCharges,
        infinityTimer: this.infinityTimer,
        infinityActivations: this.infinityActivations,
        survivalTime: this.survivalTime,
        adaptationSpins: this.adaptationSpins,
        worldSlashUnlocked: this.worldSlashUnlocked,
        c2m3LimitlessUnlocked: this.c2m3LimitlessUnlocked,
        transfigured: this.transfigured,
        character: this.getCharacter(),
        turnState: this.turnState
      };
    }

    getMenuMode() {
      if (this.turnState === 'PLAYER_MENU') return 'NORMAL';
      if (this.turnState === 'BF_FOLLOWUP') {
        return this.bfChainCount >= 4 ? 'BF_MAX_FORCED_DEFEND' : 'BF_FOLLOWUP';
      }
      if (this.turnState === 'CONV_FOLLOWUP') {
        return 'CONV_FOLLOWUP';
      }
      if (this.turnState === 'STAR_FOLLOWUP') {
        return this.srChainCount >= 4 ? 'STAR_MAX_FORCED_DEFEND' : 'STAR_FOLLOWUP';
      }
      if (this.turnState === 'LIMITLESS_FOLLOWUP') {
        return this.limChainCount >= 4 ? 'LIMITLESS_MAX_FORCED_DEFEND' : 'LIMITLESS_FOLLOWUP';
      }
      if (this.turnState === 'DODGE') return 'DODGE';
      return 'NONE';
    }

    startBattle(onBattleEnd, missionId = 'mission1') {
      this.missionId = missionId;
      this.bossId =
        missionId === 'mission8'
          ? 'sukuna_final'
          : missionId === 'mission7'
          ? 'sukuna_mahoraga'
          : missionId === 'mission6'
          ? 'sukuna_unsealed'
          : missionId === 'mission_limitless'
          ? 'sukuna_boss'
          : missionId === 'mission5'
          ? 'kenjaku'
          : missionId === 'mission4'
          ? 'choso'
          : missionId === 'mission3'
          ? 'naoya'
          : missionId === 'mission2'
          ? 'yuta'
          : 'mahito';

      if (this.secret) {
        if (
          missionId === 'mission6' ||
          missionId === 'mission7' ||
          missionId === 'mission8' ||
          missionId === 'mission_limitless'
        ) {
          this.secret.setMissionRestricted(true, 'gojo');
        } else if (missionId === 'mission5') {
          this.secret.setMissionRestricted(true, 'yuki');
        } else if (missionId === 'mission4') {
          this.secret.setMissionRestricted(true, 'yuji');
        } else if (missionId === 'mission3') {
          this.secret.setMissionRestricted(true, 'choso');
        } else if (missionId === 'mission2') {
          this.secret.setMissionRestricted(true, 'yuji');
        } else {
          this.secret.setMissionRestricted(false);
        }
      }

      this.reset();
      this.onBattleEnd = onBattleEnd;
      this.particles.clearCombatEffects();
      this.anim.yutaEnding = null;
      this.anim.m3YutaCutscene = null;
      this.anim.m4Flashback = null;
      this.anim.m4Story = null;
      this.anim.transfigurationAnim = null;
      this.anim.c2m1Intro = null;
      this.anim.c2m1Stagger = null;
      this.anim.c2m2Intro = null;
      this.anim.c2m2AdaptCutscene = null;
      this.anim.c2m2Stagger = null;
      this.anim.c2m3Intro = null;
      this.anim.c2m3FakePurple = null;
      this.anim.c2m3Twist = null;
      this.anim.kamehamehaAnim = null;
      this.anim.kamehamehaBannerTimer = 0;
      this.anim.wheelSpinBannerTimer = 0;
      this.anim.mahoragaState = {
        active: missionId === 'mission7',
        spins: 0,
        wheelAngle: 0,
        targetWheelAngle: 0,
        adapted: false
      };
      this.anim.shrineClash = null;
      this.anim.piercingAnim = null;
      this.anim.plasmaAnim = null;
      this.anim.m2IntroActive = missionId === 'mission2';
      this.anim.m2IntroTimer = 0;
      this.anim.m5IntroActive = missionId === 'mission5';
      this.anim.m5IntroTimer = 0;
      this.anim.setArenaMode('DIALOGUE', this.phase, this.bossId);

      if (this.bossId === 'sukuna_final') {
        this._startC2M3IntroCutscene();
      } else if (this.bossId === 'sukuna_mahoraga') {
        this._startC2M2IntroCutscene();
      } else if (this.bossId === 'sukuna_unsealed') {
        this._startC2M1IntroCutscene();
      } else if (this.bossId === 'sukuna_boss') {
        this.audio.playMusic('limitless');
        this.turnState = 'INTRO';
        this.dialogue.say(this.dialogue.getLimitlessIntroLines(), () => {
          this._enterPlayerMenu(false);
        });
      } else if (this.bossId === 'kenjaku') {
        this.audio.playMusic('kenjaku1');
        this.turnState = 'INTRO';
        this.dialogue.say(this.dialogue.getM5IntroLines(), () => {
          this.anim.m5IntroActive = false;
          this._enterPlayerMenu(false);
        });
      } else if (this.bossId === 'choso') {
        this.turnState = 'M4_FLASHBACK';
        this.dialogue.clear();
        this.audio.stopMusic();
        this.anim.playM4Flashback(() => {
          this.audio.playMusic('choso1');
          this.turnState = 'INTRO';
          this.dialogue.say(this.dialogue.getM4IntroLines(), () => {
            this._enterPlayerMenu(false);
          });
        });
      } else if (this.bossId === 'naoya') {
        this.audio.playMusic('naoya1');
        this.turnState = 'INTRO';
        this.dialogue.say(this.dialogue.getNaoyaIntroLines(), () => {
          this._enterPlayerMenu(false);
        });
      } else if (this.bossId === 'yuta') {
        this.audio.playMusic('yuta1');
        this.turnState = 'INTRO';
        const sukunaUnlocked = this.secret ? this.secret.unlocked : false;
        this.dialogue.say(this.dialogue.getYutaIntroLines(sukunaUnlocked), () => {
          this.anim.m2IntroActive = false;
          this._enterPlayerMenu(false);
        });
      } else {
        this.audio.playMusic('phase1');
        this.turnState = 'INTRO';
        this.dialogue.say(this.dialogue.getIntroLines(this.getCharacter()), () => {
          this._enterPlayerMenu(false);
        });
      }
    }

    _enterPlayerMenu(tickCooldown = true) {
      this.defending = false;
      this.bfChainCount = 0;
      this.convChainCount = 0;
      this.srChainCount = 0;
      this.limChainCount = 0;
      if (tickCooldown && this.dismantleCooldown > 0) {
        this.dismantleCooldown--;
      }
      if (tickCooldown && this.rctCooldown > 0) {
        this.rctCooldown--;
      }
      this.turnState = 'PLAYER_MENU';
      this.anim.setArenaMode('MENU', this.phase, this.bossId);
      this.ui.setMenuSelection(0);

      const char = this.getCharacter();
      let statusHint;
      if (this.bossId === 'sukuna_final') {
        statusHint = this.c2m3LimitlessUnlocked
          ? "Sukuna's hold on Megumi is weakened! LIMITLESS is unlocked — finish it!"
          : 'Hold back to save Megumi! Use SOUL STRIKE (LIMITLESS unlocks <= 40% HP).';
      } else if (this.bossId === 'sukuna_mahoraga') {
        statusHint = this.worldSlashUnlocked
          ? "ADAPTATION COMPLETE! Watch out for Sukuna's World Cutting Slash!"
          : `Mahoraga Wheel: ${this.adaptationSpins}/3 SPINS — Land SOUL STRIKE to delay adaptation!`;
      } else if (this.bossId === 'sukuna_unsealed') {
        statusHint = 'Infinity active! Land SOUL STRIKE to stagger Sukuna at 50% HP!';
      } else if (this.bossId === 'sukuna_boss') {
        statusHint = 'Gojo ready. FIGHT, chain LIMITLESS (Blue -> Hollow Purple), RCT, INFINITY, or DEFEND!';
      } else if (this.bossId === 'kenjaku') {
        statusHint =
          this.phase >= 4
            ? 'TRUE UZUMAKI! Dodge the Mahito Orb or be transfigured!'
            : this.phase === 3
            ? 'Kenjaku unleashed Uzumaki! Land STAR RAGE or Defend!'
            : this.phase === 2
            ? 'Gravity Manipulation active! Time your Star Rage Punch!'
            : 'Yuki ready. Hit the core to unleash STAR RAGE!';
      } else if (this.bossId === 'choso') {
        statusHint =
          this.phase === 3
            ? 'Choso is unleashing Piercing Blood! Land Black Flash or Defend!'
            : this.phase === 2
            ? 'Choso is healing rapidly... keep pushing forward!'
            : 'FLASHBACK: Face Choso! Land a Black Flash for 2.5x damage!';
      } else if (this.bossId === 'naoya') {
        const ratio = this.mahitoHp / this.mahitoMaxHp;
        statusHint =
          ratio <= 0.1
            ? 'Naoya is staggered! Land CONVERGENCE to unleash PLASMA WAVE!'
            : this.phase === 3
            ? 'Naoya at Maximum Speed! Compress your blood for CONVERGENCE!'
            : this.phase === 2
            ? 'Naoya is serious! Time your Blood Manipulation carefully!'
            : 'Choso ready. Hit the center core to trigger CONVERGENCE!';
      } else if (this.bossId === 'yuta') {
        statusHint =
          this.phase === 3
            ? "Yuta isn't holding back! Time your Black Flashes or Defend!"
            : this.phase === 2
            ? 'Rika has manifested! Watch for heavy slams and grasps!'
            : 'Yuta stands ready. Land a Black Flash for 2.5x damage!';
      } else if (char === 'sukuna') {
        statusHint =
          this.dismantleCooldown === 0
            ? 'Sukuna in control. FIGHT, unleash DISMANTLE (3.5x), or DEFEND.'
            : `Sukuna in control. DISMANTLE ready in ${this.dismantleCooldown} turn(s).`;
      } else {
        statusHint =
          this.phase === 3
            ? 'Domain Expansion active! Strike hard or Guard!'
            : this.phase === 2
            ? 'Mahito is furious! Time your Divergent Fist!'
            : 'Your move, Yuji. Land a Black Flash for 2.5x damage!';
      }
      this.dialogue.setImmediate('system', statusHint);
    }

    _enterBlackFlashFollowupMenu() {
      this.turnState = 'BF_FOLLOWUP';
      this.anim.setArenaMode('MENU', this.phase, this.bossId);
      if (this.bfChainCount >= 4) {
        this.ui.setMenuSelection(2);
        this.dialogue.setImmediate(
          'system',
          'FOUR CONSECUTIVE BLACK FLASHES! <BLACK FLASH CHAIN: MAXIMUM> — You must DEFEND!'
        );
      } else {
        this.ui.setMenuSelection(0);
        this.dialogue.setImmediate(
          'system',
          `<BLACK FLASH CHAIN: ${this.bfChainCount}> Keep the pressure on! ATTACK AGAIN or DEFEND!`
        );
      }
    }

    _enterConvergenceFollowupMenu() {
      this.turnState = 'CONV_FOLLOWUP';
      this.anim.setArenaMode('MENU', this.phase, this.bossId);
      this.ui.setMenuSelection(0);
      this.dialogue.setImmediate(
        'system',
        '<CONVERGENCE CHAIN: 1> Choose ATTACK AGAIN (hit 2nd Convergence for PIERCING BLOOD!) or DEFEND!'
      );
    }

    _enterStarRageFollowupMenu() {
      this.turnState = 'STAR_FOLLOWUP';
      this.anim.setArenaMode('MENU', this.phase, this.bossId);
      if (this.srChainCount >= 4) {
        this.ui.setMenuSelection(2);
        this.dialogue.setImmediate(
          'system',
          'FOUR CONSECUTIVE STAR RAGES! <STAR RAGE CHAIN: MAXIMUM> — You must DEFEND!'
        );
      } else {
        this.ui.setMenuSelection(0);
        this.dialogue.setImmediate(
          'system',
          `<STAR RAGE CHAIN: ${this.srChainCount}> Keep the mass flowing! ATTACK AGAIN or DEFEND!`
        );
      }
    }

    chooseAttack() {
      if (this.turnState === 'PLAYER_MENU') {
        // Normal FIGHT
      } else if (this.turnState === 'BF_FOLLOWUP' && this.bfChainCount < 4) {
        // Follow-up ATTACK AGAIN (Black Flash)
      } else if (this.turnState === 'CONV_FOLLOWUP' && this.convChainCount === 1) {
        // Follow-up ATTACK AGAIN (Convergence -> Piercing Blood)
      } else if (this.turnState === 'STAR_FOLLOWUP' && this.srChainCount < 4) {
        // Follow-up ATTACK AGAIN (Star Rage)
      } else if (this.turnState === 'LIMITLESS_FOLLOWUP' && this.limChainCount < 4) {
        this.chooseLimitless();
        return;
      } else {
        return;
      }

      this.audio.playMenuSelect();
      this.turnState = 'QTE';
      this.dialogue.clear();
      this.anim.setArenaMode('QTE', this.phase, this.bossId);

      const char = this.getCharacter();
      const isM3Choso = this.missionId === 'mission3' && char === 'choso';
      const isM5Yuki = this.missionId === 'mission5' && char === 'yuki';
      const isC2M1Gojo =
        (this.missionId === 'mission6' || this.missionId === 'mission7' || this.missionId === 'mission8') &&
        char === 'gojo';
      const isGojo = this.missionId === 'mission_limitless' && char === 'gojo';
      this.qte.start(
        this.phase,
        (result) => {
          this._resolveQTE(result);
        },
        {
          chainCount: isM3Choso
            ? this.convChainCount
            : isM5Yuki
            ? this.srChainCount
            : this.bfChainCount,
          character: char,
          mode: isC2M1Gojo
            ? 'soulstrike'
            : isGojo
            ? 'gojo_fight'
            : isM3Choso
            ? 'convergence'
            : isM5Yuki
            ? 'starrage'
            : 'blackflash'
        }
      );
    }

    chooseLimitless() {
      if (
        this.missionId !== 'mission_limitless' &&
        this.missionId !== 'mission7' &&
        !(this.missionId === 'mission8' && this.c2m3LimitlessUnlocked)
      ) {
        return;
      }
      if (
        this.turnState !== 'PLAYER_MENU' &&
        !(this.turnState === 'LIMITLESS_FOLLOWUP' && this.limChainCount < 4)
      ) {
        return;
      }
      this.audio.playMenuSelect();
      this.turnState = 'QTE';
      this.dialogue.clear();
      this.anim.setArenaMode('QTE', this.phase, this.bossId);
      this.qte.start(
        this.phase,
        (result) => {
          this._resolveQTE(result);
        },
        {
          chainCount: this.limChainCount,
          character: 'gojo',
          mode:
            this.missionId === 'mission7' || this.missionId === 'mission8'
              ? 'limitless_c2m2'
              : 'limitless'
        }
      );
    }

    chooseRCT() {
      if (this.missionId !== 'mission_limitless') return;
      if (this.turnState !== 'PLAYER_MENU' || this.rctCooldown > 0) return;

      const pct = 0.2 + Math.random() * 0.4;
      const healAmt = Math.round(this.yujiMaxHp * pct);
      const prevHp = this.yujiHp;
      this.yujiHp = Math.min(this.yujiMaxHp, this.yujiHp + healAmt);
      const actualHeal = this.yujiHp - prevHp;

      this.rctCooldown = 3;
      this.rctUsed++;
      this.audio.playRCT();
      this.particles.spawnBurst(480, 320, 26, ['#4ade80', '#86efac', '#ffffff'], 60, 220, 0.55, 4);
      this.particles.spawnDamageText(480, 270, `+${actualHeal || healAmt} RCT!`, '#4ade80', 18);
      this.anim.setArenaMode('DIALOGUE', this.phase, this.bossId);

      this._transitionToBossTurn({
        speaker: 'gojo',
        text: `Reverse Cursed Technique! Recovered ${actualHeal} HP!`
      });
    }

    chooseInfinity() {
      if (this.missionId !== 'mission_limitless') return;
      if (this.infinityCharges <= 0 || this.infinityTimer > 0) return;
      if (
        this.turnState !== 'PLAYER_MENU' &&
        this.turnState !== 'LIMITLESS_FOLLOWUP' &&
        this.turnState !== 'DODGE'
      ) {
        return;
      }
      this.infinityCharges--;
      this.infinityTimer = 8.0;
      this.infinityActivations++;
      this.audio.playInfinityActivate();
      this.particles.spawnRing(480, 340, 220, '#38bdf8', 6, 0.5);
      this.particles.spawnDamageText(480, 280, 'INFINITY ACTIVATED (8s)!', '#38bdf8', 16);
      this.bulletHell.infinityActive = true;
    }

    _enterLimitlessFollowupMenu() {
      this.turnState = 'LIMITLESS_FOLLOWUP';
      this.anim.setArenaMode('MENU', this.phase, this.bossId);
      const techNames = ['LAPSE BLUE', 'REVERSAL RED', 'IMAGINARY PURPLE', 'HOLLOW PURPLE'];
      const curName = techNames[Math.min(3, this.limChainCount - 1)];
      if (this.limChainCount >= 4) {
        this.ui.setMenuSelection(2);
        this.dialogue.setImmediate(
          'system',
          'HOLLOW PURPLE UNLEASHED! <LIMITLESS CHAIN: MAXIMUM> — You must DEFEND!'
        );
      } else {
        this.ui.setMenuSelection(0);
        const nextName = techNames[this.limChainCount];
        this.dialogue.setImmediate(
          'system',
          `<${curName} LANDED!> Chain ATTACK AGAIN for ${nextName} or DEFEND!`
        );
      }
    }

    chooseDismantle() {
      if (this.missionId !== 'mission1') return;
      if (this.getCharacter() !== 'sukuna') return;
      if (this.dismantleCooldown > 0) return;

      if (this.turnState === 'DODGE' && this.bulletHell.active && this.bulletHell.isSoulAttack) {
        this._triggerDismantleAttack(true);
        return;
      }

      if (this.turnState === 'PLAYER_MENU') {
        this._triggerDismantleAttack(false);
      }
    }

    _triggerDismantleAttack(isCounter) {
      if (isCounter) {
        this.bulletHell.interruptWithDismantle();
      }
      this.turnState = 'PLAYER_ANIM';
      this.dialogue.clear();
      this.anim.setArenaMode('DIALOGUE', this.phase, this.bossId);
      this.dismantleCooldown = 2;
      this.bfChainCount = 0;

      const dmg = Math.round(this.qte.baseDamage * 3.5);
      this.mahitoHp = Math.max(0, this.mahitoHp - dmg);
      this.totalDamage += dmg;

      this.audio.playDismantle();

      if (this.mahitoHp <= 0) {
        this.turnState = 'VICTORY_ANIM';
        this.anim.playVictoryFinisher(
          () => {
            this.turnState = 'ENDED';
            this.audio.playMusic('victory');
            if (this.onBattleEnd) this.onBattleEnd('VICTORY', this.getSnapshot());
          },
          'sukuna',
          true
        );
        return;
      }

      this.anim.playDismantleAnimation(dmg, isCounter, () => {
        this.turnState = 'BOSS_DIALOGUE';
        if (isCounter) {
          this.dialogue.say(this.dialogue.getDismantleLines(true), () => {
            const ratio = this.mahitoHp / this.mahitoMaxHp;
            if (this.phase === 1 && ratio <= 0.6) {
              this._triggerPhaseTransition(2);
            } else if (this.phase < 3 && ratio <= 0.25) {
              this._triggerPhaseTransition(3);
            } else {
              this.turns++;
              this._enterPlayerMenu(true);
            }
          });
        } else {
          this.dialogue.say(this.dialogue.getDismantleLines(false), () => {
            this._transitionToBossTurn();
          });
        }
      });
    }

    chooseDefend() {
      if (
        this.turnState !== 'PLAYER_MENU' &&
        this.turnState !== 'BF_FOLLOWUP' &&
        this.turnState !== 'CONV_FOLLOWUP' &&
        this.turnState !== 'STAR_FOLLOWUP' &&
        this.turnState !== 'LIMITLESS_FOLLOWUP'
      ) {
        return;
      }
      this.defending = true;
      this.convChainCount = 0;
      this.srChainCount = 0;
      this.limChainCount = 0;
      this.audio.playDefendShield();
      this.anim.setArenaMode('DIALOGUE', this.phase, this.bossId);

      const char = this.getCharacter();
      const guardLine =
        char === 'gojo'
          ? { speaker: 'gojo', text: 'Reinforcing with cursed energy—bring it on, Sukuna!' }
          : char === 'yuki'
          ? { speaker: 'yuki', text: 'Virtual Mass guard. Hit me with everything you have.' }
          : char === 'choso'
          ? { speaker: 'choso', text: 'Flowing Red Scale. I will endure your speed.' }
          : char === 'sukuna'
          ? { speaker: 'sukuna', text: 'Hmph. Show me what your pathetic curses can do.' }
          : { speaker: 'yuji', text: "I'll reinforce my soul with cursed energy and guard this wave!" };

      this._transitionToBossTurn(guardLine);
    }

    _resolveQTE(result) {
      this.turnState = 'PLAYER_ANIM';
      this.anim.setArenaMode('DIALOGUE', this.phase, this.bossId);

      // CHAPTER 2 MISSION 3: MELANCHOLY BATTLE (GOJO VS SUKUNA PART 3)
      if (this.bossId === 'sukuna_final') {
        const dmg = Math.min(this.mahitoHp, result.damage);
        this.mahitoHp = Math.max(0, this.mahitoHp - dmg);
        this.totalDamage += dmg;

        let justUnlockedLimitless = false;
        if (!this.c2m3LimitlessUnlocked && this.mahitoHp > 0 && this.mahitoHp <= this.c2m3LimitlessUnlockHp) {
          this.c2m3LimitlessUnlocked = true;
          justUnlockedLimitless = true;
        }

        const isLim = result.grade === 'LAPSE_BLUE';
        if (isLim) {
          this.limChainCount = Math.min(4, this.limChainCount + 1);
          this.limitlessChains++;
          this.anim.playPlayerAttackAnimation(
            'LAPSE_BLUE',
            dmg,
            () => {
              if (this.mahitoHp <= 0 && !this.c2m3FakeVictoryTriggered) {
                this._startC2M3FakeVictorySequence();
                return;
              }
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say([this.dialogue.getC2M2LimitlessChainLine(this.limChainCount)], () => {
                this._enterLimitlessFollowupMenu();
              });
            },
            { character: 'gojo', chainLevel: this.limChainCount, noUnhealable: true }
          );
          return;
        }

        this.limChainCount = 0;
        const isSS = result.grade === 'SOUL_STRIKE';
        this.anim.playPlayerAttackAnimation(
          result.grade,
          dmg,
          () => {
            if (this.mahitoHp <= 0 && !this.c2m3FakeVictoryTriggered) {
              this._startC2M3FakeVictorySequence();
              return;
            }
            if (justUnlockedLimitless) {
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say([this.dialogue.getC2M3LimitlessUnlockNotice()], () => {
                this._transitionToBossTurn();
              });
            } else if (isSS) {
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say([this.dialogue.getC2M3SoulStrikeReaction(this.c2m3LimitlessUnlocked)], () => {
                this._transitionToBossTurn();
              });
            } else {
              this._transitionToBossTurn();
            }
          },
          { character: 'gojo', chainLevel: 1 }
        );
        return;
      }

      // CHAPTER 2 MISSION 2: GOJO VS SUKUNA & MAHORAGA (STAGGER AT 25% HP)
      if (this.bossId === 'sukuna_mahoraga') {
        const nextHp = Math.max(this.sukunaM2StaggerHp, this.mahitoHp - result.damage);
        const dmg = this.mahitoHp - nextHp;
        this.mahitoHp = nextHp;
        this.totalDamage += dmg;

        const isLim = result.grade === 'LAPSE_BLUE';
        if (isLim) {
          this.limChainCount = Math.min(4, this.limChainCount + 1);
          this.anim.playPlayerAttackAnimation(
            'LAPSE_BLUE',
            dmg,
            () => {
              if (this.mahitoHp <= this.sukunaM2StaggerHp && !this.c2m2VictoryTriggered) {
                this._startC2M2StaggerEnding();
                return;
              }
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say([this.dialogue.getC2M2LimitlessChainLine(this.limChainCount)], () => {
                this._enterLimitlessFollowupMenu();
              });
            },
            { character: 'gojo', chainLevel: this.limChainCount, noUnhealable: true }
          );
          return;
        }

        this.limChainCount = 0;
        const isSS = result.grade === 'SOUL_STRIKE';
        let reversed = false;
        if (isSS && !this.worldSlashUnlocked && this.adaptationSpins > 0) {
          reversed = true;
          this.adaptationSpins--;
          this.anim.mahoragaState.spins = this.adaptationSpins;
          this.anim.mahoragaState.targetWheelAngle -= Math.PI / 4;
          this.audio.playWheelReverse();
          this.anim.wheelSpinText = `ADAPTATION REVERSED! (${this.adaptationSpins} / 3 SPINS)`;
          this.anim.wheelSpinColor = '#38bdf8';
          this.anim.wheelSpinBannerTimer = 1.4;
          this.particles.spawnDamageText(615, 145, '-1 ADAPTATION SPIN!', '#38bdf8', 15);
        }

        this.anim.playPlayerAttackAnimation(
          result.grade,
          dmg,
          () => {
            if (this.mahitoHp <= this.sukunaM2StaggerHp && !this.c2m2VictoryTriggered) {
              this._startC2M2StaggerEnding();
              return;
            }
            if (isSS) {
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say([this.dialogue.getC2M2SoulStrikeReaction(reversed)], () => {
                this._transitionToBossTurn();
              });
            } else {
              this._transitionToBossTurn();
            }
          },
          { character: 'gojo', chainLevel: 1 }
        );
        return;
      }

      // CHAPTER 2 MISSION 1: GOJO VS SUKUNA (SOUL STRIKE & 50% STAGGER)
      if (this.bossId === 'sukuna_unsealed') {
        const nextHp = Math.max(this.sukunaStaggerHp, this.mahitoHp - result.damage);
        const dmg = this.mahitoHp - nextHp;
        this.mahitoHp = nextHp;
        this.totalDamage += dmg;

        const isSS = result.grade === 'SOUL_STRIKE';
        this.anim.playPlayerAttackAnimation(
          result.grade,
          dmg,
          () => {
            if (this.mahitoHp <= this.sukunaStaggerHp) {
              this._startC2M1StaggerEnding();
              return;
            }
            if (isSS) {
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say([this.dialogue.getC2M1SoulStrikeReaction()], () => {
                this._transitionToBossTurn();
              });
            } else {
              this._transitionToBossTurn();
            }
          },
          { character: 'gojo', chainLevel: 1 }
        );
        return;
      }

      // LIMITLESS RUSH: GOJO VS. SUKUNA (ENDLESS)
      if (this.bossId === 'sukuna_boss') {
        const dmg = result.damage;
        if (dmg > 0) {
          this.totalDamage += dmg;
          this.infinityDmgProgress += dmg;
          while (this.infinityDmgProgress >= 200) {
            this.infinityDmgProgress -= 200;
            this.infinityCharges++;
            this.particles.spawnDamageText(340, 290, '+1 INFINITY CHARGE!', '#38bdf8', 13);
          }
        }

        const isLim = result.grade === 'LAPSE_BLUE';
        if (isLim) {
          this.limChainCount = Math.min(4, this.limChainCount + 1);
          this.limitlessChains++;
          if (this.limChainCount === 3 || this.limChainCount === 4) {
            this.sukunaHealCap = Math.max(this.sukunaMinHp, this.sukunaHealCap - dmg);
          }
          this.mahitoHp = Math.max(this.sukunaMinHp, this.mahitoHp - dmg);
          this.anim.playPlayerAttackAnimation(
            'LAPSE_BLUE',
            dmg,
            () => {
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say([this.dialogue.getLimitlessChainLine(this.limChainCount)], () => {
                this._enterLimitlessFollowupMenu();
              });
            },
            { character: 'gojo', chainLevel: this.limChainCount }
          );
          return;
        }

        this.limChainCount = 0;
        this.mahitoHp = Math.max(this.sukunaMinHp, this.mahitoHp - dmg);
        this.anim.playPlayerAttackAnimation(
          result.grade,
          dmg,
          () => {
            this._transitionToBossTurn();
          },
          { character: 'gojo', chainLevel: 1 }
        );
        return;
      }

      // MISSION 3: CHOSO'S BLOOD MANIPULATION
      if (this.bossId === 'naoya') {
        const ratioBefore = this.mahitoHp / this.mahitoMaxHp;
        if (result.grade === 'CONVERGENCE' && ratioBefore <= 0.1) {
          this.convergences++;
          this.convChainCount = 0;
          this._triggerPlasmaWave();
          return;
        }

        const dmg = result.damage;
        const nextHp = Math.max(this.naoyaFloorHp, this.mahitoHp - dmg);
        const applied = this.mahitoHp - nextHp;
        this.mahitoHp = nextHp;
        this.totalDamage += applied;

        if (result.grade === 'CONVERGENCE') {
          this.convergences++;
          this.convChainCount++;

          if (this.convChainCount === 1) {
            this.anim.playPlayerAttackAnimation(
              'CONVERGENCE',
              applied,
              () => {
                this.turnState = 'BOSS_DIALOGUE';
                this.dialogue.say([this.dialogue.getConvergenceReaction(1)], () => {
                  this._enterConvergenceFollowupMenu();
                });
              },
              { character: 'choso', chainLevel: 1 }
            );
          } else {
            this.anim.playPlayerAttackAnimation(
              'CONVERGENCE',
              applied,
              () => {
                this._triggerPiercingBlood();
              },
              { character: 'choso', chainLevel: 2 }
            );
          }
          return;
        }

        this.convChainCount = 0;
        this.anim.playPlayerAttackAnimation(
          result.grade,
          applied,
          () => {
            this._transitionToBossTurn();
          },
          { character: 'choso', chainLevel: 1 }
        );
        return;
      }

      // MISSION 5: YUKI TSUKUMO'S STAR RAGE PUNCH
      if (this.bossId === 'kenjaku') {
        const dmg = result.damage;
        this.mahitoHp = Math.max(0, this.mahitoHp - dmg);
        this.totalDamage += dmg;

        const isSR = result.grade === 'STAR_RAGE';
        if (isSR) {
          this.starRages++;
          this.srChainCount = Math.min(4, this.srChainCount + 1);
        } else {
          this.srChainCount = 0;
        }

        if (this.mahitoHp <= 0) {
          this.turnState = 'VICTORY_ANIM';
          this.audio.playVictoryPunch();
          this.anim.playVictoryFinisher(
            () => {
              this.turnState = 'ENDED';
              this.audio.playMusic('victory');
              if (this.onBattleEnd) this.onBattleEnd('VICTORY_YUKI_M5', this.getSnapshot());
            },
            'yuki',
            false
          );
          return;
        }

        this.anim.playPlayerAttackAnimation(
          result.grade,
          dmg,
          () => {
            if (isSR) {
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say([this.dialogue.getStarRageChainLine(this.srChainCount)], () => {
                this._enterStarRageFollowupMenu();
              });
            } else {
              this._transitionToBossTurn();
            }
          },
          {
            character: 'yuki',
            chainLevel: isSR ? this.srChainCount : 1
          }
        );
        return;
      }

      // MISSIONS 1, 2, & 4: YUJI / SUKUNA (Black Flash)
      let dmg = result.damage;
      if (this.bossId === 'choso') {
        // Choso in Mission 4 can NEVER reach 0 HP and rapidly regenerates after stagger
        const nextHp = Math.max(this.chosoMinHp, this.mahitoHp - dmg);
        dmg = this.mahitoHp - nextHp;
        this.mahitoHp = nextHp;
        if (dmg > 0) {
          this.chosoRegenDelay = 0.55;
        }
      } else if (this.bossId === 'yuta') {
        const nextHp = Math.max(this.yutaMinHp, this.mahitoHp - dmg);
        dmg = this.mahitoHp - nextHp;
        this.mahitoHp = nextHp;
      } else {
        this.mahitoHp = Math.max(0, this.mahitoHp - dmg);
      }
      this.totalDamage += dmg;

      const isBF = result.grade === 'BLACK_FLASH';
      if (isBF) {
        this.blackFlashes++;
        this.bfChainCount = Math.min(4, this.bfChainCount + 1);
      } else {
        this.bfChainCount = 0;
      }

      const char = this.getCharacter();

      if (this.bossId === 'mahito' && this.mahitoHp <= 0) {
        this.turnState = 'VICTORY_ANIM';
        this.audio.playVictoryPunch();
        this.anim.playVictoryFinisher(
          () => {
            this.turnState = 'ENDED';
            this.audio.playMusic('victory');
            if (this.onBattleEnd) this.onBattleEnd('VICTORY', this.getSnapshot());
          },
          char,
          false
        );
        return;
      }

      this.anim.playPlayerAttackAnimation(
        result.grade,
        dmg,
        () => {
          this._afterPlayerAttack(result);
        },
        {
          character: char,
          chainLevel: isBF ? this.bfChainCount : 1
        }
      );
    }

    _triggerPiercingBlood() {
      this.turnState = 'PLAYER_ANIM';
      const pbRaw = 2400;
      const nextHp = Math.max(this.naoyaFloorHp, this.mahitoHp - pbRaw);
      const pbApplied = this.mahitoHp - nextHp;

      this.audio.playPiercingBlood();
      this.anim.playPiercingBloodAnimation(
        pbApplied,
        () => {
          this.mahitoHp = nextHp;
          this.totalDamage += pbApplied;
        },
        () => {
          this.convChainCount = 0;
          this.turnState = 'BOSS_DIALOGUE';
          this.dialogue.say([this.dialogue.getConvergenceReaction(2)], () => {
            this._transitionToBossTurn();
          });
        }
      );
    }

    _triggerPlasmaWave() {
      this.turnState = 'PLAYER_ANIM';
      const targetHp = 50;
      const waveDmg = Math.max(0, this.mahitoHp - targetHp);

      this.audio.playPlasmaWave();
      this.anim.playPlasmaWaveAnimation(
        waveDmg,
        () => {
          this.mahitoHp = targetHp;
          this.totalDamage += waveDmg;
        },
        () => {
          this._startM3YutaCutscene();
        }
      );
    }

    _startM3YutaCutscene() {
      this.bulletHell.active = false;
      this.bulletHell.bullets = [];
      this.bulletHell.telegraphs = [];
      this.bulletHell.emitters = [];
      this.convChainCount = 0;
      this.turnState = 'M3_YUTA_CUTSCENE';

      this.audio.stopMusic();
      this.audio.playShoveImpact();
      this.anim.setArenaMode('DIALOGUE', this.phase, 'naoya');
      this.anim.startM3YutaCutscene();

      setTimeout(() => {
        if (this.turnState === 'M3_YUTA_CUTSCENE') {
          this.audio.playMusic('yutaInterrupt');
        }
      }, 650);

      this.dialogue.say(this.dialogue.getM3YutaInterruptionLines(), () => {
        this.dialogue.clear();
        this.anim.fadeM3YutaCutsceneOut(() => {
          this.turnState = 'ENDED';
          this.audio.playMusic('victory');
          if (this.onBattleEnd) {
            this.onBattleEnd('VICTORY_CHOSO_M3', this.getSnapshot());
          }
        });
      });
    }

    _afterPlayerAttack(result) {
      const char = this.getCharacter();

      if (result.grade === 'BLACK_FLASH') {
        this.turnState = 'BOSS_DIALOGUE';
        const reaction =
          this.bossId === 'choso'
            ? this.dialogue.getChosoBossBlackFlashReaction(this.phase, this.bfChainCount)
            : this.bossId === 'yuta'
            ? this.dialogue.getYutaBlackFlashReaction(this.bfChainCount)
            : this.dialogue.getBlackFlashChainLine(char, this.bfChainCount);
        this.dialogue.say([reaction], () => {
          this._enterBlackFlashFollowupMenu();
        });
        return;
      }

      this._transitionToBossTurn();
    }

    _transitionToBossTurn(extraPrefixLine = null) {
      const char = this.getCharacter();
      const ratio = this.mahitoHp / this.mahitoMaxHp;

      if (this.bossId === 'sukuna_final') {
        this.phase = ratio <= 0.35 ? 3 : ratio <= 0.7 ? 2 : 1;
        this.turnState = 'BOSS_DIALOGUE';
        const lines = [];
        if (extraPrefixLine) lines.push(extraPrefixLine);
        lines.push(this.dialogue.getC2M3SukunaTaunt(this.c2m3LimitlessUnlocked));
        this.dialogue.say(lines, () => {
          this._startBulletHell();
        });
        return;
      }

      if (this.bossId === 'sukuna_mahoraga') {
        this.lastWasMahoraga = !this.lastWasMahoraga;
        if (this.lastWasMahoraga) {
          const mahoPool = ['MAHORAGA_WHEEL_BARRAGE', 'MAHORAGA_SWORD_SWEEP', 'MAHORAGA_ADAPTIVE_ORBS'];
          const pick = mahoPool[Math.floor(Math.random() * mahoPool.length)];
          this.turnState = 'BOSS_DIALOGUE';
          const lines = [];
          if (extraPrefixLine) lines.push(extraPrefixLine);
          lines.push(this.dialogue.getC2M2Taunt(true, this.worldSlashUnlocked));
          this.dialogue.say(lines, () => {
            this._startBulletHell(pick);
          });
          return;
        }
        this.shrineTurnCounter++;
        if (this.shrineTurnCounter % 4 === 3) {
          this._startShrineClashMinigame(extraPrefixLine);
          return;
        }
        this.turnState = 'BOSS_DIALOGUE';
        const lines = [];
        if (extraPrefixLine) lines.push(extraPrefixLine);
        lines.push(this.dialogue.getC2M2Taunt(false, this.worldSlashUnlocked));
        this.dialogue.say(lines, () => {
          this._startBulletHell();
        });
        return;
      }

      if (this.bossId === 'sukuna_unsealed') {
        this.shrineTurnCounter++;
        if (this.shrineTurnCounter % 3 === 2) {
          this._startShrineClashMinigame(extraPrefixLine);
          return;
        }
        this.turnState = 'BOSS_DIALOGUE';
        const lines = [];
        if (extraPrefixLine) lines.push(extraPrefixLine);
        lines.push(this.dialogue.getC2M1SukunaTaunt());

        this.dialogue.say(lines, () => {
          this._startBulletHell();
        });
        return;
      }

      if (this.bossId === 'sukuna_boss') {
        this.turnState = 'BOSS_DIALOGUE';
        const lines = [];
        if (extraPrefixLine) lines.push(extraPrefixLine);
        lines.push(this.dialogue.getSukunaRushTaunt());

        this.dialogue.say(lines, () => {
          this._startBulletHell();
        });
        return;
      }

      if (this.bossId === 'kenjaku') {
        if (this.phase < 4 && ratio > 0 && ratio < 0.05) {
          this._triggerPhaseTransition(4, extraPrefixLine);
          return;
        }
        if (this.phase === 1 && ratio <= 0.6) {
          this._triggerPhaseTransition(2, extraPrefixLine);
          return;
        }
        if (this.phase < 3 && ratio <= 0.25) {
          this._triggerPhaseTransition(3, extraPrefixLine);
          return;
        }

        this.turnState = 'BOSS_DIALOGUE';
        const lines = [];
        if (extraPrefixLine) lines.push(extraPrefixLine);
        lines.push(this.dialogue.getKenjakuPreAttackTaunt(this.phase));

        this.dialogue.say(lines, () => {
          this._startBulletHell();
        });
        return;
      }

      if (this.bossId === 'choso') {
        // Safety trigger if player survives until late Phase 3 without dropping to <= 20% HP
        if (this.phase === 3 && this.turns >= 8) {
          this.yujiHp = Math.min(this.yujiHp, 15);
          this._startM4MemorySequence();
          return;
        }
        if (this.phase === 1 && (ratio <= 0.6 || this.turns >= 3)) {
          this._triggerPhaseTransition(2, extraPrefixLine);
          return;
        }
        if (this.phase < 3 && (ratio <= 0.25 || this.turns >= 5)) {
          this._triggerPhaseTransition(3, extraPrefixLine);
          return;
        }

        this.turnState = 'BOSS_DIALOGUE';
        const lines = [];
        if (extraPrefixLine) lines.push(extraPrefixLine);
        lines.push(this.dialogue.getChosoBossPreAttackTaunt(this.phase));

        this.dialogue.say(lines, () => {
          this._startBulletHell();
        });
        return;
      }

      if (this.bossId === 'naoya') {
        if (this.phase === 1 && ratio <= 0.6) {
          this._triggerPhaseTransition(2, extraPrefixLine);
          return;
        }
        if (this.phase < 3 && ratio <= 0.25) {
          this._triggerPhaseTransition(3, extraPrefixLine);
          return;
        }

        this.turnState = 'BOSS_DIALOGUE';
        const lines = [];
        if (extraPrefixLine) lines.push(extraPrefixLine);
        lines.push(this.dialogue.getNaoyaPreAttackTaunt(this.phase));

        this.dialogue.say(lines, () => {
          this._startBulletHell();
        });
        return;
      }

      if (this.bossId === 'yuta') {
        if (this.phase === 3 && this.turns >= 8) {
          this._startYutaScriptedEnding();
          return;
        }
        if (this.phase === 1 && (ratio <= 0.6 || this.turns >= 3)) {
          this._triggerPhaseTransition(2, extraPrefixLine);
          return;
        }
        if (this.phase < 3 && (ratio <= 0.25 || this.turns >= 6)) {
          this._triggerPhaseTransition(3, extraPrefixLine);
          return;
        }

        this.turnState = 'BOSS_DIALOGUE';
        const lines = [];
        if (extraPrefixLine) lines.push(extraPrefixLine);
        lines.push(this.dialogue.getYutaPreAttackTaunt(this.phase));

        this.dialogue.say(lines, () => {
          this._startBulletHell();
        });
        return;
      }

      if (this.phase === 1 && ratio <= 0.6) {
        this._triggerPhaseTransition(2, extraPrefixLine);
        return;
      }
      if (this.phase < 3 && ratio <= 0.25) {
        this._triggerPhaseTransition(3, extraPrefixLine);
        return;
      }

      this.turnState = 'BOSS_DIALOGUE';
      const lines = [];
      if (extraPrefixLine) lines.push(extraPrefixLine);
      lines.push(this.dialogue.getPreAttackTaunt(this.phase, char));

      this.dialogue.say(lines, () => {
        this._startBulletHell();
      });
    }

    _triggerPhaseTransition(newPhase, extraPrefixLine = null) {
      this.phase = newPhase;
      this.turnState = 'PHASE_TRANSITION';

      if (this.bossId === 'kenjaku') {
        if (newPhase === 4) this.audio.playTrueUzumaki();
        else if (newPhase === 3) this.audio.playUzumaki();
        else this.audio.playGravityPulse();
        this.audio.playMusic(
          newPhase === 4 ? 'kenjaku4' : newPhase === 2 ? 'kenjaku2' : 'kenjaku3'
        );
        this.anim.playPhaseCutscene(
          newPhase,
          () => {
            const lines = [];
            if (extraPrefixLine) lines.push(extraPrefixLine);
            const phaseLines =
              newPhase === 4
                ? this.dialogue.getKenjakuPhase4Transition()
                : newPhase === 2
                ? this.dialogue.getKenjakuPhase2Transition()
                : this.dialogue.getKenjakuPhase3Transition();
            lines.push(...phaseLines);
            this.dialogue.say(lines, () => {
              this._startBulletHell();
            });
          },
          'kenjaku'
        );
        return;
      }

      if (this.bossId === 'choso') {
        if (newPhase === 3) this.audio.playPiercingBlood();
        else this.audio.playConvergence();
        this.audio.playMusic(newPhase === 2 ? 'choso2' : 'choso3');
        this.anim.playPhaseCutscene(
          newPhase,
          () => {
            const lines = [];
            if (extraPrefixLine) lines.push(extraPrefixLine);
            const phaseLines =
              newPhase === 2
                ? this.dialogue.getChosoPhase2Transition()
                : this.dialogue.getChosoPhase3Transition();
            lines.push(...phaseLines);
            this.dialogue.say(lines, () => {
              this._startBulletHell();
            });
          },
          'choso'
        );
        return;
      }

      if (this.bossId === 'naoya') {
        this.audio.playNaoyaDash();
        this.audio.playMusic(newPhase === 2 ? 'naoya2' : 'naoya3');
        this.anim.playPhaseCutscene(
          newPhase,
          () => {
            const lines = [];
            if (extraPrefixLine) lines.push(extraPrefixLine);
            const phaseLines =
              newPhase === 2
                ? this.dialogue.getNaoyaPhase2Transition()
                : this.dialogue.getNaoyaPhase3Transition();
            lines.push(...phaseLines);
            this.dialogue.say(lines, () => {
              this._startBulletHell();
            });
          },
          'naoya'
        );
        return;
      }

      if (this.bossId === 'yuta') {
        if (newPhase === 2) {
          this.audio.playRikaRoar();
          this.audio.playMusic('yuta2');
        } else {
          this.audio.playKatanaSlash();
          this.audio.playMusic('yuta3');
        }

        this.anim.playPhaseCutscene(
          newPhase,
          () => {
            const lines = [];
            if (extraPrefixLine) lines.push(extraPrefixLine);
            const phaseLines =
              newPhase === 2
                ? this.dialogue.getYutaPhase2Transition()
                : this.dialogue.getYutaPhase3Transition();
            lines.push(...phaseLines);
            this.dialogue.say(lines, () => {
              this._startBulletHell();
            });
          },
          'yuta'
        );
        return;
      }

      if (newPhase === 2) {
        this.audio.playPhaseTransform();
        this.audio.playMusic('phase2');
      } else {
        this.audio.playDomainExpansion();
        this.audio.playMusic('phase3');
      }

      this.anim.playPhaseCutscene(
        newPhase,
        () => {
          const char = this.getCharacter();
          const lines = [];
          if (extraPrefixLine) lines.push(extraPrefixLine);
          const phaseLines =
            newPhase === 2
              ? this.dialogue.getPhase2Transition(char)
              : this.dialogue.getPhase3Transition(char);
          lines.push(...phaseLines);
          this.dialogue.say(lines, () => {
            this._startBulletHell();
          });
        },
        'mahito'
      );
    }

    _startBulletHell(forcePattern = null) {
      this.turnState = 'DODGE';
      this.dialogue.clear();
      this.anim.setArenaMode('DODGE', this.phase, this.bossId);
      this.anim.mahitoExpr = 'attack';
      this.anim.mahitoExprTimer = 1.5;

      const targetBox = this.anim.targetArena;
      this.bulletHell.start(
        targetBox,
        this.phase,
        this.mahitoHp / this.mahitoMaxHp,
        this.defending,
        {
          onPlayerDamaged: (dmg) => {
            if (this.bossId === 'choso') {
              if (this.yujiHp - dmg <= 20) {
                this.yujiHp = Math.max(1, this.yujiHp - dmg);
                this._startM4MemorySequence();
                return;
              }
              this.yujiHp -= dmg;
              return;
            }

            this.yujiHp = Math.max(0, this.yujiHp - dmg);
            if (this.yujiHp <= 0) {
              if (this.bossId === 'yuta') {
                this._startYutaScriptedEnding();
              } else {
                this.bulletHell.active = false;
                this.turnState = 'ENDED';
                this.audio.playMusic('gameover');
                if (this.onBattleEnd) this.onBattleEnd('GAME_OVER', this.getSnapshot());
              }
            }
          },
          onInstantTransfiguration: (sx, sy) => {
            this.transfigured = true;
            this.yujiHp = 0;
            this.turnState = 'TRANSFIGURATION_DEFEAT';
            this.audio.stopMusic();
            this.audio.playTransfigurationKill();
            this.anim.playTransfigurationDefeat(sx, sy, () => {
              this.turnState = 'ENDED';
              this.audio.playMusic('gameover');
              if (this.onBattleEnd) this.onBattleEnd('GAME_OVER', this.getSnapshot());
            });
          },
          onPatternEnd: () => {
            if (this.yujiHp > 0 && this.turnState === 'DODGE') {
              if (
                this.bossId === 'sukuna_mahoraga' &&
                this.bulletHell.patternName.startsWith('MAHORAGA_') &&
                !this.worldSlashUnlocked &&
                this.adaptationSpins < 3 &&
                Math.random() < 0.34
              ) {
                this.adaptationSpins++;
                this.anim.mahoragaState.spins = this.adaptationSpins;
                this.anim.mahoragaState.targetWheelAngle += Math.PI / 4;
                this.audio.playWheelSpin(this.adaptationSpins);
                this.particles.spawnRing(615, 174, 160, '#facc15', 5, 0.45);
                if (this.adaptationSpins >= 3) {
                  this._startC2M2AdaptCompleteCutscene();
                  return;
                }
                this.anim.wheelSpinText = `MAHORAGA ADAPTATION: SPIN ${this.adaptationSpins} / 3`;
                this.anim.wheelSpinColor = '#facc15';
                this.anim.wheelSpinBannerTimer = 1.5;
                this.turnState = 'BOSS_DIALOGUE';
                this.anim.setArenaMode('DIALOGUE', this.phase, 'sukuna_mahoraga');
                this.dialogue.say([this.dialogue.getC2M2SpinLine(this.adaptationSpins)], () => {
                  this.turns++;
                  this._enterPlayerMenu(true);
                });
                return;
              }
              this.turns++;
              this._enterPlayerMenu(true);
            }
          }
        },
        {
          character: this.getCharacter(),
          bossId: this.bossId,
          dismantleCooldown: this.dismantleCooldown,
          infinityActive:
            this.bossId === 'sukuna_unsealed' ||
            this.bossId === 'sukuna_mahoraga' ||
            this.bossId === 'sukuna_final'
              ? true
              : this.infinityTimer > 0,
          survivalTime: this.survivalTime,
          worldSlashUnlocked: this.worldSlashUnlocked,
          forcePattern
        }
      );
    }

    triggerHiddenBeamAttack() {
      if (this.anim.kamehamehaAnim) return false;
      const allowed =
        this.turnState === 'PLAYER_MENU' ||
        this.turnState === 'BF_FOLLOWUP' ||
        this.turnState === 'CONV_FOLLOWUP' ||
        this.turnState === 'STAR_FOLLOWUP' ||
        this.turnState === 'LIMITLESS_FOLLOWUP' ||
        this.turnState === 'QTE' ||
        this.turnState === 'DODGE' ||
        this.turnState === 'BOSS_DIALOGUE';
      if (!allowed) return false;

      this.qte.active = false;
      if (this.bulletHell.active) {
        this.bulletHell.interruptWithDismantle();
      }
      this.dialogue.clear();
      this.bfChainCount = 0;
      this.convChainCount = 0;
      this.srChainCount = 0;
      this.limChainCount = 0;

      this.turnState = 'PLAYER_ANIM';
      this.anim.setArenaMode('DIALOGUE', this.phase, this.bossId);
      this.audio.playKamehamehaCharge();

      const char = this.getCharacter();
      let unlockedLimitlessNow = false;

      this.anim.playKamehamehaAnimation(
        2000,
        char,
        () => {
          this.audio.playKamehamehaFire();
          const raw = 2000;
          let nextHp;
          if (this.bossId === 'yuta') {
            nextHp = Math.max(this.yutaMinHp, this.mahitoHp - raw);
          } else if (this.bossId === 'naoya') {
            nextHp = Math.max(this.naoyaFloorHp, this.mahitoHp - raw);
          } else if (this.bossId === 'choso') {
            nextHp = Math.max(this.chosoMinHp, this.mahitoHp - raw);
            if (nextHp < this.mahitoHp) {
              this.chosoRegenDelay = 0.55;
            }
          } else if (this.bossId === 'sukuna_boss') {
            nextHp = Math.max(this.sukunaMinHp, this.mahitoHp - raw);
          } else if (this.bossId === 'sukuna_unsealed') {
            nextHp = Math.max(this.sukunaStaggerHp, this.mahitoHp - raw);
          } else if (this.bossId === 'sukuna_mahoraga') {
            nextHp = Math.max(this.sukunaM2StaggerHp, this.mahitoHp - raw);
          } else {
            nextHp = Math.max(0, this.mahitoHp - raw);
          }

          this.mahitoHp = nextHp;

          if (
            this.bossId === 'sukuna_final' &&
            !this.c2m3LimitlessUnlocked &&
            this.mahitoHp > 0 &&
            this.mahitoHp <= this.c2m3LimitlessUnlockHp
          ) {
            this.c2m3LimitlessUnlocked = true;
            unlockedLimitlessNow = true;
          }
        },
        () => {
          if (this.bossId === 'mahito' && this.mahitoHp <= 0) {
            this.turnState = 'ENDED';
            this.audio.playMusic('victory');
            if (this.onBattleEnd) this.onBattleEnd('VICTORY', this.getSnapshot());
            return;
          }
          if (this.bossId === 'kenjaku' && this.mahitoHp <= 0) {
            this.turnState = 'ENDED';
            this.audio.playMusic('victory');
            if (this.onBattleEnd) this.onBattleEnd('VICTORY_YUKI_M5', this.getSnapshot());
            return;
          }
          if (this.bossId === 'sukuna_unsealed' && this.mahitoHp <= this.sukunaStaggerHp) {
            this._startC2M1StaggerEnding();
            return;
          }
          if (
            this.bossId === 'sukuna_mahoraga' &&
            this.mahitoHp <= this.sukunaM2StaggerHp &&
            !this.c2m2VictoryTriggered
          ) {
            this._startC2M2StaggerEnding();
            return;
          }
          if (
            this.bossId === 'sukuna_final' &&
            this.mahitoHp <= 0 &&
            !this.c2m3FakeVictoryTriggered
          ) {
            this._startC2M3FakeVictorySequence();
            return;
          }
          if (unlockedLimitlessNow) {
            this.turnState = 'BOSS_DIALOGUE';
            this.dialogue.say([this.dialogue.getC2M3LimitlessUnlockNotice()], () => {
              this._transitionToBossTurn();
            });
            return;
          }
          this._transitionToBossTurn();
        }
      );
      return true;
    }

    _startC2M3IntroCutscene() {
      this.turnState = 'C2M3_INTRO';
      this.audio.playMusic('melancholy');
      this.anim.c2m3Intro = { stage: 'REALIZATION', timer: 0 };

      this.dialogue.say(this.dialogue.getC2M3IntroLines(), () => {
        if (this.turnState !== 'C2M3_INTRO') return;
        this.anim.c2m3Intro = null;
        this._enterPlayerMenu(false);
      });
    }

    _startC2M3FakeVictorySequence() {
      if (this.c2m3FakeVictoryTriggered) return;
      this.c2m3FakeVictoryTriggered = true;
      this.bulletHell.active = false;
      this.turnState = 'C2M3_FAKE_VICTORY';
      this.audio.stopMusic();
      this.audio.playLimitlessTechnique(4);
      this.particles.triggerShake(28, 1.45);
      this.particles.spawnLimitlessEffect(490, 215, 4);
      this.anim.setArenaMode('DIALOGUE', this.phase, 'sukuna_final');
      this.dialogue.clear();

      this.anim.c2m3FakePurple = {
        timer: 2.2,
        duration: 2.2,
        fadeAlpha: 0,
        onDone: () => {
          this.turnState = 'ENDED_FAKE';
          this.audio.playMusic('victory');
          if (this.onBattleEnd) {
            this.onBattleEnd('VICTORY_C2M3_FAKE', this.getSnapshot());
          }
        }
      };
    }

    startC2M3Twist() {
      if (this.c2m3TwistTriggered) return;
      this.c2m3TwistTriggered = true;
      this.bulletHell.active = false;
      this.turnState = 'C2M3_TWIST';
      this.audio.stopMusic();
      this.dialogue.clear();
      this.anim.c2m3FakePurple = null;
      this.anim.setArenaMode('DIALOGUE', this.phase, 'sukuna_final');
      this.anim.c2m3Twist = {
        stage: 'SURVIVE',
        timer: 0,
        duration: 1.5,
        fadeAlpha: 0,
        onDone: null
      };

      this.dialogue.say(this.dialogue.getC2M3TwistSurviveLines(), () => {
        if (this.turnState !== 'C2M3_TWIST') return;
        this.dialogue.clear();
        this.anim.c2m3Twist.stage = 'SLASH';
        this.anim.c2m3Twist.timer = 1.65;
        this.anim.c2m3Twist.duration = 1.65;
        this.anim.hitStopTimer = 0.28;
        this.audio.playUltimateWorldSlash();
        this.particles.spawnUltimateWorldSlashFX();

        this.anim.c2m3Twist.onDone = () => {
          this.yujiHp = 0;
          this.particles.spawnDamageText(275, 220, '-9999 WORLD CUTTING SLASH!', '#ff1e3c', 18);
          this.dialogue.say(this.dialogue.getC2M3DeathLines(), () => {
            if (this.turnState !== 'C2M3_TWIST') return;
            this.dialogue.clear();
            this.anim.c2m3Twist.stage = 'FADE';
            this.anim.c2m3Twist.timer = 1.6;
            this.anim.c2m3Twist.duration = 1.6;
            this.anim.c2m3Twist.onDone = () => {
              this.turnState = 'ENDED';
              this.audio.playMusic('melancholy');
              if (this.onBattleEnd) {
                this.onBattleEnd('VICTORY_C2M3_REAL', this.getSnapshot());
              }
            };
          });
        };
      });
    }

    _startC2M2IntroCutscene() {
      this.turnState = 'C2M2_INTRO';
      this.audio.playMusic('limitless');
      this.anim.c2m2Intro = { stage: 'RECOVER', mahoragaAlpha: 0 };

      this.dialogue.say(this.dialogue.getC2M2RecoverLines(), () => {
        if (this.turnState !== 'C2M2_INTRO') return;
        this.anim.c2m2Intro.stage = 'SUMMON';
        this.audio.playMahoragaSummon();
        this.particles.triggerShake(18, 0.85);
        this.particles.spawnRing(650, 224, 240, '#facc15', 7, 0.6);
        this.dialogue.say(this.dialogue.getC2M2SummonLines(), () => {
          this.anim.c2m2Intro = null;
          this._enterPlayerMenu(false);
        });
      });
    }

    _startC2M2AdaptCompleteCutscene() {
      this.turnState = 'C2M2_ADAPT';
      this.anim.setArenaMode('DIALOGUE', this.phase, 'sukuna_mahoraga');
      this.anim.mahoragaState.adapted = true;
      this.audio.playAdaptationComplete();
      this.audio.playWorldCuttingSlash();
      this.particles.triggerShake(20, 0.7);
      this.anim.c2m2AdaptCutscene = { stage: 'DEMO' };

      const demoDmg = Math.min(12, Math.max(0, this.yujiHp - 1));
      if (demoDmg > 0) {
        this.yujiHp -= demoDmg;
        this.particles.spawnDamageText(250, 175, `-${demoDmg} WORLD SLASH (DEMO)`, '#ffffff', 16);
      }

      this.dialogue.say(this.dialogue.getC2M2AdaptDemoLines(), () => {
        this.anim.c2m2AdaptCutscene.stage = 'LEARN';
        this.dialogue.say(this.dialogue.getC2M2SukunaLearnLines(), () => {
          this.worldSlashUnlocked = true;
          this.anim.c2m2AdaptCutscene = null;
          this.turns++;
          this._enterPlayerMenu(true);
        });
      });
    }

    _startC2M2StaggerEnding() {
      if (this.c2m2VictoryTriggered) return;
      this.c2m2VictoryTriggered = true;
      this.bulletHell.active = false;
      this.turnState = 'C2M2_STAGGER';
      this.audio.stopMusic();
      this.audio.playSoulStrike();
      this.particles.spawnSoulStrikeExplosion(415, 218);
      this.anim.setArenaMode('DIALOGUE', this.phase, 'sukuna_mahoraga');
      this.anim.c2m2Stagger = { stage: 'DIALOGUE', fadeAlpha: 0, timer: 1.4, duration: 1.4, onDone: null };

      this.dialogue.say(this.dialogue.getC2M2StaggerLines(), () => {
        this.dialogue.clear();
        this.anim.c2m2Stagger.stage = 'FADE';
        this.anim.c2m2Stagger.timer = 1.4;
        this.anim.c2m2Stagger.duration = 1.4;
        this.anim.c2m2Stagger.onDone = () => {
          this.turnState = 'ENDED';
          this.audio.playMusic('victory');
          if (this.onBattleEnd) {
            this.onBattleEnd('VICTORY_C2M2', this.getSnapshot());
          }
        };
      });
    }

    _startC2M1IntroCutscene() {
      this.turnState = 'C2M1_INTRO';
      this.audio.stopMusic();
      this.audio.playUnsealFlash();
      this.particles.spawnRing(310, 240, 220, '#38bdf8', 6, 0.5);
      this.anim.c2m1Intro = { stage: 'UNSEAL', timer: 0, kenjakuAlpha: 1 };

      this.dialogue.say(this.dialogue.getC2M1UnsealLine(), () => {
        if (this.turnState !== 'C2M1_INTRO') return;
        this.anim.c2m1Intro.stage = 'RED_FIRE';
        this.audio.playLimitlessTechnique(2);
        this.particles.beams.push({ x1: 345, y1: 234, x2: 675, y2: 220, width: 28, life: 0.75, maxLife: 0.75 });
        this.particles.spawnLimitlessEffect(680, 220, 2);

        setTimeout(() => {
          if (this.turnState !== 'C2M1_INTRO') return;
          this.anim.c2m1Intro.stage = 'KENJAKU_TOP';
          this.dialogue.say(this.dialogue.getC2M1KenjakuReappearLine(), () => {
            if (this.turnState !== 'C2M1_INTRO') return;
            this.anim.c2m1Intro.stage = 'SUKUNA_ARRIVES';
            this.audio.playPhaseTransform();
            this.audio.playMusic('limitless');
            this.dialogue.say(this.dialogue.getC2M1SukunaArriveLines(), () => {
              this.anim.c2m1Intro = null;
              this._enterPlayerMenu(false);
            });
          });
        }, 1000);
      });
    }

    _startShrineClashMinigame(extraPrefixLine = null) {
      this.turnState = 'BOSS_DIALOGUE';
      this.audio.playDomainExpansion();
      const lines = [];
      if (extraPrefixLine) lines.push(extraPrefixLine);
      lines.push(...this.dialogue.getC2M1ShrineWarning());
      this.dialogue.say(lines, () => {
        this.dialogue.clear();
        this.turnState = 'SHRINE_CLASH';
        this.anim.shrineClash = {
          count: 0,
          target: 30,
          timer: 4.0,
          maxTimer: 4.0,
          result: null
        };
        this.shrineResolveTimer = 0;
      });
    }

    registerShrineMash() {
      if (this.turnState !== 'SHRINE_CLASH' || !this.anim.shrineClash || this.anim.shrineClash.result) {
        return;
      }
      this.anim.shrineClash.count++;
      this.audio.playQTETick();
      if (this.anim.shrineClash.count >= this.anim.shrineClash.target) {
        this.anim.shrineClash.result = 'SUCCESS';
        this.shrineResolveTimer = 0.85;
        this.audio.playShrineClashWin();
        this.particles.spawnSoulStrikeExplosion(480, 340);
      }
    }

    _startC2M1StaggerEnding() {
      this.bulletHell.active = false;
      this.turnState = 'C2M1_STAGGER';
      this.audio.stopMusic();
      this.audio.playSoulStrike();
      this.anim.setArenaMode('DIALOGUE', this.phase, 'sukuna_unsealed');
      this.anim.c2m1Stagger = { stage: 'DIALOGUE', fadeAlpha: 0, timer: 1.4, duration: 1.4, onDone: null };

      this.dialogue.say(this.dialogue.getC2M1StaggerLines(), () => {
        this.dialogue.clear();
        this.anim.c2m1Stagger.stage = 'FADE';
        this.anim.c2m1Stagger.timer = 1.4;
        this.anim.c2m1Stagger.duration = 1.4;
        this.anim.c2m1Stagger.onDone = () => {
          this.turnState = 'ENDED';
          this.audio.playMusic('victory');
          if (this.onBattleEnd) {
            this.onBattleEnd('VICTORY_C2M1', this.getSnapshot());
          }
        };
      });
    }

    _startM4MemorySequence() {
      this.bulletHell.active = false;
      this.bulletHell.bullets = [];
      this.bulletHell.telegraphs = [];
      this.bulletHell.emitters = [];
      this.bfChainCount = 0;
      this.turnState = 'M4_MEMORY';

      this.audio.stopMusic();
      this.anim.setArenaMode('DIALOGUE', this.phase, 'choso');
      this.anim.startM4MemoryStage();

      setTimeout(() => {
        if (this.turnState === 'M4_MEMORY') {
          this.audio.playMusic('m4Memory');
        }
      }, 450);

      this.dialogue.say(this.dialogue.getM4MemoryLines(), () => {
        this._startM4RefusalSequence();
      });
    }

    _startM4RefusalSequence() {
      this.turnState = 'M4_REFUSAL';
      this.anim.setM4RefusalStage(false);

      this.dialogue.say(this.dialogue.getM4RefusalLines(), () => {
        this.dialogue.clear();
        this.anim.setM4RefusalStage(true);
        setTimeout(() => {
          this.anim.fadeM4StoryOut(() => {
            this.turnState = 'ENDED';
            this.audio.playMusic('victory');
            if (this.onBattleEnd) {
              this.onBattleEnd('VICTORY_YUJI_M4', this.getSnapshot());
            }
          });
        }, 700);
      });
    }

    _startYutaScriptedEnding() {
      this.bulletHell.active = false;
      this.bulletHell.bullets = [];
      this.bulletHell.telegraphs = [];
      this.bulletHell.emitters = [];
      this.yujiHp = 0;
      this.bfChainCount = 0;
      this.turnState = 'YUTA_ENDING';
      this.anim.setArenaMode('DIALOGUE', this.phase, 'yuta');
      this.anim.startYutaEnding();
      this.audio.playMusic('yutaEnding');

      this.dialogue.say(this.dialogue.getYutaScriptedEndingLines(), () => {
        this.dialogue.clear();
        this.audio.playKatanaSlash();
        this.anim.playYutaEndingFinisher(() => {
          this.turnState = 'ENDED';
          this.audio.playMusic('victory');
          if (this.onBattleEnd) {
            this.onBattleEnd('VICTORY_YUTA_SCRIPTED', this.getSnapshot());
          }
        });
      });
    }

    _updateChosoRegen(dt) {
      if (this.bossId !== 'choso') return;
      if (
        this.turnState === 'M4_FLASHBACK' ||
        this.turnState === 'M4_MEMORY' ||
        this.turnState === 'M4_REFUSAL' ||
        this.turnState === 'ENDED'
      ) {
        return;
      }

      if (this.chosoRegenDelay > 0) {
        this.chosoRegenDelay = Math.max(0, this.chosoRegenDelay - dt);
        return;
      }

      const phaseCap =
        this.phase === 1
          ? Math.round(this.mahitoMaxHp * 0.92)
          : this.phase === 2
          ? Math.round(this.mahitoMaxHp * 0.58)
          : Math.round(this.mahitoMaxHp * 0.34);

      if (this.mahitoHp < phaseCap) {
        const prev = this.mahitoHp;
        this.mahitoHp = Math.min(phaseCap, Math.round(this.mahitoHp + 220 * dt));
        this.anim.chosoRegenVisual = 0.2;
        this.chosoRegenTickFx -= dt;
        if (this.chosoRegenTickFx <= 0 && this.mahitoHp > prev) {
          this.chosoRegenTickFx = 0.45;
          this.particles.spawnBurst(480, 215, 8, ['#ef4444', '#86efac'], 30, 90, 0.35, 3);
          this.particles.spawnDamageText(480, 155, '+REGEN', '#4ade80', 12);
        }
      }
    }

    _updateSukunaRegen(dt) {
      if (this.bossId !== 'sukuna_boss' || this.turnState === 'ENDED') return;
      if (this.mahitoHp < this.sukunaHealCap) {
        const prev = this.mahitoHp;
        this.mahitoHp = Math.min(this.sukunaHealCap, Math.round(this.mahitoHp + 160 * dt));
        this.anim.chosoRegenVisual = 0.2;
        this.sukunaRegenTickFx -= dt;
        if (this.sukunaRegenTickFx <= 0 && this.mahitoHp > prev) {
          this.sukunaRegenTickFx = 0.55;
          this.particles.spawnBurst(480, 215, 8, ['#ff1e3c', '#86efac'], 30, 90, 0.35, 3);
          this.particles.spawnDamageText(480, 155, '+RCT', '#4ade80', 12);
        }
      }
    }

    update(dt, keys) {
      if (this.turnState === 'ENDED' || this.turnState === 'ENDED_FAKE') return;

      if (this.bossId === 'sukuna_boss') {
        this.survivalTime += dt;
        this._updateSukunaRegen(dt);
      }

      this._updateChosoRegen(dt);
      this.dialogue.update(dt);
      this.qte.update(dt);

      if (this.turnState === 'SHRINE_CLASH' && this.anim.shrineClash) {
        if (this.anim.shrineClash.result) {
          this.shrineResolveTimer -= dt;
          if (this.shrineResolveTimer <= 0) {
            const res = this.anim.shrineClash.result;
            this.anim.shrineClash = null;
            if (res === 'SUCCESS') {
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say(this.dialogue.getC2M1ShrineClashSuccess(), () => {
                this.turns++;
                this._enterPlayerMenu(true);
              });
            } else {
              this.turnState = 'BOSS_DIALOGUE';
              this.dialogue.say(this.dialogue.getC2M1ShrineClashFail(), () => {
                this._startBulletHell('SUKUNA_SHRINE_PUNISH');
              });
            }
          }
        } else {
          this.anim.shrineClash.timer -= dt;
          if (this.anim.shrineClash.timer <= 0) {
            this.anim.shrineClash.timer = 0;
            this.anim.shrineClash.result = 'FAIL';
            this.shrineResolveTimer = 0.75;
            this.audio.playWorldCuttingSlash();
          }
        }
      }

      if (this.turnState === 'DODGE') {
        if (this.infinityTimer > 0) {
          this.infinityTimer = Math.max(0, this.infinityTimer - dt);
        }
        this.bulletHell.infinityActive =
          this.bossId === 'sukuna_unsealed' ||
          this.bossId === 'sukuna_mahoraga' ||
          this.bossId === 'sukuna_final'
            ? true
            : this.infinityTimer > 0;
        this.bulletHell.survivalTime = this.survivalTime;
        this.bulletHell.dismantleCooldown = this.dismantleCooldown;
        this.bulletHell.character = this.getCharacter();
        this.bulletHell.bossId = this.bossId;
        this.bulletHell.update(dt, keys, this.anim.arena);
      }
    }
  }

  global.Game = global.Game || {};
  global.Game.BattleManager = BattleManager;
})(window);
