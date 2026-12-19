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
  if (canvas.requestPointerLock) canvas.requestPointerLock();
}

function returnToMenu() {
  mode = 'menu';
  keys.clear();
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

function draw3D() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const horizon = h * (0.5 + pitch);

  ctx.fillStyle = '#030303';
  ctx.fillRect(0, 0, w, h);

  // Ground: a pure black, empty 3D plane.
  ctx.fillStyle = '#050505';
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

    if (forward || side) {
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
window.addEventListener('mousemove', (event) => {
  if (mode === 'game' && document.pointerLockElement === canvas) {
    yaw -= event.movementX * 0.0022;
    pitch -= event.movementY * 0.0012;
    pitch = Math.max(-0.35, Math.min(0.35, pitch));
  }
});

canvas.addEventListener('click', () => {
  if (mode === 'game' && canvas.requestPointerLock) canvas.requestPointerLock();
});

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'play-story') enterGame();
    if (action === 'back-menu') returnToMenu();
    if (action === 'close-modal') closeModal();
    if (action === 'settings') openModal('Settings', 'WASD ou setas: mover\nMouse: olhar\nShift: correr\nESC: voltar ao menu');
  });
});
modalAction.addEventListener('click', closeModal);

document.querySelectorAll('.touch-controls [data-key]').forEach((button) => {
  const key = button.dataset.key.toLowerCase();
  const start = (event) => { event.preventDefault(); keys.add(key); };
  const end = (event) => { event.preventDefault(); keys.delete(key); };
  button.addEventListener('pointerdown', start);
  button.addEventListener('pointerup', end);
  button.addEventListener('pointerleave', end);
  button.addEventListener('pointercancel', end);
});

resizeCanvas();
requestAnimationFrame(update);
