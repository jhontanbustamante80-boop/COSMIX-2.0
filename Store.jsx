import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, configured } from './supabase.js'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const ms = (d) => (d ? new Date(d).getTime() : 0)
export const saleOn = (p) => !!p.old_price && p.old_price > p.price && (!p.sale_ends_at || ms(p.sale_ends_at) > Date.now())
export const priceOf = (p) => (p.old_price && p.sale_ends_at && ms(p.sale_ends_at) <= Date.now() ? p.old_price : p.price)
export const oldOf = (p) => (saleOn(p) ? p.old_price : 0)
export const discOf = (p) => (saleOn(p) ? Math.round((1 - p.price / p.old_price) * 100) : 0)
export const bs = (n) => 'Bs ' + (Number(n) % 1 ? Number(n).toFixed(2) : Number(n))
export const fmt = (t) => {
  const s = Math.max(0, Math.floor(t / 1000)), h = Math.floor(s / 3600), d = Math.floor(h / 24)
  const z = (x) => String(x).padStart(2, '0')
  return (d ? d + 'd ' : '') + z(h % 24) + ':' + z(Math.floor((s % 3600) / 60)) + ':' + z(s % 60)
}
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
let toastTimer

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([])
  const [cats, setCats] = useState([])
  const [settings, setSettings] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cart, setCart] = useState(() => read('cx_cart', {}))
  const [favs, setFavs] = useState(() => read('cx_favs', []))
  const [toastMsg, setToastMsg] = useState('')
  const [, setTick] = useState(0)

  const toast = useCallback((m) => {
    setToastMsg(m)
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => setToastMsg(''), 2400)
  }, [])

  const load = useCallback(async () => {
    if (!configured) { setError('Faltan las claves de Supabase en Vercel.'); setLoading(false); return }
    const [p, c, s] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
    ])
    const err = p.error || c.error || s.error
    if (err) setError(err.message)
    else { setError(''); setProducts(p.data || []); setCats(c.data || []); setSettings(s.data || {}) }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    if (!configured) return
    const ch = supabase.channel('cosmix-rt')
    ;['products', 'categories', 'settings'].forEach((t) =>
      ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => load())
    )
    ch.subscribe()
    const { data } = supabase.auth.onAuthStateChange(() => { setTimeout(load, 0) })
    const iv = setInterval(() => setTick((x) => x + 1), 5000)
    return () => { supabase.removeChannel(ch); data.subscription.unsubscribe(); clearInterval(iv) }
  }, [load])

  useEffect(() => {
    try { localStorage.setItem('cx_cart', JSON.stringify(cart)); localStorage.setItem('cx_favs', JSON.stringify(favs)) } catch { /* sin almacenamiento */ }
  }, [cart, favs])

  const inCart = (id) => Object.keys(cart).reduce((a, k) => (k.split('|')[0] === id ? a + cart[k] : a), 0)
  const add = (p, q = 1, variant = '') => {
    if (!p.active || p.stock <= 0) { toast('Este producto está agotado'); return false }
    const ok = Math.min(q, p.stock - inCart(p.id))
    if (ok <= 0) { toast('Ya tienes todas las unidades disponibles'); return false }
    const k = p.id + (variant ? '|' + variant : '')
    setCart((c) => ({ ...c, [k]: (c[k] || 0) + ok }))
    toast(ok < q ? `Solo agregamos ${ok}: es todo el stock` : 'Agregado al carrito 🛍')
    return true
  }
  const setQty = (k, d) => {
    const p = products.find((x) => x.id === k.split('|')[0])
    if (d > 0 && p && inCart(p.id) >= p.stock) { toast('No hay más unidades disponibles'); return }
    setCart((c) => { const n = (c[k] || 0) + d; const o = { ...c }; if (n < 1) delete o[k]; else o[k] = n; return o })
  }
  const removeKey = (k) => setCart((c) => { const o = { ...c }; delete o[k]; return o })
  const clearCart = () => setCart({})
  const toggleFav = (id) => {
    setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
    toast(favs.includes(id) ? 'Quitado de favoritos' : 'Guardado en favoritos 💗')
  }

  const items = Object.keys(cart).map((k) => {
    const [id, ...v] = k.split('|')
    const p = products.find((x) => x.id === id)
    return p ? { k, p, q: cart[k], v: v.join('|') } : null
  }).filter(Boolean)
  const total = items.reduce((a, x) => a + priceOf(x.p) * x.q, 0)
  const count = items.reduce((a, x) => a + x.q, 0)

  return (
    <Ctx.Provider value={{ products, cats, settings, loading, error, load, toast, toastMsg, cart, items, total, count, favs, inCart, add, setQty, removeKey, clearCart, toggleFav }}>
      {children}
    </Ctx.Provider>
  )
}
