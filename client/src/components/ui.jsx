// Piezas reutilizables del diseño: tarjetas, encabezados, badges, botones y campos.

export function Tarjeta({ children, className = '' }) {
  return <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 ${className}`}>{children}</div>
}

export function Encabezado({ titulo, descripcion, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold text-marino-900">{titulo}</h1>
        {descripcion && <p className="mt-1 text-slate-500">{descripcion}</p>}
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  )
}

const tonos = {
  verde: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amarillo: 'bg-amber-50 text-amber-700 ring-amber-200',
  rojo: 'bg-red-50 text-red-700 ring-red-200',
  azul: 'bg-blue-50 text-azul ring-blue-200',
  gris: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export function Badge({ tono = 'gris', children }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${tonos[tono]}`}>{children}</span>
}

const variantes = {
  primario: 'bg-rojo text-white shadow hover:bg-rojo-oscuro',
  secundario: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  azul: 'bg-azul text-white shadow hover:bg-marino-700',
  peligro: 'border border-red-200 bg-white text-red-600 hover:bg-red-50',
}

export function Boton({ variante = 'primario', className = '', ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${variantes[variante]} ${className}`}
    />
  )
}

export const claseInput =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-azul focus:ring-2 focus:ring-azul/20'

export function Campo({ etiqueta, children, className = '' }) {
  return (
    <label className={`block text-sm font-medium text-slate-700 ${className}`}>
      {etiqueta}
      <div className="mt-1 font-normal">{children}</div>
    </label>
  )
}

export function Aviso({ tono = 'verde', children }) {
  if (!children) return null
  const colores = {
    verde: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    rojo: 'bg-red-50 text-red-800 ring-red-200',
  }
  return <p className={`rounded-lg px-4 py-2 text-sm ring-1 ${colores[tono]}`}>{children}</p>
}

