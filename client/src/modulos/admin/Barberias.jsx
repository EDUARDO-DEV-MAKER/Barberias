// Funciones del Excel: A01 Alta de barbería, A02 Lista y búsqueda, A03 Suspender o reactivar
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { Aviso, Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'

const ROLES = [
  { valor: 'dueno', texto: 'Dueño' },
  { valor: 'encargado', texto: 'Encargado' },
  { valor: 'recepcion', texto: 'Recepción' },
  { valor: 'barbero', texto: 'Barbero' },
]
const etiquetaRol = (rol) => ROLES.find((r) => r.valor === rol)?.texto ?? rol

const slugDe = (texto) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const vacioForm = { id: null, nombre: '', slug: '', telefono: '', plan_id: '' }
const vacioMiembro = { nombre: '', correo: '', clave: '', rol: 'dueno', sucursal_id: '' }


// Detalle desplegable: sucursales y usuarios de una barbería, con edición.
function Detalle({ barberia, alCambiar, setError, setAviso }) {
  const [nuevaSucursal, setNuevaSucursal] = useState('')
  const [editSucursal, setEditSucursal] = useState(null)
  const [editUsuario, setEditUsuario] = useState(null)
  const [nuevo, setNuevo] = useState(vacioMiembro)

  async function ejecutar(fn, mensajeOk) {
    setError('')
    setAviso('')
    try {
      await fn()
      if (mensajeOk) setAviso(mensajeOk)
      alCambiar()
      return true
    } catch (err) {
      setError(err.message)
      return false
    }
  }

  const id = barberia.id
  const crearSucursal = (e) => {
    e.preventDefault()
    ejecutar(() => api(`/api/admin/barberias/${id}/sucursales`, { metodo: 'POST', cuerpo: { nombre: nuevaSucursal } }), 'Sucursal agregada.')
      .then((ok) => ok && setNuevaSucursal(''))
  }
  const guardarSucursal = () =>
    ejecutar(() => api(`/api/admin/barberias/${id}/sucursales/${editSucursal.id}`, { metodo: 'PUT', cuerpo: { nombre: editSucursal.nombre } }), 'Sucursal actualizada.')
      .then((ok) => ok && setEditSucursal(null))
  const borrarSucursal = (s) => {
    if (!window.confirm(`¿Eliminar la sucursal "${s.nombre}"?`)) return
    ejecutar(() => api(`/api/admin/barberias/${id}/sucursales/${s.id}`, { metodo: 'DELETE' }), 'Sucursal eliminada.')
  }
  const guardarUsuario = () =>
    ejecutar(() => api(`/api/admin/barberias/${id}/miembros/${editUsuario.usuario_id}`, { metodo: 'PUT', cuerpo: { nombre: editUsuario.nombre, correo: editUsuario.correo, rol: editUsuario.rol, sucursal_id: editUsuario.sucursal_id } }), 'Usuario actualizado.')
      .then((ok) => ok && setEditUsuario(null))
  const quitarUsuario = (u) => {
    if (!window.confirm(`¿Quitar a ${u.nombre} de ${barberia.nombre}?`)) return
    ejecutar(() => api(`/api/admin/barberias/${id}/miembros/${u.usuario_id}`, { metodo: 'DELETE' }), 'Usuario quitado.')
  }
  const agregarUsuario = (e) => {
    e.preventDefault()
    ejecutar(() => api(`/api/admin/barberias/${id}/miembros`, { metodo: 'POST', cuerpo: nuevo }), 'Usuario agregado. Compártele su contraseña inicial.')
      .then((ok) => ok && setNuevo(vacioMiembro))
  }

  return (
    <div className="mt-4 grid gap-6 rounded-xl bg-slate-50 p-4 xl:grid-cols-2">
      <section>
        <h3 className="mb-3 font-semibold text-slate-900">Sucursales ({barberia.sucursalesLista.length} de {barberia.max_sucursales ?? '—'})</h3>
        {barberia.sucursalesLista.length === 0 ? (
          <p className="mb-3 text-sm text-slate-400">Sin sucursales.</p>
        ) : (
          <ul className="mb-3 divide-y divide-slate-200">
            {barberia.sucursalesLista.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2">
                {editSucursal?.id === s.id ? (
                  <>
                    <input className={claseInput} value={editSucursal.nombre} onChange={(e) => setEditSucursal({ ...editSucursal, nombre: e.target.value })} />
                    <button onClick={guardarSucursal} className="font-medium text-azul hover:underline">Guardar</button>
                    <button onClick={() => setEditSucursal(null)} className="text-slate-500 hover:underline">Cancelar</button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-slate-900">{s.nombre}</span>
                    <button onClick={() => setEditSucursal({ id: s.id, nombre: s.nombre })} className="font-medium text-azul hover:underline">Editar</button>
                    <button onClick={() => borrarSucursal(s)} className="font-medium text-rojo hover:underline">Eliminar</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={crearSucursal} className="flex gap-3">
          <input required placeholder="Nombre de la nueva sucursal" className={claseInput} value={nuevaSucursal} onChange={(e) => setNuevaSucursal(e.target.value)} />
          <Boton type="submit">Agregar</Boton>
        </form>
      </section>

      <section>
        <h3 className="mb-3 font-semibold text-slate-900">Usuarios ({barberia.usuarios.length})</h3>
        {barberia.usuarios.length === 0 ? (
          <p className="mb-3 text-sm text-slate-400">Esta barbería todavía no tiene usuarios.</p>
        ) : (
          <ul className="mb-3 divide-y divide-slate-200">
            {barberia.usuarios.map((u) => (
              <li key={u.usuario_id} className="flex flex-wrap items-center gap-3 py-2">
                {editUsuario?.usuario_id === u.usuario_id ? (
                  <>
                    <input className={`${claseInput} min-w-[10rem] flex-1`} value={editUsuario.nombre} onChange={(e) => setEditUsuario({ ...editUsuario, nombre: e.target.value })} />
                    <input type="text" inputMode="email" className={`${claseInput} min-w-[12rem] flex-1`} value={editUsuario.correo} onChange={(e) => setEditUsuario({ ...editUsuario, correo: e.target.value })} />
                    <select className={claseInput} value={editUsuario.rol} onChange={(e) => setEditUsuario({ ...editUsuario, rol: e.target.value })}>
                      {ROLES.map((r) => <option key={r.valor} value={r.valor}>{r.texto}</option>)}
                    </select>
                    <select className={claseInput} value={editUsuario.sucursal_id ?? ''} onChange={(e) => setEditUsuario({ ...editUsuario, sucursal_id: e.target.value || null })}>
                      <option value="">Todas las sucursales</option>
                      {barberia.sucursalesLista.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                    </select>
                    <button onClick={guardarUsuario} className="font-medium text-azul hover:underline">Guardar</button>
                    <button onClick={() => setEditUsuario(null)} className="text-slate-500 hover:underline">Cancelar</button>
                  </>
                ) : (
                  <>
                    <div className="min-w-[10rem] flex-1">
                      <p className="text-slate-900">{u.nombre}</p>
                      <p className="text-xs text-slate-500">{u.correo} · {barberia.sucursalesLista.find((s) => s.id === u.sucursal_id)?.nombre ?? 'Todas las sucursales'}</p>
                    </div>
                    <Badge>{etiquetaRol(u.rol)}</Badge>
                    <button onClick={() => setEditUsuario({ usuario_id: u.usuario_id, nombre: u.nombre, correo: u.correo, rol: u.rol, sucursal_id: u.sucursal_id })} className="font-medium text-azul hover:underline">Editar</button>
                    <button onClick={() => quitarUsuario(u)} className="font-medium text-rojo hover:underline">Quitar</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={agregarUsuario} className="grid gap-3 sm:grid-cols-2">
          <input required placeholder="Nombre" className={claseInput} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
          <input required type="text" inputMode="email" placeholder="Correo" className={claseInput} value={nuevo.correo} onChange={(e) => setNuevo({ ...nuevo, correo: e.target.value })} />
          <input required minLength={10} placeholder="Contraseña inicial (10+)" className={claseInput} value={nuevo.clave} onChange={(e) => setNuevo({ ...nuevo, clave: e.target.value })} />
          <select className={claseInput} value={nuevo.rol} onChange={(e) => setNuevo({ ...nuevo, rol: e.target.value })}>
            {ROLES.map((r) => <option key={r.valor} value={r.valor}>{r.texto}</option>)}
          </select>
          <select className={claseInput} value={nuevo.sucursal_id} onChange={(e) => setNuevo({ ...nuevo, sucursal_id: e.target.value })}>
            <option value="">Todas las sucursales</option>
            {barberia.sucursalesLista.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
          <Boton type="submit" className="sm:col-span-2">Agregar usuario</Boton>
        </form>
      </section>
    </div>
  )
}

export default function Barberias() {
  const [lista, setLista] = useState([])
  const [planes, setPlanes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [form, setForm] = useState(vacioForm)
  const [abierta, setAbierta] = useState(null)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  async function cargar() {
    try {
      const [barberias, planesDatos] = await Promise.all([api('/api/admin/barberias'), api('/api/admin/planes')])
      setLista(barberias)
      setPlanes(planesDatos.filter((p) => p.activo))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    let vigente = true
    Promise.all([api('/api/admin/barberias'), api('/api/admin/planes')])
      .then(([barberias, planesDatos]) => {
        if (!vigente) return
        setLista(barberias)
        setPlanes(planesDatos.filter((p) => p.activo))
      })
      .catch((err) => vigente && setError(err.message))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [])

  const filtradas = useMemo(
    () => lista.filter((b) => `${b.nombre} ${b.slug} ${b.plan ?? ''}`.toLowerCase().includes(busqueda.toLowerCase())),
    [lista, busqueda],
  )

  function limpiarMensajes() {
    setError('')
    setAviso('')
  }

  // Evita enviar un nombre o teléfono que ya usa otra barbería
  function repetidoLocal() {
    const nombre = form.nombre.trim().toLowerCase()
    const telefono = form.telefono.trim()
    const otra = lista.filter((b) => b.id !== form.id)
    if (otra.some((b) => b.nombre.trim().toLowerCase() === nombre)) return 'Ya existe una barbería con ese nombre.'
    if (telefono && otra.some((b) => (b.telefono ?? '') === telefono)) return 'Ese teléfono ya pertenece a otra barbería.'
    return ''
  }

  async function guardar(e) {
    e.preventDefault()
    limpiarMensajes()
    const repetido = repetidoLocal()
    if (repetido) return setError(repetido)
    const cuerpo = { nombre: form.nombre, slug: form.slug || slugDe(form.nombre), telefono: form.telefono, plan_id: form.plan_id }
    try {
      if (form.id) {
        await api(`/api/admin/barberias/${form.id}`, { metodo: 'PUT', cuerpo })
        setAviso('Barbería actualizada.')
      } else {
        await api('/api/admin/barberias', { metodo: 'POST', cuerpo })
        setAviso('Barbería creada.')
      }
      setForm(vacioForm)
      cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  function editar(b) {
    limpiarMensajes()
    setForm({ id: b.id, nombre: b.nombre, slug: b.slug, telefono: b.telefono ?? '', plan_id: b.plan_id ?? '' })
  }

  async function alternarSuspension(b) {
    limpiarMensajes()
    try {
      await api(`/api/admin/barberias/${b.id}/suspension`, { metodo: 'PATCH', cuerpo: { suspendida: !b.suspendida } })
      cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  async function eliminar(b) {
    if (!window.confirm(`¿Eliminar "${b.nombre}"? Esta acción no se puede deshacer.`)) return
    limpiarMensajes()
    try {
      await api(`/api/admin/barberias/${b.id}`, { metodo: 'DELETE' })
      setAviso('Barbería eliminada.')
      cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Barberías" descripcion="Alta, búsqueda, edición y suspensión de cuentas. Aquí también se ven sus usuarios y roles." />

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">{form.id ? 'Editar barbería' : 'Alta de barbería'}</h2>
        <form onSubmit={guardar} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Campo etiqueta="Nombre">
            <input required className={claseInput} value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value, slug: form.id ? form.slug : slugDe(e.target.value) })} />
          </Campo>
          <Campo etiqueta="Enlace (slug)">
            <input required className={claseInput} value={form.slug}
              onChange={(e) => setForm({ ...form, slug: slugDe(e.target.value) })} />
          </Campo>
          <Campo etiqueta="Teléfono">
            <input className={claseInput} value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
          </Campo>
          <Campo etiqueta="Plan">
            <select required className={claseInput} value={form.plan_id} onChange={(e) => setForm({ ...form, plan_id: e.target.value })}>
              <option value="">Elige un plan</option>
              {planes.map((p) => <option key={p.id} value={p.id}>{p.nombre} · {p.max_sucursales} suc.</option>)}
            </select>
          </Campo>
          <div className="flex items-end gap-3">
            <Boton type="submit">{form.id ? 'Guardar cambios' : 'Dar de alta'}</Boton>
            {form.id && <Boton variante="secundario" type="button" onClick={() => setForm(vacioForm)}>Cancelar</Boton>}
          </div>
        </form>
      </Tarjeta>

      {error && <Aviso tono="rojo">{error}</Aviso>}
      {aviso && <Aviso>{aviso}</Aviso>}

      <Tarjeta>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Todas las barberías</h2>
          <input className={`${claseInput} max-w-xs`} placeholder="Buscar por nombre, enlace o plan…"
            value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>

        {cargando ? (
          <p className="py-10 text-center text-sm text-slate-400">Cargando barberías…</p>
        ) : filtradas.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">No hay barberías que mostrar.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtradas.map((b) => {
              const expandida = abierta === b.id
              return (
                <div key={b.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button onClick={() => setAbierta(expandida ? null : b.id)} className="text-slate-500" aria-label="Ver usuarios">
                      {expandida ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                    <div className="min-w-[12rem] flex-1">
                      <p className="font-semibold text-slate-900">{b.nombre}</p>
                      <p className="text-xs text-slate-500">/{b.slug} · {b.sucursales} suc. · {b.usuarios.length} usuarios</p>
                    </div>
                    <span className="text-sm text-slate-700">{b.plan ?? 'Sin plan'}</span>
                    <Badge tono={b.suspendida ? 'rojo' : 'verde'}>{b.suspendida ? 'Suspendida' : 'Activa'}</Badge>
                    <div className="flex gap-3 text-sm">
                      <button onClick={() => editar(b)} className="font-medium text-azul hover:underline">Editar</button>
                      <button onClick={() => alternarSuspension(b)} className="font-medium text-slate-600 hover:underline">
                        {b.suspendida ? 'Reactivar' : 'Suspender'}
                      </button>
                      <button onClick={() => eliminar(b)} className="font-medium text-rojo hover:underline">Eliminar</button>
                    </div>
                  </div>

                  {expandida && <Detalle barberia={b} alCambiar={cargar} setError={setError} setAviso={setAviso} />}
                </div>
              )
            })}
          </div>
        )}
      </Tarjeta>
    </div>
  )
}
