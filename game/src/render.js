// The renderer: scales the fixed 1280x720 field to the window, then paints
// stadium, crowd, pitch, players, ball and HUD in that order. Players are
// readable at speed: big shirt discs, numbers, a direction tick, a gold ring
// on the one you control and a stamina arc under them. The ball's shadow stays
// on the grass while a rising shot lifts the ball itself.

import { BALL, FIELD, FONT_BODY, FONT_DISPLAY, PALETTE, PLAYER, TEAMS } from './config.js';
import { drawCrowd } from './crowd.js';
import { drawPitch, drawStadium } from './pitch.js';
import {
  drawCommentary, drawFullTime, drawGoalBanner, drawKickoff, drawPaused, drawPowerBar,
  drawScoreboard, drawTitle,
} from './hud.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './match.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  function toLogical(clientX, clientY) {
    return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale };
  }

  function drawShadow(x, y, radius, alpha) {
    ctx.fillStyle = `rgba(10, 5, 5, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.55, radius * 1.05, radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(player) {
    const team = TEAMS[player.team];
    const r = PLAYER.radius;
    drawShadow(player.x, player.y, r, 0.35);
    // Sprint dust when moving fast.
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 300 && Math.random() < 0.3) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(player.x - player.vx * 0.04, player.y - player.vy * 0.04 + 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Controlled-player ring, pulsing gold, and the name above them.
    if (player.controlled) {
      const pulse = 2.5 + Math.sin(Date.now() / 180) * 1;
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = pulse;
      ctx.beginPath();
      ctx.arc(player.x, player.y, r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = `700 12px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#241a05';
      ctx.strokeText(`${player.name} ${player.number}`, player.x, player.y - r - 10);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`${player.name} ${player.number}`, player.x, player.y - r - 10);
    }
    // Shirt disc, darker rim, number.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = team.trim;
    ctx.font = `900 13px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y + 0.5);
    // Facing tick.
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x + player.face * (r - 2), player.y);
    ctx.lineTo(player.x + player.face * (r + 6), player.y);
    ctx.stroke();
    // Stamina arc under the controlled player only.
    if (player.controlled) {
      const frac = player.stamina / 100;
      ctx.strokeStyle = frac < 25 ? '#dc2626' : PALETTE.green;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(player.x, player.y, r + 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawBall(ball) {
    const lift = ball.z;
    const squash = Math.max(0.45, 1 - lift / 160);
    // The trail a fast ball leaves, fading back along its path.
    for (let i = ball.trail.length - 1; i >= 0; i -= 1) {
      const spot = ball.trail[i];
      const fade = 1 - i / ball.trail.length;
      ctx.fillStyle = `rgba(255, 243, 196, ${0.3 * fade})`;
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, BALL.radius * (0.4 + 0.5 * fade), 0, Math.PI * 2);
      ctx.fill();
    }
    drawShadow(ball.x, ball.y, BALL.radius, 0.4 * squash);
    const by = ball.y - lift;
    // Classic ball: white with dark patches, spinning seam.
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#191410';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ballPatch;
    ctx.beginPath();
    ctx.arc(ball.x, by, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(ball.x, by);
    ctx.rotate(ball.spin);
    ctx.fillStyle = PALETTE.ballPatch;
    ctx.beginPath();
    ctx.arc(6.4, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(-6.4, 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** A bouncing gold chevron over the team-mate a tap of Space would pass to. */
  function drawPassTarget(match, time) {
    const target = match.passTarget;
    if (!target || match.screen !== SCREEN_PLAY) return;
    const bob = Math.sin(time * 6) * 3;
    const x = target.x;
    const y = target.y - PLAYER.radius - 22 + bob;
    ctx.fillStyle = PALETTE.gold;
    ctx.strokeStyle = '#241a05';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x - 8, y - 4);
    ctx.lineTo(x + 8, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.font = `700 11px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#241a05';
    ctx.strokeText(target.name, x, y - 12);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(target.name, x, y - 12);
  }

  function drawWorld(state, time) {
    drawStadium(ctx, time);
    drawCrowd(ctx, state.crowd);
    drawPitch(ctx);
    const all = [...state.match.squads.home, ...state.match.squads.away];
    all.sort((a, b) => a.y - b.y);
    for (const player of all) drawPlayer(player);
    drawPassTarget(state.match, time);
    drawBall(state.match.ball);
  }

  return {
    resize,
    toLogical,
    draw(state, best) {
      const { match, crowd, time } = state;
      resize();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#120a0e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // A goal shakes the frame while the flash is hot.
      let shakeX = 0;
      let shakeY = 0;
      if (match.goalFlash > 0.25) {
        const mag = match.goalFlash * 7;
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
      }
      ctx.setTransform(scale, 0, 0, scale, offsetX + shakeX * scale, offsetY + shakeY * scale);
      drawWorld(state, time);
      if (match.screen === SCREEN_PLAY || match.screen === SCREEN_PAUSED) {
        drawScoreboard(ctx, match);
        drawGoalBanner(ctx, match, time);
        drawKickoff(ctx, match);
        if (match.controlled) drawPowerBar(ctx, match.controlled, match.shotCharging);
        drawCommentary(ctx, match);
        if (match.screen === SCREEN_PAUSED) drawPaused(ctx);
      } else if (match.screen === SCREEN_TITLE) {
        drawScoreboard(ctx, match);
        drawTitle(ctx, match);
        drawCommentary(ctx, match);
      } else if (match.screen === SCREEN_OVER) {
        drawScoreboard(ctx, match);
        drawFullTime(ctx, match, best);
        drawCommentary(ctx, match);
      }
      // Goal flash: a warm wash over the frame when the net ripples.
      if (match.goalFlash > 0) {
        ctx.fillStyle = `rgba(255, 194, 28, ${match.goalFlash * 0.14})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
    },
  };
}
