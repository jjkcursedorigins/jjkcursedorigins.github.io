(function (global) {
  'use strict';

  class CollisionManager {
    circleCircle(ax, ay, ar, bx, by, br) {
      const dx = ax - bx;
      const dy = ay - by;
      const r = ar + br;
      return dx * dx + dy * dy <= r * r;
    }

    pointSegmentDistSq(px, py, x1, y1, x2, y2) {
      const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
      if (l2 === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
      let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
      t = Math.max(0, Math.min(1, t));
      const projX = x1 + t * (x2 - x1);
      const projY = y1 + t * (y2 - y1);
      return (px - projX) * (px - projX) + (py - projY) * (py - projY);
    }

    checkInstantKillHit(soul, bullets) {
      const sr = soul.radius;
      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        if (!b.active || !b.instantKill) continue;
        if (this.circleCircle(soul.x, soul.y, sr, b.x, b.y, b.radius)) {
          return b;
        }
      }
      return null;
    }

    checkSoulHit(soul, bullets, infinityActive = false) {
      if (soul.invulnTimer > 0) return null;

      const sr = soul.radius;
      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        if (!b.active || b.grazedOnly) continue;
        if (infinityActive && !b.bypassesInfinity) continue;

        if (b.shape === 'line') {
          const distSq = this.pointSegmentDistSq(soul.x, soul.y, b.x1, b.y1, b.x2, b.y2);
          const hitR = sr + (b.radius || 6);
          if (distSq <= hitR * hitR) {
            return b;
          }
        } else {
          if (this.circleCircle(soul.x, soul.y, sr, b.x, b.y, b.radius)) {
            return b;
          }
        }
      }
      return null;
    }
  }

  global.Game = global.Game || {};
  global.Game.CollisionManager = CollisionManager;
})(window);
