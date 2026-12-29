import { Bell, MessageSquare } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

// Campana de notificaciones. Hoy no hay avisos del servidor; al conectarlos,
// la lista se llena aquí. Los recordatorios salen del módulo de Recordatorios.
export function Notificaciones({ permitidos }) {
  const [abierto, setAbierto] = useState(false)
  const tieneRecordatorios = permitidos.some((m) => m.ruta === '/mensajes')
  const avisos = []

  return (
    <div className="relative">
      <button
        onClick={() => setAbierto((v) => !v)}
        className="relative cursor-pointer rounded-full p-2 text-slate-600 hover:bg-slate-100"
        aria-label="Notificaciones"
        aria-expanded={abierto}
      >
        <Bell size={20} />
        {avisos.length > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#dc2626]" />}
      </button>

      {abierto && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setAbierto(false)} aria-hidden="true" />
          <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="font-semibold text-slate-900">Notificaciones</p>
            </div>
            {avisos.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-400">
                Sin notificaciones por ahora.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">{/* avisos reales cuando existan */}</ul>
            )}
            {tieneRecordatorios && (
              <Link
                to="/mensajes"
                onClick={() => setAbierto(false)}
                className="flex items-center justify-center gap-2 border-t border-slate-100 px-4 py-3 text-sm font-medium text-[#1d4ed8] hover:bg-slate-50"
              >
                <MessageSquare size={16} /> Ver recordatorios
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  )
}
