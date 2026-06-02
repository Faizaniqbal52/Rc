/**
 * RAJPUTCLICKS — 3D Circular Gallery Engine
 *
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  TO CHANGE VIDEOS: Edit the list below.                    ║
 * ║  Each video needs: video file path, title, and tag.        ║
 * ║  Just copy one line, change the filename, save the file.   ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

(function () {
  'use strict';

  // ════════════════════════════════════════════════════════════
  //  🎬 YOUR GALLERY VIDEOS — EDIT HERE
  //  To add:    Copy any line and change the filename + title
  //  To remove: Delete the line
  //  To swap:   Change the filename (e.g. vid6.mp4 → my-reel.mp4)
  //  Video files go in: assets/vid/
  // ════════════════════════════════════════════════════════════
  const GALLERY = [
    { video: 'assets/vid/vid6.mp4', title: 'The First Conquest', tag: 'Brand Launch' },
    { video: 'assets/vid/vid8.mp4', title: 'The Royal Teaser',   tag: 'Teaser Campaign' },
    { video: 'assets/vid/vid5.mp4', title: 'The Grand Launch',   tag: 'Product Reveal' },
    { video: 'assets/vid/vid2.mp4', title: 'The Crown Jewel',    tag: 'Campaign Film' },
    { video: 'assets/vid/vid4.mp4', title: 'The Siege',          tag: 'Social Teaser' },
  ];
  // ════════════════════════════════════════════════════════════

  const scene = document.getElementById('cgScene');
  const launchesSection = document.getElementById('launches');
  if (!scene) return;

  const romanNumerals = ['I','II','III','IV','V','VI','VII','VIII','IX','X',
    'XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];

  // Build gallery items
  function buildGallery() {
    scene.innerHTML = '';
    GALLERY.forEach((item, i) => {
      const div = document.createElement('div');
      div.className = 'cg-item gallery-reveal';
      div.dataset.video = item.video;
      div.innerHTML = `
        <div class="royal-window">
          <div class="royal-window__glass">
            <video class="royal-window__video" src="${item.video}" muted loop playsinline preload="metadata"></video>
          </div>
          <div class="royal-window__frame"></div>
          <div class="royal-window__meta">
            <span class="royal-window__numeral">${romanNumerals[i] || (i + 1)}</span>
            <h3 class="royal-window__title">${item.title || 'Untitled'}</h3>
            <p class="royal-window__tag">${item.tag || ''}</p>
          </div>
        </div>
      `;
      scene.appendChild(div);
    });
    initGallery();
  }

  // ── GALLERY ENGINE ──
  function initGallery() {
    const items = document.querySelectorAll('.cg-item');
    if (items.length === 0) return;

    const numItems = items.length;
    const anglePerItem = 360 / numItems;

    function getRadius() {
      if (window.innerWidth < 480) return 200;
      if (window.innerWidth < 768) return 260;
      if (window.innerWidth < 1024) return 320;
      return 380;
    }
    let radius = getRadius();
    const autoRotateSpeed = 0.05;

    let totalRotation = 0;
    let autoRotationAccumulator = 0;
    let isDragging = false;
    let startX = 0;
    let lastDeltaX = 0;

    function initItems() {
      radius = getRadius();
      items.forEach((item, i) => {
        const itemAngle = i * anglePerItem;
        item.style.transform = `rotateY(${itemAngle}deg) translateZ(${radius}px)`;
        item.dataset.angle = itemAngle;
      });
    }

    function renderFrame() {
      if (!isDragging && launchesSection) {
        const sectionRect = launchesSection.getBoundingClientRect();
        if (sectionRect.top < window.innerHeight && sectionRect.bottom > 0) {
          autoRotationAccumulator += autoRotateSpeed;
        }
      }

      const activeRotation = totalRotation + autoRotationAccumulator;
      scene.style.transform = `rotateY(${-activeRotation}deg)`;

      items.forEach((item) => {
        const itemAngle = parseFloat(item.dataset.angle);
        let relativeAngle = (itemAngle - activeRotation) % 360;
        if (relativeAngle < 0) relativeAngle += 360;
        const distanceToFront = Math.abs(relativeAngle > 180 ? 360 - relativeAngle : relativeAngle);
        let opacity = Math.max(0.1, 1 - (distanceToFront / 120));
        item.style.opacity = opacity.toFixed(3);
        item.style.pointerEvents = distanceToFront > 90 ? 'none' : 'auto';
      });

      requestAnimationFrame(renderFrame);
    }

    function handleDragStart(x) {
      isDragging = true;
      startX = x;
      lastDeltaX = 0;
      scene.style.cursor = 'grabbing';
    }

    function handleDragMove(x) {
      if (!isDragging) return;
      const deltaX = x - startX;
      lastDeltaX = deltaX;
      const dragSensitivity = window.innerWidth < 768 ? 0.3 : 0.15;
      totalRotation += deltaX * dragSensitivity;
      startX = x;
    }

    function handleDragEnd() {
      isDragging = false;
      scene.style.cursor = 'grab';
      if (Math.abs(lastDeltaX) > 5) {
        let momentum = lastDeltaX * 0.1;
        const applyMomentum = () => {
          if (Math.abs(momentum) > 0.1) {
            totalRotation += momentum;
            momentum *= 0.95;
            requestAnimationFrame(applyMomentum);
          }
        };
        requestAnimationFrame(applyMomentum);
      }
      lastDeltaX = 0;
    }

    scene.addEventListener('mousedown', (e) => handleDragStart(e.clientX));
    window.addEventListener('mousemove', (e) => handleDragMove(e.clientX));
    window.addEventListener('mouseup', handleDragEnd);

    scene.addEventListener('touchstart', (e) => handleDragStart(e.touches[0].clientX), { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (isDragging) handleDragMove(e.touches[0].clientX);
    }, { passive: true });
    window.addEventListener('touchend', handleDragEnd);

    scene.style.cursor = 'grab';
    window.addEventListener('resize', () => initItems());

    initItems();
    requestAnimationFrame(renderFrame);

    // ── VIDEO HOVER PREVIEW ──
    items.forEach((item) => {
      const video = item.querySelector('.royal-window__video');
      if (!video) return;

      item.addEventListener('mouseenter', () => {
        if (window.innerWidth <= 768) return;
        video.play().catch(() => {});
      });
      item.addEventListener('mouseleave', () => {
        if (window.innerWidth <= 768) return;
        video.pause();
        video.currentTime = 0;
      });
      item.addEventListener('click', (e) => {
        if (Math.abs(lastDeltaX) > 3 || isDragging) {
          e.preventDefault();
          return;
        }
        const videoSrc = item.dataset.video;
        if (videoSrc && typeof window.openVideoModal === 'function') {
          window.openVideoModal(videoSrc);
        }
      });
    });
  }

  // Start
  buildGallery();
})();
