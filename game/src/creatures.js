// Pulau Karang — the creatures of the reef isle.
// Boars root around the grass by day and charge when crowded; wolves slip out
// of the dark at night and hunt the player, but a lit torch drives them off;
// crabs scuttle along the beach and make a quick meal. Each creature is drawn
// distinctly so the player can read the threat at a glance.
import {
  BOAR_HEALTH, BOAR_DAMAGE, BOAR_SPEED, WOLF_HEALTH, WOLF_DAMAGE,
  WOLF_SPEED, CRAB_HEALTH, WORLD_WIDTH, WORLD_HEIGHT,
} from './config.js';
import { terrainAt, isNight } from './world.js';

export const CREATURE_BOAR = 'boar';
export const CREATURE_WOLF = 'wolf';
export const CREATURE_CRAB = 'crab';

/** Spawn the island's opening wildlife: boars inland, crabs on the beach. */
export function createCreatures(seed) {
  const creatures = [];
  let s = seed * 2654435761 >>> 0;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  for (let i = 0; i < 5; i += 1) {
    creatures.push(makeCreature(CREATURE_BOAR, 300 + rnd() * (WORLD_WIDTH - 600), 300 + rnd() * (WORLD_HEIGHT - 600)));
  }
  for (let i = 0; i < 6; i += 1) {
    const angle = rnd() * Math.PI * 2;
    creatures.push(makeCreature(CREATURE_CRAB,
      WORLD_WIDTH / 2 + Math.cos(angle) * (WORLD_WIDTH / 2 - 160),
      WORLD_HEIGHT / 2 + Math.sin(angle) * (WORLD_HEIGHT / 2 - 160)));
  }
  return creatures;
}

export function makeCreature(kind, x, y) {
  const base = { kind, x, y, vx: 0, vy: 0, facing: 1, state: 'wander', stateTime: 0, attackCooldown: 0, flash: 0, dead: false, wanderX: x, wanderY: y };
  if (kind === CREATURE_BOAR) return { ...base, health: BOAR_HEALTH, maxHealth: BOAR_HEALTH, speed: BOAR_SPEED, damage: BOAR_DAMAGE, radius: 20 };
  if (kind === CREATURE_WOLF) return { ...base, health: WOLF_HEALTH, maxHealth: WOLF_HEALTH, speed: WOLF_SPEED, damage: WOLF_DAMAGE, radius: 17 };
  return { ...base, health: CRAB_HEALTH, maxHealth: CRAB_HEALTH, speed: 55, damage: 0, radius: 10 };
}

/** Wolves arrive with the dark: one per night, plus one more each later night. */
export function spawnNightWolves(creatures, world, player) {
  const count = 1 + Math.min(3, world.day - 1);
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    creatures.push(makeCreature(CREATURE_WOLF,
      Math.max(80, Math.min(WORLD_WIDTH - 80, player.x + Math.cos(angle) * 620)),
      Math.max(80, Math.min(WORLD_HEIGHT - 80, player.y + Math.sin(angle) * 620))));
  }
}

/** Steer every creature: wander, chase, charge, flee from torchlight. */
export function updateCreatures(creatures, player, world, dt) {
  const night = isNight(world);
  for (const c of creatures) {
    if (c.dead) continue;
    c.stateTime += dt;
    if (c.attackCooldown > 0) c.attackCooldown -= dt;
    if (c.flash > 0) c.flash -= dt;
    const dx = player.x - c.x;
    const dy = player.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (c.kind === CREATURE_CRAB) {
      // Crabs flee anything that gets close, then settle back to the beach.
      if (dist < 120) { c.vx = -dx / dist * c.speed * 1.6; c.vy = -dy / dist * c.speed * 1.6; c.state = 'flee'; }
      else if (c.stateTime > 2) { c.state = 'wander'; c.stateTime = 0; c.wanderX = c.x + (Math.random() - 0.5) * 160; c.wanderY = c.y + (Math.random() - 0.5) * 160; }
      else { const wx = c.wanderX - c.x; const wy = c.wanderY - c.y; const wl = Math.hypot(wx, wy) || 1; c.vx = wx / wl * c.speed * 0.4; c.vy = wy / wl * c.speed * 0.4; }
    } else if (c.kind === CREATURE_BOAR) {
      if (dist < 150) { c.state = 'charge'; c.vx = dx / dist * c.speed * 1.5; c.vy = dy / dist * c.speed * 1.5; }
      else if (dist > 260) { c.state = 'wander'; if (c.stateTime > 3) { c.stateTime = 0; c.wanderX = c.x + (Math.random() - 0.5) * 220; c.wanderY = c.y + (Math.random() - 0.5) * 220; } const wx = c.wanderX - c.x; const wy = c.wanderY - c.y; const wl = Math.hypot(wx, wy) || 1; c.vx = wx / wl * c.speed * 0.5; c.vy = wy / wl * c.speed * 0.5; }
      else { c.vx = dx / dist * c.speed * 0.9; c.vy = dy / dist * c.speed * 0.9; }
    } else {
      // Wolves hunt at night; a lit torch within 200 px turns them away.
      const torchScares = player.torchLit && dist < 220;
      if (!night) { c.state = 'retreat'; c.vx = -dx / dist * c.speed; c.vy = -dy / dist * c.speed; }
      else if (torchScares) { c.state = 'flee'; c.vx = -dx / dist * c.speed * 1.2; c.vy = -dy / dist * c.speed * 1.2; }
      else { c.state = 'hunt'; c.vx = dx / dist * c.speed; c.vy = dy / dist * c.speed; }
    }

    const nx = c.x + c.vx * dt;
    const ny = c.y + c.vy * dt;
    if (terrainAt(nx, c.y) !== 'water' || c.kind === CREATURE_CRAB) c.x = nx;
    if (terrainAt(c.x, ny) !== 'water' || c.kind === CREATURE_CRAB) c.y = ny;
    c.x = Math.max(50, Math.min(WORLD_WIDTH - 50, c.x));
    c.y = Math.max(50, Math.min(WORLD_HEIGHT - 50, c.y));
    if (c.vx !== 0) c.facing = c.vx > 0 ? 1 : -1;
  }
}

/** Damage a creature; returns true when the hit killed it. */
export function hitCreature(c, damage) {
  c.health -= damage;
  c.flash = 0.18;
  if (c.health <= 0) { c.dead = true; return true; }
  return false;
}
