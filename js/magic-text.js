/**
 * Magic Text Reveal - Vanilla JS Port
 * Translated from the React/Framer component to keep the site 100% Vanilla and blazingly fast.
 */

class MagicTextReveal {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'magic-text-canvas';

    this.textOverlay = document.createElement('div');
    this.textOverlay.className = 'magic-text-overlay';

    this.container.appendChild(this.canvas);
    this.container.appendChild(this.textOverlay);

    this.ctx = this.canvas.getContext('2d');

    // Options
    this.text = options.text || "Magic Text";
    this.color = options.color || "rgba(201, 168, 76, 1)"; // Default to Gold
    this.fontFamily = options.fontFamily || "'Cormorant Garamond', serif";
    this.fontWeight = options.fontWeight || 600;
    this.spread = options.spread || 40;
    this.speed = options.speed || 0.5;
    this.density = options.density || 4; // 1 to 5

    this.particles = [];
    this.lastTime = performance.now();
    this.isHovered = false;
    this.animationFrame = null;
    this.dpr = window.devicePixelRatio || 1;

    // Events
    this.container.addEventListener('mouseenter', () => {
      this.isHovered = true;
      this.textOverlay.style.opacity = '1';
    });
    this.container.addEventListener('mouseleave', () => {
      this.isHovered = false;
      this.textOverlay.style.opacity = '0';
    });
    this.container.addEventListener('touchstart', (e) => {
      this.isHovered = !this.isHovered;
      this.textOverlay.style.opacity = this.isHovered ? '1' : '0';
    }, { passive: true });

    window.addEventListener('resize', () => this.init());

    this.init();
    this.animate();
  }

  get fontSize() {
    // Responsive font size calculation
    const isMobile = window.innerWidth <= 768;
    return isMobile ? 18 : 32;
  }

  init() {
    const rect = this.container.getBoundingClientRect();
    this.canvas.width = rect.width * this.dpr;
    this.canvas.height = rect.height * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);

    this.textOverlay.textContent = this.text;
    this.textOverlay.style.color = this.color;
    this.textOverlay.style.fontFamily = this.fontFamily;
    this.textOverlay.style.fontWeight = this.fontWeight;
    this.textOverlay.style.fontSize = `${this.fontSize}px`;

    this.createParticles();
  }

  createParticles() {
    this.particles = [];

    // Create offscreen canvas for text sampling
    const offscreen = document.createElement('canvas');
    const octx = offscreen.getContext('2d');

    offscreen.width = this.canvas.width;
    offscreen.height = this.canvas.height;

    octx.fillStyle = this.color;
    octx.font = `${this.fontWeight} ${this.fontSize * this.dpr}px ${this.fontFamily}`;
    octx.textAlign = "center";
    octx.textBaseline = "middle";

    const textX = offscreen.width / 2;
    const textY = offscreen.height / 2;

    // Handle multiline text if it contains commas or is very long
    const words = this.text.split(', ');
    if (words.length > 1 && window.innerWidth < 768) {
      octx.fillText(words[0] + ',', textX, textY - (this.fontSize * this.dpr * 0.6));
      octx.fillText(words[1], textX, textY + (this.fontSize * this.dpr * 0.6));
    } else {
      octx.fillText(this.text, textX, textY);
    }

    const imageData = octx.getImageData(0, 0, offscreen.width, offscreen.height);
    const data = imageData.data;

    const transformedDensity = 6 - this.density;
    const sampleRate = Math.max(2, Math.round(this.dpr)) * transformedDensity;

    const spreadRadius = 100 * this.dpr;

    for (let y = 0; y < offscreen.height; y += sampleRate) {
      for (let x = 0; x < offscreen.width; x += sampleRate) {
        const index = (y * offscreen.width + x) * 4;
        const alpha = data[index + 3];

        if (alpha > 0) {
          const originalAlpha = alpha / 255;
          const angle = Math.random() * Math.PI * 2;
          const distance = Math.random() * spreadRadius;
          const initialX = x + Math.cos(angle) * distance;
          const initialY = y + Math.sin(angle) * distance;

          this.particles.push({
            x: initialX / this.dpr,
            y: initialY / this.dpr,
            originalX: x / this.dpr,
            originalY: y / this.dpr,
            color: `rgba(${data[index]}, ${data[index + 1]}, ${data[index + 2]}`,
            opacity: originalAlpha * 0.3,
            originalAlpha: originalAlpha,
            floatingSpeed: Math.random() * 2 + 1,
            floatingAngle: Math.random() * Math.PI * 2,
            targetOpacity: Math.random() * originalAlpha * 0.5,
            sparkleSpeed: Math.random() * 2 + 1
          });
        }
      }
    }
  }

  updateAndDraw(deltaTime) {
    const FLOAT_RADIUS = this.spread;
    const RETURN_SPEED = 3;
    const TRANSITION_SPEED = 5 * this.speed;
    const FADE_SPEED = 13;
    const time = performance.now() * 0.001;

    this.ctx.clearRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr);

    for (let p of this.particles) {
      if (this.isHovered) {
        // Return to original pos
        const dx = p.originalX - p.x;
        const dy = p.originalY - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0.5) {
          p.x += (dx / dist) * RETURN_SPEED * deltaTime * 60;
          p.y += (dy / dist) * RETURN_SPEED * deltaTime * 60;
        } else {
          p.x = p.originalX;
          p.y = p.originalY;
        }
        p.opacity = Math.max(0, p.opacity - FADE_SPEED * deltaTime);
      } else {
        // Float wildly
        p.floatingAngle += deltaTime * p.floatingSpeed * 1.5;
        const uniqueOffset = p.floatingSpeed * 2000;

        const noiseX = (Math.sin(time * p.floatingSpeed + p.floatingAngle) * 1.2 + Math.sin((time + uniqueOffset) * 0.5) * 0.8) * 0.6;
        const noiseY = (Math.cos(time * p.floatingSpeed + p.floatingAngle * 1.5) * 0.6 + Math.cos((time + uniqueOffset) * 0.5) * 0.4) * 0.6;

        const targetX = p.originalX + (FLOAT_RADIUS * noiseX);
        const targetY = p.originalY + (FLOAT_RADIUS * noiseY);

        p.x += (targetX - p.x) * TRANSITION_SPEED * deltaTime;
        p.y += (targetY - p.y) * TRANSITION_SPEED * deltaTime;

        // Sparkle opacity
        const opacityDiff = p.targetOpacity - p.opacity;
        p.opacity += opacityDiff * p.sparkleSpeed * deltaTime * 3;

        if (Math.abs(opacityDiff) < 0.01) {
          p.targetOpacity = Math.random() < 0.5 ? Math.random() * 0.1 * p.originalAlpha : p.originalAlpha * 3;
          p.sparkleSpeed = Math.random() * 3 + 1;
        }
      }

      // Draw particle
      if (p.opacity > 0) {
        this.ctx.fillStyle = `${p.color}, ${Math.min(1, p.opacity)})`;
        this.ctx.fillRect(p.x, p.y, 1.5, 1.5);
      }
    }
  }

  animate = () => {
    const currentTime = performance.now();
    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1); // cap deltaTime
    this.lastTime = currentTime;

    this.updateAndDraw(deltaTime);
    this.animationFrame = requestAnimationFrame(this.animate);
  }
}

// Initialize on DOM Load
document.addEventListener('DOMContentLoaded', () => {
  new MagicTextReveal('magicTextWrapper', {
    text: "Jo Dridha Rakhe Dharma Ko, Tihi Rakhe Kartar",
    color: "rgba(201, 168, 76, 1)",
    fontFamily: "'Cormorant Garamond', serif",
    fontWeight: 600
  });
});
