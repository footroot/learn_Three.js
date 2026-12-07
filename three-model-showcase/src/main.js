import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================================
// 1. CONSTANTS & DEFAULTS
// ============================================================================
const canvas = document.querySelector('#scene');
const defaultCameraPos = new THREE.Vector3(0, 1.8, 4.5);
const defaultTarget = new THREE.Vector3(0, 0.9, 0);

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

const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.target.copy(defaultTarget);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.06;
orbitControls.minDistance = 1.5;
orbitControls.maxDistance = 12;
orbitControls.maxPolarAngle = Math.PI * 0.48;
orbitControls.update();

// ============================================================================
// 3. STAGE & PLACEHOLDER MODEL
// ============================================================================
const floor = new THREE.Mesh(
  new THREE.CylinderGeometry(3.2, 3.2, 0.12, 64),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.1 })
);
floor.position.y = -0.06;
floor.receiveShadow = true;
scene.add(floor);

// Placeholder hero object (we will add textures & .glb loading in upcoming steps)
const heroMaterial = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  roughness: 0.25,
  metalness: 0.85
});
const heroMesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.65, 0.22, 160, 32), heroMaterial);
heroMesh.position.copy(defaultTarget);
heroMesh.castShadow = true;
heroMesh.receiveShadow = true;
scene.add(heroMesh);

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

// ============================================================================
// 5. UI & KEYBOARD LISTENERS
// ============================================================================
const ui = {
  exposure: document.querySelector('#exposure'),
  keyIntensity: document.querySelector('#key-intensity'),
  resetCamera: document.querySelector('#reset-camera')
};

ui.exposure.addEventListener('input', () => {
  renderer.toneMappingExposure = Number(ui.exposure.value);
});

ui.keyIntensity.addEventListener('input', () => {
  keyLight.intensity = Number(ui.keyIntensity.value);
});

function resetCamera() {
  camera.position.copy(defaultCameraPos);
  orbitControls.target.copy(defaultTarget);
  orbitControls.update();
}

ui.resetCamera.addEventListener('click', resetCamera);

window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'c') resetCamera();
});

// ============================================================================
// 6. ANIMATION LOOP
// ============================================================================
function animate() {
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