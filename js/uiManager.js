(function (global) {
  'use strict';

  class UIManager {
    constructor(audio) {
      this.audio = audio;

      this.overlayTitle = document.getElementById('overlay-title');
      this.overlayGameOver = document.getElementById('overlay-gameover');
      this.overlayVictory = document.getElementById('overlay-victory');

      this.btnStart = document.getElementById('btn-start');
      this.btnRetry = document.getElementById('btn-retry');
      this.btnRestart = document.getElementById('btn-restart');

      this.btnAttack = document.getElementById('btn-attack');
      this.btnAttackLabel = document.getElementById('btn-attack-label');
      this.btnDismantle = document.getElementById('btn-dismantle');
      this.btnDismantleLabel = document.getElementById('btn-dismantle-label');
      this.btnLimitless = document.getElementById('btn-limitless');
      this.btnLimitlessLabel = document.getElementById('btn-limitless-label');
      this.btnRCT = document.getElementById('btn-rct');
      this.btnRCTLabel = document.getElementById('btn-rct-label');
      this.btnInfinity = document.getElementById('btn-infinity');
      this.btnInfinityLabel = document.getElementById('btn-infinity-label');
      this.btnDefend = document.getElementById('btn-defend');
      this.btnMute = document.getElementById('btn-mute');
      this.volumeSlider = document.getElementById('volume-slider');

      this.btnSecretMenu = document.getElementById('btn-secret-menu');
      this.btnTitleSecret = document.getElementById('btn-title-secret');
      this.btnMissionsTop = document.getElementById('btn-missions-top');
      this.btnOpenMissions = document.getElementById('btn-open-missions');
      this.overlayMissions = document.getElementById('overlay-missions');
      this.tabChapter1 = document.getElementById('tab-chapter-1');
      this.tabChapter2 = document.getElementById('tab-chapter-2');
      this.tabLimitless = document.getElementById('tab-limitless');
      this.missionList = document.getElementById('mission-list');
      this.btnStartMission = document.getElementById('btn-start-mission');
      this.btnMissionsBack = document.getElementById('btn-missions-back');

      this.overlaySecret = document.getElementById('overlay-secret');
      this.cardCharYuji = document.getElementById('card-char-yuji');
      this.cardCharSukuna = document.getElementById('card-char-sukuna');
      this.btnSecretConfirm = document.getElementById('btn-secret-confirm');

      this.headerMatchup = document.getElementById('header-matchup');
      this.titleMatchupSub = document.getElementById('title-matchup-sub');
      this.hudPlayerName = document.getElementById('hud-player-name');
      this.hudControls = document.getElementById('hud-controls');
      this.hudSukunaBadge = document.getElementById('hud-sukuna-badge');
      this.hudChosoBadge = document.getElementById('hud-choso-badge');
      this.hudYukiBadge = document.getElementById('hud-yuki-badge');
      this.hudGojoWarning = document.getElementById('hud-gojo-warning');
      this.hudGojoInfinityBadge = document.getElementById('hud-gojo-infinity-badge');
      this.hudInfinityWrap = document.getElementById('hud-infinity-wrap');
      this.hudInfFill = document.getElementById('hud-inf-fill');
      this.hudInfText = document.getElementById('hud-inf-text');
      this.hudChainBadge = document.getElementById('hud-chain-badge');

      this.hpFill = document.getElementById('hud-hp-fill');
      this.hpText = document.getElementById('hud-hp-text');
      this.guardBadge = document.getElementById('hud-guard-badge');
      this.controlsHint = document.getElementById('controls-hint');

      this.gameoverQuote = document.getElementById('gameover-quote');
      this.gameoverStats = document.getElementById('gameover-stats');
      this.victoryEyebrow = document.getElementById('victory-eyebrow');
      this.victoryTitle = document.getElementById('victory-title');
      this.victoryQuote = document.getElementById('victory-quote');
      this.victoryProgression = document.getElementById('victory-progression');
      this.victoryStats = document.getElementById('victory-stats');
      this.btnVictoryContinue = document.getElementById('btn-victory-continue');

      this.selectedMenuIndex = 0; // 0 = FIGHT, 1 = DISMANTLE (if visible), 2 = DEFEND
      this.fakeVictoryLocked = false;
    }

    bindHandlers(handlers) {
      this.btnStart.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onStart();
      });

      this.btnRetry.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onRetry();
      });

      this.btnRestart.addEventListener('click', (e) => {
        if (this.fakeVictoryLocked) return;
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onRestart();
      });

      this.btnAttack.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        handlers.onAttack();
      });

      this.btnDismantle.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        handlers.onDismantle();
      });

      this.btnLimitless.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        handlers.onLimitless();
      });

      this.btnRCT.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        handlers.onRCT();
      });

      this.btnInfinity.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        handlers.onInfinity();
      });

      this.btnDefend.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        handlers.onDefend();
      });

      this.btnSecretMenu.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onOpenSecretMenu();
      });

      this.btnTitleSecret.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onOpenSecretMenu();
      });

      this.btnMissionsTop.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onOpenMissions();
      });

      this.btnOpenMissions.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onOpenMissions();
      });

      this.btnStartMission.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onStartSelectedMission();
      });

      this.btnMissionsBack.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuMove();
        handlers.onCloseMissions();
      });

      this.tabChapter1.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuMove();
        handlers.onSelectChapter(1);
      });

      this.tabChapter2.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuMove();
        handlers.onSelectChapter(2);
      });

      this.tabLimitless.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuMove();
        handlers.onSelectChapter('limitless');
      });

      this.btnVictoryContinue.addEventListener('click', (e) => {
        if (this.fakeVictoryLocked) return;
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onVictoryContinue();
      });

      this.cardCharYuji.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuMove();
        handlers.onPickCharacter('yuji');
      });

      this.cardCharSukuna.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuMove();
        handlers.onPickCharacter('sukuna');
      });

      this.btnSecretConfirm.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        this.audio.playMenuSelect();
        handlers.onConfirmSecretMenu();
      });

      this.btnMute.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.audio.init();
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
      });

      this.volumeSlider.addEventListener('input', (e) => {
        this.audio.init();
        const v = Number(e.target.value) / 100;
        this.audio.setVolume(v);
      });

      this.volumeSlider.addEventListener('change', (e) => {
        e.currentTarget.blur();
      });
    }

    syncSecretUI(secret, missionId = 'mission1') {
      const restricted =
        missionId === 'mission2' ||
        missionId === 'mission3' ||
        missionId === 'mission4' ||
        missionId === 'mission5' ||
        missionId === 'mission6' ||
        missionId === 'mission7' ||
        missionId === 'mission8' ||
        missionId === 'mission_limitless' ||
        secret.missionRestricted;
      const isChoso = missionId === 'mission3';
      const isYuki = missionId === 'mission5';
      const isGojo = missionId === 'mission_limitless';
      const isGojoC2M1 = missionId === 'mission6' || missionId === 'mission7' || missionId === 'mission8';
      const isSukuna = !restricted && secret.isSukuna();
      this.btnSecretMenu.classList.toggle('hidden', !secret.unlocked || restricted);
      this.btnTitleSecret.classList.toggle('hidden', !secret.unlocked || restricted);
      this.btnSecretMenu.textContent = isSukuna ? 'CHAR: SUKUNA' : 'CHAR: YUJI';

      this.hudPlayerName.textContent = isGojo || isGojoC2M1
        ? 'GOJO SATORU'
        : isYuki
        ? 'YUKI TSUKUMO'
        : isChoso
        ? 'CHOSO'
        : isSukuna
        ? 'RYOMEN SUKUNA'
        : 'YUJI ITADORI';
      this.hudSukunaBadge.classList.toggle('hidden', !isSukuna);
      if (this.hudChosoBadge) {
        this.hudChosoBadge.classList.toggle('hidden', !isChoso);
      }
      if (this.hudYukiBadge) {
        this.hudYukiBadge.classList.toggle('hidden', !isYuki);
      }
      if (this.hudGojoWarning) {
        this.hudGojoWarning.classList.toggle('hidden', !isGojo);
      }
      if (this.hudGojoInfinityBadge) {
        this.hudGojoInfinityBadge.classList.toggle('hidden', !isGojoC2M1);
      }
      if (this.hudInfinityWrap) {
        this.hudInfinityWrap.classList.toggle('hidden', !isGojo);
      }
      if (this.hudControls) {
        this.hudControls.classList.toggle('limitless-hud', isGojo);
      }

      const bossLabel =
        missionId === 'mission8'
          ? 'RYOMEN SUKUNA [FINAL]'
          : missionId === 'mission7'
          ? 'SUKUNA & MAHORAGA'
          : missionId === 'mission6' || missionId === 'mission_limitless'
          ? 'RYOMEN SUKUNA'
          : missionId === 'mission5'
          ? 'KENJAKU'
          : missionId === 'mission4'
          ? 'CHOSO [FLASHBACK]'
          : missionId === 'mission3'
          ? 'NAOYA ZENIN'
          : missionId === 'mission2'
          ? 'YUTA OKKOTSU'
          : 'MAHITO';
      const playerLabel = isGojo || isGojoC2M1
        ? 'GOJO SATORU'
        : isYuki
        ? 'YUKI TSUKUMO'
        : isChoso
        ? 'CHOSO'
        : isSukuna
        ? 'RYOMEN SUKUNA'
        : 'YUJI ITADORI';
      this.headerMatchup.innerHTML = `${playerLabel} <span class="vs">VS</span> ${bossLabel}`;
      this.titleMatchupSub.textContent = `${playerLabel} VS. ${bossLabel}`;

      this.cardCharYuji.classList.toggle('selected', secret.pendingCharacter === 'yuji');
      this.cardCharSukuna.classList.toggle('selected', secret.pendingCharacter === 'sukuna');
      this.overlaySecret.classList.toggle('active', secret.menuOpen);
    }

    renderMissions(missionManager, handlers) {
      const ch = missionManager.selectedChapter || 1;
      this.tabChapter1.classList.toggle('selected', ch === 1);
      this.tabChapter2.classList.toggle('selected', ch === 2);
      this.tabLimitless.classList.toggle('selected', ch === 'limitless');

      this.missionList.innerHTML = '';
      for (const m of missionManager.getMissionsForChapter(ch)) {
        const unlocked = missionManager.isMissionUnlocked(m.id);
        const completed = missionManager.isMissionCompleted(m.id);
        const statusText = missionManager.getMissionStatusText(m.id);
        const selected = missionManager.selectedMissionId === m.id;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mission-item';
        if (selected) btn.classList.add('selected');
        if (!unlocked || m.comingSoon) btn.classList.add('locked');
        btn.disabled = !unlocked || m.comingSoon;

        const badgeClass = completed
          ? 'mission-status-badge completed'
          : !unlocked || m.comingSoon
          ? 'mission-status-badge locked'
          : 'mission-status-badge';

        btn.innerHTML = `
          <div class="mission-item-top">
            <span class="mission-item-title">${m.title}</span>
            <span class="${badgeClass}">${statusText}</span>
          </div>
          <div class="mission-item-sub">${m.subtitle}</div>
          <div class="mission-item-desc">${m.description}</div>
        `;

        btn.addEventListener('click', (e) => {
          e.currentTarget.blur();
          this.audio.init();
          this.audio.playMenuMove();
          handlers.onSelectMission(m.id);
        });

        this.missionList.appendChild(btn);
      }

      const sel = missionManager.getSelectedMission();
      const canStartInChapter =
        (ch === 1 || ch === 2 || ch === 'limitless') &&
        sel &&
        !sel.comingSoon &&
        missionManager.isMissionUnlocked(sel.id);
      this.btnStartMission.disabled = !canStartInChapter;
    }

    setMenuSelection(idx) {
      this.selectedMenuIndex = idx;
    }

    updateHUD(battleState, menuMode) {
      // menuMode: 'NONE' | 'NORMAL' | 'BF_FOLLOWUP' | 'BF_MAX_FORCED_DEFEND' | 'DODGE'
      const pct = Math.max(0, Math.min(100, (battleState.yujiHp / battleState.yujiMaxHp) * 100));
      this.hpFill.style.width = `${pct}%`;
      if (pct <= 25) {
        this.hpFill.style.background = 'linear-gradient(90deg, #ff1e3c, #fb7185)';
      } else if (pct <= 55) {
        this.hpFill.style.background = 'linear-gradient(90deg, #f97316, #facc15)';
      } else {
        this.hpFill.style.background =
          battleState.character === 'gojo'
            ? 'linear-gradient(90deg, #0284c7, #38bdf8)'
            : battleState.character === 'yuki'
            ? 'linear-gradient(90deg, #f97316, #facc15)'
            : battleState.character === 'sukuna' || battleState.character === 'choso'
            ? 'linear-gradient(90deg, #b91c1c, #ef4444)'
            : 'linear-gradient(90deg, #facc15, #fde047)';
      }

      this.hpText.textContent = `${battleState.yujiHp} / ${battleState.yujiMaxHp} HP`;
      this.guardBadge.classList.toggle('hidden', !battleState.defending);

      const isGojo = battleState.character === 'gojo' && battleState.missionId === 'mission_limitless';
      const isGojoC2M2 = battleState.character === 'gojo' && battleState.missionId === 'mission7';
      const isGojoC2M3 = battleState.character === 'gojo' && battleState.missionId === 'mission8';
      const isGojoC2M3Lim = isGojoC2M3 && !!battleState.c2m3LimitlessUnlocked;
      const canUseLimitless = isGojo || isGojoC2M2 || isGojoC2M3Lim;
      const isChoso = battleState.character === 'choso' && battleState.missionId === 'mission3';
      const isYuki = battleState.character === 'yuki' && battleState.missionId === 'mission5';

      if (this.hudControls) {
        this.hudControls.classList.toggle('limitless-hud', isGojo);
      }

      if (isGojo && this.hudInfFill && this.hudInfText) {
        const infPct = Math.min(100, (battleState.infinityDmgProgress / 200) * 100);
        this.hudInfFill.style.width = battleState.infinityTimer > 0 ? '100%' : `${infPct}%`;
        this.hudInfText.textContent =
          battleState.infinityTimer > 0
            ? `ACTIVE ${battleState.infinityTimer.toFixed(1)}s`
            : `${battleState.infinityDmgProgress}/200 (${battleState.infinityCharges})`;
      }

      // Combo Chain Badge
      this.hudChainBadge.classList.toggle('starrage', isYuki);
      this.hudChainBadge.classList.toggle('limitless', isGojo || isGojoC2M2 || isGojoC2M3);
      if (isGojo || isGojoC2M2 || isGojoC2M3) {
        if (battleState.limChainCount > 0) {
          this.hudChainBadge.classList.remove('hidden');
          const names = ['LAPSE BLUE', 'REVERSAL RED', 'IMAGINARY PURPLE', 'HOLLOW PURPLE'];
          if (battleState.limChainCount >= 4) {
            this.hudChainBadge.classList.add('max');
            this.hudChainBadge.textContent = '<HOLLOW PURPLE: MAXIMUM>';
          } else {
            this.hudChainBadge.classList.remove('max');
            this.hudChainBadge.textContent = `<LIMITLESS: ${names[battleState.limChainCount - 1]}>`;
          }
        } else {
          this.hudChainBadge.classList.add('hidden');
          this.hudChainBadge.classList.remove('max');
        }
      } else if (isYuki) {
        if (battleState.srChainCount > 0) {
          this.hudChainBadge.classList.remove('hidden');
          if (battleState.srChainCount >= 4) {
            this.hudChainBadge.classList.add('max');
            this.hudChainBadge.textContent = '<STAR RAGE CHAIN: MAXIMUM>';
          } else {
            this.hudChainBadge.classList.remove('max');
            this.hudChainBadge.textContent = `<STAR RAGE CHAIN: ${battleState.srChainCount}>`;
          }
        } else {
          this.hudChainBadge.classList.add('hidden');
          this.hudChainBadge.classList.remove('max');
        }
      } else if (isChoso) {
        if (battleState.convChainCount > 0) {
          this.hudChainBadge.classList.remove('hidden', 'max');
          this.hudChainBadge.textContent = `<CONVERGENCE CHAIN: ${battleState.convChainCount}>`;
        } else {
          this.hudChainBadge.classList.add('hidden');
          this.hudChainBadge.classList.remove('max');
        }
      } else if (battleState.bfChainCount > 0) {
        this.hudChainBadge.classList.remove('hidden');
        if (battleState.bfChainCount >= 4) {
          this.hudChainBadge.classList.add('max');
          this.hudChainBadge.textContent = '<BLACK FLASH CHAIN: MAXIMUM>';
        } else {
          this.hudChainBadge.classList.remove('max');
          this.hudChainBadge.textContent = `<BLACK FLASH CHAIN: ${battleState.bfChainCount}>`;
        }
      } else {
        this.hudChainBadge.classList.add('hidden');
        this.hudChainBadge.classList.remove('max');
      }

      const isSukuna =
        battleState.character === 'sukuna' &&
        battleState.missionId === 'mission1';
      const isFollowUp =
        menuMode === 'BF_FOLLOWUP' ||
        menuMode === 'CONV_FOLLOWUP' ||
        menuMode === 'STAR_FOLLOWUP' ||
        menuMode === 'LIMITLESS_FOLLOWUP';
      const isForcedDefend =
        menuMode === 'BF_MAX_FORCED_DEFEND' ||
        menuMode === 'STAR_MAX_FORCED_DEFEND' ||
        menuMode === 'LIMITLESS_MAX_FORCED_DEFEND';
      const isNormalMenu = menuMode === 'NORMAL';
      const isDodgeCounter = menuMode === 'DODGE' && isSukuna && battleState.bossId === 'mahito';

      // FIGHT / SOUL STRIKE / ATTACK AGAIN button
      this.btnAttack.classList.toggle('hidden', isForcedDefend);
      this.btnAttackLabel.textContent = isFollowUp ? 'ATTACK AGAIN' : isGojoC2M3 ? 'SOUL STRIKE' : 'FIGHT';
      this.btnAttack.disabled = !(isNormalMenu || isFollowUp);

      // Gojo LIMITLESS, RCT, INFINITY buttons
      const showGojoCmds = isGojo && !isForcedDefend;
      const showLimBtn = (isGojo || isGojoC2M2 || isGojoC2M3) && !isForcedDefend && !isFollowUp && menuMode !== 'DODGE';
      this.btnLimitless.classList.toggle('hidden', !showLimBtn);
      if (this.btnLimitlessLabel) {
        this.btnLimitlessLabel.textContent = isGojoC2M3 && !isGojoC2M3Lim ? 'LIMITLESS (LOCK)' : 'LIMITLESS';
      }
      this.btnLimitless.disabled = !(canUseLimitless && isNormalMenu);

      this.btnRCT.classList.toggle('hidden', !(showGojoCmds && !isFollowUp && menuMode !== 'DODGE'));
      const rctCd = battleState.rctCooldown || 0;
      this.btnRCTLabel.textContent = rctCd > 0 ? `RCT (${rctCd})` : 'RCT';
      this.btnRCT.disabled = !(isGojo && isNormalMenu && rctCd === 0);

      this.btnInfinity.classList.toggle('hidden', !isGojo);
      const infActive = (battleState.infinityTimer || 0) > 0;
      this.btnInfinityLabel.textContent = infActive
        ? `INF (${battleState.infinityTimer.toFixed(1)}s)`
        : `INFINITY (${battleState.infinityCharges || 0})`;
      const canInf =
        isGojo &&
        (battleState.infinityCharges || 0) > 0 &&
        !infActive &&
        (isNormalMenu || isFollowUp || menuMode === 'DODGE');
      this.btnInfinity.disabled = !canInf;
      this.btnInfinity.classList.toggle('inf-active', infActive);

      // DISMANTLE button: STRICTLY hidden & unavailable when Yuji is selected or during BF follow-up
      const showDismantle = isSukuna && !isFollowUp && !isForcedDefend;
      this.btnDismantle.classList.toggle('hidden', !showDismantle);
      const cd = battleState.dismantleCooldown;
      this.btnDismantleLabel.textContent = cd > 0 ? `DISMANTLE (${cd})` : 'DISMANTLE';
      const canDismantleNow =
        isSukuna && cd === 0 && (isNormalMenu || isDodgeCounter);
      this.btnDismantle.disabled = !canDismantleNow;
      this.btnDismantle.classList.toggle('counter-ready', isDodgeCounter && cd === 0);

      // DEFEND button
      this.btnDefend.disabled = !(isNormalMenu || isFollowUp || isForcedDefend);

      // Highlight selected command
      const menuActive = isNormalMenu || isFollowUp || isForcedDefend;
      this.btnAttack.classList.toggle('selected', menuActive && this.selectedMenuIndex === 0 && !isForcedDefend);
      this.btnDismantle.classList.toggle('selected', menuActive && showDismantle && this.selectedMenuIndex === 1 && canDismantleNow);
      this.btnLimitless.classList.toggle('selected', menuActive && canUseLimitless && this.selectedMenuIndex === 3 && isNormalMenu);
      this.btnRCT.classList.toggle('selected', menuActive && isGojo && this.selectedMenuIndex === 4 && isNormalMenu && rctCd === 0);
      this.btnInfinity.classList.toggle('selected', menuActive && isGojo && this.selectedMenuIndex === 5 && canInf);
      this.btnDefend.classList.toggle('selected', menuActive && (isForcedDefend || this.selectedMenuIndex === 2));

      const enemyName =
        battleState.bossId === 'kenjaku'
          ? 'Kenjaku'
          : battleState.bossId === 'choso'
          ? 'Choso'
          : battleState.bossId === 'naoya'
          ? 'Naoya'
          : battleState.bossId === 'yuta'
          ? 'Yuta'
          : 'Mahito';
      if (menuMode === 'LIMITLESS_MAX_FORCED_DEFEND') {
        this.controlsHint.textContent =
          'HOLLOW PURPLE UNLEASHED! Press DEFEND to brace for Sukuna!';
      } else if (menuMode === 'LIMITLESS_FOLLOWUP') {
        this.controlsHint.textContent =
          'LIMITLESS CHAIN ACTIVE! ATTACK AGAIN (Lapse -> Red -> Imaginary -> Hollow Purple) or DEFEND!';
      } else if (menuMode === 'STAR_MAX_FORCED_DEFEND') {
        this.controlsHint.textContent =
          'STAR RAGE CHAIN: MAXIMUM! Press DEFEND to brace for Kenjaku!';
      } else if (isForcedDefend) {
        this.controlsHint.textContent =
          `FOUR CONSECUTIVE BLACK FLASHES! Maximum chain reached — press DEFEND to brace for ${enemyName}!`;
      } else if (menuMode === 'STAR_FOLLOWUP') {
        this.controlsHint.textContent =
          `STAR RAGE CHAIN x${battleState.srChainCount}! Choose ATTACK AGAIN (narrower timing) or DEFEND!`;
      } else if (menuMode === 'CONV_FOLLOWUP') {
        this.controlsHint.textContent =
          'CONVERGENCE READY! Choose ATTACK AGAIN (hit 2nd Convergence for PIERCING BLOOD!) or DEFEND!';
      } else if (isFollowUp) {
        this.controlsHint.textContent =
          `BLACK FLASH CHAIN x${battleState.bfChainCount}! Choose ATTACK AGAIN (narrower timing) or DEFEND!`;
      } else if (isNormalMenu) {
        this.controlsHint.textContent = isGojoC2M3
          ? isGojoC2M3Lim
            ? 'LIMITLESS unlocked! Use SOUL STRIKE, LIMITLESS chain, or DEFEND (-60% DMG).'
            : 'Hold back for Megumi! Use SOUL STRIKE to weaken Sukuna (LIMITLESS unlocks <= 40% HP).'
          : isYuki
          ? 'Your turn! Time FIGHT for STAR RAGE (2.5x), or DEFEND (-60% DMG).'
          : isChoso
          ? 'Your turn! Time FIGHT to compress blood for CONVERGENCE, or DEFEND (-60% DMG).'
          : isSukuna
          ? 'Your turn! FIGHT (QTE), DISMANTLE (3.5x Slash), or DEFEND (-60% DMG).'
          : 'Your turn! [A/D] or Click FIGHT (QTE) / DEFEND (-60% incoming damage).';
      } else if (battleState.turnState === 'QTE') {
        this.controlsHint.textContent =
          battleState.character === 'gojo'
            ? 'CURSED TECHNIQUE QTE: Press [SPACE] or [CLICK] at the luminous blue core!'
            : isYuki
            ? 'STAR RAGE QTE: Press [SPACE] or [CLICK] at the golden core!'
            : isChoso
            ? 'BLOOD MANIPULATION QTE: Press [SPACE] or [CLICK] at the crimson CONVERGENCE core!'
            : 'QTE ACTIVE: Press [SPACE] or [CLICK] when the bar hits the crimson BLACK FLASH core!';
      } else if (battleState.turnState === 'DODGE') {
        this.controlsHint.textContent =
          isSukuna && cd === 0 && battleState.bossId === 'mahito'
            ? 'Move [WASD / Arrows] | [SHIFT] Slow | Press [E] or Click DISMANTLE to cut Soul Attack!'
            : 'SURVIVE! Move with [WASD / Arrows] — Hold [SHIFT] for precision dodging.';
      } else {
        this.controlsHint.textContent = 'Press [SPACE] or [CLICK] to advance dialogue.';
      }
    }

    showOverlay(name, stats, character = 'yuji') {
      this.fakeVictoryLocked = false;
      this.overlayVictory.style.opacity = '';
      this.overlayTitle.classList.remove('active');
      this.overlayMissions.classList.remove('active');
      this.overlayGameOver.classList.remove('active');
      this.overlayVictory.classList.remove('active');

      if (name === 'TITLE') {
        this.overlayTitle.classList.add('active');
      } else if (name === 'MISSIONS') {
        this.overlayMissions.classList.add('active');
      } else if (name === 'GAME_OVER') {
        this.overlayGameOver.classList.add('active');
        this.gameoverQuote.textContent =
          stats && stats.transfigured
            ? '"Idle Transfiguration... Your soul was reshaped in an instant."'
            : character === 'gojo'
            ? '"You did well, Satoru Gojo. I will never forget you as long as I live."'
            : character === 'yuki'
            ? '"A pity. Your mass could not outweigh a thousand years of planning."'
            : character === 'choso'
            ? '"A Death Painting could never keep up with my speed."'
            : character === 'sukuna'
            ? '"Impossible... even the King of Curses fell to my hand?!"'
            : '"Your soul shattered so easily, Yuji Itadori..."';
        this.gameoverStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY') {
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = 'CURSED SPIRIT EXORCISED';
        this.victoryTitle.textContent = 'VICTORY';
        this.victoryQuote.textContent =
          character === 'sukuna'
            ? '"Know your place, fool. You were never worth my full attention."'
            : '"I\'m you, Mahito. I\'ll keep exorcising curses as long as I live."';
        this.victoryProgression.classList.remove('hidden');
        this.victoryProgression.innerHTML = `
          <div class="mps-row"><span>MISSION 1: MAHITO</span><span class="mps-status-done">STATUS: COMPLETED</span></div>
          <div class="mps-row"><span>MISSION 2: YUJI VS. YUTA</span><span class="mps-status-open">STATUS: UNLOCKED</span></div>
        `;
        this.btnRestart.classList.remove('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY_YUTA_SCRIPTED') {
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = 'MISSION 2 COMPLETE // YUJI VS. YUTA';
        this.victoryTitle.textContent = 'VICTORY';
        this.victoryQuote.textContent = 'RESULT: VICTORY';
        this.victoryProgression.classList.remove('hidden');
        this.victoryProgression.innerHTML = `
          <div class="mps-row"><span>MISSION 2: YUJI VS. YUTA</span><span class="mps-status-done">COMPLETED</span></div>
          <div class="mps-row"><span>MISSION 3: CHOSO VS. NAOYA</span><span class="mps-status-open">UNLOCKED</span></div>
          <div class="mps-note">Yuta healed Yuji in secret using Reverse Cursed Technique. Story progression unlocked.</div>
        `;
        this.btnRestart.classList.add('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY_CHOSO_M3') {
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = 'MISSION 3 COMPLETE // CHOSO VS. NAOYA ZENIN';
        this.victoryTitle.textContent = 'VICTORY';
        this.victoryQuote.textContent = 'RESULT: VICTORY';
        this.victoryProgression.classList.remove('hidden');
        this.victoryProgression.innerHTML = `
          <div class="mps-row"><span>MISSION 3: CHOSO VS. NAOYA</span><span class="mps-status-done">COMPLETED</span></div>
          <div class="mps-row"><span>MISSION 4: YUJI VS. CHOSO</span><span class="mps-status-open">UNLOCKED</span></div>
          <div class="mps-note">Naoya Zenin has been spared.</div>
          <div class="mps-note">Yuta Okkotsu has intervened.</div>
          <div class="mps-note">Mission objective completed.</div>
        `;
        this.btnRestart.classList.add('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY_YUJI_M4') {
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = "MISSION 4 COMPLETE // THE BROTHERS' MEMORY";
        this.victoryTitle.textContent = 'VICTORY';
        this.victoryQuote.textContent = 'RESULT: VICTORY';
        this.victoryProgression.classList.remove('hidden');
        this.victoryProgression.innerHTML = `
          <div class="mps-row"><span>MISSION 4: YUJI VS. CHOSO</span><span class="mps-status-done">COMPLETED</span></div>
          <div class="mps-row"><span>MISSION 5: YUKI TSUKUMO VS. KENJAKU</span><span class="mps-status-open">UNLOCKED</span></div>
          <div class="mps-note">Choso recognized Yuji as his younger brother and chose to spare his life.</div>
        `;
        this.btnRestart.classList.add('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY_YUKI_M5') {
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = 'MISSION 5 COMPLETE // YUKI TSUKUMO VS. KENJAKU';
        this.victoryTitle.textContent = 'SPECIAL GRADE VICTORY';
        this.victoryQuote.textContent = '"Guess that settles it."';
        this.victoryProgression.classList.remove('hidden');
        this.victoryProgression.innerHTML = `
          <div class="mps-row"><span>MISSION 5: YUKI TSUKUMO VS. KENJAKU</span><span class="mps-status-done">COMPLETED</span></div>
          <div class="mps-note">Kenjaku has been defeated by Star Rage.</div>
        `;
        this.btnRestart.classList.remove('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY_C2M1') {
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = 'CHAPTER 2 // MISSION 1 COMPLETE — THE UNSEALING';
        this.victoryTitle.textContent = 'VICTORY';
        this.victoryQuote.textContent = '"That\'s half down, Sukuna. Next time, neither of us holds back."';
        this.victoryProgression.classList.remove('hidden');
        this.victoryProgression.innerHTML = `
          <div class="mps-row"><span>CHAPTER 2 — MISSION 1: THE UNSEALING</span><span class="mps-status-done">COMPLETED</span></div>
          <div class="mps-row"><span>CHAPTER 2 — MISSION 2: THE ADAPTATION</span><span class="mps-status-open">UNLOCKED</span></div>
          <div class="mps-note">Sukuna staggered at 50% HP through Soul Strikes.</div>
        `;
        this.btnRestart.classList.remove('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY_C2M2') {
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = 'CHAPTER 2 // MISSION 2 COMPLETE — THE ADAPTATION';
        this.victoryTitle.textContent = 'VICTORY';
        this.victoryQuote.textContent = '"Even with Mahoraga\'s wheel, you could not outlast me."';
        this.victoryProgression.classList.remove('hidden');
        this.victoryProgression.innerHTML = `
          <div class="mps-row"><span>CHAPTER 2 — MISSION 2: THE ADAPTATION</span><span class="mps-status-done">COMPLETED</span></div>
          <div class="mps-row"><span>CHAPTER 2 — MISSION 3: MELANCHOLY BATTLE</span><span class="mps-status-open">UNLOCKED</span></div>
          <div class="mps-note">Sukuna staggered at 25% HP — Chapter 2, Mission 2 completed.</div>
        `;
        this.btnRestart.classList.remove('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY_C2M3_FAKE') {
        this.fakeVictoryLocked = true;
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = 'CHAPTER 2 // MISSION 3 — MELANCHOLY BATTLE';
        this.victoryTitle.textContent = 'VICTORY';
        this.victoryQuote.textContent = '"You weren\'t even that strong!"';
        this.victoryProgression.classList.add('hidden');
        this.victoryProgression.innerHTML = '';
        this.btnRestart.classList.remove('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      } else if (name === 'VICTORY_C2M3_REAL') {
        this.fakeVictoryLocked = false;
        this.overlayVictory.classList.add('active');
        this.victoryEyebrow.textContent = 'CHAPTER 2 // MISSION 3 COMPLETE — MELANCHOLY BATTLE';
        this.victoryTitle.textContent = 'VICTORY';
        this.victoryQuote.textContent =
          '"You were magnificent, Gojo Satoru. I shall never forget you for as long as I live."';
        this.victoryProgression.classList.remove('hidden');
        this.victoryProgression.innerHTML = `
          <div class="mps-row"><span>CHAPTER 2 — MISSION 3: MELANCHOLY BATTLE</span><span class="mps-status-done">COMPLETED</span></div>
          <div class="mps-note">Sukuna survived Hollow Purple and ended the duel with Ultimate World Cutting Slash.</div>
        `;
        this.btnRestart.classList.remove('hidden');
        this.victoryStats.innerHTML = this._renderStatsHTML(stats);
      }
    }

    _renderStatsHTML(stats) {
      if (!stats) return '';
      if (stats.character === 'gojo' && stats.missionId === 'mission_limitless') {
        const secs = stats.survivalTime || 0;
        const mins = Math.floor(secs / 60);
        const rem = (secs % 60).toFixed(1).padStart(4, '0');
        return `
          <div class="stat-item"><span class="stat-label">SURVIVAL TIME</span><span class="stat-val">${mins}:${rem}</span></div>
          <div class="stat-item"><span class="stat-label">DAMAGE DEALT</span><span class="stat-val">${stats.totalDamage}</span></div>
          <div class="stat-item"><span class="stat-label">LIMITLESS CHAINS</span><span class="stat-val">${stats.limitlessChains}</span></div>
          <div class="stat-item"><span class="stat-label">RCT / INFINITY</span><span class="stat-val">${stats.rctUsed} / ${stats.infinityActivations}</span></div>
        `;
      }
      const isChoso = stats.character === 'choso' && stats.missionId === 'mission3';
      const isYuki = stats.character === 'yuki' && stats.missionId === 'mission5';
      const specialLabel = isYuki ? 'STAR RAGES' : isChoso ? 'CONVERGENCES' : 'BLACK FLASHES';
      const specialVal = isYuki ? stats.starRages : isChoso ? stats.convergences : stats.blackFlashes;
      return `
        <div class="stat-item"><span class="stat-label">TURNS FOUGHT</span><span class="stat-val">${stats.turns}</span></div>
        <div class="stat-item"><span class="stat-label">${specialLabel}</span><span class="stat-val">${specialVal}</span></div>
        <div class="stat-item"><span class="stat-label">DAMAGE DEALT</span><span class="stat-val">${stats.totalDamage}</span></div>
        <div class="stat-item"><span class="stat-label">PHASE REACHED</span><span class="stat-val">PHASE ${stats.phase}</span></div>
      `;
    }

    drawCanvasHUD(ctx, battleState) {
      if (
        battleState.turnState === 'YUTA_ENDING' ||
        battleState.turnState === 'M3_YUTA_CUTSCENE' ||
        battleState.turnState === 'M4_FLASHBACK' ||
        battleState.turnState === 'M4_MEMORY' ||
        battleState.turnState === 'M4_REFUSAL' ||
        battleState.turnState === 'C2M1_INTRO' ||
        battleState.turnState === 'C2M1_STAGGER' ||
        battleState.turnState === 'C2M2_INTRO' ||
        battleState.turnState === 'C2M2_ADAPT' ||
        battleState.turnState === 'C2M2_STAGGER' ||
        battleState.turnState === 'C2M3_INTRO' ||
        battleState.turnState === 'C2M3_FAKE_VICTORY' ||
        battleState.turnState === 'C2M3_TWIST' ||
        battleState.turnState === 'ENDED_FAKE' ||
        battleState.turnState === 'ENDED'
      ) {
        return;
      }
      ctx.save();

      // Top Boss Health Bar
      const barW = 540;
      const barH = 20;
      const barX = (960 - barW) / 2;
      const barY = 34;

      const isYuta = battleState.bossId === 'yuta';
      const isNaoya = battleState.bossId === 'naoya';
      const isChosoBoss = battleState.bossId === 'choso';
      const isKenjaku = battleState.bossId === 'kenjaku';
      const isSukunaBoss = battleState.bossId === 'sukuna_boss';
      const isSukunaUnsealed = battleState.bossId === 'sukuna_unsealed';
      const isSukunaMaho = battleState.bossId === 'sukuna_mahoraga';
      const isSukunaFinal = battleState.bossId === 'sukuna_final';
      ctx.textAlign = 'center';
      ctx.font = '11px "Press Start 2P", monospace';
      const title = isSukunaFinal
        ? battleState.c2m3LimitlessUnlocked
          ? 'RYOMEN SUKUNA // LIMITLESS UNLOCKED (VESSEL WEAKENED)'
          : 'RYOMEN SUKUNA // HOLD BACK FOR MEGUMI (LIMITLESS <= 40%)'
        : isSukunaMaho
        ? battleState.worldSlashUnlocked
          ? 'SUKUNA & MAHORAGA // ADAPTED (WORLD SLASH UNLOCKED)'
          : `SUKUNA & MAHORAGA // WHEEL: ${battleState.adaptationSpins || 0}/3 SPINS`
        : isSukunaUnsealed
        ? 'RYOMEN SUKUNA // STAGGER AT 50% HP'
        : isSukunaBoss
        ? `RYOMEN SUKUNA // LIMITLESS RUSH (${Math.floor((battleState.survivalTime || 0) / 60)}:${((battleState.survivalTime || 0) % 60).toFixed(1).padStart(4, '0')})`
        : isKenjaku
        ? battleState.phase >= 4
          ? 'KENJAKU // TRUE UZUMAKI'
          : battleState.phase === 3
          ? 'KENJAKU // MAXIMUM: UZUMAKI'
          : battleState.phase === 2
          ? 'KENJAKU // GRAVITY MANIPULATION'
          : 'KENJAKU // CURSED TECHNIQUE'
        : isChosoBoss
        ? battleState.phase === 3
          ? 'CHOSO // PIERCING BLOOD (FLASHBACK)'
          : battleState.phase === 2
          ? 'CHOSO // FOCUSED (FLASHBACK)'
          : 'CHOSO // BLOOD MANIPULATION (FLASHBACK)'
        : isNaoya
        ? battleState.phase === 3
          ? 'NAOYA ZENIN // DESPERATE (MAXIMUM SPEED)'
          : battleState.phase === 2
          ? 'NAOYA ZENIN // SERIOUS'
          : 'NAOYA ZENIN // PROJECTION SORCERY'
        : isYuta
        ? battleState.phase === 3
          ? 'YUTA OKKOTSU // EXECUTION'
          : battleState.phase === 2
          ? 'YUTA OKKOTSU // RIKA MANIFESTATION'
          : 'YUTA OKKOTSU // CURSED CHILD'
        : battleState.phase === 3
        ? 'MAHITO // TRUE FORM (DOMAIN EXPANSION)'
        : battleState.phase === 2
        ? 'MAHITO // EVOLVED'
        : 'MAHITO // SPECIAL GRADE CURSED SPIRIT';
      ctx.fillStyle = isChosoBoss
        ? '#fca5a5'
        : isYuta || isNaoya
        ? battleState.phase === 3
          ? '#7dd3fc'
          : '#e0f2fe'
        : battleState.phase >= 3
        ? '#fda4af'
        : '#e9d5ff';
      ctx.fillText(title, 480, 24);

      // Bar frame
      ctx.fillStyle = isChosoBoss ? '#1c0508' : isYuta || isNaoya ? '#081326' : '#140c21';
      ctx.fillRect(barX - 3, barY - 3, barW + 6, barH + 6);
      ctx.strokeStyle = '#f8f7ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(barX - 2, barY - 2, barW + 4, barH + 4);

      const ratio = Math.max(0, battleState.mahitoHp / battleState.mahitoMaxHp);
      ctx.fillStyle = isSukunaBoss || isSukunaUnsealed || isSukunaMaho || isSukunaFinal
        ? '#dc2626'
        : isChosoBoss
        ? battleState.phase === 3
          ? '#ff1e3c'
          : '#dc2626'
        : isYuta || isNaoya
        ? battleState.phase === 3
          ? '#38bdf8'
          : battleState.phase === 2
          ? '#0ea5e9'
          : '#0284c7'
        : battleState.phase >= 3
        ? '#e11d48'
        : battleState.phase === 2
        ? '#c026d3'
        : '#9333ea';
      ctx.fillRect(barX, barY, Math.round(barW * ratio), barH);

      // Phase threshold notches (60%, 25%, & 5% True Uzumaki for Kenjaku)
      if (isSukunaUnsealed) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(Math.round(barX + barW * 0.5), barY, 3, barH);
      } else if (isSukunaFinal) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(Math.round(barX + barW * 0.4), barY, 3, barH);
      } else if (isSukunaMaho) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(Math.round(barX + barW * 0.25), barY, 3, barH);
      } else if (!isSukunaBoss && !isSukunaMaho) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(Math.round(barX + barW * 0.6), barY, 3, barH);
        ctx.fillRect(Math.round(barX + barW * 0.25), barY, 3, barH);
        if (isKenjaku) {
          ctx.fillRect(Math.round(barX + barW * 0.05), barY, 3, barH);
        }
      }

      // Numeric Boss HP inside bar
      ctx.font = '9px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${battleState.mahitoHp} / ${battleState.mahitoMaxHp}`, 480, barY + 14);

      // Bottom-canvas Player HP summary strip
      const isGojoPlayer = battleState.character === 'gojo' && (battleState.missionId === 'mission_limitless' || battleState.missionId === 'mission6' || battleState.missionId === 'mission7' || battleState.missionId === 'mission8');
      const isChosoPlayer = battleState.character === 'choso' && battleState.missionId === 'mission3';
      const isYukiPlayer = battleState.character === 'yuki' && battleState.missionId === 'mission5';
      const isSukuna = !isGojoPlayer && !isChosoPlayer && !isYukiPlayer && battleState.character === 'sukuna';
      ctx.textAlign = 'left';
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillStyle = isGojoPlayer
        ? '#38bdf8'
        : isYukiPlayer
        ? '#facc15'
        : isChosoPlayer
        ? '#ef4444'
        : isSukuna
        ? '#ff4d6d'
        : '#facc15';
      const shortName = isGojoPlayer ? 'GOJO' : isYukiPlayer ? 'YUKI' : isChosoPlayer ? 'CHOSO' : isSukuna ? 'SUKUNA' : 'YUJI';
      ctx.fillText(`${shortName} HP ${battleState.yujiHp}/${battleState.yujiMaxHp}`, 120, 616);

      const yBarW = 170;
      const yBarH = 12;
      ctx.fillStyle = '#2b0f17';
      ctx.fillRect(338, 604, yBarW, yBarH);
      ctx.fillStyle =
        battleState.yujiHp <= (isGojoPlayer ? 50 : 25)
          ? '#ff1e3c'
          : isGojoPlayer
          ? '#38bdf8'
          : isYukiPlayer
          ? '#f97316'
          : isChosoPlayer || isSukuna
          ? '#dc2626'
          : '#facc15';
      ctx.fillRect(338, 604, Math.round(yBarW * (battleState.yujiHp / battleState.yujiMaxHp)), yBarH);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(338, 604, yBarW, yBarH);

      if (isGojoPlayer && (battleState.infinityTimer || 0) > 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`INFINITY: ${battleState.infinityTimer.toFixed(1)}s`, 526, 616);
      } else if (battleState.defending) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('GUARD ON', 526, 616);
      } else if (isYukiPlayer && battleState.srChainCount > 0) {
        ctx.fillStyle = '#facc15';
        const srTxt = battleState.srChainCount >= 4 ? 'SR CHAIN: MAX' : `SR CHAIN: ${battleState.srChainCount}`;
        ctx.fillText(srTxt, 526, 616);
      } else if (isChosoPlayer && battleState.convChainCount > 0) {
        ctx.fillStyle = '#ef4444';
        ctx.fillText(`CONV CHAIN: ${battleState.convChainCount}`, 526, 616);
      } else if (!isChosoPlayer && !isYukiPlayer && battleState.bfChainCount > 0) {
        ctx.fillStyle = '#ff4d6d';
        const chainTxt =
          battleState.bfChainCount >= 4
            ? 'BF CHAIN: MAX'
            : `BF CHAIN: ${battleState.bfChainCount}`;
        ctx.fillText(chainTxt, 526, 616);
      } else if (isSukuna) {
        ctx.fillStyle = battleState.dismantleCooldown === 0 ? '#ff4d6d' : '#9ca3af';
        ctx.fillText(
          battleState.dismantleCooldown === 0 ? 'DISMANTLE RDY' : `CD:${battleState.dismantleCooldown}`,
          526,
          616
        );
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#9e96b8';
      const counterLabel = isYukiPlayer
        ? `SR: ${battleState.starRages}`
        : isChosoPlayer
        ? `CONV: ${battleState.convergences}`
        : `BF: ${battleState.blackFlashes}`;
      ctx.fillText(`TURN ${battleState.turns}  |  ${counterLabel}`, 840, 616);

      ctx.restore();
    }
  }

  global.Game = global.Game || {};
  global.Game.UIManager = UIManager;
})(window);
