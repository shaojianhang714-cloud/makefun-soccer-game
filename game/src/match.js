// The match: kick-off, the clock, the score, goals, and full time. This is
// the state the renderer draws and the screenshot stager drives.
import { BALL, GOAL_CELEBRATION_SECONDS, MATCH_SECONDS, PITCH, SPEED, STAMINA } from './config.js';
import { ballSpeed, createBall, kickBall, placeBallAtCentre, stepBall } from './ball.js';
import { bestPassTarget, createPlayers, nearestToBall, playerSpeed, possessingTeam, resetPositions, stepPlayerAI } from './players.js';

export const EVENT_NONE = 0;
export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

export function createMatch(random, audio) {
  const match = {
    random,
    audio,
    players: createPlayers(),
    ball: createBall(),
    phase: PHASE_TITLE,
    clock: MATCH_SECONDS,
    score: [0, 0],
    banner: null,
    goalTimer: 0,
    crowdExcite: 0,
    controlled: 8,
    charge: 0,
    lastScorer: null,
    kickoffTeam: 0,
  };
  resetPositions(match.players, match.ball);
  return match;
}

/** Start a fresh match from the title screen. */
export function resetMatch(match) {
  match.score = [0, 0];
  match.clock = MATCH_SECONDS;
  match.phase = PHASE_TITLE;
  match.banner = null;
  match.crowdExcite = 0;
  match.charge = 0;
  match.lastScorer = null;
  match.kickoffTeam = 0;
  resetPositions(match.players, match.ball);
}

/** Put the ball at the centre and let `team` kick off. */
export function kickoff(match, team) {
  match.kickoffTeam = team;
  resetPositions(match.players, match.ball);
  placeBallAtCentre(match.ball);
  // The kicking team's forward stands on the ball.
  const forward = match.players[team === 0 ? 3 : 8];
  forward.x = match.ball.x - (team === 0 ? 24 : -24);
  forward.y = match.ball.y;
  match.phase = PHASE_PLAY;
  match.banner = null;
  match.goalTimer = 0;
}

function attackGoalOf(team) {
  return team === 0 ? { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h / 2 } : { x: PITCH.x, y: PITCH.y + PITCH.h / 2 };
}

function goalDistance(player, team) {
  const goal = attackGoalOf(team);
  return Math.hypot(goal.x - player.x, goal.y - player.y);
}

function controlledPlayer(match) {
  return match.players[match.controlled];
}

/** Pick the home player nearest the ball for the human to control. */
function updateControlled(match) {
  const nearest = nearestToBall(match.players, 0, match.ball);
  if (nearest) match.controlled = match.players.indexOf(nearest);
}

function glueBallToCarrier(match) {
  const ball = match.ball;
  // A keeper parries a fast ball heading for goal instead of catching it.
  for (const player of match.players) {
    if (player.role !== 'GK') continue;
    const towardOwnGoal = player.team === 0 ? ball.vx < 0 : ball.vx > 0;
    const near = Math.hypot(player.x - ball.x, player.y - ball.y) < 24;
    if (towardOwnGoal && near && ballSpeed(ball) > 250) {
      ball.vx = (player.team === 0 ? 300 : -300) + (match.random() - 0.5) * 120;
      ball.vy = (match.random() - 0.5) * 420;
      ball.vz = 70;
      match.audio.kick();
      return;
    }
  }
  if (ballSpeed(ball) > 320 || ball.z > 0) return;
  let carrier = null;
  let best = 30;
  for (const player of match.players) {
    const d = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (d < best) {
      best = d;
      carrier = player;
    }
  }
  for (const player of match.players) player.hasBall = false;
  if (carrier) {
    carrier.hasBall = true;
    const attackDir = carrier.team === 0 ? 1 : -1;
    ball.x = carrier.x + attackDir * 18;
    ball.y = carrier.y;
    ball.vx = 0;
    ball.vy = 0;
  }
}

function shootAtGoal(match, player, power) {
  const goal = attackGoalOf(player.team);
  // Aim for a corner, away from where the keeper stands.
  const corner = match.random() < 0.5 ? -1 : 1;
  const aimY = goal.y + corner * (55 + match.random() * 30);
  const speed = BALL.shotMin + (BALL.shotMax - BALL.shotMin) * power;
  kickBall(match.ball, goal.x, aimY, speed, BALL.rise * power);
  player.hasBall = false;
  player.kickCooldown = 0.4;
  match.audio.kick();
}

function passBall(match, player) {
  const target = bestPassTarget(match.players, player);
  if (!target) return;
  const leadX = target.x + (target.x - player.x) * 0.15;
  const leadY = target.y + (target.y - player.y) * 0.15;
  kickBall(match.ball, leadX, leadY, BALL.passSpeed, 0);
  player.hasBall = false;
  player.kickCooldown = 0.4;
  match.audio.kick();
}

function aiDecide(match, player, dt) {
  if (!player.hasBall || player.kickCooldown > 0) return;
  const distance = goalDistance(player, player.team);
  if (player.role === 'GK') {
    passBall(match, player);
    return;
  }
  if (distance < 300 && match.random() < dt * 0.9) {
    shootAtGoal(match, player, 0.45 + match.random() * 0.4);
    return;
  }
  if (match.random() < dt * 0.35) passBall(match, player);
}

/**
 * Advance the match one fixed step. `control` is the human input for this
 * step: { dx, dy, sprint, pass, shoot, shootHeld, mouseX, mouseY }.
 * Returns an event bitmask (EVENT_GOAL, EVENT_FULLTIME).
 */
export function stepMatch(match, dt, control) {
  if (match.phase === PHASE_TITLE || match.phase === PHASE_FULLTIME) {
    // Idle sway on the title screen so the pitch is alive behind the text.
    for (const player of match.players) {
      player.x = player.homeX + Math.sin(match.clock * 2 + player.number) * 4;
    }
    return EVENT_NONE;
  }

  if (match.phase === PHASE_GOAL) {
    match.goalTimer -= dt;
    match.crowdExcite = Math.max(0, match.crowdExcite - dt * 0.3);
    if (match.goalTimer <= 0) kickoff(match, 1 - match.lastScorer);
    return EVENT_NONE;
  }

  // --- play phase ---
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = PHASE_FULLTIME;
    match.banner = null;
    match.audio.whistle(2);
    return EVENT_FULLTIME;
  }
  match.crowdExcite = Math.max(0, match.crowdExcite - dt * 0.08);

  updateControlled(match);
  const controlled = controlledPlayer(match);

  // The human's player: move, sprint, pass, or charge a shot.
  const speed = playerSpeed(controlled, control.sprint);
  if (control.dx !== 0 || control.dy !== 0) {
    controlled.x += control.dx * speed * dt;
    controlled.y += control.dy * speed * dt;
    controlled.x = Math.max(PITCH.x + 14, Math.min(PITCH.x + PITCH.w - 14, controlled.x));
    controlled.y = Math.max(PITCH.y + 14, Math.min(PITCH.y + PITCH.h - 14, controlled.y));
  }
  if (controlled.hasBall) {
    if (control.shootHeld) {
      match.charge = Math.min(1, match.charge + dt * 1.4);
    }
    if (control.pass) {
      passBall(match, controlled);
      match.charge = 0;
    } else if (control.shoot) {
      if (control.mouseX !== null && control.mouseY !== null) {
        const power = Math.max(0.25, match.charge);
        kickBall(match.ball, control.mouseX, control.mouseY, BALL.shotMin + (BALL.shotMax - BALL.shotMin) * power, BALL.rise * power);
        controlled.hasBall = false;
        controlled.kickCooldown = 0.4;
        match.audio.kick();
      } else {
        shootAtGoal(match, controlled, Math.max(0.25, match.charge));
      }
      match.charge = 0;
    }
  } else {
    match.charge = 0;
  }
  if (controlled.kickCooldown > 0) controlled.kickCooldown -= dt;

  // Everyone else thinks for themselves; the away carrier decides too.
  for (const player of match.players) {
    if (player === controlled) continue;
    stepPlayerAI(player, match.players, match.ball, dt, match.random);
    if (player.team === 1) aiDecide(match, player, dt);
  }

  glueBallToCarrier(match);
  const goal = stepBall(match.ball, dt);
  if (goal) {
    const scorer = goal === 'home' ? 0 : 1;
    match.score[scorer] += 1;
    match.lastScorer = scorer;
    match.phase = PHASE_GOAL;
    match.goalTimer = GOAL_CELEBRATION_SECONDS;
    match.banner = scorer === 0 ? 'GOAL! SUNSET FC!' : 'GOAL! HARBOR FC!';
    match.crowdExcite = 1;
    match.audio.cheer();
    match.audio.whistle(1);
    return EVENT_GOAL;
  }
  return EVENT_NONE;
}

/** "01:23" style clock for the scoreboard. */
export function clockText(match) {
  const seconds = Math.max(0, Math.ceil(match.clock));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

/** Stamina left for the player the human controls, 0..100. */
export function controlledStamina(match) {
  return Math.round(controlledPlayer(match).stamina);
}
