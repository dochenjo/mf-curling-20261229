// main.js — game loop and shot flow: title → aim → charge → slide → sweep →
// settle → next stone / score the end → match result. Wires physics, match,
// AI, rendering, HUD, input and audio together; owns no rules of its own.
import { SHEET, stepStones, previewPath, weightToSpeed, speedOf, distanceToTee, inHouse } from './physics.js';
import { TEAMS, newMatch, startEnd, deliverStone, settleShot, advanceAfterScoring } from './match.js';
import { planFrostShot } from './ai-opponent.js';
import { drawSheet, drawStone, drawBrushTrail, drawSweepers, drawAimPreview, drawShotTracer } from './sheet-render.js';
import { drawScoreboard, drawWeightMeter, drawBannerAndCommentary, drawTitleScreen,
         drawEndScreens, drawCupLadder, drawShotCallCard, drawTicker } from './hud.js';
import { SHOT_CALLS, callById, gradeShotCall, startTracer, recordTracerPoint, tracerPointAt } from './shot-calls.js';
import { unlockAchievement, tierFor } from './tournament.js';
import { attachInput, bindButtons, setButtonLabel } from './input.js';
import * as sound from './audio.js';
import { buildDemoScene } from './demo-scenes.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
let match = newMatch(4);
let chargeDir = 1;
let sweepButton = false;
let mouseDown = false;
let keys = null;
const demoName = location.hash.replace('#', '');
const demoMode = ['cover', 'aim', 'score', 'title'].includes(demoName);
if (demoMode) buildDemoScene(match, demoName, performance.now());

function refreshButtons() {
  setButtonLabel('btn-turn', match.handle > 0 ? 'Turn IN ⟳ (Q/E)' : 'Turn OUT ⟲ (Q/E)');
  setButtonLabel('btn-call', `Call ${callById(match.shotCall).label} (1-5)`);
  setButtonLabel('btn-ends', `Ends: ${match.totalEnds}`);
  setButtonLabel('btn-sound', sound.isMuted() ? 'Sound off (M)' : 'Sound on (M)');
  setButtonLabel('btn-pause', match.paused ? 'Resume (P)' : 'Pause (P)');
}

function startMatch() {
  const ends = match.totalEnds;
  // The Pebble Cup ladder and badges carry across matches in a sitting.
  match = newMatch(ends, match.cup, match.achievements);
  match.hammer = 'ember';
  startEnd(match);
  match.bannerUntil = performance.now() + 2600;
  refreshButtons();
}

function playerDeliver(now) {
  const call = callById(match.shotCall);
  match.lastShotLabel = call.id;
  match.tracer = startTracer('ember', call.id);
  match.sweptSeconds = 0;
  match.opponentMoved = false;
  deliverStone(match, 'ember', match.aimAngle, match.weight, match.handle, weightToSpeed);
  match.commentary = `Ember calls ${call.label} — sweep with S to bend it home!`;
  sound.playRelease();
}

function toastAchievement(id, now) {
  const a = unlockAchievement(match, id);
  if (a) { match.toast = `${a.icon} ACHIEVEMENT — ${a.label}`; match.toastUntil = now + 3600; }
}

// After the player's stone rests: grade the call, award badges.
function gradePlayerShot(now) {
  const stone = match.delivered;
  if (!stone || stone.team !== 'ember') return;
  const verdict = gradeShotCall(match.shotCall, stone, match.touchedStone, match.opponentMoved);
  if (match.tracer) {
    match.tracer.made = verdict.made;
    match.tracer.label = `${callById(match.shotCall).label} ${verdict.made ? '✓ MADE' : '✗ MISSED'}`;
  }
  if (verdict.made) match.stats.callsMade++;
  match.commentary = verdict.text;
  if (!stone.removed && distanceToTee(stone) <= SHEET.button + SHEET.stoneR) {
    match.stats.buttons++; toastAchievement('button', now);
  }
  if (match.opponentMoved && match.touchedStone) {
    match.stats.takeouts++; toastAchievement('takeout', now);
  }
  if (!stone.removed && match.shotCall === 'guard' && verdict.made) {
    match.stats.guards++; toastAchievement('guardian', now);
  }
  if (match.sweptSeconds > 1.1 && !stone.removed && inHouse(stone)) {
    toastAchievement('sweep', now);
  }
}

function aiDeliver() {
  const plan = match.aiPlan;
  match.weight = plan.weight;
  match.handle = plan.handle;
  match.aimAngle = plan.angle;
  match.tracer = startTracer('frost', plan.shotCall || 'draw');
  match.opponentMoved = false;
  deliverStone(match, 'frost', plan.angle, plan.weight, plan.handle, weightToSpeed);
  match.commentary = plan.call;
  sound.playRelease();
}

function update(dt, now) {
  if (match.paused || demoMode) return;
  if (match.phase === 'aim' && match.charging) {
    match.weight += chargeDir * dt * 52;
    if (match.weight >= 100) { match.weight = 100; chargeDir = -1; }
    if (match.weight <= 8) { match.weight = 8; chargeDir = 1; }
  }
  if (match.phase === 'aiThink') {
    if (!match.aiPlan) {
      match.aiPlan = planFrostShot(match);
      match.commentary = match.aiPlan.call;
      match.banner = 'FROST TO PLAY';
      match.bannerUntil = now + 1500;
    }
    match.aiTimer += dt;
    if (match.aiTimer > 1.25) { aiDeliver(); match.aiPlan = null; }
  }
  if (match.phase === 'sliding') {
    const humanSweep = match.delivered?.team === 'ember' &&
      (keys?.isHeld('KeyS') || sweepButton || mouseDown);
    const aiSweep = match.delivered?.team === 'frost' && speedOf(match.delivered) < 300;
    match.sweeping = Boolean(humanSweep || aiSweep);
    if (match.sweeping && match.delivered?.team === 'ember') match.sweptSeconds += dt;
    recordTracerPoint(match.tracer, match.delivered);
    // sub-step so fast takeouts never tunnel through a stone
    let anyMoving = true;
    const before = match.stones.map((s) => speedOf(s));
    for (let i = 0; i < 4 && anyMoving; i++) {
      anyMoving = stepStones(match.stones, dt / 4, match.sweeping, match.delivered);
    }
    match.stones.forEach((s, i) => {
      if (s !== match.delivered && before[i] === 0 && speedOf(s) > 30) {
        match.touchedStone = true;
        if (s.team !== match.delivered?.team) match.opponentMoved = true;
        sound.playStoneHit(Math.min(1, speedOf(s) / 420));
        if (match.delivered?.team === 'ember') match.commentary = 'CRACK! Stone on stone — that\'s the takeout!';
      }
    });
    sound.setRumble(match.delivered ? speedOf(match.delivered) / 1400 : 0);
    sound.setSweepHiss(match.sweeping);
    if (!anyMoving) {
      sound.setRumble(0); sound.setSweepHiss(false);
      const wasHogged = match.delivered && !match.delivered.removed &&
        !match.touchedStone && match.delivered.x < SHEET.hogFarX;
      recordTracerPoint(match.tracer, match.delivered);
      gradePlayerShot(now);
      settleShot(match, now);
      if (wasHogged) sound.playHog();
      if (match.phase === 'scoring') sound.playScore(match.scoring?.points || 0);
      if (match.phase === 'aim') match.bannerUntil = 0;
    }
  }
  if (match.phase === 'scoring') {
    match.aiTimer += dt;
    if (match.aiTimer > 4.4) {
      advanceAfterScoring(match);
      match.bannerUntil = now + 2600;
      if (match.phase === 'matchEnd') sound.playWin();
    }
  }
}

function render(now) {
  drawSheet(ctx, now);
  const replaying = match.tracer && now < match.replayUntil;
  drawShotTracer(ctx, match.tracer,
    replaying ? tracerPointAt(match.tracer, 1 - (match.replayUntil - now) / 2600) : null);
  for (const s of match.stones) drawBrushTrail(ctx, s);
  const counting = match.phase === 'scoring' && match.scoring ? match.scoring.counting : [];
  for (const s of match.stones) drawStone(ctx, s, counting.includes(s), now);
  if (match.phase === 'aim' && match.turnTeam === 'ember') {
    const ghost = { team: 'ember', x: SHEET.releaseX, y: SHEET.centreY, spin: 0, removed: false };
    drawAimPreview(ctx, previewPath(match.aimAngle, match.weight, match.handle, match.stones), 'ember', callById(match.shotCall).label);
    drawStone(ctx, ghost, true, now);
  }
  if (match.phase === 'sliding' && match.delivered) {
    drawSweepers(ctx, match.delivered, match.delivered.team, now, match.sweeping);
  }
  drawScoreboard(ctx, match);
  if (match.phase !== 'title' && match.phase !== 'matchEnd') {
    drawCupLadder(ctx, match);
    if (match.phase !== 'scoring') drawShotCallCard(ctx, match);
  }
  if (match.phase === 'aim' || match.phase === 'sliding') drawWeightMeter(ctx, match);
  if (match.phase !== 'title') drawBannerAndCommentary(ctx, match, now);
  if (match.phase === 'title') drawTitleScreen(ctx, match);
  drawEndScreens(ctx, match);
  drawTicker(ctx, match, demoMode ? 42000 : now);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now);
  render(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

keys = attachInput(canvas, {
  onAim(p) {
    if (match.phase !== 'aim') return;
    match.aimAngle = Math.max(-0.22, Math.min(0.22,
      Math.atan2(p.y - SHEET.centreY, Math.max(60, p.x - SHEET.releaseX))));
  },
  onPress() {
    sound.initAudio();
    mouseDown = true;
    if (match.phase === 'title' || match.phase === 'matchEnd') { startMatch(); return; }
    if (match.phase === 'aim' && !match.paused) {
      match.charging = true;
      chargeDir = 1;
      if (match.weight > 92) match.weight = 20;
    }
  },
  onRelease() {
    mouseDown = false;
    if (match.phase === 'aim' && match.charging) {
      match.charging = false;
      playerDeliver(performance.now());
    }
  },
  onKey(code, down) {
    if (!down) {
      if (code === 'Space' && match.phase === 'aim' && match.charging) {
        match.charging = false;
        playerDeliver(performance.now());
      }
      return;
    }
    sound.initAudio();
    if (code === 'Enter' && (match.phase === 'title' || match.phase === 'matchEnd')) startMatch();
    else if (code === 'Space' && match.phase === 'aim' && !match.paused) {
      match.charging = true; chargeDir = 1;
      if (match.weight > 92) match.weight = 20;
    } else if (code === 'KeyQ' || code === 'KeyE') { match.handle *= -1; refreshButtons(); }
    else if (code === 'ArrowLeft') match.aimAngle = Math.max(-0.22, match.aimAngle - 0.006);
    else if (code === 'ArrowRight') match.aimAngle = Math.min(0.22, match.aimAngle + 0.006);
    else if (code === 'ArrowUp') match.weight = Math.min(100, match.weight + 1);
    else if (code === 'ArrowDown') match.weight = Math.max(8, match.weight - 1);
    else if (code.startsWith('Digit')) {
      const call = SHOT_CALLS[Number(code.slice(5)) - 1];
      if (call && match.phase === 'aim') {
        match.shotCall = call.id;
        match.weight = call.weight;
        match.commentary = `Skip calls ${call.label} — ${call.hint.toLowerCase()}.`;
        refreshButtons();
      }
    }
    else if (code === 'KeyT' && match.tracer) match.replayUntil = performance.now() + 2600;
    else if (code === 'KeyC' && match.phase === 'title') {
      match.cup.tier = (match.cup.tier + 1) % 5;
      match.cup.champion = false;
      match.commentary = `Practice rink: ${tierFor(match.cup).round} vs ${tierFor(match.cup).skip}.`;
    }
    else if (code === 'KeyP') { match.paused = !match.paused; refreshButtons(); }
    else if (code === 'KeyM') { sound.toggleMute(); refreshButtons(); }
    else if (code === 'KeyR') startMatch();
  },
});
bindButtons({
  onToggleTurn() { match.handle *= -1; refreshButtons(); },
  onCycleCall() {
    const i = SHOT_CALLS.findIndex((c) => c.id === match.shotCall);
    const call = SHOT_CALLS[(i + 1) % SHOT_CALLS.length];
    match.shotCall = call.id;
    if (match.phase === 'aim') match.weight = call.weight;
    match.commentary = `Skip calls ${call.label} — ${call.hint.toLowerCase()}.`;
    refreshButtons();
  },
  onReplay() { if (match.tracer) match.replayUntil = performance.now() + 2600; },
  onCycleEnds() {
    const options = [2, 4, 8];
    match.totalEnds = options[(options.indexOf(match.totalEnds) + 1) % options.length] || 4;
    refreshButtons();
  },
  onToggleSound() { sound.initAudio(); sound.toggleMute(); refreshButtons(); },
  onTogglePause() { match.paused = !match.paused; refreshButtons(); },
  onRestart() { sound.initAudio(); startMatch(); },
  onPress() { sound.initAudio(); if (match.phase === 'aim') { match.charging = true; chargeDir = 1; } },
  onRelease() {
    if (match.phase === 'aim' && match.charging) { match.charging = false; playerDeliver(performance.now()); }
  },
  onSweepButton(on) { sweepButton = on; },
});
refreshButtons();
