// Pulau Karang — tuning constants for the whole game.
// One place for every number the other modules share, so balancing the
// survival curve means editing this file and nothing else.
export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1800;
export const TILE = 48;

// A full day is 90 seconds of play; five days is one run.
export const DAY_LENGTH = 90;
export const DAYS_TO_RESCUE = 5;

// The player walks at 190 px/s, a little faster with a spear in hand.
export const PLAYER_SPEED = 190;
export const PLAYER_RADIUS = 16;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_HUNGER = 100;

// Hunger falls about 1 point a second; an empty belly starts eating health.
export const HUNGER_DRAIN = 0.9;
export const STARVE_DAMAGE = 2.5;

// What the island gives, and how long each harvest takes.
export const GATHER_TIME = 0.55;
export const TREE_WOOD = 3;
export const ROCK_STONE = 3;
export const BUSH_BERRIES = 2;
export const BUSH_FIBER = 2;

// Crafting recipes: what each craft costs and what it needs first.
export const RECIPES = {
  axe: { wood: 2, stone: 1, needs: null, label: 'Stone Axe' },
  spear: { wood: 2, stone: 1, fiber: 1, needs: 'axe', label: 'Spear' },
  torch: { wood: 1, fiber: 1, needs: null, label: 'Torch' },
  campfire: { wood: 5, stone: 3, needs: null, label: 'Campfire' },
  shelter: { wood: 8, fiber: 4, needs: 'campfire', label: 'Shelter' },
  signal: { wood: 10, stone: 5, needs: 'shelter', label: 'Signal Fire' },
};

// Creatures: boars graze by day, wolves hunt by night, crabs just scuttle.
export const BOAR_HEALTH = 30;
export const BOAR_DAMAGE = 8;
export const BOAR_SPEED = 95;
export const WOLF_HEALTH = 25;
export const WOLF_DAMAGE = 12;
export const WOLF_SPEED = 165;
export const CRAB_HEALTH = 6;

// Eating: raw berries help a little, cooked fish is a real meal.
export const BERRY_FOOD = 12;
export const FISH_FOOD = 10;
export const COOKED_FOOD = 34;

// Torch light radius at night, and how far the camera can see danger.
export const TORCH_RADIUS = 260;
export const VIEW_RADIUS = 520;

// How close the player must stand to gather a resource or hit a creature.
export const INTERACT_RANGE = 90;
export const ATTACK_RANGE_AXE = 70;
export const ATTACK_RANGE_SPEAR = 95;
