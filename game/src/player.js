// Pulau Karang — the castaway: movement, health, hunger, and the inventory.
// The player walks the island with WASD or arrows, gathers with E or a mouse
// click, and spends the day turning what the island gives into what keeps
// them alive: food, tools, fire, shelter, and finally a signal fire.
import {
  PLAYER_SPEED, PLAYER_RADIUS, PLAYER_MAX_HEALTH, PLAYER_MAX_HUNGER,
  HUNGER_DRAIN, STARVE_DAMAGE, WORLD_WIDTH, WORLD_HEIGHT,
  BERRY_FOOD, FISH_FOOD, COOKED_FOOD,
} from './config.js';
import { terrainAt } from './world.js';

/** A fresh castaway, washed up on the beach at dawn of day 1. */
export function createPlayer() {
  return {
    x: WORLD_WIDTH / 2,
    y: WORLD_HEIGHT - 260,
    vx: 0,
    vy: 0,
    facing: 1,
    health: PLAYER_MAX_HEALTH,
    hunger: PLAYER_MAX_HUNGER,
    moving: false,
    swing: 0, // attack/gather swing timer, for the animation
    hurtFlash: 0,
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, fish: 0, cooked: 0 },
    crafted: { axe: false, spear: false, torch: false, campfire: false, shelter: false, signal: false },
    torchLit: false,
    gatherTarget: null,
    gatherProgress: 0,
  };
}

/** Move the player by the held keys; the reef water stops them at the shore. */
export function updatePlayer(player, input, dt) {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  if (len > 0) { dx /= len; dy /= len; }
  const speed = PLAYER_SPEED * (player.crafted.spear ? 1.06 : 1);
  player.vx = dx * speed;
  player.vy = dy * speed;
  player.moving = len > 0;
  if (dx !== 0) player.facing = dx > 0 ? 1 : -1;

  const nx = player.x + player.vx * dt;
  const ny = player.y + player.vy * dt;
  if (terrainAt(nx, player.y) !== 'water') player.x = nx;
  if (terrainAt(player.x, ny) !== 'water') player.y = ny;
  player.x = Math.max(40, Math.min(WORLD_WIDTH - 40, player.x));
  player.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, player.y));

  if (player.swing > 0) player.swing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
}

/** Hunger drains; an empty belly eats health. Returns true while alive. */
export function updateVitals(player, dt, sheltered) {
  player.hunger -= HUNGER_DRAIN * dt * (sheltered ? 0.7 : 1);
  if (player.hunger <= 0) {
    player.hunger = 0;
    player.health -= STARVE_DAMAGE * dt;
  }
  if (player.health < 0) player.health = 0;
  return player.health > 0;
}

/** Hurt the player; returns true if this hit killed them. */
export function hurtPlayer(player, damage) {
  player.health -= damage;
  player.hurtFlash = 0.35;
  if (player.health < 0) player.health = 0;
  return player.health <= 0;
}

/** Eat from the inventory: cooked fish first, then berries, then raw fish. */
export function eatFood(player) {
  if (player.inv.cooked > 0) { player.inv.cooked -= 1; player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + COOKED_FOOD); return 'cooked fish'; }
  if (player.inv.berry > 0) { player.inv.berry -= 1; player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + BERRY_FOOD); return 'berries'; }
  if (player.inv.fish > 0) { player.inv.fish -= 1; player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + FISH_FOOD); return 'raw fish'; }
  return null;
}

/** How many different things the player carries, for the HUD inventory row. */
export function inventoryCount(player) {
  return Object.values(player.inv).reduce((sum, n) => sum + n, 0);
}
