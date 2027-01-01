// hud.js — scoreboard, Pebble Cup ladder, shot-call card, weight meter,
// banner, commentary, achievement toast, ticker, title and end screens.
// Layout rule: nothing overlaps — commentary sits in its own strip under
// the scoreboard, the banner below it, panels on the quiet left of the
// sheet, and every label stays readable when the cover is shrunk.
import { TEAMS, STONES_PER_END, stonesLeft } from './match.js';
import { CUP_TIERS, ACHIEVEMENTS, tierFor, achievementCount } from './tournament.js';
import { SHOT_CALLS, callById, tickerLine } from './shot-calls.js';
import { roundRect } from './sheet-render.js';

export function drawScoreboard(ctx, match) {
  const tier = tierFor(match.cup);
  ctx.fillStyle = '#0d2138'; ctx.fillRect(0, 0, 1280, 140);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, 136, 1280, 4);
  drawTeamBlock(ctx, match, 'ember', 24, 'YOU, THE SKIP');
  drawTeamBlock(ctx, match, 'frost', 952, `${tier.skip.toUpperCase()} · ${tier.title}`);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillText(`END ${match.end} / ${match.totalEnds}`, 640, 46);
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`${match.score.ember}  —  ${match.score.frost}`, 640, 82);
  ctx.font = '900 17px system-ui, sans-serif'; ctx.fillStyle = '#a9d4ff';
  ctx.fillText(`🏆 PEBBLE CUP · ${tier.round} · ICE ${tier.iceName}`, 640, 108);
  drawEndTable(ctx, match);
}

function drawTeamBlock(ctx, match, teamId, x, sub) {
  const team = TEAMS[teamId];
  const hasHammer = match.hammer === teamId;
  const throwing = match.turnTeam === teamId && match.phase !== 'title';
  ctx.fillStyle = throwing ? '#1f4a73' : '#132c47';
  roundRect(ctx, x, 10, 304, 118, 14); ctx.fill();
  ctx.strokeStyle = team.colour; ctx.lineWidth = throwing ? 5 : 3; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = team.light; ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(team.name, x + 16, 50);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 52px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(String(match.score[teamId]), x + 288, 56);
  ctx.textAlign = 'left'; ctx.font = '800 14px system-ui, sans-serif'; ctx.fillStyle = '#b9d4ee';
  ctx.fillText(sub, x + 16, 72, 210);
  const left = stonesLeft(match, teamId);
  for (let i = 0; i < STONES_PER_END; i++) {
    ctx.fillStyle = i < left ? team.colour : 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(x + 26 + i * 26, 94, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.font = '800 16px system-ui, sans-serif'; ctx.fillStyle = '#b9d4ee';
  ctx.fillText(`${left} stone${left === 1 ? '' : 's'} left`, x + 16, 121);
  if (hasHammer) {
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, x + 152, 102, 138, 24, 8); ctx.fill();
    ctx.fillStyle = '#3a2703'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🔨 HAMMER', x + 221, 120);
  }
}

function drawEndTable(ctx, match) {
  const cols = Math.max(match.totalEnds, match.endScores.length);
  const parts = [];
  for (let i = 0; i < cols; i++) {
    const s = match.endScores[i];
    parts.push(`${i + 1}:${s ? `${s.ember}-${s.frost}` : '·'}`);
  }
  ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf4ff';
  ctx.fillText(`ENDS  ${parts.join('   ')}`, 640, 130);
}

// Left panel: the five-rink Pebble Cup ladder with tonight's rung lit,
// plus the six achievement badges (earned ones in gold).
export function drawCupLadder(ctx, match) {
  const x = 34, y = 256, w = 252;
  ctx.save();
  ctx.fillStyle = 'rgba(13,33,56,.92)';
  roundRect(ctx, x, y, w, 162, 14); ctx.fill();
  ctx.strokeStyle = '#3d6ea5'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText('🏆 PEBBLE CUP LADDER', x + 14, y + 26);
  CUP_TIERS.forEach((tier, i) => {
    const rowY = y + 48 + i * 20;
    const current = i === match.cup.tier && !match.cup.champion;
    const beaten = i < match.cup.tier || match.cup.champion;
    if (current) {
      ctx.fillStyle = 'rgba(255,209,102,.22)';
      roundRect(ctx, x + 8, rowY - 17, w - 16, 23, 7); ctx.fill();
    }
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillStyle = beaten ? '#7ee2a0' : current ? '#ffd166' : '#8fb6d9';
    ctx.fillText(beaten ? '✓' : current ? '▶' : '·', x + 14, rowY);
    ctx.fillText(tier.round.replace("CHAMPION'S RINK", 'CHAMPION'), x + 36, rowY);
    ctx.textAlign = 'right'; ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(tier.skip.split(' ').slice(-1)[0].toUpperCase(), x + w - 14, rowY);
    ctx.textAlign = 'left';
  });
  const ay = y + 48 + CUP_TIERS.length * 20 + 10;
  ctx.fillStyle = '#b9d4ee'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(`BADGES ${achievementCount(match)}/${ACHIEVEMENTS.length}`, x + 14, ay);
  ACHIEVEMENTS.forEach((a, i) => {
    const earned = (match.achievements || []).includes(a.id);
    ctx.fillStyle = earned ? '#ffd166' : 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.arc(x + 128 + i * 21, ay - 5, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = earned ? '#3a2703' : '#8fb6d9';
    ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(a.icon, x + 128 + i * 21, ay - 1);
    ctx.textAlign = 'left';
  });
  ctx.restore();
}

// Bottom-left card: the five shot calls, tonight's call lit.
export function drawShotCallCard(ctx, match) {
  const x = 34, y = 560, w = 252;
  const active = callById(match.shotCall);
  ctx.save();
  ctx.fillStyle = 'rgba(13,33,56,.92)';
  roundRect(ctx, x, y, w, 150, 14); ctx.fill();
  ctx.strokeStyle = '#e23b2e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText('📣 SHOT CALL', x + 14, y + 28);
  SHOT_CALLS.forEach((call, i) => {
    const cx = x + 14 + i * 47;
    const on = call.id === active.id;
    ctx.fillStyle = on ? '#ffd166' : 'rgba(255,255,255,.14)';
    roundRect(ctx, cx, y + 40, 43, 30, 8); ctx.fill();
    ctx.fillStyle = on ? '#3a2703' : '#b9d4ee';
    ctx.textAlign = 'center'; ctx.font = '900 10px system-ui, sans-serif';
    ctx.fillText(call.label, cx + 21, y + 59, 41);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#ffd166'; ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(`${active.key} · ${active.label}`, x + 14, y + 96);
  ctx.fillStyle = '#eaf4ff'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(active.hint, x + 14, y + 118, w - 28);
  ctx.fillStyle = '#8fb6d9'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(match.tracer ? 'T = replay last shot tracer' : 'Keys 1-5 call it, then deliver', x + 14, y + 139);
  ctx.restore();
}

// Weight meter, shifted right of the shot-call card.
export function drawWeightMeter(ctx, match) {
  const x = 440, y = 674, w = 500, h = 30;
  const zones = [
    [0, 38, '#5b8db8', 'GUARD'], [38, 55, '#2e9e5b', 'DRAW'],
    [55, 78, '#e8a13a', 'HIT / TAKEOUT'], [78, 100, '#e23b2e', 'PEEL!'],
  ];
  ctx.save();
  ctx.fillStyle = 'rgba(13,33,56,.90)';
  roundRect(ctx, x - 150, y - 12, w + 300, h + 46, 12); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 22px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('WEIGHT', x - 14, y + 23);
  for (const [from, to, colour, label] of zones) {
    ctx.fillStyle = colour;
    ctx.fillRect(x + (from / 100) * w, y, ((to - from) / 100) * w, h);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + ((from + to) / 200) * w, y + 20);
  }
  const needleX = x + (match.weight / 100) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, y - 8); ctx.lineTo(needleX - 9, y - 22); ctx.lineTo(needleX + 9, y - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2.5, y - 6, 5, h + 10);
  ctx.font = '900 24px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166';
  ctx.fillText(String(Math.round(match.weight)), x + w + 16, y + 24);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText(match.handle > 0 ? 'HANDLE: IN ⟳ curls ↓' : 'HANDLE: OUT ⟲ curls ↑', x, y + h + 27);
  ctx.fillStyle = '#a9d4ff'; ctx.textAlign = 'right';
  ctx.fillText(`CALL: ${callById(match.shotCall).label}`, x + w, y + h + 27);
  ctx.restore();
}

export function drawBannerAndCommentary(ctx, match, now) {
  ctx.save();
  ctx.fillStyle = 'rgba(13,33,56,.88)';
  roundRect(ctx, 300, 148, 680, 38, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#eaf4ff'; ctx.font = '700 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(match.commentary, 640, 173, 656);
  ctx.restore();
  if (match.banner && now < match.bannerUntil) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 40px system-ui, sans-serif';
    const w = Math.min(900, ctx.measureText(match.banner).width + 60);
    ctx.fillStyle = 'rgba(13,33,56,.94)';
    roundRect(ctx, 640 - w / 2, 196, w, 60, 16); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(match.banner, 640, 238, w - 36);
    ctx.restore();
  }
  if (match.toast && now < match.toastUntil) {
    ctx.save();
    ctx.textAlign = 'center'; ctx.font = '900 24px system-ui, sans-serif';
    const w = ctx.measureText(match.toast).width + 52;
    ctx.fillStyle = 'rgba(58,39,3,.95)';
    roundRect(ctx, 640 - w / 2, 616, w, 46, 23); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillText(match.toast, 640, 647);
    ctx.restore();
  }
}

// Scrolling rink-side ticker along the bottom boards.
export function drawTicker(ctx, match, now) {
  const text = tickerLine(match, tierFor(match.cup));
  ctx.save();
  ctx.fillStyle = 'rgba(13,33,56,.92)';
  ctx.fillRect(0, 772, 1280, 28);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  const w = ctx.measureText(text).width;
  const offset = -((now / 28) % (w + 160));
  ctx.fillText(text, offset, 792);
  ctx.fillText(text, offset + w + 160, 792);
  ctx.restore();
}

export function drawTitleScreen(ctx, match) {
  const tier = tierFor(match.cup);
  ctx.save();
  ctx.fillStyle = 'rgba(8,22,40,.74)'; ctx.fillRect(0, 140, 1280, 632);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 88px system-ui, sans-serif';
  ctx.fillText('HAMMER TIME!', 640, 252);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillText('🏆 THE PEBBLE CUP — EMBER 🔴 vs FROST 🔵', 640, 300);
  ctx.font = '800 25px system-ui, sans-serif'; ctx.fillStyle = '#a9d4ff';
  ctx.fillText('5 AI SKIPS · 5 SHOT CALLS · 5 ICE CONDITIONS · SWEEP TO BEND THE LINE', 640, 340);
  CUP_TIERS.forEach((t, i) => {
    const x = 150 + i * 202;
    const current = i === match.cup.tier && !match.cup.champion;
    const beaten = i < match.cup.tier || match.cup.champion;
    ctx.fillStyle = current ? 'rgba(255,209,102,.95)' : 'rgba(13,33,56,.95)';
    roundRect(ctx, x, 368, 188, 108, 14); ctx.fill();
    ctx.strokeStyle = beaten ? '#7ee2a0' : '#3d6ea5'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = current ? '#3a2703' : '#ffd166';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText(beaten ? `✓ ${t.round}` : t.round, x + 94, 396, 176);
    ctx.fillStyle = current ? '#3a2703' : '#ffffff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText(t.skip, x + 94, 424, 176);
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillStyle = current ? '#5a3d05' : '#a9d4ff';
    ctx.fillText(t.title, x + 94, 446, 176);
    ctx.fillText(`ICE ${t.iceName}`, x + 94, 466, 176);
  });
  ctx.fillStyle = 'rgba(13,33,56,.95)';
  roundRect(ctx, 240, 496, 800, 128, 18); ctx.fill();
  ctx.strokeStyle = '#3d6ea5'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#eaf4ff'; ctx.font = '700 23px system-ui, sans-serif'; ctx.textAlign = 'left';
  const lines = [
    '🎯  Mouse aims — the dotted arc curls on tonight\'s ice.',
    '📣  Keys 1-5 call GUARD / DRAW / FREEZE / TAKEOUT / PEEL.',
    '🧹  Hold mouse to charge WEIGHT, release, hold S to sweep it home.',
    `🔨  Tonight: ${tier.round} vs ${tier.skip}. Hammer throws last.`,
  ];
  lines.forEach((l, i) => ctx.fillText(l, 282, 534 + i * 32));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`▶ CLICK OR PRESS ENTER — ${match.totalEnds} ENDS`, 640, 676);
  ctx.restore();
}

export function drawEndScreens(ctx, match) {
  ctx.save(); ctx.textAlign = 'center';
  if (match.phase === 'scoring' && match.scoring) {
    const s = match.scoring;
    ctx.font = '900 38px system-ui, sans-serif';
    const text = s.team
      ? `MEASURING… ${TEAMS[s.team].name} COUNTS ${s.points} (gold rings)`
      : 'MEASURING… BLANK END, NOBODY COUNTS';
    const w = ctx.measureText(text).width + 56;
    ctx.fillStyle = 'rgba(13,33,56,.94)';
    roundRect(ctx, 640 - w / 2, 664, w, 58, 14); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillText(text, 640, 704);
  }
  if (match.phase === 'matchEnd') {
    const tier = tierFor(match.cup);
    ctx.fillStyle = 'rgba(8,22,40,.68)'; ctx.fillRect(0, 140, 1280, 632);
    ctx.fillStyle = '#ffd166'; ctx.font = '900 80px system-ui, sans-serif';
    ctx.fillText(match.winner === 'ember'
      ? (match.cup.champion ? '♛ CUP CHAMPION!' : '🏆 EMBER WINS!')
      : 'FROST WINS', 640, 356);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(`FINAL  ${match.score.ember} — ${match.score.frost}`, 640, 424);
    ctx.font = '800 29px system-ui, sans-serif'; ctx.fillStyle = '#a9d4ff';
    ctx.fillText(match.winner === 'ember' && !match.cup.champion
      ? `You climb to ${tier.round} — ${tier.skip} awaits. Press R.`
      : match.winner === 'ember'
        ? 'The Pebble Cup is yours. Press R to defend it.'
        : `Same rung: ${tier.round} vs ${tier.skip}. Press R.`, 640, 486);
    ctx.font = '800 22px system-ui, sans-serif'; ctx.fillStyle = '#ffd166';
    ctx.fillText(`BADGES ${achievementCount(match)}/${ACHIEVEMENTS.length} · CALLS MADE ${match.stats.callsMade} · TAKEOUTS ${match.stats.takeouts}`, 640, 532);
  }
  if (match.paused) {
    ctx.fillStyle = 'rgba(8,22,40,.6)'; ctx.fillRect(0, 140, 1280, 632);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 72px system-ui, sans-serif';
    ctx.fillText('⏸ PAUSED', 640, 470);
  }
  ctx.restore();
}
