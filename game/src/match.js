// match.js — match state: teams, ends, hammer, delivery order, score table.
import { SHEET, makeStone, scoreEnd, nextHammer } from './physics.js';
import { newCup, applyCupIce, advanceCup, unlockAchievement } from './tournament.js';

export const TEAMS = {
  ember: { id: 'ember', name: 'EMBER', skip: 'You', colour: '#e23b2e', dark: '#8f1d12', light: '#ffb3a3' },
  frost: { id: 'frost', name: 'FROST', skip: 'Frost AI', colour: '#2277d6', dark: '#0f3f78', light: '#a9d4ff' },
};
export const STONES_PER_END = 8;

export function newMatch(totalEnds = 4, cup = newCup(), achievements = []) {
  return {
    totalEnds, end: 1, hammer: 'ember', stones: [], thrown: { ember: 0, frost: 0 },
    score: { ember: 0, frost: 0 }, endScores: [], phase: 'title',
    turnTeam: 'frost', delivered: null, touchedStone: false,
    aimAngle: 0, weight: 46, handle: 1, charging: false, sweeping: false,
    banner: '', commentary: 'Welcome to the Pebble Palace.', bannerUntil: 0,
    aiPlan: null, aiTimer: 0, scoring: null, winner: null, paused: false,
    shotClock: 0, lastShotLabel: '',
    cup, achievements, shotCall: 'draw', tracer: null, replayUntil: 0,
    toast: '', toastUntil: 0, sweptSeconds: 0, opponentMoved: false,
    stats: { takeouts: 0, guards: 0, buttons: 0, callsMade: 0 },
  };
}

// The team without the hammer throws first; then they alternate, so the
// hammer team always delivers the final stone of the end.
export function firstThrower(match) { return match.hammer === 'ember' ? 'frost' : 'ember'; }
export function stonesLeft(match, team) { return STONES_PER_END - match.thrown[team]; }
export function endComplete(match) {
  return match.thrown.ember >= STONES_PER_END && match.thrown.frost >= STONES_PER_END;
}

export function startEnd(match) {
  applyCupIce(match.cup);   // tonight's rink: friction + curl for this rung
  match.stones = [];
  match.thrown = { ember: 0, frost: 0 };
  match.turnTeam = firstThrower(match);
  match.delivered = null;
  match.scoring = null;
  match.phase = match.turnTeam === 'ember' ? 'aim' : 'aiThink';
  match.aiTimer = 0;
  match.banner = `END ${match.end} — ${TEAMS[match.hammer].name} HAS THE HAMMER`;
  match.commentary = match.hammer === 'ember'
    ? 'You throw last this end. Guard early, draw late.'
    : 'Frost throws last. Steal the end: bury one behind a guard.';
}

export function deliverStone(match, team, angle, weight, handle, speedOfWeight) {
  const stone = makeStone(team, SHEET.releaseX, SHEET.centreY);
  const speed = speedOfWeight(weight);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.turn = handle;
  stone.moving = true;
  match.stones.push(stone);
  match.thrown[team]++;
  match.delivered = stone;
  match.touchedStone = false;
  match.phase = 'sliding';
  match.sweeping = false;
  return stone;
}

// After everything rests: hog-line rule, then hand over or score the end.
export function settleShot(match, now) {
  const d = match.delivered;
  if (d && !d.removed && !match.touchedStone && d.x < SHEET.hogFarX) {
    d.removed = true;
    match.commentary = 'Hogged! Short of the far hog line — stone removed.';
    match.banner = 'HOGGED — TOO LIGHT';
    match.bannerUntil = now + 2200;
  }
  match.delivered = null;
  match.sweeping = false;
  if (endComplete(match)) { finishEnd(match, now); return; }
  match.turnTeam = match.turnTeam === 'ember' ? 'frost' : 'ember';
  match.phase = match.turnTeam === 'ember' ? 'aim' : 'aiThink';
  match.aiTimer = 0;
  match.weight = 46;
  match.sweptSeconds = 0;
  match.opponentMoved = false;
}

export function finishEnd(match, now) {
  const result = scoreEnd(match.stones);
  match.scoring = result;
  match.endScores.push({
    ember: result.team === 'ember' ? result.points : 0,
    frost: result.team === 'frost' ? result.points : 0,
  });
  if (result.team) match.score[result.team] += result.points;
  if (result.team === 'ember' && match.hammer === 'frost') {
    const a = unlockAchievement(match, 'steal');
    if (a) { match.toast = `${a.icon} ACHIEVEMENT — ${a.label}`; match.toastUntil = now + 3600; }
  }
  match.hammer = nextHammer(match.hammer, result.team);
  match.phase = 'scoring';
  match.aiTimer = 0;
  match.banner = result.team
    ? `${TEAMS[result.team].name} SCORES ${result.points}!`
    : 'BLANK END — HAMMER STAYS';
  match.bannerUntil = now + 4200;
  match.commentary = result.team === 'ember'
    ? 'Counted with the measuring stick. Frost takes the hammer.'
    : result.team === 'frost'
      ? 'Frost counts. The hammer — and last stone — is yours next end.'
      : 'Nobody counts. Same hammer next end.';
}

export function advanceAfterScoring(match) {
  if (match.end >= match.totalEnds) {
    if (match.score.ember === match.score.frost) {
      match.totalEnds++;           // extra end, like the real game
      match.banner = 'TIED — EXTRA END!';
    } else {
      match.winner = match.score.ember > match.score.frost ? 'ember' : 'frost';
      const cupResult = advanceCup(match.cup, match.winner === 'ember');
      if (match.winner === 'ember') unlockAchievement(match, 'climber');
      match.cupResult = cupResult;
      match.phase = 'matchEnd';
      match.banner = `${TEAMS[match.winner].name} WINS THE MATCH!`;
      match.commentary = match.winner === 'ember'
        ? (cupResult.champion ? 'PEBBLE CUP CHAMPION! The Sovereign bows. Rematch?'
           : 'Cup match won — you climb the ladder. Next rink awaits!')
        : 'Frost takes it. Same rung, run it back — press R.';
      return;
    }
  }
  match.end++;
  startEnd(match);
}
