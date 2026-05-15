// ── CONFIG ──────────────────────────────────────────────
const COLS = 25;
const ROWS = 25;
const CELL = 20;          // px per cell
const BASE_INTERVAL = 150; // ms, slowest speed

const SPEED_LEVELS = [
  { label: 'LV 1', interval: 150, pips: 1 },
  { label: 'LV 2', interval: 110, pips: 2 },
  { label: 'LV 3', interval: 80,  pips: 3 },
  { label: 'LV 4', interval: 55,  pips: 4 },
  { label: 'LV 5', interval: 35,  pips: 5 },
];

// Score thresholds that trigger speed-ups
const SPEED_THRESHOLDS = [0, 5, 15, 30, 50];

// ── COLORS ──────────────────────────────────────────────
const C = {
  bg:         '#050a0e',
  grid:       '#0a1a24',
  snakeHead:  '#00ff88',
  snakeBody:  '#00cc6a',
  snakeGlow:  'rgba(0,255,136,0.35)',
  food:       '#ff2d55',
  foodGlow:   'rgba(255,45,85,0.6)',
  foodInner:  '#ff8099',
  text:       '#00ff88',
};

// ── STATE ────────────────────────────────────────────────
let snake, dir, nextDir, food, score, highScore, gameLoop, running, level;
let foodPulse = 0;
let particles = [];

// ── DOM ──────────────────────────────────────────────────
const canvas   = document.getElementById('gameCanvas');
const ctx      = canvas.getContext('2d');
const overlay  = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');
const ovTitle  = document.getElementById('overlayTitle');
const ovSub    = document.getElementById('overlaySub');
const ovScore  = document.getElementById('overlayScore');
const scoreEl  = document.getElementById('score');
const hiEl     = document.getElementById('highScore');
const levelEl  = document.getElementById('level');
const pipsEl   = document.getElementById('speedPips');

// size canvas
canvas.width  = COLS * CELL;
canvas.height = ROWS * CELL;

// ── INIT ─────────────────────────────────────────────────
highScore = parseInt(localStorage.getItem('snakeHi') || '0');
hiEl.textContent = highScore;

function initGame() {
  const mid = Math.floor(COLS / 2);
  snake   = [
    { x: mid,     y: Math.floor(ROWS / 2) },
    { x: mid - 1, y: Math.floor(ROWS / 2) },
    { x: mid - 2, y: Math.floor(ROWS / 2) },
  ];
  dir     = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  score   = 0;
  level   = 0;
  particles = [];
  placeFood();
  updateHUD();
}

// ── FOOD ─────────────────────────────────────────────────
function placeFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  food = pos;
}

// ── GAME TICK ────────────────────────────────────────────
function tick() {
  dir = { ...nextDir };
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  // Wall collision
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
    return gameOver();
  }
  // Self collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    return gameOver();
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score++;
    spawnParticles(food.x, food.y, C.food);
    placeFood();
    updateHUD();
    checkSpeed();
  } else {
    snake.pop();
  }
}

function checkSpeed() {
  for (let i = SPEED_THRESHOLDS.length - 1; i >= 0; i--) {
    if (score >= SPEED_THRESHOLDS[i]) {
      if (level !== i) {
        level = i;
        restartLoop();
        updateHUD();
      }
      break;
    }
  }
}

function restartLoop() {
  clearInterval(gameLoop);
  gameLoop = setInterval(() => { tick(); draw(); }, SPEED_LEVELS[level].interval);
}

// ── PARTICLES ────────────────────────────────────────────
function spawnParticles(gx, gy, color) {
  const cx = gx * CELL + CELL / 2;
  const cy = gy * CELL + CELL / 2;
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
    const speed = 1.5 + Math.random() * 2;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      color,
      size: 2 + Math.random() * 2,
    });
  }
}

// ── DRAW ─────────────────────────────────────────────────
function draw() {
  // Background
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawFood();
  drawSnake();
  drawParticles();
}

function drawGrid() {
  ctx.strokeStyle = C.grid;
  ctx.lineWidth   = 0.5;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * CELL, 0);
    ctx.lineTo(x * CELL, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * CELL);
    ctx.lineTo(canvas.width, y * CELL);
    ctx.stroke();
  }
}

function drawFood() {
  foodPulse = (foodPulse + 0.08) % (Math.PI * 2);
  const pulse = 0.7 + 0.3 * Math.sin(foodPulse);
  const cx = food.x * CELL + CELL / 2;
  const cy = food.y * CELL + CELL / 2;
  const r  = (CELL / 2 - 3) * pulse;

  // Glow
  const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.5);
  grd.addColorStop(0, `rgba(255,45,85,${0.3 * pulse})`);
  grd.addColorStop(1, 'transparent');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Core
  ctx.shadowColor = C.food;
  ctx.shadowBlur  = 12 * pulse;
  ctx.fillStyle   = C.food;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Highlight
  ctx.shadowBlur = 0;
  ctx.fillStyle  = C.foodInner;
  ctx.beginPath();
  ctx.arc(cx - r * 0.25, cy - r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnake() {
  snake.forEach((seg, i) => {
    const t    = i / snake.length;            // 0 = head, 1 = tail
    const fade = 1 - t * 0.6;                // opacity gradient
    const px   = seg.x * CELL + 2;
    const py   = seg.y * CELL + 2;
    const sz   = CELL - 4;

    if (i === 0) {
      // Head — brighter glow
      ctx.shadowColor = C.snakeHead;
      ctx.shadowBlur  = 16;
      ctx.fillStyle   = C.snakeHead;
    } else {
      ctx.shadowBlur  = 6 * fade;
      ctx.shadowColor = C.snakeGlow;
      const alpha     = Math.floor(fade * 255).toString(16).padStart(2, '0');
      ctx.fillStyle   = C.snakeBody + alpha;
    }

    // Rounded rect segment
    roundRect(ctx, px, py, sz, sz, 3);
    ctx.fill();

    // Eyes on head
    if (i === 0) {
      ctx.shadowBlur = 0;
      ctx.fillStyle  = C.bg;
      const ex = px + sz * (dir.x === -1 ? 0.25 : dir.x === 1 ? 0.65 : 0.25);
      const ey = py + sz * (dir.y === -1 ? 0.25 : dir.y === 1 ? 0.65 : 0.25);
      const ex2 = px + sz * (dir.x === -1 ? 0.25 : dir.x === 1 ? 0.65 : 0.65);
      const ey2 = py + sz * (dir.y === -1 ? 0.65 : dir.y === 1 ? 0.25 : 0.25);
      ctx.beginPath(); ctx.arc(ex,  ey,  2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex2, ey2, 2, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.shadowBlur = 0;
}

function drawParticles() {
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= 0.035;
    ctx.globalAlpha = p.life;
    ctx.fillStyle   = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur  = 6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.shadowBlur  = 0;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ── HUD ──────────────────────────────────────────────────
function updateHUD() {
  scoreEl.textContent = score;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('snakeHi', highScore);
    hiEl.textContent = highScore;
  }
  const lv = SPEED_LEVELS[level];
  levelEl.textContent = lv.label;
  // Speed pips
  pipsEl.innerHTML = Array.from({ length: 5 }, (_, i) =>
    `<span class="speed-pip${i < lv.pips ? '' : ' off'}"></span>`
  ).join('');
}

// ── GAME OVER ────────────────────────────────────────────
function gameOver() {
  clearInterval(gameLoop);
  running = false;
  // Flash snake red briefly
  setTimeout(() => {
    ovTitle.textContent  = 'GAME OVER';
    ovSub.textContent    = 'FINAL SCORE';
    ovScore.textContent  = score;
    startBtn.textContent = 'RETRY';
    overlay.classList.remove('hidden');
  }, 300);
}

// ── START / RESTART ──────────────────────────────────────
function startGame() {
  overlay.classList.add('hidden');
  initGame();
  running = true;
  clearInterval(gameLoop);
  gameLoop = setInterval(() => { tick(); draw(); }, SPEED_LEVELS[0].interval);
}

startBtn.addEventListener('click', startGame);

// ── KEYBOARD ─────────────────────────────────────────────
const DIR_MAP = {
  ArrowUp:    { x: 0,  y: -1 },
  ArrowDown:  { x: 0,  y:  1 },
  ArrowLeft:  { x: -1, y:  0 },
  ArrowRight: { x: 1,  y:  0 },
  w:          { x: 0,  y: -1 },
  s:          { x: 0,  y:  1 },
  a:          { x: -1, y:  0 },
  d:          { x: 1,  y:  0 },
};

document.addEventListener('keydown', e => {
  const d = DIR_MAP[e.key];
  if (d) {
    e.preventDefault();
    // Prevent reversing
    if (d.x !== -dir.x || d.y !== -dir.y) {
      nextDir = d;
    }
  }
  if ((e.key === ' ' || e.key === 'Enter') && !running) {
    startGame();
  }
});

// ── MOBILE D-PAD ─────────────────────────────────────────
document.querySelectorAll('.dpad-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const d = DIR_MAP[btn.dataset.dir];
    if (d && (d.x !== -dir.x || d.y !== -dir.y)) {
      nextDir = d;
    }
  });
});

// ── SWIPE ────────────────────────────────────────────────
let touchStart = null;
canvas.addEventListener('touchstart', e => {
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
canvas.addEventListener('touchend', e => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x;
  const dy = e.changedTouches[0].clientY - touchStart.y;
  if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
  let d;
  if (Math.abs(dx) > Math.abs(dy)) {
    d = dx > 0 ? DIR_MAP.ArrowRight : DIR_MAP.ArrowLeft;
  } else {
    d = dy > 0 ? DIR_MAP.ArrowDown : DIR_MAP.ArrowUp;
  }
  if (d.x !== -dir.x || d.y !== -dir.y) nextDir = d;
  touchStart = null;
}, { passive: true });

// ── IDLE DRAW (before game starts) ───────────────────────
function idleDraw() {
  if (!running) {
    foodPulse = (foodPulse + 0.05) % (Math.PI * 2);
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    requestAnimationFrame(idleDraw);
  }
}
idleDraw();
