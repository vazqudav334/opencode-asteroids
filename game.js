'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz (asteroide especial) ───────────────────────────────────────
const SHOOTING_STAR_SIZE         = 2;     // tamaño (índice de RADII)
const SHOOTING_STAR_SPEED_MULT   = 2.5;   // multiplicador sobre la velocidad base
const SHOOTING_STAR_TTL          = 6;     // segundos que permanece en pantalla
const SHOOTING_STAR_POINTS       = 150;   // puntos al destruirla
const SHOOTING_STAR_INTERVAL_MIN = 12;    // intervalo de aparición (s)
const SHOOTING_STAR_INTERVAL_MAX = 20;
const SHOOTING_STAR_COLOR        = '#ffb300';

class ShootingStar {
  constructor(x, y) {
    this.x      = x;
    this.y      = y;
    this.size   = SHOOTING_STAR_SIZE;
    this.radius = RADII[this.size];
    this.ttl    = SHOOTING_STAR_TTL;
    this.dead   = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[this.size] * SHOOTING_STAR_SPEED_MULT + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-2.5, 2.5);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(7, 10);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.55, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadea en los últimos 2 segundos antes de desaparecer
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;

    // Estela: se dibuja en las 9 copias toroidales para que no se corte en los bordes
    const TAIL = 0.5;    // segundos de estela
    const tx = this.x - this.vx * TAIL;
    const ty = this.y - this.vy * TAIL;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.lineCap   = 'round';
    for (const ox of [-W, 0, W]) {
      for (const oy of [-H, 0, H]) {
        const gx = tx + ox, gy = ty + oy;
        const cx = this.x + ox, cy = this.y + oy;
        const grad = ctx.createLinearGradient(gx, gy, cx, cy);
        grad.addColorStop(0, 'rgba(255, 179, 0, 0)');
        grad.addColorStop(1, 'rgba(255, 179, 0, 0.85)');
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Cuerpo
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = SHOOTING_STAR_COLOR;
    ctx.lineWidth   = 2;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Skins de la nave ──────────────────────────────────────────────────────────
const SKIN_STORAGE_KEY = 'asteroids.skin';
const SKIN_NOTICE_TIME = 1.5;   // segundos que se resalta el aviso al cambiar de skin

// Cada skin dibuja la silueta en coordenadas locales (morro hacia +x) y define
// los anclajes de la llama del propulsor y de los retropropulsores de frenado.
const SHIP_SKINS = [
  {
    id: 'clasica',
    name: 'CLÁSICA',
    color: '#ffffff',
    flame: { x: -8, spread: 4 },
    brake: { x: 13, spread: 3 },
    draw(ctx) {
      // Silueta clásica: triángulo con muesca trasera
      ctx.beginPath();
      ctx.moveTo( 20,  0);   // nariz
      ctx.lineTo(-12, -9);   // ala izquierda
      ctx.lineTo( -7,  0);   // muesca trasera
      ctx.lineTo(-12,  9);   // ala derecha
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    id: 'caza',
    name: 'CAZA',
    color: '#7dff7a',
    flame: { x: -9, spread: 2.5 },
    brake: { x: 14, spread: 2.5 },
    draw(ctx) {
      // Caza angular con alas en flecha
      ctx.beginPath();
      ctx.moveTo( 21,   0);  // nariz
      ctx.lineTo(  6,  -4);
      ctx.lineTo( -3, -12);  // punta del ala izquierda
      ctx.lineTo( -9, -12);
      ctx.lineTo( -5,  -4);
      ctx.lineTo(-11,   0);  // muesca trasera
      ctx.lineTo( -5,   4);
      ctx.lineTo( -9,  12);
      ctx.lineTo( -3,  12);  // punta del ala derecha
      ctx.lineTo(  6,   4);
      ctx.closePath();
      ctx.stroke();

      // Cabina
      ctx.beginPath();
      ctx.moveTo( 9,  0);
      ctx.lineTo( 3, -3);
      ctx.lineTo( 3,  3);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    id: 'ovni',
    name: 'OVNI',
    color: '#b388ff',
    flame: { x: -15, spread: 3 },
    brake: { x: 14, spread: 4 },
    draw(ctx) {
      // Cuerpo del platillo
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Cúpula
      ctx.beginPath();
      ctx.ellipse(0, -2, 8, 7, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Antena frontal (indica el morro)
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();

      // Luces
      for (const lx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.arc(lx, 2, 1.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
  },
  {
    id: 'estrella',
    name: 'ESTRELLA',
    color: '#ffd54a',
    flame: { x: -8, spread: 3 },
    brake: { x: 10, spread: 3 },
    draw(ctx) {
      // Estrella de 5 puntas con una punta hacia delante
      const OUTER = 20;
      const INNER = 8;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = i % 2 === 0 ? OUTER : INNER;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    },
  },
];

// Skin activa (persistida en localStorage; independiente del estado de la partida)
function loadSkinIndex() {
  try {
    const saved = localStorage.getItem(SKIN_STORAGE_KEY);
    const idx = SHIP_SKINS.findIndex(s => s.id === saved);
    if (idx >= 0) return idx;
  } catch (e) { /* localStorage no disponible */ }
  return 0;
}

let skinIndex = loadSkinIndex();
let skinNoticeTimer = 0;

function currentSkin() {
  return SHIP_SKINS[skinIndex];
}

function nextSkin() {
  skinIndex = (skinIndex + 1) % SHIP_SKINS.length;
  skinNoticeTimer = SKIN_NOTICE_TIME;
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, currentSkin().id);
  } catch (e) { /* localStorage no disponible */ }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.braking       = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;
    this.shield        = 0;
    this.tripleShot    = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.speedBoost < 0) this.speedBoost = 0;
    if (this.shield        > 0) this.shield        -= dt;
    if (this.shield < 0) this.shield = 0;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.tripleShot < 0) this.tripleShot = 0;

    const ROT   = 3.5;   // rad/s
    // El power-up "Velocidad" duplica solo el empuje
    const THRUST = 260 * (this.speedBoost > 0 ? SPEED_MULT : 1);  // px/s²
    const BRAKE  = 700;  // px/s² (el power-up no afecta al freno)
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    // El freno (↓) anula el empuje (↑)
    this.braking = !!keys['ArrowDown'];
    this.thrusting = !!keys['ArrowUp'] && !this.braking;
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    // Frenar: desacelera en sentido contrario a la velocidad, sin invertirla
    if (this.braking) {
      const speed = Math.hypot(this.vx, this.vy);
      if (speed <= BRAKE * dt) {
        this.vx = 0;
        this.vy = 0;
      } else if (speed > 0) {
        const decel = BRAKE * dt;
        this.vx -= (this.vx / speed) * decel;
        this.vy -= (this.vy / speed) * decel;
      }
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleShot > 0) {
      // Tres balas en abanico: izquierda, centro y derecha
      return [-TRIPLE_SPREAD, 0, TRIPLE_SPREAD].map(offset =>
        new Bullet(ox, oy, this.angle + offset)
      );
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = currentSkin();
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    // Magenta con "Disparo triple"; si no, cian con "Velocidad"; si no, el color de la skin
    ctx.strokeStyle = this.tripleShot > 0 ? TRIPLE_COLOR
                    : this.speedBoost > 0 ? POWERUP_COLOR : skin.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    skin.draw(ctx);

    // Llama del propulsor
    const f = skin.flame;
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(f.x, -f.spread);
      ctx.lineTo(f.x - rand(6, 14), 0);
      ctx.lineTo(f.x,  f.spread);
      ctx.strokeStyle = 'rgba(255, 130, 0, 0.85)';
      ctx.stroke();
    }

    // Fuegos de frenado en la proa (retropropulsores)
    const bk = skin.brake;
    if (this.braking && Math.random() > 0.35) {
      ctx.strokeStyle = 'rgba(255, 130, 0, 0.85)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(bk.x, side * bk.spread);
        ctx.lineTo(bk.x + rand(5, 10), side * rand(5, 8));
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawShield() {
    if (this.dead || this.shield <= 0) return;
    // Parpadea en los últimos 2 segundos antes de agotarse
    if (this.shield < 2 && Math.floor(this.shield * 8) % 2 === 0) return;

    const r = 24 + Math.sin(this.shield * 8) * 1.2;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = SHIELD_COLOR;
    ctx.globalAlpha = 0.28;
    ctx.fillStyle   = SHIELD_COLOR;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.globalAlpha = 0.45;
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Power-ups ─────────────────────────────────────────────────────────────────
const SPEED_DURATION              = 5;          // segundos que otorga cada recogida de Velocidad
const SPEED_MULT                  = 2;          // multiplicador de empuje
const TRIPLE_DURATION             = 5;          // segundos que otorga cada recogida de Disparo triple
const TRIPLE_SPREAD               = 0.21;       // apertura del abanico en radianes (≈ ±12°)
const SHIELD_DURATION             = 8;          // segundos que otorga cada recogida de Escudo
const DROP_CHANCE                 = 0.15;       // probabilidad de caída al destruir un asteroide (un solo tipo)
const POWERUP_TTL                 = 10;         // segundos que permanece en pantalla
const POWERUP_INTERVAL_MIN        = 15;         // intervalo de aparición periódica de Velocidad y Disparo triple (s)
const POWERUP_INTERVAL_MAX        = 25;
const SHIELD_POWERUP_INTERVAL_MIN = 15;         // intervalo de aparición periódica de Escudo (s)
const SHIELD_POWERUP_INTERVAL_MAX = 25;
const POWERUP_MIN_DISTANCE        = 60;         // separación mínima entre power-ups (px)
const POWERUP_COLOR               = '#00e5ff';  // Velocidad
const TRIPLE_COLOR                = '#ff4d8d';  // Disparo triple
const SHIELD_COLOR                = '#7cff6b';  // Escudo
const POWERUP_BAR_W               = 160;        // ancho de la barra de tiempo en el HUD
const POWERUP_BAR_H               = 6;          // alto de la barra de tiempo en el HUD

const POWERUP_INFO = {
  speed:  { label: 'VELOCIDAD',      color: POWERUP_COLOR, fill: 'rgba(0, 229, 255, 0.15)',  duration: SPEED_DURATION },
  triple: { label: 'DISPARO TRIPLE', color: TRIPLE_COLOR,  fill: 'rgba(255, 77, 141, 0.15)', duration: TRIPLE_DURATION },
  shield: { label: 'ESCUDO',         color: SHIELD_COLOR,  fill: 'rgba(124, 255, 107, 0.15)', duration: SHIELD_DURATION },
};

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x      = x;
    this.y      = y;
    this.type   = type;
    this.radius = 11;
    this.ttl    = POWERUP_TTL;
    this.dead   = false;
  }

  update(dt) {
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadea en los últimos 2 segundos antes de desaparecer
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;

    const info = POWERUP_INFO[this.type] || POWERUP_INFO.speed;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = info.color;
    ctx.fillStyle   = info.fill;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    const r = this.radius + Math.sin(this.ttl * 6) * 1.5;

    if (this.type === 'shield') {
      // Hexágono con pulso
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Escudo interior
      ctx.beginPath();
      ctx.moveTo( 0, -5);
      ctx.lineTo( 5, -3);
      ctx.lineTo( 5,  1);
      ctx.quadraticCurveTo( 5, 5, 0, 7);
      ctx.quadraticCurveTo(-5, 5, -5, 1);
      ctx.lineTo(-5, -3);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Rombo con pulso
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Icono: rayo para Velocidad, tres trazos en abanico para Disparo triple
      ctx.beginPath();
      if (this.type === 'triple') {
        ctx.moveTo( 0,  5);
        ctx.lineTo(-7, -6);
        ctx.moveTo( 0,  5);
        ctx.lineTo( 0, -8);
        ctx.moveTo( 0,  5);
        ctx.lineTo( 7, -6);
      } else {
        ctx.moveTo( 2, -7);
        ctx.lineTo(-3,  0);
        ctx.lineTo( 1,  0);
        ctx.lineTo(-2,  7);
      }
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerups;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let powerupTimer;
let triplePowerupTimer;
let shieldPowerupTimer;
let shootingStar;        // estrella fugaz activa (o null)
let shootingStarTimer;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function randomPowerUpType() {
  return ['speed', 'triple', 'shield'][randInt(0, 2)];
}

function spawnPowerUp(x, y, type = randomPowerUpType()) {
  if (x === undefined) {
    // Posición aleatoria lejos de la nave, de las rocas y de otros power-ups
    const MARGIN = 40;
    let colocado = false;
    for (let attempt = 0; attempt < 50 && !colocado; attempt++) {
      x = rand(MARGIN, W - MARGIN);
      y = rand(MARGIN, H - MARGIN);
      const lejosDeNave  = Math.hypot(x - ship.x, y - ship.y) > 100;
      const libreDeRocas = asteroids.every(a => Math.hypot(a.x - x, a.y - y) > a.radius + 30)
        && (!shootingStar || Math.hypot(shootingStar.x - x, shootingStar.y - y) > shootingStar.radius + 30);
      const libreDeOtros = powerups.every(p => Math.hypot(p.x - x, p.y - y) > POWERUP_MIN_DISTANCE);
      colocado = lejosDeNave && libreDeRocas && libreDeOtros;
    }
    if (!colocado) return;
  } else if (powerups.some(p => Math.hypot(p.x - x, p.y - y) <= POWERUP_MIN_DISTANCE)) {
    // No apilar la caída sobre otro power-up: se descarta
    return;
  }
  powerups.push(new PowerUp(x, y, type));
}

function spawnShootingStar() {
  const SAFE_DIST = 150;
  let x, y;
  for (let attempt = 0; attempt < 50; attempt++) {
    x = rand(40, W - 40);
    y = rand(40, H - 40);
    const lejosDeNave  = Math.hypot(x - ship.x, y - ship.y) > SAFE_DIST;
    const libreDeRocas = asteroids.every(a => Math.hypot(a.x - x, a.y - y) > a.radius + 60);
    if (lejosDeNave && libreDeRocas) break;
  }
  shootingStar = new ShootingStar(x, y);
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerups  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  powerupTimer = rand(POWERUP_INTERVAL_MIN, POWERUP_INTERVAL_MAX);
  triplePowerupTimer = rand(POWERUP_INTERVAL_MIN, POWERUP_INTERVAL_MAX);
  shieldPowerupTimer = rand(SHIELD_POWERUP_INTERVAL_MIN, SHIELD_POWERUP_INTERVAL_MAX);
  shootingStar = null;
  shootingStarTimer = rand(SHOOTING_STAR_INTERVAL_MIN, SHOOTING_STAR_INTERVAL_MAX);
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerups  = [];   // el efecto y los ítems se pierden al cambiar de nivel
  powerupTimer = rand(POWERUP_INTERVAL_MIN, POWERUP_INTERVAL_MAX);
  triplePowerupTimer = rand(POWERUP_INTERVAL_MIN, POWERUP_INTERVAL_MAX);
  shieldPowerupTimer = rand(SHIELD_POWERUP_INTERVAL_MIN, SHIELD_POWERUP_INTERVAL_MAX);
  shootingStar = null;
  shootingStarTimer = rand(SHOOTING_STAR_INTERVAL_MIN, SHOOTING_STAR_INTERVAL_MAX);
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function destroyAsteroid(a) {
  a.dead = true;
  score += POINTS[a.size];
  explode(a.x, a.y, a.size * 5);
  // Una sola tirada por asteroide: como máximo cae un power-up de tipo aleatorio
  if (Math.random() < DROP_CHANCE) spawnPowerUp(a.x, a.y);
  return a.split();
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  ship.speedBoost = 0;   // los efectos se pierden al morir
  ship.shield = 0;
  ship.tripleShot = 0;
  powerups = [];
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  // Cambio de skin: funciona en cualquier estado de la partida
  if (pressed('KeyC')) nextSkin();
  if (skinNoticeTimer > 0) skinNoticeTimer -= dt;

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    if (shootingStar) {
      shootingStar.update(dt);
      if (shootingStar.dead) shootingStar = null;
    }
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));
  if (shootingStar) {
    shootingStar.update(dt);
    if (shootingStar.dead) shootingStar = null;   // desaparece al agotar su tiempo
  }

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerups  = powerups.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        newAsteroids.push(...destroyAsteroid(a));
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);

  // Bala vs estrella fugaz (bonus, sin dividirse)
  if (shootingStar) {
    for (const b of bullets) {
      if (!b.dead && dist(b, shootingStar) < shootingStar.radius) {
        b.dead = true;
        score += SHOOTING_STAR_POINTS;
        explode(shootingStar.x, shootingStar.y, 14);
        shootingStar = null;
        break;
      }
    }
  }
  bullets   = bullets.filter(b => !b.dead);

  // Power-ups: aparición periódica independiente por tipo
  powerupTimer -= dt;
  if (powerupTimer <= 0) {
    spawnPowerUp(undefined, undefined, 'speed');
    powerupTimer = rand(POWERUP_INTERVAL_MIN, POWERUP_INTERVAL_MAX);
  }
  triplePowerupTimer -= dt;
  if (triplePowerupTimer <= 0) {
    spawnPowerUp(undefined, undefined, 'triple');
    triplePowerupTimer = rand(POWERUP_INTERVAL_MIN, POWERUP_INTERVAL_MAX);
  }

  // Power-up Escudo: aparición periódica con temporizador independiente
  shieldPowerupTimer -= dt;
  if (shieldPowerupTimer <= 0) {
    spawnPowerUp(undefined, undefined, 'shield');
    shieldPowerupTimer = rand(SHIELD_POWERUP_INTERVAL_MIN, SHIELD_POWERUP_INTERVAL_MAX);
  }

  // Estrella fugaz: aparición periódica
  shootingStarTimer -= dt;
  if (shootingStarTimer <= 0) {
    if (!shootingStar) spawnShootingStar();
    shootingStarTimer = rand(SHOOTING_STAR_INTERVAL_MIN, SHOOTING_STAR_INTERVAL_MAX);
  }

  // Nave recoge power-up (acumula tiempo si ya está activo)
  for (const p of powerups) {
    if (dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'speed') ship.speedBoost += SPEED_DURATION;
      else if (p.type === 'triple') ship.tripleShot += TRIPLE_DURATION;
      else if (p.type === 'shield') ship.shield += SHIELD_DURATION;
    }
  }
  powerups = powerups.filter(p => !p.dead);

  // Nave vs asteroide / estrella fugaz
  if (ship.invincible <= 0) {
    if (ship.shield > 0) {
      // El escudo destruye todas las amenazas que tocan la nave mientras esté activo
      const fragments = [];
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          fragments.push(...destroyAsteroid(a));
        }
      }
      asteroids = asteroids.filter(a => !a.dead).concat(fragments);

      if (shootingStar &&
          dist(ship, shootingStar) < ship.radius + shootingStar.radius * 0.82) {
        score += SHOOTING_STAR_POINTS;
        explode(shootingStar.x, shootingStar.y, 14);
        shootingStar = null;
      }
    } else {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
      // Nave vs estrella fugaz
      if (state === 'playing' && shootingStar &&
          dist(ship, shootingStar) < ship.radius + shootingStar.radius * 0.82) {
        killShip();
      }
    }
  }

  // Nivel completado (la estrella fugaz también debe haber desaparecido)
  if (asteroids.length === 0 && !shootingStar) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = currentSkin();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(0.5, 0.5);          // el lineWidth también se escala (2.4 → 1.2 px)
  ctx.strokeStyle = skin.color;
  ctx.lineWidth   = 2.4;
  ctx.lineJoin    = 'round';
  skin.draw(ctx);
  ctx.restore();
}

function drawPowerUpStatus(label, remaining, duration, color, y) {
  ctx.textAlign = 'left';
  ctx.font = '15px monospace';
  ctx.fillStyle = color;
  ctx.fillText(`${label} ${remaining.toFixed(1)}s`, 14, y);

  // Barra de tiempo restante: se acorta de derecha a izquierda
  const barY = y + 8;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = color;
  ctx.fillRect(14, barY, POWERUP_BAR_W, POWERUP_BAR_H);
  ctx.restore();
  ctx.fillStyle = color;
  ctx.fillRect(14, barY, POWERUP_BAR_W * Math.min(1, remaining / duration), POWERUP_BAR_H);
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  // Efectos activos: una fila por power-up, con su color y barra de tiempo
  const activeEffects = [
    { type: 'speed',  time: ship.speedBoost },
    { type: 'triple', time: ship.tripleShot },
    { type: 'shield', time: ship.shield },
  ].filter(effect => effect.time > 0);

  let statusY = 48;
  for (const effect of activeEffects) {
    const info = POWERUP_INFO[effect.type];
    drawPowerUpStatus(info.label, effect.time, info.duration, info.color, statusY);
    statusY += 34;
  }

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  // Aviso de skin: pista permanente abajo; se resalta al cambiarla con C
  const skin = currentSkin();
  ctx.textAlign = 'center';
  ctx.font = '13px monospace';
  ctx.fillStyle = skinNoticeTimer > 0 ? skin.color : 'rgba(255, 255, 255, 0.35)';
  ctx.fillText(`C: SKIN — ${skin.name}`, W / 2, H - 16);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  if (shootingStar) shootingStar.draw();
  bullets.forEach(b => b.draw());
  powerups.forEach(p => p.draw());
  ship.drawShield();
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
