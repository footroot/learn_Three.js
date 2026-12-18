import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ============================================================================
// 1. CONSTANTS & DEFAULTS
// ============================================================================
const canvas = document.querySelector('#scene');
// =============================
//this is the size of the model
// ===========================
const MODEL_TARGET_SIZE = 1.8;

// Degrees per second, converted to radians for Three.js rotations.
// ========================
// tis is the speed of rotation. if negative values rotates oposite direction
// =========================
const KNOT_HORIZONTAL_SPEED = THREE.MathUtils.degToRad(5);
const KNOT_VERTICAL_SPEED = THREE.MathUtils.degToRad(10);

// ================================
// where is the model appear from
// ===============================
const defaultCameraPos = new THREE.Vector3(0, 1.8, 4.5);
const defaultTarget = new THREE.Vector3(0, 0.9, 0);
// Shared by the GLTF loaders (Zone 3) and frame loop (Zone 6).
const clock = new THREE.Clock();

let animationMixer = null;
let currentFinishKey = 'brushed';
let currentSurfaceMode = 'studio'; // 'original' | 'studio'
let activeModelType = 'knot';      // 'knot' | 'glb'
let isKnotSpinning = true; //why is in color grey and not white

const desiredCameraPos = defaultCameraPos.clone();
const desiredTarget = defaultTarget.clone();
let isTransitioningCamera = false;
const CAM_LERP_SPEED = 0.08;

function requestCameraTransition(nextPos, nextTarget) {
  desiredCameraPos.copy(nextPos);
  desiredTarget.copy(nextTarget);
  isTransitioningCamera = true;
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hoveredHotspot = null;

// ============================================================================
// 2. SCENE, CAMERA, RENDERER & ORBIT CONTROLS
// ============================================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.copy(defaultCameraPos);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTexture;
scene.environmentIntensity = 1;
pmremGenerator.dispose();

const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.target.copy(defaultTarget);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.06;
orbitControls.minDistance = 1.2;
orbitControls.maxDistance = 12;
orbitControls.maxPolarAngle = Math.PI * 0.48;
orbitControls.update();

// Post-processing pipeline (subtle studio bloom)
const composer = new EffectComposer(renderer);
composer.setSize(window.innerWidth, window.innerHeight);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.2,  // strength: subtle glow for studio realism
  0.35, // radius
  0.85  // threshold: only bright highlights & emissive hotspots bloom
);
composer.addPass(bloomPass);

// ============================================================================
// 3. STAGE, PBR TEXTURES & MODEL CONTAINER
// ============================================================================
const floor = new THREE.Mesh(
  new THREE.CylinderGeometry(3.2, 3.2, 0.12, 64),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.1 })
);
floor.position.y = -0.06;
floor.receiveShadow = true;
scene.add(floor);

function createBrushedMetalTextures() {
  const size = 256;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#cbd5e1';
  cCtx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#666666';
  rCtx.fillRect(0, 0, size, size);

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d');
  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const streak = (Math.random() - 0.5) * 40;

    const cVal = Math.max(150, Math.min(245, Math.round(210 + streak)));
    cCtx.fillStyle = `rgb(${cVal}, ${cVal + 4}, ${cVal + 10})`;
    cCtx.fillRect(0, y, size, 1);

    const rVal = Math.max(40, Math.min(210, Math.round(105 - streak)));
    rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
    rCtx.fillRect(0, y, size, 1);

    const ny = Math.max(96, Math.min(160, Math.round(128 + streak * 0.7)));
    nCtx.fillStyle = `rgb(128, ${ny}, 255)`;
    nCtx.fillRect(0, y, size, 1);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const normalMap = new THREE.CanvasTexture(normalCanvas);

  [map, roughnessMap, normalMap].forEach((tex) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
  });

  return { map, normalMap, roughnessMap };
}

const brushedMaps = createBrushedMetalTextures();

const heroMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  map: brushedMaps.map,
  normalMap: brushedMaps.normalMap,
  normalScale: new THREE.Vector2(0.45, 0.45),
  roughnessMap: brushedMaps.roughnessMap,
  roughness: 0.35,
  metalness: 0.85
});

// Shared parent provides a rotation origin at the model center.
const modelPivot = new THREE.Group();
scene.add(modelPivot);

const modelContainer = new THREE.Group();
modelPivot.add(modelContainer);

const hotspotGroup = new THREE.Group();
modelPivot.add(hotspotGroup);

const hotspotGeo = new THREE.SphereGeometry(0.065, 24, 24);

function createHotspotPin(data, localPos) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.1
  });

  const pin = new THREE.Mesh(hotspotGeo, mat);
  pin.position.copy(localPos);
  pin.userData.hotspot = data;
  pin.userData.baseScale = 1;
  return pin;
}

function clearHotspots() {
  while (hotspotGroup.children.length > 0) {
    const pin = hotspotGroup.children[0];
    hotspotGroup.remove(pin);
    if (pin.material) pin.material.dispose();
  }
}

function rebuildHotspotsForCurrentModel() {
  clearHotspots();

  const box = new THREE.Box3().setFromObject(modelContainer);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const yBase = Number.isFinite(box.min.y) ? box.min.y : 0;
  const yMid = Number.isFinite(center.y) ? center.y : 0.9;
  const yTop = Number.isFinite(box.max.y) ? box.max.y : 1.8;
  const xSpan = Math.max(size.x * 0.5, 0.55);
  const zSpan = Math.max(size.z * 0.5, 0.55);

  const pins = [
    {
      pos: new THREE.Vector3(0, yTop + 0.12, 0),
      title: 'Crown / Top Profile',
      desc: 'Inspecting upper silhouette, lighting highlights, and top-down surface finish.',
      camPos: new THREE.Vector3(0.4, yTop + 1.1, zSpan * 2.1 + 0.9),
      target: new THREE.Vector3(0, yMid + 0.15, 0)
    },
    {
      pos: new THREE.Vector3(xSpan + 0.1, yMid, zSpan * 0.4),
      title: 'Side Contour & Reflections',
      desc: 'Viewing side curvature, rim light separation, and PBR roughness response.',
      camPos: new THREE.Vector3(xSpan * 2.3 + 1.1, yMid + 0.35, zSpan * 0.8),
      target: new THREE.Vector3(0, yMid, 0)
    },
    {
      pos: new THREE.Vector3(-xSpan * 0.6, Math.max(yBase + 0.15, yMid * 0.45), zSpan + 0.1),
      title: 'Pedestal Contact & Base',
      desc: 'Checking ground contact at y = 0, cast shadow alignment, and lower geometry.',
      camPos: new THREE.Vector3(-0.9, Math.max(yBase + 0.55, 0.5), zSpan * 2.4 + 1.1),
      target: new THREE.Vector3(0, Math.max(yBase + 0.25, yMid * 0.5), 0)
    }
  ];

  pins.forEach((item) => {
    // Store view points in pivot-local space so they follow the model's rotation.
    const info = {
      title: item.title,
      desc: item.desc,
      camPos: item.camPos.clone().sub(modelPivot.position),
      target: item.target.clone().sub(modelPivot.position)
    };
    const pin = createHotspotPin(info, item.pos);
    hotspotGroup.add(pin);
  });
}

const gltfLoader = new GLTFLoader();

function playFirstGltfAnimation(root, clips) {
  // Static GLBs have no clips, so leave them unchanged.
  if (clips.length === 0) {
    console.info('This GLB has no animation clips.');
    return;
  }

  // Start one clip; other clips may be alternate actions for the same model.
  animationMixer = new THREE.AnimationMixer(root);
  animationMixer.clipAction(clips[0]).play();
}

function normalizeAndFrameModel(root) {
  // 1. Measure world bounding box before scaling
  root.updateMatrixWorld(true);
  const initialBox = new THREE.Box3().setFromObject(root);
  const initialSize = initialBox.getSize(new THREE.Vector3());

  // 2. Scale uniformly so largest side matches MODEL_TARGET_SIZE
  const maxDim = Math.max(initialSize.x, initialSize.y, initialSize.z);
  if (maxDim > 0.0001) {
    root.scale.setScalar(MODEL_TARGET_SIZE / maxDim);
  }

  // 3. Center horizontally and sit flush on top of the pedestal (y = 0)
  root.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  const scaledSize = scaledBox.getSize(new THREE.Vector3());

  root.position.x -= scaledCenter.x;
  root.position.z -= scaledCenter.z;
  root.position.y -= scaledBox.min.y;

  const pivotHeight = scaledSize.y * 0.5;
  // Offset the children so moving the pivot preserves the grounded model position.
  modelPivot.position.set(0, pivotHeight, 0);
  modelContainer.position.set(0, -pivotHeight, 0);
  hotspotGroup.position.set(0, -pivotHeight, 0);

  // 4. Frame camera around the normalized model via smooth transition
  const midHeight = pivotHeight;
  defaultTarget.set(0, midHeight, 0);

  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const distance = Math.max((scaledSize.y / (2 * Math.tan(fovRad / 2))) * 1.7, 2.6);
  defaultCameraPos.set(0, midHeight + 0.6, distance);

  requestCameraTransition(defaultCameraPos, defaultTarget);
  rebuildHotspotsForCurrentModel();
}

function prepareLoadedModel(root) {
  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (!child.userData.originalMaterial) {
        child.userData.originalMaterial = child.material;
      }
      child.material = currentSurfaceMode === 'studio' ? heroMaterial : child.userData.originalMaterial;
    }
  });
}

function clearModelContainer() {
  // Stop actions before removing the model objects they animate.
  if (animationMixer) {
    animationMixer.stopAllAction();
    animationMixer = null;
  }

  modelPivot.position.set(0, 0, 0);
  modelPivot.rotation.set(0, 0, 0);
  modelContainer.position.set(0, 0, 0);
  modelContainer.rotation.set(0, 0, 0);
  hotspotGroup.position.set(0, 0, 0);
  hotspotGroup.rotation.set(0, 0, 0);

  while (modelContainer.children.length > 0) {
    const child = modelContainer.children[0];
    modelContainer.remove(child);
    child.traverse((node) => {
      if (node.isMesh && node.geometry) node.geometry.dispose();
    });
  }
}

function loadDemoTorusKnot() {
  clearModelContainer();
  activeModelType = 'knot';
  currentSurfaceMode = 'studio';

  const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.65, 0.22, 160, 32), heroMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.originalMaterial = heroMaterial;

  const group = new THREE.Group();
  group.add(mesh);
  modelContainer.add(group);
  normalizeAndFrameModel(group);
  syncUIState();
}

function loadGLBFromUrl(url) {
  gltfLoader.load(
    url,
    (gltf) => {
      clearModelContainer();
      activeModelType = 'glb';
      const root = gltf.scene;
      prepareLoadedModel(root);
      modelContainer.add(root);
      playFirstGltfAnimation(root, gltf.animations);
      normalizeAndFrameModel(root);
      syncUIState();
    },
    undefined,
    (error) => {
      console.warn(`Could not load ${url}:`, error);
      loadDemoTorusKnot();
    }
  );
}

function loadGLBFromFile(file) {
  const objectUrl = URL.createObjectURL(file);
  gltfLoader.load(
    objectUrl,
    (gltf) => {
      clearModelContainer();
      activeModelType = 'glb';
      const root = gltf.scene;
      prepareLoadedModel(root);
      modelContainer.add(root);
      playFirstGltfAnimation(root, gltf.animations);
      normalizeAndFrameModel(root);
      URL.revokeObjectURL(objectUrl);
      syncUIState();
    },
    undefined,
    (error) => {
      console.error('Error loading local .glb file:', error);
      URL.revokeObjectURL(objectUrl);
    }
  );
}

function setSurfaceMode(mode) {
  currentSurfaceMode = mode;
  modelContainer.traverse((child) => {
    if (child.isMesh && child.userData.originalMaterial) {
      child.material = mode === 'studio' ? heroMaterial : child.userData.originalMaterial;
      child.material.needsUpdate = true;
    }
  });
  syncUIState();
}

// ============================================================================
// 4. STUDIO LIGHTS
// ============================================================================
const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.7);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(3, 5, 3);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
rimLight.position.set(-3, 3.5, -3);
scene.add(rimLight);

// ============================================================================
// 5. UI & KEYBOARD LISTENERS
// ============================================================================
const ui = {
  exposure: document.querySelector('#exposure'),
  keyIntensity: document.querySelector('#key-intensity'),
  envIntensity: document.querySelector('#env-intensity'),
  btnModelKnot: document.querySelector('#btn-model-knot'),
  btnModelGlb: document.querySelector('#btn-model-glb'),
  btnModelUpload: document.querySelector('#btn-model-upload'),
  glbFileInput: document.querySelector('#glb-file-input'),
  btnModeOriginal: document.querySelector('#btn-mode-original'),
  btnModeStudio: document.querySelector('#btn-mode-studio'),
  finishButtons: document.querySelectorAll('[data-finish]'),
  roughness: document.querySelector('#roughness'),
  metalness: document.querySelector('#metalness'),
  resetCamera: document.querySelector('#reset-camera'),
  camButtons: document.querySelectorAll('[data-cam]'),
  toggleAutoRotate: document.querySelector('#toggle-autorotate'),
  toggleKnotSpin: document.querySelector('#toggle-knot-spin'),
  hotspotCard: document.querySelector('#hotspot-card'),
  hotspotTitle: document.querySelector('#hotspot-title'),
  hotspotDesc: document.querySelector('#hotspot-desc'),
  hotspotClose: document.querySelector('#hotspot-close')
};

function syncUIState() {
  ui.btnModelKnot.classList.toggle('active', activeModelType === 'knot');
  ui.btnModelGlb.classList.toggle('active', activeModelType === 'glb');
  ui.btnModeOriginal.disabled = activeModelType === 'knot';
  ui.btnModeOriginal.classList.toggle('active', currentSurfaceMode === 'original' && activeModelType === 'glb');
  ui.btnModeStudio.classList.toggle('active', currentSurfaceMode === 'studio');
  ui.finishButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.finish === currentFinishKey);
  });
}

ui.exposure.addEventListener('input', () => {
  renderer.toneMappingExposure = Number(ui.exposure.value);
});

ui.keyIntensity.addEventListener('input', () => {
  keyLight.intensity = Number(ui.keyIntensity.value);
});

ui.envIntensity.addEventListener('input', () => {
  scene.environmentIntensity = Number(ui.envIntensity.value);
});

ui.btnModelKnot.addEventListener('click', loadDemoTorusKnot);
ui.btnModelGlb.addEventListener('click', () => loadGLBFromUrl('/models/sample.glb'));
ui.btnModelUpload.addEventListener('click', () => ui.glbFileInput.click());
ui.glbFileInput.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (file) {
    loadGLBFromFile(file);
    ui.glbFileInput.value = '';
  }
});

ui.btnModeOriginal.addEventListener('click', () => {
  if (activeModelType === 'glb') setSurfaceMode('original');
});
ui.btnModeStudio.addEventListener('click', () => setSurfaceMode('studio'));

const finishPresets = {
  brushed: { color: 0xffffff, roughness: 0.35, metalness: 0.85, useMaps: true, normalScale: 0.45 },
  ceramic: { color: 0x38bdf8, roughness: 0.12, metalness: 0.05, useMaps: false, normalScale: 0 },
  carbon: { color: 0x334155, roughness: 0.65, metalness: 0.25, useMaps: true, normalScale: 0.25 }
};

function applyFinish(finishKey) {
  const preset = finishPresets[finishKey];
  if (!preset) return;
  currentFinishKey = finishKey;

  heroMaterial.color.setHex(preset.color);
  heroMaterial.roughness = preset.roughness;
  heroMaterial.metalness = preset.metalness;

  if (preset.useMaps) {
    heroMaterial.map = brushedMaps.map;
    heroMaterial.normalMap = brushedMaps.normalMap;
    heroMaterial.roughnessMap = brushedMaps.roughnessMap;
    heroMaterial.normalScale.set(preset.normalScale, preset.normalScale);
  } else {
    heroMaterial.map = null;
    heroMaterial.normalMap = null;
    heroMaterial.roughnessMap = null;
  }

  heroMaterial.needsUpdate = true;
  ui.roughness.value = String(preset.roughness);
  ui.metalness.value = String(preset.metalness);

  if (currentSurfaceMode !== 'studio') setSurfaceMode('studio');
  else syncUIState();
}

ui.finishButtons.forEach((btn) => {
  btn.addEventListener('click', () => applyFinish(btn.dataset.finish));
});

ui.roughness.addEventListener('input', () => {
  heroMaterial.roughness = Number(ui.roughness.value);
});

ui.metalness.addEventListener('input', () => {
  heroMaterial.metalness = Number(ui.metalness.value);
});

function resetCamera() {
  ui.camButtons.forEach((b) => b.classList.toggle('active', b.dataset.cam === 'hero'));
  requestCameraTransition(defaultCameraPos, defaultTarget);
}

ui.resetCamera.addEventListener('click', resetCamera);

window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'c') resetCamera();
});

function getCameraPreset(presetName) {
  const box = new THREE.Box3().setFromObject(modelContainer);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const yMid = Number.isFinite(center.y) ? center.y : defaultTarget.y;
  const radius = Math.max(size.x, size.y, size.z, 1.2) * 1.45;

  switch (presetName) {
    case 'front':
      return {
        pos: new THREE.Vector3(0, yMid + 0.15, radius * 1.35),
        target: new THREE.Vector3(0, yMid, 0)
      };
    case 'side':
      return {
        pos: new THREE.Vector3(radius * 1.35, yMid + 0.2, 0),
        target: new THREE.Vector3(0, yMid, 0)
      };
    case 'top':
      return {
        pos: new THREE.Vector3(0.01, yMid + radius * 1.55, radius * 0.35),
        target: new THREE.Vector3(0, yMid, 0)
      };
    case 'hero':
    default:
      return {
        pos: defaultCameraPos.clone(),
        target: defaultTarget.clone()
      };
  }
}

ui.camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = getCameraPreset(btn.dataset.cam);
    ui.camButtons.forEach((b) => b.classList.toggle('active', b === btn));
    requestCameraTransition(preset.pos, preset.target);
  });
});

ui.toggleAutoRotate.addEventListener('click', () => {
  orbitControls.autoRotate = !orbitControls.autoRotate;
  orbitControls.autoRotateSpeed = 1.6;
  ui.toggleAutoRotate.textContent = orbitControls.autoRotate ? 'Auto-Rotate: On' : 'Auto-Rotate: Off';
  ui.toggleAutoRotate.classList.toggle('active', orbitControls.autoRotate);
});

ui.toggleKnotSpin.addEventListener('click', () => {
  isKnotSpinning = !isKnotSpinning;
  ui.toggleKnotSpin.textContent = isKnotSpinning
    ? 'Knot Spin: on'
    : 'Knot Spin: off';
  ui.toggleKnotSpin.classList.toggle('active', isKnotSpinning);
});

orbitControls.addEventListener('start', () => {
  isTransitioningCamera = false;
});

function updatePointerNDC(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function showHotspotCard(info) {
  if (!ui.hotspotCard) return;
  ui.hotspotTitle.textContent = info.title;
  ui.hotspotDesc.textContent = info.desc;
  ui.hotspotCard.classList.remove('hidden');
}

function hideHotspotCard() {
  if (!ui.hotspotCard) return;
  ui.hotspotCard.classList.add('hidden');
}

if (ui.hotspotClose) {
  ui.hotspotClose.addEventListener('click', hideHotspotCard);
}

canvas.addEventListener('pointermove', (event) => {
  updatePointerNDC(event);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(hotspotGroup.children, false);
  const nextHit = hits.length > 0 ? hits[0].object : null;

  if (hoveredHotspot && hoveredHotspot !== nextHit) {
    hoveredHotspot.scale.setScalar(1);
    hoveredHotspot.material.emissiveIntensity = 0.65;
  }

  hoveredHotspot = nextHit;
  if (hoveredHotspot) {
    hoveredHotspot.scale.setScalar(1.35);
    hoveredHotspot.material.emissiveIntensity = 1.25;
    canvas.style.cursor = 'pointer';
  } else {
    canvas.style.cursor = 'grab';
  }
});

let pointerDownPos = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (event) => {
  pointerDownPos = { x: event.clientX, y: event.clientY };
});

canvas.addEventListener('pointerup', (event) => {
  const movedDist = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
  if (movedDist > 5) return; // Ignore drags

  updatePointerNDC(event);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(hotspotGroup.children, false);

  if (hits.length > 0) {
    const info = hits[0].object.userData.hotspot;
    if (info) {
      showHotspotCard(info);
      // Convert the selected view back to world space using the current pivot.
      const camPos = modelPivot.localToWorld(info.camPos.clone());
      const target = modelPivot.localToWorld(info.target.clone());
      requestCameraTransition(camPos, target);
    }
  }
});

loadDemoTorusKnot();

// ============================================================================
// 6. ANIMATION LOOP
// ============================================================================
function animate() {
  // Use elapsed seconds so animation speed does not depend on frame rate.
  const delta = clock.getDelta();

  if (animationMixer) {
    animationMixer.update(delta);
  }

  if (activeModelType === 'knot' && isKnotSpinning) {
    const horizontalStep = KNOT_HORIZONTAL_SPEED * delta;
    const verticalStep = KNOT_VERTICAL_SPEED * delta;

    // The shared pivot keeps the model and hotspot pins aligned.
    modelPivot.rotation.y += horizontalStep;
    modelPivot.rotation.x += verticalStep;
  }
  
  if (isTransitioningCamera) {
    camera.position.lerp(desiredCameraPos, CAM_LERP_SPEED);
    orbitControls.target.lerp(desiredTarget, CAM_LERP_SPEED);

    if (
      camera.position.distanceTo(desiredCameraPos) < 0.01 &&
      orbitControls.target.distanceTo(desiredTarget) < 0.01
    ) {
      camera.position.copy(desiredCameraPos);
      orbitControls.target.copy(desiredTarget);
      isTransitioningCamera = false;
    }
  }

  const pulse = 1 + Math.sin(performance.now() * 0.004) * 0.1;
  hotspotGroup.children.forEach((pin) => {
    const hoverBoost = pin === hoveredHotspot ? 1.35 : 1;
    pin.scale.setScalar(pulse * hoverBoost);
  });

  orbitControls.update();
  composer.render();
  requestAnimationFrame(animate);
}
animate();

// ============================================================================
// 7. RESIZE HANDLER
// ============================================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});