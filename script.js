const menuScreen = document.getElementById('menuScreen');
const gameScreen = document.getElementById('gameScreen');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');
const modalAction = document.getElementById('modalAction');

let mode = 'menu';
let player = { x: 0, y: 0, angle: 0 };
let keys = new Set();
let modalMode = null;
let lastTime = 0;

const saved = localStorage.getItem('gta-v-last-save');
if (saved) document.getElementById('lastSave').textContent = saved;

function openModal(title, text, actionLabel = 'OK', action = null) {
  modalMode = action;
  modalTitle.textContent = title;
  modalText.textContent = text;
  modalAction.textContent = actionLabel;
  modal.classList.remove('hidden');
}

function closeModal() {
  modal.classList.add('hidden');
  modalMode = null;
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function enterGame(gameMode) {
  closeModal();
  mode = 'game';
  menuScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  document.getElementById('statusText').textContent = gameMode === 'online' ? 'Online' : 'História';
  document.getElementById('lastSave').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  localStorage.setItem('gta-v-last-save', document.getElementById('lastSave').textContent);
  resizeCanvas();
  document.getElementById('locationName').textContent = gameMode === 'online' ? 'Base vazia — Online' : 'Base vazia — História';
}

function returnToMenu() {
  mode = 'menu';
  keys.clear();
  gameScreen.classList.add('hidden');
  menuScreen.classList.remove('hidden');
  document.getElementById('statusText').textContent = 'Pronto';
}

function showPrompt(text) {
  const prompt = document.getElementById('gamePrompt');
  prompt.textContent = text;
  prompt.classList.remove('hidden');
  clearTimeout(prompt.timer);
  prompt.timer = setTimeout(() => prompt.classList.add('hidden'), 1200);
}

function draw() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2 - player.x;
  const cy = h / 2 - player.y;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255,255,255,.025)';
  ctx.lineWidth = 1;
  const grid = 64;
  const left = -cx - grid * 2;
  const right = w - cx + grid * 2;
  const top = -cy - grid * 2;
  const bottom = h - cy + grid * 2;
  for (let x = Math.ceil(left / grid) * grid; x < right; x += grid) {
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
  }
  for (let y = Math.ceil(top / grid) * grid; y < bottom; y += grid) {
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = '#d5d7d4';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 5, h / 2 - 3);
  ctx.lineTo(w / 2 + 5, h / 2 - 3);
  ctx.lineTo(w / 2 + 3, h / 2 + 7);
  ctx.lineTo(w / 2 - 3, h / 2 + 7);
  ctx.closePath();
  ctx.fill();
}

function update(time) {
  const dt = Math.min((time - lastTime) / 1000 || 0, 0.05);
  lastTime = time;
  if (mode === 'game') {
    let dx = 0, dy = 0;
    if (keys.has('w') || keys.has('arrowup')) dy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) dy += 1;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
    if (keys.has('d') || keys.has('arrowright')) dx += 1;
    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      dx /= length; dy /= length;
      const speed = keys.has('shift') ? 260 : 150;
      player.x += dx * speed * dt;
      player.y += dy * speed * dt;
      player.angle = Math.atan2(dy, dx);
    }
    draw();
  }
  requestAnimationFrame(update);
}

window.addEventListener('resize', () => { if (mode === 'game') resizeCanvas(); });
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (mode === 'game' && ['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift','escape'].includes(key)) event.preventEventDefault?.();
  if (key === 'escape') {
    if (!modal.classList.contains('hidden')) closeModal();
    else if (mode === 'game') returnToMenu();
    return;
  }
  keys.add(key);
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

 document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'play-story') enterGame('story');
    if (action === 'play-online') enterGame('online');
    if (action === 'back-menu') returnToMenu();
    if (action === 'close') openModal('Sair', 'Deseja fechar o jogo nesta demonstração?', 'Sair', 'close');
    if (action === 'close-modal') closeModal();
    if (action === 'modal-action' && modalMode === 'close') closeModal();
    if (action === 'settings') openModal('Configurações', 'Controles: WASD ou setas para mover. Shift acelera. Esc volta ao menu.', 'Entendi');
    if (action === 'show-news') openModal('Novidades', 'Esta é uma versão inicial com mapa preto vazio e controles básicos.', 'Fechar');
    if (action === 'show-story') openModal('Jogo Story', 'O modo História inicia uma partida em uma base totalmente vazia.', 'Jogar', 'story');
    if (action === 'show-online') openModal('Jogo Online', 'Esta demonstração inicia o modo Online na mesma base vazia.', 'Entrar', 'online');
    if (action === 'social') openModal('Redes sociais', 'Este botão representa o atalho de redes da interface.', 'OK');
  });
});

// Links that open modes through modal buttons.
modalAction.addEventListener('click', () => {
  if (modalMode === 'story') enterGame('story');
  else if (modalMode === 'online') enterGame('online');
  else closeModal();
});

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
