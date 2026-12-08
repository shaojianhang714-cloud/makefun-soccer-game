// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and full time.
//
// ?seed=N fixes the match randomness. ?shot=start|play|goal|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_PASS, ACTION_PAUSE, ACTION_RESTART, ACTION_SHOOT, createInput } from './input.js';
import { EVENT_FULLTIME, EVENT_GOAL, PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY, PHASE_TITLE, createMatch, kickoff, resetMatch, stepMatch } from './match.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const match = createMatch(createRandom(seed), audio);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startMatch() {
    audio.unlock();
    resetMatch(match);
    kickoff(match, 0);
    screen = SCREEN_PLAY;
    audio.whistle(1);
    announce('Playing. Sunset FC kick off.');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    announce(`Full time. Sunset ${match.score[0]}, Harbor ${match.score[1]}.`);
  }

  function readControl() {
    const actions = input.takeActions();
    const mouseShot = input.takeMouseShot();
    const [dx, dy] = input.direction();
    const mouse = input.mousePosition();
    return {
      actions,
      control: {
        dx,
        dy,
        sprint: input.sprinting(),
        pass: Boolean(actions & ACTION_PASS),
        shoot: Boolean(actions & ACTION_SHOOT),
        shootHeld: input.isShootHeld(),
        mouseX: mouseShot ? mouse.x : null,
        mouseY: mouseShot ? mouse.y : null,
      },
    };
  }

  function handleActions(actions) {
    if (actions & ACTION_RESTART) {
      resetMatch(match);
      screen = SCREEN_TITLE;
      announce('Golden Hour Street Soccer. Press Space or click to kick off.');
      return;
    }
    if (screen === SCREEN_TITLE && (actions & (ACTION_CONFIRM | ACTION_SHOOT))) startMatch();
    else if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (screen === SCREEN_OVER && (actions & (ACTION_CONFIRM | ACTION_SHOOT))) {
      startMatch();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const { actions, control } = readControl();
    handleActions(actions);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const events = stepMatch(match, STEP, control);
        accumulator -= STEP;
        if (events & EVENT_FULLTIME) {
          endMatch();
          break;
        }
        if (events & EVENT_GOAL) announce(match.banner);
        control.pass = false;
        control.shoot = false;
      }
    } else {
      accumulator = 0;
      if (screen === SCREEN_TITLE) stepMatch(match, STEP, { dx: 0, dy: 0, sprint: false, pass: false, shoot: false, shootHeld: false, mouseX: null, mouseY: null });
      else if (match.phase === PHASE_GOAL) stepMatch(match, STEP, { dx: 0, dy: 0, sprint: false, pass: false, shoot: false, shootHeld: false, mouseX: null, mouseY: null });
    }
    renderer.draw(match, screen, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Golden Hour Street Soccer. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
