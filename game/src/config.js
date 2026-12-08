// Golden Hour Street Soccer — tuning and layout constants.
// One file, one job: every number the rest of the game shares lives here.
export const VIEW = { width: 1280, height: 900 };

// The pitch sits between the crowd strips, with room for the scoreboard above
// it and the controls line below it.
export const PITCH = { x: 70, y: 120, w: 1140, h: 690 };
export const GOAL = { mouth: 190, depth: 34 };
export const PLAYER_RADIUS = 14;
export const BALL_RADIUS = 8;

// A full match lasts two minutes of playing time.
export const MATCH_SECONDS = 120;

// Movement speeds in pixels per second.
export const SPEED = {
  walk: 215,
  sprint: 305,
  ai: 195,
  keeper: 250,
  dribble: 185,
};

// Stamina: sprinting drains it, standing off the ball restores it.
export const STAMINA = { max: 100, sprintDrain: 34, recover: 16, low: 25 };

// Ball physics: rolling friction, shot power and how high a shot can rise.
export const BALL = {
  friction: 0.995,
  stopSpeed: 6,
  passSpeed: 520,
  shotMin: 430,
  shotMax: 880,
  rise: 300,
  gravity: 620,
};

// How long the GOAL banner stays up before the next kick-off.
export const GOAL_CELEBRATION_SECONDS = 2.6;

export const TEAMS = [
  { name: 'SUNSET FC', short: 'SUN', color: '#ff8c1a', dark: '#c85e00', kit: '#ffb347' },
  { name: 'HARBOR FC', short: 'HAR', color: '#2b6cff', dark: '#1743a8', kit: '#7aa5ff' },
];

// Formation spots, in pitch fractions (0..1 across, 0..1 down). Home attacks
// right, away attacks left, so the away spots are mirrored.
export const FORMATION = [
  { role: 'GK', x: 0.06, y: 0.5 },
  { role: 'DF', x: 0.28, y: 0.24 },
  { role: 'DF', x: 0.28, y: 0.76 },
  { role: 'FW', x: 0.58, y: 0.32 },
  { role: 'FW', x: 0.58, y: 0.68 },
];

export const PLAYER_NUMBERS = [1, 4, 3, 9, 10];
export const PLAYER_NAMES = ['Rui', 'Moss', 'Ivy', 'Kip', 'Sol'];
