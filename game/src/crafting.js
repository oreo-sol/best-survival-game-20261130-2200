// Pulau Karang — crafting: turning gathered things into tools and shelter.
// Every craft spends one resource to save another: wood for a fire instead of
// a shelter, fibre for a torch instead of a spear. The chain is the game's
// spine — axe, then spear, then campfire, shelter, and the signal fire that
// brings the rescue boat on the fifth dawn.
import { RECIPES } from './config.js';

/** The six crafts in the order the HUD shows them, keys 1 to 6. */
export const CRAFT_ORDER = ['axe', 'spear', 'torch', 'campfire', 'shelter', 'signal'];

/** True when the player owns everything a recipe costs and its prerequisite. */
export function canCraft(player, key) {
  const recipe = RECIPES[key];
  if (!recipe || player.crafted[key]) return false;
  if (recipe.needs && !player.crafted[recipe.needs]) return false;
  return Object.entries(recipe)
    .filter(([k]) => k !== 'needs' && k !== 'label')
    .every(([item, cost]) => (player.inv[item] ?? 0) >= cost);
}

/** Spend the cost and mark the craft owned. Returns the label, or null. */
export function craft(player, key) {
  if (!canCraft(player, key)) return null;
  const recipe = RECIPES[key];
  for (const [item, cost] of Object.entries(recipe)) {
    if (item === 'needs' || item === 'label') continue;
    player.inv[item] -= cost;
  }
  player.crafted[key] = true;
  if (key === 'torch') player.torchLit = true;
  return recipe.label;
}

/** What a recipe still lacks, for the HUD's greyed-out craft row. */
export function missingFor(player, key) {
  const recipe = RECIPES[key];
  const missing = [];
  if (recipe.needs && !player.crafted[recipe.needs]) missing.push(`needs ${RECIPES[recipe.needs].label}`);
  for (const [item, cost] of Object.entries(recipe)) {
    if (item === 'needs' || item === 'label') continue;
    const have = player.inv[item] ?? 0;
    if (have < cost) missing.push(`${cost - have} more ${item}`);
  }
  return missing;
}

/** Cook raw fish at a campfire: one fish becomes one cooked meal. */
export function cookFish(player) {
  if (!player.crafted.campfire) return false;
  if (player.inv.fish <= 0) return false;
  player.inv.fish -= 1;
  player.inv.cooked += 1;
  return true;
}

/** A short cost line for a recipe, e.g. "2 wood · 1 stone". */
export function costText(key) {
  const recipe = RECIPES[key];
  return Object.entries(recipe)
    .filter(([k]) => k !== 'needs' && k !== 'label')
    .map(([item, cost]) => `${cost} ${item}`)
    .join(' · ');
}
