// B14 Catálogo de servicios, conectado a la API
import { useEffect, useState } from 'react'
import { api } from '../../api'
import { Aviso, Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { pesos } from '../../formato'

const vacio = { id: null, nombre: '', descripcion: '', precio: '', duracion_min: 30, activo: true }
const mensajeError = (err) => (err.detalle ? `${err.message} (${err.detalle})` : err.message)

export default function Servicios() {
  const [lista, setLista] = useState([])
  const [form, setForm] = useState(vacio)
  const [aviso, setAviso] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)

  function cargar() {
    return api('/api/servicios')
      .then(setLista)
      .catch((e) => setAviso({ tono: 'rojo', texto: mensajeError(e) }))
      .finally(() => setCargando(false))
  }

  useEffect(() => {
    let vigente = true
    api('/api/servicios')
      .then((d) => { if (vigente) setLista(d) })
      .catch((e) => { if (vigente) setAviso({ tono: 'rojo', texto: mensajeError(e) }) })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [])

  function editar(s) {
    setForm({ id: s.id, nombre: s.nombre, descripcion: s.descripcion ?? '', precio: s.precio, duracion_min: s.duracion_min, activo: !!s.activo })
    setAviso(null)
  }

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setAviso(null)
    const cuerpo = { nombre: form.nombre, descripcion: form.descripcion, precio: Number(form.precio), duracion_min: Number(form.duracion_min), activo: form.activo }
    try {
      if (form.id) await api(`/api/servicios/${form.id}`, { metodo: 'PUT', cuerpo })
      else await api('/api/servicios', { metodo: 'POST', cuerpo })
      setAviso({ tono: 'verde', texto: form.id ? 'Servicio actualizado.' : 'Servicio creado.' })
      setForm(vacio)
      await cargar()
    } catch (err) {
      setAviso({ tono: 'rojo', texto: mensajeError(err) })
    } finally {
      setGuardando(false)
    }
  }

  async function alternarActivo(s) {
    try {
      await api(`/api/servicios/${s.id}`, { metodo: 'PUT', cuerpo: { nombre: s.nombre, descripcion: s.descripcion ?? '', precio: Number(s.precio), duracion_min: Number(s.duracion_min), activo: !s.activo } })
      await cargar()
    } catch (err) {
      setAviso({ tono: 'rojo', texto: mensajeError(err) })
    }
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Servicios" descripcion="Precio y duración de cada servicio. Los inactivos no aparecen al agendar." />

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">{form.id ? 'Editar servicio' : 'Nuevo servicio'}</h2>
        <form onSubmit={guardar} className="grid gap-4 md:grid-cols-4 md:items-end">
          <Campo etiqueta="Nombre"><input required className={claseInput} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Precio (MXN)"><input required type="number" min="0" step="0.01" className={claseInput} value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} /></Campo>
          <Campo etiqueta="Duración (min)"><input required type="number" min="5" max="480" className={claseInput} value={form.duracion_min} onChange={(e) => setForm({ ...form, duracion_min: e.target.value })} /></Campo>
          <Campo etiqueta="Descripción"><input className={claseInput} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Opcional" /></Campo>
          <div className="md:col-span-4 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">{aviso && <Aviso tono={aviso.tono}>{aviso.texto}</Aviso>}</div>
            <div className="flex gap-2">
              {form.id && <button type="button" onClick={() => setForm(vacio)} className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>}
              <Boton type="submit" disabled={guardando}>{form.id ? 'Guardar cambios' : 'Agregar servicio'}</Boton>
            </div>
          </div>
        </form>
      </Tarjeta>

      <Tarjeta>
        {cargando ? (
          <p className="text-sm text-slate-400">Cargando servicios…</p>
        ) : lista.length === 0 ? (
          <p className="text-sm text-slate-400">Aún no hay servicios. Agrega el primero arriba.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="rounded-l-lg px-3 py-2">Servicio</th>
                <th className="px-3 py-2">Precio</th>
                <th className="px-3 py-2">Duración</th>
                <th className="px-3 py-2">Estado</th>
                <th className="rounded-r-lg px-3 py-2">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lista.map((s) => (
                <tr key={s.id} className={s.activo ? '' : 'text-slate-400'}>
                  <td className="px-3 py-3 font-medium">{s.nombre}{s.descripcion && <span className="block text-xs text-slate-400">{s.descripcion}</span>}</td>
                  <td className="px-3 py-3">{pesos(s.precio)}</td>
                  <td className="px-3 py-3">{s.duracion_min} min</td>
                  <td className="px-3 py-3"><Badge tono={s.activo ? 'verde' : 'gris'}>{s.activo ? 'Activo' : 'Inactivo'}</Badge></td>
                  <td className="px-3 py-3">
                    <div className="flex gap-3">
                      <button onClick={() => editar(s)} className="cursor-pointer text-sm font-medium text-[#1d4ed8] hover:underline">Editar</button>
                      <button onClick={() => alternarActivo(s)} className="cursor-pointer text-sm font-medium text-slate-600 hover:underline">{s.activo ? 'Desactivar' : 'Activar'}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Tarjeta>
    </div>
  )
}
