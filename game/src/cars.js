// Car roster: six original cars, each with a different handling personality.
// Stats are 1..5 bars shown in the menu. top = top speed (world units/s), accel, grip, steer.
export const CARS = [
  { id: 'comet',  name: 'COMET GT',     color: '#ff4757', dark: '#a81e2c', desc: 'Balanced all-rounder. Easy to learn, hard to master.', top: 660, accel: 300, grip: 3.4, steer: 2.6, bars: 'SPD ●●●●○ ACC ●●●○○ GRP ●●●○○' },
  { id: 'falcon', name: 'FALCON S',     color: '#38e1ff', dark: '#0e7d99', desc: 'Fastest on the straights, slippery in the wet.',      top: 760, accel: 270, grip: 2.8, steer: 2.4, bars: 'SPD ●●●●● ACC ●●●○○ GRP ●●○○○' },
  { id: 'badger', name: 'BADGER 4X4',   color: '#ffb703', dark: '#9a6a00', desc: 'Grips the road like glue. Slow to get going.',       top: 600, accel: 250, grip: 4.6, steer: 2.2, bars: 'SPD ●●●○○ ACC ●●○○○ GRP ●●●●●' },
  { id: 'viper',  name: 'VIPER X',      color: '#7CFC9A', dark: '#1d7a37', desc: 'Rocket acceleration, nervous at the limit.',         top: 640, accel: 380, grip: 3.0, steer: 3.0, bars: 'SPD ●●●○○ ACC ●●●●● GRP ●●●○○' },
  { id: 'rhino',  name: 'RHINO HEAVY',  color: '#c084fc', dark: '#5b21a8', desc: 'A tank. Barges rivals aside, brakes late.',         top: 620, accel: 260, grip: 3.8, steer: 2.0, bars: 'SPD ●●●○○ ACC ●●○○○ GRP ●●●●○' },
  { id: 'spark',  name: 'SPARK MINI',   color: '#ff9f1c', dark: '#a85e00', desc: 'Tiny, nimble, darts through gaps other cars miss.',  top: 630, accel: 320, grip: 3.6, steer: 3.4, bars: 'SPD ●●●○○ ACC ●●●●○ GRP ●●●○○' },
];

export const AI_NAMES = ['NOVA', 'ORBIT', 'BLITZ', 'PIXI', 'TURBO', 'ZIGGY'];

export const ITEMS = {
  turbo:  { name: 'TURBO',  color: '#38e1ff', desc: 'Big speed boost for 2.5 s' },
  shield: { name: 'SHIELD', color: '#7CFC9A', desc: 'Blocks one crash or spin' },
  oil:    { name: 'OIL',    color: '#c084fc', desc: 'Drop a slippery slick behind you' },
};

// Garage upgrades: three lines, three levels each. Costs in coins.
export const UPGRADES = [
  { id: 'engine', name: 'ENGINE',  desc: '+8% top speed per level',  costs: [60, 140, 260] },
  { id: 'grip',   name: 'GRIP',    desc: '+10% corner grip per level', costs: [50, 120, 220] },
  { id: 'nitro',  name: 'NITRO',   desc: 'Unlock + refill Shift nitro', costs: [80, 160, 300] },
];

export function upgradeBonus(save) {
  const u = save.upgrades || { engine: 0, grip: 0, nitro: 0 };
  return {
    topMul: 1 + 0.08 * u.engine,
    gripMul: 1 + 0.10 * u.grip,
    nitroMax: u.nitro > 0 ? 40 + 30 * u.nitro : 0,
    nitroRegen: u.nitro > 0 ? 6 + 4 * u.nitro : 0,
  };
}
