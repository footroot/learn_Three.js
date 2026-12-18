import * as THREE from 'three';

const canvas = document.querySelector('#funnel-canvas');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 7);

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// 1. Create a crisp Matrix glyph texture using an offscreen 2D canvas
function createMatrixGlyphTexture() {
  const glyphCanvas = document.createElement('canvas');
  glyphCanvas.width = 128;
  glyphCanvas.height = 128;
  const ctx = glyphCanvas.getContext('2d');

  const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ<>/\\*+=#';
  ctx.clearRect(0, 0, glyphCanvas.width, glyphCanvas.height);
  ctx.font = 'bold 88px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft outer glow + bright inner Matrix green
  ctx.shadowColor = '#22c55e';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#4ade80';

  for (let i = 0; i < 6; i++) {
    const ch = chars[Math.floor(Math.random() * chars.length)];
    ctx.fillText(ch, 64, 64);
  }

  const texture = new THREE.CanvasTexture(glyphCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const glyphTexture = createMatrixGlyphTexture();

// 2. Build a funnel shape of Matrix code particles
const count = 1400;
const positions = new Float32Array(count * 3);
const baseAngles = new Float32Array(count);
const baseDepths = new Float32Array(count);
const speeds = new Float32Array(count);

function funnelRadiusAtDepth(depthT) {
  // depthT: 0 (wide mouth near viewer) -> 1 (narrow throat deep inside the funnel)
  return THREE.MathUtils.lerp(4.6, 0.28, Math.pow(depthT, 1.3));
}

function updateParticlePositions(swirlAmount = 0, pullAmount = 0) {
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    // Pull depthT toward 1 as the link gets "swallowed" down the funnel
    const depthT = (baseDepths[i] + pullAmount * speeds[i]) % 1;
    const z = THREE.MathUtils.lerp(6, -18, depthT);

    // Narrow radius as it enters the throat, then contract inward on pullAmount
    const radius = funnelRadiusAtDepth(depthT) * THREE.MathUtils.lerp(1, 0.22, pullAmount);
    const angle = baseAngles[i] + swirlAmount * (1.2 + depthT * 2.5);

    positions[i3] = Math.cos(angle) * radius;
    positions[i3 + 1] = Math.sin(angle) * radius - pullAmount * 0.25 * Math.sin(angle * 2);
    positions[i3 + 2] = z;
  }
  geometry.attributes.position.needsUpdate = true;
}

for (let i = 0; i < count; i++) {
  baseAngles[i] = Math.random() * Math.PI * 2;
  baseDepths[i] = Math.random();
  speeds[i] = 0.25 + Math.random() * 0.65;
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

const material = new THREE.PointsMaterial({
  size: 0.24,
  map: glyphTexture,
  transparent: true,
  opacity: 0.92,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});

const funnelPoints = new THREE.Points(geometry, material);
scene.add(funnelPoints);
updateParticlePositions(0, 0);

// 3. Intercept link clicks, animate the funnel swallow, then redirect
let isTransitioning = false;
let startTime = 0;
let durationMs = 1000;
let targetUrl = '';
let redirectTimer = null;

function easeInExpo(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, 10 * x - 10);
}

function startFunnelSwallow(url, duration = 1000) {
  if (isTransitioning || !url) return;

  isTransitioning = true;
  targetUrl = url;
  durationMs = duration;
  startTime = performance.now();

  camera.position.set(0, 0, 7);
  canvas.classList.add('is-active');

  clearTimeout(redirectTimer);
  redirectTimer = setTimeout(() => {
    window.location.href = targetUrl;
  }, durationMs);
}

document.querySelectorAll('a.funnel-link').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }

    event.preventDefault();
    const customDuration = Number(link.dataset.duration);
    startFunnelSwallow(
      link.href,
      Number.isFinite(customDuration) && customDuration > 0 ? customDuration : 1000
    );
  });
});

// Reset overlay if user clicks Back in the browser
window.addEventListener('pageshow', () => {
  clearTimeout(redirectTimer);
  isTransitioning = false;
  targetUrl = '';
  canvas.classList.remove('is-active');
  camera.position.set(0, 0, 7);
  updateParticlePositions(0, 0);
});

function animate(now) {
  if (isTransitioning) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / durationMs, 1);
    const swallow = easeInExpo(progress);

    updateParticlePositions(progress * Math.PI * 1.5, swallow);
    camera.position.z = THREE.MathUtils.lerp(7, -15, swallow);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});