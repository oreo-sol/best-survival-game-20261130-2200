// Pulau Karang — the island itself: terrain, resources, weather, day and night.
// The world is one big seeded island: a grassy heart ringed by sand, then reef
// water. Trees, rocks, berry bushes and fibre bushes grow on it; the sea holds
// fish near the shore. Day and night tick from the same clock the HUD shows.
import {
  WORLD_WIDTH, WORLD_HEIGHT, TILE, DAY_LENGTH, DAYS_TO_RESCUE,
  TREE_WOOD, ROCK_STONE, BUSH_BERRIES, BUSH_FIBER,
} from './config.js';
import { makeRng, randInt, randRange } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_FIBER = 'fiber';
export const KIND_FISH = 'fish';

/** Build a fresh island from a seed. Returns the world object the game owns. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    time: 8, // 08:00 on day 1: morning light, a full day ahead.
    day: 1,
    elapsed: 0,
    weather: 'clear', // clear | rain | squall
    weatherTimer: randRange(rng, 25, 60),
    wind: randRange(rng, -1, 1),
    rainDrops: [],
    resources: [],
    built: [], // campfire, shelter, signal fire the player raised
    signalLit: false,
    rescued: false,
  };
  scatterResources(world, rng);
  for (let i = 0; i < 160; i += 1) {
    world.rainDrops.push({ x: rng() * WORLD_WIDTH, y: rng() * WORLD_HEIGHT, speed: randRange(rng, 520, 780) });
  }
  return world;
}

/** Scatter palms, rocks, berry and fibre bushes across the grassy interior. */
function scatterResources(world, rng) {
  const margin = 180;
  const place = (kind, count, minGap) => {
    const placed = [];
    let tries = 0;
    while (placed.length < count && tries < count * 40) {
      tries += 1;
      const x = randRange(rng, margin, WORLD_WIDTH - margin);
      const y = randRange(rng, margin, WORLD_HEIGHT - margin);
      if (terrainAt(x, y) !== 'grass') continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < minGap)) continue;
      placed.push({ kind, x, y, amount: kind === KIND_TREE ? TREE_WOOD : kind === KIND_ROCK ? ROCK_STONE : kind === KIND_BUSH ? BUSH_BERRIES : BUSH_FIBER, max: 0, sway: rng() * Math.PI * 2 });
      placed[placed.length - 1].max = placed[placed.length - 1].amount;
    }
    world.resources.push(...placed);
  };
  place(KIND_TREE, 46, 90);
  place(KIND_ROCK, 26, 110);
  place(KIND_BUSH, 30, 90);
  place(KIND_FIBER, 24, 90);
  // Fish school along the shore, in the shallows.
  for (let i = 0; i < 14; i += 1) {
    const angle = rng() * Math.PI * 2;
    const rx = WORLD_WIDTH / 2 + Math.cos(angle) * (WORLD_WIDTH / 2 - 130);
    const ry = WORLD_HEIGHT / 2 + Math.sin(angle) * (WORLD_HEIGHT / 2 - 130);
    world.resources.push({ kind: KIND_FISH, x: rx, y: ry, amount: 1, max: 1, sway: rng() * Math.PI * 2 });
  }
}

/** What ground is under a point: reef water, sand beach, or grass. */
export function terrainAt(x, y) {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;
  const dx = (x - cx) / (WORLD_WIDTH / 2);
  const dy = (y - cy) / (WORLD_HEIGHT / 2);
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d > 0.94) return 'water';
  if (d > 0.8) return 'sand';
  return 'grass';
}

/** 0..1 through the day: 0 is dawn, 0.5 is noon, 1 is the next dawn. */
export function dayFraction(world) {
  return (world.time % 24) / 24;
}

/** True while the sun is down: 19:00 to 06:00. */
export function isNight(world) {
  const h = world.time % 24;
  return h >= 19 || h < 6;
}

/** Sun height for lighting: 1 at noon, 0 at dawn/dusk, -1 at midnight. */
export function sunHeight(world) {
  return Math.sin((dayFraction(world) - 0.25) * Math.PI * 2);
}

/** Advance the clock, roll the weather, and let the rain fall. */
export function updateWorld(world, dt) {
  world.elapsed += dt;
  world.time += (dt / DAY_LENGTH) * 24;
  if (world.time >= 24) {
    world.time -= 24;
    world.day += 1;
  }
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    const roll = Math.random();
    world.weather = roll < 0.55 ? 'clear' : roll < 0.85 ? 'rain' : 'squall';
    world.weatherTimer = world.weather === 'clear' ? randRange(Math.random, 30, 70) : randRange(Math.random, 12, 26);
    world.wind = randRange(Math.random, -1, 1);
  }
  if (world.weather !== 'clear') {
    for (const drop of world.rainDrops) {
      drop.y += drop.speed * dt;
      drop.x += world.wind * 140 * dt;
      if (drop.y > WORLD_HEIGHT) { drop.y = -10; drop.x = Math.random() * WORLD_WIDTH; }
    }
  }
}

/** The objective line the HUD prints, in the player's own words. */
export function objectiveText(world, player) {
  if (world.rescued) return 'Rescued! The boat saw your signal fire.';
  if (world.day >= DAYS_TO_RESCUE && player.crafted.signal) return 'Dawn is coming — keep the signal fire burning!';
  if (player.crafted.signal) return 'Signal fire built — survive to the dawn of day 5.';
  if (player.crafted.shelter) return `Day ${world.day} of ${DAYS_TO_RESCUE}: build the SIGNAL FIRE (10 wood, 5 stone).`;
  if (player.crafted.campfire) return `Day ${world.day} of ${DAYS_TO_RESCUE}: build a SHELTER (8 wood, 4 fibre).`;
  return `Day ${world.day} of ${DAYS_TO_RESCUE}: gather wood & stone, build a CAMPFIRE.`;
}
