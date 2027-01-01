// physics.js — stone motion on pebbled ice: friction, curl, sweeping, collisions.
// Pure functions over plain stone objects, so the same code runs in the browser
// game and in the node playtest harness. Units are canvas pixels and seconds.

export const SHEET = {
  left: 34, right: 1246, top: 148, bottom: 772,       // playing surface
  centreY: 460, hackX: 118, releaseX: 196,
  teeX: 1018, teeY: 460,                               // centre of the house
  ring12: 172, ring8: 116, ring4: 58, button: 19,      // house ring radii
  hogFarX: 742, hogNearX: 300, backX: 1212,            // lines
  stoneR: 19,
};
export const FRICTION = 58;          // px/s^2 deceleration on unswept ice
export const SWEEP_FRICTION = 0.62;  // sweeping melts a film: stone runs farther
export const CURL_ACCEL = 12.5;      // max lateral px/s^2, reached as stone slows
export const REST_SPEED = 4;         // below this a stone is at rest

// Ice condition of the current Pebble Cup rink (tournament.js sets it):
// multipliers on friction and curl. The aim preview runs the same step
// function, so the dotted arc always tells the truth about tonight's ice.
let iceFriction = 1;
let iceCurl = 1;
export function setIceCondition(frictionMul, curlMul) {
  iceFriction = frictionMul;
  iceCurl = curlMul;
}
export function iceCondition() { return { friction: iceFriction, curl: iceCurl }; }

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, turn: 1, spin: 0, moving: false,
           removed: false, swept: false, trail: [] };
}
export function speedOf(s) { return Math.hypot(s.vx, s.vy); }
export function distanceToTee(s) { return Math.hypot(s.x - SHEET.teeX, s.y - SHEET.teeY); }
export function inHouse(s) { return !s.removed && distanceToTee(s) <= SHEET.ring12 + SHEET.stoneR; }

// Weight 0..100 on the meter -> release speed. ~46 is a draw to the button,
// ~62 a firm hit, 85+ a peel. The zones are labelled on the HUD meter.
export function weightToSpeed(weight) { return 175 + weight * 2.9; }
export function speedToWeight(speed) { return (speed - 175) / 2.9; }

// One physics step for every stone. `sweeping` applies to the delivered stone.
export function stepStones(stones, dt, sweeping, delivered) {
  for (const s of stones) {
    if (s.removed || !s.moving) continue;
    const sp = speedOf(s);
    if (sp <= REST_SPEED) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    const ux = s.vx / sp, uy = s.vy / sp;
    const isSwept = sweeping && s === delivered;
    s.swept = isSwept;
    // Curl: lateral acceleration perpendicular to travel, growing as the
    // stone slows (the classic late curl). Sweeping straightens the line.
    const curlGrow = Math.max(0, Math.min(1, 1.15 - sp / 520));
    const curl = s.turn * CURL_ACCEL * iceCurl * curlGrow * (isSwept ? 0.38 : 1);
    s.vx += -uy * curl * dt;
    s.vy += ux * curl * dt;
    // Friction opposes travel; a swept path keeps its speed far longer.
    const decel = FRICTION * iceFriction * (isSwept ? SWEEP_FRICTION : 1);
    const sp2 = speedOf(s);
    const drop = Math.min(sp2, decel * dt);
    s.vx -= (s.vx / sp2) * drop;
    s.vy -= (s.vy / sp2) * drop;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += s.turn * dt * (2.2 - Math.min(1.6, sp / 320));
    if (isSwept) {
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 240) s.trail.shift();
    }
    // Off the sheet sideways or past the back line: out of play.
    if (s.y < SHEET.top - 6 || s.y > SHEET.bottom + 6 || s.x > SHEET.backX + SHEET.stoneR) {
      s.removed = true; s.moving = false; s.vx = 0; s.vy = 0;
    }
  }
  resolveCollisions(stones);
  // A delivered stone that stops short of the far hog line is removed
  // (unless it touched another stone — handled by the caller via `touched`).
  return stones.some((s) => s.moving && !s.removed);
}

// Equal-mass elastic collisions: exchange the velocity component along the
// line of centres, with a whisper of energy loss so hits settle believably.
export function resolveCollisions(stones) {
  let hits = 0;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.removed || b.removed) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
      if (dist === 0 || dist >= min) continue;
      const nx = dx / dist, ny = dy / dist, overlap = (min - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * 0.94;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = speedOf(a) > REST_SPEED;
      b.moving = speedOf(b) > REST_SPEED;
      if (b.moving && b.turn === 0) b.turn = a.turn;
      hits++;
    }
  }
  return hits;
}

// Simulate a delivery without touching the real stones: the aim preview arc.
// Returns sampled points and where the stone would come to rest.
export function previewPath(angle, weight, turn, stones) {
  const ghost = makeStone('ghost', SHEET.releaseX, SHEET.centreY);
  const sp = weightToSpeed(weight);
  ghost.vx = Math.cos(angle) * sp; ghost.vy = Math.sin(angle) * sp;
  ghost.turn = turn; ghost.moving = true;
  const copies = stones.filter((s) => !s.removed)
    .map((s) => ({ ...s, trail: [] }));
  const all = [ghost, ...copies];
  const points = [];
  for (let t = 0; t < 14; t += 1 / 60) {
    stepStones(all, 1 / 60, false, ghost);
    if (Math.round(t * 60) % 4 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (!ghost.moving) break;
  }
  return { points, rest: { x: ghost.x, y: ghost.y }, removed: ghost.removed };
}

// End scoring: only the team with the stone closest to the button scores,
// one point per stone closer than the opponent's best. Blank end = 0-0.
export function scoreEnd(stones) {
  const live = stones.filter((s) => inHouse(s))
    .sort((a, b) => distanceToTee(a) - distanceToTee(b));
  if (!live.length) return { team: null, points: 0, counting: [] };
  const winner = live[0].team;
  const counting = [];
  for (const s of live) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}

// Hammer: the team that did NOT score throws last next end; a blank end
// keeps the hammer where it was.
export function nextHammer(currentHammer, scoringTeam) {
  if (!scoringTeam) return currentHammer;
  return scoringTeam === 'ember' ? 'frost' : 'ember';
}
