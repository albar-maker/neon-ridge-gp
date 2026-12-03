// Save: coins, upgrades, best laps and race wins. localStorage guarded — the game
// works fully without it (hosted pages may block storage).
const KEY = 'neon-ridge-gp-save-v1';

export function defaultSave() {
  return { coins: 0, upgrades: { engine: 0, grip: 0, nitro: 0 }, bestLaps: {}, wins: 0, races: 0 };
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const s = JSON.parse(raw);
    return { ...defaultSave(), ...s, upgrades: { ...defaultSave().upgrades, ...(s.upgrades || {}) } };
  } catch { return defaultSave(); }
}

export function storeSave(save) {
  try { window.localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage unavailable */ }
}

export function fmtTime(sec) {
  if (!sec || !isFinite(sec)) return '--:--.---';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
