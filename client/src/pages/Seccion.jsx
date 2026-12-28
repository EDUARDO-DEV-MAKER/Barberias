// Plantilla para las secciones que todavía no tienen su pantalla completa.
export default function Seccion({ titulo, descripcion }) {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-marino-900">{titulo}</h1>
        <p className="mt-1 text-slate-500">{descripcion}</p>
      </header>
      <div className="flex min-h-72 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white text-slate-400">
        Pantalla de {titulo.toLowerCase()} en construcción
      </div>
    </div>
  )
}
