# AGENTS.md

Static HTML5 Canvas clone of Asteroids in vanilla JS. Three files: `index.html`, `game.js`, `favicon.svg`. No dependencies, package.json, bundler, build, lint, or automated tests—do not add tooling unless required.

## Run / verify
- Open `index.html` directly in a browser, or serve the folder (`npx serve .`).
- Verify changes manually in the browser and check the dev console for runtime errors.

## Architecture
- `index.html` loads `game.js` as a classic script at the end of `<body>`, after `<canvas id="canvas">`. Keep that order and don't use `import`/`export` unless you switch the tag to `type="module"`.
- `game.js` starts with `'use strict'`; all state is module-level global (`ship`, `bullets`, `asteroids`, `particles`, `powerups`, `shootingStar`, `score`, `lives`, `level`, `state`) and initialized by `initGame()` at the bottom before the loop starts.
- Fixed canvas `800x600`: `W`/`H` in `game.js` must match the `<canvas>` attributes in `index.html`.
- Loop: `loop(ts)` via `requestAnimationFrame`, `dt` clamped to 50 ms, then `update(dt)` -> `draw()`. Entities (`Ship`, `Asteroid`, `Bullet`, `Particle`, `PowerUp`, `ShootingStar`) expose `update(dt)` / `draw()` and a `dead` flag; arrays are filtered after updates. `shootingStar` is a single optional entity kept outside `asteroids`.
- Space is toroidal: all movement wraps with `wrap(v, max)` against `W`/`H`.
- State machine: `'playing'`, `'dead'` (2 s respawn timer), `'gameover'` (Space restarts via `initGame()`).

## Game rules / constants
- 3 lives; respawn grants 3 s invincibility (draw blinks while `ship.invincible > 0`).
- Shooting has a 0.2 s cooldown; bullets expire after 1.1 s.
- Asteroids use size indices 1–3 (small/medium/large) with `RADII`, `SPEEDS`, `POINTS` (100/50/20). Destroying size > 1 splits into two of `size - 1`.
- Bullet–asteroid hit test is `dist(b, a) < a.radius` (bullet radius ignored). Ship–asteroid is `dist(ship, a) < ship.radius + a.radius * 0.82`.
- `killShip()` decrements lives, enters `'dead'` for 2 s (or `'gameover'` at 0). `nextLevel()` keeps `score`, clears bullets/particles, resets the ship (re-granting invincibility), and spawns `3 + level` large asteroids. Level advances when `asteroids.length === 0 && !shootingStar` after collisions.
- Power-ups `Velocidad` y `Disparo triple`: cada tipo tiene su propio temporizador de aparición (15–25 s), `POWERUP_TTL` 10 s en pantalla y `POWERUP_MIN_DISTANCE` 60 px entre power-ups (no se solapan ni se recogen dos a la vez). Al destruir un asteroide hay una única tirada de `DROP_CHANCE` 15 % que elige al azar entre ambos tipos (como máximo cae uno). `Velocidad` otorga +5 s de `speedBoost` (empuje ×2); `Disparo triple` otorga +5 s de `tripleShot` y hace que `tryShoot()` lance 3 balas en abanico (`±TRIPLE_SPREAD`, ≈ ±12°) con el mismo cooldown. Recoger otro del mismo tipo suma 5 s; ambos pueden estar activos a la vez si se recogen por separado. Los efectos y los ítems en pantalla se pierden al morir o cambiar de nivel.
- Estrella fugaz (`ShootingStar`): aparece cada 12–20 s si no hay una activa, tamaño 2 (radio 30), velocidad base ×2,5, `ttl` 6 s (parpadea en los últimos 2 s), 150 pts al destruirla sin dividirse ni soltar power-up; colisiona con la nave igual que un asteroide y bloquea el fin de nivel mientras siga viva.
- Input: `keys` = held, `justPressed` = edge. `pressed(code)` consumes the flag, so call it only once per frame. `keydown` only sets `justPressed` when the key was not already held; Space/arrows call `preventDefault()`.

## Conventions / gotchas
- UI strings, README, and code comments are in Spanish; keep new user-facing text and comments in Spanish (`NIVEL`, `PUNTAJE`, `ESPACIO PARA REINICIAR`).
- `README.md` documents the power-ups "Velocidad" and "Disparo triple", and the "estrella fugaz"; keep it in sync when changing those features.
