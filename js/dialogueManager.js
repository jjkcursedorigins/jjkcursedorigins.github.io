(function (global) {
  'use strict';

  class DialogueManager {
    constructor(audio) {
      this.audio = audio;
      this.queue = [];
      this.current = null; // { speaker, text, revealed, timer }
      this.charsPerSec = 42;
      this.onQueueDone = null;
    }

    clear() {
      this.queue = [];
      this.current = null;
      this.onQueueDone = null;
    }

    say(lines, onDone) {
      this.queue = lines.map((l) => ({
        speaker: l.speaker || 'system',
        text: l.text
      }));
      this.onQueueDone = onDone || null;
      this._nextLine();
    }

    setImmediate(speaker, text) {
      this.queue = [];
      this.onQueueDone = null;
      this.current = {
        speaker: speaker || 'system',
        text,
        revealed: text.length,
        timer: 0
      };
    }

    _nextLine() {
      if (this.queue.length === 0) {
        const cb = this.onQueueDone;
        this.current = null;
        this.onQueueDone = null;
        if (cb) cb();
        return;
      }
      const next = this.queue.shift();
      this.current = {
        speaker: next.speaker,
        text: next.text,
        revealed: 0,
        timer: 0
      };
    }

    isActive() {
      return this.current !== null && this.onQueueDone !== null;
    }

    advance() {
      if (!this.current) return false;
      if (this.current.revealed < this.current.text.length) {
        this.current.revealed = this.current.text.length;
        return true;
      }
      if (this.onQueueDone || this.queue.length > 0) {
        this.audio.playMenuSelect();
        this._nextLine();
        return true;
      }
      return false;
    }

    update(dt) {
      if (!this.current) return;
      if (this.current.revealed < this.current.text.length) {
        const prev = Math.floor(this.current.revealed);
        this.current.revealed = Math.min(
          this.current.text.length,
          this.current.revealed + this.charsPerSec * dt
        );
        const now = Math.floor(this.current.revealed);
        if (now > prev && this.current.text[now - 1] !== ' ') {
          this.audio.playDialogueBlip(this.current.speaker);
        }
      }
    }

    draw(ctx, box, phase) {
      if (!this.current) return;
      const Sprites = global.Game.Sprites;

      ctx.save();
      const pad = 16;
      const hasPortrait =
        this.current.speaker === 'gojo' ||
        this.current.speaker === 'yuji' ||
        this.current.speaker === 'sukuna' ||
        this.current.speaker === 'yuta' ||
        this.current.speaker === 'choso' ||
        this.current.speaker === 'naoya' ||
        this.current.speaker === 'yuki' ||
        this.current.speaker === 'kenjaku' ||
        this.current.speaker === 'mahito';
      let textX = box.x + pad + 6;
      const textMaxW = hasPortrait ? box.w - 118 : box.w - pad * 2;

      if (hasPortrait) {
        const px = box.x + 54;
        const py = box.y + box.h / 2 + 4;
        ctx.fillStyle = '#120d1d';
        ctx.fillRect(box.x + 14, box.y + 18, 80, 80);
        ctx.strokeStyle =
          this.current.speaker === 'yuki'
            ? '#facc15'
            : this.current.speaker === 'kenjaku'
            ? '#a78bfa'
            : this.current.speaker === 'sukuna'
            ? '#ff1e3c'
            : this.current.speaker === 'choso'
            ? '#dc2626'
            : this.current.speaker === 'yuji'
            ? '#ff3b5c'
            : this.current.speaker === 'yuta' || this.current.speaker === 'naoya' || this.current.speaker === 'gojo'
            ? '#38bdf8'
            : '#a855f7';
        ctx.lineWidth = 2;
        ctx.strokeRect(box.x + 14, box.y + 18, 80, 80);

        Sprites.drawPortrait(ctx, this.current.speaker, phase, px, py, 64);
        textX = box.x + 110;
      }

      // Speaker tag
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.textAlign = 'left';
      const label =
        this.current.speaker === 'gojo'
          ? 'SATORU GOJO'
          : this.current.speaker === 'yuki'
          ? 'YUKI TSUKUMO'
          : this.current.speaker === 'kenjaku'
          ? phase === 3
            ? 'KENJAKU [UZUMAKI]'
            : phase === 2
            ? 'KENJAKU [GRAVITY]'
            : 'KENJAKU'
          : this.current.speaker === 'sukuna'
          ? 'RYOMEN SUKUNA'
          : this.current.speaker === 'choso'
          ? 'CHOSO // DEATH PAINTING'
          : this.current.speaker === 'naoya'
          ? phase === 3
            ? 'NAOYA ZENIN [DESPERATE]'
            : phase === 2
            ? 'NAOYA ZENIN [SERIOUS]'
            : 'NAOYA ZENIN'
          : this.current.speaker === 'yuji'
          ? 'YUJI ITADORI'
          : this.current.speaker === 'yuta'
          ? phase === 3
            ? 'YUTA OKKOTSU [EXECUTION]'
            : phase === 2
            ? 'YUTA & RIKA'
            : 'YUTA OKKOTSU'
          : this.current.speaker === 'mahito'
          ? phase === 3
            ? 'MAHITO [TRUE FORM]'
            : phase === 2
            ? 'MAHITO [EVOLVED]'
            : 'MAHITO'
          : 'BATTLE';
      ctx.fillStyle =
        this.current.speaker === 'yuki'
          ? '#facc15'
          : this.current.speaker === 'kenjaku'
          ? '#a78bfa'
          : this.current.speaker === 'sukuna'
          ? '#ff4d6d'
          : this.current.speaker === 'choso'
          ? '#ef4444'
          : this.current.speaker === 'yuji'
          ? '#ff7aa2'
          : this.current.speaker === 'yuta' || this.current.speaker === 'naoya' || this.current.speaker === 'gojo'
          ? '#38bdf8'
          : this.current.speaker === 'mahito'
          ? '#c084fc'
          : '#facc15';
      ctx.fillText(label, textX, box.y + 30);

      // Typewriter wrapped text
      const visible = this.current.text.slice(0, Math.floor(this.current.revealed));
      ctx.font = '24px "VT323", monospace';
      ctx.fillStyle = '#f8f7ff';
      this._drawWrappedText(ctx, '* ' + visible, textX, box.y + 60, textMaxW, 26);

      // Continue prompt when interactive queue
      if (this.onQueueDone && this.current.revealed >= this.current.text.length) {
        ctx.font = '8px "Press Start 2P", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#facc15';
        ctx.fillText('[SPACE / CLICK]', box.x + box.w - 16, box.y + box.h - 12);
      }

      ctx.restore();
    }

    _drawWrappedText(ctx, text, x, y, maxW, lineH) {
      const words = text.split(' ');
      let line = '';
      let cy = y;
      for (let i = 0; i < words.length; i++) {
        const test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, cy);
          line = words[i];
          cy += lineH;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, x, cy);
    }

    // ==================== DIALOGUE POOLS ====================
    pickRandom(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    getIntroLines(character = 'yuji') {
      if (character === 'sukuna') {
        return [
          { speaker: 'mahito', text: 'Wait—that presence! Sukuna?! Why did YOU come out?!' },
          { speaker: 'sukuna', text: 'Stand down, wretched curse. You are an eyesore.' }
        ];
      }
      return [
        { speaker: 'mahito', text: 'Aww, look how angry you are, Yuji! Show me the shape of your soul!' },
        { speaker: 'yuji', text: "Shut up, Mahito. I'm going to crush you right here!" }
      ];
    }

    getBlackFlashChainLine(character, chainCount) {
      if (character === 'sukuna') {
        if (chainCount === 1) {
          return { speaker: 'sukuna', text: 'Amusing.' };
        }
        return this.pickRandom([
          { speaker: 'sukuna', text: 'Amusing.' },
          { speaker: 'sukuna', text: 'Did you think your patchwork soul could withstand this?' },
          { speaker: 'mahito', text: 'Impossible... even Sukuna is landing Black Flashes?!' }
        ]);
      }

      if (chainCount === 1) return { speaker: 'mahito', text: 'That cursed energy...!' };
      if (chainCount === 2) return { speaker: 'mahito', text: 'AGAIN?!' };
      if (chainCount === 3) return { speaker: 'mahito', text: 'What ARE you?!' };
      return { speaker: 'mahito', text: 'IMPOSSIBLE!' };
    }

    getDismantleLines(isCounter = false) {
      if (isCounter) {
        return [
          { speaker: 'sukuna', text: 'Know your place.' },
          { speaker: 'mahito', text: 'What...?! He sliced my soul technique in half!' }
        ];
      }
      return this.pickRandom([
        [
          { speaker: 'sukuna', text: 'Know your place.' },
          { speaker: 'mahito', text: 'What...?!' }
        ],
        [
          { speaker: 'sukuna', text: 'Know your place.' },
          { speaker: 'sukuna', text: 'Be grateful I only bothered with Dismantle.' }
        ],
        [
          { speaker: 'sukuna', text: 'Fool. Learn the difference between us.' },
          { speaker: 'mahito', text: 'What...?!' }
        ]
      ]);
    }

    getPreAttackTaunt(phase, character = 'yuji') {
      if (character === 'sukuna') {
        if (phase === 1) {
          return this.pickRandom([
            { speaker: 'mahito', text: 'Even the King of Curses cannot ignore my Idle Transfiguration!' },
            { speaker: 'sukuna', text: 'Touch my soul again and I will carve you into dust.' },
            { speaker: 'mahito', text: 'Ghh... stop looking down on me, Sukuna!' }
          ]);
        }
        if (phase === 2) {
          return this.pickRandom([
            { speaker: 'mahito', text: "I won't kneel before you, Sukuna!" },
            { speaker: 'sukuna', text: 'Struggling like an insect. How pathetic.' },
            { speaker: 'mahito', text: "Let's see you dodge THIS, King of Curses!" }
          ]);
        }
        return this.pickRandom([
          { speaker: 'mahito', text: 'Inside my Domain, not even YOU are untouchable!' },
          { speaker: 'sukuna', text: 'A Domain of this level? Do not make me laugh.' },
          { speaker: 'mahito', text: "Die, Sukuna! I'll shatter your vessel right here!" }
        ]);
      }

      if (phase === 1) {
        return this.pickRandom([
          { speaker: 'mahito', text: 'Hehe! Come on, hit me if you can, little tiger!' },
          { speaker: 'mahito', text: 'Humans are so fragile. Let me reshape you!' },
          { speaker: 'mahito', text: 'A punch? How boring! Watch your soul!' }
        ]);
      }
      if (phase === 2) {
        return this.pickRandom([
          { speaker: 'mahito', text: "You're getting on my nerves, brat!" },
          { speaker: 'mahito', text: "Enough games! I'll twist you into pieces!" },
          { speaker: 'mahito', text: 'My soul is overflowing! Try dodging THIS!' }
        ]);
      }
      return this.pickRandom([
        { speaker: 'mahito', text: "Let's see how long you can survive THIS!" },
        { speaker: 'mahito', text: "You're trapped inside my hands now, Itadori!" },
        { speaker: 'yuji', text: "I'll keep getting back up. No matter what!" }
      ]);
    }

    getPhase2Transition(character = 'yuji') {
      if (character === 'sukuna') {
        return [
          { speaker: 'mahito', text: "Tch... you're really pissing me off, Sukuna!" },
          { speaker: 'sukuna', text: 'Show me everything you have before I sever your head.' }
        ];
      }
      return [
        { speaker: 'mahito', text: "You're getting on my nerves, brat!" },
        { speaker: 'mahito', text: "Fine! Let's stop playing around and show you real horror!" },
        { speaker: 'yuji', text: 'No matter how twisted you look, my fists will still reach you!' }
      ];
    }

    getPhase3Transition(character = 'yuji') {
      if (character === 'sukuna') {
        return [
          { speaker: 'mahito', text: 'DOMAIN EXPANSION: SELF-EMBODIMENT OF PERFECTION!' },
          { speaker: 'sukuna', text: 'Oh? You dare expand a Domain in front of me?' }
        ];
      }
      return [
        { speaker: 'mahito', text: 'DOMAIN EXPANSION: SELF-EMBODIMENT OF PERFECTION!' },
        { speaker: 'mahito', text: "Let's see how long you can survive THIS!" },
        { speaker: 'yuji', text: "I'll keep getting back up. No matter what!" }
      ];
    }

    // ==================== MISSION 2: YUTA OKKOTSU DIALOGUE ====================
    getYutaIntroLines(sukunaUnlocked = false) {
      const lines = [];
      if (sukunaUnlocked) {
        lines.push({
          speaker: 'sukuna',
          text: "Tch. Don't expect me to lift a finger for this one, brat. You're on your own."
        });
      }
      lines.push(
        { speaker: 'yuta', text: 'Yuji Itadori.' },
        { speaker: 'yuji', text: "You're here to execute me?" },
        { speaker: 'yuta', text: "I'm sorry. But that's my mission." },
        { speaker: 'yuji', text: "Then I guess I don't have a choice." },
        { speaker: 'yuta', text: "I won't hold back." }
      );
      return lines;
    }

    getYutaBlackFlashReaction(chainCount) {
      if (chainCount === 1) return { speaker: 'yuta', text: 'Interesting.' };
      if (chainCount === 2) return { speaker: 'yuta', text: "You're getting stronger." };
      if (chainCount === 3) return { speaker: 'yuta', text: 'I see...' };
      return { speaker: 'yuta', text: 'But this ends now.' };
    }

    getYutaPreAttackTaunt(phase) {
      if (phase === 1) {
        return this.pickRandom([
          { speaker: 'yuta', text: "You're surprisingly fast." },
          { speaker: 'yuji', text: "I'm not giving up!" },
          { speaker: 'yuta', text: 'Your footing is solid. Show me more.' }
        ]);
      }
      if (phase === 2) {
        return this.pickRandom([
          { speaker: 'yuta', text: 'Rika. Help me.' },
          { speaker: 'yuji', text: 'That thing...!' },
          { speaker: 'yuta', text: 'Stay back, or Rika will crush you.' }
        ]);
      }
      return this.pickRandom([
        { speaker: 'yuta', text: "I'm ending this." },
        { speaker: 'yuji', text: "I... won't... stop!" },
        { speaker: 'yuta', text: "You can't outrun an execution, Itadori." }
      ]);
    }

    getYutaPhase2Transition() {
      return [
        { speaker: 'yuta', text: 'Rika. Help me.' },
        { speaker: 'yuji', text: 'That thing...!' },
        { speaker: 'yuta', text: "Don't take your eyes off me." }
      ];
    }

    getYutaPhase3Transition() {
      return [
        { speaker: 'yuta', text: "I'm ending this." },
        { speaker: 'yuji', text: "I... won't... stop!" }
      ];
    }

    getYutaScriptedEndingLines() {
      return [
        { speaker: 'yuji', text: "Damn... I couldn't..." },
        { speaker: 'yuta', text: "I'm sorry, Itadori." },
        { speaker: 'yuji', text: '...' },
        { speaker: 'yuta', text: "It's over." }
      ];
    }

    // ==================== MISSION 3: CHOSO VS. NAOYA DIALOGUE ====================
    getNaoyaIntroLines() {
      return [
        { speaker: 'naoya', text: 'A Death Painting? How pathetic.' },
        { speaker: 'choso', text: "Don't underestimate me." }
      ];
    }

    getConvergenceReaction(chainCount) {
      if (chainCount === 1) {
        return { speaker: 'naoya', text: 'Tch! Compressed blood?! Stay back!' };
      }
      return { speaker: 'choso', text: 'Flowing Red Scale... Piercing Blood!' };
    }

    getNaoyaPreAttackTaunt(phase) {
      if (phase === 1) {
        return this.pickRandom([
          { speaker: 'naoya', text: 'You move in slow motion. Watch closely!' },
          { speaker: 'naoya', text: '24 frames per second. You can never keep up!' },
          { speaker: 'choso', text: 'Speed alone will not stop me.' }
        ]);
      }
      if (phase === 2) {
        return this.pickRandom([
          { speaker: 'naoya', text: 'You really are getting on my nerves!' },
          { speaker: 'choso', text: "I won't let you hurt my brothers." },
          { speaker: 'naoya', text: 'Stop struggling and get crushed by the Zenin!' }
        ]);
      }
      return this.pickRandom([
        { speaker: 'naoya', text: 'HOW ARE YOU STILL STANDING?!' },
        { speaker: 'choso', text: 'Because I have something to protect.' },
        { speaker: 'naoya', text: 'I am the next head of the Zenin clan! Die!' }
      ]);
    }

    getNaoyaPhase2Transition() {
      return [
        { speaker: 'naoya', text: 'You really are getting on my nerves!' },
        { speaker: 'choso', text: "I won't let you hurt my brothers." }
      ];
    }

    getNaoyaPhase3Transition() {
      return [
        { speaker: 'naoya', text: 'HOW ARE YOU STILL STANDING?!' },
        { speaker: 'choso', text: 'Because I have something to protect.' }
      ];
    }

    getM3YutaInterruptionLines() {
      return [
        { speaker: 'choso', text: 'Move.' },
        { speaker: 'yuta', text: "That's enough." },
        { speaker: 'choso', text: "He's not getting away." },
        { speaker: 'yuta', text: 'Naoya. You have a report to make.' },
        { speaker: 'naoya', text: 'What...?' },
        { speaker: 'yuta', text: 'Tell the higher-ups that Yuji Itadori is dead.' },
        { speaker: 'naoya', text: 'And if I do?' },
        { speaker: 'yuta', text: "I'll heal you with Reverse Cursed Technique." },
        { speaker: 'naoya', text: '...' },
        { speaker: 'choso', text: 'You expect me to just let him go?!' },
        { speaker: 'yuta', text: "This isn't your decision." }
      ];
    }

    // ==================== MISSION 4: YUJI VS. CHOSO (FLASHBACK) ====================
    getM4IntroLines() {
      return [
        { speaker: 'choso', text: 'You killed my brothers... Eso and Kechizu.' },
        { speaker: 'yuji', text: "I didn't want to fight them! Out of my way!" },
        { speaker: 'choso', text: 'As the eldest brother, I will avenge them right here.' }
      ];
    }

    getChosoBossBlackFlashReaction(phase, chainCount) {
      if (chainCount >= 3) {
        return { speaker: 'choso', text: 'Impossible... how does he keep landing Black Flash?!' };
      }
      if (phase >= 2) {
        return { speaker: 'choso', text: 'Ghhk—his blows are relentless... but my blood will heal!' };
      }
      return { speaker: 'choso', text: 'That impact...! Even so, blood returns to me.' };
    }

    getChosoBossPreAttackTaunt(phase) {
      if (phase === 1) {
        return this.pickRandom([
          { speaker: 'choso', text: 'My blood does not run dry, Itadori.' },
          { speaker: 'choso', text: 'How many hits can you endure before you collapse?' },
          { speaker: 'yuji', text: 'He heals every wound in seconds...!' }
        ]);
      }
      if (phase === 2) {
        return this.pickRandom([
          { speaker: 'choso', text: 'I am concentrating everything into this strike.' },
          { speaker: 'choso', text: 'Your punches hurt, but I will not fall before my brothers!' },
          { speaker: 'yuji', text: "I won't go down here!" }
        ]);
      }
      return this.pickRandom([
        { speaker: 'choso', text: 'Piercing Blood. This ends your fight, Yuji Itadori.' },
        { speaker: 'choso', text: 'You cannot outrun compressed blood at the speed of sound!' },
        { speaker: 'yuji', text: 'Just gotta... survive this!' }
      ]);
    }

    getChosoPhase2Transition() {
      return [
        { speaker: 'choso', text: 'You are tougher than I thought. Now I will focus.' },
        { speaker: 'yuji', text: 'Dammit... my hits barely slow him down!' }
      ];
    }

    getChosoPhase3Transition() {
      return [
        { speaker: 'choso', text: 'Convergence... Piercing Blood!' },
        { speaker: 'yuji', text: 'Here comes his fastest shot!' }
      ];
    }

    getM4MemoryLines() {
      return [
        { speaker: 'choso', text: 'What... is this?' },
        { speaker: 'choso', text: 'These memories...' },
        { speaker: 'choso', text: 'Why am I seeing this?' },
        { speaker: 'choso', text: 'That face...' },
        { speaker: 'choso', text: 'My younger brother...' },
        { speaker: 'choso', text: 'Yuji...?' }
      ];
    }

    getM4RefusalLines() {
      return [
        { speaker: 'yuji', text: 'What... are you doing?' },
        { speaker: 'choso', text: '...' },
        { speaker: 'yuji', text: 'Are you going to finish me off?' },
        { speaker: 'choso', text: "I can't..." },
        { speaker: 'yuji', text: 'What?' },
        { speaker: 'choso', text: "You're my younger brother." },
        { speaker: 'yuji', text: 'Your... brother?' },
        { speaker: 'choso', text: "I won't kill you." }
      ];
    }

    // ==================== MISSION 5: YUKI TSUKUMO VS. KENJAKU ====================
    getM5IntroLines() {
      return [
        { speaker: 'kenjaku', text: 'Your theories about the future of humanity are rather interesting.' },
        { speaker: 'yuki', text: "And you're still obsessed with experimenting on everyone else." },
        { speaker: 'kenjaku', text: 'Evolution requires sacrifice.' },
        { speaker: 'yuki', text: "Then let's see how well you handle a little extra mass." }
      ];
    }

    getStarRageChainLine(chainCount) {
      if (chainCount === 1) return { speaker: 'yuki', text: "How's that for virtual mass?" };
      if (chainCount === 2) return { speaker: 'kenjaku', text: 'That density... she ignores standard concepts!' };
      if (chainCount === 3) return { speaker: 'yuki', text: "Don't blink—I'm just warming up." };
      return { speaker: 'kenjaku', text: 'Tch! Even my reinforcement is cracking!' };
    }

    getKenjakuPreAttackTaunt(phase) {
      if (phase === 1) {
        return this.pickRandom([
          { speaker: 'kenjaku', text: 'A Special Grade sorcerer is always worth studying.' },
          { speaker: 'yuki', text: 'Save the lecture for someone who cares, Kenjaku.' },
          { speaker: 'kenjaku', text: 'Show me the limits of Star Rage.' }
        ]);
      }
      if (phase === 2) {
        return this.pickRandom([
          { speaker: 'kenjaku', text: 'Let us see how your mass fares against gravity itself.' },
          { speaker: 'yuki', text: 'Trying to pin me down? Cute.' },
          { speaker: 'kenjaku', text: 'Every step you take will feel heavier than the last.' }
        ]);
      }
      if (phase === 3) {
        return this.pickRandom([
          { speaker: 'kenjaku', text: 'Maximum Technique: Uzumaki. All my curses, concentrated into one!' },
          { speaker: 'yuki', text: 'Bring it on! My mass will punch right through!' },
          { speaker: 'kenjaku', text: 'Be swallowed by a thousand years of cursed energy!' }
        ]);
      }
      return this.pickRandom([
        { speaker: 'kenjaku', text: 'TRUE UZUMAKI! Every last curse—including Mahito—will crush you!' },
        { speaker: 'yuki', text: 'One touch from that Mahito orb and my soul is finished... Stay sharp!' },
        { speaker: 'kenjaku', text: 'No space to run. No room to breathe. Fall to Idle Transfiguration!' }
      ]);
    }

    getKenjakuPhase2Transition() {
      return [
        { speaker: 'kenjaku', text: 'Impressive. Time to alter the rules of this battlefield.' },
        { speaker: 'yuki', text: 'Gravity? You really have too many tricks up your sleeve.' }
      ];
    }

    getKenjakuPhase3Transition() {
      return [
        { speaker: 'kenjaku', text: 'Enough testing. Maximum Technique: Uzumaki!' },
        { speaker: 'yuki', text: "Now it's getting interesting!" }
      ];
    }

    getKenjakuPhase4Transition() {
      return [
        { speaker: 'kenjaku', text: 'How are you still standing?! Fine... I will end this with everything I have left!' },
        { speaker: 'kenjaku', text: 'TRUE UZUMAKI! Witness the extracted technique of Idle Transfiguration!' },
        { speaker: 'yuki', text: 'Whoa—that massive orb inside the vortex... I cannot let that touch me!' }
      ];
    }

    // ==================== LIMITLESS RUSH: GOJO VS. SUKUNA ====================
    getLimitlessIntroLines() {
      return [
        { speaker: 'sukuna', text: 'Your brain is fried, Satoru Gojo. You cannot even maintain Limitless passively anymore.' },
        { speaker: 'gojo', text: "Aw, worried about me? Don't worry—my Six Eyes are still wide open." },
        { speaker: 'sukuna', text: 'Let us see how long you survive without your precious barrier!' }
      ];
    }

    getLimitlessChainLine(stage) {
      if (stage === 1) return { speaker: 'gojo', text: 'Cursed Technique Lapse: Blue! Keep up, Sukuna!' };
      if (stage === 2) return { speaker: 'gojo', text: 'Cursed Technique Reversal: Red!' };
      if (stage === 3) return { speaker: 'sukuna', text: 'Tch—Imaginary Purple?! That wound refuses to heal cleanly!' };
      return { speaker: 'gojo', text: 'Hollow Technique: Purple!! Eat that, King of Curses!' };
    }

    getSukunaRushTaunt() {
      return this.pickRandom([
        { speaker: 'sukuna', text: 'Cleaves, Dismantles, stolen techniques—none of it will let you rest!' },
        { speaker: 'sukuna', text: 'Heal all you want. My Reverse Cursed Technique will outlast you.' },
        { speaker: 'gojo', text: 'Gotta keep moving... one World Cutting Slash and it is over!' },
        { speaker: 'sukuna', text: 'Show me everything the strongest sorcerer of the modern era has left!' }
      ]);
    }

    // ==================== CHAPTER 2 MISSION 1: THE UNSEALING ====================
    getC2M1UnsealLine() {
      return [
        { speaker: 'gojo', text: "Finally out of that Prison Realm... Now, let's start with you, Kenjaku!" }
      ];
    }

    getC2M1KenjakuReappearLine() {
      return [
        { speaker: 'kenjaku', text: 'Reversal Red? Still as reckless as ever, Satoru Gojo.' },
        { speaker: 'gojo', text: 'Tch—how did you survive that direct hit?!' }
      ];
    }

    getC2M1SukunaArriveLines() {
      return [
        { speaker: 'sukuna', text: 'Step back, Kenjaku. This one is mine.' },
        { speaker: 'gojo', text: 'Sukuna! Looks like you changed vessels too...' },
        { speaker: 'sukuna', text: 'Ordinary slashes will not touch your Infinity. Let us see how you handle Domain Amplification!' }
      ];
    }

    getC2M1SoulStrikeReaction() {
      return this.pickRandom([
        { speaker: 'sukuna', text: 'Ghh...! A direct blow straight to the soul?!' },
        { speaker: 'gojo', text: "That's a Soul Strike! Feel that?!" },
        { speaker: 'sukuna', text: 'Do not get carried away, brat!' }
      ]);
    }

    getC2M1SukunaTaunt() {
      return this.pickRandom([
        { speaker: 'sukuna', text: 'Domain Amplification neutralizes your Infinity on contact!' },
        { speaker: 'gojo', text: 'Come on then—ordinary attacks will never reach me!' },
        { speaker: 'sukuna', text: 'Let us test how fast your Six Eyes can react!' }
      ]);
    }

    getC2M1ShrineWarning() {
      return [
        { speaker: 'sukuna', text: 'Enough games. Domain Expansion: Malevolent Shrine!' },
        { speaker: 'gojo', text: 'A Domain?! Press [SPACE] 30 times to force a Domain Clash!' }
      ];
    }

    getC2M1ShrineClashSuccess() {
      return [
        { speaker: 'gojo', text: 'Domain Clash! Malevolent Shrine cancelled!' },
        { speaker: 'sukuna', text: 'Tch! You matched the expansion just in time!' }
      ];
    }

    getC2M1ShrineClashFail() {
      return [
        { speaker: 'sukuna', text: 'Too slow! Be shredded by Malevolent Shrine—Infinity cannot save you inside my Domain!' },
        { speaker: 'gojo', text: 'Ghh...! Those slashes tore right through!' }
      ];
    }

    getC2M1StaggerLines() {
      return [
        { speaker: 'sukuna', text: 'Tch... That Soul Strike pushed me back.' },
        { speaker: 'gojo', text: 'Already staggered at half strength, King of Curses? We are just warming up.' },
        { speaker: 'sukuna', text: 'Do not misunderstand. Next time, I will not hold back my true arsenal.' }
      ];
    }

    // ==================== CHAPTER 2 MISSION 2: THE ADAPTATION ====================
    getC2M2RecoverLines() {
      return [
        { speaker: 'sukuna', text: 'Not bad... You actually managed to stagger me, Satoru Gojo.' },
        { speaker: 'gojo', text: 'Still standing? Let us keep going then!' },
        { speaker: 'sukuna', text: 'With pleasure. Eight-Handled Sword Divergent Sila Divine General—Mahoraga!' }
      ];
    }

    getC2M2SummonLines() {
      return [
        { speaker: 'gojo', text: 'Mahoraga?! So you ARE planning to use it to adapt to my Infinity!' },
        { speaker: 'sukuna', text: 'Three spins of the wheel. Strike my soul to delay it if you can!' }
      ];
    }

    getC2M2SpinLine(spins) {
      if (spins === 1) return { speaker: 'gojo', text: 'Tch—the Dharma Wheel just spun once! (1 / 3)' };
      if (spins === 2) return { speaker: 'sukuna', text: 'Two spins. Only one more turn until your Infinity is worthless!' };
      return { speaker: 'sukuna', text: 'Three spins complete. Now witness adaptation!' };
    }

    getC2M2AdaptDemoLines() {
      return [
        { speaker: 'gojo', text: 'Three spins... Wait—what is Mahoraga doing?!' },
        { speaker: 'gojo', text: 'Ghh?! That slash just cut straight through my Infinity!' }
      ];
    }

    getC2M2SukunaLearnLines() {
      return [
        { speaker: 'sukuna', text: 'Magnificent, Mahoraga! That is the exact model I needed.' },
        { speaker: 'sukuna', text: 'Not targeting you, Satoru Gojo—targeting the space you exist within. World Cutting Slash is mine!' },
        { speaker: 'gojo', text: 'Sukuna copied it?! I have to dodge that at all costs!' }
      ];
    }

    getC2M2SoulStrikeReaction(reversed = false) {
      if (reversed) {
        return this.pickRandom([
          { speaker: 'gojo', text: 'Soul Strike! Knocked Mahoraga’s adaptation wheel back a spin!' },
          { speaker: 'sukuna', text: 'Tch! Disrupting my soul delayed the adaptation?!' }
        ]);
      }
      return this.pickRandom([
        { speaker: 'sukuna', text: 'Ghh...! Another direct hit to the soul!' },
        { speaker: 'gojo', text: 'Right on target! Keep pushing him back!' }
      ]);
    }

    getC2M2LimitlessChainLine(stage) {
      if (stage === 1) return { speaker: 'gojo', text: 'Cursed Technique Lapse: Blue!' };
      if (stage === 2) return { speaker: 'gojo', text: 'Cursed Technique Reversal: Red!' };
      if (stage === 3) return { speaker: 'gojo', text: 'Imaginary Technique: Purple!' };
      return { speaker: 'sukuna', text: 'Ghh—Hollow Purple?! Even with Mahoraga here, that output is monstrous!' };
    }

    getC2M2StaggerLines() {
      return [
        { speaker: 'sukuna', text: 'Ugh...! Pushing me back this far even with Mahoraga...' },
        { speaker: 'gojo', text: "That's 25% left, King of Curses. Ready to call it?" },
        { speaker: 'sukuna', text: 'Do not mistake a temporary stagger for victory, Satoru Gojo.' }
      ];
    }

    getC2M2Taunt(isMahoragaTurn, worldSlashUnlocked) {
      if (isMahoragaTurn) {
        return this.pickRandom([
          { speaker: 'sukuna', text: 'Advance, Mahoraga! Let its blade test your Infinity!' },
          { speaker: 'gojo', text: "Infinity blocks Mahoraga's orbs—just watch the wheel!" }
        ]);
      }
      if (worldSlashUnlocked) {
        return this.pickRandom([
          { speaker: 'sukuna', text: 'Your Infinity means nothing now. Brace for World Cutting Slash!' },
          { speaker: 'gojo', text: 'Watch his hands... World Cutting Slash or Domain Amplification!' }
        ]);
      }
      return this.pickRandom([
        { speaker: 'sukuna', text: 'Domain Amplification! Let us see how long you hold out!' },
        { speaker: 'gojo', text: 'Land Soul Strikes to keep that wheel from turning three times!' }
      ]);
    }

    // ==================== CHAPTER 2 MISSION 3: MELANCHOLY BATTLE ====================
    getC2M3IntroLines() {
      return [
        { speaker: 'gojo', text: "Wait... Mahoraga's wheel... Ten Shadows wasn't Sukuna's technique before." },
        { speaker: 'gojo', text: 'That face beneath the markings... No. It cannot be...' },
        { speaker: 'gojo', text: 'Megumi Fushiguro is Sukuna’s vessel.' },
        { speaker: 'gojo', text: 'If I fight all out and destroy his body, Megumi will die permanently.' },
        { speaker: 'gojo', text: 'I cannot kill him. I have to weaken Sukuna’s hold on Megumi’s soul first.' },
        { speaker: 'sukuna', text: 'Finally put the pieces together, Satoru Gojo? Hold back if you wish—it will cost you your life.' }
      ];
    }

    getC2M3SoulStrikeReaction(weakenedNow = false) {
      if (weakenedNow) {
        return {
          speaker: 'gojo',
          text: 'Sukuna’s hold on Megumi’s soul is cracking... Now I can safely use Limitless!'
        };
      }
      return this.pickRandom([
        { speaker: 'gojo', text: 'Hang in there, Megumi... I am separating him from you!' },
        { speaker: 'sukuna', text: 'A gentler blow meant to reach the boy inside me? How pathetic.' },
        { speaker: 'gojo', text: 'One more Soul Strike... keep chipping away at his control.' }
      ]);
    }

    getC2M3LimitlessUnlockNotice() {
      return {
        speaker: 'gojo',
        text: "Sukuna's control over Megumi is weakened enough! LIMITLESS is now unlocked!"
      };
    }

    getC2M3SukunaTaunt(limitlessReady) {
      if (limitlessReady) {
        return this.pickRandom([
          { speaker: 'sukuna', text: 'Stopped holding back? Show me your Limitless then, Satoru Gojo!' },
          { speaker: 'gojo', text: 'Just a little more... Hang on, Megumi.' }
        ]);
      }
      return this.pickRandom([
        { speaker: 'sukuna', text: 'Your hesitation makes your strikes dull.' },
        { speaker: 'gojo', text: 'Limitless is too dangerous while his grip on Megumi is strong... Use Soul Strike!' }
      ]);
    }

    getC2M3TwistSurviveLines() {
      return [
        { speaker: 'sukuna', text: 'Claiming victory already... without realizing how space itself was severed?' },
        { speaker: 'gojo', text: 'Wha—?! You are still standing?! I cannot move—!' }
      ];
    }

    getC2M3DeathLines() {
      return [
        { speaker: 'sukuna', text: 'An expanded target—not you, Satoru Gojo, but the very world your Infinity occupies.' },
        { speaker: 'gojo', text: '...Megumi... Sorry... I left the rest... to them...' }
      ];
    }
  }

  global.Game = global.Game || {};
  global.Game.DialogueManager = DialogueManager;
})(window);
