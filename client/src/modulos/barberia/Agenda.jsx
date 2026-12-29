// B02 Calendario por barbero, B03 Agendar, B04 Estados de la cita (nueva cita conectada a la API)
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { Aviso, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'

const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function Agenda() {
  const [opciones, setOpciones] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ barbero: '', fecha: hoy(), servicios: [], cliente: '', nuevoNombre: '', nuevoTelefono: '', hora: '' })
  const [horas, setHoras] = useState([])
  const [aviso, setAviso] = useState({ tono: 'verde', texto: '' })
  const [guardando, setGuardando] = useState(false)

  // Carga el formulario una vez
  useEffect(() => {
    let vigente = true
    api('/api/agenda/opciones')
      .then((d) => { if (vigente) setOpciones(d) })
      .catch((e) => { if (vigente) setError(e.message) })
    return () => { vigente = false }
  }, [])

  const barbero = useMemo(() => opciones?.barberos.find((b) => String(b.id) === form.barbero), [opciones, form.barbero])
  const serviciosDelBarbero = useMemo(
    () => (opciones?.servicios ?? []).filter((s) => barbero?.servicios.includes(s.id)),
    [opciones, barbero],
  )

  // Horas libres cuando cambian barbero, fecha o servicios
  useEffect(() => {
    if (!barbero || form.servicios.length === 0 || !form.fecha) return
    let vigente = true
    const params = new URLSearchParams({
      barbero: barbero.id,
      sucursal: barbero.sucursales[0],
      fecha: form.fecha,
      servicios: form.servicios.join(','),
    })
    api(`/api/agenda/disponibles?${params}`)
      .then((d) => { if (vigente) setHoras(d.horas) })
      .catch((e) => { if (vigente) { setHoras([]); setAviso({ tono: 'rojo', texto: e.message }) } })
    return () => { vigente = false }
  }, [barbero, form.fecha, form.servicios])

  function cambiar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor, ...(campo === 'barbero' ? { servicios: [], hora: '' } : {}), ...(campo === 'fecha' || campo === 'servicios' ? { hora: '' } : {}) }))
    if (campo === 'barbero' || campo === 'fecha' || campo === 'servicios') setHoras([])
  }

  function alternarServicio(id) {
    const sig = form.servicios.includes(id) ? form.servicios.filter((x) => x !== id) : [...form.servicios, id]
    cambiar('servicios', sig)
  }

  async function agendar(e) {
    e.preventDefault()
    setAviso({ tono: 'verde', texto: '' })
    const cuerpo = {
      sucursal_id: barbero.sucursales[0],
      barbero_id: barbero.id,
      fecha: form.fecha,
      hora: form.hora,
      servicios: form.servicios,
      ...(form.cliente ? { cliente_id: Number(form.cliente) } : { nuevo_cliente: { nombre: form.nuevoNombre, telefono: form.nuevoTelefono } }),
    }
    setGuardando(true)
    try {
      await api('/api/agenda/citas', { metodo: 'POST', cuerpo })
      setAviso({ tono: 'verde', texto: `Cita agendada a las ${form.hora}.` })
      setForm((f) => ({ ...f, hora: '', cliente: '', nuevoNombre: '', nuevoTelefono: '' }))
      setHoras([])
      // Si el cliente era nuevo, recarga la lista de clientes
      api('/api/agenda/opciones').then(setOpciones).catch(() => {})
    } catch (err) {
      setAviso({ tono: 'rojo', texto: err.message })
    } finally {
      setGuardando(false)
    }
  }

  const listo = barbero && form.servicios.length > 0 && form.hora && (form.cliente || form.nuevoNombre.trim().length >= 2)

  return (
    <div className="space-y-6">
      <Encabezado titulo="Agenda" descripcion="Citas del día por barbero. Un barbero no puede tener dos citas encimadas." />

      {error && <Aviso tono="rojo">{error}</Aviso>}

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Nueva cita</h2>
        <form onSubmit={agendar} className="grid gap-4 md:grid-cols-2">
          <Campo etiqueta="Barbero">
            <select className={claseInput} value={form.barbero} onChange={(e) => cambiar('barbero', e.target.value)}>
              <option value="">Elige un barbero</option>
              {opciones?.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Fecha">
            <input type="date" min={hoy()} className={claseInput} value={form.fecha} onChange={(e) => cambiar('fecha', e.target.value)} />
          </Campo>

          <div className="md:col-span-2">
            <p className="mb-2 text-sm font-medium text-slate-700">Servicios</p>
            {!barbero && <p className="text-sm text-slate-400">Primero elige un barbero.</p>}
            {barbero && serviciosDelBarbero.length === 0 && <p className="text-sm text-slate-400">Este barbero no tiene servicios asignados.</p>}
            <div className="flex flex-wrap gap-2">
              {serviciosDelBarbero.map((s) => {
                const activo = form.servicios.includes(s.id)
                return (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => alternarServicio(s.id)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${activo ? 'border-neutral-950 bg-neutral-950 text-white' : 'border-slate-300 text-slate-700 hover:border-slate-500'}`}
                  >
                    {s.nombre} · {s.duracion_min} min
                  </button>
                )
              })}
            </div>
          </div>

          <div className="md:col-span-2">
            <p className="mb-2 text-sm font-medium text-slate-700">Hora disponible</p>
            {form.servicios.length === 0 ? (
              <p className="text-sm text-slate-400">Elige servicios para ver las horas libres.</p>
            ) : horas.length === 0 ? (
              <p className="text-sm text-slate-400">No hay horas libres para esa fecha.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {horas.map((h) => (
                  <button
                    type="button"
                    key={h}
                    onClick={() => cambiar('hora', h)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium ${form.hora === h ? 'border-[#dc2626] bg-[#dc2626] text-white' : 'border-slate-300 hover:border-slate-500'}`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Campo etiqueta="Cliente existente">
            <select className={claseInput} value={form.cliente} onChange={(e) => cambiar('cliente', e.target.value)}>
              <option value="">Nuevo cliente…</option>
              {opciones?.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}{c.telefono ? ` · ${c.telefono}` : ''}</option>)}
            </select>
          </Campo>
          {!form.cliente && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Nombre del cliente">
                <input className={claseInput} value={form.nuevoNombre} onChange={(e) => cambiar('nuevoNombre', e.target.value)} placeholder="Nombre" />
              </Campo>
              <Campo etiqueta="Teléfono">
                <input className={claseInput} value={form.nuevoTelefono} onChange={(e) => cambiar('nuevoTelefono', e.target.value)} placeholder="Opcional" />
              </Campo>
            </div>
          )}

          <div className="md:col-span-2 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">{aviso.texto && <Aviso tono={aviso.tono}>{aviso.texto}</Aviso>}</div>
            <Boton type="submit" disabled={!listo || guardando}>{guardando ? 'Agendando…' : 'Agendar'}</Boton>
          </div>
        </form>
      </Tarjeta>

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Citas de hoy</h2>
        <p className="text-sm text-slate-400">Aún no hay listado de citas conectado. Las citas que agendes aparecerán aquí cuando esté el endpoint de listado.</p>
      </Tarjeta>
    </div>
  )
}
