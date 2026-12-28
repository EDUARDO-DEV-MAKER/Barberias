// Función del Excel: A24 Ingresos del mes
import { Encabezado, Tarjeta } from '../../components/ui'
import { pesos } from '../../formato'

// Las cifras llegan de la API cuando exista el endpoint de ingresos; sin datos, se ven en cero.
const cobrado = 0
const pendiente = 0
const esperado = 0

export default function Tablero() {
  const tarjetas = [
    { titulo: 'Cobrado este mes', valor: pesos(cobrado), nota: 'Pagos registrados' },
    { titulo: 'Pendiente de cobro', valor: pesos(pendiente), nota: 'Por vencer o vencidas' },
    { titulo: 'Esperado si todos pagan', valor: pesos(esperado), nota: 'Suma de mensualidades' },
  ]

  return (
    <div className="space-y-6">
      <Encabezado titulo="Ingresos del mes" descripcion="Lo cobrado, lo pendiente y lo esperado de tus suscripciones." />
      <section className="grid gap-4 md:grid-cols-3">
        {tarjetas.map((t) => (
          <Tarjeta key={t.titulo}>
            <p className="text-sm text-slate-500">{t.titulo}</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{t.valor}</p>
            <p className="mt-1 text-xs text-slate-400">{t.nota}</p>
          </Tarjeta>
        ))}
      </section>
    </div>
  )
}
