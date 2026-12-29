import { ChevronDown, LogOut } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../api'

const iniciales = (nombre = '') =>
  nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?'

const etiquetaRol = { dueno: 'Dueño', encargado: 'Encargado', recepcion: 'Recepción', barbero: 'Barbero', administrador: 'Administrador' }

// Perfil: muestra quién entró y el menú con cerrar sesión
export function MenuPerfil({ usuario, negocio, onSalir }) {
  const [abierto, setAbierto] = useState(false)
  const [barberias, setBarberias] = useState([])
  const [cambiando, setCambiando] = useState(false)
  const rol = etiquetaRol[usuario.rol] ?? usuario.rol ?? ''

  // Al abrir el menú se piden las barberías de la cuenta
  function alternar() {
    const abrir = !abierto
    setAbierto(abrir)
    if (abrir) api('/api/auth/barberias').then(setBarberias).catch(() => {})
  }

  async function cambiarBarberia(id) {
    setCambiando(true)
    try {
      await api('/api/auth/barberia', { metodo: 'POST', cuerpo: { negocio_id: id } })
      window.location.reload()
    } catch {
      setCambiando(false)
    }
  }

  return (
    <div className="relative">
      <button
        onClick={alternar}
        className="flex cursor-pointer items-center gap-3 rounded-full py-1 pl-1 pr-2 hover:bg-slate-100"
        aria-haspopup="menu"
        aria-expanded={abierto}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-sm font-semibold text-white">
          {iniciales(usuario.nombre)}
        </div>
        <div className="hidden text-left leading-tight md:block">
          <p className="text-sm font-semibold text-slate-900">{usuario.nombre}</p>
          <p className="text-xs text-slate-500">{rol || negocio?.nombre || ''}</p>
        </div>
        <ChevronDown size={16} className={`hidden text-slate-400 transition md:block ${abierto ? 'rotate-180' : ''}`} />
      </button>

      {abierto && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setAbierto(false)} aria-hidden="true" />
          <div role="menu" className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="font-semibold text-slate-900">{usuario.nombre}</p>
              <p className="truncate text-xs text-slate-500">{usuario.correo}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {rol && <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">{rol}</span>}
                {negocio?.nombre && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{negocio.nombre}</span>}
              </div>
            </div>
            {barberias.length > 1 && (
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Cambiar de barbería</p>
                {barberias.map((b) => (
                  <button
                    key={b.id}
                    disabled={cambiando || b.id === negocio?.id}
                    onClick={() => cambiarBarberia(b.id)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-2 text-left text-sm disabled:cursor-default ${b.id === negocio?.id ? 'bg-slate-100 font-semibold text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    {b.nombre}
                    {b.id === negocio?.id && <span className="text-xs text-slate-400">Actual</span>}
                  </button>
                ))}
              </div>
            )}
            <button
              role="menuitem"
              onClick={() => { setAbierto(false); onSalir() }}
              className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm font-medium text-[#dc2626] hover:bg-red-50"
            >
              <LogOut size={16} /> Cerrar sesión
            </button>
          </div>
        </>
      )}
    </div>
  )
}
