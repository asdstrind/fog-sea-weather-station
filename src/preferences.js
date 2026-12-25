const key = 'fog-sea-weather-station/free/preferences'
const version = 1

// Decode each axis independently. No numeric hour or arbitrary lighting
// parameters are ever accepted, even from a hand-edited storage record.
export function loadPreferences() {
  let data
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved?.version === version) data = saved
  } catch {
    // A disabled store or malformed JSON behaves like a fresh installation.
  }
  return {
    time: data?.time === 'day' ? 'day' : 'night',
    weather: data?.weather === 'snow' ? 'snow' : 'clear'
  }
}

export function savePreferences(time, weather) {
  try {
    localStorage.setItem(key, JSON.stringify({ version, time, weather }))
  } catch {
    // If a write fails, avoid restoring a stale choice on a subsequent load.
    try { localStorage.removeItem(key) } catch { /* Session only. */ }
  }
}
