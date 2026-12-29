// Matriz editable de permisos por rol (A14). Los datos vienen del servidor.
import { useEffect, useState } from 'react'
import { api } from '../../api'
import { Aviso, Boton, Tarjeta, claseInput } from '../../components/ui'

const etiquetaRol = { dueno: 'Dueño', encargado: 'Encargado', recepcion: 'Recepción', barbero: 'Barbero' }
const etiquetaNivel = { ninguno: 'Sin acceso', propio: 'Solo lo suyo', ver: 'Solo ver', todo: 'Todo' }

export default function MatrizPermisos() {
  const [datos, setDatos] = useState(null)
  const [cambios, setCambios] = useState({}) // { 'rol|modulo': nivel }
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let vigente = true
    api('/api/admin/permisos')
      .then((d) => vigente && setDatos(d))
      .catch((err) => vigente && setError(err.message))
    return () => {
      vigente = false
    }
  }, [])

  if (!datos) return <Tarjeta>{error ? <Aviso tono="rojo">{error}</Aviso> : <p className="py-6 text-sm text-slate-400">Cargando permisos…</p>}</Tarjeta>

  const nivelActual = (rol, modulo) =>
    cambios[`${rol}|${modulo}`] ?? datos.celdas.find((c) => c.rol === rol && c.modulo === modulo)?.nivel ?? 'ninguno'

  const pendientes = Object.keys(cambios).length

  async function guardar() {
    setError('')
    setAviso('')
    const lista = Object.entries(cambios).map(([clave, nivel]) => {
      const [rol, modulo] = clave.split('|')
      return { rol, modulo, nivel }
    })
    try {
      await api('/api/admin/permisos', { metodo: 'PUT', cuerpo: { cambios: lista } })
      setDatos({
        ...datos,
        celdas: datos.celdas.map((c) => {
          const nuevo = cambios[`${c.rol}|${c.modulo}`]
          return nuevo ? { ...c, nivel: nuevo } : c
        }),
      })
      setCambios({})
      setAviso('Permisos guardados. Los cambios se aplican en el siguiente inicio de sesión o recarga.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Tarjeta>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Roles y permisos</h2>
          <p className="text-sm text-slate-500">Elige qué ve cada rol en cada módulo de la barbería.</p>
        </div>
        <Boton onClick={guardar} disabled={pendientes === 0}>
          Guardar cambios{pendientes > 0 ? ` (${pendientes})` : ''}
        </Boton>
      </div>

      {error && <div className="mb-4"><Aviso tono="rojo">{error}</Aviso></div>}
      {aviso && <div className="mb-4"><Aviso>{aviso}</Aviso></div>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="rounded-l-lg px-3 py-2 font-medium">Módulo</th>
              {datos.roles.map((r) => (
                <th key={r} className="px-3 py-2 font-medium">{etiquetaRol[r]}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {datos.modulos.filter((m) => m.grupo === 'barberia').map((m) => (
              <tr key={m.clave}>
                <td className="px-3 py-2 font-medium text-slate-800">{m.nombre}</td>
                {datos.roles.map((rol) => {
                  const clave = `${rol}|${m.clave}`
                  const modificado = clave in cambios
                  return (
                    <td key={rol} className="px-3 py-2">
                      <select
                        className={`${claseInput} py-1.5 ${modificado ? 'ring-2 ring-amber-400' : ''}`}
                        value={nivelActual(rol, m.clave)}
                        onChange={(e) => setCambios({ ...cambios, [clave]: e.target.value })}
                      >
                        {datos.niveles.map((n) => (
                          <option key={n} value={n}>{etiquetaNivel[n]}</option>
                        ))}
                      </select>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        "Solo lo suyo": el dueño ve su barbería y el barbero ve sus propias citas y comisiones. "Solo ver": puede consultar pero no cambiar.
      </p>
    </Tarjeta>
  )
}
