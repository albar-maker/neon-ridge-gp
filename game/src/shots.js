// Screenshot presets: deterministic scenes for the entry's screenshots.
// ?shot=menu   — title screen with mode / track / car pickers
// ?shot=race   — Grand Prix on Neon Ridge, mid-race, autopilot driving
// ?shot=garage — garage with upgrades and coin balance
// ?shot=results — finished race results table
import { TRACKS } from './tracks.js';
import { CARS } from './cars.js';
import { startRace, showScreen } from './game.js';
import { nearestIndex } from './physics.js';

export function applyShot(game, shot) {
  if (shot === 'menu') {
    game.save.coins = 340;
    return;
  }
  if (shot === 'garage') {
    game.save.coins = 340;
    game.save.upgrades = { engine: 1, grip: 2, nitro: 1 };
    showScreen(game, 'garage');
    return;
  }
  if (shot === 'race') {
    game.trackDef = TRACKS[1]; // Neon Ridge, night city
    game.carDef = CARS[0];
    startRace(game, { autopilot: true });
    // Skip the countdown and drop the field mid-race on lap 2, clear of hazards.
    const race = game.race;
    race.state = 'race'; race.time = 95; race.startTime = 0;
    race.oil = [];
    const n = race.track.pts.length;
    race.cars.forEach((car, i) => {
      // Player starts up front so the cover shows the fight for the lead.
      car.idx = Math.floor(n * 0.30) + (i === 0 ? 70 : i * 14);
      const p = race.track.pts[car.idx];
      car.x = p.x; car.y = p.y; car.angle = p.angle;
      car.speed = 450 - i * 12; car.lap = 2; car.lapStart = 40;
      car.progress = (car.lap - 1) * race.track.length + race.track.cum[car.idx];
      nearestIndex(race.track, car);
      if (i === 0) { car.item = 'turbo'; car.coins = 7; }
      if (i === 1) car.speed = 438;
      if (i === 2) car.speed = 428;
    });
    document.getElementById('hud-count').textContent = '';
    game.screen = 'race';
    document.getElementById('hud').classList.remove('hidden');
    return;
  }
  if (shot === 'results') {
    game.trackDef = TRACKS[1];
    game.carDef = CARS[0];
    startRace(game, { autopilot: true });
    const race = game.race;
    race.state = 'race'; race.time = 212; race.startTime = 0;
    const n = race.track.pts.length;
    race.cars.forEach((car, i) => {
      car.idx = Math.floor(n * 0.9) - i * 6;
      const p = race.track.pts[car.idx];
      car.x = p.x; car.y = p.y; car.angle = p.angle;
      car.speed = 300; car.lap = 3; car.lapStart = 170;
      car.bestLap = 62 + i * 2.4; car.finishTime = 198 + i * 3.1; car.finished = true;
      car.progress = 3 * race.track.length - i * 400;
      nearestIndex(race.track, car);
      if (i === 0) car.coins = 12;
    });
    // Finish the race for real so the results screen is the game's own output.
    game.screen = 'race';
    return;
  }
}
