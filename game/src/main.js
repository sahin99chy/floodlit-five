// Floodlit Five: boot and the one loop. Input is read every frame, the match
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the renderer paints what is there. The game moves between four screens:
// title, play, paused and full time.
//
// ?seed=N fixes the match. ?shot=kickoff|play|goal|fulltime (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, DIFFICULTY, PITCH, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createCrowd, celebrate, stepCrowd } from './crowd.js';
import { createMatch, EVENT_FULLTIME, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, startMatch, stepMatch } from './match.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { difficultyBoxes } from './hud.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const match = createMatch(random);
const crowd = createCrowd(random);
const renderer = createRenderer(canvas);
const audio = createAudio();
match.toLogical = (x, y) => renderer.toLogical(x, y);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, match, crowd);
  let painted = 0;
  function paint() {
    renderer.draw({ match, crowd, time: crowd.time }, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  function announce(message) {
    status.textContent = message;
  }

  function handleMatchEvents() {
    for (const event of match.events) {
      if (event === 'goal') {
        audio.cheer();
        const goalX = match.goalScorer === 'home' ? PITCH.x + PITCH.width : PITCH.x;
        celebrate(crowd, goalX, PITCH.y + PITCH.height / 2);
        announce(match.commentary);
      } else if (event === 'save') {
        audio.save();
        announce(match.commentary);
      } else if (event === 'whistle') {
        audio.whistle(match.screen === SCREEN_OVER);
      } else if (event === 'pass') {
        audio.pass();
      } else if (event === 'shoot') {
        audio.kick(0.8);
      } else if (event === 'tackle') {
        audio.kick(0.4);
      } else if (event === 'kickoff') {
        audio.whistle(false);
      }
    }
    match.events.length = 0;
  }

  function startGame() {
    audio.unlock();
    startMatch(match, match.difficulty);
    screen = SCREEN_PLAY;
    announce('Playing. Ember versus Gold, two minutes.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (match.scoreHome > best) {
      best = match.scoreHome;
      saveBest(best);
    }
    announce(`Full time. Ember ${match.scoreHome}, Gold ${match.scoreAway}.`);
  }

  function handleActions() {
    // Difficulty pick on the title screen: keys 1/2/3, or a click on a box.
    if (screen === SCREEN_TITLE) {
      const picked = input.takeDifficulty();
      if (picked) {
        match.difficulty = picked;
        match.ai = { ...DIFFICULTY[picked] };
        audio.click();
        announce(`${DIFFICULTY[picked].label} difficulty. Press Space to kick off.`);
      }
      const click = input.takeClick();
      if (click) {
        const point = match.toLogical(click.x, click.y);
        for (const box of difficultyBoxes()) {
          if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) {
            match.difficulty = box.key;
            match.ai = { ...DIFFICULTY[box.key] };
            audio.click();
            announce(`${DIFFICULTY[box.key].label} difficulty. Press Space to kick off.`);
          }
        }
      }
    }
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    const result = stepMatch(match, input, STEP);
    handleMatchEvents();
    if (result === EVENT_FULLTIME) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    handleActions();
    if (match.commentaryTimer > 0) match.commentaryTimer -= dt;
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    stepCrowd(crowd, dt);
    crowd.time = time;
    renderer.draw({ match, crowd, time }, best);
  }

  // Leaving the tab pauses a running game rather than letting Gold score unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Floodlit Five. Press Space to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
