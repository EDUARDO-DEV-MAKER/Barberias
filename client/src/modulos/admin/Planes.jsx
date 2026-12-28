// Función del Excel: A05 Catálogo de planes
import { Encabezado, Tarjeta, claseInput, Campo, Boton, Aviso } from '../../components/ui'
import { planesCatalogo as inicial } from '../../data/catalogos'
import { useState } from 'react'

export default function Planes() {
  const [planes, setPlanes] = useState(inicial)
  const [aviso, setAviso] = useState('')

  function cambiar(indice, campo, valor) {
    setPlanes(planes.map((p, i) => (i === indice ? { ...p, [campo]: valor } : p)))
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Planes" descripcion="Define el nombre, precio mensual y sucursales que incluye cada plan." />
      <div className="grid gap-6 md:grid-cols-2">
        {planes.map((p, i) => (
          <Tarjeta key={p.nombre}>
            <h2 className="text-xl font-bold text-marino-900">{p.nombre}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Precio mensual (MXN)">
                <input type="number" min="0" className={claseInput} value={p.precio} onChange={(e) => cambiar(i, 'precio', Number(e.target.value))} />
              </Campo>
              <Campo etiqueta="Sucursales incluidas">
                <input type="number" min="1" className={claseInput} value={p.sucursales} onChange={(e) => cambiar(i, 'sucursales', Number(e.target.value))} />
              </Campo>
            </div>
            <p className="mt-4 text-sm text-slate-500">{p.incluye}</p>
          </Tarjeta>
        ))}
      </div>
      <div className="flex items-center gap-4">
        <Boton onClick={() => setAviso('Planes guardados.')}>Guardar planes</Boton>
        <Aviso>{aviso}</Aviso>
      </div>
    </div>
  )
}
