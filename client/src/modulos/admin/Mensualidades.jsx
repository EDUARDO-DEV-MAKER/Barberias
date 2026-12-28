// Funciones del Excel: A08 Registrar pago, A09 Por vencer y vencidos, A10 Días de gracia
import { useState } from 'react'
import { Aviso, Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { pesos } from '../../formato'
import { barberias } from '../../data/modulos'

const HOY = new Date('2026-01-27')
const diasPara = (fecha) => Math.round((new Date(fecha) - HOY) / 86400000)

export default function Mensualidades() {
  const [lista, setLista] = useState(barberias)
  const [gracia, setGracia] = useState(5)
  const [avisarAntes, setAvisarAntes] = useState(7)
  const [pago, setPago] = useState({ barberiaId: barberias[0].id, monto: 299, meses: 1, metodo: 'transferencia' })
  const [aviso, setAviso] = useState('')

  const porVencer = lista.filter((b) => {
    const d = diasPara(b.vigenteHasta)
    return d <= avisarAntes && d >= -gracia
  })
  const vencidas = lista.filter((b) => diasPara(b.vigenteHasta) < -gracia)

  function registrarPago(e) {
    e.preventDefault()
    const monto = Number(pago.monto)
    setLista(lista.map((b) => {
      if (b.id !== Number(pago.barberiaId)) return b
      const base = diasPara(b.vigenteHasta) < 0 ? HOY : new Date(b.vigenteHasta)
      const nueva = new Date(base)
      nueva.setMonth(nueva.getMonth() + Number(pago.meses))
      return { ...b, vigenteHasta: nueva.toISOString().slice(0, 10) }
    }))
    const nombre = lista.find((b) => b.id === Number(pago.barberiaId))?.nombre
    setAviso(`Pago de ${pesos(monto)} registrado para ${nombre}. La vigencia se extendió.`)
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Mensualidades" descripcion="Registra pagos, revisa quién vence y ajusta los días de gracia." />

      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta className="xl:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Registrar pago</h2>
          <form onSubmit={registrarPago} className="grid gap-4 md:grid-cols-4 md:items-end">
            <Campo etiqueta="Barbería" className="md:col-span-2">
              <select className={claseInput} value={pago.barberiaId} onChange={(e) => setPago({ ...pago, barberiaId: e.target.value })}>
                {lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Monto (MXN)">
              <input type="number" min="1" className={claseInput} value={pago.monto} onChange={(e) => setPago({ ...pago, monto: e.target.value })} />
            </Campo>
            <Campo etiqueta="Meses">
              <select className={claseInput} value={pago.meses} onChange={(e) => setPago({ ...pago, meses: e.target.value })}>
                {[1, 2, 3, 6, 12].map((m) => <option key={m}>{m}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Método" className="md:col-span-2">
              <select className={claseInput} value={pago.metodo} onChange={(e) => setPago({ ...pago, metodo: e.target.value })}>
                <option value="transferencia">Transferencia</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="efectivo">Efectivo</option>
              </select>
            </Campo>
            <Boton type="submit" className="md:col-span-2">Registrar pago</Boton>
          </form>
          <div className="mt-4"><Aviso>{aviso}</Aviso></div>
        </Tarjeta>

        <Tarjeta>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Días de gracia</h2>
          <div className="space-y-4">
            <Campo etiqueta="Días de gracia antes de limitar la cuenta">
              <input type="number" min="0" className={claseInput} value={gracia} onChange={(e) => setGracia(Number(e.target.value))} />
            </Campo>
            <Campo etiqueta="Avisar cuando falten (días)">
              <input type="number" min="0" className={claseInput} value={avisarAntes} onChange={(e) => setAvisarAntes(Number(e.target.value))} />
            </Campo>
          </div>
        </Tarjeta>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Tarjeta>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Por vencer esta semana</h2>
          <ListaCobro lista={porVencer} />
        </Tarjeta>
        <Tarjeta>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Vencidas (solo consulta)</h2>
          <ListaCobro lista={vencidas} />
        </Tarjeta>
      </div>
    </div>
  )
}

function ListaCobro({ lista }) {
  if (lista.length === 0) return <p className="text-sm text-slate-400">Nadie por cobrar.</p>
  return (
    <ul className="divide-y divide-slate-100">
      {lista.map((b) => {
        const d = diasPara(b.vigenteHasta)
        return (
          <li key={b.id} className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium text-slate-800">{b.nombre}</p>
              <p className="text-xs text-slate-500">Vence {b.vigenteHasta} · {pesos(b.mensualidad)}</p>
            </div>
            <Badge tono={d < 0 ? 'rojo' : 'amarillo'}>{d < 0 ? `${-d} días vencida` : `${d} días`}</Badge>
          </li>
        )
      })}
    </ul>
  )
}
