// The players: how they run, tire, tackle and dribble, and how the nine
// players you do not control think. One file, one job: bodies and brains.
//
// The controlled player is whoever on Ember is nearest the ball (it switches
// automatically); the rest of Ember hold their shape and support. Gold press
// the carrier, mark up when beaten, and shoot when the goal is open.

import { AI, BALL, GOAL, PASS, PITCH, PLAYER } from './config.js';
import { formationSpot } from './teams.js';
import { kickBall } from './ball.js';

function clampToPitch(player) {
  const r = PLAYER.radius;
  player.x = Math.min(PITCH.x + PITCH.width - r, Math.max(PITCH.x + r, player.x));
  player.y = Math.min(PITCH.y + PITCH.height - r, Math.max(PITCH.y + r, player.y));
}

function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return 0;
  const want = Math.min(speed, (dist / dt) * 0.6);
  const ax = (dx / dist) * PLAYER.accel;
  const ay = (dy / dist) * PLAYER.accel;
  player.vx += ax * dt;
  player.vy += ay * dt;
  const sp = Math.hypot(player.vx, player.vy);
  const cap = Math.max(want, 40);
  if (sp > cap) {
    player.vx = (player.vx / sp) * cap;
    player.vy = (player.vy / sp) * cap;
  }
  if (sp > 8) player.face = player.vx >= 0 ? 1 : -1;
  return dist;
}

function applyVelocity(player, dt) {
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const damp = Math.exp(-6 * dt);
  player.vx *= damp;
  player.vy *= damp;
  clampToPitch(player);
}

/** Sprinting drains stamina; walking and standing refill it. */
function spendStamina(player, sprinting, dt) {
  if (sprinting && player.stamina > 1) {
    player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
  } else {
    player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * dt);
  }
}

function topSpeed(player, sprinting) {
  const base = sprinting && player.stamina > 1 ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  return player.stamina < 25 ? base * PLAYER.lowStaminaSpeed : base;
}

/** A keeper who has caught the ball holds it a beat, then distributes. */
function distributeKeeper(player, match, dt) {
  const pressure = nearestOpponentDistance(match.squads, player.team, player.x, player.y);
  player.distributeTimer = (player.distributeTimer || 0) + dt;
  // An opponent breathing down their neck: get rid of it at once.
  const hurried = pressure < 70;
  if (!hurried && player.distributeTimer < 0.5) return null;
  player.distributeTimer = 0;
  const dirX = player.team === 'home' ? 1 : -1;
  const target = pickPassTarget(match.squads, player, dirX, 0);
  if (target) return passTo(player, target, match.ball);
  kickBall(match.ball, dirX, 0, BALL.passSpeed, 40, player.team);
  player.hasBall = false;
  return 'pass';
}

/** The ball sticks a step ahead of its carrier, so a dribble reads. */
export function carryBall(player, ball) {
  const ahead = BALL.dribbleGap;
  ball.x = player.x + player.face * ahead * 0.5 + player.vx * 0.02;
  ball.y = player.y + player.vy * 0.02;
  ball.vx = player.vx * 0.9;
  ball.vy = player.vy * 0.9;
  ball.z = 0;
  ball.vz = 0;
}

export function ballCarrier(squads) {
  for (const key of ['home', 'away']) {
    for (const player of squads[key]) if (player.hasBall) return player;
  }
  return null;
}

export function nearestTo(squads, team, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const player of squads[team]) {
    const dist = Math.hypot(player.x - x, player.y - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  return best;
}

/** Who on a team should receive a pass in direction (dx, dy): ahead, open, in range. */
export function pickPassTarget(squads, from, dx, dy) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of squads[from.team]) {
    if (mate === from) continue;
    const mx = mate.x - from.x;
    const my = mate.y - from.y;
    const dist = Math.hypot(mx, my);
    if (dist > PASS.maxRange || dist < 30) continue;
    const ahead = (mx * dx + my * dy) / (dist || 1);
    if (ahead < 0.15) continue;
    const leadX = mate.x + mate.vx * PASS.lead;
    const leadY = mate.y + mate.vy * PASS.lead;
    const openness = nearestOpponentDistance(squads, from.team, leadX, leadY);
    const score = ahead * 2 + openness / 240 - dist / 900;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function nearestOpponentDistance(squads, team, x, y) {
  const other = team === 'home' ? 'away' : 'home';
  let best = Infinity;
  for (const foe of squads[other]) best = Math.min(best, Math.hypot(foe.x - x, foe.y - y));
  return best;
}

function passTo(from, target, ball) {
  const leadX = target.x + target.vx * PASS.lead;
  const leadY = target.y + target.vy * PASS.lead;
  kickBall(ball, leadX - from.x, leadY - from.y, BALL.passSpeed, 0, from.team);
  from.hasBall = false;
  return 'pass';
}

function shootAt(from, ball, random) {
  const goalX = from.team === 'home'
    ? PITCH.x + PITCH.width + GOAL.depth
    : PITCH.x - GOAL.depth;
  const centre = PITCH.y + PITCH.height / 2;
  // Pick the far corner: the keeper tracks the ball, so the opposite side is open.
  // No finish is perfect: the error grows with distance, so a long shot can
  // drift wide or onto the keeper, while a close one stays true.
  const distGoal = Math.hypot(goalX - from.x, centre - from.y);
  const error = (random.next() * 2 - 1) * (8 + (distGoal / 300) * 22);
  const aimY = centre + (ball.y > centre ? -1 : 1) * GOAL.mouth * 0.42 + error;
  kickBall(ball, goalX - from.x, aimY - from.y, BALL.shotSpeed, BALL.shotLift, from.team);
  from.hasBall = false;
  return 'shoot';
}

/** A tackle: close and quick enough, the carrier loses the ball to you. */
export function tryTackle(player, carrier, ball) {
  if (player.tackleTimer > 0 || !carrier || carrier.team === player.team) return false;
  const dist = Math.hypot(player.x - carrier.x, player.y - carrier.y);
  if (dist > PLAYER.tackleRange + BALL.radius) return false;
  player.tackleTimer = PLAYER.tackleCooldown;
  // The tackled player is winded: they cannot win it straight back, so the
  // new carrier gets a second to move away instead of a standstill ping-pong.
  carrier.tackleTimer = Math.max(carrier.tackleTimer, 1.0);
  carrier.hasBall = false;
  player.hasBall = true;
  ball.vx = 0;
  ball.vy = 0;
  return true;
}

/** Loose ball: the nearest players chase it; first touch wins it. */
export function chaseLooseBall(player, ball, dt) {
  const speed = topSpeed(player, false);
  moveToward(player, ball.x, ball.y, speed, dt);
  applyVelocity(player, dt);
  const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
  if (dist < PLAYER.radius + BALL.radius + 2 && ball.z < 24) {
    player.hasBall = true;
    return true;
  }
  return false;
}

// ---- the controlled player (Ember) ----

/** Drive the highlighted Ember player from the input; returns a play event. */
export function stepControlled(player, match, input, dt, clickPoint) {
  const ball = match.ball;
  const move = input.direction();
  const sprinting = input.sprinting() && (move.x !== 0 || move.y !== 0);
  spendStamina(player, sprinting, dt);
  const speed = topSpeed(player, sprinting);
  if (move.x !== 0 || move.y !== 0) {
    moveToward(player, player.x + move.x * 60, player.y + move.y * 60, speed, dt);
  }
  applyVelocity(player, dt);
  if (player.tackleTimer > 0) player.tackleTimer -= dt;
  if (!player.hasBall) return null;

  // Mouse: click near a team-mate to pass straight to them.
  if (clickPoint) {
    const mate = nearestTo(match.squads, 'home', clickPoint.x, clickPoint.y);
    if (mate && mate !== player && Math.hypot(mate.x - clickPoint.x, mate.y - clickPoint.y) < 90) {
      return passTo(player, mate, ball);
    }
    const target = pickPassTarget(match.squads, player,
      clickPoint.x - player.x, clickPoint.y - player.y);
    if (target) return passTo(player, target, ball);
  }
  if (input.takePassPress()) {
    // Hold to shoot: the release below fires the shot; a quick tap passes.
    player.charging = true;
    player.chargeTime = 0;
  }
  if (player.charging && input.passHeld()) player.chargeTime += dt;
  if (input.takePassRelease() && player.charging) {
    const held = player.chargeTime;
    player.charging = false;
    player.chargeTime = 0;
    if (held > 0.26) return shootAt(player, ball, match.random);
    const dirX = move.x !== 0 || move.y !== 0 ? move.x : player.face;
    const dirY = move.y;
    const target = pickPassTarget(match.squads, player, dirX, dirY);
    if (target) return passTo(player, target, ball);
    // No one ahead: knock it forward into space.
    kickBall(ball, dirX, dirY, BALL.passSpeed * 0.7, 0, player.team);
    player.hasBall = false;
    return 'pass';
  }
  return null;
}

/** Charge level 0..1 while Space is held, for the power bar. */
export function chargeLevel(player) {
  if (!player.charging) return 0;
  return Math.min(1, player.chargeTime / 0.7);
}

// ---- the other eight players ----

/** An Ember team-mate: hold shape, support the carrier, chase a loose ball. */
export function stepTeammate(player, match, dt) {
  const ball = match.ball;
  if (player.tackleTimer > 0) player.tackleTimer -= dt;
  if (player.hasBall) {
    // Carry it up the pitch; pass if a defender closes in.
    const goalX = PITCH.x + PITCH.width;
    const distGoal = Math.hypot(goalX - player.x, (PITCH.y + PITCH.height / 2) - player.y);
    const pressure = nearestOpponentDistance(match.squads, 'home', player.x, player.y);
    if (distGoal < AI.shootRange) {
      shootAt(player, ball, match.random);
      return 'shoot';
    }
    if (pressure < 70) {
      const target = pickPassTarget(match.squads, player, 1, 0);
      if (target) {
        passTo(player, target, ball);
        return 'pass';
      }
    }
    moveToward(player, goalX, player.y + (ball.y - player.y) * 0.2, topSpeed(player, false), dt);
    applyVelocity(player, dt);
    return null;
  }
  const carrier = ballCarrier(match.squads);
  if (!carrier && ball.vx === 0 && ball.vy === 0) {
    // Only the nearest team-mate goes for a dead ball; the rest hold shape.
    const chaser = nearestTo(match.squads, 'home', ball.x, ball.y);
    if (chaser === player) chaseLooseBall(player, ball, dt);
    else {
      const spot = formationSpot(player, ball, AI.supportShift);
      moveToward(player, spot.x, spot.y, topSpeed(player, false) * 0.85, dt);
      applyVelocity(player, dt);
    }
    return null;
  }
  if (carrier && carrier.team === 'away') {
    // Nearest team-mate presses the carrier; the rest hold shape.
    const presser = nearestTo(match.squads, 'home', carrier.x, carrier.y);
    if (presser === player) {
      moveToward(player, carrier.x, carrier.y, topSpeed(player, true), dt);
      applyVelocity(player, dt);
      spendStamina(player, true, dt);
      tryTackle(player, carrier, ball);
      return null;
    }
  }
  const spot = formationSpot(player, ball, AI.supportShift);
  moveToward(player, spot.x, spot.y, topSpeed(player, false) * 0.85, dt);
  applyVelocity(player, dt);
  spendStamina(player, false, dt);
  return null;
}

/** A Gold player: press, mark, dribble, pass under pressure, shoot in range. */
export function stepOpponent(player, match, dt, random) {
  const ball = match.ball;
  if (player.tackleTimer > 0) player.tackleTimer -= dt;
  const carrier = ballCarrier(match.squads);
  if (player.role === 'keeper') {
    // Gold defend the RIGHT goal (they attack left).
    const centre = PITCH.y + PITCH.height / 2;
    const goalX = PITCH.x + PITCH.width - PLAYER.radius - 6;
    const trackY = centre + (ball.y - centre) * 0.42;
    const danger = ball.x > PITCH.x + PITCH.width - 260 && ball.vx > 120;
    const incoming = ball.vx > 500 && ball.x > PITCH.x + PITCH.width - 340;
    const targetX = danger ? goalX - 26 : goalX;
    // A fast ball at the goal: dive at its line instead of tracking.
    const diveY = incoming ? ball.y : trackY;
    const diveSpeed = incoming ? 360 : AI.keeperSpeed;
    moveToward(player, targetX, diveY, diveSpeed, dt);
    applyVelocity(player, dt);
    if (player.tackleTimer > 0) player.tackleTimer -= dt;
    if (player.hasBall) return distributeKeeper(player, match, dt);
    // A winded keeper (just tackled) cannot snatch it straight back.
    if (player.tackleTimer <= 0 && carrier && carrier.team === 'home' && Math.hypot(player.x - ball.x, player.y - ball.y) < 46 && ball.z < 24) {
      player.hasBall = true;
      carrier.hasBall = false;
    }
    return null;
  }
  if (player.hasBall) {
    const goalX = PITCH.x - GOAL.depth;
    const goalY = PITCH.y + PITCH.height / 2;
    const distGoal = Math.hypot(goalX - player.x, goalY - player.y);
    const angle = Math.atan2(Math.abs(goalY - player.y), Math.abs(goalX - player.x));
    const pressure = nearestOpponentDistance(match.squads, 'away', player.x, player.y);
    if (distGoal < AI.shootRange && angle < 1.1) {
      shootAt(player, ball, random);
      return 'shoot';
    }
    if (pressure < 110) {
      const target = pickPassTarget(match.squads, player, -1, (goalY - player.y) * 0.002);
      if (target && random.next() < 0.8) {
        passTo(player, target, ball);
        return 'pass';
      }
    }
    moveToward(player, goalX + 60, goalY + (player.y - goalY) * 0.4, topSpeed(player, pressure < 110), dt);
    applyVelocity(player, dt);
    spendStamina(player, pressure < 110, dt);
    return null;
  }
  if (!carrier && ball.vx === 0 && ball.vy === 0) {
    // Only the nearest Gold player goes for a dead ball; the rest hold shape.
    const chaser = nearestTo(match.squads, 'away', ball.x, ball.y);
    if (chaser === player) chaseLooseBall(player, ball, dt);
    else {
      const spot = formationSpot(player, ball, AI.supportShift);
      moveToward(player, spot.x, spot.y, topSpeed(player, false) * 0.85, dt);
      applyVelocity(player, dt);
    }
    return null;
  }
  if (carrier && carrier.team === 'home') {
    const presser = nearestTo(match.squads, 'away', carrier.x, carrier.y);
    const dist = Math.hypot(player.x - carrier.x, player.y - carrier.y);
    if (presser === player && dist < 320) {
      moveToward(player, carrier.x, carrier.y, topSpeed(player, true), dt);
      applyVelocity(player, dt);
      spendStamina(player, true, dt);
      tryTackle(player, carrier, ball);
      return null;
    }
    // Second defender cuts the passing lane; the rest hold shape.
    const spot = formationSpot(player, ball, AI.supportShift);
    moveToward(player, spot.x, spot.y, topSpeed(player, false) * 0.85, dt);
    applyVelocity(player, dt);
    spendStamina(player, false, dt);
    return null;
  }
  const spot = formationSpot(player, ball, AI.supportShift);
  moveToward(player, spot.x, spot.y, topSpeed(player, false) * 0.85, dt);
  applyVelocity(player, dt);
  spendStamina(player, false, dt);
  return null;
}

/** The Ember keeper mirrors Gold's: track the ball, rush a close danger. */
export function stepKeeper(player, match, dt) {
  const ball = match.ball;
  const carrier = ballCarrier(match.squads);
  const centre = PITCH.y + PITCH.height / 2;
  // Ember defend the LEFT goal (they attack right).
  const goalX = PITCH.x + PLAYER.radius + 6;
  const trackY = centre + (ball.y - centre) * 0.42;
  const danger = ball.x < PITCH.x + 260 && ball.vx < -120;
  const incoming = ball.vx < -500 && ball.x < PITCH.x + 340;
  const targetX = danger ? goalX + 26 : goalX;
  // A fast ball at the goal: dive at its line instead of tracking.
  const diveY = incoming ? ball.y : trackY;
  const diveSpeed = incoming ? 360 : AI.keeperSpeed;
  moveToward(player, targetX, diveY, diveSpeed, dt);
  applyVelocity(player, dt);
  if (player.tackleTimer > 0) player.tackleTimer -= dt;
  if (player.hasBall) return distributeKeeper(player, match, dt);
  // A winded keeper (just tackled) cannot snatch it straight back.
  if (player.tackleTimer <= 0 && carrier && carrier.team === 'away' && Math.hypot(player.x - ball.x, player.y - ball.y) < 46 && ball.z < 24) {
    player.hasBall = true;
    carrier.hasBall = false;
  }
  return null;
}
