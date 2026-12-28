// Función del Excel: B14 Catálogo de servicios
import { useState } from 'react'
import { Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { pesos } from '../../formato'
import { servicios as inicial } from '../../data/catalogos'

export default function Servicios() {
  const [lista, setLista] = useState(inicial)
  const [nuevo, setNuevo] = useState({ nombre: '', precio: 0, duracion: 30 })

  function agregar(e) {
    e.preventDefault()
    setLista([...lista, { id: Date.now(), ...nuevo, precio: Number(nuevo.precio), duracion: Number(nuevo.duracion), activo: true }])
    setNuevo({ nombre: '', precio: 0, duracion: 30 })
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Servicios" descripcion="Precio y duración de cada servicio." />
      <Tarjeta>
        <form onSubmit={agregar} className="grid gap-4 md:grid-cols-4 md:items-end">
          <Campo etiqueta="Nombre"><input required className={claseInput} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Precio (MXN)"><input type="number" min="0" className={claseInput} value={nuevo.precio} onChange={(e) => setNuevo({ ...nuevo, precio: e.target.value })} /></Campo>
          <Campo etiqueta="Duración (min)"><input type="number" min="5" className={claseInput} value={nuevo.duracion} onChange={(e) => setNuevo({ ...nuevo, duracion: e.target.value })} /></Campo>
          <Boton type="submit">Agregar servicio</Boton>
        </form>
      </Tarjeta>
      <Tarjeta>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="rounded-l-lg px-3 py-2">Servicio</th><th className="px-3 py-2">Precio</th><th className="px-3 py-2">Duración</th><th className="px-3 py-2">Estado</th><th className="rounded-r-lg px-3 py-2 text-right">Acción</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lista.map((s) => (
              <tr key={s.id}>
                <td className="px-3 py-3 font-medium text-slate-800">{s.nombre}</td>
                <td className="px-3 py-3">{pesos(s.precio)}</td>
                <td className="px-3 py-3">{s.duracion} min</td>
                <td className="px-3 py-3"><Badge tono={s.activo ? 'verde' : 'gris'}>{s.activo ? 'Activo' : 'Inactivo'}</Badge></td>
                <td className="px-3 py-3 text-right">
                  <Boton variante="secundario" onClick={() => setLista(lista.map((x) => (x.id === s.id ? { ...x, activo: !x.activo } : x)))}>{s.activo ? 'Desactivar' : 'Activar'}</Boton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>
    </div>
  )
}
