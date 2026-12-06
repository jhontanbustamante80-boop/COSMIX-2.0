import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Crown } from 'lucide-react'
import { supabase, configured } from './supabase.js'

export default function App() {
  const [estado, setEstado] = useState('cargando')
  const [total, setTotal] = useState(0)
  const [detalle, setDetalle] = useState('')

  useEffect(() => {
    if (!configured) {
      setEstado('sin-claves')
      return
    }
    supabase
      .from('categories')
      .select('id', { count: 'exact', head: true })
      .then(({ count, error }) => {
        if (error) {
          setDetalle(error.message)
          setEstado('error')
        } else {
          setTotal(count ?? 0)
          setEstado('ok')
        }
      })
  }, [])

  return (
    <div className="center">
      <motion.div
        className="card glass"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Crown size={40} color="#ff5fa2" />
        <h1 className="logo">COSMIX 2.0</h1>
        {estado === 'cargando' && <p>Conectando con Supabase…</p>}
        {estado === 'sin-claves' && (
          <p className="bad">Faltan las claves de Supabase en Vercel.</p>
        )}
        {estado === 'error' && (
          <p className="bad">Error de conexión: {detalle}</p>
        )}
        {estado === 'ok' && (
          <p className="ok">Conexión OK · {total} categorías encontradas</p>
        )}
      </motion.div>
    </div>
  )
}
