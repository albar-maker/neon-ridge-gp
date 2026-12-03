// Tracks: each one is a closed Catmull-Rom loop of control points in world units.
// The loop is sampled into a dense polyline (POINTS) used for physics, rendering and the minimap.
export const TRACKS = [
  {
    id: 'coast',
    name: 'SUNSET COAST',
    tag: '3.1 km · sunny · flowing sweepers',
    laps: 3,
    width: 150,
    grip: 1.0,
    weather: 'sun',
    sky: '#1c2b5e',
    grass: '#3f7a3a',
    grass2: '#356b32',
    sand: '#d9b36c',
    asphalt: '#3a3f4a',
    edge: '#f5f5f5',
    line: '#ffd23f',
    points: [[0, -1150], [700, -1050], [1150, -650], [1250, -50], [950, 450], [1050, 950], [450, 1250], [-250, 1150], [-750, 1350], [-1250, 950], [-1350, 300], [-1050, -350], [-900, -850]],
  },
  {
    id: 'ridge',
    name: 'NEON RIDGE',
    tag: '2.4 km · night city · tight hairpins',
    laps: 3,
    width: 132,
    grip: 0.97,
    weather: 'night',
    sky: '#070a1a',
    grass: '#1d2440',
    grass2: '#171d36',
    sand: '#2a3358',
    asphalt: '#2e3242',
    edge: '#ff2e88',
    line: '#38e1ff',
    points: [[0, -900], [600, -950], [1050, -550], [900, 50], [1150, 500], [700, 950], [150, 700], [-150, 1050], [-800, 900], [-1150, 450], [-950, -150], [-1150, -650], [-500, -850]],
  },
  {
    id: 'volcano',
    name: 'EMBER VOLCANO',
    tag: '3.6 km · rain · long straights, late braking',
    laps: 3,
    width: 160,
    grip: 0.88,
    weather: 'rain',
    sky: '#2b1a2e',
    grass: '#4a3a28',
    grass2: '#413322',
    sand: '#6b5a3a',
    asphalt: '#40383a',
    edge: '#ff9f1c',
    line: '#ffffff',
    points: [[0, -1300], [900, -1250], [1450, -800], [1500, -100], [1150, 350], [1400, 900], [900, 1400], [100, 1300], [-600, 1500], [-1300, 1100], [-1500, 400], [-1200, -300], [-1400, -900], [-700, -1250]],
  },
];

// Catmull-Rom sample of a closed loop. Takes the track definition and returns the sampled
// track carrying the definition's own fields (width, grip, weather, palette) so physics and
// rendering can read them from one object. Returns { pts, cum, length, ...def } where
// pts[i] is {x,y,angle}.
export function sampleTrack(def, samplesPerSeg = 34) {
  const control = def.points;
  const n = control.length;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const p0 = control[(i - 1 + n) % n];
    const p1 = control[i];
    const p2 = control[(i + 1) % n];
    const p3 = control[(i + 2) % n];
    for (let j = 0; j < samplesPerSeg; j++) {
      const t = j / samplesPerSeg;
      const t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      pts.push({ x, y });
    }
  }
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const length = cum[pts.length];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    pts[i].angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  return { ...def, pts, cum, length };
}

// Curvature ahead of a sample index: 0 = straight, 1 = hairpin. Used by AI braking and speed hints.
export function curvatureAt(track, idx, ahead = 26) {
  const n = track.pts.length;
  const a = track.pts[idx % n].angle;
  const b = track.pts[(idx + ahead) % n].angle;
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d);
}

// Seeded decoration spots: deterministic per track, never on the road.
export function decorationSpots(track, seed, count) {
  let s = seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard++ < count * 40) {
    const x = (rnd() * 2 - 1) * 1650;
    const y = (rnd() * 2 - 1) * 1650;
    let dmin = 1e9;
    for (let i = 0; i < track.pts.length; i += 6) {
      const d = Math.hypot(track.pts[i].x - x, track.pts[i].y - y);
      if (d < dmin) dmin = d;
    }
    if (dmin > 190) spots.push({ x, y, r: 14 + rnd() * 26, k: Math.floor(rnd() * 4) });
  }
  return spots;
}
