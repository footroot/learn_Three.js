import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const canvas = document.querySelector('#scene');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b101b);

const defaultCameraPos = new THREE.Vector3(0, 2.2, 5.5);
const defaultTarget = new THREE.Vector3(0, 1.1, 0);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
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

// Ground plane to catch shadows
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Single hero object: sphere above the floor
const material = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  roughness: 0.35,
  metalness: 0.2
});
const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), material);
sphere.position.copy(defaultTarget);
sphere.castShadow = true;
sphere.receiveShadow = true;
scene.add(sphere);

// TransformControls attached to the sphere
const transformControls = new TransformControls(camera, renderer.domElement);
transformControls.attach(sphere);
const gizmoHelper = transformControls.getHelper();
scene.add(gizmoHelper);

// Pause OrbitControls while dragging a TransformControls handle
transformControls.addEventListener('dragging-changed', (event) => {
  orbitControls.enabled = !event.value;
});

// 1. AmbientLight
const ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
scene.add(ambientLight);

// 2. DirectionalLight
const dirLight = new THREE.DirectionalLight(0xf8fafc, 1.8);
dirLight.position.set(3.5, 5, 2.5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
scene.add(dirLight);

// 3. PointLight
const pointLight = new THREE.PointLight(0xf59e0b, 1.5, 12, 1.5);
pointLight.position.set(-2.2, 2.2, 1.8);
pointLight.castShadow = true;
scene.add(pointLight);

// Lighting & material UI bindings
const ambientInput = document.querySelector('#ambient-intensity');
const dirInput = document.querySelector('#dir-intensity');
const pointInput = document.querySelector('#point-intensity');
const roughnessInput = document.querySelector('#roughness');
const metalnessInput = document.querySelector('#metalness');
const shadowsInput = document.querySelector('#shadows-enabled');

ambientInput.addEventListener('input', () => {
  ambientLight.intensity = Number(ambientInput.value);
});

dirInput.addEventListener('input', () => {
  dirLight.intensity = Number(dirInput.value);
});

pointInput.addEventListener('input', () => {
  pointLight.intensity = Number(pointInput.value);
});

roughnessInput.addEventListener('input', () => {
  material.roughness = Number(roughnessInput.value);
});

metalnessInput.addEventListener('input', () => {
  material.metalness = Number(metalnessInput.value);
});

shadowsInput.addEventListener('change', () => {
  const enabled = shadowsInput.checked;
  renderer.shadowMap.enabled = enabled;
  dirLight.castShadow = enabled;
  pointLight.castShadow = enabled;
  floor.receiveShadow = enabled;
  sphere.castShadow = enabled;
  material.needsUpdate = true;
});

// Transform gizmo mode switcher + keyboard shortcuts
const modeButtons = document.querySelectorAll('[data-mode]');

function setTransformMode(mode) {
  modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  if (mode === 'off') {
    transformControls.enabled = false;
    gizmoHelper.visible = false;
  } else {
    transformControls.enabled = true;
    gizmoHelper.visible = true;
    transformControls.setMode(mode);
  }
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setTransformMode(btn.dataset.mode));
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'w') setTransformMode('translate');
  if (key === 'e') setTransformMode('rotate');
  if (key === 'r') setTransformMode('scale');
  if (key === 'h') setTransformMode('off');
  if (key === 'c') resetCamera();
});

// Reset camera & reset sphere actions
function resetCamera() {
  camera.position.copy(defaultCameraPos);
  orbitControls.target.copy(defaultTarget);
  orbitControls.update();
}

document.querySelector('#reset-camera').addEventListener('click', resetCamera);

document.querySelector('#reset-object').addEventListener('click', () => {
  sphere.position.copy(defaultTarget);
  sphere.rotation.set(0, 0, 0);
  sphere.scale.set(1, 1, 1);
});

const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();
  pointLight.position.x = Math.cos(t * 0.9) * 2.6;
  pointLight.position.z = Math.sin(t * 0.9) * 2.6;

  orbitControls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});


const gui = new dat.GUI({ width: 300 });