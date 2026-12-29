import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

// Búsqueda global: busca entre los módulos a los que tiene acceso el usuario.
// Se abre con Ctrl+K (⌘K en Mac) o al hacer clic en la caja.
export function Buscador({ modulos }) {
  const navegar = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const [activo, setActivo] = useState(0)
  const entrada = useRef(null)

  useEffect(() => {
    const atajo = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setAbierto(true)
      }
    }
    window.addEventListener('keydown', atajo)
    return () => window.removeEventListener('keydown', atajo)
  }, [])

  useEffect(() => {
    if (abierto) entrada.current?.focus()
  }, [abierto])

  const resultados = useMemo(() => {
    const q = texto.trim().toLowerCase()
    return modulos.filter((m) => !q || m.texto.toLowerCase().includes(q))
  }, [modulos, texto])

  function cerrar() {
    setAbierto(false)
    setTexto('')
    setActivo(0)
  }

  function ir(modulo) {
    if (!modulo) return
    cerrar()
    navegar(modulo.ruta)
  }

  function teclado(e) {
    if (e.key === 'Escape') cerrar()
    if (e.key === 'ArrowDown') { e.preventDefault(); setActivo((i) => Math.min(i + 1, resultados.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActivo((i) => Math.max(i - 1, 0)) }
    if (e.key === 'Enter') ir(resultados[activo])
  }

  return (
    <>
      <button
        onClick={() => setAbierto(true)}
        className="hidden w-full max-w-md cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm text-slate-400 hover:border-slate-300 sm:flex"
        aria-label="Buscar"
      >
        <Search size={16} />
        <span className="flex-1 truncate">Buscar módulos…</span>
        <kbd className="rounded border border-slate-300 bg-white px-1.5 text-xs">⌘ K</kbd>
      </button>

      {abierto && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-neutral-950/50 p-4 pt-24 backdrop-blur-sm" onClick={cerrar}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
              <Search size={18} className="text-slate-400" />
              <input
                ref={entrada}
                value={texto}
                onChange={(e) => { setTexto(e.target.value); setActivo(0) }}
                onKeyDown={teclado}
                placeholder="Busca un módulo…"
                className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              <kbd className="rounded border border-slate-300 px-1.5 text-xs text-slate-500">Esc</kbd>
            </div>
            <ul className="max-h-80 overflow-y-auto p-2">
              {resultados.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-400">No hay módulos con ese nombre.</li>}
              {resultados.map((m, i) => (
                <li key={m.ruta}>
                  <button
                    onMouseEnter={() => setActivo(i)}
                    onClick={() => ir(m)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${i === activo ? 'bg-neutral-950 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                  >
                    <m.icono size={18} className="shrink-0" />
                    {m.texto}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  )
}
