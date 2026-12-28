// Funciones del Excel: B19 Cobro, B20 Apertura y corte de caja, B21 Gastos de caja, B22 Propinas
import { useState } from 'react'
import { Aviso, Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { pesos } from '../../formato'
import { cajaInicial, servicios } from '../../data/catalogos'

export default function Caja() {
  const [caja, setCaja] = useState(cajaInicial)
  const [venta, setVenta] = useState({ concepto: servicios[0]?.nombre ?? '', metodo: 'efectivo', monto: servicios[0]?.precio ?? 0, propina: 0 })
  const [gasto, setGasto] = useState({ concepto: '', monto: 0 })
  const [contado, setContado] = useState('')
  const [aviso, setAviso] = useState('')

  const efectivoCobrado = caja.ventas.filter((v) => v.metodo === 'efectivo').reduce((s, v) => s + v.monto + v.propina, 0)
  const totalGastos = caja.gastos.reduce((s, g) => s + g.monto, 0)
  const esperado = caja.fondo + efectivoCobrado - totalGastos
  const diferencia = contado === '' ? null : Number(contado) - esperado

  function cobrar(e) {
    e.preventDefault()
    setCaja({ ...caja, ventas: [...caja.ventas, { id: Date.now(), ...venta, monto: Number(venta.monto), propina: Number(venta.propina), barbero: 'Diego Martín' }] })
    setAviso('Cobro registrado.')
  }

  function registrarGasto(e) {
    e.preventDefault()
    setCaja({ ...caja, gastos: [...caja.gastos, { id: Date.now(), concepto: gasto.concepto, monto: Number(gasto.monto) }] })
    setGasto({ concepto: '', monto: 0 })
  }

  function cerrar() {
    setCaja({ ...caja, abierta: false })
    setAviso(`Caja cerrada. Diferencia: ${pesos(diferencia)}.`)
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Caja y ventas" descripcion="Cobros, propinas, gastos y corte de caja.">
        <Badge tono={caja.abierta ? 'verde' : 'gris'}>{caja.abierta ? 'Caja abierta' : 'Caja cerrada'}</Badge>
      </Encabezado>

      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta className="xl:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Cobro</h2>
          <form onSubmit={cobrar} className="grid gap-4 md:grid-cols-4 md:items-end">
            <Campo etiqueta="Servicio">
              <select className={claseInput} value={venta.concepto} onChange={(e) => setVenta({ ...venta, concepto: e.target.value, monto: servicios.find((s) => s.nombre === e.target.value).precio })}>
                {servicios.filter((s) => s.activo).map((s) => <option key={s.id}>{s.nombre}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Método">
              <select className={claseInput} value={venta.metodo} onChange={(e) => setVenta({ ...venta, metodo: e.target.value })}>
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </Campo>
            <Campo etiqueta="Monto (MXN)"><input type="number" min="0" className={claseInput} value={venta.monto} onChange={(e) => setVenta({ ...venta, monto: e.target.value })} /></Campo>
            <Campo etiqueta="Propina (MXN)"><input type="number" min="0" className={claseInput} value={venta.propina} onChange={(e) => setVenta({ ...venta, propina: e.target.value })} /></Campo>
            <Boton type="submit" className="md:col-span-4" disabled={!caja.abierta}>Registrar cobro</Boton>
          </form>
          <table className="mt-6 w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2">Concepto</th><th className="py-2">Método</th><th className="py-2">Monto</th><th className="py-2">Propina</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {caja.ventas.map((v) => (
                <tr key={v.id}><td className="py-2">{v.concepto}</td><td className="py-2 capitalize">{v.metodo}</td><td className="py-2">{pesos(v.monto)}</td><td className="py-2">{pesos(v.propina)}</td></tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>

        <div className="flex flex-col gap-6">
          <Tarjeta>
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Gasto de caja</h2>
            <form onSubmit={registrarGasto} className="space-y-3">
              <Campo etiqueta="Concepto"><input required className={claseInput} value={gasto.concepto} onChange={(e) => setGasto({ ...gasto, concepto: e.target.value })} /></Campo>
              <Campo etiqueta="Monto (MXN)"><input type="number" min="1" required className={claseInput} value={gasto.monto} onChange={(e) => setGasto({ ...gasto, monto: e.target.value })} /></Campo>
              <Boton type="submit" variante="secundario" className="w-full">Registrar gasto</Boton>
            </form>
          </Tarjeta>
          <Tarjeta>
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Corte de caja</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Fondo inicial</dt><dd>{pesos(caja.fondo)}</dd></div>
              <div className="flex justify-between"><dt>Efectivo cobrado (con propinas)</dt><dd>{pesos(efectivoCobrado)}</dd></div>
              <div className="flex justify-between"><dt>Gastos</dt><dd>−{pesos(totalGastos)}</dd></div>
              <div className="flex justify-between border-t pt-2 font-semibold"><dt>Debería haber</dt><dd>{pesos(esperado)}</dd></div>
            </dl>
            <div className="mt-4 space-y-3">
              <Campo etiqueta="Efectivo contado (MXN)"><input type="number" className={claseInput} value={contado} onChange={(e) => setContado(e.target.value)} /></Campo>
              {diferencia !== null && <p className="text-sm">Diferencia: <strong className={diferencia === 0 ? 'text-emerald-700' : 'text-red-700'}>{pesos(diferencia)}</strong></p>}
              <Boton onClick={cerrar} disabled={!caja.abierta || contado === ''} className="w-full">Cerrar caja</Boton>
            </div>
          </Tarjeta>
          <Aviso>{aviso}</Aviso>
        </div>
      </div>
    </div>
  )
}
