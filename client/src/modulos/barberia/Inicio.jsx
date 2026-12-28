import { CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight, Clock, Plus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api'
import { marca } from '../../config'
import { useSesion } from '../../contexto/sesion'

const resumenVacio = { clientesHoy: 0, reservasTotal: 0, reservasConfirmadas: 0, serviciosCompletados: 0 }

// Reloj en vivo: fecha completa, hora, minutos y segundos (hora de la Ciudad de México)
function RelojEnVivo() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const fecha = ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' })
  const hora = ahora.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'America/Mexico_City' })
  return (
    <div className="text-right">
      <p className="text-sm capitalize text-slate-500">{fecha}</p>
      <p className="font-mono text-2xl font-semibold tabular-nums text-neutral-900">{hora}</p>
    </div>
  )
}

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

function Calendario() {
  const hoy = new Date()
  const anio = hoy.getFullYear()
  const mes = hoy.getMonth()
  const primerDia = (new Date(anio, mes, 1).getDay() + 6) % 7 // lunes = 0
  const diasDelMes = new Date(anio, mes + 1, 0).getDate()
  const celdas = Array.from({ length: Math.ceil((primerDia + diasDelMes) / 7) * 7 }, (_, i) => {
    const dia = i - primerDia + 1
    return dia >= 1 && dia <= diasDelMes ? dia : null
  })
  const nombreMes = hoy.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
  const nombreMesCapital = nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)

  return (
    <Tarjeta>
      <div className="mb-4 flex items-center justify-between">
        <p className="font-semibold text-slate-900">{nombreMesCapital}</p>
        <div className="flex gap-2 text-slate-500">
          <ChevronLeft size={18} />
          <ChevronRight size={18} />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-2 text-center text-sm">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => <span key={d} className="text-xs text-slate-500">{d}</span>)}
        {celdas.map((dia, i) => (
          <span
            key={i}
            className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full ${
              dia === hoy.getDate() ? 'bg-rojo font-semibold text-white' : dia ? 'text-slate-700' : ''
            }`}
          >
            {dia ?? ''}
          </span>
        ))}
      </div>
      <button className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-950 py-3 font-semibold text-white shadow hover:bg-neutral-800">
        <Plus size={18} /> Nueva reserva
      </button>
    </Tarjeta>
  )
}

export default function Inicio() {
  const { usuario, negocio } = useSesion()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/api/inicio').then(setDatos).catch((err) => setError(err.message))
  }, [])

  const resumen = datos?.resumen ?? resumenVacio
  const proximas = datos?.proximas ?? []
  const tarjetas = [
    { titulo: 'Clientes hoy', valor: resumen.clientesHoy, icono: Users },
    { titulo: 'Reservas confirmadas', valor: `${resumen.reservasConfirmadas} / ${resumen.reservasTotal}`, icono: CalendarCheck },
    { titulo: 'Reservas de hoy', valor: resumen.reservasTotal, icono: Clock },
    { titulo: 'Servicios completados', valor: resumen.serviciosCompletados, icono: CheckCircle2 },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-marino-900">¡Buenas, {usuario.nombre.split(' ')[0]}!</h1>
          <p className="mt-1 text-slate-500">{negocio ? `Resumen de ${negocio.nombre}.` : 'Tu cuenta aún no tiene una barbería asignada.'}</p>
        </div>
        <RelojEnVivo />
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
            <h2 className="text-lg font-semibold text-slate-900">Próximas reservas de hoy</h2>
            <Link to="/agenda" className="flex items-center gap-1 text-sm font-medium text-rojo hover:underline">
              Ver agenda completa <ChevronRight size={16} />
            </Link>
          </div>
          {proximas.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">Sin reservas por mostrar.</p>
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
          <Calendario />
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
