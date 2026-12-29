// Piezas reutilizables construidas con DaisyUI (componentes sobre Tailwind).

export function Tarjeta({ children, className = '' }) {
  return <div className={`card min-w-0 bg-base-100 border border-base-300 shadow-sm ${className}`}><div className="card-body min-w-0 overflow-x-auto p-4 sm:p-5">{children}</div></div>
}

export function Encabezado({ titulo, descripcion, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-neutral">{titulo}</h1>
        {descripcion && <p className="mt-1 text-base-content/60">{descripcion}</p>}
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  )
}

const tonos = {
  verde: 'badge-success',
  amarillo: 'badge-warning',
  rojo: 'badge-error',
  azul: 'badge-info',
  gris: 'badge-neutral',
}

export function Badge({ tono = 'gris', children }) {
  return <span className={`badge badge-soft ${tonos[tono]} font-medium`}>{children}</span>
}

const variantes = {
  primario: 'btn-primary',
  secundario: 'btn-outline',
  azul: 'btn-secondary',
  peligro: 'btn-outline btn-error',
}

export function Boton({ variante = 'primario', className = '', ...props }) {
  return <button type="button" {...props} className={`btn btn-sm h-10 rounded-lg px-4 ${variantes[variante]} ${className}`} />
}

// Clase para campos de texto, lista y área de texto (mismo estilo en todos)
export const claseInput =
  'w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm text-base-content outline-none placeholder:text-base-content/40 focus:border-secondary focus:ring-2 focus:ring-secondary/20'

export function Campo({ etiqueta, children, className = '' }) {
  return (
    <label className={`block text-sm font-medium text-base-content/80 ${className}`}>
      {etiqueta}
      <div className="mt-1 font-normal">{children}</div>
    </label>
  )
}

const avisos = {
  verde: 'alert-success',
  rojo: 'alert-error',
}

export function Aviso({ tono = 'verde', children }) {
  if (!children) return null
  return <div role="alert" className={`alert alert-soft ${avisos[tono]} py-2 text-sm`}>{children}</div>
}
