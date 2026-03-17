const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const fpsEl = document.getElementById('fps');
const restartBtn = document.getElementById('restartBtn');

const state = {
  width: canvas.width,
  height: canvas.height,
  score: 0,
  lives: 3,
  lastTime: 0,
  frameCount: 0,
  fps: 0,
  gameOver: false,
  boost: 0,
  objects: []
};

const player = {
  x: canvas.width / 2 - 25,
  y: canvas.height - 70,
  width: 54,
  height: 34,
  speed: 300,
  color: '#64edff'
};

const shipImage = new Image();
shipImage.src = 'assets/ship.svg';
let shipLoaded = false;
shipImage.onload = () => { shipLoaded = true; };

const keys = { ArrowLeft: false, ArrowRight: false, Space: false };

function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

function createRandomObject() {
  const typeChoice = Math.random();
  if (typeChoice > 0.32) {
    return { x: Math.random() * (state.width - 24) + 12, y: -18, r: 10, type: 'crystal', fy: 160 + Math.random() * 180, angle: 0, spin: (Math.random() * .28) - .14 };
  }
  return { x: Math.random() * (state.width - 28) + 14, y: -18, w: 20 + Math.random() * 14, h: 20 + Math.random() * 14, type: 'meteor', speed: 190 + Math.random() * 120 };
}

function spawnWave() {
  const count = 2 + Math.floor(Math.random() * 5);
  for (let i = 0; i < count; i++) {
    state.objects.push(createRandomObject());
  }
  if (!state.gameOver) {
    setTimeout(spawnWave, 900 + Math.random() * 1200);
  }
}

function resetGame() {
  state.score = 0;
  state.lives = 3;
  state.objects = [];
  state.gameOver = false;
  player.x = state.width / 2 - player.width / 2;
  scoreEl.textContent = state.score;
  livesEl.textContent = state.lives;
  spawnWave();
}

function drawStar(x, y, r1, r2, p, color) {
  const rot = Math.PI / 2 * 3;
  let cx = x;
  let cy = y;
  let step = Math.PI / p;
  ctx.beginPath();
  ctx.moveTo(x, y - r1);
  for (let i = 0; i < p; i++) {
    x = cx + Math.cos(rot + i * step * 2) * r1;
    y = cy + Math.sin(rot + i * step * 2) * r1;
    ctx.lineTo(x, y);
    x = cx + Math.cos(rot + (i * 2 + 1) * step) * r2;
    y = cy + Math.sin(rot + (i * 2 + 1) * step) * r2;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.stroke();
}

function drawPlayer() {
  ctx.save();
  const tilt = (keys.ArrowRight ? 0.12 : (keys.ArrowLeft ? -0.12 : 0));
  ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
  ctx.rotate(tilt);

  if (shipLoaded) {
    ctx.drawImage(shipImage, -player.width / 2, -player.height / 2, player.width, player.height);
  } else {
    const grad = ctx.createLinearGradient(-player.width / 2, -player.height / 2, -player.width / 2, player.height / 2);
    grad.addColorStop(0, '#8bf0ff');
    grad.addColorStop(1, '#14a4ff');
    ctx.fillStyle = grad;
    ctx.shadowColor = '#5ce8ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(-player.width / 2, player.height / 2);
    ctx.lineTo(0, -player.height / 2);
    ctx.lineTo(player.width / 2, player.height / 2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffffaa';
    ctx.fillRect(-12, 7, 24, 4);
  }

  ctx.restore();
}

function updateObjects(dt) {
  state.objects.forEach((obj) => {
    if (obj.type === 'crystal') {
      obj.y += obj.fy * dt;
      obj.angle += obj.spin;
    } else {
      obj.y += obj.speed * dt;
      obj.x += Math.sin(obj.y / 50) * 0.7;
    }
  });
  state.objects = state.objects.filter((obj) => {
    if (obj.y > state.height + 40) return false;

    const isHit = obj.x > player.x - 10 && obj.x < player.x + player.width + 10 && obj.y > player.y - 2 && obj.y < player.y + player.height + 10;

    if (isHit) {
      if (obj.type === 'crystal') {
        state.score += 10;
      } else {
        state.lives -= 1;
        if (state.lives <= 0) {
          state.gameOver = true;
        }
      }
      return false;
    }
    return true;
  });
}

function drawObjects() {
  state.objects.forEach((obj) => {
    if (obj.type === 'crystal') {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.rotate(obj.angle);
      drawStar(0, 0, 10, 5, 5, '#ffd045');
      ctx.restore();
    } else {
      ctx.fillStyle = '#8d8d8d';
      ctx.beginPath();
      ctx.ellipse(obj.x, obj.y, obj.w * 0.5, obj.h * 0.5, Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d5d5d5';
      ctx.fillRect(obj.x - obj.w * 0.18, obj.y - obj.h * 0.15, obj.w * 0.25, obj.h * 0.2);
    }
  });
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#071532');
  gradient.addColorStop(0.5, '#0b1a4d');
  gradient.addColorStop(1, '#02091f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i++) {
    const x = (i * 37) % canvas.width;
    const y = ((i * 61) % canvas.height) + (state.lastTime * 0.02) % canvas.height;
    ctx.beginPath();
    ctx.arc(x, y, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function update(dt) {
  const move = player.speed * dt * (1 + state.boost * 0.6);
  if (keys.ArrowLeft) player.x -= move;
  if (keys.ArrowRight) player.x += move;
  player.x = clamp(player.x, 6, state.width - player.width - 6);

  if (keys.Space && state.boost <= 0) {
    state.boost = 0.45;
    setTimeout(() => { state.boost = 0; }, 220);
  }

  if (state.boost > 0) state.boost -= dt;
  updateObjects(dt);
}

function draw() {
  drawBackground();
  drawObjects();
  drawPlayer();

  if (state.gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffdeee';
    ctx.font = 'bold 42px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Joc Terminată', canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = '18px Inter, sans-serif';
    ctx.fillText('Apăsați Reîncepe sau butonul', canvas.width / 2, canvas.height / 2 + 24);
  }
}

function loop(time) {
  if (!state.lastTime) state.lastTime = time;
  const dt = Math.min((time - state.lastTime) / 1000, 0.032);
  state.lastTime = time;

  state.frameCount += 1;
  if (state.frameCount % 15 === 0) {
    state.fps = Math.round(1 / dt);
    fpsEl.textContent = state.fps;
  }

  if (!state.gameOver) {
    update(dt);
  }

  draw();
  scoreEl.textContent = state.score;
  livesEl.textContent = state.lives;

  requestAnimationFrame(loop);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft') keys.ArrowLeft = true;
  if (e.code === 'ArrowRight') keys.ArrowRight = true;
  if (e.code === 'Space') keys.Space = true;
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
  if (e.code === 'ArrowRight') keys.ArrowRight = false;
  if (e.code === 'Space') keys.Space = false;
});

restartBtn.addEventListener('click', () => {
  resetGame();
});

resetGame();
requestAnimationFrame(loop);
