import { useEffect, useState } from 'react'

const ZONA = 'America/Mexico_City'

// Reloj en vivo: fecha y hora con segundos (hora de la Ciudad de México)
export function Reloj() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const fechaTexto = ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONA })
  const fecha = fechaTexto.charAt(0).toUpperCase() + fechaTexto.slice(1)
  const hora = ahora.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: ZONA })

  return (
    <div className="hidden text-right leading-tight md:block">
      <p className="text-xs text-slate-500">{fecha}</p>
      <p className="font-mono text-lg font-semibold tabular-nums text-neutral-900">{hora}</p>
    </div>
  )
}
