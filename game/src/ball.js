// The ball: friction, board bounces, a rising shot (height above the pitch
// with its own gravity, so a shot visibly lifts and its shadow stays on the
// grass), and goal detection at either mouth.

import { BALL, GOAL, PITCH } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: PITCH.y + PITCH.height / 2,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    spin: 0,
    lastTouch: null,
  };
}

/** A goal mouth is open; everywhere else the boards keep the ball in play. */
function goalAt(y) {
  const centre = PITCH.y + PITCH.height / 2;
  return Math.abs(y - centre) < GOAL.mouth / 2;
}

/**
 * Step the ball one fixed step. Returns 'home' when Ember score (ball in the
 * right-hand goal), 'away' when Gold score, or null.
 */
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < BALL.stopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // A rising shot: height climbs, gravity pulls it back to the grass.
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  const r = BALL.radius;
  const left = PITCH.x + r;
  const right = PITCH.x + PITCH.width - r;
  const top = PITCH.y + r;
  const bottom = PITCH.y + PITCH.height - r;
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.55; }
  if (ball.x < left) {
    if (goalAt(ball.y) && ball.z < 26) return 'away';
    ball.x = left;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > right) {
    if (goalAt(ball.y) && ball.z < 26) return 'home';
    ball.x = right;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  return null;
}

/** Kick the ball in a direction at a speed, optionally with lift. */
export function kickBall(ball, dx, dy, speed, lift, team) {
  const length = Math.hypot(dx, dy) || 1;
  const capped = Math.min(speed, BALL.maxSpeed);
  ball.vx = (dx / length) * capped;
  ball.vy = (dy / length) * capped;
  ball.vz = lift || 0;
  ball.lastTouch = team;
}

/** Place the ball dead still for a kickoff. */
export function centreBall(ball) {
  ball.x = PITCH.x + PITCH.width / 2;
  ball.y = PITCH.y + PITCH.height / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.lastTouch = null;
}
