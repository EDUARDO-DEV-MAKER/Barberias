// Funciones del Excel: B16 Alta de barberos, B17 Horarios y descansos
import { useState } from 'react'
import { Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { barberos as inicial } from '../../data/catalogos'

export default function Equipo() {
  const [lista, setLista] = useState(inicial)
  const [nuevo, setNuevo] = useState({ nombre: '', telefono: '', comision: 50, horario: 'Lun a Sáb, 09:00 a 19:00' })

  function alta(e) {
    e.preventDefault()
    setLista([...lista, { id: Date.now(), ...nuevo, comision: Number(nuevo.comision), sucursal: 'Centro', servicios: [], activo: true }])
    setNuevo({ ...nuevo, nombre: '', telefono: '' })
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Equipo" descripcion="Barberos, su comisión, horario y descansos." />
      <Tarjeta>
        <form onSubmit={alta} className="grid gap-4 md:grid-cols-5 md:items-end">
          <Campo etiqueta="Nombre"><input required className={claseInput} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Teléfono"><input className={claseInput} value={nuevo.telefono} onChange={(e) => setNuevo({ ...nuevo, telefono: e.target.value })} /></Campo>
          <Campo etiqueta="Comisión (%)"><input type="number" min="0" max="100" className={claseInput} value={nuevo.comision} onChange={(e) => setNuevo({ ...nuevo, comision: e.target.value })} /></Campo>
          <Campo etiqueta="Horario"><input className={claseInput} value={nuevo.horario} onChange={(e) => setNuevo({ ...nuevo, horario: e.target.value })} /></Campo>
          <Boton type="submit">Dar de alta</Boton>
        </form>
      </Tarjeta>
      <Tarjeta>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="rounded-l-lg px-3 py-2">Barbero</th><th className="px-3 py-2">Comisión</th><th className="px-3 py-2">Horario</th><th className="px-3 py-2">Servicios</th><th className="rounded-r-lg px-3 py-2">Estado</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lista.map((b) => (
              <tr key={b.id}>
                <td className="px-3 py-3 font-medium text-slate-800">{b.nombre}</td>
                <td className="px-3 py-3">{b.comision}%</td>
                <td className="px-3 py-3">{b.horario}</td>
                <td className="px-3 py-3 text-slate-600">{b.servicios.join(', ') || '—'}</td>
                <td className="px-3 py-3"><Badge tono={b.activo ? 'verde' : 'gris'}>{b.activo ? 'Activo' : 'Inactivo'}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>
    </div>
  )
}
