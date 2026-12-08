// The players: who they are, where they stand, how they move, and how the
// team without the ball — and the team with it — thinks.
import { BALL, FORMATION, PITCH, PLAYER_NUMBERS, PLAYER_NAMES, SPEED, STAMINA } from './config.js';

export function createPlayers() {
  const players = [];
  for (let team = 0; team < 2; team += 1) {
    for (let i = 0; i < FORMATION.length; i += 1) {
      const spot = FORMATION[i];
      const fx = team === 0 ? spot.x : 1 - spot.x;
      players.push({
        team,
        role: spot.role,
        number: PLAYER_NUMBERS[i],
        name: PLAYER_NAMES[i],
        homeX: PITCH.x + PITCH.w * fx,
        homeY: PITCH.y + PITCH.h * spot.y,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        stamina: STAMINA.max,
        hasBall: false,
        kickCooldown: 0,
      });
    }
  }
  return players;
}

/** Send every player back to their formation spot for a kick-off. */
export function resetPositions(players, ball) {
  for (const player of players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.hasBall = false;
    player.kickCooldown = 0;
  }
  // The two forwards stand off the centre spot so the kick-off is clean.
  players[3].x -= 40;
  players[4].x -= 40;
  players[8].x += 40;
  players[9].x += 40;
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
}

function clampToPitch(player) {
  player.x = Math.max(PITCH.x + 14, Math.min(PITCH.x + PITCH.w - 14, player.x));
  player.y = Math.max(PITCH.y + 14, Math.min(PITCH.y + PITCH.h - 14, player.y));
}

function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const length = Math.hypot(dx, dy);
  if (length < 2) return;
  player.x += (dx / length) * speed * dt;
  player.y += (dy / length) * speed * dt;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The nearest player of `team` to the ball. */
export function nearestToBall(players, team, ball) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of players) {
    if (player.team !== team) continue;
    const d = distance(player, ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best;
}

/** Which team, if any, has a player close enough to the slow ball to own it. */
export function possessingTeam(players, ball) {
  let best = null;
  let bestDistance = 30;
  for (const player of players) {
    const d = distance(player, ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best ? best.team : null;
}

/**
 * Move one AI player for a step. The carrier dribbles at the goal; the
 * nearest outfielders press the ball; the keeper guards the line; everyone
 * else holds shape and recovers stamina.
 */
export function stepPlayerAI(player, players, ball, dt, random) {
  const ownGoalX = player.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const attackGoalX = player.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  const attackGoalY = PITCH.y + PITCH.h / 2;
  const ballDistance = distance(player, ball);
  const owner = possessingTeam(players, ball);
  const myTeamHasBall = owner === player.team;

  if (player.role === 'GK') {
    // Guard the line, tracking the ball's height, and rush out for a loose ball.
    const guardX = ownGoalX + (player.team === 0 ? 34 : -34);
    const guardY = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.45;
    const ballToGoal = player.team === 0 ? ball.vx < 0 : ball.vx > 0;
    const distToLine = Math.abs(ball.x - ownGoalX);
    if (ballToGoal && distToLine < 170 && Math.hypot(ball.vx, ball.vy) > 250) {
      // Dive: cut across to where the ball will meet the goal line.
      const flight = distToLine / Math.max(1, Math.abs(ball.vx));
      const interceptY = ball.y + ball.vy * flight;
      const centreY = PITCH.y + PITCH.h / 2;
      const diveY = Math.max(centreY - 95, Math.min(centreY + 95, interceptY));
      moveToward(player, guardX, diveY, 330, dt);
    } else if (ballDistance < 120 && Math.abs(ball.vx) < 300) {
      moveToward(player, ball.x, ball.y, SPEED.keeper, dt);
    } else {
      moveToward(player, guardX, guardY, SPEED.keeper, dt);
    }
  } else if (myTeamHasBall && player.hasBall) {
    // The carrier dribbles toward goal, veering away from the nearest marker.
    const marker = nearestToBall(players, 1 - player.team, player);
    let targetX = attackGoalX;
    let targetY = attackGoalY;
    if (marker && distance(marker, player) < 60) {
      targetY += player.y < attackGoalY ? -90 : 90;
    }
    moveToward(player, targetX, targetY, SPEED.dribble, dt);
  } else if (myTeamHasBall) {
    // Support: push up into space ahead of the ball, staying onside of it.
    const ahead = player.team === 0 ? 120 : -120;
    const supportX = Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, ball.x + ahead * (player.role === 'FW' ? 1 : 0.4)));
    moveToward(player, supportX, player.homeY * 0.6 + ball.y * 0.4, SPEED.ai, dt);
  } else if (nearestToBall(players, player.team, ball) === player) {
    // Nearest outfielder presses the ball.
    moveToward(player, ball.x, ball.y, SPEED.ai, dt);
  } else {
    // Everyone else falls back toward their spot, between ball and own goal.
    const goalBias = player.team === 0 ? -60 : 60;
    const fallbackX = player.homeX * 0.65 + (ball.x + goalBias) * 0.35;
    moveToward(player, fallbackX, player.homeY * 0.7 + ball.y * 0.3, SPEED.ai * 0.8, dt);
  }

  if (player.kickCooldown > 0) player.kickCooldown -= dt;
  clampToPitch(player);
}

/**
 * Regenerate stamina for players not sprinting, drain it for the sprinter.
 * Returns the player's current top speed.
 */
export function playerSpeed(player, sprinting) {
  if (sprinting && player.stamina > 0) {
    player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrain * (1 / 60));
    return SPEED.sprint;
  }
  player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.recover * (1 / 60));
  if (player.stamina < STAMINA.low) return SPEED.walk * 0.85;
  return SPEED.walk;
}

/** A carrier's team-mate in the best passing lane: ahead, open, and onside. */
export function bestPassTarget(players, carrier) {
  let best = null;
  let bestScore = -Infinity;
  const attackDir = carrier.team === 0 ? 1 : -1;
  for (const player of players) {
    if (player.team !== carrier.team || player === carrier) continue;
    const forward = (player.x - carrier.x) * attackDir;
    const marker = nearestToBall(players, 1 - carrier.team, player);
    const space = marker ? Math.hypot(marker.x - player.x, marker.y - player.y) : 200;
    const score = forward * 1.2 + space - Math.hypot(player.x - carrier.x, player.y - carrier.y) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = player;
    }
  }
  return best;
}
