console.log('Particles: Script loaded');

// Configuration
const CONFIG = {
  count: 100,
  color: '#ffffff',
  speed: 0.5,
  size: 2
};

class BackgroundParticleSystem {
  constructor(containerId) {
    this.containerId = containerId;
    this.container = document.getElementById(containerId);

    if (!this.container) {
      console.error(`Particles: Container element '#${containerId}' not found.`);
      return;
    }

    console.log(`Particles: Initializing system for #${containerId}`);

    // Create Canvas
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');

    // Style Canvas
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.pointerEvents = 'none'; // Allow clicks to pass through
    this.canvas.style.zIndex = '0';

    // Append
    this.container.appendChild(this.canvas);

    // State
    this.width = 0;
    this.height = 0;
    this.particles = [];

    // Bind methods
    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);

    // Init
    this.resize();
    this.initParticles();
    this.animate();

    window.addEventListener('resize', this.resize);
  }

  resize() {
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;

    // Handle High DPI
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.scale(dpr, dpr);

    // Re-distribute particles if needed (optional)
  }

  initParticles() {
    this.particles = [];
    for (let i = 0; i < CONFIG.count; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * CONFIG.speed,
        vy: (Math.random() - 0.5) * CONFIG.speed,
        size: Math.random() * CONFIG.size + 1,
        alpha: Math.random() * 0.5 + 0.1
      });
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    this.ctx.fillStyle = CONFIG.color;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      // Move
      p.x += p.vx;
      p.y += p.vy;

      // Wrap
      if (p.x < 0) p.x = this.width;
      if (p.x > this.width) p.x = 0;
      if (p.y < 0) p.y = this.height;
      if (p.y > this.height) p.y = 0;

      // Draw
      this.ctx.globalAlpha = p.alpha;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    requestAnimationFrame(this.animate);
  }
}

// Initialize when DOM is ready
function startParticles() {
  console.log('Particles: DOM Ready, starting systems...');

  // Check if containers exist
  const capContainer = document.getElementById('particles-js');
  const hwContainer = document.getElementById('particles-hardware');

  if (capContainer) {
    new BackgroundParticleSystem('particles-js');
  } else {
    console.warn('Particles: #particles-js container missing');
  }

  if (hwContainer) {
    new BackgroundParticleSystem('particles-hardware');
  } else {
    console.warn('Particles: #particles-hardware container missing');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startParticles);
} else {
  startParticles();
}
