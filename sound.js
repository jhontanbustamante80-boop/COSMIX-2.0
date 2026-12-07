let ctx
let on = (() => { try { return localStorage.getItem('cx_sound') !== '0' } catch { return true } })()

const ac = () => {
  if (!on) return null
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  } catch { return null }
}

const tone = (f, t0, d, type = 'sine', vol = 0.15, f2) => {
  const c = ac()
  if (!c) return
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

export const sfx = {
  add() { tone(520, 0, 0.12, 'triangle', 0.18, 880); tone(1040, 0.08, 0.14, 'sine', 0.1) },
  buy() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.16)); tone(2093, 0.4, 0.3, 'sine', 0.08) },
  fav() { tone(660, 0, 0.1, 'sine', 0.15); tone(990, 0.07, 0.16, 'sine', 0.12) },
  remove() { tone(300, 0, 0.16, 'sawtooth', 0.05, 150) },
  tap() { tone(900, 0, 0.04, 'sine', 0.05) },
  error() { tone(200, 0, 0.2, 'square', 0.06); tone(150, 0.12, 0.25, 'square', 0.06) },
}
