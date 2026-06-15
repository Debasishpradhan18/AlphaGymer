// --- Core Constants and Settings ---
const TOTAL_FRAMES = 240;
const FRAME_DIRECTORY = './Frames/';
const FRAME_PREFIX = 'ezgif-frame-';
const LOOPS_COUNT = 1; // Number of full walk cycles over the entire page height (exactly once)

// --- State Variables ---
const state = {
  frames: [],
  loadedCount: 0,
  isLoaded: false,
  isStarted: false,
  scrollProgress: 0,
  interpolatedScrollProgress: 0,
  lastScrollY: 0,
  scrollVelocity: 0,
  targetVelocity: 0,
  heartRate: 72,
  targetHeartRate: 72
};

// --- DOM Elements ---
const preloader = document.getElementById('preloader');
const preloaderPercent = document.getElementById('preloader-percent');
const preloaderStatus = document.getElementById('preloader-status');
const progressCircle = document.getElementById('progress-circle');
const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d');

// --- UI Elements to Sync with Scroll ---
const heroTitleBlock = document.getElementById('hero-title-block');
const rightStatsPanel = document.getElementById('right-stats-panel');
const bottomActions = document.getElementById('bottom-actions-container');
const leftSocialSidebar = document.getElementById('left-social-sidebar');

// --- Telemetry Elements ---
const elHr = document.getElementById('telemetry-hr');
const elSpeed = document.getElementById('telemetry-speed');
const elPower = document.getElementById('telemetry-power');
const elFrame = document.getElementById('telemetry-frame');
const elStatus = document.getElementById('telemetry-status');

// --- Particle Settings & Particles Array ---
const particles = [];
const MAX_PARTICLES = 120;

class Particle {
  constructor(isSmoke = false) {
    this.isSmoke = isSmoke;
    this.reset(true);
  }

  reset(initY = false) {
    this.x = Math.random() * canvas.width;
    this.y = initY ? Math.random() * canvas.height : canvas.height + 20;
    
    if (this.isSmoke) {
      // Large atmospheric smoke clouds
      this.size = Math.random() * 120 + 80;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = -(Math.random() * 0.3 + 0.2);
      this.alpha = 0;
      this.maxAlpha = Math.random() * 0.12 + 0.04;
      this.life = Math.random() * 800 + 400;
      this.maxLife = this.life;
      this.r = 239; // Red-tinted smoke matches React red accents
      this.g = Math.random() * 40;
      this.b = Math.random() * 40;
    } else {
      // Small dust/ember particles
      this.size = Math.random() * 3 + 1;
      this.speedX = (Math.random() - 0.5) * 0.8;
      this.speedY = -(Math.random() * 1.5 + 0.8);
      this.alpha = Math.random() * 0.6 + 0.2;
      this.life = Math.random() * 300 + 100;
      this.maxLife = this.life;
      
      // 75% red embers, 25% white dust
      if (Math.random() > 0.25) {
        this.r = 239; // matches Tailwind red-500 (#ef4444)
        this.g = Math.random() * 60 + 20;
        this.b = Math.random() * 20;
        this.glow = true;
      } else {
        this.r = 245;
        this.g = 245;
        this.b = 255;
        this.glow = false;
      }
    }
  }

  update(velocityFactor) {
    const vFactor = 1 + velocityFactor * 3;
    this.x += this.speedX;
    this.y += this.speedY * vFactor;
    this.life--;

    const lifeRatio = this.life / this.maxLife;
    if (this.isSmoke) {
      if (lifeRatio > 0.8) {
        this.alpha = this.maxAlpha * ((1 - lifeRatio) / 0.2);
      } else {
        this.alpha = this.maxAlpha * (lifeRatio / 0.8);
      }
    } else {
      this.alpha = lifeRatio * 0.8;
    }

    if (this.life <= 0 || this.x < 0 || this.x > canvas.width || this.y < -50) {
      this.reset(false);
    }
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    
    if (this.isSmoke) {
      const grad = ctx.createRadialGradient(this.x, this.y, 10, this.x, this.y, this.size);
      grad.addColorStop(0, `rgba(${this.r}, ${this.g}, ${this.b}, 0.18)`);
      grad.addColorStop(0.3, `rgba(${this.r}, ${this.g}, ${this.b}, 0.06)`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    } else {
      if (this.glow) {
        ctx.shadowBlur = this.size * 3;
        ctx.shadowColor = `rgba(${this.r}, ${this.g}, ${this.b}, 0.85)`;
      }
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${this.r}, ${this.g}, ${this.b})`;
      ctx.fill();
    }
    
    ctx.restore();
  }
}

// --- Initialize Particles ---
function initParticles() {
  particles.length = 0;
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push(new Particle(false));
  }
  for (let i = 0; i < 6; i++) {
    particles.push(new Particle(true));
  }
}

// --- Preload Assets ---
function padZero(num, size) {
  let s = num + "";
  while (s.length < size) s = "0" + s;
  return s;
}

const statusPhrases = [
  "CONNECTING WORKSPACE CHANNELS...",
  "SYNCHRONIZING CEILING NEON...",
  "CHARGING FLOATING SPARK EMISSION...",
  "LOADING BEBAS NEUE TYPOGRAPHY...",
  "STABILIZING CORE WALKING VECTOR...",
  "RESOLVING ATHLETE BIOMETRIC HUD...",
  "SYSTEM DEPLOYMENT READY."
];

function updatePreloaderProgress(progress) {
  const percent = Math.floor(progress * 100);
  preloaderPercent.innerText = `${percent}%`;
  
  const r = parseFloat(progressCircle.getAttribute('r'));
  const totalOffset = 2 * Math.PI * r;
  progressCircle.style.strokeDashoffset = totalOffset - (progress * totalOffset);
  
  const phraseIndex = Math.min(
    Math.floor(progress * statusPhrases.length),
    statusPhrases.length - 1
  );
  preloaderStatus.innerText = statusPhrases[phraseIndex];
}

function fadeOutPreloader() {
  preloader.classList.add('fade-out');
  state.isStarted = true;
  
  // Trigger initial triggers and animation loops
  onScroll();
  animate();
}

function preloadFrames() {
  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    const img = new Image();
    const paddedIndex = padZero(i, 3);
    img.src = `${FRAME_DIRECTORY}${FRAME_PREFIX}${paddedIndex}.jpg`;
    
    img.onload = () => {
      state.loadedCount++;
      const currentProgress = state.loadedCount / TOTAL_FRAMES;
      updatePreloaderProgress(currentProgress);
      
      if (state.loadedCount === TOTAL_FRAMES) {
        state.isLoaded = true;
        preloaderStatus.innerText = "ALPHA FITNESS CONTEXT ENGAGED.";
        setTimeout(fadeOutPreloader, 400);
      }
    };
    
    img.onerror = () => {
      console.error(`Error preloading frame: ${paddedIndex}`);
      state.loadedCount++;
      if (state.loadedCount === TOTAL_FRAMES) {
        state.isLoaded = true;
        preloaderStatus.innerText = "ALPHA FITNESS CONTEXT ENGAGED.";
        setTimeout(fadeOutPreloader, 400);
      }
    };
    
    state.frames.push(img);
  }
}

// --- Canvas Sizing ---
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  initParticles();
}

// --- Render Loop ---
function drawFrame(frameIndex, scaleProgress) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const activeFrame = state.frames[frameIndex];
  if (!activeFrame || !activeFrame.complete) return;
  
  const canvasAspect = canvas.width / canvas.height;
  const imageAspect = activeFrame.width / activeFrame.height;
  
  let drawW, drawH;
  
  if (canvasAspect > imageAspect) {
    drawW = canvas.width;
    drawH = canvas.width / imageAspect;
  } else {
    drawW = canvas.height * imageAspect;
    drawH = canvas.height;
  }

  // --- Push-In zoom factor (1.0 to 1.22) ---
  const zoomFactor = 1.0 + (scaleProgress * 0.22);
  
  // --- Walking sway calculations ---
  const swayPhase = scaleProgress * TOTAL_FRAMES * LOOPS_COUNT;
  const swayX = Math.sin(swayPhase * (Math.PI * 2 / 120)) * 12; // horizontal step weight
  const swayY = Math.abs(Math.sin(swayPhase * (Math.PI * 2 / 120))) * 5.5; // step bounce
  const swayRotation = Math.sin(swayPhase * (Math.PI * 2 / 240)) * 0.0035; // minor shoulder sway

  // Render centered frame with matrix transformations
  ctx.save();
  ctx.translate(canvas.width / 2 + swayX, canvas.height / 2 + swayY);
  ctx.rotate(swayRotation);
  ctx.scale(zoomFactor, zoomFactor);
  
  ctx.drawImage(
    activeFrame, 
    -drawW / 2, 
    -drawH / 2, 
    drawW, 
    drawH
  );
  
  ctx.restore();
  
  // --- Draw Floating Sparks & Smoke layers ---
  particles.forEach(p => {
    p.update(state.scrollVelocity);
    p.draw();
  });
}

// --- Sync UI Components with Scroll Progression ---
function syncUIElements(progress) {
  // 1. Scroll Down Indicator fades out once the user starts scrolling
  const scrollDownIndicator = document.getElementById('scroll-down-indicator');
  if (scrollDownIndicator) {
    const indicatorOpacity = Math.max(0, 1 - (progress / 0.12));
    scrollDownIndicator.style.opacity = indicatorOpacity;
    scrollDownIndicator.style.pointerEvents = indicatorOpacity > 0.05 ? 'auto' : 'none';
  }
  
  // 2. Add a very subtle parallax shift to the Hero Title block and Stats panel as you scroll
  const titleOffset = -progress * 60; // slight upward shift
  const statsOffset = progress * 40;  // slight downward shift
  
  heroTitleBlock.style.transform = `translateY(calc(-50% + ${titleOffset}px))`;
  rightStatsPanel.style.transform = `translateY(calc(-50% + ${statsOffset}px))`;
}

// --- Main Animation Loop ---
function animate() {
  const lerpAmount = 0.085; // smooth scrolling coefficient
  state.interpolatedScrollProgress += (state.scrollProgress - state.interpolatedScrollProgress) * lerpAmount;
  
  if (Math.abs(state.scrollProgress - state.interpolatedScrollProgress) < 0.0001) {
    state.interpolatedScrollProgress = state.scrollProgress;
  }
  
  const totalVirtualFrames = TOTAL_FRAMES * LOOPS_COUNT;
  const virtualFrameFloat = state.interpolatedScrollProgress * totalVirtualFrames;
  
  const activeFrameIndex = Math.min(TOTAL_FRAMES - 1, Math.floor(virtualFrameFloat));
  
  // Draw the animation visual frame
  drawFrame(activeFrameIndex, state.interpolatedScrollProgress);
  
  // Draw the HUD telemetry updates
  updateTelemetry(activeFrameIndex);
  
  // Draw the synchronized scrolling components opacities
  syncUIElements(state.interpolatedScrollProgress);
  
  requestAnimationFrame(animate);
}

// --- Technical Biometric HUD updates ---
function updateTelemetry(activeFrameIndex) {
  const currentScrollY = window.scrollY;
  const delta = Math.abs(currentScrollY - state.lastScrollY);
  state.lastScrollY = currentScrollY;
  
  state.targetVelocity = delta * 0.12;
  state.scrollVelocity += (state.targetVelocity - state.scrollVelocity) * 0.1;
  if (state.scrollVelocity < 0.02) state.scrollVelocity = 0;
  
  // 1. Dynamic Heart Rate
  state.targetHeartRate = 72 + Math.min(state.scrollVelocity * 46, 85);
  state.heartRate += (state.targetHeartRate - state.heartRate) * 0.025;
  elHr.innerText = Math.round(state.heartRate);
  
  // 2. Walk Speed Velocity (KM/H)
  const walkSpeed = 3.2 + Math.min(state.scrollVelocity * 0.85, 4.3);
  elSpeed.innerText = walkSpeed.toFixed(1);
  
  // 3. Power output (Watts)
  const watts = state.scrollVelocity > 0 
    ? Math.round(150 + state.scrollVelocity * 90) 
    : 0;
  elPower.innerText = watts;
  
  // 4. Current Frame index tracker
  elFrame.innerText = activeFrameIndex + 1;
  
  // 5. Update Status messages
  if (state.scrollVelocity > 2) {
    elStatus.innerText = "ADRENALINE PEAKING // GLYCOGEN DEFICIT";
    elStatus.style.color = "var(--color-primary)";
  } else if (state.scrollVelocity > 0.1) {
    elStatus.innerText = "WALK CYCLE ACTIVE // HIGH ENERGETICS";
    elStatus.style.color = "#fff";
  } else {
    elStatus.innerText = "STATUS NOMINAL // RECOVERING PHASES";
    elStatus.style.color = "var(--color-text-muted)";
  }
}

// --- Scroll listener ---
function onScroll() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  state.scrollProgress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  state.scrollProgress = Math.max(0, Math.min(1, state.scrollProgress));
}

// --- Entry Point ---
function initApp() {
  resizeCanvas();
  preloadFrames();
  
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('scroll', onScroll);
}

document.addEventListener('DOMContentLoaded', initApp);
