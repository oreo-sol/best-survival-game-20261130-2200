// Pulau Karang — the renderer: every pixel is drawn in code, no image files.
// The island is painted tile by tile (reef water, sand, grass), palms sway,
// the sun and moon cross the sky, rain slants in the wind, and at night a
// darkness layer falls over everything except the warm glow of firelight.
import { WORLD_WIDTH, WORLD_HEIGHT, TILE } from './config.js';
import { terrainAt, isNight, dayFraction } from './world.js';
import { CREATURE_BOAR, CREATURE_WOLF, CREATURE_CRAB } from './creatures.js';

/** Paint the ground: water, sand ring, grass heart, with a soft shoreline. */
function drawTerrain(ctx, cam, world, t) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(Math.ceil(WORLD_WIDTH / TILE), Math.ceil((cam.x + cam.w) / TILE));
  const y1 = Math.min(Math.ceil(WORLD_HEIGHT / TILE), Math.ceil((cam.y + cam.h) / TILE));
  for (let ty = y0; ty < y1; ty += 1) {
    for (let tx = x0; tx < x1; tx += 1) {
      const px = tx * TILE;
      const py = ty * TILE;
      const kind = terrainAt(px + TILE / 2, py + TILE / 2);
      if (kind === 'water') {
        const wave = Math.sin((px + py) * 0.01 + t * 1.2) * 8;
        ctx.fillStyle = `rgb(28, ${92 + wave}, 138)`;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        if ((tx * 7 + ty * 13) % 5 === 0) ctx.fillRect(px + 8, py + 12 + Math.sin(t + tx) * 3, 26, 2);
      } else if (kind === 'sand') {
        ctx.fillStyle = '#e8d29a';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = 'rgba(120, 90, 40, 0.25)';
        if ((tx * 3 + ty * 5) % 4 === 0) ctx.fillRect(px + 10, py + 14, 4, 3);
      } else {
        const shade = ((tx * 31 + ty * 17) % 5) * 4;
        ctx.fillStyle = `rgb(${86 + shade}, ${148 + shade}, ${76 + shade})`;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = 'rgba(40, 90, 40, 0.5)';
        if ((tx * 11 + ty * 7) % 6 === 0) { ctx.beginPath(); ctx.moveTo(px + 12, py + 20); ctx.lineTo(px + 16, py + 8); ctx.lineTo(px + 20, py + 20); ctx.fill(); }
      }
    }
  }
  // Reef coral dots in the shallows.
  ctx.fillStyle = 'rgba(255, 140, 120, 0.5)';
  for (let i = 0; i < 40; i += 1) {
    const a = i * 2.39996;
    const r = WORLD_WIDTH / 2 - 60 - (i % 5) * 22;
    const x = WORLD_WIDTH / 2 + Math.cos(a) * r * 1.06;
    const y = WORLD_HEIGHT / 2 + Math.sin(a) * r * 0.86;
    if (x > cam.x - 20 && x < cam.x + cam.w + 20 && y > cam.y - 20 && y < cam.y + cam.h + 20) {
      ctx.beginPath(); ctx.arc(x, y, 5 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** A palm tree, a rock, a berry bush, a fibre bush, a fish in the shallows. */
function drawResource(ctx, r, t) {
  const sway = Math.sin(t * 1.4 + r.sway) * 3;
  if (r.kind === 'tree') {
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + sway, r.y - 42); ctx.stroke();
    ctx.fillStyle = r.amount > 0 ? '#2f7d3a' : '#8a6a3a';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.ellipse(r.x + sway + Math.cos(a) * 16, r.y - 46 + Math.sin(a) * 8, 20, 7, a, 0, Math.PI * 2);
      ctx.fill();
    }
    if (r.amount > 0) { ctx.fillStyle = '#6b4a1f'; ctx.beginPath(); ctx.arc(r.x + sway - 6, r.y - 34, 4, 0, Math.PI * 2); ctx.arc(r.x + sway + 8, r.y - 30, 4, 0, Math.PI * 2); ctx.fill(); }
  } else if (r.kind === 'rock') {
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath(); ctx.moveTo(r.x - 18, r.y + 8); ctx.lineTo(r.x - 10, r.y - 14); ctx.lineTo(r.x + 8, r.y - 16); ctx.lineTo(r.x + 18, r.y + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5b5bc';
    ctx.beginPath(); ctx.moveTo(r.x - 10, r.y - 14); ctx.lineTo(r.x + 8, r.y - 16); ctx.lineTo(r.x + 2, r.y - 4); ctx.closePath(); ctx.fill();
  } else if (r.kind === 'bush') {
    ctx.fillStyle = '#3d8a44';
    ctx.beginPath(); ctx.arc(r.x - 10, r.y - 4, 13, 0, Math.PI * 2); ctx.arc(r.x + 10, r.y - 4, 13, 0, Math.PI * 2); ctx.arc(r.x, r.y - 14, 14, 0, Math.PI * 2); ctx.fill();
    if (r.amount > 0) { ctx.fillStyle = '#5a3fd4'; for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(r.x - 12 + i * 6, r.y - 8 - (i % 2) * 6, 3.5, 0, Math.PI * 2); ctx.fill(); } }
  } else if (r.kind === 'fiber') {
    ctx.strokeStyle = '#4a7d3a';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath(); ctx.moveTo(r.x + i * 5, r.y + 4); ctx.quadraticCurveTo(r.x + i * 7 + sway, r.y - 16, r.x + i * 9, r.y - 26 - Math.abs(i)); ctx.stroke();
    }
  } else if (r.kind === 'fish') {
    const wiggle = Math.sin(t * 6 + r.sway) * 4;
    ctx.fillStyle = '#e8a13a';
    ctx.beginPath(); ctx.ellipse(r.x, r.y + wiggle, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r.x - 10, r.y + wiggle); ctx.lineTo(r.x - 18, r.y + wiggle - 5); ctx.lineTo(r.x - 18, r.y + wiggle + 5); ctx.closePath(); ctx.fill();
  }
}

/** A campfire, a shelter, or the signal fire the player built. */
function drawBuilt(ctx, b, t) {
  if (b.kind === 'campfire' || b.kind === 'signal') {
    ctx.strokeStyle = '#6b4a1f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(b.x - 12, b.y + 10); ctx.lineTo(b.x + 12, b.y - 6); ctx.moveTo(b.x + 12, b.y + 10); ctx.lineTo(b.x - 12, b.y - 6); ctx.stroke();
    const fl = b.kind === 'signal' ? 26 : 15;
    const flick = Math.sin(t * 9 + b.x) * 3;
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath(); ctx.moveTo(b.x - 10, b.y + 6); ctx.quadraticCurveTo(b.x - 4, b.y - fl + flick, b.x, b.y - fl * 1.4 + flick); ctx.quadraticCurveTo(b.x + 5, b.y - fl + flick, b.x + 10, b.y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.moveTo(b.x - 5, b.y + 6); ctx.quadraticCurveTo(b.x, b.y - fl * 0.7, b.x + 5, b.y + 6); ctx.closePath(); ctx.fill();
    if (b.kind === 'signal') {
      ctx.fillStyle = 'rgba(220, 220, 220, 0.5)';
      ctx.beginPath(); ctx.ellipse(b.x + 6 + Math.sin(t * 0.7) * 10, b.y - 70 - t * 4 % 40, 16, 26, 0.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (b.kind === 'shelter') {
    ctx.fillStyle = '#8a6a3a';
    ctx.beginPath(); ctx.moveTo(b.x - 40, b.y + 16); ctx.lineTo(b.x, b.y - 34); ctx.lineTo(b.x + 40, b.y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d8a3c';
    ctx.beginPath(); ctx.moveTo(b.x - 40, b.y + 16); ctx.lineTo(b.x, b.y - 34); ctx.lineTo(b.x + 8, b.y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c1f10';
    ctx.fillRect(b.x - 10, b.y - 4, 20, 20);
  }
}

/** The castaway: straw hat, teal shirt, swinging arm when they gather. */
function drawPlayer(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.hurtFlash > 0) ctx.globalAlpha = 0.55 + Math.sin(t * 40) * 0.3;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  const bob = p.moving ? Math.sin(t * 12) * 2 : 0;
  // Legs.
  ctx.strokeStyle = '#3a3a4a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 2 + bob); ctx.lineTo(-6, 14 - bob);
  ctx.moveTo(0, 2 - bob); ctx.lineTo(6, 14 + bob);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#2e8b8b';
  ctx.beginPath(); ctx.arc(0, -6 + bob * 0.3, 11, 0, Math.PI * 2); ctx.fill();
  // Swinging arm with tool.
  const swing = p.swing > 0 ? Math.sin((0.35 - p.swing) / 0.35 * Math.PI) * -1.4 : 0;
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(p.facing * 14, -2 + swing * 8); ctx.stroke();
  if (p.crafted.spear || p.crafted.axe) {
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.facing * 14, -2 + swing * 8); ctx.lineTo(p.facing * 26, -16 + swing * 14); ctx.stroke();
    ctx.fillStyle = p.crafted.spear ? '#c8c8d0' : '#9a9aa2';
    ctx.beginPath(); ctx.moveTo(p.facing * 26, -16 + swing * 14); ctx.lineTo(p.facing * 32, -10 + swing * 14); ctx.lineTo(p.facing * 26, -8 + swing * 14); ctx.closePath(); ctx.fill();
  }
  // Head and straw hat.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(0, -22 + bob * 0.3, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8d29a';
  ctx.beginPath(); ctx.ellipse(0, -26 + bob * 0.3, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -27 + bob * 0.3, 7, Math.PI, 0); ctx.fill();
  // Torch glow in hand at night.
  if (p.torchLit) {
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath(); ctx.arc(p.facing * -12, -4, 5 + Math.sin(t * 8) * 1.5, 0, Math.PI * 2); ctx.fill();
  }
  // Gather progress ring, so a chop in progress reads instantly.
  if (p.gatherTarget && p.gatherProgress > 0) {
    ctx.strokeStyle = 'rgba(255, 248, 230, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -22, 18, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A boar, a wolf, or a crab — each reads differently at a glance. */
function drawCreature(ctx, c, t) {
  ctx.save();
  ctx.translate(c.x, c.y);
  if (c.flash > 0) ctx.globalAlpha = 0.6;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, c.radius * 0.7, c.radius, c.radius * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  if (c.kind === CREATURE_BOAR) {
    ctx.fillStyle = '#6b4a3a';
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c.facing * 20, -4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8d29a';
    ctx.beginPath(); ctx.moveTo(c.facing * 24, -10); ctx.lineTo(c.facing * 28, -18); ctx.lineTo(c.facing * 30, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(c.facing * 22, -6, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(c.facing * 23, -6, 1.2, 0, Math.PI * 2); ctx.fill();
  } else if (c.kind === CREATURE_WOLF) {
    ctx.fillStyle = '#5a5a68';
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(c.facing * 16, -8); ctx.lineTo(c.facing * 26, -2); ctx.lineTo(c.facing * 16, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(c.facing * 12, -10); ctx.lineTo(c.facing * 16, -20); ctx.lineTo(c.facing * 20, -10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(c.facing * 2, -10); ctx.lineTo(c.facing * 6, -20); ctx.lineTo(c.facing * 10, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(c.facing * 18, -6, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#d4693a';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d4693a';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.moveTo(i * 6, 4); ctx.lineTo(i * 10, 10 + Math.sin(t * 10 + i) * 2); ctx.stroke();
    }
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(c.facing * 6, -3, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  // Health bar when hurt.
  if (c.health < c.maxHealth && !c.dead) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-18, -c.radius - 14, 36, 5);
    ctx.fillStyle = '#d94f3d';
    ctx.fillRect(-17, -c.radius - 13, 34 * (c.health / c.maxHealth), 3);
  }
  ctx.restore();
}

/** Floating damage numbers, pickup sparkles, and gather puffs. */
function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'text') {
      ctx.fillStyle = p.color || '#fff8e6';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    } else {
      ctx.fillStyle = p.color || '#ffd94a';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Night darkness with firelight cut out, plus rain streaks.
 * The darkness lives on its own offscreen layer: the firelight holes are
 * punched out of that layer only, so the game beneath is never erased. */
let darkLayer = null;
function drawNightAndWeather(ctx, game, cam, t) {
  const { world, player } = game;
  const frac = dayFraction(world);
  // Darkness: full at midnight, none at noon.
  const dark = Math.max(0, Math.min(1, 0.5 - Math.sin((frac - 0.25) * Math.PI * 2) * 0.55));
  if (dark > 0.03) {
    if (!darkLayer || darkLayer.width !== cam.w || darkLayer.height !== cam.h) {
      darkLayer = document.createElement('canvas');
      darkLayer.width = Math.max(1, Math.floor(cam.w));
      darkLayer.height = Math.max(1, Math.floor(cam.h));
    }
    const layer = darkLayer.getContext('2d');
    layer.clearRect(0, 0, cam.w, cam.h);
    layer.fillStyle = `rgba(6, 10, 30, ${dark * 0.82})`;
    layer.fillRect(0, 0, cam.w, cam.h);
    layer.globalCompositeOperation = 'destination-out';
    const glowAt = (x, y, r) => {
      const g = layer.createRadialGradient(x - cam.x, y - cam.y, 10, x - cam.x, y - cam.y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      layer.fillStyle = g;
      layer.beginPath(); layer.arc(x - cam.x, y - cam.y, r, 0, Math.PI * 2); layer.fill();
    };
    glowAt(player.x, player.y, player.torchLit ? 260 : 120);
    for (const b of world.built) if (b.kind === 'campfire' || b.kind === 'signal') glowAt(b.x, b.y, b.kind === 'signal' ? 320 : 220);
    layer.globalCompositeOperation = 'source-over';
    ctx.drawImage(darkLayer, 0, 0);
  }
  if (world.weather !== 'clear') {
    ctx.save();
    ctx.strokeStyle = world.weather === 'squall' ? 'rgba(180, 200, 255, 0.55)' : 'rgba(180, 200, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of world.rainDrops) {
      const sx = drop.x - cam.x;
      const sy = drop.y - cam.y;
      if (sx < -20 || sx > cam.w + 20 || sy < -20 || sy > cam.h + 20) continue;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + world.wind * 8, sy + 16);
    }
    ctx.stroke();
    ctx.restore();
  }
}

/** One full frame: terrain, things, creatures, player, effects, night. */
export function drawGame(ctx, game, cam, t) {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, cam, game.world, t);
  for (const r of game.world.resources) {
    if (r.amount <= 0) continue;
    if (r.x < cam.x - 60 || r.x > cam.x + cam.w + 60 || r.y < cam.y - 60 || r.y > cam.y + cam.h + 60) continue;
    drawResource(ctx, r, t);
  }
  for (const b of game.world.built) drawBuilt(ctx, b, t);
  const sorted = [...game.creatures].filter((c) => !c.dead).sort((a, b) => a.y - b.y);
  for (const c of sorted) drawCreature(ctx, c, t);
  drawPlayer(ctx, game.player, t);
  drawParticles(ctx, game.particles);
  ctx.restore();
  drawNightAndWeather(ctx, game, cam, t);
  // A soft vignette so the frame feels like a place, not a grid.
  const vg = ctx.createRadialGradient(cam.w / 2, cam.h / 2, cam.h * 0.45, cam.w / 2, cam.h / 2, cam.h * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, cam.w, cam.h);
}
