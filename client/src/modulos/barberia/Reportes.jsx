// Función del Excel: B36 Ventas (por día)
import { Encabezado, Tarjeta } from '../../components/ui'
import { pesos } from '../../formato'
import { ventasPorDia } from '../../data/catalogos'

export default function Reportes() {
  const total = ventasPorDia.reduce((s, d) => s + d.ventas, 0)
  const maximo = Math.max(1, ...ventasPorDia.map((d) => d.ventas))
  return (
    <div className="space-y-6">
      <Encabezado titulo="Reportes de ventas" descripcion={`Ventas de la última semana: ${pesos(total)}.`} />
      <Tarjeta>
        <ul className="space-y-4">
          {ventasPorDia.map((d) => (
            <li key={d.dia} className="flex items-center gap-4">
              <span className="w-20 text-sm text-slate-600">{d.dia}</span>
              <div className="h-3 flex-1 rounded-full bg-slate-200">
                <div className="h-3 rounded-full bg-rojo" style={{ width: `${(d.ventas / maximo) * 100}%` }} />
              </div>
              <span className="w-28 text-right text-sm font-semibold text-slate-800">{pesos(d.ventas)}</span>
              <span className="w-16 text-right text-xs text-slate-500">{d.citas} citas</span>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </div>
  )
}
