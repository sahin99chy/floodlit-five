// The match: title, kickoff, play, goal celebration, full time. One file,
// one job: the clock, the score, who has the ball, and when the match ends.
//
// Events the loop turns into sound and announcements: 'pass', 'shoot',
// 'goal', 'whistle', 'kickoff', 'tackle', 'save'.

import { MATCH_SECONDS, PITCH } from './config.js';
import { createBall, centreBall, stepBall } from './ball.js';
import { createSquads } from './teams.js';
import {
  ballCarrier, carryBall, chargeLevel, nearestTo, stepControlled,
  stepKeeper, stepOpponent, stepTeammate, tryTackle,
} from './players.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;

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
    kickoffTimer: 0,
    goalFlash: 0,
    events: [],
    shotCharging: 0,
    lastEvent: null,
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
    let trapped = false;
    for (const key of ['home', 'away']) {
      for (const player of match.squads[key]) {
        const dist = Math.hypot(player.x - match.ball.x, player.y - match.ball.y);
        if (dist < 26 && match.ball.z < 24) {
          player.hasBall = true;
          match.ball.vx = 0;
          match.ball.vy = 0;
          trapped = true;
          break;
        }
      }
      if (trapped) break;
    }
  }

  // Tackles from the controlled player's run-through (fresh carrier: the
  // away loop above may have changed who has the ball).
  const currentCarrier = ballCarrier(match.squads);
  if (currentCarrier && currentCarrier.team === 'away' && match.controlled) {
    if (tryTackle(match.controlled, currentCarrier, match.ball)) event = 'tackle';
  }

  match.shotCharging = match.controlled ? chargeLevel(match.controlled) : 0;
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.screen = SCREEN_OVER;
    match.events.push('whistle');
    return EVENT_FULLTIME;
  }
  if (event) match.events.push(event);
  return 0;
}

function onGoal(match, side) {
  if (side === 'home') match.scoreHome += 1;
  else match.scoreAway += 1;
  match.goalScorer = side;
  match.goalBanner = 1.8;
  match.goalFlash = 1;
  match.events.push('goal');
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

/** Start a fresh match from the title screen. */
export function startMatch(match) {
  match.squads = createSquads();
  match.ball = createBall();
  match.clock = MATCH_SECONDS;
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.goalBanner = 0;
  match.goalFlash = 0;
  match.kickoffTimer = 0;
  match.events = [];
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
}

/** Clock text, MM:SS, for the scoreboard. */
export function clockText(match) {
  const total = Math.max(0, Math.ceil(match.clock));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
