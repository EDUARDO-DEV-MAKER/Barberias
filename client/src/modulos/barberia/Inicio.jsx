import { ChevronRight, CheckCircle2, ChevronLeft, ChevronRight as Siguiente, Clock, Plus, Users, CalendarCheck } from 'lucide-react'
import { Link } from 'react-router'
import { proximasReservas, rendimientoBarberos, resumen, serviciosMasReservados, usuario } from '../../data/mock'
import { marca } from '../../config'

const iconos = [Users, CalendarCheck, Clock, CheckCircle2]

const coloresAvatar = { azul: 'bg-azul', rojo: 'bg-rojo' }

function Tarjeta({ children, className = '' }) {
  return <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 ${className}`}>{children}</div>
}

function EstadoBadge({ estado }) {
  const estilo = estado === 'Confirmada' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200'
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${estilo}`}>{estado}</span>
}

function TarjetaResumen({ item, icono: Icono }) {
  return (
    <Tarjeta className="flex items-start gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-marino-900 text-white">
        <Icono size={22} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-slate-500">{item.titulo}</p>
        <p className="text-2xl font-bold text-slate-900">{item.valor}</p>
        {item.progreso !== undefined && (
          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-200">
            <div className="h-1.5 rounded-full bg-rojo" style={{ width: `${item.progreso}%` }} />
          </div>
        )}
        {item.cambio && <p className="mt-1 text-sm font-medium text-emerald-600">↑ {item.cambio}</p>}
        <p className="text-xs text-slate-400">{item.nota}</p>
      </div>
    </Tarjeta>
  )
}

function Calendario() {
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  const semanas = [
    [29, 30, 31, 1, 2, 3, 4],
    [5, 6, 7, 8, 9, 10, 11],
    [12, 13, 14, 15, 16, 17, 18],
    [19, 20, 21, 22, 23, 24, 25],
    [26, 27, 28, 29, 30, 31, 1],
  ]
  return (
    <Tarjeta>
      <div className="mb-4 flex items-center justify-between">
        <p className="font-semibold text-slate-900">Enero 2026</p>
        <div className="flex gap-2 text-slate-500">
          <ChevronLeft size={18} />
          <Siguiente size={18} />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-2 text-center text-sm">
        {dias.map((d) => <span key={d} className="text-xs text-slate-500">{d}</span>)}
        {semanas.flat().map((d, i) => {
          // Los tres primeros días son de diciembre y el último de febrero
          const fueraDeMes = i < 3 || i === 34
          const hoy = d === 27 && !fueraDeMes
          return (
            <span
              key={i}
              className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full ${
                hoy ? 'bg-rojo font-semibold text-white' : fueraDeMes ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {d}
            </span>
          )
        })}
      </div>
      <button className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-950 py-3 font-semibold text-white shadow hover:bg-neutral-800">
        <Plus size={18} /> Nueva reserva
      </button>
    </Tarjeta>
  )
}

export default function Inicio() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-marino-900">¡Buenas, {usuario.nombre.split(' ')[0]}!</h1>
          <p className="mt-1 text-slate-500">Aquí tienes el resumen de tu barbería hoy.</p>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-sm text-slate-500">Martes, 27 de enero de 2026</p>
          <span className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700">Hoy ▾</span>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {resumen.map((item, i) => <TarjetaResumen key={item.titulo} item={item} icono={iconos[i]} />)}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Tarjeta className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Próximas reservas</h2>
            <Link to="/agenda" className="flex items-center gap-1 text-sm font-medium text-rojo hover:underline">
              Ver agenda completa <ChevronRight size={16} />
            </Link>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="rounded-l-lg px-3 py-2 font-medium">Hora</th>
                <th className="px-3 py-2 font-medium">Cliente</th>
                <th className="px-3 py-2 font-medium">Servicio(s)</th>
                <th className="px-3 py-2 font-medium">Estado</th>
                <th className="rounded-r-lg px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {proximasReservas.map((r) => (
                <tr key={r.hora + r.cliente} className="hover:bg-slate-50">
                  <td className="px-3 py-3 font-medium text-slate-800">{r.hora}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold text-white ${coloresAvatar[r.color]}`}>
                        {r.iniciales}
                      </span>
                      <span className="text-slate-800">{r.cliente}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{r.servicio}</td>
                  <td className="px-3 py-3"><EstadoBadge estado={r.estado} /></td>
                  <td className="px-3 py-3 text-right text-slate-400"><ChevronRight size={18} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>

        <div className="flex flex-col gap-6">
          <Calendario />
          <div className="overflow-hidden rounded-2xl bg-marino-900 p-6 text-center text-white shadow-sm">
            <p className="text-xs tracking-[0.3em] text-slate-300">{marca.nombre.toUpperCase()}</p>
            <p className="mt-6 text-2xl font-bold leading-tight">Disciplina,<br />estilo<br />personalidad</p>
            <div className="mx-auto mt-4 h-px w-16 bg-rojo" />
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Tarjeta>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Servicios más reservados</h2>
            <Link to="/servicios" className="flex items-center gap-1 text-sm font-medium text-rojo hover:underline">
              Ver todos <ChevronRight size={16} />
            </Link>
          </div>
          <ul className="space-y-4">
            {serviciosMasReservados.map((s) => (
              <li key={s.nombre} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marino-900 text-xs text-white">
                  {s.nombre.charAt(0)}
                </span>
                <span className="w-36 shrink-0 text-sm text-slate-700">{s.nombre}</span>
                <div className="h-2 flex-1 rounded-full bg-slate-200">
                  <div className="h-2 rounded-full bg-rojo" style={{ width: `${s.porcentaje}%` }} />
                </div>
                <span className="w-8 text-right text-sm font-semibold text-slate-800">{s.total}</span>
              </li>
            ))}
          </ul>
        </Tarjeta>

        <Tarjeta className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Rendimiento por barbero</h2>
            <span className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700">Esta semana ▾</span>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2 font-medium">Barbero</th>
                <th className="px-3 py-2 font-medium">Servicios</th>
                <th className="px-3 py-2 font-medium">Principales</th>
                <th className="px-3 py-2 font-medium">Ocupación</th>
                <th className="px-3 py-2 font-medium">Próximo hueco</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rendimientoBarberos.map((b) => (
                <tr key={b.nombre}>
                  <td className="px-3 py-3 font-medium text-slate-800">{b.nombre}</td>
                  <td className="px-3 py-3 text-slate-700">{b.servicios}</td>
                  <td className="px-3 py-3 text-slate-600">{b.principales}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 rounded-full bg-slate-200">
                        <div className="h-2 rounded-full bg-azul" style={{ width: `${b.ocupacion}%` }} />
                      </div>
                      <span className="text-slate-700">{b.ocupacion}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-700">{b.proximoHueco}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>
      </section>
    </div>
  )
}
