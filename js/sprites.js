(function (global) {
  'use strict';

  /**
   * Procedural crisp pixel-art sprite renderer.
   * Uses integer pixel-grid blocks for crisp retro aesthetics.
   */
  const Sprites = {
    // Draw a 2D string grid with a color palette map
    drawGrid(ctx, grid, palette, cx, cy, scale, opts = {}) {
      const rows = grid.length;
      const cols = grid[0].length;
      const ox = Math.round(cx - (cols * scale) / 2);
      const oy = Math.round(cy - (rows * scale) / 2);

      ctx.save();
      if (opts.flipX) {
        ctx.translate(cx * 2, 0);
        ctx.scale(-1, 1);
      }
      if (opts.alpha !== undefined) {
        ctx.globalAlpha = opts.alpha;
      }

      for (let r = 0; r < rows; r++) {
        const row = grid[r];
        for (let c = 0; c < cols; c++) {
          const ch = row[c];
          if (ch === '.' || ch === ' ') continue;
          const color = opts.tint || palette[ch];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
        }
      }
      ctx.restore();
    },

    // ==================== SOUL HEART (Player in Bullet Hell) ====================
    drawSoul(ctx, x, y, scale, state = {}) {
      const grid = [
        '..RR..RR..',
        '.RRRRRRRR.',
        'RRRRRRRRRR',
        'RRRRRRRRRR',
        'RRRRRRRRRR',
        '.RRRRRRRR.',
        '..RRRRRR..',
        '...RRRR...',
        '....RR....'
      ];
      const palette = {
        R: state.hurtFlash
          ? '#ffffff'
          : state.defending
          ? '#38bdf8'
          : state.gojo
          ? '#38bdf8'
          : state.yuki
          ? '#facc15'
          : state.choso
          ? '#b91c1c'
          : state.sukuna
          ? '#b91c1c'
          : '#ff2957'
      };
      ctx.save();
      if (state.infinity) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.95)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(Math.round(x), Math.round(y), 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.fill();
      }
      if ((state.sukuna || state.choso || state.yuki || state.gojo) && !state.defending && !state.infinity) {
        ctx.strokeStyle = state.gojo
          ? 'rgba(56, 189, 248, 0.8)'
          : state.yuki
          ? 'rgba(249, 115, 22, 0.85)'
          : state.choso
          ? 'rgba(239, 68, 68, 0.8)'
          : 'rgba(255, 30, 60, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(x), Math.round(y), 13, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (state.defending) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(x), Math.round(y), 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      this.drawGrid(ctx, grid, palette, x, y, scale);

      // Precision hitbox indicator when holding Shift
      if (state.precision) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
        ctx.strokeStyle = '#ff2957';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
      }
      ctx.restore();
    },

    // ==================== MAHITO SPRITES ====================
    drawMahito(ctx, x, y, phase, expr, time, hitFlash) {
      const bob = Math.round(Math.sin(time * (phase === 3 ? 4.8 : phase === 2 ? 3.8 : 2.6)) * 4);
      const px = 4; // 4x4 canvas pixels per sprite pixel
      const tint = hitFlash ? '#ffffff' : null;

      ctx.save();
      if (phase === 1) {
        this._drawMahitoPhase1(ctx, x, y + bob, px, expr, time, tint);
      } else if (phase === 2) {
        this._drawMahitoPhase2(ctx, x, y + bob, px, expr, time, tint);
      } else {
        this._drawMahitoPhase3(ctx, x, y + bob, px, expr, time, tint);
      }
      ctx.restore();
    },

    _drawMahitoPhase1(ctx, cx, cy, px, expr, time, tint) {
      // Hair: dusty slate-teal, Skin: pale lavender, Stitches: dark violet-black
      const p = {
        H: '#5d7c91', // hair
        h: '#3e5466', // hair shadow
        S: '#d9d4e8', // pale skin
        s: '#a99fc2', // skin shadow
        X: '#1c1429', // stitch / dark outline
        W: '#ffffff', // eye white
        E: expr === 'attack' ? '#ff3b7f' : '#8b5cf6', // iris
        M: expr === 'smug' ? '#ff6b9d' : '#2b1b3d',
        C: '#1a1626', // dark robe
        c: '#2d2542', // robe fold
        B: '#6d28d9'  // cursed accent
      };

      const body = [
        '......HHHHHH......',
        '....HHHHHHHHHH....',
        '...HHHhhHHhhHHH...',
        '..HHHhSSSSSShHHH..',
        '..HHSSSSSSSSSSHH..',
        '..HHSSXSSSSXSSHH..',
        '..HHSSWEssEWSSHH..',
        '...HSSsXXXXsSSH...',
        '...HSSSMMMMSSSH...',
        '....SSsXXXXsSS....',
        '.....CCCCCCCC.....',
        '...CCcCCCCCCcCC...',
        '..CCcCCCCCCCCcCC..',
        '.CC..CCCCCCCC..CC.',
        '.S...CCcBBcCC...S.',
        '.....CCCCCCCC.....',
        '....CCc....cCC....',
        '....CC......CC....'
      ];

      // Subtle animated floating cursed orbs beside hands
      const orbOff = Math.round(Math.sin(time * 5) * 4);
      if (!tint) {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
        ctx.beginPath();
        ctx.arc(cx - 42, cy + 16 + orbOff, 10, 0, Math.PI * 2);
        ctx.arc(cx + 42, cy + 16 - orbOff, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      this.drawGrid(ctx, body, p, cx, cy, px, { tint });

      // Extra face expression details
      if (!tint) {
        const ox = Math.round(cx - (18 * px) / 2);
        const oy = Math.round(cy - (18 * px) / 2);
        if (expr === 'hit') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ox + 6 * px, oy + 6 * px, px * 2, px);
          ctx.fillRect(ox + 10 * px, oy + 6 * px, px * 2, px);
        } else if (expr === 'smug') {
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(ox + 7 * px, oy + 8 * px, px * 4, px);
        }
      }
    },

    _drawMahitoPhase2(ctx, cx, cy, px, expr, time, tint) {
      // Evolved Mahito: wider monstrous winged transfigured form
      const p = {
        H: '#5d7c91',
        h: '#35495c',
        S: '#d2c9e8',
        s: '#8d7cb5',
        X: '#120a1c',
        E: '#ff2e93',
        W: '#fef08a',
        C: '#1f1433',
        c: '#3c2163',
        P: '#a855f7', // purple transfigured flesh
        p: '#6b21a8',
        B: '#f43f5e'
      };

      const body = [
        'PP......HHHHHH......PP',
        'PPP...HHHHHHHHHH...PPP',
        '.PPp.HHHhhHHhhHHH.pPP.',
        '..PPPHHhSSSSSShHHPPP..',
        '...PPHSSSSSSSSSSHPP...',
        '..PP.HSSXSSSSXSSH.PP..',
        '.PP..HSSWEssEWSSH..PP.',
        'PP....SSsXXXXsSS....PP',
        'P.....SSWWWWWWSS.....P',
        '......SSsXXXXsSS......',
        '....PPPCCCCCCCCPPP....',
        '..PPp.CCcPPPPcCC.pPP..',
        '.PP...CCcCCCCcCC...PP.',
        'PP....CCCCCCCCCC....PP',
        'B....CCc..BB..cCC....B',
        '....CCc........cCC....',
        '...CC............CC...',
        '..PP..............PP..'
      ];

      if (!tint) {
        const pulse = 0.25 + 0.15 * Math.sin(time * 7);
        ctx.fillStyle = `rgba(168, 85, 247, ${pulse})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 62, 0, Math.PI * 2);
        ctx.fill();
      }

      this.drawGrid(ctx, body, p, cx, cy, px, { tint });
    },

    _drawMahitoPhase3(ctx, cx, cy, px, expr, time, tint) {
      // Instant Spirit Body of Distorted Killing (True Form)
      const p = {
        A: '#2a2438', // dark armor plates
        a: '#151021', // deep armor shadow
        L: '#4a3d66', // armor highlight
        S: '#c4b5e6', // pale stitched mask
        X: '#0b0712', // stitches / void
        E: '#ff1e56', // glowing red-violet eyes
        P: '#c084fc', // cursed energy core
        p: '#7e22ce',
        B: '#fb7185'
      };

      const body = [
        '....LL..........LL....',
        '...LAA...AAAA...AAL...',
        '..LAA..AAAAAAAA..AAL..',
        '..AA..AAASSSSAAA..AA..',
        '.AA..AASXXXXXXSAA..AA.',
        '.AA..AASEESSSEESAA..AA.',
        '.AA..AASXXSSXXSAA..AA.',
        '..AA..AAXSSSSXAA..AA..',
        '...AA..AAAAAAAA..AA...',
        '..LLAAAAAAAAAAAAAALL..',
        '.LAAaAAAPPPPPAAAaAAL.',
        'LAA..AAAAppppAAAA..AAL',
        'AA...AAAAABBBAAAA...AA',
        'P....AAaAAAAAAaAA....P',
        '.....AAa..AA..aAA.....',
        '....AAa...AA...aAA....',
        '...AA............AA...',
        '..LL..............LL..'
      ];

      if (!tint) {
        const pulse = 0.3 + 0.2 * Math.sin(time * 9);
        ctx.strokeStyle = `rgba(192, 132, 252, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 66 + Math.sin(time * 6) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      this.drawGrid(ctx, body, p, cx, cy, px, { tint });
    },

    // ==================== YUJI ITADORI SPRITES ====================
    drawYujiAttack(ctx, cx, cy, scale, pose = 'windup', isBlackFlash = false) {
      // pose: 'windup', 'punch', 'victory'
      const p = {
        H: '#ff7aa2', // pink spiky hair
        h: '#c94c76', // hair shadow
        U: '#171524', // jujutsu uniform
        u: '#2b2640', // uniform highlight
        R: '#d92638', // iconic red hoodie collar
        S: '#f5c7a9', // skin
        s: '#d19a7a', // skin shadow
        E: '#38bdf8', // cursed energy blue
        e: '#7dd3fc',
        B: isBlackFlash ? '#ff1e3c' : '#38bdf8',
        K: '#09050a'  // black flash core
      };

      if (pose === 'windup') {
        const grid = [
          '....HHHHH.......',
          '..HHHHHHHHH.....',
          '..HHhhHHHHH.....',
          '...SSSSSSSS.....',
          '...SSKSKSSS.....',
          '...RRRRRRRR.....',
          '..UUUUUUUUUU....',
          '.UUuUUUUUUuUU...',
          '.UU.UUUUUU.SS...',
          '....UUUUUU.BB...',
          '...UUU..UUUee...',
          '...UU....UU.....',
          '..UUU....UUU....'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else if (pose === 'punch') {
        const grid = [
          '.....HHHHH..........',
          '...HHHHHHHHH........',
          '...HHhhHHHHH........',
          '....SSSSSSSS........',
          '....SSKSKSSS........',
          '....RRRRRRRR........',
          '..UUUUUUUUUUUU......',
          '.UUuUUUUUUUUUUUUBB..',
          'SS..UUUUUUUUUUUUBKKB',
          '....UUUUUU......BBBB',
          '...UUU..UUU.........',
          '..UUU....UUU........'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else {
        // Victory standing pose
        const grid = [
          '....HHHHH.....',
          '..HHHHHHHHH...',
          '..HHhhHHHHH...',
          '...SSSSSSSS...',
          '...SSKSKSSS...',
          '...RRRRRRRR...',
          '..UUUUUUUUUU..',
          '.UUuUUUUUUuUU.',
          '.SS.UUUUUU.SS.',
          '....UUUUUU....',
          '...UUU..UUU...',
          '...UU....UU...',
          '..UUU....UUU..'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      }
    },

    // ==================== RYOMEN SUKUNA SPRITES ====================
    drawSukunaAttack(ctx, cx, cy, scale, pose = 'windup', isBlackFlash = false) {
      // Slicked-back pink hair, dark tattoo marks, dark-crimson kimono, menacing crimson aura
      const p = {
        H: '#fb7185', // slicked pink hair
        h: '#be123c', // hair shadow
        S: '#f3d2c1', // pale skin
        T: '#120912', // Sukuna tattoo markings & sash
        E: '#ff1e3c', // glowing crimson eyes / slash aura
        W: '#f8fafc', // outer kimono
        w: '#cbd5e1', // kimono shadow
        K: '#18101c', // dark inner robe
        R: '#991b1b', // crimson obi/blood accent
        B: isBlackFlash ? '#ff1e3c' : '#dc2626'
      };

      ctx.save();
      // Menacing crimson-black aura pulse behind Sukuna
      ctx.fillStyle = isBlackFlash ? 'rgba(255, 30, 60, 0.35)' : 'rgba(185, 28, 28, 0.24)';
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 9, 0, Math.PI * 2);
      ctx.fill();

      if (pose === 'dismantle') {
        const grid = [
          '....HHHHH...........',
          '...HHHHHHH..........',
          '...HHhHHHH..........',
          '....SSSSSS..........',
          '....STETES..........',
          '....SSTTSS..........',
          '..WWWWWWWWWW........',
          '.WWwKKKKKKwWWWW.....',
          '.W.TKKKKKKT..SSSEEE.',
          '....TTTTTT.....EE...',
          '...KKKKKKKK.........',
          '..KKK....KKK........',
          '..KK......KK........'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else if (pose === 'punch') {
        const grid = [
          '.....HHHHH..........',
          '....HHHHHHH.........',
          '....HHhHHHH.........',
          '.....SSSSSS.........',
          '.....STETES.........',
          '.....SSTTSS.........',
          '..WWWWWWWWWWWW......',
          '.WWwKKKKKKKKKKKKBB..',
          'TT..KKKKKKKKKKKKBTKB',
          '....TTTTTT......BBBB',
          '...KKK..KKK.........',
          '..KKK....KKK........'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else if (pose === 'windup') {
        const grid = [
          '....HHHHH.......',
          '...HHHHHHH......',
          '...HHhHHHH......',
          '....SSSSSS......',
          '....STETES......',
          '....SSTTSS......',
          '..WWWWWWWWWW....',
          '.WWwKKKKKKwWW...',
          '.TT.KKKKKK.TT...',
          '....TTTTTT.BB...',
          '...KKK..KKKEE...',
          '...KK....KK.....',
          '..KKK....KKK....'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else {
        // Victory standing pose (arms folded / menacing)
        const grid = [
          '....HHHHH.....',
          '...HHHHHHH....',
          '...HHhHHHH....',
          '....SSSSSS....',
          '....STETES....',
          '....SSTTSS....',
          '..WWWWWWWWWW..',
          '.WWwKKKKKKwWW.',
          '.TT.RRRRRR.TT.',
          '....TTTTTT....',
          '...KKK..KKK...',
          '...KK....KK...',
          '..KKK....KKK..'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      }
      ctx.restore();
    },

    // ==================== DIALOGUE PORTRAITS ====================
    drawPortrait(ctx, speaker, phase, x, y, size) {
      const px = Math.floor(size / 12);
      if (speaker === 'sukuna') {
        const p = {
          H: '#fb7185',
          h: '#be123c',
          S: '#f3d2c1',
          T: '#120912',
          E: '#ff1e3c',
          W: '#e2e8f0',
          R: '#991b1b'
        };
        const g = [
          '..HHHHHHHH..',
          '.HHHHHHHHHH.',
          '.HHhhHHhhHH.',
          '.TSSSSSSSSS.',
          '.STESSSSETS.',
          '.SSTSSSSSTS.',
          '..SSSSSSSS..',
          '..SSTTTTSS..',
          '..WWWWWWWW..',
          '.WWWRRRRWWW.',
          '.WWWRRRRWWW.',
          '............'
        ];
        this.drawGrid(ctx, g, p, x, y, px);
      } else if (speaker === 'yuki') {
        const p = {
          H: '#fde047', // long blonde hair
          h: '#ca8a04', // hair shadow
          S: '#f6d5be',
          E: '#92400e',
          W: '#f8fafc', // high-collar white jacket
          U: '#1e1b2e', // dark top
          G: '#f97316'  // star rage orange accent
        };
        const g = [
          '..HHHHHHHH..',
          '.HHHHHHHHHH.',
          '.HHhhHHhhHH.',
          '.HSSSSSSSSh.',
          '.HSESSSSESh.',
          '.HSSSSSSSSh.',
          '.hSSSSSSSSh.',
          '.hWWWWWWWWh.',
          '.WWUUUUUUWW.',
          '.WWUGGGGUWW.',
          '..UUUUUUUU..',
          '............'
        ];
        this.drawGrid(ctx, g, p, x, y, px);
      } else if (speaker === 'kenjaku') {
        const p = {
          H: '#181424', // dark flowing hair
          S: '#f2d3c2',
          X: '#09050a', // forehead stitch scar
          E: phase >= 2 ? '#a78bfa' : '#1e1b4b',
          R: '#312e81', // dark indigo robe
          G: '#ca8a04'  // gold kasaya sash
        };
        const g = [
          '..HHHHHHHH..',
          '.HHHHHHHHHH.',
          '.HSSSSSSSSS.',
          '.HSXXXXXXSS.',
          '.HSEESSSSES.',
          '..SSSSSSSS..',
          '..SSKKKKSS..',
          '..RRRRRRRR..',
          '.RRGGGGGRRR.',
          '.RRRRRRRRRR.',
          '.RRRRRRRRRR.',
          '............'
        ];
        p.K = '#64748b';
        this.drawGrid(ctx, g, p, x, y, px);
      } else if (speaker === 'choso') {
        const p = {
          H: '#181424', // dark spiky hair / buns
          S: '#ead3c5', // pale skin
          M: '#4c1d95', // purple blood mark across nose
          E: '#1f162e',
          F: '#cbd5e1', // cream/grey scarf
          R: '#991b1b', // crimson blood
          U: '#271e38'  // purple-black robe
        };
        const g = [
          '.HH......HH.',
          '.HHHHHHHHHH.',
          '..HHHHHHHH..',
          '..SSSSSSSS..',
          '..SESSSSES..',
          '..SMMMMMMS..',
          '..SSSSSSSS..',
          '..FFFFFFFF..',
          '.FFFFRRFFFF.',
          '.UUUUUUUUUU.',
          '.UUUUUUUUUU.',
          '............'
        ];
        this.drawGrid(ctx, g, p, x, y, px);
      } else if (speaker === 'naoya') {
        const p = {
          H: '#eab308', // blond undercut
          h: '#854d0e', // dark undercut shadow
          S: '#f5d6c3',
          E: phase >= 2 ? '#38bdf8' : '#1e293b',
          K: '#1e1b2e', // dark kimono
          W: '#e2e8f0'
        };
        const g = [
          '..HHHHHHHH..',
          '.HHHHHHHHHH.',
          '.hhHHHHHHhh.',
          '.hSSSSSSSSh.',
          '..SESSSSES..',
          '..SSSSSSSS..',
          '..SSKKKKSS..',
          '...SSSSSS...',
          '..KKWWWWKK..',
          '.KKKWWWWKKK.',
          '.KKKWWWWKKK.',
          '............'
        ];
        this.drawGrid(ctx, g, p, x, y, px);
      } else if (speaker === 'yuta') {
        const p = {
          H: '#181c2e', // dark navy hair
          h: '#0e111d',
          S: '#f4d7c4', // pale skin
          E: '#1e293b', // dark calm eyes
          W: '#f8fafc', // white uniform collar
          w: '#cbd5e1',
          B: '#38bdf8'  // blue cursed aura
        };
        const g = [
          '..HHHHHHHH..',
          '.HHHHHHHHHH.',
          '.HHhhHHhhHH.',
          '.HSSSSSSSSS.',
          '.SSEESSSSES.',
          '..SSSSSSSS..',
          '..SSKKKKSS..',
          '..SSSSSSSS..',
          '..WWWWWWWW..',
          '.WWwWWWWwWW.',
          '.WWWWBBWWWW.',
          '............'
        ];
        // K fallback inside Yuta portrait map
        p.K = '#64748b';
        this.drawGrid(ctx, g, p, x, y, px);
      } else if (speaker === 'gojo') {
        const p = {
          H: '#f8fafc',
          h: '#cbd5e1',
          S: '#fde4d8',
          B: '#09090b',
          E: '#38bdf8',
          U: '#0f172a'
        };
        const g = [
          '..HHHHHHHH..',
          '.HHHHHHHHHH.',
          '.HHhhHHhhHH.',
          '.HSSSSSSSSS.',
          '.SBBBBBBBBS.',
          '.SBEEBBEEBS.',
          '..SSSSSSSS..',
          '..SSBBBBSS..',
          '..UUUUUUUU..',
          '.UUUUUUUUUU.',
          '.UUUUUUUUUU.',
          '............'
        ];
        this.drawGrid(ctx, g, p, x, y, px);
      } else if (speaker === 'yuji') {
        const p = {
          H: '#ff7aa2',
          h: '#c94c76',
          S: '#f5c7a9',
          K: '#14101a',
          W: '#ffffff',
          R: '#e11d48',
          U: '#1b1829'
        };
        const g = [
          '..HHHHHHHH..',
          '.HHHHHHHHHH.',
          '.HHhhHHhhHH.',
          '.HSSSSSSSSS.',
          '.SSKSSSSKSS.',
          '.SSWSSSSWSS.',
          '..SSSSSSSS..',
          '..SSKKKKSS..',
          '..RRRRRRRR..',
          '.UUUUUUUUUU.',
          '.UUUUUUUUUU.',
          '............'
        ];
        this.drawGrid(ctx, g, p, x, y, px);
      } else {
        const p = {
          H: phase === 3 ? '#2a2438' : '#5d7c91',
          S: phase === 3 ? '#c4b5e6' : '#d9d4e8',
          X: '#120a1c',
          E: phase === 1 ? '#8b5cf6' : '#ff2e93',
          W: '#ffffff',
          P: '#a855f7'
        };
        const g = [
          '..HHHHHHHH..',
          '.HHHHHHHHHH.',
          '.HHSSSSSSHH.',
          '.HSXSSSSXSH.',
          '.HSWEXXEWS..',
          '..SSXXXXSS..',
          '..SSWWWWSS..',
          '...SSXXSS...',
          '..PPPPPPPP..',
          '.PPPPPPPPPP.',
          '.PPPPPPPPPP.',
          '............'
        ];
        this.drawGrid(ctx, g, p, x, y, px);
      }
    },

    // ==================== PROJECTILE SPRITES ====================
    drawIdleHand(ctx, x, y, angle, scale, enraged) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle);
      const p = {
        P: enraged ? '#d946ef' : '#a855f7',
        p: '#581c87',
        S: '#e9d5ff',
        X: '#1e102e'
      };
      const g = [
        '..S..S..S..',
        '..P..P..P..',
        'S.P..P..P.S',
        'P.PPPPPPP.P',
        '.PPPPPPPPP.',
        '.PPPXXXPPP.',
        '..PPPPPPP..',
        '..ppPPPpp..',
        '...ppppp...'
      ];
      this.drawGrid(ctx, g, p, 0, 0, scale);
      ctx.restore();
    },

    drawTransfiguredHuman(ctx, x, y, scale, pulse) {
      const p = {
        S: '#c4b5fd',
        P: '#7e22ce',
        X: '#120a1c',
        E: pulse > 0 ? '#ff2e93' : '#f43f5e'
      };
      const g = [
        '..PPPPPP..',
        '.PPSSSSPP.',
        'PPSXSSXSPP',
        'PPSEEEESPP',
        'PPSXXXXSPP',
        '.PPSSSSPP.',
        '..P.PP.P..',
        '.P......P.'
      ];
      this.drawGrid(ctx, g, p, x, y, scale);
    },

    // ==================== YUTA OKKOTSU & RIKA ====================
    drawYuta(ctx, cx, cy, phase, expr, time, hitFlash) {
      const bob = Math.round(Math.sin(time * (phase === 3 ? 4.2 : 2.6)) * 3);
      const tint = hitFlash ? '#ffffff' : null;

      ctx.save();
      // Draw Rika behind Yuta in Phase 2 & 3
      if (phase >= 2) {
        this._drawRikaBehind(ctx, cx, cy - 18, phase, time, tint);
      }

      const px = 4;
      const p = {
        H: '#161a2b', // dark messy hair
        h: '#0c0f1a',
        S: '#f3d4c2', // skin
        E: expr === 'attack' ? '#38bdf8' : '#1e293b',
        W: '#f8fafc', // white jujutsu coat
        w: '#cbd5e1', // coat shadow
        D: '#171923', // dark pants/undershirt
        K: '#e2e8f0', // katana steel
        C: '#38bdf8'  // blue-white cursed energy on blade
      };

      const body = [
        '.....HHHHHH.......',
        '....HHHHHHHH......',
        '...HHhHHHHhHH.....',
        '...HSSSSSSSSHH....',
        '...SSEESSSSES.....',
        '....SSSSSSSS......',
        '.....DDDDDD.......',
        '...WWWWWWWWWW.....',
        '..WWwWWWWWWwWW..CC',
        '.WW..WWWWWW..WWCKK',
        '.S...WWWWWW...CKK.',
        '.....WWWWWW..CK...',
        '....WWWWWWWW.D....',
        '....WWw..wWW......',
        '.....DD..DD.......',
        '.....DD..DD.......',
        '....DDD..DDD......'
      ];

      if (!tint) {
        const pulse = 0.22 + 0.12 * Math.sin(time * 5);
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        ctx.beginPath();
        ctx.arc(cx, cy + bob, 54, 0, Math.PI * 2);
        ctx.fill();
      }

      this.drawGrid(ctx, body, p, cx, cy + bob, px, { tint });
      ctx.restore();
    },

    _drawRikaBehind(ctx, cx, cy, phase, time, tint) {
      const floatY = Math.round(Math.sin(time * 3.1) * 6);
      const px = phase === 3 ? 6 : 5;
      const p = {
        R: '#1a0f26', // dark cursed body
        r: '#0c0614', // deep shadow
        M: '#e2d9f3', // pale mask
        m: '#a78bfa',
        E: phase === 3 ? '#ff1e3c' : '#f472b6', // glowing monstrous eye
        T: '#ffffff', // teeth
        A: '#6d28d9'  // aura rim
      };

      const grid = [
        '....AA......AA....',
        '...ARRA....ARRA...',
        '..ARRMMMMMMMRRRA..',
        '.ARRMmmEEmmMMMRRA.',
        '.ARRMMmTTmMMMMRRA.',
        'ARRrRRRRRRRRRRrRRA',
        'AR..RRRRRRRRRR..RA',
        'R...RRRRRRRRRR...R',
        '....RRRrrrrRRR....',
        '...RRR......RRR...',
        '..AA..........AA..'
      ];

      ctx.save();
      ctx.globalAlpha = phase === 3 ? 0.92 : 0.75;
      this.drawGrid(ctx, grid, p, cx, cy - 22 + floatY, px, { tint });
      ctx.restore();
    },

    drawKatanaWave(ctx, x, y, angle, scale) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle);
      const p = {
        B: '#38bdf8',
        W: '#ffffff',
        C: '#0284c7'
      };
      const g = [
        '..CC..',
        '.CBB..',
        'CBBW..',
        'CBBWW.',
        'CBBWW.',
        'CBBW..',
        '.CBB..',
        '..CC..'
      ];
      this.drawGrid(ctx, g, p, 0, 0, scale);
      ctx.restore();
    },

    drawRikaClaw(ctx, x, y, angle, scale) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle);
      const p = {
        R: '#2e1065',
        D: '#090314',
        P: '#c084fc',
        W: '#f8fafc'
      };
      const g = [
        '..W..W..W..',
        '..P..P..P..',
        'W.R..R..R.W',
        'P.RRRRRRR.P',
        '.RRRRDRRRR.',
        '..RRDDDRR..',
        '...DDDDD...'
      ];
      this.drawGrid(ctx, g, p, 0, 0, scale);
      ctx.restore();
    },

    drawYujiKneeling(ctx, cx, cy, scale) {
      const p = {
        H: '#ff7aa2',
        h: '#c94c76',
        U: '#171524',
        R: '#d92638',
        S: '#f5c7a9',
        K: '#09050a'
      };
      const g = [
        '....HHHHH.....',
        '..HHHHHHHHH...',
        '..HHhhHHHHH...',
        '...SSSSSSSS...',
        '...SSKSKSSS...',
        '...RRRRRRRR...',
        '..UUUUUUUUUU..',
        '.SSUUUUUUUUSS.',
        '...UUUUUUUU...',
        '..UUUU..UUUU..',
        '.UUUU....UUUU.'
      ];
      this.drawGrid(ctx, g, p, cx, cy, scale);
    },

    // ==================== CHOSO & NAOYA ZENIN ====================
    drawChoso(ctx, cx, cy, scale, pose = 'windup', isConvergence = false) {
      const p = {
        H: '#181424', // twin-bun dark hair
        h: '#2d2440',
        S: '#ead3c5', // skin
        M: '#5b21b6', // bridge-of-nose mark
        E: '#140f20', // eyes
        F: '#cbd5e1', // scarf
        f: '#94a3b8',
        U: '#261c36', // monk-style robe
        u: '#140d1f',
        B: isConvergence ? '#ff1e3c' : '#dc2626',
        b: '#7f1d1d'
      };

      ctx.save();
      if (isConvergence || pose === 'charge' || pose === 'piercing') {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, cy, scale * 9.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (pose === 'piercing') {
        // Hands clasped forward firing Piercing Blood
        const grid = [
          '.HH....HH.......',
          '.HHHHHHHH.......',
          '..HhHHhH........',
          '..SSSSSS........',
          '..SMMMMS........',
          '..FFFFFF........',
          '.FFfUUfFF.......',
          '.UUUUUUUUUSSBBBB',
          '..UUUUUUUUSSBBBB',
          '..UUUUUUUU......',
          '..UUu..uUU......',
          '..UU....UU......'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else if (pose === 'charge') {
        // Standing still compressing massive blood orb
        const grid = [
          '.HH....HH.....',
          '.HHHHHHHH.....',
          '..HhHHhH......',
          '..SSSSSS......',
          '..SMMMMS......',
          '..FFFFFF......',
          '.FFfBBfFF.....',
          '.UUBBBBBUU....',
          '.UUBbBbBUU....',
          '..UUUUUUUU....',
          '..UUu..uUU....',
          '..UU....UU....'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else if (pose === 'attack' || pose === 'convergence') {
        const grid = [
          '..HH....HH........',
          '..HHHHHHHH........',
          '...HhHHhH.........',
          '...SSSSSS.........',
          '...SMMMMS.........',
          '...FFFFFF.........',
          '.FFFUUUUFFF.......',
          '.UUUUUUUUUUUBBBB..',
          '..UUUUUUUUUUBbBB..',
          '...UUUUUU.........',
          '..UUu..uUU........',
          '..UU....UU........'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else if (pose === 'victory') {
        const grid = [
          '.HH....HH.....',
          '.HHHHHHHH.....',
          '..HhHHhH......',
          '..SSSSSS......',
          '..SMMMMS......',
          '..FFFFFF......',
          '.FFfUUfFF.....',
          '.SSUUUUUUSS...',
          '..UUUUUUUU....',
          '..UUu..uUU....',
          '..UU....UU....',
          '..UUU..UUU....'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else {
        // windup
        const grid = [
          '.HH....HH.....',
          '.HHHHHHHH.....',
          '..HhHHhH......',
          '..SSSSSS......',
          '..SMMMMS......',
          '..FFFFFF......',
          '.FFfUUfFF.....',
          '.UUUUUUUSSB...',
          '.UUUUUUUUBB...',
          '..UUUUUUUU....',
          '..UUu..uUU....',
          '..UU....UU....'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      }
      ctx.restore();
    },

    drawNaoya(ctx, cx, cy, phase, expr, time, hitFlash, dashOffset = 0) {
      const bob = Math.round(Math.sin(time * (phase === 3 ? 6.5 : 4.0)) * 3);
      const speedJitter = phase === 3 ? Math.round(Math.sin(time * 28) * 3) : 0;
      const tint = hitFlash ? '#ffffff' : null;
      const px = 4;

      const p = {
        H: '#eab308', // blond hair
        h: '#713f12', // dark undercut
        S: '#f5d6c3',
        E: phase >= 2 ? '#38bdf8' : '#1e293b',
        M: expr === 'attack' ? '#38bdf8' : '#991b1b',
        K: '#1b1729', // dark kimono
        k: '#312b4a',
        W: '#e2e8f0', // white sash/hakama
        w: '#94a3b8',
        C: '#38bdf8'  // projection sorcery cyan
      };

      const body = [
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '...hhHHHHHHhh...',
        '...hSSSSSSSSh...',
        '....SESSSSES....',
        '.....SSMMSS.....',
        '....KKKKKKKK....',
        '..KKkWWWWWWkKK..',
        '.KK..KWWWWK..KK.',
        '.S...KWWWWK...S.',
        '....KKKKKKKK....',
        '....WWWWWWWW....',
        '...WWWw..wWWW...',
        '...WWW....WWW...',
        '..WW........WW..'
      ];

      ctx.save();
      // Projection Sorcery blue-white afterimages
      if (!tint) {
        const ghosts = phase === 3 ? 3 : phase === 2 ? 2 : 1;
        for (let g = 1; g <= ghosts; g++) {
          const gx = cx + dashOffset - g * (18 + Math.sin(time * 9 + g) * 8);
          ctx.globalAlpha = 0.28 / g;
          this.drawGrid(ctx, body, p, gx, cy + bob, px, { tint: '#38bdf8' });
        }
        ctx.globalAlpha = 1;
        const pulse = 0.18 + 0.12 * Math.sin(time * 7);
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        ctx.beginPath();
        ctx.arc(cx + dashOffset + speedJitter, cy + bob, 48, 0, Math.PI * 2);
        ctx.fill();
      }

      this.drawGrid(ctx, body, p, cx + dashOffset + speedJitter, cy + bob, px, { tint });
      ctx.restore();
    },

    drawNaoyaAfterimage(ctx, x, y, alpha = 0.5) {
      const p = { C: '#38bdf8', W: '#e0f2fe' };
      const g = [
        '..CCCC..',
        '.CCCCCC.',
        '.CCWWCC.',
        '.CCCCCC.',
        '..CCCC..',
        '.CC..CC.'
      ];
      this.drawGrid(ctx, g, p, x, y, 3, { alpha });
    },

    // ==================== MISSION 4: CHOSO BOSS SPRITE ====================
    drawChosoBoss(ctx, cx, cy, phase, expr, time, hitFlash, regenerating = false) {
      const bob = Math.round(Math.sin(time * (phase === 3 ? 4.2 : 2.8)) * 3);
      const tint = hitFlash ? '#ffffff' : null;
      const px = 4;

      const p = {
        H: '#181424',
        h: '#2d2440',
        S: '#ead3c5',
        M: '#5b21b6',
        E: expr === 'confused' ? '#f8fafc' : expr === 'attack' ? '#ef4444' : '#140f20',
        F: '#cbd5e1',
        f: '#94a3b8',
        U: '#261c36',
        u: '#140d1f',
        B: phase >= 2 ? '#ff1e3c' : '#dc2626',
        b: '#7f1d1d'
      };

      const body = [
        '..HH........HH..',
        '..HHHH....HHHH..',
        '...HHHHHHHHHH...',
        '...HhHHHHHHhH...',
        '....SSSSSSSS....',
        '....SESSSSES....',
        '....SMMMMMMS....',
        '....SSSSSSSS....',
        '...FFFFFFFFFF...',
        '..FFfUUUUUUfFF..',
        '.FF..UUUUUU..FF.',
        '.B...UUuUUu...B.',
        '.B...UUUUUU...B.',
        '.....UUu.uUU....',
        '.....UU...UU....',
        '....UUU...UUU...'
      ];

      ctx.save();
      if (!tint) {
        // Orbiting Blood Manipulation orbs
        const orbCount = phase === 3 ? 4 : phase === 2 ? 3 : 2;
        for (let i = 0; i < orbCount; i++) {
          const ang = time * (1.8 + phase * 0.5) + (Math.PI * 2 * i) / orbCount;
          const ox = cx + Math.cos(ang) * 52;
          const oy = cy + bob + Math.sin(ang) * 18;
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.arc(Math.round(ox), Math.round(oy), 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(Math.round(ox), Math.round(oy), 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Visual blood-stitch regeneration glow
        if (regenerating) {
          ctx.strokeStyle = Math.sin(time * 24) > 0 ? '#ef4444' : '#fca5a5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy + bob, 44 + Math.sin(time * 16) * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      this.drawGrid(ctx, body, p, cx, cy + bob, px, { tint });
      ctx.restore();
    },

    // ==================== MISSION 5: YUKI TSUKUMO & KENJAKU ====================
    drawYuki(ctx, cx, cy, scale, pose = 'windup', isStarRage = false) {
      const p = {
        H: '#fde047', // long blonde hair
        h: '#ca8a04', // hair shadow
        S: '#f6d5be', // skin
        E: '#78350f', // eyes
        W: '#f8fafc', // white jacket/collar
        w: '#cbd5e1',
        U: '#1e1b2e', // dark top & pants
        u: '#312e4a',
        G: isStarRage ? '#facc15' : '#f97316', // star rage gold/orange
        O: '#f97316'
      };

      ctx.save();
      // Gold/orange Star Rage virtual mass aura
      ctx.fillStyle = isStarRage ? 'rgba(250, 204, 21, 0.34)' : 'rgba(249, 115, 22, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 9.5, 0, Math.PI * 2);
      ctx.fill();

      if (pose === 'punch') {
        const grid = [
          '..HHHHHHH...........',
          '.HHHHHHHHH..........',
          '.HHhSSSSSh..........',
          '.HHhSESES...........',
          '.HHhSSSSS...........',
          '..hWWWWWWW..........',
          '.WWUUUUUUUUUUUUGG...',
          'SS.UUUUUUUUUUUUGOGG.',
          '...UUUUUU......GGGG.',
          '..UUu..uUU..........',
          '..UU....UU..........',
          '.UUU....UUU.........'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else if (pose === 'victory') {
        const grid = [
          '..HHHHHHH.....',
          '.HHHHHHHHH....',
          '.HHhSSSSSh....',
          '.HHhSESESh....',
          '.HHhSSSSSh....',
          '..hWWWWWWWh...',
          '.WWUUUUUUWW...',
          '.SS.UUUU.SS...',
          '....UUUU......',
          '...UU..UU.....',
          '...UU..UU.....',
          '..UUU..UUU....'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else {
        // windup / idle
        const grid = [
          '..HHHHHHH.....',
          '.HHHHHHHHH....',
          '.HHhSSSSSh....',
          '.HHhSESESh....',
          '.HHhSSSSSh....',
          '..hWWWWWWWh...',
          '.WWUUUUUUWW...',
          '.SS.UUUU.GG...',
          '....UUUU.GO...',
          '...UU..UU.....',
          '...UU..UU.....',
          '..UUU..UUU....'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      }
      ctx.restore();
    },

    drawKenjaku(ctx, cx, cy, phase, expr, time, hitFlash) {
      const bob = Math.round(Math.sin(time * (phase >= 4 ? 6.5 : phase === 3 ? 4.5 : 2.6)) * 3);
      const tint = hitFlash ? '#ffffff' : null;
      const px = 4;

      const p = {
        H: '#181424', // dark hair
        h: '#2e2745',
        S: '#f2d3c2', // skin
        X: '#09050a', // forehead stitches
        E: expr === 'attack' || phase >= 2 ? (phase >= 4 ? '#f43f5e' : '#a78bfa') : '#1e1b4b',
        M: expr === 'smug' ? '#a78bfa' : '#312e81',
        R: '#1e1b4b', // dark indigo monk robe
        r: '#312e81',
        G: '#ca8a04', // gold kasaya sash
        g: '#eab308',
        P: '#9333ea'  // cursed energy purple
      };

      const body = [
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '...HHhHHHHhHH...',
        '...HSSSSSSSSHH..',
        '...HSXXXXXXSSH..',
        '...HSEESSSSESH..',
        '....SSSMMMSSS...',
        '.....RRRRRRR....',
        '...RRRGGGGGRRR..',
        '..RRrGGGGGGGrRR.',
        '..RR..RRRRR..RR.',
        '.S....RRRRR....S',
        '.....RRRRRRR....',
        '....RRr...rRR...',
        '....RR.....RR...',
        '...RRR.....RRR..'
      ];

      ctx.save();
      if (!tint) {
        if (phase >= 4) {
          // TRUE UZUMAKI: massive swirling crimson-violet vortex behind Kenjaku
          for (let r = 0; r < 5; r++) {
            ctx.strokeStyle =
              r % 2 === 0 ? 'rgba(244, 63, 94, 0.68)' : 'rgba(168, 85, 247, 0.65)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(cx, cy + bob - 6, 44 + r * 15, time * (3 + r), time * (3 + r) + Math.PI * 1.5);
            ctx.stroke();
          }
        } else if (phase === 3) {
          // Uzumaki swirling cursed vortex behind Kenjaku
          for (let r = 0; r < 3; r++) {
            ctx.strokeStyle = r % 2 === 0 ? 'rgba(147, 51, 234, 0.55)' : 'rgba(167, 139, 250, 0.45)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy + bob - 6, 46 + r * 14, time * (2 + r), time * (2 + r) + Math.PI * 1.4);
            ctx.stroke();
          }
        } else if (phase === 2) {
          // Gravity aura rings
          ctx.strokeStyle = 'rgba(49, 46, 129, 0.7)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy + bob, 52 + Math.sin(time * 5) * 4, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(147, 51, 234, 0.22)';
          ctx.beginPath();
          ctx.arc(cx, cy + bob, 48, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      this.drawGrid(ctx, body, p, cx, cy + bob, px, { tint });
      ctx.restore();
    },

    drawMahitoOrb(ctx, x, y, radius, time, lifeRatio = 1) {
      ctx.save();
      const ox = Math.round(x);
      const oy = Math.round(y);
      const flicker = lifeRatio < 0.25 && Math.sin(time * 42) < 0 ? 0.55 : 1;
      ctx.globalAlpha = flicker;

      // Distorted outer cursed aura
      const pulse = 1 + Math.sin(time * 16) * 0.08;
      const r = radius * pulse;
      const grad = ctx.createRadialGradient(ox, oy, r * 0.2, ox, oy, r * 1.45);
      grad.addColorStop(0, 'rgba(168, 85, 247, 0.92)');
      grad.addColorStop(0.55, 'rgba(88, 28, 135, 0.85)');
      grad.addColorStop(0.85, 'rgba(244, 63, 94, 0.45)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Rotating jagged containment rings
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#f43f5e' : '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const rot = time * (i % 2 === 0 ? 5.5 : -4.2) + i * 2.1;
        ctx.arc(ox, oy, r + 3 + i * 2, rot, rot + Math.PI * 1.25);
        ctx.stroke();
      }

      // Main dark-indigo sphere
      ctx.fillStyle = '#1e0b36';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mahito's stitched distorted face trapped inside the orb
      const jx = Math.round((Math.random() - 0.5) * 2);
      const jy = Math.round((Math.random() - 0.5) * 2);
      // Pale cursed face oval
      ctx.fillStyle = '#ddd6fe';
      ctx.beginPath();
      ctx.arc(ox + jx, oy + jy, r * 0.62, 0, Math.PI * 2);
      ctx.fill();

      // Vertical & horizontal stitches
      ctx.strokeStyle = '#1e102e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + jx, oy + jy - r * 0.58);
      ctx.lineTo(ox + jx, oy + jy + r * 0.58);
      ctx.moveTo(ox + jx - 4, oy + jy - r * 0.35);
      ctx.lineTo(ox + jx + 4, oy + jy - r * 0.35);
      ctx.moveTo(ox + jx - 4, oy + jy - r * 0.1);
      ctx.lineTo(ox + jx + 4, oy + jy - r * 0.1);
      ctx.stroke();

      // Heterochromatic manic eyes
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(ox + jx - 8, oy + jy - 5, 5, 4);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(ox + jx + 3, oy + jy - 5, 5, 4);

      // Wide stitched grin
      ctx.fillStyle = '#09050a';
      ctx.fillRect(ox + jx - 7, oy + jy + 4, 14, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(ox + jx - 5, oy + jy + 5, 2, 2);
      ctx.fillRect(ox + jx - 1, oy + jy + 5, 2, 2);
      ctx.fillRect(ox + jx + 3, oy + jy + 5, 2, 2);

      ctx.restore();
    },

    drawGojo(ctx, cx, cy, scale, pose = 'windup', hitAnim = false) {
      const p = {
        H: '#f8fafc',
        h: '#cbd5e1',
        S: '#fde4d8',
        B: '#09090b',
        E: '#38bdf8',
        U: '#0f172a',
        u: '#1e293b',
        L: '#60a5fa',
        R: '#ef4444',
        P: '#a855f7'
      };
      ctx.save();
      if (pose === 'blue' || pose === 'red' || pose === 'imaginary' || pose === 'hollow') {
        const auraColor =
          pose === 'blue'
            ? 'rgba(56, 189, 248, 0.45)'
            : pose === 'red'
            ? 'rgba(239, 68, 68, 0.45)'
            : 'rgba(168, 85, 247, 0.52)';
        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.arc(cx, cy, pose === 'hollow' ? 62 : 44, 0, Math.PI * 2);
        ctx.fill();
      }
      if (pose === 'punch' || pose === 'blue' || pose === 'red' || pose === 'imaginary' || pose === 'hollow') {
        const grid = [
          '..HHHHHHHH....',
          '.HHHHHHHHHH...',
          '.HHhhHHhhHH...',
          '..SSSSSSSS....',
          '..SBBBBBBBS...',
          '..SBEEBBEEB...',
          '..SSSSSSSS....',
          '..UUUUUUUU....',
          '.UUuUUUUuUULL.',
          '.SSUUUUUUULLL.',
          '...UUUUUU.....',
          '..UU....UU....',
          '.UUU....UUU...'
        ];
        if (pose === 'red') {
          p.L = '#ef4444';
        } else if (pose === 'imaginary' || pose === 'hollow') {
          p.L = '#a855f7';
        }
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      } else {
        const grid = [
          '..HHHHHHHH....',
          '.HHHHHHHHHH...',
          '.HHhhHHhhHH...',
          '..SSSSSSSS....',
          '..SBBBBBBBS...',
          '..SBEEBBEEB...',
          '..SSSSSSSS....',
          '..UUUUUUUU....',
          '.UUuUUUUuUU...',
          '.SS.UUUU.SS...',
          '....UUUU......',
          '...UU..UU.....',
          '..UUU..UUU....'
        ];
        this.drawGrid(ctx, grid, p, cx, cy, scale);
      }
      ctx.restore();
    },

    drawSukunaBoss(ctx, cx, cy, phase, expr, time, hitFlash, isHealing = false) {
      const bob = Math.round(Math.sin(time * 4.2) * 3);
      const tint = hitFlash ? '#ffffff' : null;
      const px = 4;
      const p = {
        H: '#ff7aa2',
        h: '#c94c76',
        S: '#f5c7a9',
        T: '#140c14',
        E: '#ff1e3c',
        M: expr === 'attack' ? '#ff4d6d' : '#1f0b12',
        R: '#f8fafc',
        r: '#cbd5e1',
        B: '#181424'
      };
      const body = [
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '...HHhHHHHhHH...',
        '...HSSSTTTSSHH..',
        '...HSETSSSTESH..',
        '...HSSSSSSSSSH..',
        '....SSTMMMTSS...',
        '....TTTTTTTTT...',
        '...RRRRBBBRRRR..',
        '..RRrRRBBBRRrRR.',
        '..SS..RRRRR..SS.',
        '......RRRRR.....',
        '.....RRRRRRR....',
        '....BBB...BBB...',
        '....BB.....BB...',
        '...BBB.....BBB..'
      ];
      ctx.save();
      if (!tint) {
        ctx.strokeStyle = isHealing ? 'rgba(74, 222, 128, 0.7)' : 'rgba(255, 30, 60, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy + bob, 50 + Math.sin(time * 6) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      this.drawGrid(ctx, body, p, cx, cy + bob, px, { tint });
      ctx.restore();
    },

    drawAdaptationWheel(ctx, cx, cy, radius, angle, spins = 0, adapted = false) {
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      ctx.rotate(angle);

      const col = adapted ? '#f43f5e' : spins >= 2 ? '#fb923c' : '#facc15';
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#09050a';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
        ctx.lineTo(Math.cos(a) * (radius + 6), Math.sin(a) * (radius + 6));
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (radius + 6), Math.sin(a) * (radius + 6), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawMahoraga(ctx, cx, cy, time, spins = 0, wheelAngle = 0, adapted = false) {
      const bob = Math.round(Math.sin(time * 2.8) * 3);
      const px = 4;
      const p = {
        W: '#e2e8f0', // pale bone white
        w: '#94a3b8', // shadow
        X: '#1e1b4b', // dark markings
        K: '#0f172a', // waistcloth / shadow
        G: '#facc15', // gold accents
        R: adapted ? '#f43f5e' : '#cbd5e1' // sword arm
      };
      const body = [
        '...W........W...',
        '..WW..WWWW..WW..',
        '..WWWWWWWWWWWW..',
        '...WWWWXXWWWW...',
        '....WWXXXXWW....',
        '....WWWWWWWW....',
        '..WWWWWWWWWWWW..',
        '.WWWWwWWWWwWWWW.',
        '.WW..WWWWWW..WW.',
        '.W...WWWWWW...RR',
        '.....KKKKKK...RR',
        '....KKKKKKKK..RR',
        '....KKK..KKK....',
        '...WWw....wWW...',
        '...WW......WW...'
      ];
      ctx.save();
      this.drawAdaptationWheel(ctx, cx, cy + bob - 48, 22, wheelAngle, spins, adapted);
      this.drawGrid(ctx, body, p, cx, cy + bob, px);
      ctx.restore();
    }
  };

  global.Game = global.Game || {};
  global.Game.Sprites = Sprites;
})(window);
