// Pulau Karang — the screenshot scenes behind ?shot=day|night|build|title.
// Each preset stages a real, playable state of the game — a seeded world,
// the player's inventory and crafts set honestly, creatures placed where the
// rules would put them — so the screenshots are renders of the game's own
// code, never a composite. The game keeps running from the staged state.
import { createWorld, KIND_TREE } from './world.js';
import { createPlayer } from './player.js';
import { createCreatures, makeCreature, CREATURE_WOLF, CREATURE_BOAR } from './creatures.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Read the seed from the page URL (?seed=7), defaulting to 7. */
export function seedFromUrl() {
  const seed = Number(new URLSearchParams(window.location.search).get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 7;
}

/**
 * Stage the named scene on a fresh game: 'day' (morning gathering, inventory
 * open, shelter half-built), 'night' (wolves closing in, torch lit, campfire),
 * 'build' (shelter and signal fire raised, crafting done), anything else is
 * the title screen. Returns the screen to draw over the staged world.
 */
export function stageShot(name, game) {
  const seed = seedFromUrl();
  game.world = createWorld(seed);
  game.player = createPlayer();
  game.creatures = createCreatures(seed);
  game.particles = [];
  game.toasts = [];
  game.won = false;
  game.over = false;
  game.screen = SCREEN_PLAY;
  const p = game.player;
  const w = game.world;

  if (name === 'night') {
    w.time = 21.5; // 21:30 — deep night, wolves out.
    w.weather = 'rain';
    p.inv = { wood: 6, stone: 4, berry: 3, fiber: 2, fish: 1, cooked: 1 };
    p.crafted.axe = true;
    p.crafted.torch = true;
    p.torchLit = true;
    p.health = 72;
    p.hunger = 58;
    w.built.push({ kind: 'campfire', x: p.x + 60, y: p.y - 40 });
    // Two wolves closing in from the dark, one boar at the treeline.
    game.creatures.push(makeCreature(CREATURE_WOLF, p.x + 190, p.y - 90));
    game.creatures.push(makeCreature(CREATURE_WOLF, p.x - 220, p.y + 60));
    game.creatures.push(makeCreature(CREATURE_BOAR, p.x + 260, p.y + 140));
    game.toasts.push({ text: '🌙 Night falls — wolves hunt. Keep your torch lit!', life: 6 });
    return { screen: SCREEN_PLAY };
  }

  if (name === 'build') {
    w.time = 15.2; // mid-afternoon, golden light.
    p.inv = { wood: 4, stone: 3, berry: 5, fiber: 2, fish: 2, cooked: 2 };
    p.crafted.axe = true;
    p.crafted.spear = true;
    p.crafted.torch = true;
    p.crafted.campfire = true;
    p.crafted.shelter = true;
    p.crafted.signal = true;
    p.health = 96;
    p.hunger = 81;
    w.built.push({ kind: 'campfire', x: p.x - 70, y: p.y - 50 });
    w.built.push({ kind: 'shelter', x: p.x + 90, y: p.y - 90 });
    w.built.push({ kind: 'signal', x: p.x - 120, y: p.y + 110 });
    game.creatures.push(makeCreature(CREATURE_BOAR, p.x + 300, p.y - 160));
    game.toasts.push({ text: '🏆 Signal fire built! Survive to the dawn of day 5.', life: 6 });
    return { screen: SCREEN_PLAY };
  }

  if (name === 'title') {
    return { screen: SCREEN_TITLE };
  }

  // 'day' is the cover: morning light, gathering in progress, camp half-built.
  w.time = 9.4;
  w.day = 2;
  p.inv = { wood: 7, stone: 5, berry: 4, fiber: 3, fish: 1, cooked: 0 };
  p.crafted.axe = true;
  p.crafted.campfire = true;
  p.health = 88;
  p.hunger = 74;
  p.x = 1180;
  p.y = 900;
  w.built.push({ kind: 'campfire', x: p.x - 90, y: p.y + 70 });
  // A palm the player is about to fell, and a boar at the treeline.
  const tree = w.resources.find((r) => r.kind === KIND_TREE && Math.hypot(r.x - p.x, r.y - p.y) < 500);
  if (tree) { p.x = tree.x - 70; p.y = tree.y + 20; p.gatherTarget = tree; p.gatherProgress = 0.4; p.swing = 0.2; p.facing = 1; }
  game.creatures.push(makeCreature(CREATURE_BOAR, p.x + 280, p.y - 120));
  game.toasts.push({ text: '🪓 Day 2 — chop palms, gather stone, keep the fire fed', life: 6 });
  return { screen: SCREEN_PLAY };
}
