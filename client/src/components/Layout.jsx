import { Bell, ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { api } from '../api'
import { marca } from '../config'
import { SesionContext } from '../contexto/sesion'
import { grupos, modulosPara } from '../modulos/registro'
import { ScrollArea } from './ui/scroll-area'
import { Button } from './ui/button'
import { Reloj } from './ui/reloj'

function Logo({ contraida }) {
  return (
    <div className={`flex flex-col items-center gap-2 py-6 ${contraida ? 'py-4' : ''}`}>
      <div className={`flex flex-col overflow-hidden rounded-full border border-white/30 bg-white ${contraida ? 'h-10 w-4' : 'h-16 w-6'}`}>
        <div className="h-1/3 bg-rojo" />
        <div className="h-1/3 bg-azul" />
        <div className="h-1/3 bg-rojo" />
      </div>
      {!contraida && (
        <>
          <p className="text-xl font-bold tracking-wide text-white">{marca.nombre.toUpperCase()}</p>
          <p className="text-[10px] tracking-[0.35em] text-slate-300">{marca.subtitulo.toUpperCase()}</p>
        </>
      )}
    </div>
  )
}

const iniciales = (nombre = '') =>
  nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?'

export default function Layout() {
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [estado, setEstado] = useState({ cargando: true, sesion: null })
  const [permisos, setPermisos] = useState({})
  const [contraida, setContraida] = useState(false)
  const [confirmarSalida, setConfirmarSalida] = useState(false)

  useEffect(() => {
    api('/api/auth/sesion')
      .then((sesion) => {
        setEstado({ cargando: false, sesion })
        return api('/api/auth/permisos').then(setPermisos).catch(() => {})
      })
      .catch(() => setEstado({ cargando: false, sesion: null }))
  }, [])

  if (estado.cargando) {
    return <div className="flex min-h-screen items-center justify-center text-base-content/50">Cargando…</div>
  }
  if (!estado.sesion) return <Navigate to="/login" replace />

  const { usuario, negocio } = estado.sesion
  const permitidos = modulosPara(estado.sesion, permisos)
  const rutaPermitida = permitidos.some((m) => m.ruta === ubicacion.pathname)

  async function salir() {
    await api('/api/auth/salir', { metodo: 'POST' }).catch(() => {})
    navegar('/login', { replace: true })
  }

  return (
    <SesionContext.Provider value={estado.sesion}>
      {confirmarSalida && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#dc2626]">
              <LogOut size={22} />
            </div>
            <h2 className="text-lg font-semibold text-neutral-900">¿Cerrar sesión?</h2>
            <p className="mt-1 text-sm text-neutral-500">Tendrás que volver a entrar con tu correo y contraseña para ver el panel.</p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variante="contorno" onClick={() => setConfirmarSalida(false)}>Cancelar</Button>
              <Button variante="acento" onClick={salir}>Sí, cerrar sesión</Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex min-h-screen">
        <aside className={`sticky top-0 flex h-screen shrink-0 flex-col overflow-hidden bg-neutral-950 text-neutral-300 transition-[width] duration-200 ${contraida ? 'w-20' : 'w-64'}`}>
          <Logo contraida={contraida} />
          <ScrollArea className="flex-1">
          <nav className="flex flex-col gap-1 px-3 pb-4">
            {Object.entries(grupos).map(([clave, titulo]) => (
              permitidos.some((m) => m.grupo === clave) && (
              <div key={clave} className="mt-4 first:mt-0">
                {contraida ? <hr className="mx-3 mb-2 border-white/10" /> : <p className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-widest text-neutral-500">{titulo}</p>}
                {permitidos.filter((m) => m.grupo === clave).map(({ ruta, texto, icono: Icono, fin }) => (
                  <NavLink
                    key={ruta}
                    title={texto}
                    aria-label={texto}
                    to={ruta}
                    end={fin}
                    className={({ isActive }) =>
                      `mb-1 flex items-center gap-3 rounded-full py-2.5 text-sm font-medium transition ${contraida ? 'justify-center px-0' : 'px-4'} ${
                        isActive ? 'bg-[#dc2626] text-white shadow' : 'hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icono size={18} className="shrink-0" />
                    {!contraida && texto}
                  </NavLink>
                ))}
              </div>
              )
            ))}
          </nav>
          </ScrollArea>
          <div className="shrink-0 space-y-4 px-4 pb-6 pt-4">
            <button
              onClick={() => setConfirmarSalida(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#dc2626] hover:bg-[#dc2626]"
            >
              <LogOut size={16} />{!contraida && ' Cerrar sesión'}
            </button>
            {!contraida && <p className="px-2 text-center text-sm font-semibold italic text-white">{marca.eslogan}</p>}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-slate-200 bg-white/95 px-6 py-3 backdrop-blur">
            <button
              onClick={() => setContraida((v) => !v)}
              className="cursor-pointer rounded-full p-2 text-slate-600 hover:bg-slate-100"
              aria-label={contraida ? 'Expandir menú' : 'Contraer menú'}
              title={contraida ? 'Expandir menú' : 'Contraer menú'}
            >
              {contraida ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </button>
            <div className="flex w-full max-w-md items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400">
              <Search size={16} />
              <span className="flex-1">Buscar clientes, reservas o servicios...</span>
              <kbd className="rounded border border-slate-300 bg-white px-1.5 text-xs">⌘ K</kbd>
            </div>
            <div className="ml-auto flex items-center gap-5">
              <Reloj />
              <button className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Notificaciones">
                <Bell size={20} />
              </button>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-marino-900 text-sm font-semibold text-white">
                  {iniciales(usuario.nombre)}
                </div>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-slate-900">{usuario.nombre}</p>
                  <p className="text-xs text-slate-500">{usuario.rol ?? negocio?.nombre ?? ''}</p>
                </div>
                <button onClick={salir} className="ml-1 rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Cerrar sesión" title="Cerrar sesión">
                  <LogOut size={16} />
                </button>
                <ChevronDown size={16} className="text-slate-400" />
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            {rutaPermitida ? <Outlet /> : <Navigate to={permitidos[0]?.ruta ?? '/login'} replace />}
          </main>
        </div>
      </div>
    </SesionContext.Provider>
  )
}
