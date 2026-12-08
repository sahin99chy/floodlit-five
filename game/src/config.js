// Floodlit Five: every tuning number, colour and name in one place.
// The pitch is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
//
// Design system (ui-ux-pro-max, Vibrant & Block-based): team red #DC2626,
// championship gold #FBBF24, warm dusk stadium, vivid striped grass. No navy,
// no flat AI-looking backdrop: the ground is a living stadium at sunset.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The marked pitch, inside the stands. Goals sit on the left and right ends. */
export const PITCH = { x: 96, y: 118, width: 1088, height: 484 };
export const GOAL = { mouth: 148, depth: 36, post: 7 };

/** One match: two minutes of play, then the full-time whistle. */
export const MATCH_SECONDS = 120;

export const PLAYER = {
  radius: 15,
  walkSpeed: 255,
  sprintSpeed: 350,
  accel: 2600,
  tackleRange: 30,
  tackleCooldown: 0.9,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 15,
  lowStaminaSpeed: 0.78,
};

export const BALL = {
  radius: 9,
  friction: 0.62,
  stopSpeed: 6,
  maxSpeed: 980,
  dribbleGap: 22,
  passSpeed: 520,
  shotSpeed: 920,
  shotLift: 150,
  gravity: 640,
  shotErrorBase: 10,
  shotErrorDist: 26,
};

export const PASS = {
  lead: 0.35,
  maxRange: 620,
  receiveRadius: 34,
};

export const AI = {
  pressRange: 190,
  shootRange: 380,
  shootAngle: 0.55,
  supportShift: 0.35,
  keeperRush: 130,
  keeperSpeed: 235,
  keeperTrack: 0.5,
  keeperDiveRange: 340,
  keeperDiveSpeed: 380,
  keeperRushOut: 30,
};

export const PALETTE = {
  duskTop: '#2a0e1c',
  duskMid: '#7a2a1e',
  duskHorizon: '#ff7a2f',
  stand: '#1d1216',
  standRoof: '#120a0e',
  floodlight: '#fff3c4',
  grassA: '#37a657',
  grassB: '#2e9448',
  line: '#f4f8f0',
  homeShirt: '#dc2626',
  homeTrim: '#ffffff',
  awayShirt: '#f5b301',
  awayTrim: '#241a05',
  ball: '#ffffff',
  ballPatch: '#191410',
  panel: '#17110d',
  panelEdge: '#ff6b1a',
  text: '#fff7ed',
  muted: '#e8b48f',
  gold: '#ffc21c',
  orange: '#ff6b1a',
  green: '#4ade80',
};

export const FONT_DISPLAY = '"Arial Black", "Archivo Black", "Segoe UI", sans-serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const DIFFICULTY = {
  amateur: { label: 'AMATEUR', key: '1', keeperSpeed: 0.72, shootRange: 0.8, pressRange: 0.8, oppSpeed: 0.85, shotError: 1.4 },
  pro: { label: 'PRO', key: '2', keeperSpeed: 1, shootRange: 1, pressRange: 1, oppSpeed: 1, shotError: 1 },
  legend: { label: 'LEGEND', key: '3', keeperSpeed: 1.25, shootRange: 1.15, pressRange: 1.15, oppSpeed: 1.06, shotError: 0.8 },
};
export const DIFFICULTY_ORDER = ['amateur', 'pro', 'legend'];

/** The two original clubs. Ember attack right, Gold attack left. */
export const TEAMS = {
  home: { key: 'home', name: 'EMBER', full: 'Ember Rovers', shirt: '#dc2626', trim: '#ffffff', attack: 1 },
  away: { key: 'away', name: 'GOLD', full: 'Golden Arrows', shirt: '#f5b301', trim: '#241a05', attack: -1 },
};

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'floodlit-five.best';
