// sheet-render.js — drawing the rink from above: pebbled ice, house rings,
// lines, hacks, stones with handles, brush trails and the two sweepers.
import { SHEET } from './physics.js';
import { TEAMS } from './match.js';

// Deterministic pebble speckle so the ice looks the same every frame.
const pebbles = [];
{
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 2600; i++) {
    pebbles.push({ x: SHEET.left + rand() * (SHEET.right - SHEET.left),
                   y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
                   r: 0.8 + rand() * 1.9, a: 0.05 + rand() * 0.13 });
  }
}

export function drawSheet(ctx, now) {
  // Boards and surround
  ctx.fillStyle = '#10263f'; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#1d4e79';
  roundRect(ctx, SHEET.left - 18, SHEET.top - 18, SHEET.right - SHEET.left + 36, SHEET.bottom - SHEET.top + 36, 26);
  ctx.fill();
  // Ice
  const ice = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  ice.addColorStop(0, '#e8f4fc'); ice.addColorStop(0.5, '#d7ecfa'); ice.addColorStop(1, '#c4e2f5');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 16);
  ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 16);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  for (const p of pebbles) {
    ctx.globalAlpha = p.a;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHouse(ctx);
  drawLines(ctx);
  ctx.restore();
}

function drawHouse(ctx) {
  const rings = [
    [SHEET.ring12, '#2277d6'], [SHEET.ring8, '#f4faff'],
    [SHEET.ring4, '#e23b2e'], [SHEET.button, '#f4faff'],
  ];
  for (const [r, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(SHEET.teeX, SHEET.teeY, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(16,38,63,.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#10263f';
  ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('12 ft', SHEET.teeX, SHEET.teeY - SHEET.ring12 + 24);
  ctx.fillText('8 ft', SHEET.teeX, SHEET.teeY - SHEET.ring8 + 24);
  ctx.fillText('4 ft', SHEET.teeX, SHEET.teeY - SHEET.ring4 + 22);
}

function drawLines(ctx) {
  ctx.strokeStyle = 'rgba(226,59,46,.75)'; ctx.lineWidth = 4;
  line(ctx, SHEET.hogFarX, SHEET.top, SHEET.hogFarX, SHEET.bottom);
  line(ctx, SHEET.hogNearX, SHEET.top, SHEET.hogNearX, SHEET.bottom);
  ctx.strokeStyle = 'rgba(34,119,214,.65)'; ctx.lineWidth = 3;
  line(ctx, SHEET.left, SHEET.centreY, SHEET.right, SHEET.centreY);          // centre line
  line(ctx, SHEET.teeX, SHEET.top, SHEET.teeX, SHEET.bottom);                // tee line
  line(ctx, SHEET.backX, SHEET.top, SHEET.backX, SHEET.bottom);              // back line
  // Line labels live along the bottom boards, clear of the commentary
  // strip and banner at the top of the sheet.
  ctx.font = '900 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#b02a1e';
  ctx.fillText('FAR HOG LINE', SHEET.hogFarX, SHEET.bottom - 12);
  ctx.fillStyle = '#0f3f78';
  ctx.textAlign = 'right'; ctx.fillText('BACK LINE', SHEET.right - 6, SHEET.bottom - 12);
  ctx.textAlign = 'center';
  ctx.fillText('TEE LINE', SHEET.teeX, SHEET.bottom - 12);
  ctx.font = '800 15px system-ui, sans-serif'; ctx.fillStyle = 'rgba(16,38,63,.60)';
  ctx.fillText('GUARD ZONE →', 560, SHEET.bottom - 12);
  // Hacks (starting blocks)
  for (const dy of [-26, 26]) {
    ctx.fillStyle = '#37474f';
    roundRect(ctx, SHEET.hackX - 26, SHEET.centreY + dy - 9, 44, 18, 5); ctx.fill();
    ctx.fillStyle = '#eceff1'; ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillText('HACK', SHEET.hackX - 4, SHEET.centreY + dy + 5);
  }
}

export function drawBrushTrail(ctx, stone) {
  if (stone.trail.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(120,200,255,.85)';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = pass === 0 ? 30 : 15;
    ctx.globalAlpha = pass === 0 ? 0.35 : 0.55;
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const p of stone.trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStone(ctx, stone, highlight = false, now = 0) {
  if (stone.removed) return;
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  if (highlight) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
    ctx.setLineDash([9, 7]); ctx.lineDashOffset = -now / 40;
    ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR + 9, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // shadow + granite body
  ctx.fillStyle = 'rgba(16,38,63,.30)';
  ctx.beginPath(); ctx.ellipse(3, 5, SHEET.stoneR, SHEET.stoneR * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, SHEET.stoneR);
  body.addColorStop(0, '#fdfefe'); body.addColorStop(0.55, '#c9d6e2'); body.addColorStop(1, '#7e93a8');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#54687c'; ctx.lineWidth = 2; ctx.stroke();
  // running band + coloured top + handle (rotates with the stone's turn)
  ctx.strokeStyle = 'rgba(84,104,124,.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR - 4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = team.colour;
  ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(stone.spin || 0);
  ctx.strokeStyle = team.dark; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(10, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Two sweepers skating beside the delivered stone, brushes scrubbing the ice.
export function drawSweepers(ctx, stone, teamId, now, active) {
  if (!stone || stone.removed) return;
  const team = TEAMS[teamId];
  const sp = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / sp, uy = stone.vy / sp;
  for (const side of [-1, 1]) {
    const bx = stone.x + ux * 34 - uy * side * 30;
    const by = stone.y + uy * 34 + ux * side * 30;
    const scrub = active ? Math.sin(now / 55 + side * 2) * 13 : 0;
    // brush head on the ice, just ahead of the stone
    const hx = stone.x + ux * 30 - uy * (side * 12 + scrub * 0.4);
    const hy = stone.y + uy * 30 + ux * (side * 12 + scrub * 0.4);
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = active ? '#ffd166' : '#b0bec5';
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(Math.atan2(uy, ux));
    roundRect(ctx, -7, -21, 14, 42, 5); ctx.fill(); ctx.restore();
    // skater: team jacket, head, legs in stride
    ctx.fillStyle = team.colour;
    ctx.beginPath(); ctx.arc(bx, by, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffe0bd';
    ctx.beginPath(); ctx.arc(bx, by - 3, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = team.dark;
    ctx.beginPath(); ctx.arc(bx, by - 5, 6.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#263238'; ctx.lineWidth = 4;
    const stride = Math.sin(now / 130 + side * 3) * 9;
    ctx.beginPath();
    ctx.moveTo(bx, by + 9); ctx.lineTo(bx - ux * 14 - uy * stride, by + 9 - uy * 14 + ux * stride);
    ctx.moveTo(bx, by + 9); ctx.lineTo(bx - ux * 14 + uy * stride, by + 9 - uy * 14 - ux * stride);
    ctx.stroke();
  }
  if (active) {
    ctx.fillStyle = '#b02a1e'; ctx.font = '900 26px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SWEEP! SWEEP!', stone.x, stone.y - 58);
  }
}

// Dotted predicted curl arc + ghost stone at the resting spot.
export function drawAimPreview(ctx, preview, teamId, callLabel = '') {
  const team = TEAMS[teamId];
  ctx.save();
  ctx.fillStyle = team.colour;
  preview.points.forEach((p, i) => {
    ctx.globalAlpha = 0.25 + 0.65 * (i / Math.max(1, preview.points.length));
    ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = team.dark; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(preview.rest.x, preview.rest.y, SHEET.stoneR, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  const label = preview.removed ? 'OUT!' : `${callLabel ? callLabel + ' · ' : ''}RESTS HERE`;
  const lw = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  roundRect(ctx, preview.rest.x - lw / 2, preview.rest.y - SHEET.stoneR - 34, lw, 24, 12); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.fillText(label, preview.rest.x, preview.rest.y - SHEET.stoneR - 17);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// The shot tracer: last delivery's true recorded path, drawn as a glowing
// ribbon; during replay a ghost stone rides it from hack to rest.
export function drawShotTracer(ctx, tracer, replayPoint = null) {
  if (!tracer || tracer.points.length < 2) return;
  const team = TEAMS[tracer.team] || TEAMS.ember;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [width, alpha] of [[13, 0.20], [6, 0.55]]) {
    ctx.strokeStyle = team.colour; ctx.globalAlpha = alpha; ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(tracer.points[0].x, tracer.points[0].y);
    for (const p of tracer.points) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const mid = tracer.points[Math.floor(tracer.points.length / 2)];
  ctx.fillStyle = team.dark; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  if (tracer.label) {
    const lw = ctx.measureText(tracer.label).width + 20;
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    roundRect(ctx, mid.x - lw / 2, mid.y - 38, lw, 24, 12); ctx.fill();
    ctx.fillStyle = team.dark;
    ctx.fillText(tracer.label, mid.x, mid.y - 21);
  }
  if (replayPoint) {
    ctx.globalAlpha = 0.75;
    drawStone(ctx, { team: tracer.team, x: replayPoint.x, y: replayPoint.y,
                     spin: 0, removed: false }, true, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#b02a1e'; ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText('◀ REPLAY', replayPoint.x, replayPoint.y - SHEET.stoneR - 18);
  }
  ctx.restore();
}
