(function (global) {
  'use strict';

  function boot() {
    const canvas = document.getElementById('battle-canvas');
    const G = global.Game;

    const audio = new G.AudioManager();
    const particles = new G.ParticleManager();
    const collision = new G.CollisionManager();
    const dialogue = new G.DialogueManager(audio);
    const qte = new G.QTEManager(audio, particles);
    const bulletHell = new G.BulletHellManager(audio, particles, collision);
    const anim = new G.AnimationManager(particles);
    const missions = new G.MissionManager();
    const secret = new G.SecretManager(audio, particles);
    const ui = new G.UIManager(audio);

    const battle = new G.BattleManager({
      audio,
      particles,
      dialogue,
      qte,
      bulletHell,
      anim,
      ui,
      secret
    });

    const game = new G.GameStateManager(canvas, {
      audio,
      particles,
      dialogue,
      qte,
      bulletHell,
      anim,
      ui,
      secret,
      missions,
      battle
    });

    // Input Tracking
    const keys = Object.create(null);
    const navKeys = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

    function clearKeys() {
      for (const k of Object.keys(keys)) keys[k] = false;
    }

    function setKeyState(e, pressed) {
      if (e.code) keys[e.code] = pressed;
      if (e.key) keys['key:' + e.key.toLowerCase()] = pressed;
    }

    window.addEventListener('keydown', (e) => {
      if (
        (navKeys.has(e.code) || navKeys.has(e.key)) &&
        document.activeElement !== ui.volumeSlider
      ) {
        e.preventDefault();
      }
      setKeyState(e, true);
      game.handleKeyDown(e, keys);
    });

    window.addEventListener('keyup', (e) => {
      setKeyState(e, false);
    });

    window.addEventListener('blur', clearKeys);
    window.addEventListener('contextmenu', clearKeys);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearKeys();
    });

    canvas.addEventListener('mousedown', (e) => {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      if (e.button === 0) {
        game.handleCanvasClick();
      }
    });

    // Expose safe debug hook for verification if needed
    global.__GAME_INSTANCE__ = game;

    // Main loop (capped dt for stability)
    let lastTime = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      game.update(dt, keys);
      game.render();

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
