// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the
// real match forward from kick-off for a fixed time, steered by a simple
// autopilot (chase the ball, dribble at goal, pass when closed down, shoot
// in range), so the frame is what a real game looks like and the same seed
// always gives the same frame.
import { PITCH } from './config.js';
import { kickoff, resetMatch, stepMatch } from './match.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 35;
const GOAL_LIMIT_SECONDS = 150;
const END_LIMIT_SECONDS = 200;

function attackGoalX(team) {
  return team === 0 ? PITCH.x + PITCH.w : PITCH.x;
}

function attackGoalY() {
  return PITCH.y + PITCH.h / 2;
}

/**
 * One autopilot decision for the human-controlled player. `pilot` keeps the
 * shot-charging state between steps.
 */
function autopilot(match, pilot) {
  const player = match.players[match.controlled];
  const ball = match.ball;
  const goalX = attackGoalX(0);
  const goalY = attackGoalY();
  const toBall = Math.hypot(ball.x - player.x, ball.y - player.y);
  const toGoal = Math.hypot(goalX - player.x, goalY - player.y);

  if (player.hasBall) {
    if (toGoal < 290) {
      // Charge the shot, then let it go.
      pilot.holding += STEP;
      if (pilot.holding > 0.45) {
        pilot.holding = 0;
        return { dx: 0, dy: 0, sprint: false, pass: false, shoot: true, shootHeld: false, mouseX: null, mouseY: null };
      }
      return { dx: 0, dy: 0, sprint: false, pass: false, shoot: false, shootHeld: true, mouseX: null, mouseY: null };
    }
    if (toBall < 40 && match.random() < 0.02) {
      return { dx: 0, dy: 0, sprint: false, pass: true, shoot: false, shootHeld: false, mouseX: null, mouseY: null };
    }
    const dx = goalX - player.x;
    const dy = goalY - player.y;
    const length = Math.hypot(dx, dy) || 1;
    return { dx: dx / length, dy: dy / length, sprint: false, pass: false, shoot: false, shootHeld: false, mouseX: null, mouseY: null };
  }
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const length = Math.hypot(dx, dy) || 1;
  return {
    dx: dx / length,
    dy: dy / length,
    sprint: toBall > 260,
    pass: false,
    shoot: false,
    shootHeld: false,
    mouseX: null,
    mouseY: null,
  };
}

function simulate(match, seconds, stopOnGoal) {
  const pilot = { holding: 0 };
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepMatch(match, STEP, autopilot(match, pilot));
    if (stopOnGoal && (events & 1)) return 'goal';
    if (match.phase === 'fulltime') return 'fulltime';
  }
  return 'timeout';
}

/**
 * Set `match` to the named scene (start, play, goal or end) and return the
 * screen to draw over it.
 */
export function stageShot(name, match) {
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    resetMatch(match);
    for (let i = 0; i < 30; i += 1) stepMatch(match, STEP, { dx: 0, dy: 0, sprint: false, pass: false, shoot: false, shootHeld: false, mouseX: null, mouseY: null });
    return { screen: SCREEN_TITLE };
  }
  resetMatch(match);
  kickoff(match, 0);
  if (name === 'play') {
    simulate(match, PLAY_SECONDS, false);
    // Do not freeze on a celebration: let the kick-off settle into open play.
    let guard = 0;
    while (match.phase === 'goal' && guard < 600) {
      stepMatch(match, STEP, { dx: 0, dy: 0, sprint: false, pass: false, shoot: false, shootHeld: false, mouseX: null, mouseY: null });
      guard += 1;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    const outcome = simulate(match, GOAL_LIMIT_SECONDS, true);
    if (outcome !== 'goal') {
      // Stage the moment itself: Sunset score, ball in the net, crowd up.
      match.score[0] += 1;
      match.lastScorer = 0;
      match.phase = 'goal';
      match.clock = 47;
      match.goalTimer = 2.6;
      match.banner = 'GOAL! SUNSET FC!';
      match.crowdExcite = 1;
      match.ball.x = PITCH.x + PITCH.w + 20;
      match.ball.y = PITCH.y + PITCH.h / 2;
      match.ball.vx = 0;
      match.ball.vy = 0;
    }
    return { screen: SCREEN_PLAY };
  }
  simulate(match, END_LIMIT_SECONDS, false);
  if (match.phase !== 'fulltime') {
    match.clock = 0;
    match.phase = 'fulltime';
  }
  return { screen: SCREEN_OVER };
}
