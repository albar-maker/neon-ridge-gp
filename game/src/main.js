// Bootstrap: wire canvas, audio, input and the game loop; screenshot presets (?shot=...).
import { makeGame, startRace, update } from './game.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const minimap = document.getElementById('minimap');
const audio = makeAudio();
const input = makeInput();
const game = makeGame(canvas, minimap, audio, input);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshot mode: no sound, deterministic presets that jump straight into a scene.
  game.shotMode = shot;
  applyShot(game, shot);
}

// Debug handle: lets a play-tester inspect live state from the console.
window.NeonRidgeGP = game;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  try { update(game, dt); } catch (err) { console.error(err); document.getElementById('status').textContent = 'ERROR: ' + err.message; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
