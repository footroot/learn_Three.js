import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

// ============================================================================
// 1. CONSTANTS & DEFAULTS
// ============================================================================
const canvas = document.querySelector('#scene');
const defaultCameraPos = new THREE.Vector3(0, 2.2, 5.5);
const defaultTarget = new THREE.Vector3(0, 1.1, 0);
const raycaster = new THREE.Raycaster();
raycaster.params.Line.threshold = 0.25;
const pointer = new THREE.Vector2();

// ============================================================================
// 2. SCENE, CAMERA, RENDERER & ORBIT CONTROLS
// ============================================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b101b);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.copy(defaultCameraPos);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.target.copy(defaultTarget);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.06;
orbitControls.minDistance = 2.2;
orbitControls.maxDistance = 14;
orbitControls.maxPolarAngle = Math.PI * 0.48;
orbitControls.update();

// ============================================================================
// 3. MESHES & TRANSFORM CONTROLS
// ============================================================================
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const sphereMaterial = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  roughness: 0.35,
  metalness: 0.2
});
const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), sphereMaterial);
sphere.position.copy(defaultTarget);
sphere.castShadow = true;
sphere.receiveShadow = true;
scene.add(sphere);

const transformControls = new TransformControls(camera, renderer.domElement);
transformControls.attach(sphere);
const gizmoHelper = transformControls.getHelper();
scene.add(gizmoHelper);

transformControls.addEventListener('dragging-changed', (event) => {
  orbitControls.enabled = !event.value;
});

// ============================================================================
// 4. LIGHTS (AND FUTURE LIGHT HELPERS)
// ============================================================================
const ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xf8fafc, 1.8);
dirLight.position.set(3.5, 5, 2.5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
scene.add(dirLight);

const pointLight = new THREE.PointLight(0xf59e0b, 1.5, 12, 1.5);
pointLight.position.set(-2.2, 2.2, 1.8);
pointLight.castShadow = true;
scene.add(pointLight);

const spotLight = new THREE.SpotLight(0x38bdf8, 4, 18, THREE.MathUtils.degToRad(32), 0.45, 1.5);
spotLight.position.set(2.5, 4.2, 3.2);
spotLight.target.position.copy(defaultTarget);
spotLight.castShadow = true;
spotLight.shadow.mapSize.set(1024, 1024);
scene.add(spotLight);
scene.add(spotLight.target);

const dirLightHelper = new THREE.DirectionalLightHelper(dirLight, 0.8);
const pointLightHelper = new THREE.PointLightHelper(pointLight, 0.25);
const spotLightHelper = new THREE.SpotLightHelper(spotLight);
const lightHelpers = [dirLightHelper, pointLightHelper, spotLightHelper];

lightHelpers.forEach((helper) => scene.add(helper));

// ============================================================================
// 5. UI & KEYBOARD LISTENERS
// ============================================================================
const ui = {
  ambient: document.querySelector('#ambient-intensity'),
  dir: document.querySelector('#dir-intensity'),
  point: document.querySelector('#point-intensity'),
  spot: document.querySelector('#spot-intensity'),
  spotAngle: document.querySelector('#spot-angle'),
  spotPenumbra: document.querySelector('#spot-penumbra'),
  roughness: document.querySelector('#roughness'),
  metalness: document.querySelector('#metalness'),
  shadows: document.querySelector('#shadows-enabled'),
  helpers: document.querySelector('#helpers-enabled'),
  modeButtons: document.querySelectorAll('[data-mode]'),
  resetCamera: document.querySelector('#reset-camera'),
  resetObject: document.querySelector('#reset-object'),
  selectedTarget: document.querySelector('#selected-target')
};

ui.ambient.addEventListener('input', () => (ambientLight.intensity = Number(ui.ambient.value)));
ui.dir.addEventListener('input', () => (dirLight.intensity = Number(ui.dir.value)));
ui.point.addEventListener('input', () => (pointLight.intensity = Number(ui.point.value)));
ui.spot.addEventListener('input', () => (spotLight.intensity = Number(ui.spot.value)));
ui.spotAngle.addEventListener('input', () => {
  spotLight.angle = THREE.MathUtils.degToRad(Number(ui.spotAngle.value));
});
ui.spotPenumbra.addEventListener('input', () => {
  spotLight.penumbra = Number(ui.spotPenumbra.value);
});

ui.roughness.addEventListener('input', () => (sphereMaterial.roughness = Number(ui.roughness.value)));
ui.metalness.addEventListener('input', () => (sphereMaterial.metalness = Number(ui.metalness.value)));

ui.shadows.addEventListener('change', () => {
  const enabled = ui.shadows.checked;
  renderer.shadowMap.enabled = enabled;
  dirLight.castShadow = enabled;
  pointLight.castShadow = enabled;
  spotLight.castShadow = enabled;
  floor.receiveShadow = enabled;
  sphere.castShadow = enabled;
  sphereMaterial.needsUpdate = true;
});

function setTransformMode(mode) {
  ui.modeButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode));
  if (mode === 'off') {
    transformControls.enabled = false;
    gizmoHelper.visible = false;
  } else {
    transformControls.enabled = true;
    gizmoHelper.visible = true;
    transformControls.setMode(mode);
  }
}

ui.modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setTransformMode(btn.dataset.mode));
});

function resetCamera() {
  camera.position.copy(defaultCameraPos);
  orbitControls.target.copy(defaultTarget);
  orbitControls.update();
}

ui.resetCamera.addEventListener('click', resetCamera);

ui.resetObject.addEventListener('click', () => {
  sphere.position.copy(defaultTarget);
  sphere.rotation.set(0, 0, 0);
  sphere.scale.set(1, 1, 1);
  selectTarget(sphere, 'Sphere');
});

// Raycaster click-selection snippet 
const pickableMap = new Map([
    [sphere, { object: sphere, label: 'Sphere'}],
    [dirLightHelper, { object: dirLight, label: 'Directional Light' }],
    [spotLightHelper, { object: spotLight, label: 'Spot Light'}]
]);
const pickableObjects = Array.from(pickableMap.keys());

function selectTarget(targetObject, label) {
    transformControls.attach(targetObject);
    ui.selectedTarget.textContent = label;
}

let downX = 0;
let downY = 0;

canvas.addEventListener('pointerdown', (event) => {
    downX = event.clientX;
    downY = event.clientY;
});

canvas.addEventListener('pointerup', (event) => {
    const moveDist = Math.hypot(event.clientX - downX, event.clientY - downY);
    if (moveDist > 5 || transformControls.dragging) return; // Ignore if dragged or moved too far

    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1; //check this values can be (2 + 1)

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickableObjects, true);

    if(hits.length > 0) {
        let current = hits[0].object;
        while (current && !pickableMap.has(current)) {
            current = current.parent;
        }
        if (current) {
            const picked = pickableMap.get(current);
            selectTarget(picked.object, picked.label);
        }
    }
});



window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'w') setTransformMode('translate');
  if (key === 'e') setTransformMode('rotate');
  if (key === 'r') setTransformMode('scale');
  if (key === 'h') setTransformMode('off');
  if (key === 'c') resetCamera();
});

// check if the snipped is in the correct place
ui.helpers.addEventListener('change', () => {
    const visible = ui.helpers.checked;
    lightHelpers.forEach((helper) => {
        helper.visible = visible;
    });
});

// ============================================================================
// 6. ANIMATION LOOP
// ============================================================================
const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();
  pointLight.position.x = Math.cos(t * 0.9) * 2.6;
  pointLight.position.z = Math.sin(t * 0.9) * 2.6;
//   is this the correct place for the update()
dirLightHelper.update();
spotLightHelper.update();

  orbitControls.update();
  renderer.render(scene, camera);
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
});