// The screenshot scenes behind ?shot=kickoff|play|goal|fulltime. Each one plays
// the real match forward from a fresh world for a fixed stretch, steered by a
// simple autopilot (chase the ball, dribble at goal, hold Space to shoot in
// range), so the frame is what a real game looks like and the same seed always
// gives the same frame. The goal scene is a staged set piece: a forward's shot
// from the edge of the box, finished by the ball's own physics.

import { GOAL, PITCH, STEP } from './config.js';
import { kickBall } from './ball.js';
import { celebrate, stepCrowd } from './crowd.js';
import { EVENT_FULLTIME, EVENT_GOAL, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, resultText, setCommentary, startMatch, stepMatch } from './match.js';

const SAMPLE = STEP;

/** A fake input that plays the match: chase, dribble, shoot in range. */
function createAutopilot(match) {
  let held = false;
  let pressEdge = false;
  let releaseEdge = false;
  let holdTime = 0;

  function toward(x, y) {
    const c = match.controlled;
    const dx = x - c.x;
    const dy = y - c.y;
    const length = Math.hypot(dx, dy);
    if (length < 4) return { x: 0, y: 0 };
    return { x: dx / length, y: dy / length };
  }

  return {
    // Pure: answering which way to run must never start a shot. The hold
    // starts in tick() alone, or a frame that also asks the direction (the
    // pass-target marker does) would re-arm the shot on its release step
    // and turn every shot into a pass.
    direction() {
      const c = match.controlled;
      if (!c) return { x: 0, y: 0 };
      const goalX = PITCH.x + PITCH.width;
      const goalY = PITCH.y + PITCH.height / 2;
      if (c.hasBall) return toward(goalX, goalY);
      return toward(match.ball.x, match.ball.y);
    },
    sprinting() {
      const c = match.controlled;
      if (!c) return false;
      return !c.hasBall && Math.hypot(match.ball.x - c.x, match.ball.y - c.y) > 200;
    },
    passHeld() {
      return held;
    },
    takePassPress() {
      const value = pressEdge;
      pressEdge = false;
      return value;
    },
    takePassRelease() {
      const value = releaseEdge;
      releaseEdge = false;
      return value;
    },
    takeClick() {
      return null;
    },
    takeActions() {
      return 0;
    },
    /** Advance the hold; release the shot once it is charged. Also the one
        place a hold starts: in range with the ball, start charging. */
    tick(dt) {
      const c = match.controlled;
      if (c && c.hasBall && !held) {
        const goalX = PITCH.x + PITCH.width;
        const goalY = PITCH.y + PITCH.height / 2;
        if (Math.hypot(goalX - c.x, goalY - c.y) < 380) {
          held = true;
          pressEdge = true;
          holdTime = 0;
        }
      }
      if (held) {
        holdTime += dt;
        if (holdTime > 0.28) {
          held = false;
          releaseEdge = true;
        }
      }
    },
  };
}

/** Drain the match's event queue; a goal fires the crowd. */
function drainEvents(match, crowd) {
  for (const event of match.events) {
    if (event === 'goal') {
      const goalX = match.goalScorer === 'home' ? PITCH.x + PITCH.width : PITCH.x;
      celebrate(crowd, goalX, PITCH.y + PITCH.height / 2);
    }
  }
  match.events.length = 0;
}

function stepWorld(match, crowd, input, dt) {
  if (input) input.tick(dt);
  const result = stepMatch(match, input, dt);
  stepCrowd(crowd, dt);
  drainEvents(match, crowd);
  return result;
}

/**
 * Set `match` and `crowd` to the named scene and return the screen to draw
 * and the best Ember score to show.
 */
export function stageShot(name, match, crowd) {
  if (name === 'kickoff' || !name) {
    // Title over the lined-up pitch, crowd already bouncing.
    for (let i = 0; i < 30; i += 1) stepCrowd(crowd, SAMPLE);
    return { screen: SCREEN_TITLE, best: 0 };
  }

  startMatch(match);
  const pilot = createAutopilot(match);

  if (name === 'play') {
    for (let i = 0; i < 12 / SAMPLE; i += 1) {
      if (stepWorld(match, crowd, pilot, SAMPLE) === EVENT_FULLTIME) break;
    }
    return { screen: SCREEN_PLAY, best: match.scoreHome };
  }

  if (name === 'goal') {
    // Set piece: the number 10's shot from the edge of the box, far corner,
    // keeper pinned to the near post by the angle. The ball's own physics
    // and the goal detection finish it.
    const shooter = match.squads.home[4];
    shooter.x = PITCH.x + PITCH.width - 210;
    shooter.y = PITCH.y + PITCH.height / 2 + 40;
    shooter.hasBall = false;
    // The kickoff taker still holds the ball from startMatch: free it.
    for (const key of ['home', 'away']) {
      for (const player of match.squads[key]) player.hasBall = false;
    }
    const keeper = match.squads.away[0];
    keeper.y = PITCH.y + PITCH.height / 2 - GOAL.mouth / 2 + 6;
    match.ball.x = shooter.x + 60;
    match.ball.y = shooter.y;
    match.ball.vx = 0;
    match.ball.vy = 0;
    const aimY = PITCH.y + PITCH.height / 2 + GOAL.mouth * 0.3;
    match.lastShooter = shooter;
    kickBall(match.ball, PITCH.x + PITCH.width + 40 - match.ball.x, aimY - match.ball.y, 880, 120, 'home');
    let scored = false;
    for (let i = 0; i < 4 / SAMPLE && !scored; i += 1) {
      if (stepWorld(match, crowd, pilot, SAMPLE) === EVENT_GOAL) scored = true;
    }
    // Let the banner and confetti bloom before the frame.
    for (let i = 0; i < 0.7 / SAMPLE; i += 1) stepWorld(match, crowd, pilot, SAMPLE);
    return { screen: SCREEN_PLAY, best: match.scoreHome };
  }

  if (name === 'fulltime') {
    // A whole match, fast-forwarded with the autopilot at the wheel. The cap
    // is generous: every goal freezes the clock for the banner and kickoff,
    // so a high-scoring match needs far more than 120 seconds of steps.
    for (let i = 0; i < 300 / SAMPLE; i += 1) {
      if (stepWorld(match, crowd, pilot, SAMPLE) === EVENT_FULLTIME) break;
    }
    setCommentary(match, `FULL TIME — ${resultText(match)}.`);
    match.commentaryTimer = 99;
    return { screen: SCREEN_OVER, best: match.scoreHome };
  }

  return { screen: SCREEN_TITLE, best: 0 };
}
