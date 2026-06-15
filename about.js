// --- Core Constants and Settings ---
const TOTAL_FRAMES = 240;
const FRAME_DIRECTORY = './Frames/';
const FRAME_PREFIX = 'ezgif-frame-';
const LOOPS_COUNT = 1; // 1 full cycle over the entire page height (exactly once)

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
const rightStatsPanel = document.getElementById('right-stats-panel');
const aboutCard1 = document.getElementById('about-card-1');
const aboutCard2 = document.getElementById('about-card-2');
const aboutCard3 = document.getElementById('about-card-3');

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
      this.size = Math.random() * 120 + 80;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = -(Math.random() * 0.3 + 0.2);
      this.alpha = 0;
      this.maxAlpha = Math.random() * 0.12 + 0.04;
      this.life = Math.random() * 800 + 400;
      this.maxLife = this.life;
      this.r = 239;
      this.g = Math.random() * 40;
      this.b = Math.random() * 40;
    } else {
      this.size = Math.random() * 3 + 1;
      this.speedX = (Math.random() - 0.5) * 0.8;
      this.speedY = -(Math.random() * 1.5 + 0.8);
      this.alpha = Math.random() * 0.6 + 0.2;
      this.life = Math.random() * 300 + 100;
      this.maxLife = this.life;
      
      if (Math.random() > 0.25) {
        this.r = 239;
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
  "CONNECTING ABOUT SERVICES...",
  "SYNCHRONIZING LIGHT SCHEMAS...",
  "ACTIVATING PARTICLES FOR RUN...",
  "LOADING BEBAS NEUE ALIGNMENTS...",
  "CALIBRATING WALKING ALGORITHMS...",
  "STRENGTH METHOD INITIATING...",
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
        preloaderStatus.innerText = "ABOUT DOMAIN ACTIVE.";
        setTimeout(fadeOutPreloader, 400);
      }
    };
    
    img.onerror = () => {
      console.error(`Error loading walk frame: ${paddedIndex}`);
      state.loadedCount++;
      if (state.loadedCount === TOTAL_FRAMES) {
        state.isLoaded = true;
        preloaderStatus.innerText = "ABOUT DOMAIN ACTIVE.";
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

  const zoomFactor = 1.0 + (scaleProgress * 0.22);
  
  const swayPhase = scaleProgress * TOTAL_FRAMES * LOOPS_COUNT;
  const swayX = Math.sin(swayPhase * (Math.PI * 2 / 120)) * 12;
  const swayY = Math.abs(Math.sin(swayPhase * (Math.PI * 2 / 120))) * 5.5;
  const swayRotation = Math.sin(swayPhase * (Math.PI * 2 / 240)) * 0.0035;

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
  
  particles.forEach(p => {
    p.update(state.scrollVelocity);
    p.draw();
  });
}

// --- Smooth Math Clamp Helper ---
function getClampOpacity(progress, startFadeIn, peakStart, peakEnd, endFadeOut) {
  if (progress < startFadeIn || progress > endFadeOut) {
    return 0;
  }
  if (progress >= peakStart && progress <= peakEnd) {
    return 1;
  }
  if (progress >= startFadeIn && progress < peakStart) {
    return (progress - startFadeIn) / (peakStart - startFadeIn);
  }
  if (progress > peakEnd && progress <= endFadeOut) {
    return 1 - (progress - peakEnd) / (endFadeOut - peakEnd);
  }
  return 0;
}

// --- Sync UI Components with Scroll Progression ---
function syncUIElements(progress) {
  // Stats panel slight parallax shift
  const statsOffset = progress * 40;
  rightStatsPanel.style.transform = `translateY(calc(-50% + ${statsOffset}px))`;
  
  // 1. Narrative Section 1: We Are Alpha
  // Active window: 0.0 -> 0.33, peak 0.05 -> 0.22
  const card1Opacity = getClampOpacity(progress, 0.0, 0.05, 0.22, 0.33);
  const card1Offset = 60 * (1 - card1Opacity);
  aboutCard1.style.opacity = card1Opacity;
  aboutCard1.style.transform = `translateY(${card1Offset}px)`;
  aboutCard1.style.pointerEvents = card1Opacity > 0.05 ? 'auto' : 'none';
  
  // 2. Narrative Section 2: The Sanctuary
  // Active window: 0.33 -> 0.66, peak 0.38 -> 0.55
  const card2Opacity = getClampOpacity(progress, 0.30, 0.38, 0.55, 0.66);
  const card2Offset = 60 * (1 - card2Opacity);
  aboutCard2.style.opacity = card2Opacity;
  aboutCard2.style.transform = `translateY(${card2Offset}px)`;
  aboutCard2.style.pointerEvents = card2Opacity > 0.05 ? 'auto' : 'none';
  
  // 3. Narrative Section 3: The Coaches
  // Active window: 0.66 -> 1.0, peak 0.72 -> 1.0
  const card3Opacity = getClampOpacity(progress, 0.63, 0.72, 1.0, 1.05);
  const card3Offset = 60 * (1 - card3Opacity);
  aboutCard3.style.opacity = card3Opacity;
  aboutCard3.style.transform = `translateY(${card3Offset}px)`;
  aboutCard3.style.pointerEvents = card3Opacity > 0.05 ? 'auto' : 'none';
}

// --- Main Animation Loop ---
function animate() {
  const lerpAmount = 0.085;
  state.interpolatedScrollProgress += (state.scrollProgress - state.interpolatedScrollProgress) * lerpAmount;
  
  if (Math.abs(state.scrollProgress - state.interpolatedScrollProgress) < 0.0001) {
    state.interpolatedScrollProgress = state.scrollProgress;
  }
  
  const totalVirtualFrames = TOTAL_FRAMES * LOOPS_COUNT;
  const virtualFrameFloat = state.interpolatedScrollProgress * totalVirtualFrames;
  
  const activeFrameIndex = Math.min(TOTAL_FRAMES - 1, Math.floor(virtualFrameFloat));
  
  drawFrame(activeFrameIndex, state.interpolatedScrollProgress);
  updateTelemetry(activeFrameIndex);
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
  
  const hrTarget = 72 + Math.min(state.scrollVelocity * 46, 85);
  state.heartRate += (hrTarget - state.heartRate) * 0.025;
  elHr.innerText = Math.round(state.heartRate);
  
  const walkSpeed = 3.2 + Math.min(state.scrollVelocity * 0.85, 4.3);
  elSpeed.innerText = walkSpeed.toFixed(1);
  
  const watts = state.scrollVelocity > 0 ? Math.round(150 + state.scrollVelocity * 90) : 0;
  elPower.innerText = watts;
  
  elFrame.innerText = activeFrameIndex + 1;
  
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
