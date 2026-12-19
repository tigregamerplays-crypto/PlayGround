import * as THREE from './vendor/three/three.module.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.js';

const menuScreen = document.getElementById('menuScreen');
const gameScreen = document.getElementById('gameScreen');
const canvas = document.getElementById('gameCanvas');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');
const modalAction = document.getElementById('modalAction');

let mode = 'menu';
const keys = new Set();
let yaw = 0;
let pitch = -0.12;
let moveInput = { x: 0, y: 0 };
let joystickPointerId = null;
let dragActive = false;
let dragX = 0;
let dragY = 0;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#77aacf');
scene.fog = new THREE.Fog('#dce8e9', 42, 180);

const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 500);
const clock = new THREE.Clock();

scene.add(new THREE.HemisphereLight('#dceeff', '#b7b39f', 2.2));
const sun = new THREE.DirectionalLight('#fff4d6', 3.2);
sun.position.set(-25, 38, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -35;
sun.shadow.camera.right = 35;
sun.shadow.camera.top = 35;
sun.shadow.camera.bottom = -35;
sun.shadow.camera.far = 100;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.MeshStandardMaterial({ color: '#f3f3ef', roughness: 1, metalness: 0 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(300, 75, '#d8d8d2', '#e2e2dc');
grid.position.y = 0.008;
grid.material.opacity = 0.24;
grid.material.transparent = true;
scene.add(grid);

const player = new THREE.Group();
scene.add(player);
let mixer = null;
let character = null;

const loadingLabel = document.createElement('div');
loadingLabel.textContent = 'CARREGANDO PERSONAGEM...';
loadingLabel.style.cssText = 'position:absolute;left:50%;top:62%;transform:translate(-50%,-50%);padding:8px 12px;background:rgba(0,0,0,.7);font-size:12px;font-weight:700;z-index:5;pointer-events:none';
canvas.parentElement.appendChild(loadingLabel);

new GLTFLoader().load('./assets/character.glb', (gltf) => {
  character = gltf.scene;
  character.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
      if (object.material) {
        object.material.envMapIntensity = 0.8;
      }
    }
  });

  const box = new THREE.Box3().setFromObject(character);
  const size = box.getSize(new THREE.Vector3());
  const targetHeight = 1.82;
  const scale = targetHeight / Math.max(size.y, 0.001);
  character.scale.setScalar(scale);
  character.rotation.y = Math.PI;

  const scaledBox = new THREE.Box3().setFromObject(character);
  const center = scaledBox.getCenter(new THREE.Vector3());
  character.position.x -= center.x;
  character.position.z -= center.z;
  character.position.y -= scaledBox.min.y;

  player.add(character);
  mixer = gltf.animations?.length ? new THREE.AnimationMixer(character) : null;
  if (mixer) {
    const walkClip = gltf.animations.find((clip) => /walk|run|move/i.test(clip.name));
    if (walkClip) {
      const action = mixer.clipAction(walkClip);
      action.paused = true;
      action.play();
    }
  }
  loadingLabel.remove();
}, (progress) => {
  if (progress.total) {
    const percent = Math.round(progress.loaded / progress.total * 100);
    loadingLabel.textContent = `CARREGANDO PERSONAGEM... ${percent}%`;
  }
}, (error) => {
  console.error(error);
  loadingLabel.textContent = 'ERRO AO CARREGAR PERSONAGEM';
});

function openModal(title, text) {
  modalTitle.textContent = title;
  modalText.textContent = text;
  modal.classList.remove('hidden');
}
function closeModal() { modal.classList.add('hidden'); }

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function enterGame() {
  closeModal();
  mode = 'game';
  menuScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  document.getElementById('locationName').textContent = 'Base vazia';
  resize();
}

function returnToMenu() {
  mode = 'menu';
  keys.clear();
  dragActive = false;
  joystickPointerId = null;
  moveInput = { x: 0, y: 0 };
  const knob = document.getElementById('joystickKnob');
  if (knob) knob.style.transform = 'translate(0px, 0px)';
  gameScreen.classList.add('hidden');
  menuScreen.classList.remove('hidden');
}

const moveJoystick = document.getElementById('moveJoystick');
const joystickKnob = document.getElementById('joystickKnob');

function updateJoystick(event) {
  if (!moveJoystick || joystickPointerId !== event.pointerId) return;
  const rect = moveJoystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = event.clientX - cx;
  let dy = event.clientY - cy;
  const maxDistance = rect.width * 0.34;
  const distance = Math.hypot(dx, dy);
  if (distance > maxDistance) {
    dx = dx / distance * maxDistance;
    dy = dy / distance * maxDistance;
  }
  moveInput.x = dx / maxDistance;
  moveInput.y = dy / maxDistance;
  if (joystickKnob) joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

function resetJoystick(event) {
  if (event && joystickPointerId !== event.pointerId) return;
  joystickPointerId = null;
  moveInput = { x: 0, y: 0 };
  if (joystickKnob) joystickKnob.style.transform = 'translate(0px, 0px)';
}

if (moveJoystick) {
  moveJoystick.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    joystickPointerId = event.pointerId;
    moveJoystick.setPointerCapture?.(event.pointerId);
    updateJoystick(event);
  });
  moveJoystick.addEventListener('pointermove', updateJoystick);
  moveJoystick.addEventListener('pointerup', (event) => {
    event.preventDefault();
    moveJoystick.releasePointerCapture?.(event.pointerId);
    resetJoystick(event);
  });
  moveJoystick.addEventListener('pointercancel', resetJoystick);
}

window.addEventListener('resize', resize);
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (!modal.classList.contains('hidden')) closeModal();
    else if (mode === 'game') returnToMenu();
    return;
  }
  if (mode === 'game') keys.add(key);
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener('pointerdown', (event) => {
  if (mode !== 'game') return;
  if (event.target.closest?.('button, .touch-controls, .joystick')) return;
  dragActive = true;
  dragX = event.clientX;
  dragY = event.clientY;
  canvas.setPointerCapture?.(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragActive || mode !== 'game') return;
  const dx = event.clientX - dragX;
  const dy = event.clientY - dragY;
  dragX = event.clientX;
  dragY = event.clientY;
  yaw -= dx * 0.004;
  pitch = THREE.MathUtils.clamp(pitch - dy * 0.002, -0.45, 0.35);
});
canvas.addEventListener('pointerup', (event) => {
  dragActive = false;
  canvas.releasePointerCapture?.(event.pointerId);
});
canvas.addEventListener('pointercancel', () => { dragActive = false; });

[...document.querySelectorAll('[data-action]')].forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'play-story') enterGame();
    if (action === 'back-menu') returnToMenu();
    if (action === 'close-modal') closeModal();
    if (action === 'settings') openModal('Settings', 'WASD ou setas: mover\nArraste na tela: olhar\nShift: correr\nESC: voltar ao menu');
  });
});
modalAction.addEventListener('click', closeModal);

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (mode === 'game') {
    let forward = 0;
    let side = 0;
    if (keys.has('w') || keys.has('arrowup')) forward += 1;
    if (keys.has('s') || keys.has('arrowdown')) forward -= 1;
    if (keys.has('a') || keys.has('arrowleft')) side -= 1;
    if (keys.has('d') || keys.has('arrowright')) side += 1;
    forward = THREE.MathUtils.clamp(forward - moveInput.y, -1, 1);
    side = THREE.MathUtils.clamp(side + moveInput.x, -1, 1);

    if (forward || side) {
      const length = Math.hypot(forward, side);
      if (length > 1) { forward /= length; side /= length; }
      const speed = keys.has('shift') ? 7 : 4;
      const dx = Math.sin(yaw) * forward + Math.cos(yaw) * side;
      const dz = Math.cos(yaw) * forward - Math.sin(yaw) * side;
      player.position.x += dx * speed * dt;
      player.position.z += dz * speed * dt;
      player.rotation.y = Math.atan2(dx, dz);
      if (mixer) mixer.update(dt * 1.15);
    }

    const distance = 4.1;
    const height = 2.15;
    const target = player.position.clone().add(new THREE.Vector3(0, 1.15, 0));
    camera.position.set(
      target.x - Math.sin(yaw) * distance,
      target.y + height,
      target.z - Math.cos(yaw) * distance
    );
    camera.lookAt(target.x, target.y + pitch * 2.2, target.z);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

resize();
animate();
