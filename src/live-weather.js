// Weather data by Open-Meteo.com (CC BY 4.0), mapped to artistic intensities.
// https://open-meteo.com/en/docs#weathervariabledocumentation
const endpoint = 'https://api.open-meteo.com/v1/forecast'
const fields = 'weather_code,temperature_2m,wind_speed_10m,cloud_cover,rain,showers,snowfall,visibility'
const minute = 60_000
const refresh = 20 * minute
const clamp = (x) => Math.max(0, Math.min(1, x))
const amount = (n) => (Number.isFinite(n) ? Math.max(n, 0) : 0)

const rainByCode = {
  51: 0.09,
  53: 0.17,
  55: 0.26,
  56: 0.12,
  57: 0.24,
  61: 0.33,
  63: 0.61,
  65: 1,
  66: 0.38,
  67: 0.95,
  80: 0.4,
  81: 0.7,
  82: 1,
  95: 0.72,
  96: 0.87,
  97: 1,
  99: 1
}
const snowByCode = { 71: 0.28, 73: 0.61, 75: 1, 77: 0.22, 85: 0.42, 86: 1 }
const thunderByCode = { 95: 0.63, 96: 0.8, 97: 1, 99: 1 }

function interpret(current) {
  const {
    weather_code: code,
    temperature_2m: temp,
    wind_speed_10m: windMs,
    cloud_cover: cover,
    visibility,
    interval
  } = current
  if (
    !Number.isInteger(code) ||
    code < 0 ||
    code > 99 ||
    ![temp, windMs, cover].every(Number.isFinite) ||
    windMs < 0 ||
    cover < 0 ||
    cover > 100
  )
    return null

  // Rain and showers are mm, snowfall is cm, each summed over 'interval' seconds.
  // Prefer the WMO phase when the model reports mixed precipitation.
  const perHour = 3600 / (amount(interval) || 900)
  const mm = (amount(current.rain) + amount(current.showers)) * perHour
  const cm = amount(current.snowfall) * perHour
  const icy = snowByCode[code] || (!rainByCode[code] && cm > mm * 0.7)
  const rain = icy ? 0 : Math.max(rainByCode[code] || 0, clamp(Math.sqrt(mm / 12)))
  const snow = icy ? Math.max(snowByCode[code] || 0, clamp(Math.sqrt(cm / 3))) : 0
  const fog = code === 45 || code === 48 ? 1 : Number.isFinite(visibility) ? clamp(1 - visibility / 6000) : 0
  const cloud = Math.max(cover / 100, fog * 0.8, Math.max(rain, snow) * 0.94)
  return { code, temp, windMs, cloud, rain, snow, fog, thunder: thunderByCode[code] || 0 }
}

function coarse(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  return { lat: lat.toFixed(1), lon: lon.toFixed(1) }
}

// Cache a rounded location for six hours and keep the last forecast for
// at most one hour if the network drops between scheduled refreshes.
// The system location API is never accessed. No IP, place name or raw response
// is exposed to the scene, written to disk, or passed on to the forecast service.
const geoEndpoint = 'https://get.geojs.io/v1/ip/geo.json'
const geoLifetime = 6 * 60 * minute
const staleAfter = 60 * minute
const number = (x) => (typeof x === 'number' || (typeof x === 'string' && x.trim()) ? Number(x) : NaN)

export function createWeatherLink({ onChange, coordinates, now = Date.now }) {
  const manual = coordinates != null
  const fixed = manual ? coarse(coordinates.lat, coordinates.lon) : null
  let point = fixed,
    located = -Infinity
  let last = null,
    received = -Infinity,
    due = 0
  let enabled = false,
    suspended = false,
    request = null,
    timer = null,
    backoff = minute

  function cancel() {
    clearTimeout(timer)
    timer = null
    const old = request
    request = null
    old?.abort()
  }

  function schedule(delay) {
    due = now() + delay
    if (enabled && !suspended) timer = setTimeout(update, delay)
  }

  function fresh(maxAge) {
    const age = now() - received
    return last && age >= 0 && age < maxAge ? last : null
  }

  function fail() {
    const delay = backoff
    backoff = Math.min(refresh, backoff * 2)
    schedule(delay)
    onChange({ status: 'retry', weather: fresh(staleAfter) })
  }

  async function update() {
    if (!enabled || suspended || request) return
    clearTimeout(timer)
    const token = (request = new AbortController())
    const options = {
      signal: token.signal,
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      redirect: 'error'
    }
    // One timeout covers both the GeoJS lookup and the current weather.
    timer = setTimeout(() => {
      if (token !== request) return
      cancel()
      fail()
    }, 12000)
    let weather = null
    try {
      if (!manual && (!point || now() - located >= geoLifetime || now() < located)) {
        const place = await fetch(geoEndpoint, options)
        if (request !== token) return
        if (!place.ok) throw Error()
        const { latitude, longitude } = await place.json()
        if (request !== token) return
        const found = coarse(number(latitude), number(longitude))
        if (!found) throw Error()
        point = found
        located = now()
      }
      const query = new URLSearchParams({
        latitude: point.lat,
        longitude: point.lon,
        current: fields,
        wind_speed_unit: 'ms'
      })
      const response = await fetch(endpoint + '?' + query, options)
      if (request !== token) return
      if (response.ok) weather = interpret((await response.json()).current)
    } catch {
      // Network and parsing failures stay private. The sea keeps moving.
    }
    if (request !== token) return
    clearTimeout(timer)
    request = null
    if (!weather) return fail()
    last = weather
    received = now()
    backoff = minute
    schedule(refresh)
    onChange({ status: 'ready', weather })
  }

  function resume() {
    if (suspended || !enabled) return
    const wait = due - now()
    const cached = fresh(staleAfter)
    if (wait > 0 && wait <= refresh) {
      schedule(wait)
      onChange({ status: backoff > minute ? 'retry' : 'ready', weather: cached })
    } else {
      onChange({ status: 'loading', weather: cached })
      if (enabled && !suspended) update()
    }
  }
  function enable() {
    if (enabled) return
    if (manual && !fixed) return onChange({ status: 'denied', weather: null })
    enabled = true
    resume()
  }
  function disable(forget = false) {
    if (forget) {
      point = fixed
      located = received = -Infinity
      last = null
      due = 0
      backoff = minute
    }
    if (!enabled) return
    enabled = false
    cancel()
    onChange({ status: 'off', weather: null })
  }
  function pause(value) {
    if (suspended === value) return
    suspended = value
    if (value) cancel()
    else resume()
  }
  function online() {
    if (!enabled) return
    // A reconnected network can have a different public exit.
    located = -Infinity
    due = 0
    cancel()
    if (!suspended) update()
  }
  return {
    enable,
    disable,
    pause,
    online,
    get active() {
      return enabled
    }
  }
}
