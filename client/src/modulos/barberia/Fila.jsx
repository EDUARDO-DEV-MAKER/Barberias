// Función del Excel: B05 Clientes sin cita
import { useState } from 'react'
import { Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { filaInicial, servicios } from '../../data/catalogos'

const etiqueta = { esperando: 'Esperando', en_servicio: 'En servicio', atendido: 'Atendido', se_fue: 'Se fue' }
const tono = { esperando: 'amarillo', en_servicio: 'azul', atendido: 'verde', se_fue: 'gris' }

export default function Fila() {
  const [fila, setFila] = useState(filaInicial)
  const [nombre, setNombre] = useState('')
  const [servicio, setServicio] = useState(servicios[0]?.nombre ?? '')

  function llegar(e) {
    e.preventDefault()
    const hora = new Date().toTimeString().slice(0, 5)
    setFila([...fila, { id: Date.now(), nombre, servicio, barbero: 'Cualquiera', estado: 'esperando', llego: hora }])
    setNombre('')
  }

  function cambiar(id, estado) {
    setFila(fila.map((f) => (f.id === id ? { ...f, estado } : f)))
  }

  const esperando = fila.filter((f) => f.estado === 'esperando').length

  return (
    <div className="space-y-6">
      <Encabezado titulo="Clientes sin cita" descripcion={`Fila de espera para quien llega directo. Hay ${esperando} esperando.`} />

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Registrar llegada</h2>
        <form onSubmit={llegar} className="grid gap-4 md:grid-cols-4 md:items-end">
          <Campo etiqueta="Nombre">
            <input required className={claseInput} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </Campo>
          <Campo etiqueta="Servicio">
            <select className={claseInput} value={servicio} onChange={(e) => setServicio(e.target.value)}>
              {servicios.filter((s) => s.activo).map((s) => <option key={s.id}>{s.nombre}</option>)}
            </select>
          </Campo>
          <Boton type="submit" className="md:col-span-2">Agregar a la fila</Boton>
        </form>
      </Tarjeta>

      <Tarjeta>
        <ul className="divide-y divide-slate-100">
          {fila.map((f, i) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marino-900 text-sm font-semibold text-white">{i + 1}</span>
                <div>
                  <p className="font-medium text-slate-800">{f.nombre}</p>
                  <p className="text-xs text-slate-500">{f.servicio} · llegó a las {f.llego}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge tono={tono[f.estado]}>{etiqueta[f.estado]}</Badge>
                {f.estado === 'esperando' && <Boton variante="azul" onClick={() => cambiar(f.id, 'en_servicio')}>Pasar a servicio</Boton>}
                {f.estado === 'en_servicio' && <Boton onClick={() => cambiar(f.id, 'atendido')}>Marcar atendido</Boton>}
                {f.estado === 'esperando' && <Boton variante="secundario" onClick={() => cambiar(f.id, 'se_fue')}>Se fue</Boton>}
              </div>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </div>
  )
}
