/**
 * RAJPUTCLICKS — Gilded Spiral Background
 * Translated from React/TypeScript to Vanilla JS
 * Gold-tinted for the Royal Rajput aesthetic
 */

(function () {
  'use strict';

  // ── VECTOR CLASSES ──
  class Vector2D {
    constructor(x, y) { this.x = x; this.y = y; }
    static random(min, max) { return min + Math.random() * (max - min); }
  }

  class Vector3D {
    constructor(x, y, z) { this.x = x; this.y = y; this.z = z; }
  }

  // ── STAR CLASS ──
  class SpiralStar {
    constructor(cameraZ, cameraTravelDistance) {
      this.angle = Math.random() * Math.PI * 2;
      this.distance = 30 * Math.random() + 15;
      this.rotationDirection = Math.random() > 0.5 ? 1 : -1;
      this.expansionRate = 1.2 + Math.random() * 0.8;
      this.finalScale = 0.7 + Math.random() * 0.6;

      this.dx = this.distance * Math.cos(this.angle);
      this.dy = this.distance * Math.sin(this.angle);

      this.spiralLocation = (1 - Math.pow(1 - Math.random(), 3.0)) / 1.3;
      this.z = Vector2D.random(0.5 * cameraZ, cameraTravelDistance + cameraZ);

      const lerp = (s, e, t) => s * (1 - t) + e * t;
      this.z = lerp(this.z, cameraTravelDistance / 2, 0.3 * this.spiralLocation);
      this.strokeWeightFactor = Math.pow(Math.random(), 2.0);
    }

    render(p, ctrl) {
      const spiralPos = ctrl.spiralPath(this.spiralLocation);
      const q = p - this.spiralLocation;
      if (q <= 0) return;

      const disp = ctrl.constrain(4 * q, 0, 1);
      const linE = disp;
      const elE = ctrl.easeOutElastic(disp);
      const powE = Math.pow(disp, 2);

      let easing;
      if (disp < 0.3) {
        easing = ctrl.lerp(linE, powE, disp / 0.3);
      } else if (disp < 0.7) {
        easing = ctrl.lerp(powE, elE, (disp - 0.3) / 0.4);
      } else {
        easing = elE;
      }

      let screenX, screenY;

      if (disp < 0.3) {
        screenX = ctrl.lerp(spiralPos.x, spiralPos.x + this.dx * 0.3, easing / 0.3);
        screenY = ctrl.lerp(spiralPos.y, spiralPos.y + this.dy * 0.3, easing / 0.3);
      } else if (disp < 0.7) {
        const mp = (disp - 0.3) / 0.4;
        const curve = Math.sin(mp * Math.PI) * this.rotationDirection * 1.5;
        const bX = spiralPos.x + this.dx * 0.3;
        const bY = spiralPos.y + this.dy * 0.3;
        const tX = spiralPos.x + this.dx * 0.7;
        const tY = spiralPos.y + this.dy * 0.7;
        const perpX = -this.dy * 0.4 * curve;
        const perpY = this.dx * 0.4 * curve;
        screenX = ctrl.lerp(bX, tX, mp) + perpX * mp;
        screenY = ctrl.lerp(bY, tY, mp) + perpY * mp;
      } else {
        const fp = (disp - 0.7) / 0.3;
        const bX = spiralPos.x + this.dx * 0.7;
        const bY = spiralPos.y + this.dy * 0.7;
        const tDist = this.distance * this.expansionRate * 1.5;
        const sA = this.angle + 1.2 * this.rotationDirection * fp * Math.PI;
        screenX = ctrl.lerp(bX, spiralPos.x + tDist * Math.cos(sA), fp);
        screenY = ctrl.lerp(bY, spiralPos.y + tDist * Math.sin(sA), fp);
      }

      const vx = (this.z - ctrl.cameraZ) * screenX / ctrl.viewZoom;
      const vy = (this.z - ctrl.cameraZ) * screenY / ctrl.viewZoom;

      let sizeMul;
      if (disp < 0.6) {
        sizeMul = 1.0 + disp * 0.2;
      } else {
        const t = (disp - 0.6) / 0.4;
        sizeMul = 1.2 * (1 - t) + this.finalScale * t;
      }

      ctrl.showProjectedDot(new Vector3D(vx, vy, this.z), 8.5 * this.strokeWeightFactor * sizeMul);
    }
  }

  // ── ANIMATION CONTROLLER ──
  class SpiralController {
    constructor(canvas, ctx, size) {
      this.canvas = canvas;
      this.ctx = ctx;
      this.size = size;
      this.time = 0;
      this.stars = [];

      // Constants (exposed for Star access)
      this.changeEventTime = 0.32;
      this.cameraZ = -400;
      this.cameraTravelDistance = 3400;
      this.startDotYOffset = 28;
      this.viewZoom = 100;
      this.numberOfStars = 5000;
      this.trailLength = 80;

      this._buildStars();
      this._setupTimeline();
    }

    _buildStars() {
      // Use a seeded-like deterministic sequence for stable star distribution
      const origRandom = Math.random;
      let seed = 1234;
      Math.random = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };
      for (let i = 0; i < this.numberOfStars; i++) {
        this.stars.push(new SpiralStar(this.cameraZ, this.cameraTravelDistance));
      }
      Math.random = origRandom;
    }

    _setupTimeline() {
      // GSAP repeating timeline — drives this.time from 0 → 1 over 15s, forever
      this.tl = gsap.timeline({ repeat: -1 });
      this.tl.to(this, {
        time: 1,
        duration: 15,
        ease: 'none',
        onUpdate: () => this.render()
      });
    }

    // ── MATH HELPERS ──
    ease(p, g) {
      return p < 0.5
        ? 0.5 * Math.pow(2 * p, g)
        : 1 - 0.5 * Math.pow(2 * (1 - p), g);
    }

    easeOutElastic(x) {
      const c4 = (2 * Math.PI) / 4.5;
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      return Math.pow(2, -8 * x) * Math.sin((x * 8 - 0.75) * c4) + 1;
    }

    map(v, s1, e1, s2, e2) {
      return s2 + (e2 - s2) * ((v - s1) / (e1 - s1));
    }

    constrain(v, min, max) { return Math.min(Math.max(v, min), max); }

    lerp(a, b, t) { return a * (1 - t) + b * t; }

    spiralPath(p) {
      p = this.constrain(1.2 * p, 0, 1);
      p = this.ease(p, 1.8);
      const turns = 6;
      const theta = 2 * Math.PI * turns * Math.sqrt(p);
      const r = 170 * Math.sqrt(p);
      return new Vector2D(r * Math.cos(theta), r * Math.sin(theta) + this.startDotYOffset);
    }

    rotate(v1, v2, p, orientation) {
      const mid = new Vector2D((v1.x + v2.x) / 2, (v1.y + v2.y) / 2);
      const dx = v1.x - mid.x, dy = v1.y - mid.y;
      const angle = Math.atan2(dy, dx);
      const o = orientation ? -1 : 1;
      const r = Math.sqrt(dx * dx + dy * dy);
      const bounce = Math.sin(p * Math.PI) * 0.05 * (1 - p);
      const elastic = this.easeOutElastic(p);
      return new Vector2D(
        mid.x + r * (1 + bounce) * Math.cos(angle + o * Math.PI * elastic),
        mid.y + r * (1 + bounce) * Math.sin(angle + o * Math.PI * elastic)
      );
    }

    showProjectedDot(pos, sizeFactor) {
      const t2 = this.constrain(this.map(this.time, this.changeEventTime, 1, 0, 1), 0, 1);
      const newCamZ = this.cameraZ + this.ease(Math.pow(t2, 1.2), 1.8) * this.cameraTravelDistance;

      if (pos.z > newCamZ) {
        const depth = pos.z - newCamZ;
        const x = this.viewZoom * pos.x / depth;
        const y = this.viewZoom * pos.y / depth;
        const sw = 400 * sizeFactor / depth;

        this.ctx.lineWidth = sw;
        this.ctx.beginPath();
        this.ctx.arc(x, y, 0.5, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    _drawStartDot() {
      if (this.time > this.changeEventTime) {
        const dy = this.cameraZ * this.startDotYOffset / this.viewZoom;
        this.showProjectedDot(new Vector3D(0, dy, this.cameraTravelDistance), 2.5);
      }
    }

    _drawTrail(t1) {
      for (let i = 0; i < this.trailLength; i++) {
        const f = this.map(i, 0, this.trailLength, 1.1, 0.1);
        const sw = (1.3 * (1 - t1) + 3.0 * Math.sin(Math.PI * t1)) * f;

        // Gold trail color
        this.ctx.fillStyle = 'rgba(201,168,76,0.9)';
        this.ctx.lineWidth = sw;

        const pTime = t1 - 0.00015 * i;
        const pos = this.spiralPath(pTime);
        const off = new Vector2D(pos.x + 5, pos.y + 5);
        const rotated = this.rotate(pos, off, Math.sin(this.time * Math.PI * 2) * 0.5 + 0.5, i % 2 === 0);

        this.ctx.beginPath();
        this.ctx.arc(rotated.x, rotated.y, sw / 2, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    render() {
      const ctx = this.ctx;
      if (!ctx) return;

      // Very dark warm obsidian bg — almost full opacity for crisp star trails
      ctx.fillStyle = 'rgba(6, 3, 1, 0.93)';
      ctx.fillRect(0, 0, this.size, this.size);

      ctx.save();
      ctx.translate(this.size / 2, this.size / 2);

      const t1 = this.constrain(this.map(this.time, 0, this.changeEventTime + 0.25, 0, 1), 0, 1);
      const t2 = this.constrain(this.map(this.time, this.changeEventTime, 1, 0, 1), 0, 1);

      ctx.rotate(-Math.PI * this.ease(t2, 2.7));

      this._drawTrail(t1);

      // Gold-tinted stars (cream→gold gradient feel)
      ctx.fillStyle = '#d4b86a';
      for (const star of this.stars) {
        star.render(t1, this);
      }

      this._drawStartDot();
      ctx.restore();
    }

    destroy() {
      if (this.tl) this.tl.kill();
    }
  }

  // ── INIT ──
  function initSpiralBg() {
    const canvas = document.getElementById('spiralCanvas');
    if (!canvas) return;

    const section = document.getElementById('launches');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    function resize() {
      const w = section ? section.offsetWidth : window.innerWidth;
      const h = section ? section.offsetHeight : window.innerHeight;
      const size = Math.max(w, h);
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(1, 0, 0, 1, 0, 0); // reset before scaling
      ctx.scale(dpr, dpr);
      return size;
    }

    let size = resize();
    let controller = new SpiralController(canvas, ctx, size);

    // Handle resize — kill old instance and spin up a fresh one
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        controller.destroy();
        size = resize();
        controller = new SpiralController(canvas, ctx, size);
      }, 300);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSpiralBg);
  } else {
    initSpiralBg();
  }

})();
