const menuScreen = document.getElementById('menuScreen');
const gameScreen = document.getElementById('gameScreen');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');
const modalAction = document.getElementById('modalAction');

let mode = 'menu';
let keys = new Set();
let lastTime = 0;
let yaw = 0;
let pitch = -0.02;
let player = { x: 0, y: 0, z: 1.7 };
let moveInput = { x: 0, y: 0 };
let joystickPointerId = null;
let dragActive = false;
let dragX = 0;
let dragY = 0;

function openModal(title, text) {
  modalTitle.textContent = title;
  modalText.textContent = text;
  modal.classList.remove('hidden');
}
function closeModal() { modal.classList.add('hidden'); }

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function enterGame() {
  closeModal();
  mode = 'game';
  menuScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  document.getElementById('locationName').textContent = 'Base vazia';
  resizeCanvas();
}

function returnToMenu() {
  mode = 'menu';
  keys.clear();
  dragActive = false;
  joystickPointerId = null;
  moveInput.x = 0;
  moveInput.y = 0;
  const knob = document.getElementById('joystickKnob');
  if (knob) knob.style.transform = 'translate(0px, 0px)';
  if (document.pointerLockElement) document.exitPointerLock();
  gameScreen.classList.add('hidden');
  menuScreen.classList.remove('hidden');
}

function project3D(x, y, z) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  let dx = x - player.x;
  let dy = y - player.y;
  let dz = z - player.z;

  const cos = Math.cos(-yaw);
  const sin = Math.sin(-yaw);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;

  if (ry <= 0.05) return null;
  const focal = w * 0.75;
  const horizon = h * (0.5 + pitch);
  const sx = w / 2 + rx / ry * focal;
  const sy = horizon - dz / ry * focal;
  return { x: sx, y: sy, depth: ry };
}

function drawClouds(w, h, horizon) {
  const drift = (performance.now() * 0.004 + yaw * 35) % (w + 420);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#f4f3ea';

  const clouds = [
    { x: drift - 180, y: horizon * 0.22, s: 1.0 },
    { x: (drift * 0.68 + w * 0.48) % (w + 320) - 160, y: horizon * 0.48, s: 0.72 },
    { x: (drift * 0.42 + w * 0.78) % (w + 380) - 190, y: horizon * 0.12, s: 0.58 }
  ];

  clouds.forEach((cloud) => {
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 70 * cloud.s, 18 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x - 45 * cloud.s, cloud.y + 5 * cloud.s, 38 * cloud.s, 13 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 48 * cloud.s, cloud.y + 4 * cloud.s, 44 * cloud.s, 14 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x - 15 * cloud.s, cloud.y - 12 * cloud.s, 34 * cloud.s, 23 * cloud.s, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function draw3D() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const horizon = h * (0.5 + pitch);

  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  sky.addColorStop(0, '#1b4d78');
  sky.addColorStop(0.55, '#6ea2c7');
  sky.addColorStop(1, '#d7c0a1');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);

  drawClouds(w, h, horizon);

  // Ground: a pure white, empty 3D plane.
  ctx.fillStyle = '#f3f3ef';
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.lineTo(w, horizon);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Bare perspective grid used only to communicate 3D space; no objects or streets.
  ctx.strokeStyle = 'rgba(255,255,255,.035)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 15; i++) {
    const z = i * 4;
    const a = project3D(-100, z, 0);
    const b = project3D(100, z, 0);
    if (a && b) {
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  for (let x = -20; x <= 20; x += 4) {
    const a = project3D(x, 2, 0);
    const b = project3D(x, 60, 0);
    if (a && b) {
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(255,255,255,.10)';
  ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(w, horizon); ctx.stroke();
}

function update(time) {
  const dt = Math.min((time - lastTime) / 1000 || 0, 0.05);
  lastTime = time;
  if (mode === 'game') {
    let forward = 0;
    let side = 0;
    if (keys.has('w') || keys.has('arrowup')) forward += 1;
    if (keys.has('s') || keys.has('arrowdown')) forward -= 1;
    if (keys.has('a') || keys.has('arrowleft')) side -= 1;
    if (keys.has('d') || keys.has('arrowright')) side += 1;

    forward = Math.max(-1, Math.min(1, forward - moveInput.y));
    side = Math.max(-1, Math.min(1, side + moveInput.x));

    if (forward || side) {
      const inputLength = Math.hypot(forward, side);
      if (inputLength > 1) {
        forward /= inputLength;
        side /= inputLength;
      }
      const speed = keys.has('shift') ? 7 : 4;
      const fx = Math.sin(yaw);
      const fy = Math.cos(yaw);
      const sx = Math.cos(yaw);
      const sy = -Math.sin(yaw);
      player.x += (fx * forward + sx * side) * speed * dt;
      player.y += (fy * forward + sy * side) * speed * dt;
    }
    draw3D();
  }
  requestAnimationFrame(update);
}

const moveJoystick = document.getElementById('moveJoystick');
const joystickKnob = document.getElementById('joystickKnob');

function updateJoystick(event) {
  if (!moveJoystick || joystickPointerId !== event.pointerId) return;
  const rect = moveJoystick.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  let dx = event.clientX - centerX;
  let dy = event.clientY - centerY;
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
  moveInput.x = 0;
  moveInput.y = 0;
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

window.addEventListener('resize', () => { if (mode === 'game') resizeCanvas(); });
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
  pitch -= dy * 0.002;
  pitch = Math.max(-0.35, Math.min(0.35, pitch));
});

canvas.addEventListener('pointerup', (event) => {
  dragActive = false;
  canvas.releasePointerCapture?.(event.pointerId);
});
canvas.addEventListener('pointercancel', () => { dragActive = false; });

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'play-story') enterGame();
    if (action === 'back-menu') returnToMenu();
    if (action === 'close-modal') closeModal();
    if (action === 'settings') openModal('Settings', 'WASD ou setas: mover\nArraste na tela: olhar\nShift: correr\nESC: voltar ao menu');
  });
});
modalAction.addEventListener('click', closeModal);

resizeCanvas();
requestAnimationFrame(update);
