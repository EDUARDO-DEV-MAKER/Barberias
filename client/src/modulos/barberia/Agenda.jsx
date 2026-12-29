// B02 Calendario por barbero, B03 Agendar, B04 Estados de la cita (nueva cita conectada a la API)
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../../api'
import { Aviso, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import EditarCita from './EditarCita'

// Fechas en Ciudad de México (YYYY-MM-DD), igual que el servidor
const aFecha = (d) => new Date(d.getTime() - 6 * 3600 * 1000).toISOString().slice(0, 10)
const sumarDias = (fecha, n) => {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const etiquetaEstado = { pendiente: 'Pendiente', confirmada: 'Confirmada', en_servicio: 'En servicio', terminada: 'Terminada', cancelada: 'Cancelada', no_asistio: 'No asistió' }
const mensajeError = (err) => (err.detalle ? `${err.message} (${err.detalle})` : err.message)

export default function Agenda() {
  const [params] = useSearchParams()
  const fechaUrl = params.get('fecha')
  const fechaInicial = fechaUrl && /^\d{4}-\d{2}-\d{2}$/.test(fechaUrl) ? fechaUrl : aFecha(new Date())
  const [opciones, setOpciones] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ barbero: '', sucursal: '', fecha: fechaInicial, servicios: [], cliente: '', nuevoNombre: '', nuevoTelefono: '', hora: '' })
  const [horas, setHoras] = useState([])
  const [cargandoHoras, setCargandoHoras] = useState(false)
  const [aviso, setAviso] = useState({ tono: 'verde', texto: '' })
  const [guardando, setGuardando] = useState(false)
  const [citas, setCitas] = useState([])
  const [cargandoCitas, setCargandoCitas] = useState(true)
  const [editando, setEditando] = useState(null)
  const [fechaListado, setFechaListado] = useState(fechaInicial)

  // Cambia el estado de una cita desde la tabla
  function cambiarEstado(id, estado) {
    api(`/api/agenda/citas/${id}/estado`, { metodo: 'PATCH', cuerpo: { estado } })
      .then(() => setCitas((lista) => lista.map((c) => (c.id === id ? { ...c, estado } : c))))
      .catch((e) => setAviso({ tono: 'rojo', texto: mensajeError(e) }))
  }

  // Carga las citas de hoy; se vuelve a llamar después de agendar
  const recargarCitas = () => {
    setCargandoCitas(true)
    return api(`/api/agenda/citas?fecha=${fechaListado}`)
      .then((d) => setCitas(d))
      .catch((e) => setAviso({ tono: 'rojo', texto: mensajeError(e) }))
      .finally(() => setCargandoCitas(false))
  }

  useEffect(() => {
    let vigente = true
    api(`/api/agenda/citas?fecha=${fechaListado}`)
      .then((d) => { if (vigente) setCitas(d) })
      .catch((e) => { if (vigente) setAviso({ tono: 'rojo', texto: mensajeError(e) }) })
      .finally(() => { if (vigente) setCargandoCitas(false) })
    return () => { vigente = false }
  }, [fechaListado])

  const hoy = useMemo(() => aFecha(new Date()), [])
  const maxFecha = useMemo(() => sumarDias(hoy, opciones?.reglas.dias_adelante ?? 30), [hoy, opciones])

  // Carga el formulario una vez
  useEffect(() => {
    let vigente = true
    api('/api/agenda/opciones')
      .then((d) => { if (vigente) setOpciones(d) })
      .catch((e) => { if (vigente) setError(mensajeError(e)) })
    return () => { vigente = false }
  }, [fechaListado])

  function elegirFechaListado(valor) {
    setCargandoCitas(true)
    setFechaListado(valor)
  }

  const barbero = useMemo(() => opciones?.barberos.find((b) => String(b.id) === form.barbero), [opciones, form.barbero])
  const sucursales = useMemo(
    () => (opciones?.sucursales ?? []).filter((s) => barbero?.sucursales.includes(s.id)),
    [opciones, barbero],
  )
  const sucursalId = form.sucursal ? Number(form.sucursal) : sucursales[0]?.id
  const serviciosDelBarbero = useMemo(
    () => (opciones?.servicios ?? []).filter((s) => barbero?.servicios.includes(s.id)),
    [opciones, barbero],
  )

  // Horas libres cuando cambian barbero, sucursal, fecha o servicios
  useEffect(() => {
    if (!barbero || !sucursalId || form.servicios.length === 0 || !form.fecha) return
    let vigente = true
    const params = new URLSearchParams({
      barbero: barbero.id,
      sucursal: sucursalId,
      fecha: form.fecha,
      servicios: form.servicios.join(','),
    })
    api(`/api/agenda/disponibles?${params}`)
      .then((d) => { if (vigente) { setHoras(d.horas); setCargandoHoras(false) } })
      .catch((e) => { if (vigente) { setHoras([]); setCargandoHoras(false); setAviso({ tono: 'rojo', texto: mensajeError(e) }) } })
    return () => { vigente = false }
  }, [barbero, sucursalId, form.fecha, form.servicios])

  // Al cambiar algo que afecta la disponibilidad se limpian la hora y las horas mostradas
  function cambiar(campo, valor) {
    setForm((f) => {
      const limpia = { hora: '' }
      if (campo === 'barbero') return { ...f, ...limpia, barbero: valor, sucursal: '', servicios: [] }
      if (campo === 'sucursal' || campo === 'fecha' || campo === 'servicios') return { ...f, ...limpia, [campo]: valor }
      return { ...f, [campo]: valor }
    })
    if (campo !== 'cliente' && campo !== 'nuevoNombre' && campo !== 'nuevoTelefono' && campo !== 'hora') {
      setHoras([])
      setCargandoHoras(true)
    }
  }

  function alternarServicio(id) {
    const sig = form.servicios.includes(id) ? form.servicios.filter((x) => x !== id) : [...form.servicios, id]
    cambiar('servicios', sig)
  }

  async function agendar(e) {
    e.preventDefault()
    setAviso({ tono: 'verde', texto: '' })
    const cuerpo = {
      sucursal_id: sucursalId,
      barbero_id: barbero.id,
      fecha: form.fecha,
      hora: form.hora,
      servicios: form.servicios,
      ...(form.cliente ? { cliente_id: Number(form.cliente) } : { nuevo_cliente: { nombre: form.nuevoNombre.trim(), telefono: form.nuevoTelefono.trim() } }),
    }
    setGuardando(true)
    try {
      await api('/api/agenda/citas', { metodo: 'POST', cuerpo })
      setAviso({ tono: 'verde', texto: `Cita agendada a las ${form.hora}.` })
      setForm((f) => ({ ...f, hora: '', cliente: '', nuevoNombre: '', nuevoTelefono: '' }))
      setHoras([])
      // Recarga clientes y horas (el horario recién ocupado desaparece)
      api('/api/agenda/opciones').then(setOpciones).catch(() => {})
      recargarCitas()
      setCargandoHoras(true)
    } catch (err) {
      setAviso({ tono: 'rojo', texto: mensajeError(err) })
    } finally {
      setGuardando(false)
    }
  }

  const listo = barbero && sucursalId && form.servicios.length > 0 && form.hora && (form.cliente || form.nuevoNombre.trim().length >= 2)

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
            <input type="date" min={hoy} max={maxFecha} className={claseInput} value={form.fecha} onChange={(e) => cambiar('fecha', e.target.value)} />
          </Campo>

          {sucursales.length > 1 && (
            <Campo etiqueta="Sucursal">
              <select className={claseInput} value={sucursalId ?? ''} onChange={(e) => cambiar('sucursal', e.target.value)}>
                {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </Campo>
          )}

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
            ) : cargandoHoras ? (
              <p className="text-sm text-slate-400">Buscando horas libres…</p>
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

          <Campo etiqueta="Cliente">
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

      {editando && opciones && (
        <EditarCita
          cita={editando}
          opciones={opciones}
          onCerrar={() => setEditando(null)}
          onGuardado={() => {
            setEditando(null)
            setAviso({ tono: 'verde', texto: 'Cita actualizada.' })
            recargarCitas()
          }}
        />
      )}

      <Tarjeta>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            {fechaListado === aFecha(new Date()) ? 'Citas de hoy' : `Citas del ${new Date(`${fechaListado}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}`}
          </h2>
          <input type="date" className={claseInput + ' w-auto'} value={fechaListado} onChange={(e) => elegirFechaListado(e.target.value)} aria-label="Ver citas de otro día" />
        </div>
        {cargandoCitas ? (
          <p className="text-sm text-slate-400">Cargando citas…</p>
        ) : citas.length === 0 ? (
          <p className="text-sm text-slate-400">No hay citas para este día.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="rounded-l-lg px-3 py-2">Hora</th>
                <th className="px-3 py-2">Barbero</th>
                <th className="px-3 py-2">Cliente</th>
                <th className="px-3 py-2">Servicios</th>
                <th className="px-3 py-2">Sucursal</th>
                <th className="px-3 py-2">Estado</th>
                <th className="rounded-r-lg px-3 py-2">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {citas.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-3 font-medium">{c.hora} – {c.hora_fin}</td>
                  <td className="px-3 py-3">{c.barbero}</td>
                  <td className="px-3 py-3">{c.cliente}{c.telefono ? <span className="block text-xs text-slate-400">{c.telefono}</span> : null}</td>
                  <td className="px-3 py-3">{c.servicios}</td>
                  <td className="px-3 py-3">{c.sucursal}</td>
                  <td className="px-3 py-3">
                    <select className={claseInput} value={c.estado} onChange={(e) => cambiarEstado(c.id, e.target.value)}>
                      {Object.entries(etiquetaEstado).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    {!['cancelada', 'no_asistio', 'terminada'].includes(c.estado) && (
                      <button onClick={() => setEditando(c)} className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">Editar</button>
                    )}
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
