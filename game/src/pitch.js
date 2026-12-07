// The stadium: a warm dusk sky, floodlight cones, dark stands and a vivid
// striped pitch with every marking a soccer game needs: halfway line, centre
// circle and spot, penalty boxes, corner arcs and two goals with nets.

import { FIELD, GOAL, PALETTE, PITCH } from './config.js';

function duskSky(ctx) {
  // A thin strip of sunset above the stands: the gradient ends at the strip,
  // so its horizon colour never leaks down behind the goals.
  const strip = 48;
  const sky = ctx.createLinearGradient(0, 0, 0, strip);
  sky.addColorStop(0, PALETTE.duskTop);
  sky.addColorStop(0.55, PALETTE.duskMid);
  sky.addColorStop(1, PALETTE.duskHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, strip);
  // Low sun glow on the horizon.
  const glow = ctx.createRadialGradient(FIELD.width * 0.5, strip, 10, FIELD.width * 0.5, strip, 300);
  glow.addColorStop(0, 'rgba(255, 150, 60, 0.5)');
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, strip + 30);
}

function floodlights(ctx, time) {
  // Four towers; their cones shimmer faintly so the frame never sits still.
  const towers = [
    [PITCH.x + 60, 26], [PITCH.x + PITCH.width - 60, 26],
    [PITCH.x + 60, FIELD.height - 26], [PITCH.x + PITCH.width - 60, FIELD.height - 26],
  ];
  for (const [x, y] of towers) {
    const flicker = 0.10 + Math.sin(time * 2.1 + x) * 0.02;
    const cone = ctx.createRadialGradient(x, y, 4, x, y, 260);
    cone.addColorStop(0, `rgba(255, 243, 196, ${flicker + 0.22})`);
    cone.addColorStop(1, 'rgba(255, 243, 196, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.arc(x, y, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8d6';
    ctx.fillRect(x - 16, y - 6, 32, 12);
    ctx.fillStyle = '#0f0a08';
    ctx.fillRect(x - 2, y + 6, 4, 22);
  }
}

function stands(ctx) {
  ctx.fillStyle = PALETTE.standRoof;
  ctx.fillRect(0, 48, FIELD.width, PITCH.y - 26 - 48);
  ctx.fillRect(0, PITCH.y + PITCH.height + 26, FIELD.width, FIELD.height - PITCH.y - PITCH.height - 26);
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, PITCH.y - 26, FIELD.width, 26);
  ctx.fillRect(0, PITCH.y + PITCH.height, FIELD.width, 26);
  ctx.fillRect(0, PITCH.y, PITCH.x - 34, PITCH.height);
  ctx.fillRect(PITCH.x + PITCH.width + 34, PITCH.y, FIELD.width - PITCH.x - PITCH.width - 34, PITCH.height);
}

function grass(ctx) {
  const stripes = 11;
  const stripeW = PITCH.width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.height);
  }
  // Mowing sheen: a soft diagonal light across the grass.
  const sheen = ctx.createLinearGradient(PITCH.x, PITCH.y, PITCH.x + PITCH.width, PITCH.y + PITCH.height);
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
}

function lines(ctx) {
  const { x, y, width: w, height: h } = PITCH;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.92;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(cx, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [1, -1]) {
    const edge = side === 1 ? x : x + w;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(Math.min(edge, edge + dir * 128), cy - 108, 128, 216);
    ctx.strokeRect(Math.min(edge, edge + dir * 52), cy - 62, 52, 124);
    ctx.beginPath();
    ctx.arc(edge + dir * 92, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs, at the pitch's own corners.
  const corners = [
    [x, y, 0, Math.PI / 2],
    [x + w, y, Math.PI / 2, Math.PI],
    [x, y + h, -Math.PI / 2, 0],
    [x + w, y + h, Math.PI, Math.PI * 1.5],
  ];
  for (const [cx2, cy2, start, end] of corners) {
    ctx.beginPath();
    ctx.arc(cx2, cy2, 14, start, end);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function goal(ctx, side) {
  const cy = PITCH.y + PITCH.height / 2;
  const mouth = GOAL.mouth;
  const depth = GOAL.depth;
  const gx = side === 'left' ? PITCH.x - depth : PITCH.x + PITCH.width;
  const gy = cy - mouth / 2;
  // Net, drawn as a fine mesh.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(gx, gy, depth, mouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= depth; i += 9) {
    ctx.beginPath();
    ctx.moveTo(gx + i, gy);
    ctx.lineTo(gx + i, gy + mouth);
    ctx.stroke();
  }
  for (let i = 0; i <= mouth; i += 9) {
    ctx.beginPath();
    ctx.moveTo(gx, gy + i);
    ctx.lineTo(gx + depth, gy + i);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = GOAL.post;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(side === 'left' ? PITCH.x : PITCH.x + PITCH.width, gy);
  ctx.lineTo(side === 'left' ? PITCH.x : PITCH.x + PITCH.width, gy + mouth);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx + depth, gy);
  ctx.moveTo(gx, gy + mouth);
  ctx.lineTo(gx + depth, gy + mouth);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

export function drawStadium(ctx, time) {
  // Dark stand colour first, so nothing but the sky strip shows the dusk.
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  duskSky(ctx);
  stands(ctx);
  floodlights(ctx, time);
}

export function drawPitch(ctx) {
  grass(ctx);
  lines(ctx);
  goal(ctx, 'left');
  goal(ctx, 'right');
}
