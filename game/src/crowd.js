// The crowd and the confetti: the stands around the pitch are full of
// coloured dots that bounce, and a goal sets off a wave and a burst of
// confetti over the pitch. One file, one job: everything that celebrates.

import { FIELD, PITCH } from './config.js';

const CROWD_COLOURS = ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#ff9f1c', '#c77dff', '#4cc9f0', '#ff6b6b'];
const CONFETTI_COLOURS = ['#ffc21c', '#dc2626', '#4ade80', '#ffffff', '#ff6b1a', '#f5b301'];

export function createCrowd(random) {
  const dots = [];
  // Stands run along the top and bottom, and behind each goal.
  const bands = [
    { x0: PITCH.x - 70, x1: PITCH.x + PITCH.width + 70, y0: 54, y1: PITCH.y - 32 },
    { x0: PITCH.x - 70, x1: PITCH.x + PITCH.width + 70, y0: PITCH.y + PITCH.height + 34, y1: FIELD.height - 8 },
    { x0: 8, x1: PITCH.x - 40, y0: PITCH.y + 30, y1: PITCH.y + PITCH.height - 30 },
    { x0: PITCH.x + PITCH.width + 40, x1: FIELD.width - 8, y0: PITCH.y + 30, y1: PITCH.y + PITCH.height - 30 },
  ];
  for (const band of bands) {
    const cols = Math.floor((band.x1 - band.x0) / 13);
    const rows = Math.floor((band.y1 - band.y0) / 12);
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        if (random.next() < 0.22) continue;
        dots.push({
          x: band.x0 + c * 13 + random.range(-3, 3),
          y: band.y0 + r * 12 + random.range(-2, 2),
          colour: random.pick(CROWD_COLOURS),
          phase: random.range(0, Math.PI * 2),
          size: random.range(2.2, 3.6),
        });
      }
    }
  }
  return { dots, excitement: 0, confetti: [], wave: null, time: 0 };
}

/** A goal: the stands erupt, a wave rolls across them, confetti rains over the pitch. */
export function celebrate(crowd, x, y) {
  crowd.excitement = 1;
  crowd.wave = { x: 0, speed: 950 };
  for (let i = 0; i < 160; i += 1) {
    crowd.confetti.push({
      x: x + (Math.random() - 0.5) * 420,
      y: y - Math.random() * 60,
      vx: (Math.random() - 0.5) * 160,
      vy: 40 + Math.random() * 120,
      size: 3 + Math.random() * 5,
      colour: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
      spin: Math.random() * Math.PI,
      spinSpeed: (Math.random() - 0.5) * 8,
    });
  }
}

export function stepCrowd(crowd, dt) {
  crowd.time += dt;
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.25);
  if (crowd.wave) {
    crowd.wave.x += crowd.wave.speed * dt;
    if (crowd.wave.x > FIELD.width + 220) crowd.wave = null;
  }
  for (let i = crowd.confetti.length - 1; i >= 0; i -= 1) {
    const piece = crowd.confetti[i];
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.vy += 60 * dt;
    piece.spin += piece.spinSpeed * dt;
    if (piece.y > PITCH.y + PITCH.height + 20) crowd.confetti.splice(i, 1);
  }
}

export function drawCrowd(ctx, crowd) {
  const bounce = 1 + crowd.excitement * 3.2;
  for (const dot of crowd.dots) {
    // The wave: a travelling hump of fans leaping as it passes.
    let waveLift = 0;
    if (crowd.wave) {
      const gap = Math.abs(dot.x - crowd.wave.x);
      if (gap < 70) waveLift = (1 - gap / 70) * 9;
    }
    const lift = Math.abs(Math.sin(crowd.time * 2.2 + dot.phase)) * 2 * bounce
      + Math.abs(Math.sin(crowd.time * 5 + dot.phase * 2)) * crowd.excitement * 4
      + waveLift;
    ctx.fillStyle = dot.colour;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - lift, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const piece of crowd.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.spin);
    ctx.fillStyle = piece.colour;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}
