// Edición de una cita: cambia barbero, sucursal, fecha, hora y servicios.
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { Aviso, Boton, Campo, claseInput } from '../../components/ui'

const mensajeError = (err) => (err.detalle ? `${err.message} (${err.detalle})` : err.message)

export default function EditarCita({ cita, opciones, onCerrar, onGuardado }) {
  const [barberoId, setBarberoId] = useState(String(cita.barbero_id))
  const [fecha, setFecha] = useState(cita.fecha)
  const [hora, setHora] = useState(cita.hora)
  const [servicios, setServicios] = useState(() => (cita.servicio_ids ?? '').split(',').filter(Boolean).map(Number))
  const [horas, setHoras] = useState([])
  const [cargandoHoras, setCargandoHoras] = useState(false)
  const [aviso, setAviso] = useState('')
  const [guardando, setGuardando] = useState(false)

  const barbero = useMemo(() => opciones.barberos.find((b) => String(b.id) === barberoId), [opciones, barberoId])
  const sucursalId = barbero?.sucursales.includes(cita.sucursal_id) ? cita.sucursal_id : barbero?.sucursales[0]
  const serviciosDelBarbero = useMemo(
    () => opciones.servicios.filter((s) => barbero?.servicios.includes(s.id)),
    [opciones, barbero],
  )

  // Horas libres para el barbero, fecha y servicios elegidos
  useEffect(() => {
    if (!barbero || !sucursalId || servicios.length === 0 || !fecha) return
    let vigente = true
    const params = new URLSearchParams({ barbero: barbero.id, sucursal: sucursalId, fecha, servicios: servicios.join(',') })
    api(`/api/agenda/disponibles?${params}`)
      .then((d) => {
        if (!vigente) return
        // La hora actual de la cita siempre se puede conservar
        const conservar = barberoId === String(cita.barbero_id) && fecha === cita.fecha
        setHoras(conservar && !d.horas.includes(cita.hora) ? [...d.horas, cita.hora].sort() : d.horas)
        setCargandoHoras(false)
      })
      .catch((e) => { if (vigente) { setHoras([]); setCargandoHoras(false); setAviso(mensajeError(e)) } })
    return () => { vigente = false }
  }, [barbero, sucursalId, fecha, servicios, barberoId, cita])

  function cambiarBarbero(id) {
    setBarberoId(id)
    setServicios([])
    setHora('')
    setHoras([])
  }

  function alternarServicio(id) {
    setServicios((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
    setHora('')
    setHoras([])
    setCargandoHoras(true)
  }

  function cambiarFecha(valor) {
    setFecha(valor)
    setHora('')
    setHoras([])
    setCargandoHoras(true)
  }

  async function guardar(e) {
    e.preventDefault()
    setAviso('')
    setGuardando(true)
    try {
      await api(`/api/agenda/citas/${cita.id}`, {
        metodo: 'PUT',
        cuerpo: { sucursal_id: sucursalId, barbero_id: barbero.id, fecha, hora, servicios },
      })
      onGuardado()
    } catch (err) {
      setAviso(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-neutral-950/50 p-4" onClick={onCerrar}>
      <form onSubmit={guardar} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Editar cita</h2>
          <p className="text-sm text-slate-500">{cita.cliente} · {cita.servicios}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Barbero">
            <select className={claseInput} value={barberoId} onChange={(e) => cambiarBarbero(e.target.value)}>
              {opciones.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Fecha">
            <input type="date" className={claseInput} value={fecha} onChange={(e) => cambiarFecha(e.target.value)} />
          </Campo>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Servicios</p>
          <div className="flex flex-wrap gap-2">
            {serviciosDelBarbero.map((s) => {
              const activo = servicios.includes(s.id)
              return (
                <button type="button" key={s.id} onClick={() => alternarServicio(s.id)}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${activo ? 'border-neutral-950 bg-neutral-950 text-white' : 'border-slate-300 text-slate-700 hover:border-slate-500'}`}>
                  {s.nombre} · {s.duracion_min} min
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Hora</p>
          {servicios.length === 0 ? (
            <p className="text-sm text-slate-400">Elige servicios para ver las horas libres.</p>
          ) : cargandoHoras ? (
            <p className="text-sm text-slate-400">Buscando horas libres…</p>
          ) : horas.length === 0 ? (
            <p className="text-sm text-slate-400">No hay horas libres para esa fecha.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {horas.map((h) => (
                <button type="button" key={h} onClick={() => setHora(h)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium ${hora === h ? 'border-[#dc2626] bg-[#dc2626] text-white' : 'border-slate-300 hover:border-slate-500'}`}>
                  {h}
                </button>
              ))}
            </div>
          )}
        </div>

        {aviso && <Aviso tono="rojo">{aviso}</Aviso>}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onCerrar} className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>
          <Boton type="submit" disabled={guardando || !hora || !barbero}>{guardando ? 'Guardando…' : 'Guardar cambios'}</Boton>
        </div>
      </form>
    </div>
  )
}
