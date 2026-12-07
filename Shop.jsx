import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Crown, Search, Heart, ShoppingBag, Home, LayoutGrid, Package, Plus, Minus, Trash2 } from 'lucide-react'
import { supabase } from './supabase.js'
import { useStore, priceOf, oldOf, discOf, saleOn, bs } from './Store.jsx'
import { Art, Sheet, Countdown } from './ui.jsx'
import { sfx, buzz, soundOn, setSound } from './sound.js'

function Confetti() {
  const bits = Array.from({ length: 26 }, (_, i) => ({ i, x: (Math.random() - 0.5) * 360, y: -(120 + Math.random() * 220), r: Math.random() * 720 - 360, c: ['#ff8fbf', '#b79cff', '#ff5fa2', '#ffd1e6', '#ffe08a'][i % 5], d: Math.random() * 0.2 }))
  return (
    <div style={{ position: 'absolute', left: '50%', top: 150, pointerEvents: 'none' }}>
      {bits.map((b) => <motion.span key={b.i} style={{ position: 'absolute', width: 9, height: 14, borderRadius: 3, background: b.c }} initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: b.x, y: [0, b.y, b.y + 320], opacity: [1, 1, 0], rotate: b.r }} transition={{ duration: 1.6, delay: b.d, ease: 'easeOut' }} />)}
    </div>
  )
}

function Card({ p, cat, onOpen, i = 0 }) {
  const { favs, toggleFav, add } = useStore()
  const d = discOf(p), out = p.stock <= 0
  return (
    <motion.div className="card glass" initial={{ opacity: 0, y: 14 }} whileTap={{ scale: 0.97 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(i, 8) * 0.05 }}>
      <div className="artw" onClick={() => onOpen(p.id)}>
        <Art p={p} cat={cat} />
        <div className="tags">
          {out && <b className="tag s">AGOTADO</b>}
          {!out && p.stock <= 3 && <b className="tag s">¡ÚLTIMAS!</b>}
          {p.is_new && <b className="tag">NUEVO</b>}
          {d > 0 && <b className="tag o">-{d}%</b>}
          {p.featured && <b className="tag">DESTACADO</b>}
        </div>
      </div>
      <button className="fav glass press" aria-label="Favorito" onClick={() => toggleFav(p.id)}><motion.span key={String(favs.includes(p.id))} initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }} style={{ display: 'inline-block' }}>{favs.includes(p.id) ? '♥' : '♡'}</motion.span></button>
      <div className="nm" onClick={() => onOpen(p.id)}>{p.name}</div>
      <div className="pr">
        <span><b>{bs(priceOf(p))}</b>{oldOf(p) > 0 && <s>{bs(oldOf(p))}</s>}</span>
        <button className="plus press" aria-label="Agregar" disabled={out} onClick={() => (p.variants?.length ? onOpen(p.id) : add(p, 1))}><Plus size={16} /></button>
      </div>
    </motion.div>
  )
}

function ProductSheet({ p, cat, onClose, goCart }) {
  const { add, inCart, favs, toggleFav, toast } = useStore()
  const [q, setQ] = useState(1)
  const [img, setImg] = useState(0)
  const [vs, setVs] = useState({})
  const groups = p.variants || []
  const nImg = p.images?.length || 1
  const d = discOf(p), left = Math.max(0, p.stock - inCart(p.id))
  const pick = () => (groups.some((g) => !vs[g.n]) ? null : groups.map((g) => g.n + ': ' + vs[g.n]).join(', '))
  const go = (thenCart) => {
    const v = pick()
    if (v === null) { toast('Elige una variante'); return }
    if (add(p, q, v)) { onClose(); if (thenCart) goCart() }
  }
  return (
    <Sheet onClose={onClose}>
      <div onClick={() => setImg((img + 1) % nImg)}><Art p={p} i={img} cat={cat} big /></div>
      <div className="dots">{Array.from({ length: nImg }, (_, i) => <i key={i} className={i === img ? 'on' : ''} />)}</div>
      <div className="tags" style={{ position: 'static', marginBottom: 6 }}>
        {p.is_new && <b className="tag">NUEVO</b>}{d > 0 && <b className="tag o">OFERTA -{d}%</b>}{p.featured && <b className="tag">DESTACADO</b>}
      </div>
      <h2 style={{ fontFamily: 'Fraunces,Georgia,serif', margin: '4px 0' }}>{p.name}</h2>
      <div><b style={{ fontSize: 24 }}>{bs(priceOf(p))}</b>{oldOf(p) > 0 && <s style={{ color: 'var(--mut)', marginLeft: 8 }}>{bs(oldOf(p))}</s>}</div>
      {saleOn(p) && p.sale_ends_at && <div style={{ margin: '6px 0' }}><span className="cd"><Countdown to={p.sale_ends_at} /></span></div>}
      <p style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--mut)' }}>{p.description}</p>
      <div style={{ fontSize: 13, fontWeight: 700, color: p.stock > 0 ? '#1f9d6a' : '#e0245e' }}>
        {p.stock <= 0 ? 'Agotado' : p.stock <= 5 ? `Quedan solo ${p.stock} unidades` : 'Disponible'}
      </div>
      {groups.map((g) => (
        <div key={g.n} style={{ margin: '8px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--mut)' }}>{g.n}</div>
          <div className="chips">
            {g.o.map((o) => <button key={o} className={'chip glass press' + (vs[g.n] === o ? ' on' : '')} onClick={() => setVs({ ...vs, [g.n]: o })}>{o}</button>)}
          </div>
        </div>
      ))}
      {p.stock > 0 && (
        <div className="stk">
          <div className="qty">
            <button className="press" aria-label="Menos" onClick={() => setQ(Math.max(1, q - 1))}><Minus size={16} /></button>
            <span>{q}</span>
            <button className="press" aria-label="Más" onClick={() => setQ(Math.min(Math.max(1, left), q + 1))}><Plus size={16} /></button>
          </div>
          <span style={{ fontSize: 12, color: 'var(--mut)' }}>Máx. {p.stock}</span>
        </div>
      )}
      <button className="btn p press" disabled={left <= 0} onClick={() => go(false)}>{p.stock <= 0 ? 'Producto agotado' : left <= 0 ? 'Ya tienes todo el stock en tu carrito' : 'Agregar al carrito'}</button>
      <button className="btn g press" onClick={() => toggleFav(p.id)}>{favs.includes(p.id) ? '♥ Quitar de favoritos' : '♡ Agregar a favoritos'}</button>
      <button className="btn w press" disabled={left <= 0} onClick={() => go(true)}>Comprar por WhatsApp</button>
    </Sheet>
  )
}

function CartSheet({ onClose }) {
  const { items, total, count, setQty, removeKey, clearCart, settings, toast } = useStore()
  const [step, setStep] = useState(0)
  const [f, setF] = useState({ name: '', phone: '', address: '', pay: 'qr' })
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const set = (k, v) => setF({ ...f, [k]: v })

  const send = async () => {
    const e = {}
    if (f.name.trim().length < 2) e.name = 'Escribe tu nombre.'
    if (f.phone.replace(/\D/g, '').length < 7) e.phone = 'Escribe un número válido.'
    if (f.address.trim().length < 4) e.address = 'Indica dirección o forma de entrega.'
    const wa = (settings.whatsapp || '').replace(/\D/g, '')
    if (!wa) e.top = 'La tienda aún no configuró su WhatsApp.'
    setErr(e)
    if (Object.keys(e).length) return
    setBusy(true)
    const { data, error } = await supabase.rpc('create_order', {
      p_name: f.name, p_phone: f.phone, p_address: f.address, p_payment: f.pay === 'qr' ? 'qr' : 'efectivo',
      p_items: items.map((x) => ({ product_id: x.p.id, qty: x.q, variant: x.v })),
    })
    setBusy(false)
    if (error) { sfx.error(); setErr({ top: error.message }); return }
    const lines = items.map((x) => `• ${x.q} × ${x.p.name}${x.v ? ' (' + x.v + ')' : ''} — ${bs(priceOf(x.p) * x.q)}`)
    const text = `Hola, quiero hacer un pedido en ${settings.store_name || 'COSMIX'}:\n\n*Pedido:* ${data?.code || ''}\n*Cliente:* ${f.name}\n*Contacto:* ${f.phone}\n*Entrega:* ${f.address}\n*Pago:* ${f.pay === 'qr' ? 'QR' : 'Efectivo'}\n\n*Productos:*\n${lines.join('\n')}\n\n*Total: ${bs(data?.total ?? total)}*\n\n` +
      (f.pay === 'qr' ? 'Pagaré por QR. Envíame el código QR para pagar, por favor. 🙏' : 'Pagaré en efectivo al recibir mi pedido. 🙏')
    setDone({ url: 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text), code: data?.code })
    try { localStorage.setItem('cx_track', JSON.stringify({ code: data?.code, phone: f.phone })) } catch { /* sin almacenamiento */ }
    clearCart()
    sfx.buy(); buzz([30, 40, 60])
    toast('Pedido registrado ✅')
  }

  if (done) return (
    <Sheet onClose={onClose}>
      <Confetti /><div className="empty"><motion.div style={{ fontSize: 56 }} initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ duration: 0.6 }}>✅</motion.div><b style={{ color: 'var(--ink)' }}>¡Pedido registrado!</b><br />Toca el botón para enviarlo por WhatsApp.</div>
      {done.code && <><div className="code glass">{done.code}</div><div className="note">Guarda este código. En “Mi pedido” verás cómo va tu pedido.</div></>}
      <a className="btn w press" href={done.url} target="_blank" rel="noreferrer">Abrir WhatsApp</a>
    </Sheet>
  )
  if (!items.length) return (
    <Sheet onClose={onClose}>
      <div className="empty"><div style={{ fontSize: 46 }}>🛍</div>Tu carrito está vacío.<br />Agrega productos para armar tu pedido.</div>
      <button className="btn p press" onClick={onClose}>Seguir comprando</button>
    </Sheet>
  )
  return (
    <Sheet onClose={onClose}>
      {step === 0 ? (
        <>
          <h2 style={{ fontFamily: 'Fraunces,Georgia,serif', margin: '4px 0 12px' }}>Tu carrito · {count}</h2>
          {items.map((x) => (
            <div className="ln glass" key={x.k}>
              <Art p={x.p} />
              <div className="mid">
                <b>{x.p.name}</b>{x.v && <small style={{ color: 'var(--mut)' }}>{x.v}</small>}
                <div>{bs(priceOf(x.p))}</div>
                <div className="qty" style={{ marginTop: 4 }}>
                  <button className="press" aria-label="Menos" onClick={() => setQty(x.k, -1)}><Minus size={14} /></button>
                  <span>{x.q}</span>
                  <button className="press" aria-label="Más" onClick={() => setQty(x.k, 1)}><Plus size={14} /></button>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <b>{bs(priceOf(x.p) * x.q)}</b><br />
                <button className="press" aria-label="Eliminar" style={{ padding: 6 }} onClick={() => removeKey(x.k)}><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
          <div className="tot"><span>Subtotal</span><span>{bs(total)}</span></div>
          <div className="tot b"><span>Total</span><span>{bs(total)}</span></div>
          <button className="btn p press" onClick={() => setStep(1)}>Continuar con el pedido</button>
          <button className="btn g press" onClick={() => { clearCart(); toast('Carrito vaciado') }}>Vaciar carrito</button>
        </>
      ) : (
        <>
          <h2 style={{ fontFamily: 'Fraunces,Georgia,serif', margin: '4px 0 8px' }}>Datos del pedido</h2>
          <label className="fld">Tu nombre<input value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></label>{err.name && <div className="er">{err.name}</div>}
          <label className="fld">Número de contacto<input type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" /></label>{err.phone && <div className="er">{err.phone}</div>}
          <label className="fld">Dirección o forma de entrega<textarea rows={2} value={f.address} onChange={(e) => set('address', e.target.value)} /></label>{err.address && <div className="er">{err.address}</div>}
          <div className="fld">Forma de pago
            <div className="pay">
              <button className={'glass press' + (f.pay === 'qr' ? ' on' : '')} onClick={() => set('pay', 'qr')}>📲 Pago por QR</button>
              <button className={'glass press' + (f.pay === 'ef' ? ' on' : '')} onClick={() => set('pay', 'ef')}>💵 Efectivo</button>
            </div>
          </div>
          <div className="note">{f.pay === 'qr' ? 'Te enviaremos el código QR por WhatsApp para pagar.' : 'Pagas en efectivo al recibir tu pedido.'}</div>
          <div className="tot b"><span>Total</span><span>{bs(total)}</span></div>
          {err.top && <div className="er">{err.top}</div>}
          <button className="btn w press" disabled={busy} onClick={send}>{busy ? 'Verificando existencias…' : 'Enviar pedido'}</button>
          <button className="btn g press" onClick={() => setStep(0)}>Volver al carrito</button>
        </>
      )}
    </Sheet>
  )
}

const STEPS = [['pendiente', 'Pedido recibido', '🕐'], ['confirmado', 'Confirmado', '✅'], ['preparado', 'Preparado', '📦'], ['en_camino', 'En camino', '🛵'], ['entregado', 'Entregado', '🎉']]

function Track({ onClose }) {
  const { settings } = useStore()
  const saved = (() => { try { return JSON.parse(localStorage.getItem('cx_track')) || {} } catch { return {} } })()
  const [code, setCode] = useState(saved.code || '')
  const [phone, setPhone] = useState(saved.phone || '')
  const [res, setRes] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const look = async () => {
    if (code.trim().length < 4 || phone.replace(/\D/g, '').length < 7) { setMsg('Escribe tu código y el número de contacto que usaste.'); return }
    setBusy(true); setMsg(''); setRes(null)
    const { data, error } = await supabase.rpc('track_order', { p_code: code.trim().toUpperCase(), p_phone: phone })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    if (!data) { setMsg('No encontramos ese pedido. Revisa el código y el número con que compraste.'); return }
    setRes(data)
    try { localStorage.setItem('cx_track', JSON.stringify({ code: code.trim().toUpperCase(), phone })) } catch { /* sin almacenamiento */ }
  }
  useEffect(() => { if (saved.code && saved.phone) look() }, []) // eslint-disable-line
  useEffect(() => {
    if (!res) return
    const i = setInterval(async () => {
      const { data } = await supabase.rpc('track_order', { p_code: res.code, p_phone: phone })
      if (data) setRes(data)
    }, 15000)
    return () => clearInterval(i)
  }, [res?.code]) // eslint-disable-line
  const idx = res ? STEPS.findIndex((x) => x[0] === res.status) : -1
  return (
    <Sheet onClose={onClose}>
      <h2 style={{ fontFamily: 'Fraunces,Georgia,serif', margin: '4px 0 8px' }}>Mi pedido</h2>
      <label className="fld">Código del pedido<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="CX-XXXXXX" autoCapitalize="characters" /></label>
      <label className="fld">Número de contacto<input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
      {msg && <div className="er">{msg}</div>}
      <button className="btn p press" disabled={busy} onClick={look}>{busy ? 'Buscando…' : 'Ver estado de mi pedido'}</button>
      {res && (
        <>
          <div className="code glass">{res.code}</div>
          {res.status === 'cancelado' ? (
            <div className="empty"><div style={{ fontSize: 40 }}>❌</div><b style={{ color: 'var(--ink)' }}>Pedido cancelado</b><br />Escríbenos por WhatsApp si tienes dudas.</div>
          ) : (
            <div className="tl">
              {STEPS.map((x, i) => <div key={x[0]} className={(i <= idx ? 'on' : '') + (i === idx ? ' cur' : '')}><i>{x[2]}</i><b>{x[1]}</b></div>)}
            </div>
          )}
          <div className="tot b"><span>Total</span><span>{bs(res.total)}</span></div>
          {(res.items || []).map((x, i) => <div className="tot" key={i}><span>{x.qty} × {x.name}{x.variant ? ' (' + x.variant + ')' : ''}</span></div>)}
        </>
      )}
      {(settings.contact || settings.delivery_info) && <div className="note">{settings.contact && '📞 ' + settings.contact}{settings.delivery_info && ' · 🚚 ' + settings.delivery_info}</div>}
    </Sheet>
  )
}

export default function Shop({ onAdmin }) {
  const { products, cats, settings, loading, error, favs, count } = useStore()
  const [view, setView] = useState('home')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState(null)
  const [flt, setFlt] = useState('all')
  const [sort, setSort] = useState('rel')
  const [openId, setOpenId] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [acc, setAcc] = useState(false)
  const [snd, setSnd] = useState(soundOn())

  const shown = products.filter((p) => p.active)
  const catOf = (p) => cats.find((c) => c.id === p.category_id)
  const openP = shown.find((p) => p.id === openId)
  const timed = shown.filter((p) => saleOn(p) && p.sale_ends_at)
  const ends = timed.length ? Math.min(...timed.map((p) => new Date(p.sale_ends_at).getTime())) : 0
  const searching = q.trim() || cat || flt !== 'all'
  const t = q.trim().toLowerCase()
  let results = shown.filter((p) => {
    if (t && !(p.name + ' ' + p.description + ' ' + (catOf(p)?.name || '')).toLowerCase().includes(t)) return false
    if (cat && p.category_id !== cat) return false
    if (flt === 'o' && !saleOn(p)) return false
    if (flt === 'n' && !p.is_new) return false
    return true
  })
  if (sort === 'lo') results = [...results].sort((a, b) => priceOf(a) - priceOf(b))
  if (sort === 'hi') results = [...results].sort((a, b) => priceOf(b) - priceOf(a))
  if (sort === 'new') results = [...results].sort((a, b) => Number(b.is_new) - Number(a.is_new))

  const grid = (l) => <div className="grid">{l.map((p, i) => <Card key={p.id} i={i} p={p} cat={catOf(p)} onOpen={setOpenId} />)}</div>
  const section = (title, l) => l.length > 0 && (
    <>
      <h3>{title}</h3>
      <div className="row">{l.map((p, i) => <Card key={p.id} i={i} p={p} cat={catOf(p)} onOpen={setOpenId} />)}</div>
    </>
  )
  const reset = (v) => { setView(v); setCat(null); setFlt('all'); setQ(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const tiles = [...cats.map((c) => ({ id: c.id, n: c.name, e: c.emoji, k: 'c' })), { id: 'n', n: 'Novedades', e: '✨', k: 'f' }, { id: 'o', n: 'Ofertas', e: '🏷️', k: 'f' }]
  const pickTile = (x) => { if (x.k === 'c') { setCat(x.id); setFlt('all') } else { setFlt(x.id); setCat(null) } setView('home') }
  const best = [...shown].sort((a, b) => b.sold_count - a.sold_count).filter((p) => p.sold_count > 0).slice(0, 6)
  const recs = shown.filter((p) => p.stock > 0 && !favs.includes(p.id)).slice(0, 6)
  const so = settings.socials || {}

  let body
  if (loading) body = <div className="grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="card glass skel" />)}</div>
  else if (error) body = <div className="empty er">No se pudo cargar la tienda: {error}</div>
  else if (view === 'cats') body = (<><h3>Categorías</h3><div className="cats">{tiles.map((x) => <button key={x.id} className="cat glass press" onClick={() => pickTile(x)}><i>{x.e}</i>{x.n}</button>)}</div></>)
  else if (view === 'favs') { const l = shown.filter((p) => favs.includes(p.id)); body = (<><h3>Mis favoritos<small>{l.length}</small></h3>{l.length ? grid(l) : <div className="empty"><div style={{ fontSize: 46 }}>💗</div>Aún no tienes favoritos.<br />Toca el corazón de un producto para guardarlo.</div>}</>) }
  else if (searching) body = (
    <>
      <h3>{cat ? (cats.find((c) => c.id === cat)?.name) : 'Resultados'}<small>{results.length} productos</small></h3>
      <div className="chips">
        {[['all', 'Todos'], ['o', 'Ofertas'], ['n', 'Nuevos']].map(([k, l]) => <button key={k} className={'chip glass press' + (flt === k ? ' on' : '')} onClick={() => setFlt(k)}>{l}</button>)}
        {cat && <button className="chip glass press" onClick={() => setCat(null)}>✕ Quitar categoría</button>}
      </div>
      <div style={{ margin: '6px 0 12px' }}>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar">
          <option value="rel">Relevancia</option><option value="lo">Precio: menor a mayor</option><option value="hi">Precio: mayor a menor</option><option value="new">Novedades</option>
        </select>
      </div>
      {results.length ? grid(results) : <div className="empty">No encontramos productos con esa búsqueda.<br />Prueba con otra palabra o quita los filtros.</div>}
    </>
  )
  else body = (
    <>
      <div className="banner glass"><span className="orb">🌸</span><span className="orb o2">✨</span><h2>Brilla con<br />{settings.store_name || 'COSMIX'}</h2><p>Belleza, accesorios, mochilas y peluches con estilo.</p><button className="cta press" onClick={() => setFlt('o')}>Ver ofertas</button></div>
      <div className="trust">{[['🚀', 'Envíos rápidos', settings.delivery_info || 'Coordina tu entrega'], ['🛡️', 'Compra segura', 'Revisamos tu stock'], ['💬', 'Atención', 'Por WhatsApp']].map(([e, t, d]) => <div key={t} className="glass"><span>{e}</span><b>{t}</b><small>{d}</small></div>)}</div>
      <h3>Categorías</h3>
      <div className="chips">{tiles.map((x) => <button key={x.id} className="chip glass press" onClick={() => pickTile(x)}>{x.e} {x.n}</button>)}</div>
      {section('Destacados', shown.filter((p) => p.featured))}
      {section('Nuevos productos', shown.filter((p) => p.is_new))}
      {section('Ofertas especiales', shown.filter(saleOn))}
      {section('Más vendidos', best)}
      {section('Recomendados para ti', recs)}
      {!shown.length && <div className="empty">Pronto agregaremos productos. ✨</div>}
    </>
  )

  return (
    <div className="wrap">
      <header>
        <div className="bar glass">
          <div className="logo"><button className="gem press" aria-label="Administración" onClick={onAdmin}><Crown size={16} /></button>COSMIX</div>
          <label className="srch"><Search size={16} /><input type="search" placeholder="Buscar productos" value={q} onChange={(e) => { setQ(e.target.value); setView('home') }} /></label>
          <button className="ib glass press" aria-label="Favoritos" onClick={() => setView('favs')}><Heart size={18} />{favs.length > 0 && <span className="badge">{favs.length}</span>}</button>
          <button className="ib glass press" aria-label="Carrito" onClick={() => setCartOpen(true)}><ShoppingBag size={18} />{count > 0 && <motion.span key={count} className="badge" initial={{ scale: 1.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }}>{count}</motion.span>}</button>
        </div>
        {timed.length > 0 ? (
          <button className="ann press" onClick={() => { setFlt('o'); setCat(null); setView('home') }}><b>🔥 Ofertas por tiempo limitado</b><span><Countdown to={ends} /></span></button>
        ) : settings.promo_message ? <div className="ann"><b>{settings.promo_message}</b></div> : null}
      </header>
      <AnimatePresence mode="wait"><motion.main key={loading ? 'l' : view + (searching ? 's' : '')} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>{body}</motion.main></AnimatePresence>
      <footer className="glass">
        <b>{settings.store_name || 'COSMIX'}</b>
        {settings.contact && <span>📞 {settings.contact}</span>}
        {settings.delivery_info && <span>🚚 {settings.delivery_info}</span>}
        {so.instagram && <span>Instagram: {so.instagram}</span>}{so.facebook && <span>Facebook: {so.facebook}</span>}{so.tiktok && <span>TikTok: {so.tiktok}</span>}
        <span>Pedidos por WhatsApp · Pago por QR o efectivo</span>
        <button className="chip glass press" style={{ justifySelf: 'start' }} onClick={() => { setSnd(!snd); setSound(!snd); if (!snd) sfx.fav() }}>{snd ? '🔊 Sonidos activados' : '🔇 Sonidos desactivados'}</button>
      </footer>
      <nav className="bn glass">
        <button className={view === 'home' ? 'on' : ''} onClick={() => reset('home')}><Home size={20} />Inicio</button>
        <button className={view === 'cats' ? 'on' : ''} onClick={() => setView('cats')}><LayoutGrid size={20} />Categorías</button>
        <button className={view === 'favs' ? 'on' : ''} onClick={() => setView('favs')}><Heart size={20} />Favoritos</button>
        <button onClick={() => setCartOpen(true)}><ShoppingBag size={20} />Carrito</button>
        <button onClick={() => setAcc(true)}><Package size={20} />Mi pedido</button>
      </nav>
      <AnimatePresence>
        {openP && <ProductSheet key={openP.id} p={openP} cat={catOf(openP)} onClose={() => setOpenId(null)} goCart={() => setCartOpen(true)} />}
        {cartOpen && <CartSheet key="cart" onClose={() => setCartOpen(false)} />}
        {acc && <Track key="acc" onClose={() => setAcc(false)} />}
      </AnimatePresence>
    </div>
  )
}
