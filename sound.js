let ctx
let on = (() => { try { return localStorage.getItem('cx_sound') !== '0' } catch { return true } })()
let musicOn = (() => { try { return localStorage.getItem('cx_music') === '1' } catch { return false } })()
let musicNodes = null
let currentTheme = 'default'

const ac = () => {
  if (!on && !musicOn) return null
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  } catch { return null }
}

const tone = (f, t0, d, type = 'sine', vol = 0.15, f2) => {
  const c = ac()
  if (!c || !on) return
  const o = c.createOscillator()
  const g = c.createGain()
  const t = c.currentTime + t0
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g)
  g.connect(c.destination)
  o.start(t)
  o.stop(t + d + 0.03)
}

export const buzz = (p = 20) => { try { if (on && navigator.vibrate) navigator.vibrate(p) } catch { /* sin vibración */ } }
export const soundOn = () => on
export const setSound = (v) => { on = v; try { localStorage.setItem('cx_sound', v ? '1' : '0') } catch { /* sin almacenamiento */ } }
export const musicEnabled = () => musicOn
export const setMusic = (v) => {
  musicOn = v
  try { localStorage.setItem('cx_music', v ? '1' : '0') } catch { /* */ }
  if (v) startMusic(currentTheme)
  else stopMusic()
}

export const sfx = {
  add() { tone(520, 0, 0.12, 'triangle', 0.18, 880); tone(1040, 0.08, 0.14, 'sine', 0.1) },
  buy() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.16)); tone(2093, 0.4, 0.3, 'sine', 0.08) },
  fav() { tone(660, 0, 0.1, 'sine', 0.15); tone(990, 0.07, 0.16, 'sine', 0.12) },
  remove() { tone(300, 0, 0.16, 'sawtooth', 0.05, 150) },
  tap() { tone(900, 0, 0.04, 'sine', 0.05) },
  error() { tone(200, 0, 0.2, 'square', 0.06); tone(150, 0.12, 0.25, 'square', 0.06) },
  success() { tone(523, 0, 0.1, 'sine', 0.12); tone(784, 0.1, 0.15, 'triangle', 0.14); tone(1047, 0.22, 0.2, 'sine', 0.1) },
  whoosh() { tone(400, 0, 0.25, 'sawtooth', 0.04, 1200) },
  pop() { tone(600, 0, 0.08, 'triangle', 0.12, 900) },
  sparkle() { [880, 1100, 1320, 1760].forEach((f, i) => tone(f, i * 0.04, 0.1, 'sine', 0.06)) },
  chime() { tone(523, 0, 0.3, 'sine', 0.1); tone(659, 0.15, 0.35, 'sine', 0.08); tone(784, 0.3, 0.4, 'sine', 0.06) },
}

// Soft ambient generative music per theme
const THEME_NOTES = {
  default: [261.63, 329.63, 392.00, 523.25],
  navidad: [261.63, 293.66, 349.23, 392.00, 523.25],
  sanvalentin: [293.66, 349.23, 440.00, 523.25],
  madres: [261.63, 329.63, 392.00, 493.88],
  halloween: [220.00, 261.63, 311.13, 369.99],
  pascua: [293.66, 349.23, 440.00, 587.33],
}

function stopMusic() {
  if (musicNodes) {
    try {
      musicNodes.forEach((n) => { try { n.stop?.(); n.disconnect?.() } catch {} })
    } catch {}
    musicNodes = null
  }
}

function startMusic(theme = 'default') {
  stopMusic()
  if (!musicOn) return
  const c = ac()
  if (!c) return
  currentTheme = theme
  const notes = THEME_NOTES[theme] || THEME_NOTES.default
  const nodes = []
  const master = c.createGain()
  master.gain.value = 0.035
  master.connect(c.destination)

  notes.forEach((freq, i) => {
    const o = c.createOscillator()
    const g = c.createGain()
    const lfo = c.createOscillator()
    const lfoG = c.createGain()
    o.type = 'sine'
    o.frequency.value = freq
    lfo.type = 'sine'
    lfo.frequency.value = 0.08 + i * 0.03
    lfoG.gain.value = 8
    lfo.connect(lfoG)
    lfoG.connect(o.frequency)
    g.gain.value = 0.2 / notes.length
    o.connect(g)
    g.connect(master)
    o.start()
    lfo.start()
    nodes.push(o, lfo)
  })

  let chimeTimer
  const scheduleChime = () => {
    if (!musicOn || !ctx) return
    const f = notes[Math.floor(Math.random() * notes.length)] * (1 + Math.floor(Math.random() * 2))
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(f, t)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.04, t + 0.05)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8)
    o.connect(g)
    g.connect(master)
    o.start(t)
    o.stop(t + 2)
    chimeTimer = setTimeout(scheduleChime, 4000 + Math.random() * 6000)
  }
  scheduleChime()
  nodes.push({ stop: () => clearTimeout(chimeTimer) })
  musicNodes = nodes
}

export const setMusicTheme = (theme) => {
  currentTheme = theme || 'default'
  if (musicOn) startMusic(currentTheme)
}

export const resumeMusicIfNeeded = () => {
  if (musicOn) startMusic(currentTheme)
}
