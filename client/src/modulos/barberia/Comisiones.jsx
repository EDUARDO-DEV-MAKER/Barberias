// Funciones del Excel: B25 Cálculo por barbero, B26 Pago de comisiones
import { useState } from 'react'
import { Aviso, Boton, Encabezado, Tarjeta } from '../../components/ui'
import { pesos } from '../../formato'
import { barberos, cajaInicial, pagosComision as inicial } from '../../data/catalogos'

export default function Comisiones() {
  const [pagos, setPagos] = useState(inicial)
  const [aviso, setAviso] = useState('')

  const filas = barberos.map((b) => {
    const ganado = cajaInicial.ventas.filter((v) => v.barbero === b.nombre).reduce((s, v) => s + (v.monto * b.comision) / 100, 0)
    const pagado = pagos.filter((p) => p.barberoId === b.id).reduce((s, p) => s + p.monto, 0)
    return { ...b, ganado, pagado, pendiente: ganado - pagado }
  })

  function pagar(f) {
    if (f.pendiente <= 0) return
    setPagos([...pagos, { barberoId: f.id, monto: Math.round(f.pendiente), fecha: new Date().toISOString().slice(0, 10) }])
    setAviso(`Pago de comisión registrado para ${f.nombre}.`)
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Comisiones" descripcion="Lo que ganó cada barbero, lo pagado y lo pendiente." />
      <Tarjeta>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="rounded-l-lg px-3 py-2">Barbero</th><th className="px-3 py-2">%</th><th className="px-3 py-2">Ganado</th><th className="px-3 py-2">Pagado</th><th className="px-3 py-2">Pendiente</th><th className="rounded-r-lg px-3 py-2 text-right">Acción</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filas.map((f) => (
              <tr key={f.id}>
                <td className="px-3 py-3 font-medium text-slate-800">{f.nombre}</td>
                <td className="px-3 py-3">{f.comision}%</td>
                <td className="px-3 py-3">{pesos(f.ganado)}</td>
                <td className="px-3 py-3">{pesos(f.pagado)}</td>
                <td className="px-3 py-3 font-semibold">{pesos(f.pendiente)}</td>
                <td className="px-3 py-3 text-right"><Boton variante="azul" disabled={f.pendiente <= 0} onClick={() => pagar(f)}>Registrar pago</Boton></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4"><Aviso>{aviso}</Aviso></div>
      </Tarjeta>
    </div>
  )
}
