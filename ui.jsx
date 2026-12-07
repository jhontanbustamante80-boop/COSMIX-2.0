import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useStore, fmt } from './Store.jsx'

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
