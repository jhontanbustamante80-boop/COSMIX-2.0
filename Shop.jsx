import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Crown, Search, Heart, ShoppingBag, Home, LayoutGrid, Package, Plus, Minus, Trash2, Share2 } from 'lucide-react'
import { supabase } from './supabase.js'
import { useStore, priceOf, oldOf, discOf, saleOn, bs, THEMES } from './Store.jsx'
import { Art, Sheet, Countdown, Welcome, ThemeFx } from './ui.jsx'
import { sfx, buzz, soundOn, setSound, musicEnabled, setMusic, resumeMusicIfNeeded } from './sound.js'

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
      <div className="artw" onClick={() => { sfx.tap(); onOpen(p.id) }}>
        <Art p={p} cat={cat} />
        <div className="tags">
          {out && <b className="tag s">AGOTADO</b>}
          {!out && p.stock <= 3 && <b className="tag s">¡ÚLTIMAS!</b>}
          {p.is_new && <b className="tag">NUEVO</b>}
          {d > 0 && <b className="tag o">-{d}%</b>}
          {p.featured && <b className="tag">DESTACADO</b>}
        </div>
      </div>
      <button className="fav glass press" aria-label="Favorito" onClick={() => { toggleFav(p.id); sfx.fav(); buzz(12) }}>
        <motion.span key={String(favs.includes(p.id))} initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }} style={{ display: 'inline-block' }}>{favs.includes(p.id) ? '♥' : '♡'}</motion.span>
      </button>
      <div className="nm" onClick={() => onOpen(p.id)}>{p.name}</div>
      <div className="pr">
        <span><b>{bs(priceOf(p))}</b>{oldOf(p) > 0 && <s>{bs(oldOf(p))}</s>}</span>
        <button className="plus press" aria-label="Agregar" disabled={out} onClick={() => { if (p.variants?.length) onOpen(p.id); else { add(p, 1); sfx.add(); buzz(15) } }}><Plus size={16} /></button>
      </div>
    </motion.div>
  )
}

function ProductSheet({ p, cat, onClose, goCart }) {
  const { add, inCart, favs, toggleFav, toast, products, cats } = useStore()
  const [q, setQ] = useState(1)
  const [img, setImg] = useState(0)
  const [vs, setVs] = useState({})
  const groups = p.variants || []
  const related = products
    .filter((x) => x.active && x.id !== p.id && x.category_id === p.category_id && x.stock > 0)
    .slice(0, 6)
  if (related.length < 3) {
    const more = products.filter((x) => x.active && x.id !== p.id && x.stock > 0 && !related.find((r) => r.id === x.id)).slice(0, 6 - related.length)
    related.push(...more)
  }
  const nImg = p.images?.length || 1
  const d = discOf(p), left = Math.max(0, p.stock - inCart(p.id))
  const pick = () => (groups.some((g) => !vs[g.n]) ? null : groups.map((g) => g.n + ': ' + vs[g.n]).join(', '))
  const go = (thenCart) => {
    const v = pick()
    if (v === null) { toast('Elige una variante'); sfx.error(); return }
    if (add(p, q, v)) { sfx.add(); buzz(15); onClose(); if (thenCart) goCart() }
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
            {g.o.map((o) => <button key={o} className={'chip glass press' + (vs[g.n] === o ? ' on' : '')} onClick={() => { setVs({ ...vs, [g.n]: o }); sfx.pop() }}>{o}</button>)}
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
      <button className="btn g press" onClick={() => { toggleFav(p.id); sfx.fav() }}>{favs.includes(p.id) ? '♥ Quitar de favoritos' : '♡ Agregar a favoritos'}</button>
      <button className="btn w press" disabled={left <= 0} onClick={() => go(true)}>Comprar por WhatsApp</button>
      {related.length > 0 && (
        <>
          <h3 style={{ marginTop: 18, marginBottom: 8 }}>También te puede gustar</h3>
          <div className="row" style={{ marginBottom: 8 }}>
            {related.map((rp) => {
              const rc = cats.find((c) => c.id === rp.category_id)
              return (
                <div key={rp.id} className="card glass" style={{ flex: '0 0 140px', cursor: 'pointer' }} onClick={() => { onClose(); setTimeout(() => goCart && null, 0) }}>
                  <div className="artw" onClick={(e) => { e.stopPropagation(); /* reopen handled below */ }}>
                    <Art p={rp} cat={rc} />
                  </div>
                  <div className="nm" style={{ minHeight: 28 }}>{rp.name}</div>
                  <div className="pr"><span><b>{bs(priceOf(rp))}</b></span></div>
                  <button className="btn g sm press" style={{ width: '100%', marginTop: 4 }} onClick={(e) => {
                    e.stopPropagation()
                    // close current and open related by setting open via parent - use a custom event
                    window.dispatchEvent(new CustomEvent('cx-open-product', { detail: rp.id }))
                    onClose()
                  }}>Ver</button>
                </div>
              )
            })}
          </div>
        </>
      )}
    </Sheet>
  )
}

function CartSheet({ onClose }) {
  const { items, total, count, setQty, removeKey, clearCart, settings, toast, saveOrderLocal } = useStore()
  const [step, setStep] = useState(0)
  const [f, setF] = useState({ name: '', phone: '', address: '', pay: 'qr', delivery_date: '', gift: false, gift_msg: '', coupon: '' })
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const set = (k, v) => setF({ ...f, [k]: v })

  // Min date = tomorrow
  const minDate = (() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return d.toISOString().slice(0, 10)
  })()

  const send = async () => {
    const e = {}
    if (f.name.trim().length < 2) e.name = 'Escribe tu nombre.'
    if (f.phone.replace(/\D/g, '').length < 7) e.phone = 'Escribe un número válido.'
    if (f.address.trim().length < 4) e.address = 'Indica dirección o forma de entrega.'
    if (!f.delivery_date) e.delivery_date = 'Elige una fecha de entrega.'
    const wa = (settings.whatsapp || '').replace(/\D/g, '')
    if (!wa) e.top = 'La tienda aún no configuró su WhatsApp.'
    setErr(e)
    if (Object.keys(e).length) { sfx.error(); return }
    setBusy(true)
    const payload = {
      p_name: f.name, p_phone: f.phone, p_address: f.address, p_payment: f.pay === 'qr' ? 'qr' : 'efectivo',
      p_items: items.map((x) => ({ product_id: x.p.id, qty: x.q, variant: x.v })),
      p_delivery_date: f.delivery_date || null,
    }
    const { data, error } = await supabase.rpc('create_order', payload)
    setBusy(false)
    if (error) {
      // Fallback without delivery_date if RPC doesn't support it yet
      if (error.message?.includes('delivery') || error.message?.includes('p_delivery')) {
        const { data: d2, error: e2 } = await supabase.rpc('create_order', {
          p_name: f.name, p_phone: f.phone, p_address: f.address + (f.delivery_date ? ` | Entrega: ${f.delivery_date}` : ''), p_payment: f.pay === 'qr' ? 'qr' : 'efectivo',
          p_items: items.map((x) => ({ product_id: x.p.id, qty: x.q, variant: x.v })),
        })
        if (e2) { sfx.error(); setErr({ top: e2.message }); return }
        finish(d2, wa)
        return
      }
      sfx.error(); setErr({ top: error.message }); return
    }
    finish(data, wa)
  }

  const couponPct = f.coupon.trim() === 'NAVIDAD15' ? 15 : ['COSMIX10','BIENVENIDA'].includes(f.coupon.trim()) ? 10 : 0
  const discounted = couponPct ? Math.round(total * (1 - couponPct / 100) * 100) / 100 : total

  const finish = (data, wa) => {
    const lines = items.map((x) => `• ${x.q} × ${x.p.name}${x.v ? ' (' + x.v + ')' : ''} — ${bs(priceOf(x.p) * x.q)}`)
    const giftLine = f.gift ? `\n*Regalo:* Sí${f.gift_msg ? ' — "' + f.gift_msg + '"' : ''}` : ''
    const couponLine = couponPct ? `\n*Cupón:* ${f.coupon.trim()} (−${couponPct}%)` : ''
    const finalTotal = couponPct ? discounted : (data?.total ?? total)
    const text = `Hola, quiero hacer un pedido en ${settings.store_name || 'COSMIX'}:\n\n*Pedido:* ${data?.code || ''}\n*Cliente:* ${f.name}\n*Contacto:* ${f.phone}\n*Entrega:* ${f.address}\n*Fecha de entrega:* ${f.delivery_date || 'A coordinar'}\n*Pago:* ${f.pay === 'qr' ? 'QR' : 'Efectivo'}${giftLine}${couponLine}\n\n*Productos:*\n${lines.join('\n')}\n\n*Total: ${bs(finalTotal)}*\n\n` +
      (f.pay === 'qr' ? 'Pagaré por QR. Envíame el código QR para pagar, por favor. 🙏' : 'Pagaré en efectivo al recibir mi pedido. 🙏')
    setDone({ url: 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text), code: data?.code })
    try { localStorage.setItem('cx_track', JSON.stringify({ code: data?.code, phone: f.phone })) } catch { /* */ }
    saveOrderLocal({ code: data?.code, phone: f.phone, name: f.name, total: data?.total ?? total, delivery_date: f.delivery_date, items: items.map((x) => ({ name: x.p.name, qty: x.q, variant: x.v })) })
    clearCart()
    sfx.buy(); buzz([30, 40, 60])
    toast('Pedido registrado ✅')
  }

  if (done) return (
    <Sheet onClose={onClose}>
      <Confetti /><div className="empty"><motion.div style={{ fontSize: 56 }} initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ duration: 0.6 }}>✅</motion.div><b style={{ color: 'var(--ink)' }}>¡Pedido registrado!</b><br />Toca el botón para enviarlo por WhatsApp.</div>
      {done.code && <><div className="code glass">{done.code}</div><div className="note">Guarda este código. En “Mis pedidos” verás el historial.</div></>}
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
                  <button className="press" aria-label="Menos" onClick={() => { setQty(x.k, -1); sfx.tap() }}><Minus size={14} /></button>
                  <span>{x.q}</span>
                  <button className="press" aria-label="Más" onClick={() => { setQty(x.k, 1); sfx.tap() }}><Plus size={14} /></button>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <b>{bs(priceOf(x.p) * x.q)}</b><br />
                <button className="press" aria-label="Eliminar" style={{ padding: 6 }} onClick={() => { removeKey(x.k); sfx.remove() }}><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
          <div className="tot"><span>Subtotal</span><span>{bs(total)}</span></div>
          <div className="tot b"><span>Total</span><span>{bs(total)}</span></div>
          <button className="btn p press" onClick={() => { setStep(1); sfx.whoosh() }}>Continuar con el pedido</button>
          <button className="btn g press" onClick={() => { clearCart(); toast('Carrito vaciado'); sfx.remove() }}>Vaciar carrito</button>
        </>
      ) : (
        <>
          <h2 style={{ fontFamily: 'Fraunces,Georgia,serif', margin: '4px 0 8px' }}>Datos del pedido</h2>
          <label className="fld">Tu nombre<input value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></label>{err.name && <div className="er">{err.name}</div>}
          <label className="fld">Número de contacto<input type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" /></label>{err.phone && <div className="er">{err.phone}</div>}
          <label className="fld">Dirección o forma de entrega<textarea rows={2} value={f.address} onChange={(e) => set('address', e.target.value)} /></label>{err.address && <div className="er">{err.address}</div>}
          <label className="fld">Fecha de entrega deseada
            <input type="date" min={minDate} value={f.delivery_date} onChange={(e) => set('delivery_date', e.target.value)} />
          </label>{err.delivery_date && <div className="er">{err.delivery_date}</div>}
          <label className="fld" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" checked={f.gift} onChange={(e) => set('gift', e.target.checked)} />
            Es un regalo 🎁
          </label>
          {f.gift && (
            <label className="fld">Mensaje del regalo
              <input value={f.gift_msg} onChange={(e) => set('gift_msg', e.target.value)} placeholder="Feliz cumpleaños..." maxLength={120} />
            </label>
          )}
          <label className="fld">Cupón de descuento
            <input value={f.coupon} onChange={(e) => set('coupon', e.target.value.toUpperCase())} placeholder="Ej: COSMIX10" autoCapitalize="characters" />
          </label>
          {f.coupon && !['COSMIX10','BIENVENIDA','NAVIDAD15'].includes(f.coupon.trim()) && <div className="er">Cupón no válido</div>}
          {['COSMIX10','BIENVENIDA'].includes(f.coupon.trim()) && <div className="note">✅ Cupón aplicado: −10%</div>}
          {f.coupon.trim() === 'NAVIDAD15' && <div className="note">✅ Cupón aplicado: −15%</div>}
          <div className="fld">Forma de pago
            <div className="pay">
              <button className={'glass press' + (f.pay === 'qr' ? ' on' : '')} onClick={() => set('pay', 'qr')}>📲 Pago por QR</button>
              <button className={'glass press' + (f.pay === 'ef' ? ' on' : '')} onClick={() => set('pay', 'ef')}>💵 Efectivo</button>
            </div>
          </div>
          {f.pay === 'qr' && settings.qr_image ? (
            <div className="qr-box glass">
              <img src={settings.qr_image} alt="Código QR de pago" />
              <div className="note" style={{ margin: '8px 0 0' }}>Escanea este QR para pagar. Luego envía el comprobante por WhatsApp.</div>
            </div>
          ) : (
            <div className="note">{f.pay === 'qr' ? 'Te enviaremos el código QR por WhatsApp para pagar.' : 'Pagas en efectivo al recibir tu pedido.'}</div>
          )}
          {couponPct > 0 && <div className="tot"><span>Subtotal</span><span>{bs(total)}</span></div>}
          {couponPct > 0 && <div className="tot"><span>Descuento (−{couponPct}%)</span><span>−{bs(total - discounted)}</span></div>}
          <div className="tot b"><span>Total</span><span>{bs(couponPct ? discounted : total)}</span></div>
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
  const { settings, orderHistory } = useStore()
  const saved = (() => { try { return JSON.parse(localStorage.getItem('cx_track')) || {} } catch { return {} } })()
  const [code, setCode] = useState(saved.code || '')
  const [phone, setPhone] = useState(saved.phone || '')
  const [res, setRes] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState(orderHistory.length ? 'hist' : 'track')

  const look = async () => {
    if (code.trim().length < 4 || phone.replace(/\D/g, '').length < 7) { setMsg('Escribe tu código y el número de contacto que usaste.'); return }
    setBusy(true); setMsg(''); setRes(null)
    const { data, error } = await supabase.rpc('track_order', { p_code: code.trim().toUpperCase(), p_phone: phone })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    if (!data) { setMsg('No encontramos ese pedido. Revisa el código y el número con que compraste.'); return }
    setRes(data)
    try { localStorage.setItem('cx_track', JSON.stringify({ code: code.trim().toUpperCase(), phone })) } catch { /* */ }
  }
  useEffect(() => { if (saved.code && saved.phone && tab === 'track') look() }, []) // eslint-disable-line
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
      <h2 style={{ fontFamily: 'Fraunces,Georgia,serif', margin: '4px 0 8px' }}>Mis pedidos</h2>
      <div className="chips" style={{ marginBottom: 12 }}>
        <button className={'chip glass press' + (tab === 'hist' ? ' on' : '')} onClick={() => setTab('hist')}>Historial</button>
        <button className={'chip glass press' + (tab === 'track' ? ' on' : '')} onClick={() => setTab('track')}>Seguir pedido</button>
      </div>
      {tab === 'hist' ? (
        <>
          {orderHistory.length === 0 ? (
            <div className="empty"><div style={{ fontSize: 40 }}>📦</div>Aún no tienes pedidos guardados en este dispositivo.<br />Cuando hagas un pedido aparecerá aquí.</div>
          ) : (
            orderHistory.map((o, i) => (
              <div key={o.code + i} className="glass" style={{ borderRadius: 18, padding: 12, marginBottom: 10, fontSize: 13 }}>
                <b>{o.code}</b> · {bs(o.total)}
                {o.delivery_date && <div>📅 Entrega: {o.delivery_date}</div>}
                <div style={{ color: 'var(--mut)', marginTop: 4 }}>{(o.items || []).map((x) => `${x.qty}× ${x.name}`).join(', ')}</div>
                <button className="chip glass press" style={{ marginTop: 8 }} onClick={() => { setCode(o.code); setPhone(o.phone || ''); setTab('track') }}>Ver estado</button>
              </div>
            ))
          )}
        </>
      ) : (
        <>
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
        </>
      )}
      {(settings.contact || settings.delivery_info) && <div className="note">{settings.contact && '📞 ' + settings.contact}{settings.delivery_info && ' · 🚚 ' + settings.delivery_info}</div>}
    </Sheet>
  )
}

export default function Shop({ onAdmin }) {
  const { products, cats, settings, loading, error, favs, count, welcomeDone, dismissWelcome } = useStore()
  const [view, setView] = useState('home')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState(null)
  const [flt, setFlt] = useState('all')
  const [sort, setSort] = useState('rel')
  const [openId, setOpenId] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [acc, setAcc] = useState(false)
  const [snd, setSnd] = useState(soundOn())
  const [mus, setMus] = useState(musicEnabled())
  const [showAll, setShowAll] = useState(false)
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('cx_dark') === '1' } catch { return false }
  })
  useEffect(() => {
    document.body.dataset.dark = dark ? '1' : '0'
    try { localStorage.setItem('cx_dark', dark ? '1' : '0') } catch {}
  }, [dark])
  useEffect(() => {
    const h = (e) => { if (e.detail) setOpenId(e.detail) }
    window.addEventListener('cx-open-product', h)
    return () => window.removeEventListener('cx-open-product', h)
  }, [])
  const PHRASES = [
    ['Brilla con', 'tu mejor versión'],
    ['Tu estilo,', 'tu momento'],
    ['Belleza que', 'se nota'],
    ['Look perfecto,', 'cada día'],
    ['Siéntete única', 'hoy'],
    ['Glow up', 'empieza aquí'],
    ['Más que maquillaje,', 'actitud'],
    ['Cuídate con', 'estilo'],
  ]
  const [phraseIdx, setPhraseIdx] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setPhraseIdx((i) => (i + 1) % PHRASES.length), 4500)
    return () => clearInterval(t)
  }, [])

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
  const reset = (v) => { setView(v); setCat(null); setFlt('all'); setQ(''); setShowAll(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const tiles = [...cats.map((c) => ({ id: c.id, n: c.name, e: c.emoji, k: 'c' })), { id: 'n', n: 'Novedades', e: '✨', k: 'f' }, { id: 'o', n: 'Ofertas', e: '🏷️', k: 'f' }]
  const pickTile = (x) => { if (x.k === 'c') { setCat(x.id); setFlt('all') } else { setFlt(x.id); setCat(null) } setView('home'); setShowAll(false) }
  const best = [...shown].sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0)).filter((p) => (p.sold_count || 0) > 0).slice(0, 6)
  const recs = shown.filter((p) => p.stock > 0 && !favs.includes(p.id)).slice(0, 6)
  const so = settings.socials || {}
  const themeMeta = THEMES.find((x) => x.id === (settings.theme || 'default')) || THEMES[0]

  const doShare = async () => {
    const url = window.location.href.split('?')[0]
    const text = `Mira el catálogo de ${settings.store_name || 'COSMIX'} ✨`
    try {
      if (navigator.share) {
        await navigator.share({ title: settings.store_name || 'COSMIX', text, url })
        sfx.success(); buzz(10)
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url)
        sfx.success()
        // Show via temporary
        alert('¡Enlace del catálogo copiado!')
      }
    } catch (e) {
      if (e?.name !== 'AbortError') {
        try { await navigator.clipboard.writeText(url); alert('¡Enlace copiado!') } catch {}
      }
    }
  }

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
  else if (showAll) body = (
    <>
      <h3>Todos los productos<small>{shown.length}</small></h3>
      <div className="chips">
        <button className="chip glass press" onClick={() => setShowAll(false)}>← Volver al inicio</button>
        {[['all', 'Todos'], ['o', 'Ofertas'], ['n', 'Nuevos']].map(([k, l]) => <button key={k} className={'chip glass press' + (flt === k ? ' on' : '')} onClick={() => setFlt(k)}>{l}</button>)}
      </div>
      {grid(flt === 'o' ? shown.filter(saleOn) : flt === 'n' ? shown.filter((p) => p.is_new) : shown)}
    </>
  )
  else body = (
    <>
      <div className="banner glass theme-banner">
        <span className="orb">{themeMeta.emoji}</span>
        <span className="orb o2">✨</span>
        <h2 key={phraseIdx} style={{ minHeight: 68 }}>
          <span style={{ display: 'block', transition: 'opacity .4s' }}>{PHRASES[phraseIdx][0]}</span>
          <span style={{ display: 'block' }}>{PHRASES[phraseIdx][1]}</span>
        </h2>
        <p>{settings.store_name || 'COSMIX'} · Belleza, accesorios y más con estilo.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          <button className="cta press" onClick={() => { setFlt('o'); sfx.tap() }}>Ver ofertas</button>
          <button className="cta press" style={{ background: 'rgba(255,255,255,.25)', color: '#fff' }} onClick={() => { setShowAll(true); sfx.whoosh() }}>Ver todo el catálogo</button>
        </div>
      </div>
      <div className="trust">{[['🚀', 'Envíos rápidos', settings.delivery_info || 'Coordina tu entrega'], ['🛡️', 'Compra segura', 'Revisamos tu stock'], ['💬', 'Atención', 'Por WhatsApp']].map(([e, t, d]) => <div key={t} className="glass"><span>{e}</span><b>{t}</b><small>{d}</small></div>)}</div>
      <h3>Categorías</h3>
      <div className="chips">{tiles.map((x) => <button key={x.id} className="chip glass press" onClick={() => pickTile(x)}>{x.e} {x.n}</button>)}</div>
      {section('Destacados', shown.filter((p) => p.featured))}
      {section('Nuevos productos', shown.filter((p) => p.is_new))}
      {section('Ofertas especiales', shown.filter(saleOn))}
      {section('Más vendidos', best)}
      {section('Recomendados para ti', recs)}
      {shown.length > 0 && (
        <div style={{ textAlign: 'center', margin: '20px 0' }}>
          <button className="btn p press" onClick={() => { setShowAll(true); sfx.whoosh() }}>Ver todos los productos ({shown.length})</button>
        </div>
      )}
      {!shown.length && <div className="empty">Pronto agregaremos productos. ✨</div>}
    </>
  )

  return (
    <div className="wrap">
      <ThemeFx />
      <header>
        <div className="bar glass">
          <div className="logo"><button className="gem press" aria-label="Administración" onClick={onAdmin}><Crown size={16} /></button>COSMIX</div>
          <label className="srch"><Search size={16} /><input type="search" placeholder="Buscar productos" value={q} onChange={(e) => { setQ(e.target.value); setView('home'); setShowAll(false) }} /></label>
          <button className="ib glass press" aria-label="Compartir catálogo" onClick={doShare}><Share2 size={18} /></button>
          <button className="ib glass press" aria-label="Favoritos" onClick={() => setView('favs')}><Heart size={18} />{favs.length > 0 && <span className="badge">{favs.length}</span>}</button>
          <button className="ib glass press" aria-label="Carrito" onClick={() => setCartOpen(true)}><ShoppingBag size={18} />{count > 0 && <motion.span key={count} className="badge" initial={{ scale: 1.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }}>{count}</motion.span>}</button>
        </div>
        {timed.length > 0 ? (
          <button className="ann flash-banner press" onClick={() => { setFlt('o'); setCat(null); setView('home'); setShowAll(false); sfx.tap() }}>
            <span className="flash-left">⚡ OFERTA RELÁMPAGO</span>
            <span className="flash-mid">{timed.length} producto{timed.length > 1 ? 's' : ''} en oferta</span>
            <span className="flash-cd"><Countdown to={ends} /></span>
          </button>
        ) : settings.promo_message ? <div className="ann"><b>{settings.promo_message}</b></div> : null}
      </header>
      <AnimatePresence mode="wait"><motion.main key={loading ? 'l' : view + (searching ? 's' : '') + (showAll ? 'a' : '')} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>{body}</motion.main></AnimatePresence>
      <footer className="glass">
        <b>{settings.store_name || 'COSMIX'}</b>
        {settings.contact && <span>📞 {settings.contact}</span>}
        {settings.delivery_info && <span>🚚 {settings.delivery_info}</span>}
        {so.instagram && <span>Instagram: {so.instagram}</span>}{so.facebook && <span>Facebook: {so.facebook}</span>}{so.tiktok && <span>TikTok: {so.tiktok}</span>}
        <span>Pedidos por WhatsApp · Pago por QR o efectivo</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
          <button className="chip glass press" onClick={() => { const n = !snd; setSnd(n); setSound(n); if (n) sfx.fav() }}>{snd ? '🔊 Sonidos' : '🔇 Sonidos'}</button>
          <button className="chip glass press" onClick={() => {
            const n = !mus
            setMus(n)
            setMusic(n)
            if (n) { resumeMusicIfNeeded(); sfx.chime() }
          }}>{mus ? '🎵 Música' : '🔇 Música'}</button>
          <button className="chip glass press" onClick={doShare}>📤 Compartir catálogo</button>
          <button className="chip glass press" onClick={() => { setDark(!dark); sfx.tap() }}>{dark ? '☀️ Claro' : '🌙 Oscuro'}</button>
        </div>
      </footer>
      <nav className="bn glass">
        <button className={view === 'home' && !showAll ? 'on' : ''} onClick={() => reset('home')}><Home size={20} />Inicio</button>
        <button className={view === 'cats' ? 'on' : ''} onClick={() => setView('cats')}><LayoutGrid size={20} />Categorías</button>
        <button className={view === 'favs' ? 'on' : ''} onClick={() => setView('favs')}><Heart size={20} />Favoritos</button>
        <button onClick={() => setCartOpen(true)}><ShoppingBag size={20} />Carrito</button>
        <button onClick={() => setAcc(true)}><Package size={20} />Pedidos</button>
      </nav>
      <AnimatePresence>
        {!welcomeDone && !loading && <Welcome key="welcome" onDone={() => { dismissWelcome(); sfx.sparkle() }} />}
        {openP && <ProductSheet key={openP.id} p={openP} cat={catOf(openP)} onClose={() => setOpenId(null)} goCart={() => setCartOpen(true)} />}
        {cartOpen && <CartSheet key="cart" onClose={() => setCartOpen(false)} />}
        {acc && <Track key="acc" onClose={() => setAcc(false)} />}
      </AnimatePresence>
    </div>
  )
}
