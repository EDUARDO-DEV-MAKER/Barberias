// Funciones del Excel: A01 Alta de barbería, A02 Lista y búsqueda, A03 Suspender o reactivar
import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Aviso, Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { barberias as inicial } from '../../data/catalogos'

const estadoDe = (b) => {
  if (b.suspendida) return { texto: 'Suspendida', tono: 'rojo' }
  const dias = Math.round((new Date(b.vigenteHasta) - new Date()) / 86400000)
  if (dias > 7) return { texto: 'Al corriente', tono: 'verde' }
  if (dias >= 0) return { texto: 'Por vencer', tono: 'amarillo' }
  if (dias >= -5) return { texto: 'En gracia', tono: 'amarillo' }
  return { texto: 'Solo consulta', tono: 'rojo' }
}

export default function Barberias() {
  const [lista, setLista] = useState(inicial)
  const [busqueda, setBusqueda] = useState('')
  const [nueva, setNueva] = useState({ nombre: '', dueno: '', telefono: '', plan: 'Básico' })
  const [aviso, setAviso] = useState('')

  const filtradas = useMemo(
    () => lista.filter((b) => b.nombre.toLowerCase().includes(busqueda.toLowerCase())),
    [lista, busqueda],
  )

  function alta(e) {
    e.preventDefault()
    const mensualidad = nueva.plan === 'Plus' ? 499 : 299
    setLista([
      ...lista,
      { id: Date.now(), ...nueva, vigenteHasta: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), mensualidad, suspendida: false, alta: new Date().toISOString().slice(0, 10) },
    ])
    setNueva({ nombre: '', dueno: '', telefono: '', plan: 'Básico' })
    setAviso('Barbería dada de alta con 30 días de vigencia.')
  }

  function alternarSuspension(id) {
    setLista(lista.map((b) => (b.id === id ? { ...b, suspendida: !b.suspendida } : b)))
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Barberías" descripcion="Altas, búsqueda y suspensión de cuentas." />

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Alta de barbería</h2>
        <form onSubmit={alta} className="grid gap-4 md:grid-cols-5 md:items-end">
          <Campo etiqueta="Nombre">
            <input required className={claseInput} value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} />
          </Campo>
          <Campo etiqueta="Dueño">
            <input required className={claseInput} value={nueva.dueno} onChange={(e) => setNueva({ ...nueva, dueno: e.target.value })} />
          </Campo>
          <Campo etiqueta="Teléfono">
            <input className={claseInput} value={nueva.telefono} onChange={(e) => setNueva({ ...nueva, telefono: e.target.value })} />
          </Campo>
          <Campo etiqueta="Plan">
            <select className={claseInput} value={nueva.plan} onChange={(e) => setNueva({ ...nueva, plan: e.target.value })}>
              <option>Básico</option>
              <option>Plus</option>
            </select>
          </Campo>
          <Boton type="submit"><Plus size={16} /> Dar de alta</Boton>
        </form>
        <div className="mt-4"><Aviso>{aviso}</Aviso></div>
      </Tarjeta>

      <Tarjeta>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">Barberías registradas</h2>
          <div className="flex w-72 items-center gap-2 rounded-lg border border-slate-300 px-3">
            <Search size={16} className="text-slate-400" />
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar..." className="w-full py-2 text-sm outline-none" />
          </div>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="rounded-l-lg px-3 py-2">Barbería</th>
              <th className="px-3 py-2">Dueño</th>
              <th className="px-3 py-2">Plan</th>
              <th className="px-3 py-2">Vigente hasta</th>
              <th className="px-3 py-2">Estado</th>
              <th className="rounded-r-lg px-3 py-2 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtradas.map((b) => {
              const estado = estadoDe(b)
              return (
                <tr key={b.id}>
                  <td className="px-3 py-3 font-medium text-slate-800">{b.nombre}</td>
                  <td className="px-3 py-3 text-slate-600">{b.dueno}</td>
                  <td className="px-3 py-3">{b.plan}</td>
                  <td className="px-3 py-3">{b.vigenteHasta}</td>
                  <td className="px-3 py-3"><Badge tono={b.suspendida ? 'rojo' : estado.tono}>{b.suspendida ? 'Suspendida' : estado.texto}</Badge></td>
                  <td className="px-3 py-3 text-right">
                    <Boton variante={b.suspendida ? 'secundario' : 'peligro'} onClick={() => alternarSuspension(b.id)}>
                      {b.suspendida ? 'Reactivar' : 'Suspender'}
                    </Boton>
                  </td>
                </tr>
              )
            })}
            {filtradas.length === 0 && (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">Sin resultados</td></tr>
            )}
          </tbody>
        </table>
      </Tarjeta>
    </div>
  )
}
