// shot-calls.js — the skip's vocabulary: five named shot calls the player
// picks before delivering (keys 1-5), a grader that checks whether the
// stone actually did what was called, and the shot tracer that replays
// the last delivery's true path over the ice (key T).
import { SHEET, distanceToTee, inHouse } from './physics.js';

export const SHOT_CALLS = [
  { id: 'guard', key: '1', label: 'GUARD', weight: 33,
    hint: 'Park it in front of the house' },
  { id: 'draw', key: '2', label: 'DRAW', weight: 46,
    hint: 'Curl in and sit on the button' },
  { id: 'freeze', key: '3', label: 'FREEZE', weight: 43,
    hint: 'Snuggle up against their stone' },
  { id: 'takeout', key: '4', label: 'TAKEOUT', weight: 66,
    hint: 'Hit theirs out, stay counting' },
  { id: 'peel', key: '5', label: 'PEEL', weight: 88,
    hint: 'Blast the guard clean away' },
];
export function callById(id) {
  return SHOT_CALLS.find((c) => c.id === id) || SHOT_CALLS[1];
}
export function classifyWeight(weight) {
  if (weight < 38) return 'guard';
  if (weight < 55) return 'draw';
  if (weight < 78) return 'takeout';
  return 'peel';
}

// Did the delivered stone do what the skip called? `touched` says it made
// contact; `opponentMoved` says a Frost stone was shifted by the hit.
export function gradeShotCall(callId, stone, touched, opponentMoved) {
  const call = callById(callId);
  if (!stone || stone.removed) {
    return { made: false, text: `${call.label} called — stone lost. The ice wins this one.` };
  }
  const dist = distanceToTee(stone);
  switch (callId) {
    case 'guard': {
      const made = stone.x > SHEET.hogFarX && stone.x < SHEET.teeX - SHEET.ring12 &&
        Math.abs(stone.y - SHEET.centreY) < 90;
      return { made, text: made ? 'GUARD made — a red wall in front of the house.'
        : 'GUARD called — it drifted off the centre line.' };
    }
    case 'draw': {
      const made = inHouse(stone) && dist <= SHEET.ring8;
      return { made, text: dist <= SHEET.button + SHEET.stoneR
        ? 'DRAW made — ON THE BUTTON! The crowd is on its feet.'
        : made ? 'DRAW made — counting in the house.'
        : 'DRAW called — weight or line was a touch off.' };
    }
    case 'freeze': {
      const made = inHouse(stone) && dist <= SHEET.ring12;
      return { made, text: made ? 'FREEZE made — frozen to their stone, no easy hit.'
        : 'FREEZE called — it slid past the freeze point.' };
    }
    case 'takeout': {
      const made = touched && opponentMoved;
      return { made, text: made ? 'TAKEOUT made — CRACK! Their stone is gone.'
        : 'TAKEOUT called — the hit did not move them.' };
    }
    case 'peel': {
      const made = touched && opponentMoved;
      return { made, text: made ? 'PEEL made — guard blasted clean off the sheet.'
        : 'PEEL called — the guard survives.' };
    }
    default:
      return { made: false, text: '' };
  }
}

// --- Shot tracer: the recorded true path of the last delivery. ----------
export function startTracer(team, callId) {
  return { team, call: callId, points: [], made: null, label: '' };
}
export function recordTracerPoint(tracer, stone) {
  if (!tracer || !stone) return;
  const last = tracer.points[tracer.points.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 7) {
    tracer.points.push({ x: stone.x, y: stone.y });
  }
}
// Where the replay ghost sits at fraction t (0..1) of the recorded path.
export function tracerPointAt(tracer, t) {
  if (!tracer || tracer.points.length < 2) return null;
  const f = Math.max(0, Math.min(1, t)) * (tracer.points.length - 1);
  const i = Math.floor(f);
  const a = tracer.points[i];
  const b = tracer.points[Math.min(i + 1, tracer.points.length - 1)];
  return { x: a.x + (b.x - a.x) * (f - i), y: a.y + (b.y - a.y) * (f - i) };
}

// One-line rink-side commentary for the ticker under the sheet.
export function tickerLine(match, tier) {
  const bits = [
    `PEBBLE CUP · ${tier.round}`,
    `FROST SKIP ${tier.skip.toUpperCase()} — ${tier.title}`,
    `ICE ${tier.iceName}`,
    match.hammer === 'ember' ? 'EMBER HOLDS THE HAMMER' : 'FROST HOLDS THE HAMMER',
    `END ${match.end} OF ${match.totalEnds} · EMBER ${match.score.ember} — ${match.score.frost} FROST`,
    'KEYS 1-5 CALL THE SHOT · T REPLAYS THE TRACER · C CHANGES RINK',
  ];
  return bits.join('   ✦   ');
}
