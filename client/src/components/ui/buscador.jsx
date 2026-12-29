import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

// Buscador del encabezado: el mismo campo de texto, con la lista de módulos
// pegada debajo. Busca solo entre los módulos a los que tiene acceso el usuario.
export function Buscador({ modulos }) {
  const navegar = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const [activo, setActivo] = useState(0)
  const contenedor = useRef(null)
  const entrada = useRef(null)

  // Ctrl+K o ⌘K enfoca el campo
  useEffect(() => {
    const atajo = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        entrada.current?.focus()
        setAbierto(true)
      }
    }
    window.addEventListener('keydown', atajo)
    return () => window.removeEventListener('keydown', atajo)
  }, [])

  // Clic fuera del buscador lo cierra
  useEffect(() => {
    const fuera = (e) => {
      if (!contenedor.current?.contains(e.target)) setAbierto(false)
    }
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [])

  const resultados = useMemo(() => {
    const q = texto.trim().toLowerCase()
    return modulos.filter((m) => !q || m.texto.toLowerCase().includes(q))
  }, [modulos, texto])

  function ir(modulo) {
    if (!modulo) return
    setAbierto(false)
    setTexto('')
    setActivo(0)
    entrada.current?.blur()
    navegar(modulo.ruta)
  }

  function teclado(e) {
    if (e.key === 'Escape') { setAbierto(false); entrada.current?.blur() }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActivo((i) => Math.min(i + 1, resultados.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActivo((i) => Math.max(i - 1, 0)) }
    if (e.key === 'Enter') ir(resultados[activo])
  }

  return (
    <div ref={contenedor} className="relative hidden w-full max-w-md sm:block">
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus-within:border-slate-400 focus-within:bg-white">
        <Search size={16} className="shrink-0 text-slate-400" />
        <input
          ref={entrada}
          value={texto}
          onFocus={() => setAbierto(true)}
          onChange={(e) => { setTexto(e.target.value); setActivo(0); setAbierto(true) }}
          onKeyDown={teclado}
          placeholder="Buscar módulos…"
          className="w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
          aria-label="Buscar módulos"
        />
        <kbd className="shrink-0 rounded border border-slate-300 bg-white px-1.5 text-xs text-slate-500">⌘ K</kbd>
      </div>

      {abierto && (
        <ul className="absolute left-0 right-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          {resultados.length === 0 && <li className="px-3 py-4 text-center text-sm text-slate-400">No hay módulos con ese nombre.</li>}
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
      )}
    </div>
  )
}
