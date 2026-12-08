// The HUD: the scoreboard (teams, score, clock, difficulty), the goal banner,
// the shot power bar, the stamina ring on the controlled player, the
// commentary ticker, and the title and full-time panels. Everything is drawn
// in the canvas so a screenshot shows the whole game at a glance.
//
// Design (ui-ux-pro-max, entertainment vibrant): championship gold #FBBF24
// on warm dusk panels, Arial Black display type with a system-ui body, one
// accent per panel, big readable numbers. No navy, no flat backdrop.

import { DIFFICULTY, DIFFICULTY_ORDER, FIELD, FONT_BODY, FONT_DISPLAY, PALETTE, TEAMS } from './config.js';
import { clockText, manOfTheMatch, resultText } from './match.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(23, 17, 13, 0.92)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

/** The scoreboard, top centre: EMBER 0 - 0 GOLD, the clock, and the difficulty. */
export function drawScoreboard(ctx, match) {
  const w = 420;
  const h = 56;
  const x = FIELD.width / 2 - w / 2;
  const y = 14;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Home chip.
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 10, 108, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 20px ${FONT_DISPLAY}`;
  ctx.fillText('EMBER', x + 64, y + 29);
  // Away chip.
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.beginPath();
  ctx.roundRect(x + w - 118, y + 10, 108, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#241a05';
  ctx.font = `900 20px ${FONT_DISPLAY}`;
  ctx.fillText('GOLD', x + w - 64, y + 29);
  // Score and clock.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `900 30px ${FONT_DISPLAY}`;
  ctx.fillText(`${match.scoreHome} - ${match.scoreAway}`, FIELD.width / 2, y + 21);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 15px ${FONT_BODY}`;
  ctx.fillText(`${clockText(match)}  ·  ${DIFFICULTY[match.difficulty].label}`, FIELD.width / 2, y + 45);
}

/** Big centre banner: GOAL!, who scored it, and the scoreline beneath it. */
export function drawGoalBanner(ctx, match, time) {
  if (match.goalBanner <= 0) return;
  const pop = 1 + Math.max(0, match.goalBanner - 1.5) * 0.6;
  const scorer = match.goalScorer === 'home' ? 'EMBER' : 'GOLD';
  ctx.save();
  ctx.translate(FIELD.width / 2, 250);
  ctx.scale(pop, pop);
  ctx.rotate(Math.sin(time * 6) * 0.02);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 92px ${FONT_DISPLAY}`;
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#241a05';
  ctx.strokeText('GOAL!', 0, 0);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('GOAL!', 0, 0);
  ctx.font = `900 30px ${FONT_DISPLAY}`;
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#241a05';
  ctx.strokeText(`${scorer} SCORE`, 0, 66);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${scorer} SCORE`, 0, 66);
  if (match.goalScorerName) {
    ctx.font = `900 24px ${FONT_DISPLAY}`;
    ctx.strokeText(match.goalScorerName, 0, 106);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(match.goalScorerName, 0, 106);
  }
  ctx.restore();
}

/** Shot power bar above the controlled player while Space is held. */
export function drawPowerBar(ctx, player, level) {
  if (level <= 0) return;
  const w = 64;
  const h = 9;
  const x = player.x - w / 2;
  const y = player.y - 40;
  ctx.fillStyle = 'rgba(23, 17, 13, 0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, PALETTE.green);
  grad.addColorStop(0.6, PALETTE.gold);
  grad.addColorStop(1, '#dc2626');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, w * level, h, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 11px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('SHOT', player.x, y - 8);
}

/** Kickoff countdown pip while the teams reset. */
export function drawKickoff(ctx, match) {
  if (match.kickoffTimer <= 0 || match.screen !== 'play') return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 44px ${FONT_DISPLAY}`;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#241a05';
  ctx.strokeText('KICK OFF', FIELD.width / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('KICK OFF', FIELD.width / 2, 250);
}

/** The commentary ticker: one line at the bottom, fading as it ages. */
export function drawCommentary(ctx, match) {
  if (!match.commentary || match.commentaryTimer <= 0) return;
  const alpha = Math.min(1, match.commentaryTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 15px ${FONT_BODY}`;
  const text = match.commentary;
  const w = Math.min(FIELD.width - 40, ctx.measureText(text).width + 44);
  const h = 30;
  const x = FIELD.width / 2 - w / 2;
  const y = FIELD.height - 36;
  ctx.fillStyle = 'rgba(23, 17, 13, 0.88)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 15);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x + 18, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 30, y + h / 2 + 0.5);
  ctx.restore();
}

function centrePanel(ctx, w, h) {
  const x = FIELD.width / 2 - w / 2;
  const y = FIELD.height / 2 - h / 2;
  ctx.fillStyle = 'rgba(23, 17, 13, 0.94)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  return { x, y };
}

const TITLE_PANEL_H = 460;

/** The difficulty buttons on the title screen, for drawing and hit-testing. */
export function difficultyBoxes() {
  const y0 = FIELD.height / 2 - TITLE_PANEL_H / 2;
  return DIFFICULTY_ORDER.map((key, i) => ({
    key,
    x: 403 + i * 162,
    y: y0 + 352,
    w: 150,
    h: 42,
  }));
}

/** Title screen over the lined-up pitch, with the difficulty selector. */
export function drawTitle(ctx, match) {
  const { y } = centrePanel(ctx, 700, TITLE_PANEL_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 26px ${FONT_DISPLAY}`;
  ctx.fillText('5-A-SIDE UNDER THE LIGHTS', FIELD.width / 2, y + 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 84px ${FONT_DISPLAY}`;
  ctx.fillText('FLOODLIT', FIELD.width / 2, y + 116);
  ctx.fillStyle = PALETTE.orange;
  ctx.fillText('FIVE', FIELD.width / 2, y + 194);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 18px ${FONT_BODY}`;
  ctx.fillText('Ember Rovers vs Golden Arrows  ·  two minutes, winner takes the night', FIELD.width / 2, y + 250);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 16px ${FONT_BODY}`;
  ctx.fillText('Move  WASD / Arrows      Pass  Space (tap)      Shoot  Space (hold + release)', FIELD.width / 2, y + 284);
  ctx.fillText('Sprint  Shift (drains stamina)      Click a team-mate to pass to them      M mute', FIELD.width / 2, y + 308);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 15px ${FONT_DISPLAY}`;
  ctx.fillText('CHOOSE YOUR LEVEL  —  PRESS 1 / 2 / 3 OR CLICK', FIELD.width / 2, y + 340);
  for (const box of difficultyBoxes()) {
    const selected = match.difficulty === box.key;
    ctx.fillStyle = selected ? PALETTE.gold : 'rgba(23, 17, 13, 0.9)';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = selected ? '#241a05' : PALETTE.text;
    ctx.font = `900 16px ${FONT_DISPLAY}`;
    ctx.fillText(`${DIFFICULTY[box.key].key}  ${DIFFICULTY[box.key].label}`, box.x + box.w / 2, box.y + box.h / 2 + 1);
  }
  const pulse = 0.75 + Math.sin(Date.now() / 280) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 22px ${FONT_DISPLAY}`;
  ctx.fillText('PRESS SPACE TO KICK OFF', FIELD.width / 2, y + 430);
  ctx.globalAlpha = 1;
}

const FULLTIME_PANEL_H = 470;

/** Full-time panel: the result, the scoreline, the match stats and Man of the Match. */
export function drawFullTime(ctx, match, best) {
  const { y } = centrePanel(ctx, 780, FULLTIME_PANEL_H);
  const home = match.scoreHome;
  const away = match.scoreAway;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 30px ${FONT_DISPLAY}`;
  ctx.fillText('FULL TIME', FIELD.width / 2, y + 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 76px ${FONT_DISPLAY}`;
  ctx.fillText(`${home}  -  ${away}`, FIELD.width / 2, y + 122);
  ctx.fillStyle = PALETTE.orange;
  ctx.font = `900 26px ${FONT_DISPLAY}`;
  ctx.fillText(resultText(match), FIELD.width / 2, y + 188);
  // Match stats table: label, Ember, Gold.
  const stats = match.stats;
  const rows = [
    ['SHOTS', String(stats.home.shots), String(stats.away.shots)],
    ['ON TARGET', String(stats.home.onTarget), String(stats.away.onTarget)],
    ['PASSES', `${stats.home.completed}/${stats.home.passes}`, `${stats.away.completed}/${stats.away.passes}`],
    ['TACKLES', String(stats.home.tackles), String(stats.away.tackles)],
  ];
  const colLabel = FIELD.width / 2 - 130;
  const colHome = FIELD.width / 2 + 30;
  const colAway = FIELD.width / 2 + 170;
  ctx.font = `900 15px ${FONT_DISPLAY}`;
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('EMBER', colHome, y + 226);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText('GOLD', colAway, y + 226);
  ctx.font = `600 16px ${FONT_BODY}`;
  rows.forEach((row, i) => {
    const ry = y + 254 + i * 26;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(row[0], colLabel, ry);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(row[1], colHome, ry);
    ctx.fillText(row[2], colAway, ry);
  });
  // Possession bar.
  const totalPoss = match.possessionHome + match.possessionAway;
  const homePct = totalPoss > 0 ? Math.round((match.possessionHome / totalPoss) * 100) : 50;
  const barX = FIELD.width / 2 - 200;
  const barY = y + 372;
  const barW = 400;
  const barH = 16;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 14px ${FONT_BODY}`;
  ctx.fillText(`POSSESSION   ${homePct}%  —  ${100 - homePct}%`, FIELD.width / 2, y + 356);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 8);
  ctx.fill();
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(8, (barW * homePct) / 100), barH, 8);
  ctx.fill();
  // Man of the match.
  const motm = manOfTheMatch(match);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 18px ${FONT_DISPLAY}`;
  ctx.fillText(
    motm
      ? `MAN OF THE MATCH — ${motm.name} ${motm.number} · ${motm.goals} goal${motm.goals === 1 ? '' : 's'}`
      : 'NO GOALS — THE DEFENCES WIN THE NIGHT',
    FIELD.width / 2,
    y + 412,
  );
  const pulse = 0.75 + Math.sin(Date.now() / 280) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 20px ${FONT_DISPLAY}`;
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', FIELD.width / 2, y + 446);
  ctx.globalAlpha = 1;
}

/** Small paused note, centre screen. */
export function drawPaused(ctx) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 54px ${FONT_DISPLAY}`;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#241a05';
  ctx.strokeText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  ctx.font = `600 17px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P to carry on', FIELD.width / 2, FIELD.height / 2 + 44);
}
