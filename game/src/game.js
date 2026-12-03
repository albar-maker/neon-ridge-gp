// Game: screens, race setup, the per-frame update, HUD, standings and results.
import { TRACKS, sampleTrack, decorationSpots } from './tracks.js';
import { CARS, AI_NAMES, ITEMS, UPGRADES, upgradeBonus } from './cars.js';
import { makeCar, stepCar, aiInput, updateLap, collideCars, useItem, hazardCheck, nearestIndex } from './physics.js';
import { drawWorld, drawMinimap, spawnSmoke, spawnSparks, spawnFlame, makeParticles } from './render.js';
import { ensureAudio, engineSound, sfx, setMuted } from './audio.js';
import { onClick } from './input.js';
import { loadSave, storeSave, fmtTime } from './save.js';

export const MODES = [
  { id: 'gp', name: 'GRAND PRIX', desc: '6 cars, 3 laps. First across the line wins. Points for the podium.' },
  { id: 'tt', name: 'TIME TRIAL', desc: 'Just you and the clock. 3 laps, chase your best lap.' },
  { id: 'elim', name: 'ELIMINATION', desc: '6 cars. Last place each lap is knocked out. Survive to the end.' },
];

export function makeGame(canvas, minimap, audio, input) {
  const ctx = canvas.getContext('2d');
  const game = {
    canvas, ctx, minimap, audio, input,
    screen: 'menu', // menu | garage | howto | countdown | race | pause | results
    save: loadSave(),
    mode: MODES[0], trackDef: TRACKS[1], carDef: CARS[0],
    race: null, parts: makeParticles(),
    countdownT: 0, countShown: '', msg: '', msgT: 0,
    results: null, autopilot: false, shotMode: null,
    muted: false,
  };
  buildMenu(game);
  wireButtons(game);
  return game;
}

function el(id) { return document.getElementById(id); }
function show(id, on) { el(id).classList.toggle('hidden', !on); }
export function showScreen(game, name) {
  game.screen = name;
  show('menu', name === 'menu'); show('garage', name === 'garage'); show('howto', name === 'howto');
  show('results', name === 'results'); show('pause', name === 'pause');
  show('hud', name === 'countdown' || name === 'race' || name === 'pause');
  if (name === 'menu') refreshMenuCoins(game);
  if (name === 'garage') buildGarage(game);
}

function refreshMenuCoins(game) { el('menu-coins').textContent = game.save.coins; }

function buildMenu(game) {
  const mk = (listId, items, cur, pick) => {
    const list = el(listId); list.innerHTML = '';
    items.forEach((it) => {
      const b = document.createElement('button');
      b.className = 'opt' + (it.id === cur.id ? ' sel' : '');
      b.innerHTML = it.html;
      b.addEventListener('click', () => { pick(it); buildMenu(game); });
      list.appendChild(b);
    });
  };
  mk('mode-list', MODES.map((m) => ({ id: m.id, html: `<b>${m.name}</b><small>${m.desc}</small>` })), game.mode, (it) => { game.mode = MODES.find((m) => m.id === it.id); });
  mk('track-list', TRACKS.map((t) => ({ id: t.id, html: `<b>${t.name}</b><small>${t.tag}</small><span class="swatch" style="background:${t.asphalt};border-color:${t.edge}"></span>` })), game.trackDef, (it) => { game.trackDef = TRACKS.find((t) => t.id === it.id); });
  mk('car-list', CARS.map((c) => ({ id: c.id, html: `<b>${c.name}</b><small>${c.desc}</small><span class="swatch" style="background:${c.color}"></span><span class="bars">${c.bars}</span>` })), game.carDef, (it) => { game.carDef = CARS.find((c) => c.id === it.id); });
}

function buildGarage(game) {
  el('garage-coins').textContent = game.save.coins;
  const list = el('garage-list'); list.innerHTML = '';
  for (const u of UPGRADES) {
    const lvl = game.save.upgrades[u.id];
    const maxed = lvl >= 3;
    const cost = maxed ? null : u.costs[lvl];
    const div = document.createElement('div');
    div.className = 'panel';
    div.innerHTML = `<div class="upg"><div><b>${u.name} <span class="lvl">${'●'.repeat(lvl)}${'○'.repeat(3 - lvl)}</span></b><small>${u.desc}</small></div><button ${maxed || game.save.coins < cost ? 'disabled' : ''}>${maxed ? 'MAX' : 'BUY 🪙' + cost}</button></div>`;
    div.querySelector('button').addEventListener('click', () => {
      if (game.save.coins >= cost) {
        game.save.coins -= cost; game.save.upgrades[u.id]++; storeSave(game.save); sfx(game.audio, 'coin'); buildGarage(game);
      }
    });
    list.appendChild(div);
  }
}

function wireButtons(game) {
  onClick('btn-race', () => { ensureAudio(game.audio); startRace(game); });
  onClick('btn-garage', () => showScreen(game, 'garage'));
  onClick('btn-garage-back', () => showScreen(game, 'menu'));
  onClick('btn-how', () => showScreen(game, 'howto'));
  onClick('btn-how-back', () => showScreen(game, 'menu'));
  onClick('btn-again', () => startRace(game));
  onClick('btn-next-track', () => {
    const i = TRACKS.findIndex((t) => t.id === game.trackDef.id);
    game.trackDef = TRACKS[(i + 1) % TRACKS.length]; buildMenu(game); startRace(game);
  });
  onClick('btn-results-menu', () => showScreen(game, 'menu'));
  onClick('btn-resume', () => { game.input.paused = false; showScreen(game, 'race'); });
  onClick('btn-quit', () => { game.input.paused = false; showScreen(game, 'menu'); });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat) { game.muted = !game.muted; setMuted(game.audio, game.muted); }
    if (e.code === 'KeyR' && (game.screen === 'race' || game.screen === 'pause')) startRace(game);
    if (e.code === 'Enter' && game.screen === 'menu') startRace(game);
  });
}

// ---- Race setup ----
export function startRace(game, opts = {}) {
  const track = sampleTrack(game.trackDef);
  const bonus = upgradeBonus(game.save);
  const nCars = game.mode.id === 'tt' ? 1 : 6;
  const cars = [];
  const grid = [0, -46, 46, -92, 92, -138].slice(0, nCars);
  const laneOf = (i) => (i % 2 === 0 ? -34 : 34);
  for (let i = 0; i < nCars; i++) {
    const isPlayer = i === 0;
    const def = isPlayer ? game.carDef : CARS[(CARS.indexOf(game.carDef) + 1 + i) % CARS.length];
    const name = isPlayer ? 'YOU' : AI_NAMES[i - 1];
    const car = makeCar(def, track, (track.pts.length - Math.floor(grid[i] / 12 + 8)) % track.pts.length, laneOf(i), isPlayer, name);
    car.nitroMax = bonus.nitroMax; car.nitroRegen = bonus.nitroRegen; car.nitro = bonus.nitroMax;
    car.topMul = bonus.topMul; car.gripMul = bonus.gripMul;
    cars.push(car);
  }
  const race = {
    track, mode: game.mode, laps: game.mode.id === 'elim' ? 5 : game.trackDef.laps,
    cars, time: 0, startTime: 0, state: 'countdown', zoom: 0.62,
    coins: [], pads: [], oil: [], cones: [], decor: decorationSpots(track, 1234 + TRACKS.indexOf(game.trackDef) * 77, 90),
    eliminated: [], finishedOrder: [], lapFlash: 0,
  };
  // Coins along the racing line, item pads and cones spread around the lap.
  const n = track.pts.length;
  for (let k = 0; k < 26; k++) {
    const i = Math.floor((k / 26) * n);
    race.coins.push({ x: track.pts[i].x, y: track.pts[i].y, taken: false });
  }
  const padKinds = ['turbo', 'shield', 'oil'];
  for (let k = 0; k < 9; k++) {
    const i = Math.floor(((k + 0.5) / 9) * n);
    const p = track.pts[i];
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    race.pads.push({ x: p.x + nx * 34, y: p.y + ny * 34, color: { turbo: '#38e1ff', shield: '#7CFC9A', oil: '#c084fc' }[padKinds[k % 3]], kind: padKinds[k % 3], used: 0 });
  }
  for (let k = 0; k < 14; k++) {
    const i = Math.floor(((k + 0.3) / 14) * n);
    const p = track.pts[i];
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    const side = k % 2 ? 44 : -44;
    race.cones.push({ x: p.x + nx * side, y: p.y + ny * side, hit: false });
  }
  // Pre-place a few oil slicks for drama.
  for (let k = 0; k < 4; k++) {
    const i = Math.floor(((k + 0.7) / 4) * n);
    race.oil.push({ x: track.pts[i].x, y: track.pts[i].y, t: 999 });
  }
  game.race = race;
  game.parts = makeParticles();
  game.countdownT = 3.6; game.countShown = '';
  game.msg = ''; game.msgT = 0;
  game.autopilot = !!opts.autopilot;
  showScreen(game, 'countdown');
  el('status').textContent = `${game.mode.name} on ${game.trackDef.name}: ${nCars} cars, ${race.laps} laps.`;
}

function flashMsg(game, text, dur = 2.2) { game.msg = text; game.msgT = dur; }

function finishRace(game) {
  const race = game.race;
  const player = race.cars[0];
  const order = [...race.cars].sort((a, b) => (b.progress - a.progress) || ((a.finishTime || 1e9) - (b.finishTime || 1e9)));
  const pPos = order.indexOf(player) + 1;
  const won = pPos === 1;
  const coinsEarned = player.coins + (won ? 25 : pPos <= 3 ? 12 : 5);
  game.save.coins += coinsEarned; game.save.races++;
  if (won) game.save.wins++;
  const key = game.trackDef.id + ':' + game.mode.id;
  if (player.bestLap && (!game.save.bestLaps[key] || player.bestLap < game.save.bestLaps[key])) game.save.bestLaps[key] = player.bestLap;
  storeSave(game.save);
  sfx(game.audio, 'finish');
  game.results = { order, pPos, won, coinsEarned, player };
  el('results-title').textContent = won ? '🏆 YOU WIN!' : (game.mode.id === 'tt' ? '⏱ TIME TRIAL DONE' : `🏁 YOU FINISHED P${pPos}`);
  el('results-sub').textContent = `${game.mode.name} · ${game.trackDef.name} · ${race.laps} laps`;
  const rows = order.map((c, i) => {
    const t = c.finishTime ? fmtTime(c.finishTime) : 'DNF';
    const best = c.bestLap ? fmtTime(c.bestLap) : '—';
    return `<tr class="${c.isPlayer ? 'me' : ''}"><td>P${i + 1}</td><td>${c.isPlayer ? 'YOU' : c.name} · ${c.def.name}</td><td>${t}</td><td>Best ${best}</td></tr>`;
  }).join('');
  el('results-table').innerHTML = rows;
  el('results-stats').innerHTML = `Your best lap: <b>${fmtTime(player.bestLap)}</b> · Track best: <b>${fmtTime(game.save.bestLaps[key])}</b><br>Coins earned: <b>🪙 ${coinsEarned}</b> (total ${game.save.coins}) · Wins: <b>${game.save.wins}</b> / ${game.save.races} races`;
  showScreen(game, 'results');
}

// ---- Per-frame update ----
export function update(game, dt) {
  const race = game.race;
  if (!race) return;
  if (game.screen === 'pause') { if (!game.input.paused) showScreen(game, 'race'); return; }
  if (game.input.paused && game.screen === 'race') { showScreen(game, 'pause'); return; }
  if (game.screen === 'countdown') {
    game.countdownT -= dt;
    const n = Math.ceil(game.countdownT);
    const label = game.countdownT <= 0.6 ? 'GO!' : String(Math.max(1, n - 1));
    if (label !== game.countShown) {
      game.countShown = label;
      el('hud-count').textContent = label;
      sfx(game.audio, label === 'GO!' ? 'go' : 'count');
    }
    if (game.countdownT <= 0) {
      race.state = 'race'; race.startTime = 0; race.time = 0;
      for (const c of race.cars) { c.lapStart = 0; nearestIndex(race.track, c); }
      showScreen(game, 'race');
    }
    drawWorld(game.ctx, game.canvas.width, game.canvas.height, race, race.cars[0], game.parts, dt);
    return;
  }
  if (game.screen !== 'race') return;
  race.time += dt;
  const player = race.cars[0];
  const now = race.time;
  // Player input (or autopilot for screenshot mode).
  const pin = game.autopilot ? aiInput(player, race.track, player, dt) : {
    up: game.input.up, down: game.input.down, left: game.input.left, right: game.input.right,
    nitro: game.input.nitro && player.nitroMax > 0,
  };
  if (game.input.useItem) { game.input.useItem = false; const used = useItem(player, race); if (used) sfx(game.audio, used === 'turbo' ? 'boost' : 'pickup'); }
  for (const car of race.cars) {
    if (car.finished) continue;
    nearestIndex(race.track, car);
    const inp = car.isPlayer ? pin : aiInput(car, race.track, player, dt);
    stepCar(car, inp, race.track, dt, car.gripMul, car.topMul);
    updateLap(car, race.track, now, race);
    if (car.isPlayer && car.lap > 1 && car.lapFlash !== car.lap) { car.lapFlash = car.lap; sfx(game.audio, 'lap'); flashMsg(game, car.lap > race.laps ? '' : `LAP ${car.lap}/${race.laps}`); }
    const hz = hazardCheck(car, race, dt);
    if (hz === 'oil' && car.isPlayer) { sfx(game.audio, 'crash'); spawnSparks(game.parts, car.x, car.y); }
    if (hz === 'cone' && car.isPlayer) { sfx(game.audio, 'crash'); flashMsg(game, 'CONE!'); }
    // Item pads and coins.
    for (const p of race.pads) {
      if (p.used > now) continue;
      if (Math.hypot(car.x - p.x, car.y - p.y) < 34) {
        if (car.isPlayer) { sfx(game.audio, 'pickup'); flashMsg(game, `ITEM: ${ITEMS[p.kind].name}!`); }
        car.item = p.kind; p.used = now + 6;
      }
    }
    for (const c of race.coins) {
      if (!c.taken && Math.hypot(car.x - c.x, car.y - c.y) < 34) {
        c.taken = true; car.coins++;
        if (car.isPlayer) sfx(game.audio, 'coin');
      }
    }
    // Drift smoke + boost flame.
    if (Math.abs(car.speed) > 380 && car.offroad) spawnSmoke(game.parts, car.x, car.y, '#b9a06a');
    if (car.boost > 0) spawnFlame(game.parts, car.x, car.y, car.angle);
  }
  collideCars(race.cars);
  // Elimination mode: last place at each lap line is knocked out.
  if (race.mode.id === 'elim') {
    const alive = race.cars.filter((c) => !c.finished && !c.eliminated);
    const maxLap = Math.max(...alive.map((c) => c.lap));
    if (maxLap > (race.elimLap || 1) && alive.length > 1) {
      race.elimLap = maxLap;
      const last = [...alive].sort((a, b) => a.progress - b.progress)[0];
      last.eliminated = true; last.finished = true; last.finishTime = now;
      race.eliminated.push(last);
      if (last.isPlayer) { sfx(game.audio, 'eliminated'); flashMsg(game, 'ELIMINATED!'); }
      else flashMsg(game, `${last.name} ELIMINATED`);
    }
  }
  // Finish: player done, or everyone done / only one left in elimination.
  const alive = race.cars.filter((c) => !c.finished);
  if (player.finished || (race.mode.id === 'elim' && alive.length <= 1) || alive.length === 0) {
    if (!player.finished) { player.finished = true; player.finishTime = now; }
    for (const c of race.cars) if (!c.finished) { c.finished = true; c.finishTime = c.finishTime || now + 5; }
    finishRace(game);
    return;
  }
  // Particles.
  for (const p of game.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  game.parts = game.parts.filter((p) => p.life > 0);
  if (game.msgT > 0) game.msgT -= dt;
  engineSound(game.audio, player.speed, player.boost > 0);
  updateHud(game);
  drawWorld(game.ctx, game.canvas.width, game.canvas.height, race, player, game.parts, dt);
  drawMinimap(game.minimap, race, player);
}

function updateHud(game) {
  const race = game.race, player = race.cars[0];
  const order = [...race.cars].sort((a, b) => b.progress - a.progress);
  player.place = order.indexOf(player) + 1;
  el('hud-pos').innerHTML = `P${player.place}<span>/${race.cars.length}</span>`;
  el('hud-lap').textContent = `LAP ${Math.min(player.lap, race.laps)}/${race.laps}`;
  el('hud-mode').textContent = race.mode.name;
  el('hud-time').textContent = fmtTime(race.time);
  el('hud-best').textContent = 'BEST ' + fmtTime(player.bestLap);
  el('hud-coins-n').textContent = player.coins;
  el('hud-item-n').textContent = player.item ? ITEMS[player.item].name : '—';
  el('hud-speed-n').textContent = Math.round(Math.abs(player.speed) * 0.32);
  el('hud-boost-fill').style.width = (player.nitroMax ? (player.nitro / player.nitroMax) * 100 : 0) + '%';
  el('hud-count').textContent = '';
  el('hud-msg').textContent = game.msgT > 0 ? game.msg : '';
  el('hud-standings').innerHTML = order.map((c, i) =>
    `<div class="${c.isPlayer ? 'me' : ''}">P${i + 1} ${c.isPlayer ? 'YOU' : c.name}${c.eliminated ? ' ✖' : ''}${c.finished ? ' ✓' : ''}</div>`).join('');
  el('status').textContent = `Lap ${player.lap} of ${race.laps}, position ${player.place} of ${race.cars.length}, ${Math.round(Math.abs(player.speed) * 0.32)} km/h.`;
}
