import { CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight, Clock, Plus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api'
import { marca } from '../../config'
import { useSesion } from '../../contexto/sesion'

const resumenVacio = { clientesHoy: 0, reservasTotal: 0, reservasConfirmadas: 0, serviciosCompletados: 0 }

function Tarjeta({ children, className = '' }) {
  return <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 ${className}`}>{children}</div>
}

function EstadoBadge({ estado }) {
  const etiqueta = { confirmada: 'Confirmada', pendiente: 'Pendiente', terminada: 'Terminada', en_servicio: 'En servicio', cancelada: 'Cancelada', no_asistio: 'No asistió' }[estado] ?? estado
  const estilo = estado === 'confirmada' || estado === 'terminada'
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    : estado === 'cancelada' || estado === 'no_asistio'
      ? 'bg-red-50 text-red-700 ring-red-200'
      : 'bg-amber-50 text-amber-700 ring-amber-200'
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${estilo}`}>{etiqueta}</span>
}

const pad = (n) => String(n).padStart(2, '0')
const fechaClave = (anio, mes, dia) => `${anio}-${pad(mes + 1)}-${pad(dia)}`
// Hoy en Ciudad de México, igual que el servidor
const hoyMX = () => new Date(Date.now() - 6 * 3600 * 1000).toISOString().slice(0, 10)

function Calendario({ seleccionada, onSeleccionar }) {
  const [mesVista, setMesVista] = useState(() => {
    const [a, m] = seleccionada.split('-').map(Number)
    return { anio: a, mes: m - 1 }
  })
  const { anio, mes } = mesVista
  const primerDia = (new Date(anio, mes, 1).getDay() + 6) % 7 // lunes = 0
  const diasDelMes = new Date(anio, mes + 1, 0).getDate()
  const celdas = Array.from({ length: Math.ceil((primerDia + diasDelMes) / 7) * 7 }, (_, i) => {
    const dia = i - primerDia + 1
    return dia >= 1 && dia <= diasDelMes ? dia : null
  })
  const nombreMes = new Date(anio, mes, 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
  const nombreMesCapital = nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)
  const hoy = hoyMX()

  function moverMes(delta) {
    setMesVista((v) => {
      const d = new Date(v.anio, v.mes + delta, 1)
      return { anio: d.getFullYear(), mes: d.getMonth() }
    })
  }

  return (
    <Tarjeta>
      <div className="mb-4 flex items-center justify-between">
        <p className="font-semibold text-slate-900">{nombreMesCapital}</p>
        <div className="flex gap-1">
          <button onClick={() => moverMes(-1)} className="cursor-pointer rounded-full p-1 text-slate-500 hover:bg-slate-100" aria-label="Mes anterior">
            <ChevronLeft size={18} />
          </button>
          <button onClick={() => moverMes(1)} className="cursor-pointer rounded-full p-1 text-slate-500 hover:bg-slate-100" aria-label="Mes siguiente">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-2 text-center text-sm">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => <span key={d} className="text-xs text-slate-500">{d}</span>)}
        {celdas.map((dia, i) => {
          if (!dia) return <span key={i} />
          const clave = fechaClave(anio, mes, dia)
          const elegida = clave === seleccionada
          const esHoy = clave === hoy
          const pasada = clave < hoy
          return (
            <button
              key={i}
              disabled={pasada}
              onClick={() => onSeleccionar(clave)}
              className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm transition ${
                elegida
                  ? 'bg-[#dc2626] font-semibold text-white'
                  : pasada
                    ? 'cursor-not-allowed text-slate-300'
                    : esHoy
                      ? 'cursor-pointer font-semibold text-slate-900 ring-1 ring-slate-400 hover:bg-slate-100'
                      : 'cursor-pointer text-slate-700 hover:bg-slate-100'
              }`}
            >
              {dia}
            </button>
          )
        })}
      </div>
      <Link
        to={`/agenda?fecha=${seleccionada}`}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-950 py-3 font-semibold text-white shadow hover:bg-neutral-800"
      >
        <Plus size={18} /> Nueva reserva
      </Link>
    </Tarjeta>
  )
}

export default function Inicio() {
  const { usuario, negocio } = useSesion()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [seleccionada, setSeleccionada] = useState(hoyMX)
  const [modoDia, setModoDia] = useState(false) // false = próximas reservas; true = un día elegido
  const [citasDia, setCitasDia] = useState(null)
  const [errorCitas, setErrorCitas] = useState('')
  const [cargandoCitas, setCargandoCitas] = useState(true)

  // Resumen del día elegido (hoy por defecto)
  useEffect(() => {
    let vigente = true
    api(`/api/inicio?fecha=${seleccionada}`)
      .then((d) => { if (vigente) setDatos(d) })
      .catch((err) => { if (vigente) setError(err.message) })
    return () => { vigente = false }
  }, [seleccionada])

  // Citas del día elegido en el calendario
  useEffect(() => {
    let vigente = true
    const ruta = modoDia ? `/api/agenda/citas?fecha=${seleccionada}` : '/api/agenda/citas?proximas=1'
    api(ruta)
      .then((d) => { if (vigente) { setCitasDia(d); setErrorCitas('') } })
      .catch((err) => { if (vigente) { setCitasDia([]); setErrorCitas(err.message) } })
      .finally(() => { if (vigente) setCargandoCitas(false) })
    return () => { vigente = false }
  }, [seleccionada, modoDia])

  function elegirDia(fecha) {
    setCargandoCitas(true)
    setSeleccionada(fecha)
    setModoDia(true)
  }

  function verProximas() {
    setCargandoCitas(true)
    setModoDia(false)
  }

  const tituloDia = !modoDia
    ? 'Próximas reservas'
    : seleccionada === hoyMX()
      ? 'Reservas de hoy'
      : `Reservas del ${new Date(`${seleccionada}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}`

  const resumen = datos?.resumen ?? resumenVacio
  const esHoy = seleccionada === hoyMX()
  const sufijoDia = esHoy
    ? ''
    : new Date(`${seleccionada}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
  const proximas = citasDia ?? []
  const tarjetas = [
    { titulo: sufijoDia ? `Clientes ${sufijoDia}` : 'Clientes hoy', valor: resumen.clientesHoy, icono: Users },
    { titulo: 'Reservas confirmadas', valor: `${resumen.reservasConfirmadas} / ${resumen.reservasTotal}`, icono: CalendarCheck },
    { titulo: sufijoDia ? `Reservas ${sufijoDia}` : 'Reservas de hoy', valor: resumen.reservasTotal, icono: Clock },
    { titulo: 'Servicios completados', valor: resumen.serviciosCompletados, icono: CheckCircle2 },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-marino-900">¡Buenas, {usuario.nombre.split(' ')[0]}!</h1>
          <p className="mt-1 text-slate-500">{negocio ? `Resumen de ${negocio.nombre}.` : 'Tu cuenta aún no tiene una barbería asignada.'}</p>
        </div>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 ring-1 ring-red-200">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tarjetas.map(({ titulo, valor, icono: Icono }) => (
          <Tarjeta key={titulo} className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-marino-900 text-white">
              <Icono size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate-500">{titulo}</p>
              <p className="text-2xl font-bold text-slate-900">{datos ? valor : '—'}</p>
            </div>
          </Tarjeta>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Tarjeta className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">{tituloDia}</h2>
            <div className="flex items-center gap-4">
              {modoDia && (
                <button onClick={verProximas} className="cursor-pointer text-sm font-medium text-slate-600 hover:underline">Ver próximas</button>
              )}
              <Link to="/agenda" className="flex items-center gap-1 text-sm font-medium text-rojo hover:underline">
                Ver agenda completa <ChevronRight size={16} />
              </Link>
            </div>
          </div>
          {errorCitas && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 ring-1 ring-red-200">{errorCitas}</p>}
          {cargandoCitas ? (
            <p className="py-10 text-center text-sm text-slate-400">Cargando reservas…</p>
          ) : proximas.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">{modoDia ? 'Sin reservas para este día.' : 'No hay reservas próximas.'}</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="rounded-l-lg px-3 py-2 font-medium">Hora</th>
                  <th className="px-3 py-2 font-medium">Cliente</th>
                  <th className="px-3 py-2 font-medium">Barbero</th>
                  <th className="px-3 py-2 font-medium">Servicio(s)</th>
                  <th className="rounded-r-lg px-3 py-2 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proximas.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-medium text-slate-800">{r.hora}</td>
                    <td className="px-3 py-3 text-slate-800">{r.cliente}</td>
                    <td className="px-3 py-3 text-slate-600">{r.barbero}</td>
                    <td className="px-3 py-3 text-slate-600">{r.servicios}</td>
                    <td className="px-3 py-3"><EstadoBadge estado={r.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Tarjeta>

        <div className="flex flex-col gap-6">
          <Calendario seleccionada={seleccionada} onSeleccionar={elegirDia} />
          <div className="overflow-hidden rounded-2xl bg-neutral-950 p-6 text-center text-white shadow-sm">
            <p className="text-xs tracking-[0.3em] text-slate-300">{marca.nombre.toUpperCase()}</p>
            <p className="mt-6 text-2xl font-bold leading-tight">Disciplina,<br />estilo<br />personalidad</p>
            <div className="mx-auto mt-4 h-px w-16 bg-rojo" />
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Tarjeta>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Servicios más reservados</h2>
          <p className="py-10 text-center text-sm text-slate-400">Sin datos todavía.</p>
        </Tarjeta>
        <Tarjeta className="xl:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Rendimiento por barbero</h2>
          <p className="py-10 text-center text-sm text-slate-400">Sin datos todavía.</p>
        </Tarjeta>
      </section>
    </div>
  )
}
