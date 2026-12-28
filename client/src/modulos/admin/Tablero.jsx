// Función del Excel: A24 Ingresos del mes
import { Encabezado, Tarjeta } from '../../components/ui'
import { pesos } from '../../formato'
import { barberias } from '../../data/modulos'

export default function Tablero() {
  const cobrado = 1097 // Pagos registrados en el mes (ejemplo)
  const pendiente = barberias
    .filter((b) => new Date(b.vigenteHasta) <= new Date('2026-02-27'))
    .reduce((suma, b) => suma + b.mensualidad, 0)
  const esperado = barberias.reduce((suma, b) => suma + b.mensualidad, 0)

  const tarjetas = [
    { titulo: 'Cobrado este mes', valor: pesos(cobrado), nota: 'Pagos registrados' },
    { titulo: 'Pendiente de cobro', valor: pesos(pendiente), nota: 'Por vencer o vencidas' },
    { titulo: 'Esperado si todos pagan', valor: pesos(esperado), nota: `${barberias.length} barberías` },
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
