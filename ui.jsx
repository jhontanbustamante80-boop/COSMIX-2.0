import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useStore, fmt, THEMES } from './Store.jsx'

export function Art({ p, i = 0, cat, big }) {
  const img = p.images?.[i]
  return (
    <div className={'art' + (big ? ' big' : '')}>
      {img ? <img src={img} alt={p.name} loading="lazy" /> : <span>{cat?.emoji || '🎁'}</span>}
    </div>
  )
}

export function Countdown({ to }) {
  const [n, setN] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setN(Date.now()), 1000); return () => clearInterval(i) }, [])
  return <span>⏱ {fmt(new Date(to).getTime() - n)}</span>
}

export function Sheet({ onClose, children }) {
  return (
    <motion.div className="ov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="sheet glass" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 320 }} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <button className="xb glass press" onClick={onClose} aria-label="Cerrar"><X size={16} /></button>
        {children}
      </motion.div>
    </motion.div>
  )
}

export function Toast() {
  const { toastMsg } = useStore()
  return (
    <div className="toastw">
      <AnimatePresence>
        {toastMsg && (
          <motion.div key={toastMsg} className="toast glass" initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -80, opacity: 0 }}>
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Particles({ type }) {
  if (!type) return null
  const count = type === 'snow' ? 40 : 22
  const items = Array.from({ length: count }, (_, i) => ({
    i,
    left: Math.random() * 100,
    delay: Math.random() * 8,
    dur: 6 + Math.random() * 10,
    size: type === 'snow' ? 4 + Math.random() * 6 : 12 + Math.random() * 16,
    emoji: type === 'snow' ? '❄️' : type === 'hearts' ? '💕' : type === 'petals' ? '🌸' : type === 'bats' ? '🦇' : type === 'eggs' ? '🥚' : '✨',
  }))
  return (
    <div className="particles" aria-hidden>
      {items.map((p) => (
        <span
          key={p.i}
          className={'particle ' + type}
          style={{
            left: p.left + '%',
            fontSize: p.size + 'px',
            animationDelay: p.delay + 's',
            animationDuration: p.dur + 's',
          }}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  )
}

export function Welcome({ onDone }) {
  const { settings } = useStore()
  return (
    <motion.div className="welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        className="welcome-card glass"
        initial={{ scale: 0.8, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 18, stiffness: 200 }}
      >
        <div className="welcome-emoji">✨</div>
        <h1>¡Bienvenida a {settings.store_name || 'COSMIX'}!</h1>
        <p>Belleza, accesorios, mochilas y peluches con estilo. Explora, guarda favoritos y pide por WhatsApp.</p>
        <ul className="welcome-tips">
          <li>💗 Guarda lo que te guste en favoritos</li>
          <li>🛒 Arma tu pedido y elige fecha de entrega</li>
          <li>🔊 Activa sonidos y música suave si quieres</li>
        </ul>
        <button className="btn p press" onClick={onDone}>Empezar a explorar</button>
      </motion.div>
    </motion.div>
  )
}

export function ThemeFx() {
  const { settings } = useStore()
  const theme = THEMES.find((t) => t.id === (settings.theme || 'default')) || THEMES[0]
  return <Particles type={theme.particles} />
}
