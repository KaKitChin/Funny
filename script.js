const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const overlay = document.getElementById("overlay");
const bestScoreEl = document.getElementById("bestScore");
const currentScoreEl = document.getElementById("currentScore");
const speedEl = document.getElementById("speed");

const state = {
  running: false,
  paused: false,
  score: 0,
  best: 0,
  speed: 1,
  lastTime: 0,
  difficultyTimer: 0,
};

const player = {
  x: canvas.width / 2,
  y: canvas.height - 60,
  radius: 18,
  speed: 280,
  shield: 0,
};

const keys = new Set();
const meteors = [];
const orbs = [];

const maxMeteorRadius = 22;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function resetGame() {
  state.score = 0;
  state.speed = 1;
  state.difficultyTimer = 0;
  state.lastTime = performance.now();
  player.x = canvas.width / 2;
  player.shield = 0;
  meteors.length = 0;
  orbs.length = 0;
  updateScore();
  updateSpeed();
}

function updateScore() {
  currentScoreEl.textContent = Math.floor(state.score).toString();
  bestScoreEl.textContent = state.best.toString();
}

function updateSpeed() {
  speedEl.textContent = `${state.speed.toFixed(1)}x`;
}

function spawnMeteor() {
  const radius = 10 + Math.random() * maxMeteorRadius;
  meteors.push({
    x: radius + Math.random() * (canvas.width - radius * 2),
    y: -radius - 10,
    radius,
    speed: (80 + Math.random() * 140) * state.speed,
  });
}

function spawnOrb() {
  orbs.push({
    x: 20 + Math.random() * (canvas.width - 40),
    y: -20,
    radius: 10,
    speed: (90 + Math.random() * 80) * state.speed,
  });
}

function drawBackground() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  for (let i = 0; i < 40; i += 1) {
    const starX = (i * 53 + state.score * 0.3) % canvas.width;
    const starY = (i * 97 + state.score * 0.6) % canvas.height;
    ctx.beginPath();
    ctx.arc(starX, starY, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = player.shield > 0 ? "#4fffcf" : "#6ad2ff";
  ctx.beginPath();
  ctx.moveTo(0, -player.radius);
  ctx.lineTo(player.radius * 0.8, player.radius);
  ctx.lineTo(-player.radius * 0.8, player.radius);
  ctx.closePath();
  ctx.fill();

  if (player.shield > 0) {
    ctx.strokeStyle = "rgba(79, 255, 207, 0.6)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMeteor(meteor) {
  const gradient = ctx.createRadialGradient(
    meteor.x - meteor.radius * 0.4,
    meteor.y - meteor.radius * 0.4,
    meteor.radius * 0.2,
    meteor.x,
    meteor.y,
    meteor.radius
  );
  gradient.addColorStop(0, "#ffb86b");
  gradient.addColorStop(1, "#ff6f61");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(meteor.x, meteor.y, meteor.radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawOrb(orb) {
  ctx.fillStyle = "rgba(106, 210, 255, 0.9)";
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(79, 255, 207, 0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function handleInput(delta) {
  if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) {
    player.x -= player.speed * delta;
  }
  if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) {
    player.x += player.speed * delta;
  }
  player.x = clamp(player.x, player.radius + 4, canvas.width - player.radius - 4);
}

function updateEntities(delta) {
  for (const meteor of meteors) {
    meteor.y += meteor.speed * delta;
  }
  for (const orb of orbs) {
    orb.y += orb.speed * delta;
  }
  for (let i = meteors.length - 1; i >= 0; i -= 1) {
    if (meteors[i].y - meteors[i].radius > canvas.height + 20) {
      meteors.splice(i, 1);
    }
  }
  for (let i = orbs.length - 1; i >= 0; i -= 1) {
    if (orbs[i].y - orbs[i].radius > canvas.height + 20) {
      orbs.splice(i, 1);
    }
  }
}

function checkCollisions() {
  for (let i = meteors.length - 1; i >= 0; i -= 1) {
    const meteor = meteors[i];
    const dx = meteor.x - player.x;
    const dy = meteor.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < meteor.radius + player.radius) {
      if (player.shield > 0) {
        player.shield = 0;
        meteors.splice(i, 1);
      } else {
        endGame();
        return;
      }
    }
  }

  for (let i = orbs.length - 1; i >= 0; i -= 1) {
    const orb = orbs[i];
    const dist = Math.hypot(orb.x - player.x, orb.y - player.y);
    if (dist < orb.radius + player.radius) {
      player.shield = 3.5;
      orbs.splice(i, 1);
    }
  }
}

function drawHud() {
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = "14px Inter, sans-serif";
  if (!state.running) {
    ctx.fillText("点击开始游戏", 12, 20);
  } else if (state.paused) {
    ctx.fillText("暂停中", 12, 20);
  }
}

function tick(timestamp) {
  if (!state.running) return;

  const delta = Math.min((timestamp - state.lastTime) / 1000, 0.033);
  state.lastTime = timestamp;

  if (!state.paused) {
    handleInput(delta);
    updateEntities(delta);
    checkCollisions();

    state.score += delta * 12 * state.speed;
    state.difficultyTimer += delta;
    if (state.difficultyTimer > 10) {
      state.speed = Math.min(state.speed + 0.15, 3.5);
      state.difficultyTimer = 0;
      updateSpeed();
    }

    if (Math.random() < 0.04 * state.speed) {
      spawnMeteor();
    }
    if (Math.random() < 0.006) {
      spawnOrb();
    }
    if (player.shield > 0) {
      player.shield -= delta;
      if (player.shield < 0) player.shield = 0;
    }
  }

  updateScore();
  drawBackground();
  for (const meteor of meteors) {
    drawMeteor(meteor);
  }
  for (const orb of orbs) {
    drawOrb(orb);
  }
  drawPlayer();
  drawHud();
  requestAnimationFrame(tick);
}

function startGame() {
  if (!state.running) {
    state.running = true;
    state.paused = false;
    resetGame();
    overlay.classList.add("hidden");
    requestAnimationFrame(tick);
  }
}

function endGame() {
  state.running = false;
  state.paused = false;
  state.best = Math.max(state.best, Math.floor(state.score));
  updateScore();
  overlay.querySelector("h2").textContent = "任务失败！";
  overlay.querySelector("p").textContent = "别灰心，再来一次吧。";
  overlay.classList.remove("hidden");
}

function togglePause() {
  if (!state.running) return;
  state.paused = !state.paused;
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", () => {
  overlay.querySelector("h2").textContent = "准备起飞！";
  overlay.querySelector("p").textContent = "使用 ← → 或 A / D 移动飞船，空格 暂停。";
  startGame();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    togglePause();
    return;
  }
  keys.add(event.key);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key);
});

updateScore();
updateSpeed();
