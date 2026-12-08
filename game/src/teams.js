// The two clubs and their 5-a-side shapes: a keeper, two defenders and two
// forwards. Formation slots are fractions of the pitch; the home side's
// slots face right, the away side's are mirrored. Names and kits are original.

import { PITCH, TEAMS } from './config.js';

/** Role, slot (0..1 across the pitch, 0..1 down it) and shirt number. */
const SHAPE = [
  { role: 'keeper', slot: [0.06, 0.5], number: 1 },
  { role: 'defender', slot: [0.28, 0.28], number: 2 },
  { role: 'defender', slot: [0.28, 0.72], number: 3 },
  { role: 'forward', slot: [0.55, 0.32], number: 9 },
  { role: 'forward', slot: [0.55, 0.68], number: 10 },
];

/** Original surnames, one per shirt, in SHAPE order: keeper, defenders, forwards. */
const NAMES = {
  home: ['ASH', 'OKAFOR', 'MARLOW', 'DUBE', 'RIVERA'],
  away: ['KOVAC', 'FERRO', 'LINDQVIST', 'SOLANO', 'VOSS'],
};

/** The spot a player holds, shifted toward the ball so the shape breathes. */
export function formationSpot(player, ball, shift) {
  const attack = TEAMS[player.team].attack;
  const sx = attack === 1 ? player.slot[0] : 1 - player.slot[0];
  const anchorX = PITCH.x + sx * PITCH.width;
  const anchorY = PITCH.y + player.slot[1] * PITCH.height;
  const ballPull = player.role === 'keeper' ? 0.06 : shift;
  return {
    x: anchorX + (ball.x - anchorX) * ballPull,
    y: anchorY + (ball.y - anchorY) * (player.role === 'keeper' ? 0.55 : ballPull),
  };
}

/** Build both squads fresh for a match. */
export function createSquads() {
  const squads = {};
  for (const key of ['home', 'away']) {
    const team = TEAMS[key];
    squads[key] = SHAPE.map((shape, index) => {
      const sx = team.attack === 1 ? shape.slot[0] : 1 - shape.slot[0];
      return {
        team: key,
        role: shape.role,
        number: shape.number,
        name: NAMES[key][index],
        goals: 0,
        slot: [shape.slot[0], shape.slot[1]],
        x: PITCH.x + sx * PITCH.width,
        y: PITCH.y + shape.slot[1] * PITCH.height,
        vx: 0,
        vy: 0,
        face: team.attack,
        stamina: 100,
        tackleTimer: 0,
        hasBall: false,
        controlled: false,
        speedBoost: 0,
      };
    });
  }
  return squads;
}
