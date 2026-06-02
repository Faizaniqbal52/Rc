/* ============================================================
   RAJPUTCLICKS — HERO INTERACTION ENGINE
   GSAP Draggable Hilt • Clip-Path Navbar Reveal • Blood VFX
   ============================================================ */

(function () {
  'use strict';

  // ── DOM REFS ──
  const hero = document.getElementById('hero');
  const hiltContainer = document.getElementById('hiltContainer');
  const hilt = document.getElementById('hilt');
  const navbar = document.getElementById('navbar');
  const hiltLabel = document.getElementById('hiltLabel');
  const hiltLabelText = document.querySelector('.hilt__label-text');
  const navbarClose = document.getElementById('navbarClose');
  const bloodCanvas = document.getElementById('bloodCanvas');
  const embersCanvas = document.getElementById('embersCanvas');

  // ── MOBILE DETECTION ──
  function isMobile() {
    return window.innerWidth <= 768;
  }

  // ── CONSTANTS ──
  const SNAP_THRESHOLD = 0.6;
  const BLOOD_SPAWN_RATE = isMobile() ? 2 : 3;
  const BLOOD_GRAVITY = 0.28;
  const BLOOD_LIFETIME = isMobile() ? 120 : 180;
  const EMBER_COUNT = isMobile() ? 15 : 35;

  // ── STATE ──
  let isRevealed = false;
  let isDragging = false;
  let maxDragX = 0;
  let bloodParticles = [];
  let embers = [];
  let draggableInstance = null;

  // ── CANVAS SETUP ──
  const bloodCtx = bloodCanvas.getContext('2d');
  const embersCtx = embersCanvas.getContext('2d');

  function resizeCanvases() {
    const dpr = window.devicePixelRatio || 1;
    [bloodCanvas, embersCanvas].forEach(c => {
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
      c.style.width = window.innerWidth + 'px';
      c.style.height = window.innerHeight + 'px';
      c.getContext('2d').scale(dpr, dpr);
    });
  }
  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);

  // ── COMPUTE MAX DRAG DISTANCE ──
  function computeMaxDrag() {
    maxDragX = window.innerWidth * 0.46;
  }
  computeMaxDrag();
  window.addEventListener('resize', computeMaxDrag);

  // ============================================================
  // BLOOD PARTICLE SYSTEM
  // ============================================================
  class BloodDrop {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() - 0.5) * 2.5;
      this.vy = Math.random() * 1.5 + 0.5;
      this.radius = Math.random() * 4 + 2;
      this.life = BLOOD_LIFETIME;
      this.maxLife = BLOOD_LIFETIME;
      this.trail = [];
      this.trailLength = Math.floor(Math.random() * 6) + 4;
      const hue = 0 + Math.random() * 10;
      const sat = 80 + Math.random() * 20;
      const light = 18 + Math.random() * 15;
      this.color = `hsl(${hue}, ${sat}%, ${light}%)`;
      this.glowColor = `hsla(${hue}, ${sat}%, ${light + 10}%, 0.4)`;
    }

    update() {
      this.trail.push({ x: this.x, y: this.y, r: this.radius });
      if (this.trail.length > this.trailLength) this.trail.shift();
      this.vy += BLOOD_GRAVITY;
      this.vx *= 0.99;
      this.x += this.vx;
      this.y += this.vy;
      this.life--;
      this.radius *= 0.998;
    }

    draw(ctx) {
      const alpha = Math.max(0, this.life / this.maxLife);

      for (let i = 0; i < this.trail.length; i++) {
        const t = this.trail[i];
        const ta = (i / this.trail.length) * alpha * 0.4;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = this.color.replace(')', `, ${ta})`).replace('hsl', 'hsla');
        ctx.fill();
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = this.glowColor;
      ctx.shadowBlur = isMobile() ? 4 : 8;

      ctx.beginPath();
      ctx.ellipse(this.x, this.y, this.radius * 0.8, this.radius * 1.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(this.x - this.radius * 0.2, this.y - this.radius * 0.3, this.radius * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 100, 100, ${alpha * 0.4})`;
      ctx.fill();
      ctx.restore();
    }

    get isDead() {
      return this.life <= 0 || this.y > window.innerHeight + 20;
    }
  }

  function spawnBlood(x, y, count) {
    for (let i = 0; i < count; i++) {
      bloodParticles.push(new BloodDrop(x, y));
    }
  }

  // ============================================================
  // EMBER / SMOKE PARTICLE SYSTEM
  // ============================================================
  class Ember {
    constructor() { this.reset(); }

    reset() {
      this.x = Math.random() * window.innerWidth;
      this.y = Math.random() * window.innerHeight;
      this.size = Math.random() * 2.5 + 0.5;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = -(Math.random() * 0.5 + 0.1);
      this.opacity = Math.random() * 0.4 + 0.1;
      this.flickerSpeed = Math.random() * 0.02 + 0.005;
      this.flickerOffset = Math.random() * Math.PI * 2;
      this.isGold = Math.random() > 0.6;
    }

    update(time) {
      this.x += this.speedX;
      this.y += this.speedY;
      this.opacity = (Math.sin(time * this.flickerSpeed + this.flickerOffset) + 1) * 0.2 + 0.05;
      if (this.y < -10 || this.x < -10 || this.x > window.innerWidth + 10) {
        this.x = Math.random() * window.innerWidth;
        this.y = window.innerHeight + 10;
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = this.opacity;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      if (this.isGold) {
        ctx.fillStyle = '#C9A84C';
        ctx.shadowColor = 'rgba(201, 168, 76, 0.5)';
      } else {
        ctx.fillStyle = '#ff4500';
        ctx.shadowColor = 'rgba(255, 69, 0, 0.4)';
      }
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < EMBER_COUNT; i++) {
    embers.push(new Ember());
  }

  // ============================================================
  // ANIMATION LOOP
  // ============================================================
  let frameCount = 0;

  function animate() {
    frameCount++;

    bloodCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = bloodParticles.length - 1; i >= 0; i--) {
      bloodParticles[i].update();
      bloodParticles[i].draw(bloodCtx);
      if (bloodParticles[i].isDead) bloodParticles.splice(i, 1);
    }

    embersCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const ember of embers) {
      ember.update(frameCount);
      ember.draw(embersCtx);
    }

    requestAnimationFrame(animate);
  }
  animate();

  // ============================================================
  // INTRO ANIMATIONS (Cinematic Smoke Entrance)
  // ============================================================
  // 1. Bottom billowing smoke rises from the depths
  gsap.fromTo('.bottom-smoke',
    { y: 250, opacity: 0, scale: 1.1 },
    { y: 0, opacity: 1, scale: 1, duration: 4.5, ease: 'power3.out', delay: 0.2 }
  );

  // 2. Ambient embers fade in slowly through the smoke
  gsap.fromTo('#embersCanvas',
    { opacity: 0 },
    { opacity: 1, duration: 4, ease: 'power2.inOut', delay: 1.5 }
  );

  // 3. Reveal the sword hilt only after the battlefield atmosphere is established
  gsap.fromTo(hiltContainer,
    { y: -80, opacity: 0 },
    { y: 0, opacity: 1, duration: 1.5, ease: 'power3.out', delay: 2.5 }
  );
  gsap.fromTo(hiltLabel,
    { opacity: 0, x: -15 },
    { opacity: 1, x: 0, duration: 1, ease: 'power2.out', delay: 3.5 }
  );

  // ============================================================
  // SCROLLTRIGGER: Part the Smoke (Scroll to next section)
  // ============================================================
  if (typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    gsap.to('#smokeLeft', {
      xPercent: -60,
      opacity: 0,
      ease: "power1.inOut",
      scrollTrigger: {
        trigger: "#hero",
        start: "top top",     // Starts when the top of hero hits the top of viewport
        end: "bottom top",    // Ends when the bottom of hero leaves the top of viewport
        scrub: 1.5            // Smooth 1.5s catching up to the scrollbar
      }
    });

    gsap.to('#smokeRight', {
      xPercent: 60,
      opacity: 0,
      ease: "power1.inOut",
      scrollTrigger: {
        trigger: "#hero",
        start: "top top",
        end: "bottom top",
        scrub: 1.5
      }
    });
  }

  // ============================================================
  // MOBILE — TAP-TO-TOGGLE MODE
  // ============================================================
  function mobileToggleOpen() {
    isRevealed = true;
    navbar.classList.add('is-revealed');
    gsap.to(hiltLabel, { opacity: 0, duration: 0.3 });

    // Blood burst on open
    const hiltRect = hiltContainer.getBoundingClientRect();
    const cx = hiltRect.left + hiltRect.width / 2;
    const cy = hiltRect.top + hiltRect.height;
    for (let i = 0; i < 10; i++) {
      setTimeout(() => spawnBlood(cx, cy, 2), i * 40);
    }

    // Pulse the hilt
    gsap.fromTo(hilt, { scale: 1 }, { scale: 1.15, duration: 0.15, yoyo: true, repeat: 1 });
  }

  function mobileToggleClose() {
    isRevealed = false;
    navbar.classList.remove('is-revealed');
    gsap.to(hiltLabel, { opacity: 1, duration: 0.4, delay: 0.3 });
  }

  // Hilt tap handler (mobile only)
  hiltContainer.addEventListener('click', function (e) {
    if (!isMobile()) return;
    e.preventDefault();
    if (isRevealed) {
      mobileToggleClose();
    } else {
      mobileToggleOpen();
    }
  });

  // Close button handler
  if (navbarClose) {
    navbarClose.addEventListener('click', function () {
      mobileToggleClose();
    });
  }

  // Close mobile menu when a nav link is tapped
  document.querySelectorAll('.navbar__link').forEach(link => {
    link.addEventListener('click', function () {
      if (isMobile() && isRevealed) {
        mobileToggleClose();
      }
    });
  });

  // Update label text based on screen size
  function updateLabelForMode() {
    if (hiltLabelText) {
      hiltLabelText.textContent = isMobile() ? 'TAP THE HILT' : 'SLIDE HILT RIGHT';
    }
  }
  updateLabelForMode();
  window.addEventListener('resize', updateLabelForMode);

  // ============================================================
  // DESKTOP — GSAP DRAGGABLE
  // ============================================================
  function initDraggable() {
    if (isMobile()) {
      if (draggableInstance) {
        draggableInstance.kill();
        draggableInstance = null;
        gsap.set(hiltContainer, { x: 0 });
      }
      return;
    }

    if (draggableInstance) return;

    draggableInstance = Draggable.create(hiltContainer, {
      type: 'x',
      bounds: { minX: 0, maxX: maxDragX },
      inertia: false,
      cursor: 'grab',
      activeCursor: 'grabbing',
      edgeResistance: 0.85,

      onDragStart: function () {
        isDragging = true;
        gsap.to(hilt, { scale: 1.05, duration: 0.2 });
      },

      onDrag: function () {
        const progress = Math.max(0, this.x) / maxDragX;
        updateNavbarReveal(progress);
        updateLabelOpacity(progress);

        if (progress > 0.02) {
          const hiltRect = hiltContainer.getBoundingClientRect();
          const spawnX = hiltRect.left + hiltRect.width * 0.8;
          const spawnY = hiltRect.top + hiltRect.height * 0.5;
          spawnBlood(spawnX, spawnY, BLOOD_SPAWN_RATE);
        }
      },

      onDragEnd: function () {
        isDragging = false;
        gsap.to(hilt, { scale: 1, duration: 0.3 });
        const progress = Math.max(0, this.x) / maxDragX;

        if (progress >= SNAP_THRESHOLD) {
          snapOpen();
        } else {
          snapClosed();
        }
      }
    })[0];
  }

  initDraggable();

  // Re-check on resize (orientation changes)
  let resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      computeMaxDrag();
      initDraggable();
      if (!isMobile() && draggableInstance) {
        draggableInstance.applyBounds({ minX: 0, maxX: maxDragX });
        if (isRevealed) gsap.set(hiltContainer, { x: maxDragX });
      }
    }, 150);
  });

  // ── NAVBAR CLIP-PATH REVEAL (desktop only) ──
  function updateNavbarReveal(progress) {
    const clipAmount = 50 * (1 - progress);
    navbar.style.clipPath = `inset(0 ${clipAmount}% 0 ${clipAmount}%)`;
  }

  function updateLabelOpacity(progress) {
    hiltLabel.style.opacity = Math.max(0, 1 - progress * 3);
  }

  // ── SNAP BEHAVIORS (desktop) ──
  function snapOpen() {
    if (isRevealed) return;
    isRevealed = true;
    navbar.classList.add('is-revealed');

    gsap.to(hiltContainer, {
      x: maxDragX, duration: 0.6, ease: 'power3.out',
      onUpdate: function () {
        updateNavbarReveal(gsap.getProperty(hiltContainer, 'x') / maxDragX);
      }
    });

    gsap.to(navbar, { clipPath: 'inset(0 0% 0 0%)', duration: 0.6, ease: 'power3.out' });
    gsap.to(hiltLabel, { opacity: 0, duration: 0.3 });

    const hiltRect = hiltContainer.getBoundingClientRect();
    for (let i = 0; i < 15; i++) {
      setTimeout(() => {
        spawnBlood(hiltRect.left + hiltRect.width + Math.random() * 40, hiltRect.top + hiltRect.height * 0.5, 2);
      }, i * 30);
    }
  }

  function snapClosed() {
    isRevealed = false;
    navbar.classList.remove('is-revealed');

    gsap.to(hiltContainer, {
      x: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)',
      onUpdate: function () {
        updateNavbarReveal(Math.max(0, gsap.getProperty(hiltContainer, 'x')) / maxDragX);
      }
    });

    gsap.to(navbar, { clipPath: 'inset(0 50% 0 50%)', duration: 0.6, ease: 'power3.out' });
    gsap.to(hiltLabel, { opacity: 1, duration: 0.5, delay: 0.6 });
  }

  // ============================================================
  // AUTO-REVEAL NAVBAR ON SCROLL (Desktop)
  // ============================================================
  const heroObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      // Trigger if the hero section is less than 20% visible
      if (entry.intersectionRatio < 0.2 && !isRevealed && !isMobile() && !isDragging) {
        snapOpen();
      }
    });
  }, { threshold: [0, 0.2] });

  if (hero) heroObserver.observe(hero);

  // ============================================================
  // NAVBAR LINK HOVER (desktop only)
  // ============================================================
  document.querySelectorAll('.navbar__link').forEach(link => {
    link.addEventListener('mouseenter', () => {
      if (isMobile()) return;
      gsap.to(link, { scale: 1.05, duration: 0.25, ease: 'power2.out' });
    });
    link.addEventListener('mouseleave', () => {
      if (isMobile()) return;
      gsap.to(link, { scale: 1, duration: 0.25, ease: 'power2.out' });
    });
  });

  // ============================================================
  // HERO IMAGE PARALLAX (desktop mouse-based)
  // ============================================================
  const heroBgImg = document.getElementById('heroBgImg');

  hero.addEventListener('mousemove', (e) => {
    if (isDragging || isMobile()) return;
    const xPct = (e.clientX / window.innerWidth - 0.5) * 2;
    const yPct = (e.clientY / window.innerHeight - 0.5) * 2;
    gsap.to(heroBgImg, { x: xPct * -8, y: yPct * -5, duration: 1.2, ease: 'power2.out' });
  });

})();
