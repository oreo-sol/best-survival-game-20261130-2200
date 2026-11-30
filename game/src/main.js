// Pulau Karang — the game loop: input, gathering, combat, day and night.
// WASD or arrows move, click or E gathers and fights, 1–6 crafts, Q eats,
// F toggles the torch, M mutes. Survive five days and light the signal fire
// at dawn; fall to hunger or teeth and the reef keeps you.
import {
  WORLD_WIDTH, WORLD_HEIGHT, DAY_LENGTH, DAYS_TO_RESCUE, GATHER_TIME,
  BERRY_FOOD, FISH_FOOD, COOKED_FOOD, INTERACT_RANGE,
  ATTACK_RANGE_AXE, ATTACK_RANGE_SPEAR,
} from './config.js';
import { createWorld, updateWorld, isNight, terrainAt, KIND_TREE, KIND_ROCK, KIND_BUSH, KIND_FIBER, KIND_FISH } from './world.js';
import { createPlayer, updatePlayer, updateVitals, hurtPlayer, eatFood } from './player.js';
import { createCreatures, updateCreatures, hitCreature, spawnNightWolves, CREATURE_BOAR, CREATURE_WOLF, CREATURE_CRAB } from './creatures.js';
import { CRAFT_ORDER, canCraft, craft, cookFish } from './crafting.js';
import { sfx, ensureAudio, toggleMute, updateAmbience } from './audio.js';
import { drawGame } from './render.js';
import { drawHud, drawTitle, drawEnd } from './hud.js';
import { stageShot, seedFromUrl, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = seedFromUrl();

const game = {
  world: createWorld(seed),
  player: createPlayer(),
  creatures: createCreatures(seed),
  particles: [],
  toasts: [],
  screen: SCREEN_TITLE,
  won: false,
  over: false,
  nightCounted: 1, // wolves for night 1 spawn when night first falls
  time: 0,
  cam: { x: 0, y: 0, w: 1280, h: 800 },
  input: { up: false, down: false, left: false, right: false },
  mouse: { x: 0, y: 0, down: false },
};

let lastTime = performance.now();

/** Push a toast the HUD shows for a few seconds. */
function toast(text, life = 3.5) {
  game.toasts.push({ text, life });
  if (game.toasts.length > 3) game.toasts.shift();
}

/** Floating text over the world: pickups, damage, milestones. */
function floatText(x, y, text, color) {
  game.particles.push({ kind: 'text', x, y, text, color, life: 1.2, maxLife: 1.2 });
}

/** A burst of sparkle particles at a point. */
function burst(x, y, color, count = 10) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const d = 12 + Math.random() * 26;
    game.particles.push({ kind: 'dot', x, y, vx: Math.cos(a) * d, vy: Math.sin(a) * d, size: 2 + Math.random() * 3, color, life: 0.6, maxLife: 0.6 });
  }
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  game.cam.w = canvas.width;
  game.cam.h = canvas.height;
}
window.addEventListener('resize', resize);
resize();

/** Start a fresh run from the title screen. */
function startGame() {
  game.world = createWorld(seed);
  game.player = createPlayer();
  game.creatures = createCreatures(seed);
  game.particles = [];
  game.toasts = [];
  game.won = false;
  game.over = false;
  game.nightCounted = 1;
  game.screen = SCREEN_PLAY;
  toast('Day 1 — gather wood and stone before dark', 4);
  ensureAudio();
}

/** The nearest thing worth gathering within reach of the player. */
function nearestResource() {
  const p = game.player;
  let best = null;
  let bestDist = INTERACT_RANGE;
  for (const r of game.world.resources) {
    if (r.amount <= 0) continue;
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d < bestDist) { bestDist = d; best = r; }
  }
  return best;
}

/** The nearest creature close enough to hit. */
function nearestCreature(range) {
  const p = game.player;
  let best = null;
  let bestDist = range;
  for (const c of game.creatures) {
    if (c.dead) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestDist) { bestDist = d; best = c; }
  }
  return best;
}

/** Gather the targeted resource: chop, pick, or net it. */
function gatherStep(dt) {
  const p = game.player;
  const target = p.gatherTarget;
  if (!target || target.amount <= 0) { p.gatherTarget = null; p.gatherProgress = 0; return; }
  const d = Math.hypot(target.x - p.x, target.y - p.y);
  if (d > 100) { p.gatherTarget = null; p.gatherProgress = 0; return; }
  p.gatherProgress += dt / GATHER_TIME;
  if (Math.random() < dt * 6) burst(target.x, target.y - 10, '#ffe9a8', 2);
  if (p.gatherProgress >= 1) {
    p.gatherProgress = 0;
    target.amount -= 1;
    const gains = { [KIND_TREE]: ['wood', 1, '+1 🪵 Wood'], [KIND_ROCK]: ['stone', 1, '+1 🪨 Stone'], [KIND_BUSH]: ['berry', 1, '+1 🫐 Berries'], [KIND_FIBER]: ['fiber', 1, '+1 🌿 Fibre'], [KIND_FISH]: ['fish', 1, '+1 🐟 Fish'] };
    const [item, n, label] = gains[target.kind];
    p.inv[item] += n;
    floatText(p.x, p.y - 40, label, '#ffe9a8');
    if (target.kind === KIND_FISH) sfx.splash();
    else sfx.pickup();
    if (target.kind === KIND_TREE || target.kind === KIND_ROCK) sfx.chop();
    if (target.amount <= 0) { p.gatherTarget = null; burst(target.x, target.y, '#fff8e6', 12); }
  }
}

/** Swing at the nearest creature in range. */
function attack() {
  const p = game.player;
  if (p.swing > 0) return;
  p.swing = 0.35;
  const range = p.crafted.spear ? ATTACK_RANGE_SPEAR : ATTACK_RANGE_AXE;
  const target = nearestCreature(range);
  sfx.hit();
  if (!target) return;
  const damage = p.crafted.spear ? 18 : p.crafted.axe ? 12 : 6;
  const killed = hitCreature(target, damage);
  burst(target.x, target.y, '#ff6b5a', 8);
  floatText(target.x, target.y - 24, `-${damage}`, '#ff9a8a');
  if (killed) {
    const meat = target.kind === CREATURE_CRAB ? 'fish' : 'cooked';
    p.inv[meat] += target.kind === CREATURE_CRAB ? 1 : 2;
    floatText(target.x, target.y - 44, target.kind === CREATURE_CRAB ? '+1 🐟 Crab meat' : '+2 🍖 Meat', '#ffe9a8');
    toast(target.kind === CREATURE_WOLF ? '🐺 Wolf driven off — the night is yours' : target.kind === CREATURE_BOAR ? '🐗 Boar down — meat for the fire' : '🦀 Crab caught!');
    sfx.craft();
  }
}

/** Try to craft by hotkey number; cook fish at the campfire with C. */
function tryCraft(index) {
  const key = CRAFT_ORDER[index];
  if (!key) return;
  const p = game.player;
  if (p.crafted[key]) { toast(`${key} already built`, 2); return; }
  const label = craft(p, key);
  if (!label) { toast(`Can't craft ${key} yet — gather more`, 2.5); return; }
  const w = game.world;
  if (key === 'campfire') w.built.push({ kind: 'campfire', x: p.x + 50, y: p.y + 30 });
  if (key === 'shelter') w.built.push({ kind: 'shelter', x: p.x - 90, y: p.y - 60 });
  if (key === 'signal') { w.built.push({ kind: 'signal', x: p.x + 90, y: p.y - 70 }); w.signalLit = true; }
  burst(p.x, p.y - 20, '#ffd94a', 16);
  toast(`🔨 Built: ${label}!`, 3);
  sfx.craft();
}

/** One simulation step: clock, player, creatures, collisions, win and loss. */
function step(dt) {
  const { world, player } = game;
  const wasNight = isNight(world);
  updateWorld(world, dt);
  const night = isNight(world);
  if (night && !wasNight && world.day >= game.nightCounted) {
    game.nightCounted += 1;
    spawnNightWolves(game.creatures, world, player);
    toast('🌙 Night falls — wolves are hunting!', 4);
    sfx.howl();
  }
  if (!night && wasNight) toast(`☀️ Dawn of day ${world.day} — you survived the night`, 3.5);

  const sheltered = player.crafted.shelter && Math.hypot(player.x - (world.built.find((b) => b.kind === 'shelter')?.x ?? 1e9), player.y - (world.built.find((b) => b.kind === 'shelter')?.y ?? 1e9)) < 160;
  updatePlayer(player, game.input, dt);
  if (!updateVitals(player, dt, sheltered)) { endGame(false); return; }
  updateCreatures(game.creatures, player, world, dt);

  // Creature attacks: a boar or wolf that reaches the player bites.
  for (const c of game.creatures) {
    if (c.dead || c.damage === 0) continue;
    const d = Math.hypot(c.x - player.x, c.y - player.y);
    if (d < c.radius + 18 && c.attackCooldown <= 0) {
      c.attackCooldown = 1.1;
      const died = hurtPlayer(player, c.damage);
      burst(player.x, player.y, '#ff6b5a', 10);
      floatText(player.x, player.y - 40, `-${c.damage} ♥`, '#ff9a8a');
      sfx.hurt();
      if (died) { endGame(false); return; }
    }
  }

  // Gathering: hold E or the mouse near a resource.
  if (game.input.gather) {
    if (!player.gatherTarget) player.gatherTarget = nearestResource();
    if (player.gatherTarget) gatherStep(dt);
  } else {
    player.gatherTarget = null;
    player.gatherProgress = 0;
  }

  // Cook raw fish when standing by the campfire.
  if (game.input.cook && player.crafted.campfire) {
    if (cookFish(player)) { toast('🍖 Cooked a fish over the fire', 2.5); sfx.eat(); }
    game.input.cook = false;
  }

  // Rescue: signal fire burning at the dawn of day 5 or later.
  if (world.signalLit && world.day >= DAYS_TO_RESCUE && !night && world.time % 24 < 7) {
    world.rescued = true;
    endGame(true);
    return;
  }

  // Particles and toasts age out.
  for (const p of game.particles) { p.life -= dt; if (p.vx) { p.x += p.vx * dt; p.y += p.vy * dt; } }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const t of game.toasts) t.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);
  updateAmbience(dt);
}

function endGame(won) {
  game.won = won;
  game.over = true;
  game.screen = SCREEN_OVER;
  if (won) sfx.win();
  statusEl.textContent = won ? 'Rescued from Pulau Karang!' : 'Lost to the isle.';
}

/** Camera follows the player, clamped to the island, showing danger early. */
function updateCamera() {
  const cam = game.cam;
  const p = game.player;
  const tx = p.x + p.vx * 0.25 - cam.w / 2;
  const ty = p.y + p.vy * 0.25 - cam.h / 2;
  cam.x += (tx - cam.x) * 0.12;
  cam.y += (ty - cam.y) * 0.12;
  cam.x = Math.max(0, Math.min(WORLD_WIDTH - cam.w, cam.x));
  cam.y = Math.max(0, Math.min(WORLD_HEIGHT - cam.h, cam.y));
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  game.time += dt;
  // A staged ?shot= frame stays exactly as staged: no simulation tick, so
  // the screenshot is the same every time the page loads.
  if (game.screen === SCREEN_PLAY && !game.over && !game.frozen) step(dt);
  updateCamera();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGame(ctx, game, game.cam, game.time);
  if (game.screen === SCREEN_TITLE) drawTitle(ctx, canvas.width, canvas.height);
  else if (game.screen === SCREEN_OVER) { drawHud(ctx, game, canvas.width, canvas.height); drawEnd(ctx, game, canvas.width, canvas.height); }
  else drawHud(ctx, game, canvas.width, canvas.height);
  requestAnimationFrame(frame);
}

// ---- Input: keyboard and mouse. ----
const KEYMAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { game.input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'KeyE') game.input.gather = true;
  if (e.code === 'KeyC') game.input.cook = true;
  if (e.code === 'Enter' && game.screen === SCREEN_TITLE) startGame();
  if (e.code === 'KeyR' && game.screen === SCREEN_OVER) startGame();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyQ' && game.screen === SCREEN_PLAY) {
    const ate = eatFood(game.player);
    if (ate) { toast(`Ate ${ate} (+hunger)`, 2); sfx.eat(); }
    else toast('Nothing to eat — gather berries or fish', 2.5);
  }
  if (e.code === 'KeyF' && game.player.crafted.torch) { game.player.torchLit = !game.player.torchLit; toast(game.player.torchLit ? '🔥 Torch lit' : 'Torch out', 2); }
  if (e.code === 'Space' && game.screen === SCREEN_PLAY) { attack(); e.preventDefault(); }
  if (game.screen === SCREEN_PLAY && /^Digit[1-6]$/.test(e.code)) tryCraft(Number(e.code.slice(5)) - 1);
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) game.input[KEYMAP[e.code]] = false;
  if (e.code === 'KeyE') game.input.gather = false;
});
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  if (game.screen === SCREEN_TITLE) { startGame(); return; }
  if (game.screen === SCREEN_OVER) { startGame(); return; }
  game.mouse.down = true;
  game.input.gather = true;
  const rect = canvas.getBoundingClientRect();
  game.mouse.x = e.clientX - rect.left;
  game.mouse.y = e.clientY - rect.top;
  // Click near a creature: attack it. Otherwise gather what's under the cursor.
  const wx = game.mouse.x + game.cam.x;
  const wy = game.mouse.y + game.cam.y;
  const target = nearestCreature(120);
  if (target && Math.hypot(target.x - wx, target.y - wy) < 90) attack();
});
canvas.addEventListener('mouseup', () => { game.mouse.down = false; game.input.gather = false; });
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  game.mouse.x = e.clientX - rect.left;
  game.mouse.y = e.clientY - rect.top;
});

// ---- Boot: a ?shot= preset stages a scene, otherwise the title screen. ----
if (shotName) {
  const staged = stageShot(shotName, game);
  game.screen = staged.screen;
  // Keep the staged frame still for the screenshot: freeze the clock.
  game.frozen = true;
} else {
  game.screen = SCREEN_TITLE;
}
statusEl.textContent = 'Pulau Karang — Survive the Reef Isle. Press Enter to begin.';
requestAnimationFrame(frame);
