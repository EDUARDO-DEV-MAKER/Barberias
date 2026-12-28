import { Bell, Calendar, ChevronDown, Megaphone, Scissors, Search, Settings, Users, UserRound, BarChart3, House, LogOut } from 'lucide-react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router'
import { marca } from '../config'
import { usuario } from '../data/mock'
import { haySesion, cerrarSesion } from '../sesion'

const menu = [
  { to: '/', texto: 'Inicio', icono: House, fin: true },
  { to: '/reservas', texto: 'Reservas', icono: Calendar },
  { to: '/clientes', texto: 'Clientes', icono: Users },
  { to: '/servicios', texto: 'Servicios', icono: Scissors },
  { to: '/equipo', texto: 'Equipo', icono: UserRound },
  { to: '/agenda', texto: 'Agenda', icono: Calendar },
  { to: '/marketing', texto: 'Marketing', icono: Megaphone },
  { to: '/reportes', texto: 'Reportes', icono: BarChart3 },
  { to: '/configuracion', texto: 'Configuración', icono: Settings },
]

function Logo() {
  return (
    <div className="flex flex-col items-center gap-2 py-6">
      <div className="flex h-16 w-6 flex-col overflow-hidden rounded-full border border-white/30 bg-white">
        <div className="h-1/3 bg-rojo" />
        <div className="h-1/3 bg-azul" />
        <div className="h-1/3 bg-rojo" />
      </div>
      <p className="text-xl font-bold tracking-wide text-white">{marca.nombre.toUpperCase()}</p>
      <p className="text-[10px] tracking-[0.35em] text-slate-300">{marca.subtitulo.toUpperCase()}</p>
    </div>
  )
}

export default function Layout() {
  const navegar = useNavigate()

  if (!haySesion()) return <Navigate to="/login" replace />

  function salir() {
    cerrarSesion()
    navegar('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col bg-marino-900 text-slate-300">
        <Logo />
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {menu.map(({ to, texto, icono: Icono, fin }) => (
            <NavLink
              key={to}
              to={to}
              end={fin}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-rojo text-white shadow' : 'hover:bg-marino-800 hover:text-white'
                }`
              }
            >
              <Icono size={18} />
              {texto}
            </NavLink>
          ))}
        </nav>
        <p className="px-6 pb-6 pt-8 text-sm font-semibold italic text-white">{marca.eslogan}</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-4 border-b border-slate-200 bg-white px-6 py-3">
          <div className="flex w-full max-w-md items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400">
            <Search size={16} />
            <span className="flex-1">Buscar clientes, reservas o servicios...</span>
            <kbd className="rounded border border-slate-300 bg-white px-1.5 text-xs">⌘ K</kbd>
          </div>
          <div className="ml-auto flex items-center gap-5">
            <button className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Notificaciones">
              <Bell size={20} />
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rojo px-1 text-[10px] font-bold text-white">3</span>
            </button>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-marino-900 text-sm font-semibold text-white">
                {usuario.iniciales}
              </div>
              <div className="leading-tight">
                <p className="text-sm font-semibold text-slate-900">{usuario.nombre}</p>
                <p className="text-xs text-slate-500">{usuario.rol}</p>
              </div>
              <button onClick={salir} className="ml-1 rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Cerrar sesión" title="Cerrar sesión">
                <LogOut size={16} />
              </button>
              <ChevronDown size={16} className="text-slate-400" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
