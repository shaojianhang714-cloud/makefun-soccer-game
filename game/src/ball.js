// The ball: rolling friction, shots that rise off the grass, bounces off the
// posts and the touchlines, and the goal-line test.
import { BALL, BALL_RADIUS, GOAL, PITCH } from './config.js';

export function createBall() {
  return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
}

export function placeBallAtCentre(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

/** Kick the ball toward (tx, ty) at `speed`, with a rising arc when `lift` is set. */
export function kickBall(ball, tx, ty, speed, lift = 0) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const length = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / length) * speed;
  ball.vy = (dy / length) * speed;
  ball.vz = lift;
}

/**
 * Advance the ball one step. Returns 'home' or 'away' when it crosses a goal
 * line inside the mouth, or null. The ball bounces off the posts, the
 * touchlines and the goal frame everywhere else.
 */
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  ball.vx *= Math.pow(BALL.friction, dt * 60);
  ball.vy *= Math.pow(BALL.friction, dt * 60);
  if (ballSpeed(ball) < BALL.stopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }

  const centreY = PITCH.y + PITCH.h / 2;
  const halfMouth = GOAL.mouth / 2;
  const inMouth = Math.abs(ball.y - centreY) < halfMouth - BALL_RADIUS;
  const leftLine = PITCH.x;
  const rightLine = PITCH.x + PITCH.w;

  // Inside the mouth the ball may cross the line: that is a goal. The net
  // stops it a ball-radius short of the frame's back, so the goal line is
  // the back of the net minus the ball's radius.
  if (inMouth && ball.x <= leftLine - GOAL.depth + BALL_RADIUS) return 'away';
  if (inMouth && ball.x >= rightLine + GOAL.depth - BALL_RADIUS) return 'home';
  // Inside the mouth there is no wall: the ball flies on into the net.
  // Outside the mouth the frame stops it: bounce off the goal line.
  if (!inMouth && ball.x < leftLine + BALL_RADIUS) {
    ball.x = leftLine + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (!inMouth && ball.x > rightLine - BALL_RADIUS) {
    ball.x = rightLine - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y < PITCH.y + BALL_RADIUS) {
    ball.y = PITCH.y + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_RADIUS) {
    ball.y = PITCH.y + PITCH.h - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}
