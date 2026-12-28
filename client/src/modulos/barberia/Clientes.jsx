// Funciones del Excel: B10 Ficha e historial, B11 Notas del corte
import { useState } from 'react'
import { Badge, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { pesos } from '../../formato'
import { clientesBarberia as inicial } from '../../data/catalogos'

export default function Clientes() {
  const [clientes, setClientes] = useState(inicial)
  const [id, setId] = useState(null)
  const cliente = clientes.find((c) => c.id === id) ?? { nombre: '', telefono: '', visitas: 0, aceptaMensajes: false, notas: '' }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Clientes" descripcion="Ficha, historial y notas del corte." />
      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta className="xl:col-span-2">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="rounded-l-lg px-3 py-2">Cliente</th><th className="px-3 py-2">Visitas</th><th className="px-3 py-2">Gasto</th><th className="rounded-r-lg px-3 py-2">Última visita</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clientes.map((c) => (
                <tr key={c.id} onClick={() => setId(c.id)} className={`cursor-pointer hover:bg-slate-50 ${c.id === id ? 'bg-slate-50' : ''}`}>
                  <td className="px-3 py-3 font-medium text-slate-800">{c.nombre}</td>
                  <td className="px-3 py-3">{c.visitas}</td>
                  <td className="px-3 py-3">{pesos(c.gasto)}</td>
                  <td className="px-3 py-3">{c.ultimaVisita}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>
        <Tarjeta>
          <h2 className="text-lg font-semibold text-slate-900">{cliente.nombre}</h2>
          <p className="text-sm text-slate-500">{cliente.telefono}</p>
          <div className="mt-3 flex gap-2">
            <Badge tono="azul">{cliente.visitas} visitas</Badge>
            {cliente.aceptaMensajes ? <Badge tono="verde">Acepta mensajes</Badge> : <Badge tono="gris">No acepta mensajes</Badge>}
          </div>
          <div className="mt-5">
            <Campo etiqueta="Notas del corte">
              <textarea rows={4} className={claseInput} value={cliente.notas} onChange={(e) => setClientes(clientes.map((c) => (c.id === id ? { ...c, notas: e.target.value } : c)))} />
            </Campo>
          </div>
        </Tarjeta>
      </div>
    </div>
  )
}
