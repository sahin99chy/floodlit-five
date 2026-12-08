// The match: title, kickoff, play, goal celebration, full time. One file,
// one job: the clock, the score, who has the ball, the match stats and the
// commentary line, and when the match ends.
//
// Events the loop turns into sound and announcements: 'pass', 'shoot',
// 'goal', 'whistle', 'kickoff', 'tackle', 'save'.

import { DIFFICULTY, MATCH_SECONDS, PITCH } from './config.js';
import { createBall, centreBall, stepBall } from './ball.js';
import { createSquads } from './teams.js';
import {
  ballCarrier, carryBall, chargeLevel, nearestTo, pickPassTarget, stepControlled,
  stepKeeper, stepOpponent, stepTeammate, tryTackle,
} from './players.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;

/** One side's match stats: shots, shots on target, passes, tackles. */
export function freshStats() {
  return {
    home: { shots: 0, onTarget: 0, passes: 0, completed: 0, tackles: 0 },
    away: { shots: 0, onTarget: 0, passes: 0, completed: 0, tackles: 0 },
  };
}

/** The commentary line the HUD shows at the bottom of the screen. */
export function setCommentary(match, text) {
  match.commentary = text;
  match.commentaryTimer = 4.5;
}

/** The result line for the full-time panel. */
export function resultText(match) {
  if (match.scoreHome > match.scoreAway) return 'EMBER WIN THE NIGHT';
  if (match.scoreAway > match.scoreHome) return 'GOLD WIN THE NIGHT';
  return 'A DRAW UNDER THE LIGHTS';
}

/** Man of the match: most goals, then most shots on target; null on a scoreless draw. */
export function manOfTheMatch(match) {
  let best = null;
  for (const key of ['home', 'away']) {
    for (const player of match.squads[key]) {
      if (!best || player.goals > best.goals) best = player;
    }
  }
  return best && best.goals > 0 ? best : null;
}

export function createMatch(random) {
  const match = {
    random,
    squads: createSquads(),
    ball: createBall(),
    screen: SCREEN_TITLE,
    clock: MATCH_SECONDS,
    scoreHome: 0,
    scoreAway: 0,
    controlled: null,
    goalBanner: 0,
    goalScorer: null,
    goalScorerName: null,
    kickoffTimer: 0,
    goalFlash: 0,
    events: [],
    shotCharging: 0,
    lastEvent: null,
    difficulty: 'pro',
    ai: { ...DIFFICULTY.pro },
    stats: freshStats(),
    commentary: 'FLOODLIT FIVE — Ember Rovers vs Golden Arrows.',
    commentaryTimer: 99,
    passTarget: null,
    kickoffCarrier: null,
    lastShooter: null,
    lastSaveBy: null,
    possessionHome: 0,
    possessionAway: 0,
  };
  resetPositions(match);
  match.controlled = nearestTo(match.squads, 'home', match.ball.x, match.ball.y);
  match.controlled.controlled = true;
  return match;
}

/** Everyone back to their shape, ball on the spot, for a kickoff. */
export function resetPositions(match) {
  const fresh = createSquads();
  for (const key of ['home', 'away']) {
    for (let i = 0; i < match.squads[key].length; i += 1) {
      const keep = match.squads[key][i];
      const spot = fresh[key][i];
      keep.x = spot.x;
      keep.y = spot.y;
      keep.vx = 0;
      keep.vy = 0;
      keep.stamina = 100;
      keep.tackleTimer = 0;
      keep.hasBall = false;
      keep.charging = false;
      keep.chargeTime = 0;
      // Goals stay: a kickoff resets the shape, not the scorers.
    }
  }
  centreBall(match.ball);
}

function giveKickoff(match, team) {
  resetPositions(match);
  const taker = match.squads[team][3];
  taker.hasBall = true;
  taker.x = PITCH.x + PITCH.width / 2 - (team === 'home' ? 26 : -26);
  taker.y = PITCH.y + PITCH.height / 2;
  match.ball.x = taker.x + 20;
  match.ball.y = taker.y;
  match.kickoffTimer = 0.9;
  // The taker passes at once instead of dribbling into the press, so a
  // kickoff starts a move rather than an instant turnover.
  match.kickoffCarrier = taker;
  setCommentary(match, 'KICK OFF — play resumes.');
}

/** The highlighted Ember player: nearest outfield player to the ball, switching as play moves. */
function updateControlled(match) {
  let best = null;
  let bestDist = Infinity;
  for (const player of match.squads.home) {
    if (player.role === 'keeper') continue;
    const dist = Math.hypot(player.x - match.ball.x, player.y - match.ball.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  if (best && best !== match.controlled) {
    if (match.controlled) match.controlled.controlled = false;
    match.controlled = best;
    match.controlled.controlled = true;
  }
}

function stepPlay(match, input, dt) {
  const carrier = ballCarrier(match.squads);
  updateControlled(match);
  const click = input ? input.takeClick() : null;
  // main.js wires match.toLogical to the renderer's scale; without it a click is ignored.
  const clickPoint = click && match.toLogical ? match.toLogical(click.x, click.y) : null;

  // The pass target the HUD marks: where the controlled player would pass
  // if they tapped Space in the direction they are moving.
  if (match.controlled && match.controlled.hasBall && input) {
    const dir = input.direction();
    const dx = dir.x !== 0 || dir.y !== 0 ? dir.x : match.controlled.face;
    match.passTarget = pickPassTarget(match.squads, match.controlled, dx, dir.y);
  } else {
    match.passTarget = null;
  }

  // Possession: whoever holds the ball owns the second.
  if (carrier) {
    if (carrier.team === 'home') match.possessionHome += dt;
    else match.possessionAway += dt;
  }

  let event = null;
  for (const player of match.squads.home) {
    if (player.role === 'keeper') {
      event = stepKeeper(player, match, dt) || event;
      continue;
    }
    if (player === match.controlled) {
      if (input) event = stepControlled(player, match, input, dt, clickPoint) || event;
    } else {
      event = stepTeammate(player, match, dt) || event;
    }
  }
  for (const player of match.squads.away) {
    event = stepOpponent(player, match, dt, match.random) || event;
  }

  const holder = ballCarrier(match.squads);
  if (holder) {
    carryBall(holder, match.ball);
  } else {
    const scored = stepBall(match.ball, dt);
    if (scored) {
      onGoal(match, scored);
      return EVENT_GOAL;
    }
    // A loose ball near a player is trapped; the first touch wins it.
    // A ball flying away from a player at speed is not trappable by them:
    // without this, a passer re-traps their own pass on the next step, the
    // ball never leaving their feet.
    let trapped = false;
    const ballSpeed = Math.hypot(match.ball.vx, match.ball.vy);
    for (const key of ['home', 'away']) {
      for (const player of match.squads[key]) {
        const dist = Math.hypot(player.x - match.ball.x, player.y - match.ball.y);
        if (dist >= 26 || match.ball.z >= 24) continue;
        const flyingAway = ballSpeed > 150
          && (match.ball.x - player.x) * match.ball.vx + (match.ball.y - player.y) * match.ball.vy > 0;
        if (flyingAway) continue;
        player.hasBall = true;
        match.ball.vx = 0;
        match.ball.vy = 0;
        trapped = true;
        // A pass that finds its man counts as completed.
        if (match.ball.passTarget === player && match.ball.passTeam) {
          match.stats[match.ball.passTeam].completed += 1;
        }
        match.ball.passTarget = null;
        match.ball.passTeam = null;
        break;
      }
      if (trapped) break;
    }
  }

  // Tackles from the controlled player's run-through (fresh carrier: the
  // away loop above may have changed who has the ball).
  const currentCarrier = ballCarrier(match.squads);
  if (currentCarrier && currentCarrier.team === 'away' && match.controlled) {
    if (tryTackle(match.controlled, currentCarrier, match.ball, match)) event = 'tackle';
  }

  match.shotCharging = match.controlled ? chargeLevel(match.controlled) : 0;
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.screen = SCREEN_OVER;
    match.events.push('whistle');
    setCommentary(match, `FULL TIME — ${resultText(match)}.`);
    return EVENT_FULLTIME;
  }
  if (event) match.events.push(event);
  return 0;
}

function onGoal(match, side) {
  if (side === 'home') match.scoreHome += 1;
  else match.scoreAway += 1;
  match.goalScorer = side;
  const shooter = match.lastShooter && match.lastShooter.team === side ? match.lastShooter : null;
  if (shooter) shooter.goals += 1;
  match.goalScorerName = shooter ? `${shooter.name} ${shooter.number}` : null;
  match.goalBanner = 1.8;
  match.goalFlash = 1;
  match.events.push('goal');
  const scorerLine = shooter
    ? `GOAL! ${shooter.name} ${shooter.number} — ${side === 'home' ? 'Ember' : 'Gold'} lead ${match.scoreHome}-${match.scoreAway}.`
    : `GOAL! ${side === 'home' ? 'Ember' : 'Gold'} lead ${match.scoreHome}-${match.scoreAway}.`;
  setCommentary(match, scorerLine);
  // Kickoff goes to the team that conceded.
  match.kickoffTeam = side === 'home' ? 'away' : 'home';
}

export function stepMatch(match, input, dt) {
  if (match.screen !== SCREEN_PLAY) return 0;
  if (match.goalBanner > 0) {
    match.goalBanner -= dt;
    match.goalFlash = Math.max(0, match.goalFlash - dt * 1.4);
    if (match.goalBanner <= 0) {
      giveKickoff(match, match.kickoffTeam);
      match.events.push('kickoff');
    }
    // The crowd still bounces while the banner is up; the ball waits.
    return 0;
  }
  if (match.kickoffTimer > 0) {
    match.kickoffTimer -= dt;
    return 0;
  }
  return stepPlay(match, input, dt);
}

/** Start a fresh match from the title screen, at the chosen difficulty. */
export function startMatch(match, difficulty) {
  if (difficulty && DIFFICULTY[difficulty]) {
    match.difficulty = difficulty;
    match.ai = { ...DIFFICULTY[difficulty] };
  }
  match.squads = createSquads();
  match.ball = createBall();
  match.clock = MATCH_SECONDS;
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.goalBanner = 0;
  match.goalFlash = 0;
  match.goalScorerName = null;
  match.kickoffTimer = 0;
  match.events = [];
  match.stats = freshStats();
  match.passTarget = null;
  match.kickoffCarrier = null;
  match.lastShooter = null;
  match.lastSaveBy = null;
  match.possessionHome = 0;
  match.possessionAway = 0;
  resetPositions(match);
  const taker = match.squads.home[3];
  taker.hasBall = true;
  taker.x = PITCH.x + PITCH.width / 2 - 26;
  taker.y = PITCH.y + PITCH.height / 2;
  match.ball.x = taker.x + 20;
  match.ball.y = taker.y;
  match.controlled = nearestTo(match.squads, 'home', match.ball.x, match.ball.y);
  match.controlled.controlled = true;
  match.screen = SCREEN_PLAY;
  match.events.push('whistle');
  setCommentary(match, 'KICK OFF — Ember attack the right goal.');
}

/** Clock text, MM:SS, for the scoreboard. */
export function clockText(match) {
  const total = Math.max(0, Math.ceil(match.clock));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
