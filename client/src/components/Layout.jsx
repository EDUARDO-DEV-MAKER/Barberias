import { Bell, ChevronDown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { api } from '../api'
import { marca } from '../config'
import { SesionContext } from '../contexto/sesion'
import { grupos, modulosPara } from '../modulos/registro'
import { Button } from './ui/button'
import { Reloj } from './ui/reloj'
import { ScrollArea } from './ui/scroll-area'

// Logo: completo en pantallas grandes; compacto cuando la barra está contraída
// Texto del menú: se oculta en escritorio cuando la barra está contraída
// (md) y en tabletas (md a lg); siempre se ve en el menú de celular.
const textoMenu = (contraida) => (contraida ? 'md:hidden' : 'md:hidden lg:inline')
const textoBloque = (contraida) => (contraida ? 'md:hidden' : 'md:hidden lg:block')

function Logo({ contraida }) {
  return (
    <div className={`flex flex-col items-center gap-2 py-6 ${contraida ? 'md:py-4' : ''}`}>
      <div className={`flex flex-col overflow-hidden rounded-full border border-white/30 bg-white h-16 w-6 ${contraida ? 'md:h-10 md:w-4' : ''}`}>
        <div className="h-1/3 bg-rojo" />
        <div className="h-1/3 bg-azul" />
        <div className="h-1/3 bg-rojo" />
      </div>
      <div className={textoBloque(contraida)}>
        <p className="whitespace-nowrap text-center text-lg font-bold tracking-wide text-white sm:text-xl">{marca.nombre.toUpperCase()}</p>
        <p className="whitespace-nowrap text-center text-[10px] tracking-[0.35em] text-slate-300">{marca.subtitulo.toUpperCase()}</p>
      </div>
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
  const [permisosListos, setPermisosListos] = useState(false)
  const [contraida, setContraida] = useState(false) // escritorio: solo iconos
  const [abiertoMovil, setAbiertoMovil] = useState(false) // celular/tableta: menú deslizable
  const [confirmarSalida, setConfirmarSalida] = useState(false)

  useEffect(() => {
    api('/api/auth/sesion')
      .then((sesion) => {
        setEstado({ cargando: false, sesion })
        return api('/api/auth/permisos')
          .then(setPermisos)
          .catch(() => {})
          .finally(() => setPermisosListos(true))
      })
      .catch(() => setEstado({ cargando: false, sesion: null }))
  }, [])

  // No decidir nada hasta tener la matriz: evita el bucle login ↔ panel
  if (estado.cargando || (estado.sesion && !permisosListos)) {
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
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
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

      {/* Fondo oscuro al abrir el menú en celular */}
      {abiertoMovil && (
        <div className="fixed inset-0 z-40 bg-neutral-950/50 md:hidden" onClick={() => setAbiertoMovil(false)} aria-hidden="true" />
      )}

      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[min(16rem,85vw)] flex-col overflow-hidden bg-neutral-950 text-neutral-300 transition-[transform,width] duration-200
            ${abiertoMovil ? 'translate-x-0' : '-translate-x-full'}
            md:sticky md:top-0 md:h-screen md:translate-x-0 md:shrink-0
            ${contraida ? 'md:w-20' : 'md:w-20 lg:w-64'}`}
        >
          <div className="flex items-center justify-end px-3 pt-3 md:hidden">
            <button onClick={() => setAbiertoMovil(false)} className="rounded-full p-2 text-neutral-300 hover:bg-white/10" aria-label="Cerrar menú">
              <X size={20} />
            </button>
          </div>
          <Logo contraida={contraida} />
          <ScrollArea className="flex-1">
            <nav className="flex flex-col gap-1 px-3 pb-4">
              {Object.entries(grupos).map(([clave, titulo]) => (
                permitidos.some((m) => m.grupo === clave) && (
                  <div key={clave} className="mt-4 first:mt-0">
                    <hr className={`mx-3 mb-2 border-white/10 hidden ${contraida ? 'md:block' : 'md:block lg:hidden'}`} />
                    <p className={`${textoBloque(contraida)} whitespace-nowrap px-4 pb-2 text-[11px] font-semibold uppercase tracking-widest text-neutral-500`}>{titulo}</p>
                    {permitidos.filter((m) => m.grupo === clave).map(({ ruta, texto, icono: Icono, fin }) => (
                      <NavLink
                        key={ruta}
                        to={ruta}
                        end={fin}
                        title={texto}
                        aria-label={texto}
                        onClick={() => setAbiertoMovil(false)}
                        className={({ isActive }) =>
                          `mb-1 flex items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition ${contraida ? 'md:justify-center md:px-0' : 'md:justify-center md:px-0 lg:justify-start lg:px-4'} ${
                            isActive ? 'bg-[#dc2626] text-white shadow' : 'hover:bg-white/10 hover:text-white'
                          }`
                        }
                      >
                        <Icono size={18} className="shrink-0" />
                        <span className={textoMenu(contraida)}>{texto}</span>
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
              className="flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/20 px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#dc2626] hover:bg-[#dc2626]"
              title="Cerrar sesión"
            >
              <LogOut size={16} />
              <span className={textoMenu(contraida)}>Cerrar sesión</span>
            </button>
            <p className={`${textoBloque(contraida)} px-2 text-center text-xs font-semibold italic text-white sm:text-sm`}>{marca.eslogan}</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur sm:gap-4 sm:px-6">
            {/* Celular y tableta: abre el menú */}
            <button
              onClick={() => setAbiertoMovil(true)}
              className="cursor-pointer rounded-full p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Abrir menú"
              title="Abrir menú"
            >
              <Menu size={22} />
            </button>
            {/* Escritorio: contrae o expande la barra */}
            <button
              onClick={() => setContraida((v) => !v)}
              className="hidden cursor-pointer rounded-full p-2 text-slate-600 hover:bg-slate-100 md:inline-flex"
              aria-label={contraida ? 'Expandir menú' : 'Contraer menú'}
              title={contraida ? 'Expandir menú' : 'Contraer menú'}
            >
              {contraida ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </button>

            <div className="hidden w-full max-w-md items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400 sm:flex">
              <Search size={16} />
              <span className="flex-1 truncate">Buscar clientes, reservas o servicios...</span>
              <kbd className="rounded border border-slate-300 bg-white px-1.5 text-xs">⌘ K</kbd>
            </div>

            <div className="ml-auto flex items-center gap-3 sm:gap-5">
              <Reloj />
              <button className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Notificaciones">
                <Bell size={20} />
              </button>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-sm font-semibold text-white">
                  {iniciales(usuario.nombre)}
                </div>
                <div className="hidden leading-tight md:block">
                  <p className="text-sm font-semibold text-slate-900">{usuario.nombre}</p>
                  <p className="text-xs text-slate-500">{usuario.rol ?? negocio?.nombre ?? ''}</p>
                </div>
                <button onClick={() => setConfirmarSalida(true)} className="ml-1 rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Cerrar sesión" title="Cerrar sesión">
                  <LogOut size={16} />
                </button>
                <ChevronDown size={16} className="hidden text-slate-400 md:block" />
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 p-4 sm:p-6">
            {permitidos.length === 0 ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
                Tu cuenta no tiene módulos asignados. Pide al administrador que revise tus permisos.
              </div>
            ) : rutaPermitida ? (
              <Outlet />
            ) : (
              <Navigate to={permitidos[0].ruta} replace />
            )}
          </main>
        </div>
      </div>
    </SesionContext.Provider>
  )
}
