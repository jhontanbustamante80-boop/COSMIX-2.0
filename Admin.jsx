import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Crown, LogOut, ArrowLeft } from 'lucide-react'
import { supabase } from './supabase.js'
import { useStore, priceOf, saleOn, bs, THEMES } from './Store.jsx'
import { Art, Countdown } from './ui.jsx'

const ENV_EMAIL = import.meta.env.VITE_ADMIN_EMAIL
const ST = ['pendiente', 'confirmado', 'preparado', 'en_camino', 'entregado', 'cancelado']
const TABS = [['panel', '📊 Panel'], ['prod', '📦 Productos'], ['cat', '🗂️ Categorías'], ['ped', '🧾 Pedidos'], ['desc', '⏱️ Descuentos'], ['cfg', '⚙️ Ajustes']]

const isAdmin = async (id) => {
  const { data } = await supabase.from('admins').select('user_id').eq('user_id', id).maybeSingle()
  return !!data
}
const shrink = (file) => new Promise((res) => {
  const im = new Image()
  im.onload = () => {
    const k = Math.min(1, 1000 / Math.max(im.width, im.height))
    const c = document.createElement('canvas')
    c.width = im.width * k; c.height = im.height * k
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
    c.toBlob(res, 'image/jpeg', 0.8)
  }
  im.onerror = () => res(null)
  im.src = URL.createObjectURL(file)
})
const vrTxt = (v) => (v || []).map((g) => g.n + ': ' + g.o.join(', ')).join('; ')
const vrParse = (s) => s.split(';').map((x) => {
  const [n, ...r] = x.split(':')
  return { n: (n || '').trim().replace(/\|/g, ''), o: r.join(':').split(',').map((y) => y.trim().replace(/\|/g, '')).filter(Boolean) }
}).filter((g) => g.n && g.o.length)
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function Login({ onOk, onExit }) {
  const [mail, setMail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    const email = (ENV_EMAIL || mail).trim()
    if (!email || pw.length < 6) { setMsg('Escribe tu contraseña.'); return }
    setBusy(true); setMsg('')
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pw })
    if (error) { setBusy(false); setMsg('Contraseña incorrecta.'); return }
    if (!(await isAdmin(data.user.id))) { await supabase.auth.signOut(); setBusy(false); setMsg('Esta cuenta no es administradora.'); return }
    setBusy(false); onOk()
  }
  return (
    <div className="ctr">
      <motion.div className="glass" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
        <Crown size={38} color="#ff5fa2" />
        <h2 style={{ fontFamily: 'Fraunces,Georgia,serif', margin: '8px 0' }}>Administración</h2>
        {!ENV_EMAIL && <label className="fld" style={{ textAlign: 'left' }}>Correo<input type="email" value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="username" /></label>}
        <label className="fld" style={{ textAlign: 'left' }}>Contraseña<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" onKeyDown={(e) => e.key === 'Enter' && go()} /></label>
        {msg && <div className="er">{msg}</div>}
        <button className="btn p press" disabled={busy} onClick={go}>{busy ? 'Entrando…' : 'Ingresar'}</button>
        <button className="btn g press" onClick={onExit}>Volver a la tienda</button>
      </motion.div>
    </div>
  )
}

function Panel({ orders }) {
  const { products, load, toast } = useStore()
  const cnt = (s) => orders.filter((o) => o.status === s).length
  const sold = orders.filter((o) => o.status !== 'cancelado')
  const sum = (l) => l.reduce((x, o) => x + Number(o.total || 0), 0)
  const today = sold.filter((o) => new Date(o.created_at).toDateString() === new Date().toDateString())
  const stats = [
    ['Productos', products.length], ['Disponibles', products.filter((p) => p.active && p.stock > 0).length], ['Agotados', products.filter((p) => p.stock <= 0).length],
    ['Pocas existencias', products.filter((p) => p.stock > 0 && p.stock <= 5).length], ['Pedidos', orders.length], ['Pendientes', cnt('pendiente')], ['Completados', cnt('entregado')], ['Ventas totales', bs(sum(sold))], ['Ventas de hoy', bs(sum(today))],
  ]
  const max = Math.max(1, ...ST.map(cnt))

  // Products without sales (sold_count === 0 or missing) — "sin ventas"
  const noSales = products.filter((p) => !(p.sold_count > 0))
  // Approximate "no sales in 30 days": products that appear in no recent order_items
  // For simplicity we use sold_count === 0. Admin can still put them on sale.

  const putOnSale = async (list) => {
    if (!list.length) return toast('No hay productos para oferta')
    const end = new Date(Date.now() + 48 * 36e5).toISOString()
    const pct = 15
    const r = await Promise.all(list.map((p) => {
      const base = p.old_price || p.price
      return supabase.from('products').update({
        old_price: base,
        price: Math.round(base * (1 - pct / 100) * 100) / 100,
        sale_ends_at: end,
      }).eq('id', p.id)
    }))
    const bad = r.find((x) => x.error)
    if (bad) toast(bad.error.message)
    else { toast(`Oferta -${pct}% aplicada a ${list.length} producto(s) por 48 h`); load() }
  }

  return (
    <>
      <div className="cats">{stats.map(([l, v]) => <div key={l} className="stat glass"><b>{v}</b>{l}</div>)}</div>
      <h3>Pedidos por estado</h3>
      <div className="glass" style={{ borderRadius: 22, padding: 16, display: 'grid', gap: 10 }}>
        {ST.map((s) => <div key={s} style={{ fontSize: 12 }}>{s.replace('_', ' ')} · {cnt(s)}<div className="bar2" style={{ width: (cnt(s) / max) * 100 + '%' }} /></div>)}
      </div>

      <h3>⚠️ Productos sin ventas<small>{noSales.length}</small></h3>
      <div className="note">Productos que nunca se han vendido (o tienen sold_count = 0). Puedes ponerles oferta con un toque.</div>
      {noSales.length === 0 ? (
        <div className="empty" style={{ padding: 16 }}>¡Todos los productos tienen al menos una venta! 🎉</div>
      ) : (
        <>
          <button className="btn p press" onClick={() => putOnSale(noSales)}>🏷️ Poner oferta a todos (−15% · 48 h)</button>
          <div style={{ height: 8 }} />
          {noSales.slice(0, 12).map((p) => (
            <div key={p.id} className="ln glass">
              <Art p={p} />
              <div className="mid"><b>{p.name}</b>{bs(p.price)} · Stock {p.stock}</div>
              <button className="btn g sm press" onClick={() => putOnSale([p])}>Oferta</button>
            </div>
          ))}
          {noSales.length > 12 && <div className="note">…y {noSales.length - 12} más</div>}
        </>
      )}

      <h3>Pocas existencias</h3>
      {products.filter((p) => p.stock > 0 && p.stock <= 5).map((p) => <div key={p.id} className="ln glass"><div className="mid"><b>{p.name}</b>Quedan {p.stock}</div></div>)}
    </>
  )
}

function Prods() {
  const { products, cats, load, toast } = useStore()
  const [ed, setEd] = useState(null)
  const [msg, setMsg] = useState('')
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const blank = { name: '', description: '', category_id: cats[0]?.id || '', price: '', old_price: '', stock: '', is_new: true, featured: false, active: true, images: [], vt: '' }
  const set = (k, v) => setEd({ ...ed, [k]: v })
  const up = async (files) => {
    setBusy(true); setMsg(''); const urls = []
    for (const f of [...files].slice(0, 6 - ed.images.length)) {
      const blob = (await shrink(f)) || f
      const path = 'p/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg'
      const { error } = await supabase.storage.from('product-images').upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: true })
      if (error) { setMsg('No se pudo subir la foto: ' + error.message); toast('Error al subir la foto'); continue }
      urls.push(supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl)
    }
    setEd((e) => ({ ...e, images: [...e.images, ...urls] })); setBusy(false)
  }
  const save = async () => {
    const price = Number(ed.price), old = Number(ed.old_price) || null, stock = Math.floor(Number(ed.stock))
    if (ed.name.trim().length < 2) return setMsg('Escribe el nombre del producto.')
    if (!(price > 0)) return setMsg('Escribe un precio mayor a 0.')
    if (old && old <= price) return setMsg('El precio anterior debe ser mayor al precio.')
    if (!(stock >= 0)) return setMsg('Escribe las existencias.')
    const row = { name: ed.name.trim(), description: ed.description.trim(), category_id: ed.category_id || null, price, old_price: old, stock, is_new: ed.is_new, featured: ed.featured, active: ed.active, images: ed.images, variants: vrParse(ed.vt) }
    const { error } = ed.id ? await supabase.from('products').update(row).eq('id', ed.id) : await supabase.from('products').insert(row)
    if (error) return setMsg(error.message)
    setEd(null); setMsg(''); toast('Producto guardado ✅'); load()
  }
  const patch = async (id, row, m) => { const { error } = await supabase.from('products').update(row).eq('id', id); if (error) toast(error.message); else { toast(m); load() } }
  const remove = async (id) => {
    if (del !== id) { setDel(id); toast('Toca de nuevo para eliminar'); return }
    const { error } = await supabase.from('products').delete().eq('id', id); setDel(null)
    if (error) toast(error.message); else { toast('Producto eliminado'); load() }
  }
  if (ed) return (
    <>
      <h3>{ed.id ? 'Editar producto' : 'Nuevo producto'}</h3>
      <div className="chips">
        {ed.images.map((m, i) => <div className="thumb" key={m}><img src={m} alt="" /><button aria-label="Quitar foto" onClick={() => set('images', ed.images.filter((_, j) => j !== i))}>✕</button></div>)}
        <label className="chip glass press" style={{ padding: '24px 18px' }}>{busy ? 'Subiendo…' : '📷 Fotos'}<input type="file" accept="image/*" multiple hidden onChange={(e) => up(e.target.files)} /></label>
      </div>
      {msg && <div className="er">{msg}</div>}
      <label className="fld">Nombre<input value={ed.name} onChange={(e) => set('name', e.target.value)} /></label>
      <label className="fld">Descripción<textarea rows={3} value={ed.description} onChange={(e) => set('description', e.target.value)} /></label>
      <label className="fld">Categoría<select value={ed.category_id} onChange={(e) => set('category_id', e.target.value)}>{cats.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}</select></label>
      <div style={{ display: 'flex', gap: 8 }}>
        <label className="fld" style={{ flex: 1 }}>Precio (Bs)<input type="number" min="0" value={ed.price} onChange={(e) => set('price', e.target.value)} /></label>
        <label className="fld" style={{ flex: 1 }}>Precio anterior<input type="number" min="0" value={ed.old_price} onChange={(e) => set('old_price', e.target.value)} /></label>
        <label className="fld" style={{ flex: 1 }}>Stock<input type="number" min="0" value={ed.stock} onChange={(e) => set('stock', e.target.value)} /></label>
      </div>
      <label className="fld">Variantes (ej: Color: Rosa, Lila; Tamaño: 35 cm, 50 cm)<input value={ed.vt} onChange={(e) => set('vt', e.target.value)} /></label>
      <div className="fld" style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <label><input type="checkbox" checked={ed.is_new} onChange={(e) => set('is_new', e.target.checked)} /> Nuevo</label>
        <label><input type="checkbox" checked={ed.featured} onChange={(e) => set('featured', e.target.checked)} /> Destacado</label>
        <label><input type="checkbox" checked={ed.active} onChange={(e) => set('active', e.target.checked)} /> Visible</label>
      </div>
      {msg && <div className="er">{msg}</div>}
      <button className="btn p press" disabled={busy} onClick={save}>Guardar producto</button>
      <button className="btn g press" onClick={() => { setEd(null); setMsg('') }}>Cancelar</button>
    </>
  )
  return (
    <>
      <button className="btn p press" onClick={() => setEd(blank)}>➕ Agregar producto</button>
      <div style={{ height: 10 }} />
      {products.map((p) => (
        <div className="ln glass" key={p.id}>
          <Art p={p} cat={cats.find((c) => c.id === p.category_id)} />
          <div className="mid"><b>{p.name}</b>{bs(priceOf(p))} · Stock {p.stock}{!p.active && ' · oculto'}{(p.sold_count || 0) === 0 && ' · sin ventas'}</div>
          <div style={{ display: 'grid', gap: 4 }}>
            <button className="btn g sm press" onClick={() => patch(p.id, { stock: p.stock > 0 ? 0 : 10 }, p.stock > 0 ? 'Marcado como agotado' : 'Producto repuesto')}>{p.stock > 0 ? 'Agotado' : 'Reponer'}</button>
            <button className="btn g sm press" onClick={() => patch(p.id, { active: !p.active }, p.active ? 'Producto oculto' : 'Producto visible')}>{p.active ? 'Ocultar' : 'Mostrar'}</button>
            <button className="btn g sm press" onClick={() => setEd({ ...p, price: p.price, old_price: p.old_price || '', category_id: p.category_id || '', images: p.images || [], vt: vrTxt(p.variants) })}>Editar</button>
            <button className="btn g sm press" onClick={() => remove(p.id)}>{del === p.id ? '¿Seguro?' : 'Eliminar'}</button>
          </div>
        </div>
      ))}
      {!products.length && <div className="empty">Aún no hay productos. Toca “Agregar producto”.</div>}
    </>
  )
}

function Cats() {
  const { cats, products, load, toast } = useStore()
  const [n, setN] = useState('')
  const [e, setE] = useState('🎁')
  const add = async () => {
    if (n.trim().length < 2) return toast('Escribe el nombre de la categoría')
    const { error } = await supabase.from('categories').insert({ name: n.trim(), slug: slug(n) || 'cat-' + Date.now(), emoji: e.trim() || '🎁', sort_order: cats.length + 1 })
    if (error) toast(error.message); else { setN(''); toast('Categoría agregada'); load() }
  }
  const ren = async (c, name) => {
    if (!name.trim() || name.trim() === c.name) return
    const { error } = await supabase.from('categories').update({ name: name.trim() }).eq('id', c.id)
    if (error) toast(error.message); else { toast('Categoría actualizada'); load() }
  }
  const rm = async (c) => {
    if (products.some((p) => p.category_id === c.id)) return toast('Mueve o elimina primero sus productos')
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) toast(error.message); else { toast('Categoría eliminada'); load() }
  }
  return (
    <>
      <div style={{ display: 'flex', gap: 8 }}>
        <label className="fld" style={{ flex: 1 }}>Nombre<input value={n} onChange={(x) => setN(x.target.value)} /></label>
        <label className="fld" style={{ width: 72 }}>Emoji<input value={e} onChange={(x) => setE(x.target.value)} /></label>
      </div>
      <button className="btn p press" onClick={add}>Agregar categoría</button>
      <div style={{ height: 10 }} />
      {cats.map((c) => (
        <div className="ln glass" key={c.id}>
          <span style={{ fontSize: 26 }}>{c.emoji}</span>
          <div className="mid"><input defaultValue={c.name} onBlur={(x) => ren(c, x.target.value)} style={{ width: '100%', padding: 8, borderRadius: 10, border: '1px solid var(--line)', background: 'var(--glass2)' }} />{products.filter((p) => p.category_id === c.id).length} productos</div>
          <button className="btn g sm press" onClick={() => rm(c)}>Eliminar</button>
        </div>
      ))}
    </>
  )
}

function Orders({ orders, reload }) {
  const { toast } = useStore()
  const [flt, setFlt] = useState('todos')
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const list = orders.filter((o) => (flt === 'todos' || o.status === flt) && (!t || (o.customer_name + ' ' + o.phone + ' ' + (o.code || '')).toLowerCase().includes(t)))
  const setSt = async (o, status) => {
    const { error } = await supabase.from('orders').update({ status }).eq('id', o.id)
    if (error) toast(error.message); else { toast('Pedido ' + status.replace('_', ' ')); reload() }
  }
  return (
    <>
      <label className="fld">Buscar pedido<input placeholder="Nombre, teléfono o código" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="chips">
        {['todos', ...ST].map((s) => <button key={s} className={'chip glass press' + (flt === s ? ' on' : '')} onClick={() => setFlt(s)}>{s.replace('_', ' ')} · {s === 'todos' ? orders.length : orders.filter((o) => o.status === s).length}</button>)}
      </div>
      <button className="btn g press" onClick={reload}>↻ Actualizar pedidos</button>
      <div className="note">Al cancelar un pedido, el stock vuelve solo al inventario.</div>
      {list.map((o) => (
        <div key={o.id} className="glass" style={{ borderRadius: 22, padding: 14, margin: '10px 0', fontSize: 13 }}>
          <b>{o.code}</b> · <b>{o.customer_name}</b> · {bs(o.total)} · {o.payment_method === 'qr' ? 'QR' : 'Efectivo'}<br />
          📞 {o.phone}<br />📍 {o.address}
          {o.delivery_date && <><br />📅 Fecha de entrega: {o.delivery_date}</>}
          <br />
          <span style={{ color: 'var(--mut)' }}>{new Date(o.created_at).toLocaleString()}</span>
          <div style={{ margin: '6px 0' }}>{(o.order_items || []).map((i) => <div key={i.id}>• {i.quantity} × {i.product_name}{i.variant ? ' (' + i.variant + ')' : ''} — {bs(i.unit_price * i.quantity)}</div>)}</div>
          <div className="chips">{ST.map((s) => <button key={s} className={'chip glass press' + (o.status === s ? ' on' : '')} onClick={() => o.status !== s && setSt(o, s)}>{s.replace('_', ' ')}</button>)}</div>
        </div>
      ))}
      {!list.length && <div className="empty">No hay pedidos con ese filtro.</div>}
    </>
  )
}

function Disc() {
  const { products, load, toast } = useStore()
  const [pid, setPid] = useState('')
  const [pct, setPct] = useState(20)
  const [h, setH] = useState(24)
  const apply = async (list) => {
    if (!(pct >= 1 && pct <= 90) || !(h >= 1)) return toast('Descuento de 1 a 90 % y duración de 1 hora o más')
    if (!list.length) return toast('Elige un producto')
    const end = new Date(Date.now() + h * 36e5).toISOString()
    const r = await Promise.all(list.map((p) => { const base = p.old_price || p.price; return supabase.from('products').update({ old_price: base, price: Math.round(base * (1 - pct / 100) * 100) / 100, sale_ends_at: end }).eq('id', p.id) }))
    const bad = r.find((x) => x.error)
    if (bad) toast(bad.error.message); else { toast('Descuento activado ⏱'); load() }
  }
  const clear = async (list) => {
    await Promise.all(list.map((p) => supabase.from('products').update({ price: p.old_price || p.price, old_price: null, sale_ends_at: null }).eq('id', p.id)))
    toast('Descuento quitado'); load()
  }
  const act = products.filter((p) => p.old_price)
  return (
    <>
      <div className="fld" style={{ marginBottom: 0 }}>Porcentaje y duración</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <label className="fld" style={{ flex: 1 }}>Descuento %<input type="number" min="1" max="90" value={pct} onChange={(e) => setPct(+e.target.value)} /></label>
        <label className="fld" style={{ flex: 1 }}>Horas<input type="number" min="1" value={h} onChange={(e) => setH(+e.target.value)} /></label>
      </div>
      <button className="btn p press" onClick={() => apply(products.filter((p) => p.active))}>Aplicar a toda la tienda</button>
      <label className="fld">O solo a un producto<select value={pid} onChange={(e) => setPid(e.target.value)}><option value="">Elige un producto</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <button className="btn g press" onClick={() => apply(products.filter((p) => p.id === pid))}>Aplicar al producto elegido</button>
      <h3>Activos<small>{act.length}</small></h3>
      {act.map((p) => (
        <div className="ln glass" key={p.id}>
          <div className="mid"><b>{p.name}</b>{bs(p.price)} <s>{bs(p.old_price)}</s> {saleOn(p) && p.sale_ends_at ? <span className="cd"><Countdown to={p.sale_ends_at} /></span> : !saleOn(p) ? ' · vencido' : ''}</div>
          <button className="btn g sm press" onClick={() => clear([p])}>Quitar</button>
        </div>
      ))}
      {act.length > 0 && <button className="btn g press" onClick={() => clear(act)}>Quitar todos los descuentos</button>}
    </>
  )
}

function Cfg() {
  const { settings, load, toast } = useStore()
  const so = settings.socials || {}
  const [qrBusy, setQrBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [f, setF] = useState({
    store_name: settings.store_name || '',
    whatsapp: settings.whatsapp || '',
    contact: settings.contact || '',
    delivery_info: settings.delivery_info || '',
    promo_message: settings.promo_message || '',
    instagram: so.instagram || '',
    facebook: so.facebook || '',
    tiktok: so.tiktok || '',
    theme: settings.theme || 'default',
    qr_image: settings.qr_image || '',
  })

  // Sincronizar el formulario cuando settings llega o se actualiza desde Supabase
  useEffect(() => {
    const s = settings.socials || {}
    setF({
      store_name: settings.store_name || '',
      whatsapp: settings.whatsapp || '',
      contact: settings.contact || '',
      delivery_info: settings.delivery_info || '',
      promo_message: settings.promo_message || '',
      instagram: s.instagram || '',
      facebook: s.facebook || '',
      tiktok: s.tiktok || '',
      theme: settings.theme || 'default',
      qr_image: settings.qr_image || '',
    })
  }, [settings])

  const set = (k, v) => setF((prev) => ({ ...prev, [k]: v }))

  // Guarda en la tabla settings (id = 1). Usa upsert por si la fila aún no existe.
  const persist = async (patch, okMsg) => {
    const row = {
      id: 1,
      store_name: (patch.store_name ?? f.store_name) || 'COSMIX',
      whatsapp: String((patch.whatsapp ?? f.whatsapp) || '').replace(/\D/g, ''),
      contact: patch.contact ?? f.contact ?? '',
      delivery_info: patch.delivery_info ?? f.delivery_info ?? '',
      promo_message: patch.promo_message ?? f.promo_message ?? '',
      socials: {
        instagram: patch.instagram ?? f.instagram ?? '',
        facebook: patch.facebook ?? f.facebook ?? '',
        tiktok: patch.tiktok ?? f.tiktok ?? '',
      },
      theme: patch.theme ?? f.theme ?? 'default',
      qr_image: patch.qr_image !== undefined ? (patch.qr_image || null) : (f.qr_image || null),
    }
    // Solo exigir WhatsApp al guardar el formulario completo (no al cambiar tema/QR)
    const isPartial = Object.keys(patch).length > 0
    if (!isPartial && row.whatsapp.length < 8) {
      toast('Escribe un WhatsApp válido con código de país')
      return false
    }
    setSaving(true)
    const { error } = await supabase.from('settings').upsert(row, { onConflict: 'id' })
    setSaving(false)
    if (error) {
      toast(error.message.includes('column') || error.message.includes('qr_image') || error.message.includes('theme')
        ? 'Falta una columna en Supabase. Ejecuta el SQL del README (theme + qr_image).'
        : error.message)
      return false
    }
    if (row.theme) document.body.dataset.theme = row.theme
    toast(okMsg || 'Configuración guardada ✅')
    load()
    return true
  }

  const save = () => persist({})

  const setTheme = async (id) => {
    set('theme', id)
    document.body.dataset.theme = id
    await persist({ theme: id }, 'Tema guardado en la base de datos ✅')
  }

  const F = ([k, l]) => <label className="fld" key={k}>{l}<input value={f[k]} onChange={(e) => set(k, e.target.value)} /></label>
  return (
    <>
      <div className="note" style={{ marginBottom: 12 }}>
        Todo lo de esta pantalla se guarda en Supabase y se ve en cualquier dispositivo.
      </div>
      {[['store_name', 'Nombre de la tienda'], ['whatsapp', 'WhatsApp (con código de país)'], ['contact', 'Información de contacto'], ['delivery_info', 'Información de entregas'], ['promo_message', 'Mensaje promocional (barra superior)'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']].map(F)}

      <h3 style={{ marginTop: 20 }}>🎨 Tema de temporada</h3>
      <div className="note">Al elegir un tema se guarda al instante en la base de datos (todos los clientes lo ven).</div>
      <div className="chips" style={{ flexWrap: 'wrap' }}>
        {THEMES.map((t) => (
          <button
            key={t.id}
            className={'chip glass press' + (f.theme === t.id ? ' on' : '')}
            onClick={() => setTheme(t.id)}
            style={{ fontSize: 14, padding: '10px 14px' }}
            disabled={saving}
          >
            {t.emoji} {t.name}
          </button>
        ))}
      </div>

      <h3 style={{ marginTop: 20 }}>📲 Código QR de pago</h3>
      <div className="note">Al subir el QR se guarda al instante en la base de datos. Se mostrará cuando el cliente elija “Pago por QR”.</div>
      {f.qr_image && (
        <div className="qr-preview glass" style={{ marginBottom: 10 }}>
          <img src={f.qr_image} alt="QR" style={{ maxWidth: 180, borderRadius: 12, display: 'block', margin: '0 auto' }} />
          <button className="btn g sm press" style={{ marginTop: 8 }} disabled={saving} onClick={async () => {
            set('qr_image', '')
            await persist({ qr_image: null }, 'QR eliminado de la base de datos')
          }}>Quitar QR</button>
        </div>
      )}
      <label className="chip glass press" style={{ padding: '14px 18px', display: 'inline-block' }}>
        {qrBusy ? 'Subiendo…' : '📷 Subir imagen QR'}
        <input type="file" accept="image/*" hidden onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          setQrBusy(true)
          const blob = (await shrink(file)) || file
          const path = 'qr/' + Date.now() + '.jpg'
          const { error } = await supabase.storage.from('product-images').upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: true })
          setQrBusy(false)
          if (error) { toast('Error al subir: ' + error.message); return }
          const url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
          set('qr_image', url)
          await persist({ qr_image: url }, 'QR guardado en la base de datos ✅')
        }} />
      </label>

      <button className="btn p press" style={{ marginTop: 16 }} disabled={saving} onClick={save}>
        {saving ? 'Guardando…' : 'Guardar configuración'}
      </button>
    </>
  )
}

export default function Admin({ onExit }) {
  const { load, toast } = useStore()
  const [ok, setOk] = useState(null)
  const [tab, setTab] = useState('panel')
  const [orders, setOrders] = useState([])
  const loadOrders = async () => {
    const { data } = await supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false })
    setOrders(data || [])
  }
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user
      setOk(u ? await isAdmin(u.id) : false)
    })
  }, [])
  useEffect(() => { if (ok) { load(); loadOrders() } }, [ok]) // eslint-disable-line
  useEffect(() => {
    if (!ok) return
    const ch = supabase.channel('adm-orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (p) => { loadOrders(); if (p.eventType === 'INSERT') toast('🛍 Llegó un pedido nuevo') }).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [ok]) // eslint-disable-line
  const out = async () => { await supabase.auth.signOut(); setOk(false) }
  if (ok === null) return <div className="ctr"><div className="glass">Cargando…</div></div>
  if (!ok) return <Login onOk={() => setOk(true)} onExit={onExit} />
  return (
    <div className="wrap">
      <header>
        <div className="bar glass">
          <div className="logo"><span className="gem"><Crown size={16} /></span>Administración</div>
          <span style={{ flex: 1 }} />
          <button className="ib glass press" aria-label="Volver a la tienda" onClick={onExit}><ArrowLeft size={18} /></button>
          <button className="ib glass press" aria-label="Cerrar sesión" onClick={out}><LogOut size={18} /></button>
        </div>
        <div className="chips">{TABS.map(([k, l]) => <button key={k} className={'chip glass press' + (tab === k ? ' on' : '')} onClick={() => { setTab(k); if (k === 'ped' || k === 'panel') loadOrders() }}>{l}</button>)}</div>
      </header>
      <motion.main key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {tab === 'panel' && <Panel orders={orders} />}
        {tab === 'prod' && <Prods />}
        {tab === 'cat' && <Cats />}
        {tab === 'ped' && <Orders orders={orders} reload={loadOrders} />}
        {tab === 'desc' && <Disc />}
        {tab === 'cfg' && <Cfg />}
      </motion.main>
    </div>
  )
}
