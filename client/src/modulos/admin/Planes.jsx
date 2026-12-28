// Función del Excel: A05 Catálogo de planes (CRUD)
import { useEffect, useState } from 'react'
import { api } from '../../api'
import { Aviso, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { pesos } from '../../formato'

const vacio = { id: null, nombre: '', precio_mensual: '', max_sucursales: 1 }

export default function Planes() {
  const [planes, setPlanes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [formulario, setFormulario] = useState(vacio)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  async function cargar() {
    setCargando(true)
    try {
      setPlanes(await api('/api/admin/planes'))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    let vigente = true
    api('/api/admin/planes')
      .then((datos) => vigente && setPlanes(datos))
      .catch((err) => vigente && setError(err.message))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [])

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setAviso('')
    const cuerpo = {
      nombre: formulario.nombre,
      precio_mensual: formulario.precio_mensual,
      max_sucursales: formulario.max_sucursales,
    }
    try {
      if (formulario.id) {
        await api(`/api/admin/planes/${formulario.id}`, { metodo: 'PUT', cuerpo })
        setAviso('Plan actualizado.')
      } else {
        await api('/api/admin/planes', { metodo: 'POST', cuerpo })
        setAviso('Plan creado.')
      }
      setFormulario(vacio)
      cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  async function cambiarActivo(plan) {
    setError('')
    setAviso('')
    try {
      await api(`/api/admin/planes/${plan.id}/activo`, { metodo: 'PATCH', cuerpo: { activo: !plan.activo } })
      cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  async function eliminar(plan) {
    if (!window.confirm(`¿Eliminar el plan "${plan.nombre}"? Esta acción no se puede deshacer.`)) return
    setError('')
    setAviso('')
    try {
      await api(`/api/admin/planes/${plan.id}`, { metodo: 'DELETE' })
      setAviso('Plan eliminado.')
      cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  function editar(plan) {
    setAviso('')
    setError('')
    setFormulario({ id: plan.id, nombre: plan.nombre, precio_mensual: plan.precio_mensual, max_sucursales: plan.max_sucursales })
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Planes" descripcion="Define el nombre, precio mensual y sucursales que incluye cada plan." />

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          {formulario.id ? 'Editar plan' : 'Nuevo plan'}
        </h2>
        <form onSubmit={guardar} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Campo etiqueta="Nombre">
            <input
              required
              className={claseInput}
              value={formulario.nombre}
              onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
            />
          </Campo>
          <Campo etiqueta="Precio mensual (MXN)">
            <input
              required
              type="number"
              min="0"
              step="0.01"
              className={claseInput}
              value={formulario.precio_mensual}
              onChange={(e) => setFormulario({ ...formulario, precio_mensual: e.target.value })}
            />
          </Campo>
          <Campo etiqueta="Sucursales incluidas">
            <input
              required
              type="number"
              min="1"
              className={claseInput}
              value={formulario.max_sucursales}
              onChange={(e) => setFormulario({ ...formulario, max_sucursales: e.target.value })}
            />
          </Campo>
          <div className="flex items-end gap-3">
            <Boton type="submit">{formulario.id ? 'Guardar cambios' : 'Crear plan'}</Boton>
            {formulario.id && (
              <Boton variante="secundario" type="button" onClick={() => setFormulario(vacio)}>Cancelar</Boton>
            )}
          </div>
        </form>
      </Tarjeta>

      {error && <Aviso tono="rojo">{error}</Aviso>}
      {aviso && <Aviso>{aviso}</Aviso>}

      <Tarjeta>
        {cargando ? (
          <p className="py-10 text-center text-sm text-slate-400">Cargando planes…</p>
        ) : planes.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">Todavía no hay planes. Crea el primero arriba.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="rounded-l-lg px-3 py-2 font-medium">Nombre</th>
                <th className="px-3 py-2 font-medium">Precio mensual</th>
                <th className="px-3 py-2 font-medium">Sucursales</th>
                <th className="px-3 py-2 font-medium">Barberías</th>
                <th className="px-3 py-2 font-medium">Estado</th>
                <th className="rounded-r-lg px-3 py-2 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {planes.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-3 py-3 font-medium text-slate-900">{p.nombre}</td>
                  <td className="px-3 py-3 text-slate-700">{pesos(p.precio_mensual)}</td>
                  <td className="px-3 py-3 text-slate-700">{p.max_sucursales}</td>
                  <td className="px-3 py-3 text-slate-700">{p.barberias}</td>
                  <td className="px-3 py-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${p.activo ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-300'}`}>
                      {p.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button onClick={() => editar(p)} className="mr-3 font-medium text-azul hover:underline">Editar</button>
                    <button onClick={() => cambiarActivo(p)} className="mr-3 font-medium text-slate-600 hover:underline">
                      {p.activo ? 'Desactivar' : 'Activar'}
                    </button>
                    <button onClick={() => eliminar(p)} className="font-medium text-rojo hover:underline">Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Tarjeta>
    </div>
  )
}
