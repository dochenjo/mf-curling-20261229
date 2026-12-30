// hud.js — the scoreboard in the sport's own spirit: big END / HAMMER / score,
// per-end table, stones-remaining pips, weight meter with labelled zones,
// shot banner, commentary, title and how-to-play panels. Text is sized to
// stay readable when the cover screenshot is shrunk.
import { TEAMS, STONES_PER_END, stonesLeft } from './match.js';
import { roundRect } from './sheet-render.js';

export function drawScoreboard(ctx, match) {
  ctx.fillStyle = '#0d2138'; ctx.fillRect(0, 0, 1280, 140);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, 136, 1280, 4);
  // Team blocks with score and hammer badge
  drawTeamBlock(ctx, match, 'ember', 24);
  drawTeamBlock(ctx, match, 'frost', 952);
  // Centre: END + match score + per-end table
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(`END ${match.end} / ${match.totalEnds}`, 640, 52);
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`${match.score.ember}  —  ${match.score.frost}`, 640, 92);
  drawEndTable(ctx, match);
}

function drawTeamBlock(ctx, match, teamId, x) {
  const team = TEAMS[teamId];
  const hasHammer = match.hammer === teamId;
  const throwing = match.turnTeam === teamId && match.phase !== 'title';
  ctx.fillStyle = throwing ? '#1f4a73' : '#132c47';
  roundRect(ctx, x, 12, 304, 116, 14); ctx.fill();
  ctx.strokeStyle = team.colour; ctx.lineWidth = throwing ? 5 : 3; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = team.light; ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(team.name, x + 18, 58);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 52px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(String(match.score[teamId]), x + 286, 62);
  // stones remaining pips
  const left = stonesLeft(match, teamId);
  for (let i = 0; i < STONES_PER_END; i++) {
    ctx.fillStyle = i < left ? team.colour : 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(x + 28 + i * 27, 92, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.textAlign = 'left'; ctx.font = '800 17px system-ui, sans-serif'; ctx.fillStyle = '#b9d4ee';
  ctx.fillText(`${left} stone${left===1?'':'s'} left`, x + 18, 120);
  if (hasHammer) {
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, x + 150, 100, 140, 24, 8); ctx.fill();
    ctx.fillStyle = '#3a2703'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🔨 HAMMER', x + 220, 118);
  }
}

function drawEndTable(ctx, match) {
  const cols = Math.max(match.totalEnds, match.endScores.length);
  const w = Math.min(46, 380 / (cols + 1));
  const x0 = 640 - (w * (cols + 1)) / 2, y = 102;
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#b9d4ee'; ctx.fillText('END', x0 + w / 2, y + 14);
  for (let i = 0; i < cols; i++) {
    ctx.fillStyle = i + 1 === match.end ? '#ffd166' : '#b9d4ee';
    ctx.fillText(String(i + 1), x0 + w * (i + 1) + w / 2, y + 14);
    const s = match.endScores[i];
    ctx.fillStyle = '#ffffff';
    ctx.fillText(s ? `${s.ember}:${s.frost}` : '·', x0 + w * (i + 1) + w / 2, y + 31);
  }
}

// Weight meter along the bottom of the sheet with named weight zones.
export function drawWeightMeter(ctx, match) {
  const x = 250, y = 692, w = 560, h = 30;
  const zones = [
    [0, 30, '#5b8db8', 'GUARD'], [30, 55, '#2e9e5b', 'DRAW'],
    [55, 78, '#e8a13a', 'HIT / TAKEOUT'], [78, 100, '#e23b2e', 'PEEL!'],
  ];
  ctx.save();
  ctx.fillStyle = 'rgba(13,33,56,.88)';
  roundRect(ctx, x - 150, y - 12, w + 310, h + 44, 12); ctx.fill();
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
  // handle / turn indicator
  ctx.fillStyle = '#ffffff'; ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(match.handle > 0 ? 'HANDLE: IN ⟳ curls ↓' : 'HANDLE: OUT ⟲ curls ↑', x, y + h + 26);
  ctx.restore();
}

export function drawBannerAndCommentary(ctx, match, now) {
  if (match.banner && now < match.bannerUntil) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 46px system-ui, sans-serif';
    const w = ctx.measureText(match.banner).width + 64;
    ctx.fillStyle = 'rgba(13,33,56,.92)';
    roundRect(ctx, 640 - w / 2, 208, w, 68, 16); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(match.banner, 640, 256);
    ctx.restore();
  }
  // commentary strip over the near end of the sheet
  ctx.save();
  ctx.fillStyle = 'rgba(13,33,56,.85)';
  roundRect(ctx, 34, 150, 560, 40, 10); ctx.fill();
  ctx.fillStyle = '#eaf4ff'; ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(match.commentary, 50, 177, 530);
  ctx.restore();
}

export function drawTitleScreen(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,22,40,.72)'; ctx.fillRect(0, 140, 1280, 660);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText('HAMMER TIME!', 640, 268);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('EMBER 🔴 vs FROST 🔵 — CURLING AT THE PEBBLE PALACE', 640, 322);
  ctx.font = '800 27px system-ui, sans-serif'; ctx.fillStyle = '#a9d4ff';
  ctx.fillText('8 STONES PER END • REAL CURL PHYSICS • SWEEP TO BEND THE LINE', 640, 366);
  ctx.fillStyle = 'rgba(13,33,56,.95)';
  roundRect(ctx, 290, 396, 700, 238, 18); ctx.fill();
  ctx.strokeStyle = '#3d6ea5'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#eaf4ff'; ctx.font = '700 24px system-ui, sans-serif'; ctx.textAlign = 'left';
  const lines = [
    '🎯  Mouse aims — the dotted arc shows the curl.',
    '💪  Hold mouse / SPACE to charge WEIGHT, release to slide.',
    '🧹  Hold S while sliding: sweeping runs farther, straighter.',
    '🔨  Hammer throws last. Closest stone scores the end.',
    '🏆  Most points after the final end wins. Tied? Extra end!',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 330, 444 + i * 40));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText(`▶ CLICK OR PRESS ENTER — ${match.totalEnds} ENDS`, 640, 692);
  ctx.restore();
}

export function drawEndScreens(ctx, match) {
  ctx.save(); ctx.textAlign = 'center';
  if (match.phase === 'scoring' && match.scoring) {
    const s = match.scoring;
    ctx.font = '900 40px system-ui, sans-serif';
    const text = s.team
      ? `MEASURING… ${TEAMS[s.team].name} COUNTS ${s.points} (gold rings)`
      : 'MEASURING… BLANK END, NOBODY COUNTS';
    const w = ctx.measureText(text).width + 56;
    ctx.fillStyle = 'rgba(13,33,56,.94)';
    roundRect(ctx, 640 - w / 2, 668, w, 60, 14); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillText(text, 640, 710);
  }
  if (match.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(8,22,40,.66)'; ctx.fillRect(0, 140, 1280, 660);
    ctx.fillStyle = '#ffd166'; ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillText(match.winner === 'ember' ? '🏆 EMBER WINS!' : 'FROST WINS', 640, 380);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(`FINAL  ${match.score.ember} — ${match.score.frost}`, 640, 452);
    ctx.font = '800 30px system-ui, sans-serif'; ctx.fillStyle = '#a9d4ff';
    ctx.fillText('Press R or click for a rematch', 640, 516);
  }
  if (match.paused) {
    ctx.fillStyle = 'rgba(8,22,40,.6)'; ctx.fillRect(0, 140, 1280, 660);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 72px system-ui, sans-serif';
    ctx.fillText('⏸ PAUSED', 640, 470);
  }
  ctx.restore();
}
