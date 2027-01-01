// tournament.js — the Pebble Cup: a five-rink ladder of named Frost skips.
// Winning a match climbs one rung; each rung's skip throws with less human
// error and the ice itself changes (friction and curl multipliers that the
// physics and the aim preview both obey). Achievements live here too.
import { setIceCondition } from './physics.js';

export const CUP_TIERS = [
  { round: 'CLUB NIGHT', skip: 'Rue Larkin', title: 'THE ROOKIE',
    errorScale: 1.7, iceName: 'PEBBLED · SLOW', friction: 1.12, curl: 0.85 },
  { round: 'QUARTER-FINAL', skip: 'Cole Brann', title: 'CLUB CAPTAIN',
    errorScale: 1.25, iceName: 'KEEN · FAST', friction: 0.92, curl: 1.0 },
  { round: 'SEMI-FINAL', skip: 'Ines Varga', title: 'THE ICE READER',
    errorScale: 0.9, iceName: 'CURLY · LATE BEND', friction: 1.0, curl: 1.35 },
  { round: 'THE FINAL', skip: 'Mara Quill', title: 'HAMMER QUEEN',
    errorScale: 0.62, iceName: 'GLASSY · QUICK', friction: 0.85, curl: 1.15 },
  { round: "CHAMPION'S RINK", skip: 'The Frost Sovereign', title: 'LEGEND',
    errorScale: 0.42, iceName: 'CHAMPIONSHIP · WILD CURL', friction: 0.9, curl: 1.45 },
];

export function newCup() { return { tier: 0, wins: 0, champion: false }; }
export function tierFor(cup) { return CUP_TIERS[Math.min(cup.tier, CUP_TIERS.length - 1)]; }

// Push the current rung's ice into the physics engine.
export function applyCupIce(cup) {
  const tier = tierFor(cup);
  setIceCondition(tier.friction, tier.curl);
  return tier;
}

// A match win climbs the ladder (and crowns a champion at the top);
// a loss keeps the rung, so the same skip waits for the rematch.
export function advanceCup(cup, won) {
  if (!won) return { climbed: false, champion: cup.champion };
  cup.wins++;
  if (cup.tier >= CUP_TIERS.length - 1) {
    cup.champion = true;
    return { climbed: false, champion: true };
  }
  cup.tier++;
  return { climbed: true, champion: false };
}

export const ACHIEVEMENTS = [
  { id: 'button', icon: '◎', label: 'BUTTON!', how: 'Rest a stone on the button' },
  { id: 'takeout', icon: '✦', label: 'TAKEOUT ARTIST', how: 'Hit a Frost stone out' },
  { id: 'guardian', icon: '⛨', label: 'GUARDIAN', how: 'Park a centre guard' },
  { id: 'sweep', icon: '≋', label: 'SWEEP MASTER', how: 'Sweep one stone home' },
  { id: 'steal', icon: '♟', label: 'STEAL!', how: 'Score without the hammer' },
  { id: 'climber', icon: '♛', label: 'CUP CLIMBER', how: 'Win a Pebble Cup match' },
];

// Unlock once; returns the achievement when it is newly earned so the
// caller can toast it, otherwise null.
export function unlockAchievement(match, id) {
  if (!match.achievements) match.achievements = [];
  if (match.achievements.includes(id)) return null;
  match.achievements.push(id);
  return ACHIEVEMENTS.find((a) => a.id === id) || null;
}
export function achievementCount(match) {
  return (match.achievements || []).length;
}
