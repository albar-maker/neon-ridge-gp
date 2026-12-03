// Rendering: the world camera, the track, cars, particles, weather and the minimap.
export function makeParticles() { return []; }

export function spawnSmoke(parts, x, y, color) {
  if (parts.length > 320) return;
  parts.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0.7, max: 0.7, r: 10 + Math.random() * 10, color });
}
export function spawnSparks(parts, x, y) {
  for (let i = 0; i < 10; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 320, vy: (Math.random() - 0.5) * 320, life: 0.4, max: 0.4, r: 2.5, color: '#ffd23f' });
}
export function spawnFlame(parts, x, y, angle) {
  parts.push({ x: x - Math.cos(angle) * 26, y: y - Math.sin(angle) * 26, vx: -Math.cos(angle) * 120, vy: -Math.sin(angle) * 120, life: 0.3, max: 0.3, r: 9, color: '#ff9f1c' });
}

export function drawWorld(ctx, W, H, race, player, parts, dt) {
  const track = race.track;
  const camX = player.x, camY = player.y;
  const zoom = race.zoom;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = track.sky;
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-player.angle - Math.PI / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  // Ground: two-tone grass checker so speed reads even off the road.
  const gs = 260;
  const x0 = Math.floor((camX - W / zoom) / gs) * gs, x1 = camX + W / zoom;
  const y0 = Math.floor((camY - H / zoom) / gs) * gs, y1 = camY + H / zoom;
  for (let gy = y0; gy < y1; gy += gs) {
    for (let gx = x0; gx < x1; gx += gs) {
      ctx.fillStyle = ((Math.floor(gx / gs) + Math.floor(gy / gs)) % 2 === 0) ? track.grass : track.grass2;
      ctx.fillRect(gx, gy, gs, gs);
    }
  }
  // Decorations: trees / palms / city blocks / lava rocks by track.
  for (const s of race.decor) {
    ctx.fillStyle = track.weather === 'night' ? '#232c52' : (track.weather === 'rain' ? '#7a4a22' : '#2e6b2a');
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = track.weather === 'night' ? '#39447a' : (track.weather === 'rain' ? '#9a5c2a' : '#4c9a3f');
    ctx.beginPath(); ctx.arc(s.x - s.r * 0.25, s.y - s.r * 0.25, s.r * 0.62, 0, Math.PI * 2); ctx.fill();
  }
  // Track: sand run-off, asphalt, edge lines, dashed centre line.
  const pts = track.pts;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
  ctx.strokeStyle = track.sand; ctx.lineWidth = track.width + 46; ctx.stroke();
  ctx.strokeStyle = track.asphalt; ctx.lineWidth = track.width; ctx.stroke();
  ctx.strokeStyle = track.edge; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = track.asphalt; ctx.lineWidth = track.width - 14; ctx.stroke();
  ctx.setLineDash([34, 40]);
  ctx.strokeStyle = track.line; ctx.lineWidth = 4; ctx.globalAlpha = 0.85; ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  // Start / finish checker line.
  const s0 = pts[0], s1 = pts[1];
  const ang = Math.atan2(s1.y - s0.y, s1.x - s0.x);
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(ang);
  const hw = track.width / 2;
  for (let r = -2; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
    ctx.fillRect(r * 9, -hw + c * (track.width / 8), 9, track.width / 8);
  }
  ctx.restore();
  // Coins on the racing line.
  for (const c of race.coins) {
    if (c.taken) continue;
    ctx.save(); ctx.translate(c.x, c.y);
    ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8860b'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('C', 0, 1);
    ctx.restore();
  }
  // Item pads.
  for (const p of race.pads) {
    const pulse = 0.6 + 0.4 * Math.sin(race.time * 5 + p.x);
    ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = pulse;
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10131f'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 1);
    ctx.restore();
  }
  // Oil slicks and cones.
  for (const o of race.oil) {
    ctx.fillStyle = 'rgba(12,8,20,.92)'; ctx.beginPath(); ctx.ellipse(o.x, o.y, 30, 20, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(192,132,252,.5)'; ctx.beginPath(); ctx.ellipse(o.x, o.y, 18, 11, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  for (const c of race.cones) {
    if (c.hit) continue;
    ctx.fillStyle = '#ff6b35'; ctx.beginPath(); ctx.moveTo(c.x, c.y - 14); ctx.lineTo(c.x + 11, c.y + 10); ctx.lineTo(c.x - 11, c.y + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(c.x - 8, c.y - 3, 16, 5);
  }
  // Particles under the cars.
  for (const p of parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.8;
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Cars, slowest first so the player draws on top.
  const order = [...race.cars].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
  for (const car of order) drawCar(ctx, car, track);
  ctx.restore();
  // Night headlights + rain overlay, drawn in screen space.
  if (track.weather === 'night') {
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-player.angle - Math.PI / 2);
    const g = ctx.createRadialGradient(0, -70, 10, 0, -70, 260);
    g.addColorStop(0, 'rgba(255,240,180,.28)'); g.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, -20); ctx.lineTo(40, -20); ctx.lineTo(150, -280); ctx.lineTo(-150, -280); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (track.weather === 'rain') drawRain(ctx, W, H, race.time);
  // Speed lines at high speed.
  if (Math.abs(player.speed) > 520) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const x = Math.random() * W, y = Math.random() * H, l = 30 + Math.random() * 60;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + l); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawRain(ctx, W, H, t) {
  ctx.save(); ctx.strokeStyle = 'rgba(180,210,255,.4)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) {
    const x = ((i * 173 + t * 900) % (W + 40)) - 20;
    const y = ((i * 97 + t * 1400) % (H + 40)) - 20;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 22); ctx.stroke();
  }
  ctx.restore();
}

export function drawCar(ctx, car, track) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  const L = 46, Wd = 24;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(2, 4, L / 2 + 2, Wd / 2 + 3, 0, 0, Math.PI * 2); ctx.fill();
  // Wheels (front pair steers visibly).
  ctx.fillStyle = '#111';
  const wy = Wd / 2 + 1;
  ctx.save(); ctx.translate(13, -wy); ctx.rotate(car.steerVis * 0.4); ctx.fillRect(-7, -4, 14, 8); ctx.restore();
  ctx.save(); ctx.translate(13, wy); ctx.rotate(car.steerVis * 0.4); ctx.fillRect(-7, -4, 14, 8); ctx.restore();
  ctx.fillRect(-15, -wy - 4, 14, 8); ctx.fillRect(-15, wy - 4, 14, 8);
  // Body.
  ctx.fillStyle = car.color;
  roundRect(ctx, -L / 2, -Wd / 2, L, Wd, 8); ctx.fill();
  ctx.fillStyle = car.dark;
  roundRect(ctx, -L / 2, -Wd / 2, L, 6, 4); ctx.fill();
  roundRect(ctx, -L / 2, Wd / 2 - 6, L, 6, 4); ctx.fill();
  // Nose stripe + spoiler.
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(6, -3, 14, 6);
  ctx.fillStyle = car.dark; ctx.fillRect(-L / 2 - 3, -Wd / 2 - 2, 5, Wd + 4);
  // Cabin + windshield.
  ctx.fillStyle = '#101826'; roundRect(ctx, -8, -9, 20, 18, 5); ctx.fill();
  ctx.fillStyle = 'rgba(140,220,255,.9)'; roundRect(ctx, 6, -8, 5, 16, 2); ctx.fill();
  // Headlights.
  ctx.fillStyle = '#fffbe0'; ctx.fillRect(L / 2 - 2, -Wd / 2 + 3, 3, 5); ctx.fillRect(L / 2 - 2, Wd / 2 - 8, 3, 5);
  // Shield ring.
  if (car.shield) {
    ctx.strokeStyle = '#7CFC9A'; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  }
  // Boost flame.
  if (car.boost > 0) {
    ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.moveTo(-L / 2 - 4, -8); ctx.lineTo(-L / 2 - 22 - Math.random() * 10, 0); ctx.lineTo(-L / 2 - 4, 8); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Name tag above AI cars.
  if (!car.isPlayer) {
    ctx.save(); ctx.translate(car.x, car.y - 36);
    ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(-26, -11, 52, 16);
    ctx.fillStyle = '#fff'; ctx.fillText(car.name, 0, 2);
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawMinimap(canvas, race, player) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const track = race.track;
  ctx.clearRect(0, 0, W, H);
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of track.pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const s = Math.min((W - 16) / (maxX - minX), (H - 16) / (maxY - minY));
  const ox = (W - (maxX - minX) * s) / 2 - minX * s;
  const oy = (H - (maxY - minY) * s) / 2 - minY * s;
  ctx.lineJoin = 'round';
  ctx.beginPath(); track.pts.forEach((p, i) => i ? ctx.lineTo(p.x * s + ox, p.y * s + oy) : ctx.moveTo(p.x * s + ox, p.y * s + oy)); ctx.closePath();
  ctx.strokeStyle = '#888'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = track.edge; ctx.lineWidth = 3; ctx.stroke();
  for (const car of race.cars) {
    ctx.fillStyle = car.isPlayer ? '#ffd23f' : car.color;
    ctx.beginPath(); ctx.arc(car.x * s + ox, car.y * s + oy, car.isPlayer ? 6 : 4, 0, Math.PI * 2); ctx.fill();
    if (car.isPlayer) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  }
}
