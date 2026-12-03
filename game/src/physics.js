// Physics: one car step, AI driving, lap counting, car-vs-car bumps, items and hazards.
import { curvatureAt } from './tracks.js';

export function makeCar(def, track, startIdx, lane, isPlayer, name) {
  const p = track.pts[startIdx % track.pts.length];
  const ang = p.angle;
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  return {
    def, name, isPlayer,
    x: p.x + nx * lane, y: p.y + ny * lane,
    angle: ang, speed: 0, steerVis: 0,
    idx: startIdx, progress: 0, lap: 1, finished: false, finishTime: 0,
    lastLapTime: 0, bestLap: 0, lapStart: 0,
    item: null, shield: false, boost: 0, nitro: 0, spin: 0, offroad: false,
    coins: 0, eliminations: 0, place: 1, aiOffset: (Math.random() - 0.5) * 70,
    aiTarget: 0, color: def.color, dark: def.dark,
  };
}

// Nearest centreline index near the car's last index (window search, cheap and stable).
export function nearestIndex(track, car) {
  const n = track.pts.length;
  let best = car.idx, bd = 1e18;
  for (let k = -14; k <= 14; k++) {
    const i = (car.idx + k + n) % n;
    const p = track.pts[i];
    const d = (p.x - car.x) * (p.x - car.x) + (p.y - car.y) * (p.y - car.y);
    if (d < bd) { bd = d; best = i; }
  }
  car.idx = best;
  car.distToCentre = Math.sqrt(bd);
  return best;
}

export function stepCar(car, input, track, dt, gripMul, topMul) {
  const def = car.def;
  const grip = def.grip * gripMul * track.grip;
  if (car.spin > 0) {
    car.spin -= dt;
    car.speed *= (1 - 2.2 * dt);
    car.angle += 9 * dt;
  } else {
    const steerTarget = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    const steerSpeed = def.steer * (0.55 + 0.45 * Math.min(1, Math.abs(car.speed) / 220));
    car.angle += steerTarget * steerSpeed * dt * Math.sign(car.speed || 1) * (car.speed < -5 ? -1 : 1);
    car.steerVis += (steerTarget - car.steerVis) * Math.min(1, 10 * dt);
    if (input.up) car.speed += def.accel * dt * (car.speed < 0 ? 2.2 : 1);
    if (input.down) car.speed -= (car.speed > 0 ? 520 : 260) * dt;
    if (!input.up && !input.down) car.speed *= (1 - 0.35 * dt);
    if (car.boost > 0) { car.boost -= dt; car.speed += 320 * dt; }
    if (input.nitro && car.nitro > 0) { car.nitro -= 55 * dt; car.speed += 260 * dt; }
    if (car.nitro < car.nitroMax) car.nitro = Math.min(car.nitroMax, car.nitro + (car.nitroRegen || 0) * dt);
  }
  const top = def.top * topMul * (car.boost > 0 ? 1.28 : 1);
  if (car.speed > top) car.speed = Math.max(top, car.speed - 500 * dt);
  if (car.speed < -220) car.speed = -220;
  car.offroad = car.distToCentre > track.width / 2 + 8;
  if (car.offroad) car.speed *= (1 - 1.15 * dt);
  // Lateral grip: damp velocity sideways so the car follows its heading.
  const fx = Math.cos(car.angle), fy = Math.sin(car.angle);
  const vx = fx * car.speed, vy = fy * car.speed;
  car.x += vx * dt;
  car.y += vy * dt;
  void grip;
  return car;
}

// AI: chase a point ahead on the centreline, brake for corners, rubber-band to the player.
export function aiInput(car, track, player, dt) {
  const n = track.pts.length;
  const look = 10 + Math.floor(Math.abs(car.speed) / 34);
  const tgt = track.pts[(car.idx + look) % n];
  const lat = car.aiOffset + Math.sin(car.progress * 0.002 + car.name.length) * 18;
  const nx = Math.cos(tgt.angle + Math.PI / 2), ny = Math.sin(tgt.angle + Math.PI / 2);
  const tx = tgt.x + nx * lat, ty = tgt.y + ny * lat;
  const want = Math.atan2(ty - car.y, tx - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const curve = curvatureAt(track, car.idx, 30);
  const cornerSpeed = 620 - curve * 340;
  // Rubber band: trailing AI gets a little extra pace, the leader a little less.
  const gap = player ? (player.progress - car.progress) : 0;
  const band = Math.max(-60, Math.min(90, gap * 0.02));
  const targetSpeed = Math.min(car.def.top * 0.94 + band, cornerSpeed + 60);
  return {
    up: car.speed < targetSpeed,
    down: car.speed > targetSpeed + 60,
    left: diff < -0.06,
    right: diff > 0.06,
    nitro: false,
  };
}

// Lap counting: progress wraps past the start/finish sample.
export function updateLap(car, track, now, race) {
  const n = track.pts.length;
  const prev = car.idx;
  nearestIndex(track, car);
  const crossed = prev > n * 0.85 && car.idx < n * 0.15;
  if (crossed) {
    const lapTime = now - car.lapStart;
    if (car.lap > 0 && lapTime > 8) {
      car.lastLapTime = lapTime;
      if (!car.bestLap || lapTime < car.bestLap) car.bestLap = lapTime;
    }
    car.lap++;
    car.lapStart = now;
    if (car.lap > race.laps) {
      car.finished = true;
      car.finishTime = now - race.startTime;
      car.lap = race.laps;
    }
  }
  car.progress = (car.lap - 1) * track.length + track.cum[car.idx];
}

// Soft circle bumps between cars; the heavier car shoves the lighter one.
export function collideCars(cars) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      if (a.finished && b.finished) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 46) {
        const push = (46 - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const hit = Math.abs(a.speed - b.speed);
        if (hit > 120) {
          if (a.shield) { a.shield = false; } else if (!a.isPlayer || hit > 260) { a.spin = 0.5; }
          if (b.shield) { b.shield = false; } else if (!b.isPlayer || hit > 260) { b.spin = 0.5; }
          a.speed *= 0.82; b.speed *= 0.82;
        } else {
          a.speed *= 0.96; b.speed *= 0.96;
        }
      }
    }
  }
}

export function applyItemPickup(car, kind) {
  if (car.item) return false;
  car.item = kind;
  return true;
}

export function useItem(car, race) {
  if (!car.item) return null;
  const kind = car.item;
  car.item = null;
  if (kind === 'turbo') car.boost = 2.5;
  if (kind === 'shield') car.shield = true;
  if (kind === 'oil') race.oil.push({ x: car.x - Math.cos(car.angle) * 34, y: car.y - Math.sin(car.angle) * 34, t: 14 });
  return kind;
}

// Oil slicks and cones: spin or slow a car that touches them.
export function hazardCheck(car, race, dt) {
  for (const o of race.oil) {
    o.t -= dt;
    if (Math.hypot(car.x - o.x, car.y - o.y) < 34 && Math.abs(car.speed) > 60) {
      if (car.shield) { car.shield = false; o.t = 0; }
      else { car.spin = 0.9; car.speed *= 0.55; o.t = 0; }
      return 'oil';
    }
  }
  race.oil = race.oil.filter((o) => o.t > 0);
  for (const c of race.cones) {
    if (!c.hit && Math.hypot(car.x - c.x, car.y - c.y) < 30) {
      c.hit = true;
      car.speed *= 0.55;
      return 'cone';
    }
  }
  return null;
}
