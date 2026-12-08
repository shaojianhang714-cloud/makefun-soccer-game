// Everything the eye sees: the crowd, the pitch, the players, the ball, the
// scoreboard, and the title, goal and full-time screens.
import { BALL_RADIUS, GOAL, PITCH, PLAYER_RADIUS, TEAMS, VIEW } from './config.js';
import { createRandom } from './random.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_TITLE, clockText, controlledStamina } from './match.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CROWD_COLORS = ['#ff5d5d', '#ffd23e', '#5dff8f', '#5db4ff', '#ff9de2', '#ffffff', '#ff8c1a', '#c9c9c9'];

function makeCrowd(random, count, y0, y1) {
  const dots = [];
  for (let i = 0; i < count; i += 1) {
    dots.push({
      x: 20 + random() * (VIEW.width - 40),
      y: y0 + random() * (y1 - y0),
      r: 3 + random() * 3.5,
      color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
      phase: random() * Math.PI * 2,
    });
  }
  return dots;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const random = createRandom(20261208);
  const crowdTop = makeCrowd(random, 260, 14, 96);
  const crowdBottom = makeCrowd(random, 200, 826, 858);

  function drawCrowd(dots, time, excite) {
    for (const dot of dots) {
      const jump = excite > 0 ? Math.abs(Math.sin(time * 9 + dot.phase)) * excite * 12 : 0;
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y - jump, dot.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPitch() {
    // Mown stripes.
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
      ctx.fillRect(PITCH.x + (PITCH.w / 10) * i, PITCH.y, PITCH.w / 10, PITCH.h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
    ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(x0, PITCH.y + 150, 150 * dir, PITCH.h - 300);
      ctx.strokeRect(x0, PITCH.y + 265, 60 * dir, PITCH.h - 530);
      ctx.beginPath();
      ctx.arc(x0 + 105 * dir, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Corner arcs.
    for (const [cx, cy] of [
      [PITCH.x, PITCH.y],
      [PITCH.x + PITCH.w, PITCH.y],
      [PITCH.x, PITCH.y + PITCH.h],
      [PITCH.x + PITCH.w, PITCH.y + PITCH.h],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Goals: white posts and a net grid behind each line.
    const centreY = PITCH.y + PITCH.h / 2;
    for (const side of [0, 1]) {
      const gx = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
      const gw = GOAL.depth;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.min(gx, gx + gw), centreY - GOAL.mouth / 2, gw, GOAL.mouth);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(Math.min(gx, gx + gw) + (gw / 5) * i, centreY - GOAL.mouth / 2);
        ctx.lineTo(Math.min(gx, gx + gw) + (gw / 5) * i, centreY + GOAL.mouth / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(side === 0 ? PITCH.x : PITCH.x + PITCH.w, centreY - GOAL.mouth / 2);
      ctx.lineTo(side === 0 ? PITCH.x : PITCH.x + PITCH.w, centreY + GOAL.mouth / 2);
      ctx.stroke();
    }
  }

  function drawPlayers(match, time) {
    for (const player of match.players) {
      const team = TEAMS[player.team];
      const isControlled = match.players[match.controlled] === player && match.phase !== PHASE_TITLE;
      // Shadow, then the kit circle with its number.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(player.x + 3, player.y + 5, PLAYER_RADIUS, PLAYER_RADIUS * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = team.color;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (isControlled) {
        ctx.strokeStyle = '#ffe14d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x, player.y, PLAYER_RADIUS + 6 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffe14d';
        ctx.beginPath();
        ctx.moveTo(player.x, player.y - PLAYER_RADIUS - 16);
        ctx.lineTo(player.x - 7, player.y - PLAYER_RADIUS - 26);
        ctx.lineTo(player.x + 7, player.y - PLAYER_RADIUS - 26);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(player.number), player.x, player.y + 0.5);
      if (player.hasBall) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(player.name, player.x, player.y - PLAYER_RADIUS - 8);
      }
    }
  }

  function drawBall(match) {
    const ball = match.ball;
    // Shadow stays on the grass; the ball rises above it on a shot.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 4, BALL_RADIUS, BALL_RADIUS * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const lift = ball.z;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(ball.x - 2, ball.y - lift - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x + 3, ball.y - lift + 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(match) {
    const cx = VIEW.width / 2;
    ctx.fillStyle = 'rgba(10,20,14,0.85)';
    roundRect(cx - 260, 12, 520, 84, 10);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = TEAMS[0].kit;
    ctx.fillText(TEAMS[0].short, cx - 190, 38);
    ctx.fillStyle = TEAMS[1].kit;
    ctx.fillText(TEAMS[1].short, cx + 190, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`${match.score[0]}  –  ${match.score[1]}`, cx, 38);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(clockText(match), cx - 110, 76);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#cfe8d4';
    ctx.fillText(match.phase === PHASE_FULLTIME ? 'FULL TIME' : 'GOLDEN HOUR CUP · 2:00', cx + 110, 76);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHud(match) {
    // Stamina of the controlled player, and the shot-charge bar.
    const stamina = controlledStamina(match);
    ctx.fillStyle = 'rgba(10,20,14,0.85)';
    roundRect(70, 828, 260, 46, 8);
    ctx.fill();
    ctx.fillStyle = '#cfe8d4';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('STAMINA', 84, 844);
    ctx.fillStyle = '#1d5c31';
    ctx.fillRect(84, 856, 200, 8);
    ctx.fillStyle = stamina > 25 ? '#5dff8f' : '#ff5d5d';
    ctx.fillRect(84, 856, 200 * (stamina / 100), 8);
    if (match.charge > 0) {
      ctx.fillStyle = 'rgba(10,20,14,0.85)';
      roundRect(950, 828, 260, 46, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe14d';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('SHOT POWER', 964, 844);
      ctx.fillStyle = '#3a2b00';
      ctx.fillRect(964, 856, 200, 8);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(964, 856, 200 * match.charge, 8);
    }
    ctx.fillStyle = 'rgba(10,20,14,0.85)';
    roundRect(340, 862, 600, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#e8f5ec';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows move · SHIFT sprint · X pass · SPACE hold to shoot, click to aim · R restart', VIEW.width / 2, 878);
  }

  function overlay(title, lines) {
    ctx.fillStyle = 'rgba(8,18,12,0.58)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(title, VIEW.width / 2, 330);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 420 + i * 38));
  }

  return {
    draw(match, screen, time) {
      ctx.fillStyle = '#0e2f1a';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      drawCrowd(crowdTop, time, match.crowdExcite);
      drawCrowd(crowdBottom, time, match.crowdExcite);
      drawPitch();
      drawPlayers(match, time);
      drawBall(match);
      drawScoreboard(match);
      if (screen === SCREEN_PLAY) drawHud(match);
      if (match.phase === PHASE_GOAL && match.banner) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 72px sans-serif';
        ctx.fillStyle = '#ffe14d';
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 10;
        ctx.strokeText(match.banner, VIEW.width / 2, 430);
        ctx.fillText(match.banner, VIEW.width / 2, 430);
        ctx.font = '24px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('The crowd is on its feet!', VIEW.width / 2, 500);
      }
      if (screen === SCREEN_TITLE) {
        overlay('GOLDEN HOUR', ['STREET SOCCER', '', 'Sunset FC vs Harbor FC — five a side, two minutes,', 'pass, sprint and shoot under the floodlights.', '', 'Press SPACE or click to kick off']);
      } else if (screen === SCREEN_OVER) {
        const winner = match.score[0] > match.score[1] ? 'SUNSET FC WIN!' : match.score[1] > match.score[0] ? 'HARBOR FC WIN!' : 'A DRAW UNDER THE LIGHTS!';
        overlay('FULL TIME', [`${TEAMS[0].short} ${match.score[0]} – ${match.score[1]} ${TEAMS[1].short}`, winner, '', 'Press R to play again']);
      } else if (screen === SCREEN_PAUSED) {
        overlay('PAUSED', ['Press P or SPACE to resume']);
      }
    },
  };
}
