// The HUD: the scoreboard (teams, score, clock), the goal banner, the shot
// power bar, the stamina ring on the controlled player, and the title and
// full-time panels. Everything is drawn in the canvas so a screenshot shows
// the whole game at a glance.

import { FIELD, FONT_BODY, FONT_DISPLAY, PALETTE, TEAMS } from './config.js';
import { clockText } from './match.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(23, 17, 13, 0.92)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

/** The scoreboard, top centre: EMBER 0 - 0 GOLD, the clock, and the match state. */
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
  ctx.fillText(clockText(match), FIELD.width / 2, y + 45);
}

/** Big centre banner: GOAL!, FULL TIME, and the scoreline beneath it. */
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

/** Title screen over the lined-up pitch. */
export function drawTitle(ctx) {
  const { y } = centrePanel(ctx, 700, 380);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 26px ${FONT_DISPLAY}`;
  ctx.fillText('5-A-SIDE UNDER THE LIGHTS', FIELD.width / 2, y + 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 84px ${FONT_DISPLAY}`;
  ctx.fillText('FLOODLIT', FIELD.width / 2, y + 128);
  ctx.fillStyle = PALETTE.orange;
  ctx.fillText('FIVE', FIELD.width / 2, y + 208);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 18px ${FONT_BODY}`;
  ctx.fillText('Ember Rovers vs Golden Arrows  ·  two minutes, winner takes the night', FIELD.width / 2, y + 268);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 16px ${FONT_BODY}`;
  ctx.fillText('Move  WASD / Arrows      Pass  Space (tap)      Shoot  Space (hold + release)', FIELD.width / 2, y + 304);
  ctx.fillText('Sprint  Shift (drains stamina)      Click a team-mate to pass to them      M mute', FIELD.width / 2, y + 330);
  const pulse = 0.75 + Math.sin(Date.now() / 280) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 22px ${FONT_DISPLAY}`;
  ctx.fillText('PRESS SPACE TO KICK OFF', FIELD.width / 2, y + 362);
  ctx.globalAlpha = 1;
}

/** Full-time panel: the result, the scoreline, and how to play again. */
export function drawFullTime(ctx, match, best) {
  const { y } = centrePanel(ctx, 620, 330);
  const home = match.scoreHome;
  const away = match.scoreAway;
  const result = home > away ? 'EMBER WIN THE NIGHT' : away > home ? 'GOLD WIN THE NIGHT' : 'A DRAW UNDER THE LIGHTS';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 30px ${FONT_DISPLAY}`;
  ctx.fillText('FULL TIME', FIELD.width / 2, y + 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 76px ${FONT_DISPLAY}`;
  ctx.fillText(`${home}  -  ${away}`, FIELD.width / 2, y + 138);
  ctx.fillStyle = PALETTE.orange;
  ctx.font = `900 26px ${FONT_DISPLAY}`;
  ctx.fillText(result, FIELD.width / 2, y + 208);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 16px ${FONT_BODY}`;
  ctx.fillText(`Ember ${home} · Gold ${away}  —  best Ember score this visit: ${best}`, FIELD.width / 2, y + 252);
  const pulse = 0.75 + Math.sin(Date.now() / 280) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 20px ${FONT_DISPLAY}`;
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', FIELD.width / 2, y + 296);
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
