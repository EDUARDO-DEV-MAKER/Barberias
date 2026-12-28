// Función del Excel: B45 Datos y apariencia
import { useState } from 'react'
import { Aviso, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { marca } from '../../config'
import { negocio as inicial } from '../../data/catalogos'

export default function Configuracion() {
  const [datos, setDatos] = useState(inicial)
  const [aviso, setAviso] = useState('')
  const set = (campo) => (e) => setDatos({ ...datos, [campo]: e.target.value })

  return (
    <div className="space-y-6">
      <Encabezado titulo="Configuración" descripcion={`Datos y apariencia de ${marca.nombre}.`} />
      <Tarjeta>
        <form onSubmit={(e) => { e.preventDefault(); setAviso('Datos guardados.') }} className="grid gap-4 md:grid-cols-2">
          <Campo etiqueta="Nombre del negocio"><input required className={claseInput} value={datos.nombre} onChange={set('nombre')} /></Campo>
          <Campo etiqueta="Link de reservas"><input className={claseInput} value={datos.slug} onChange={set('slug')} /></Campo>
          <Campo etiqueta="Teléfono"><input className={claseInput} value={datos.telefono} onChange={set('telefono')} /></Campo>
          <Campo etiqueta="Dirección"><input className={claseInput} value={datos.direccion} onChange={set('direccion')} /></Campo>
          <Campo etiqueta="Logo (URL)"><input className={claseInput} value={datos.logoUrl} onChange={set('logoUrl')} /></Campo>
          <Campo etiqueta="Color principal"><input type="color" className="h-10 w-20 rounded border border-slate-300" value={datos.colorPrimario} onChange={set('colorPrimario')} /></Campo>
          <Campo etiqueta="Mensaje de recordatorio" className="md:col-span-2"><textarea rows={2} className={claseInput} value={datos.mensajeRecordatorio} onChange={set('mensajeRecordatorio')} /></Campo>
          <div className="flex items-center gap-4 md:col-span-2"><Boton type="submit">Guardar</Boton><Aviso>{aviso}</Aviso></div>
        </form>
      </Tarjeta>
    </div>
  )
}
