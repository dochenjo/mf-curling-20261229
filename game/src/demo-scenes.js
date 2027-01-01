// demo-scenes.js — deterministic mid-game scenes for screenshots, built by
// placing real stones through the game's own state (never edited images):
//   #cover  Pebble Cup semi-final: sweeping delivery, brush trail, ladder
//   #aim    TAKEOUT called, predicted curl arc, shot-call card, weight meter
//   #score  measuring, gold counting rings, badge toast, shot tracer
//   #title  Pebble Cup title: all five rinks, skips and ice conditions
import { SHEET, makeStone, scoreEnd } from './physics.js';
import { applyCupIce } from './tournament.js';

function placed(match, team, x, y, spin = 0) {
  const s = makeStone(team, x, y);
  s.spin = spin;
  match.stones.push(s);
  return s;
}

export function buildDemoScene(match, name, now) {
  // Tonight is the Pebble Cup semi-final on curly ice; three badges earned.
  match.cup = { tier: 2, wins: 2, champion: false };
  match.achievements = ['guardian', 'takeout', 'sweep'];
  applyCupIce(match.cup);   // semi-final curly ice, as the scoreboard says
  match.end = 3;
  match.totalEnds = 4;
  match.score = { ember: 4, frost: 3 };
  match.endScores = [{ ember: 2, frost: 0 }, { ember: 0, frost: 3 }, { ember: 2, frost: 0 }];
  match.hammer = 'ember';
  match.bannerUntil = now + 60000;

  if (name === 'title') {
    match.phase = 'title';
    match.end = 1; match.score = { ember: 0, frost: 0 }; match.endScores = [];
    placed(match, 'ember', SHEET.teeX - 24, SHEET.teeY + 30, 0.6);
    placed(match, 'frost', SHEET.teeX + 66, SHEET.teeY - 44, 2.1);
    placed(match, 'ember', SHEET.teeX - 205, SHEET.teeY - 8, 1.2);
    match.thrown = { ember: 0, frost: 0 };
    match.cup = { tier: 1, wins: 1, champion: false };
    match.commentary = 'Welcome to the Pebble Cup at the Pebble Palace.';
    return true;
  }

  // A believable crowded house, shared by cover / aim / score.
  placed(match, 'frost', SHEET.teeX + 8, SHEET.teeY - 14, 0.4);    // shot stone
  placed(match, 'ember', SHEET.teeX - 52, SHEET.teeY + 38, 1.9);
  placed(match, 'ember', SHEET.teeX + 92, SHEET.teeY + 62, 2.8);
  placed(match, 'frost', SHEET.teeX - 118, SHEET.teeY - 66, 1.1);
  placed(match, 'frost', SHEET.teeX + 138, SHEET.teeY - 30, 0.2);
  placed(match, 'ember', SHEET.teeX - 212, SHEET.teeY - 16, 2.4);  // centre guard
  placed(match, 'frost', SHEET.teeX - 268, SHEET.teeY + 88, 1.5);  // corner guard
  placed(match, 'ember', SHEET.teeX + 40, SHEET.teeY + 128, 0.9);

  if (name === 'cover') {
    match.thrown = { ember: 6, frost: 7 };
    match.turnTeam = 'ember';
    match.phase = 'sliding';
    const stone = placed(match, 'ember', 648, 512, 1.4);
    stone.vx = 238; stone.vy = 26; stone.turn = 1; stone.moving = true; stone.swept = true;
    // The brush trail the sweepers have polished into the ice behind it.
    for (let i = 0; i <= 46; i++) {
      const t = i / 46;
      stone.trail.push({ x: 300 + t * 348, y: 446 + Math.sin(t * 2.4) * 14 + t * 66 });
    }
    match.delivered = stone;
    match.sweeping = true;
    match.weight = 52;
    match.shotCall = 'draw';
    match.tracer = { team: 'ember', call: 'draw', points: [...stone.trail], made: null, label: '' };
    match.banner = 'EMBER SWEEPS THE DRAW IN!';
    match.commentary = 'Semi-final vs Ines Varga — sweeping bends it to the button…';
    return true;
  }
  if (name === 'aim') {
    match.thrown = { ember: 5, frost: 6 };
    match.turnTeam = 'ember';
    match.phase = 'aim';
    match.aimAngle = 0.07;
    match.weight = 60;
    match.handle = 1;
    match.shotCall = 'takeout';
    match.banner = 'YOUR SHOT — CALL IT, SKIP';
    match.commentary = 'Varga sits shot. Skip calls TAKEOUT — hit and stay!';
    return true;
  }
  if (name === 'score') {
    match.stones[0].x += 74; match.stones[0].y -= 26;  // Frost's shot stone was hit out
    placed(match, 'ember', SHEET.teeX - 6, SHEET.teeY + 8, 2.2);   // shot stone now
    placed(match, 'ember', SHEET.teeX + 34, SHEET.teeY - 40, 0.7);
    match.thrown = { ember: 8, frost: 8 };
    match.turnTeam = 'ember';
    match.phase = 'scoring';
    match.scoring = scoreEnd(match.stones);
    match.shotCall = 'takeout';
    match.tracer = { team: 'ember', call: 'takeout', made: true,
      label: 'TAKEOUT ✓ MADE',
      points: Array.from({ length: 40 }, (_, i) => {
        const t = i / 39;
        return { x: 196 + t * 816, y: 460 - Math.sin(t * 2.2) * 26 + t * 8 };
      }) };
    match.toast = '✦ ACHIEVEMENT — TAKEOUT ARTIST';
    match.toastUntil = now + 60000;
    match.banner = 'END 3 — EMBER COUNTS 3!';
    match.commentary = 'Measuring stick out: three reds inside the blue.';
    return true;
  }
  return false;
}
