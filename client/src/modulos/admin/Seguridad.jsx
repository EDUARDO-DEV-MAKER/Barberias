// Funciones del Excel: A27 Respaldos, A28 Aviso de privacidad
import { useState } from 'react'
import { Aviso, Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { avisoPrivacidad, respaldos } from '../../data/modulos'

export default function Seguridad() {
  const [texto, setTexto] = useState(avisoPrivacidad.texto)
  const [version, setVersion] = useState(avisoPrivacidad.version)
  const [aviso, setAviso] = useState('')

  function publicar() {
    const nueva = (parseFloat(version) + 0.1).toFixed(1)
    setVersion(nueva)
    setAviso(`Aviso publicado como versión ${nueva}. Cada negocio deberá aceptarlo de nuevo.`)
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Seguridad" descripcion="Copias de respaldo y aviso de privacidad de cada negocio." />

      <div className="grid gap-6 xl:grid-cols-2">
        <Tarjeta>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Respaldos diarios</h2>
            <Badge tono="verde">Automático</Badge>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Fecha</th>
                <th className="py-2">Tamaño</th>
                <th className="py-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {respaldos.map((r) => (
                <tr key={r.fecha}>
                  <td className="py-3">{r.fecha}</td>
                  <td className="py-3">{r.tamano}</td>
                  <td className="py-3"><Badge tono="verde">{r.estado}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-xs text-slate-500">Recuperación de prueba: última ejecutada el 20 de enero de 2026, sin errores.</p>
        </Tarjeta>

        <Tarjeta>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Aviso de privacidad</h2>
            <span className="text-sm text-slate-500">Versión {version}</span>
          </div>
          <Campo etiqueta="Texto del aviso">
            <textarea rows={5} className={claseInput} value={texto} onChange={(e) => setTexto(e.target.value)} />
          </Campo>
          <p className="mt-3 text-sm text-slate-500">
            Aceptado por {avisoPrivacidad.aceptaciones} de {avisoPrivacidad.negocios} negocios.
          </p>
          <div className="mt-4 flex items-center gap-4">
            <Boton onClick={publicar}>Publicar nueva versión</Boton>
            <Aviso>{aviso}</Aviso>
          </div>
        </Tarjeta>
      </div>
    </div>
  )
}
