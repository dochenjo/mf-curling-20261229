// ai-opponent.js — Frost's skip brain: reads the house, calls draw / guard /
// take-out / freeze, then delivers with believable human error. It aims by
// searching the same physics the player previews, so its misses are honest.
import { SHEET, previewPath, distanceToTee, inHouse } from './physics.js';
import { stonesLeft } from './match.js';
import { tierFor } from './tournament.js';

function bestStone(stones, team) {
  const live = stones.filter((s) => !s.removed && s.team === team && inHouse(s));
  return live.sort((a, b) => distanceToTee(a) - distanceToTee(b))[0] || null;
}

// Search angle/weight/handle for the delivery whose rest position lands
// nearest (tx, ty). Coarse-to-fine so a call takes a few milliseconds.
export function searchDelivery(stones, tx, ty, weightHint) {
  let best = null;
  for (const handle of [1, -1]) {
    for (let w = Math.max(18, weightHint - 16); w <= weightHint + 16; w += 4) {
      for (let a = -0.16; a <= 0.16; a += 0.02) {
        const p = previewPath(a, w, handle, stones);
        const err = Math.hypot(p.rest.x - tx, p.rest.y - ty) + (p.removed ? 400 : 0);
        if (!best || err < best.err) best = { angle: a, weight: w, handle, err };
      }
    }
  }
  for (let w = best.weight - 3; w <= best.weight + 3; w += 1) {
    for (let a = best.angle - 0.015; a <= best.angle + 0.015; a += 0.005) {
      const p = previewPath(a, w, best.handle, stones);
      const err = Math.hypot(p.rest.x - tx, p.rest.y - ty) + (p.removed ? 400 : 0);
      if (err < best.err) best = { angle: a, weight: w, handle: best.handle, err };
    }
  }
  return best;
}

export function planFrostShot(match, rng = Math.random) {
  const stones = match.stones;
  const emberBest = bestStone(stones, 'ember');
  const frostBest = bestStone(stones, 'frost');
  const myLeft = stonesLeft(match, 'frost');
  const lastStone = myLeft === 1;
  const tier = tierFor(match.cup || { tier: 0 });
  let call, tx, ty, weightHint, shotCall = 'draw';

  if (emberBest && (!frostBest || distanceToTee(emberBest) < distanceToTee(frostBest))) {
    // Ember is counting: hit it out, unless it is buried behind a guard.
    const guard = stones.find((s) => !s.removed && s.team === 'ember' &&
      s.x < emberBest.x - 40 && Math.abs(s.y - emberBest.y) < 42 && s.x > SHEET.hogFarX);
    if (guard && !lastStone) {
      shotCall = 'freeze'; call = 'Frost calls the FREEZE — snuggle up behind your guard!';
      tx = emberBest.x - 38; ty = emberBest.y; weightHint = 44;
    } else {
      shotCall = 'takeout'; call = 'Frost calls the TAKEOUT — "Hit and stay, boys!"';
      tx = emberBest.x + 26; ty = emberBest.y; weightHint = 66;
    }
  } else if (frostBest && !lastStone && rng() < 0.55) {
    shotCall = 'guard'; call = 'Frost calls a GUARD — protect the counting stone.';
    tx = SHEET.teeX - 215; ty = frostBest.y + (rng() - 0.5) * 30; weightHint = 36;
  } else if (!frostBest && !emberBest && myLeft > 5) {
    shotCall = 'guard'; call = 'Frost calls a centre GUARD to open the end.';
    tx = SHEET.teeX - 225; ty = SHEET.centreY + (rng() - 0.5) * 36; weightHint = 35;
  } else {
    call = lastStone ? 'Frost draws for the point with the hammer…' : 'Frost calls the DRAW to the button.';
    tx = SHEET.teeX + (rng() - 0.5) * 26; ty = SHEET.teeY + (rng() - 0.5) * 40; weightHint = 46;
  }

  const found = searchDelivery(stones, tx, ty, weightHint);
  // Human error: a degree of line, a touch of weight — bigger under
  // pressure, and far smaller from the skips atop the Pebble Cup ladder.
  const pressure = (lastStone ? 1.5 : 1) * tier.errorScale;
  return {
    call: `${tier.skip} (${tier.title.toLowerCase()}): ${call.replace(/^Frost /, '')}`,
    shotCall,
    angle: found.angle + (rng() - 0.5) * 0.012 * pressure,
    weight: Math.max(15, Math.min(96, found.weight + (rng() - 0.5) * 3.4 * pressure)),
    handle: found.handle,
    sweep: rng() < 0.6,
  };
}
