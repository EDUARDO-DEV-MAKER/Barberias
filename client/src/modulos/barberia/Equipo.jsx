// B16 Barberos y personal, B17 Horarios, conectado a la API
import { useEffect, useState } from 'react'
import { api } from '../../api'
import { Aviso, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const vacio = { id: null, nombre: '', telefono: '', comision_pct: 50, sucursales: [], servicios: [], activo: true }
const mensajeError = (err) => (err.detalle ? `${err.message} (${err.detalle})` : err.message)

export default function Equipo() {
  const [barberos, setBarberos] = useState([])
  const [sucursales, setSucursales] = useState([])
  const [servicios, setServicios] = useState([])
  const [form, setForm] = useState(vacio)
  const [horariosDe, setHorariosDe] = useState(null)
  const [horarios, setHorarios] = useState([])
  const [aviso, setAviso] = useState(null)
  const [guardando, setGuardando] = useState(false)

  // Recarga el equipo y el catálogo (se usa después de cada cambio)
  function cargar() {
    return Promise.all([api('/api/equipo'), api('/api/equipo/sucursales'), api('/api/servicios')])
      .then(([e, s, sv]) => { setBarberos(e); setSucursales(s); setServicios(sv) })
      .catch((e) => setAviso({ tono: 'rojo', texto: mensajeError(e) }))
  }

  useEffect(() => {
    let vigente = true
    Promise.all([api('/api/equipo'), api('/api/equipo/sucursales'), api('/api/servicios')])
      .then(([e, s, sv]) => { if (vigente) { setBarberos(e); setSucursales(s); setServicios(sv) } })
      .catch((e) => { if (vigente) setAviso({ tono: 'rojo', texto: mensajeError(e) }) })
    return () => { vigente = false }
  }, [])

  function alternar(lista, valor) {
    return lista.includes(valor) ? lista.filter((x) => x !== valor) : [...lista, valor]
  }

  function editar(b) {
    setForm({ id: b.id, nombre: b.nombre, telefono: b.telefono ?? '', comision_pct: b.comision_pct, sucursales: b.sucursales, servicios: b.servicios, activo: !!b.activo })
    setAviso(null)
  }

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setAviso(null)
    const cuerpo = { nombre: form.nombre, telefono: form.telefono, comision_pct: Number(form.comision_pct), sucursales: form.sucursales, servicios: form.servicios, activo: form.activo }
    try {
      if (form.id) await api(`/api/equipo/${form.id}`, { metodo: 'PUT', cuerpo })
      else await api('/api/equipo', { metodo: 'POST', cuerpo })
      setAviso({ tono: 'verde', texto: form.id ? 'Barbero actualizado.' : 'Barbero agregado.' })
      setForm(vacio)
      await cargar()
    } catch (err) {
      setAviso({ tono: 'rojo', texto: mensajeError(err) })
    } finally {
      setGuardando(false)
    }
  }

  function abrirHorarios(b) {
    setHorariosDe(b)
    // Una fila por día; 'activo' indica si trabaja ese día
    setHorarios(DIAS.map((_, dia) => {
      const h = b.horarios.find((x) => x.dia_semana === dia)
      return { dia, activo: !!h, sucursal_id: h?.sucursal_id ?? b.sucursales[0] ?? '', entra: h?.entra ?? '10:00', sale: h?.sale ?? '19:00' }
    }))
  }

  function cambiarHorario(dia, campo, valor) {
    setHorarios((hs) => hs.map((h) => (h.dia === dia ? { ...h, [campo]: valor } : h)))
  }

  async function guardarHorarios() {
    setAviso(null)
    try {
      await api(`/api/equipo/${horariosDe.id}/horarios`, {
        metodo: 'PUT',
        cuerpo: { horarios: horarios.filter((h) => h.activo).map((h) => ({ sucursal_id: Number(h.sucursal_id), dia_semana: h.dia, entra: h.entra, sale: h.sale })) },
      })
      setAviso({ tono: 'verde', texto: `Horarios de ${horariosDe.nombre} guardados.` })
      setHorariosDe(null)
      await cargar()
    } catch (err) {
      setAviso({ tono: 'rojo', texto: mensajeError(err) })
    }
  }

  const sucursalesNombre = (ids) => sucursales.filter((s) => ids.includes(s.id)).map((s) => s.nombre).join(', ') || 'Sin sucursal'

  return (
    <div className="space-y-6">
      <Encabezado titulo="Equipo" descripcion="Barberos, las sucursales donde trabajan, los servicios que hacen y sus horarios." />

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">{form.id ? 'Editar barbero' : 'Nuevo barbero'}</h2>
        <form onSubmit={guardar} className="grid gap-4 md:grid-cols-3">
          <Campo etiqueta="Nombre"><input required className={claseInput} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Teléfono"><input className={claseInput} value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} placeholder="Opcional" /></Campo>
          <Campo etiqueta="Comisión (%)"><input type="number" min="0" max="100" className={claseInput} value={form.comision_pct} onChange={(e) => setForm({ ...form, comision_pct: e.target.value })} /></Campo>

          <div className="md:col-span-3">
            <p className="mb-2 text-sm font-medium text-slate-700">Sucursales donde trabaja</p>
            <div className="flex flex-wrap gap-2">
              {sucursales.map((s) => {
                const on = form.sucursales.includes(s.id)
                return <button type="button" key={s.id} onClick={() => setForm({ ...form, sucursales: alternar(form.sucursales, s.id) })} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${on ? 'border-neutral-950 bg-neutral-950 text-white' : 'border-slate-300 text-slate-700'}`}>{s.nombre}</button>
              })}
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="mb-2 text-sm font-medium text-slate-700">Servicios que realiza</p>
            <div className="flex flex-wrap gap-2">
              {servicios.filter((s) => s.activo).map((s) => {
                const on = form.servicios.includes(s.id)
                return <button type="button" key={s.id} onClick={() => setForm({ ...form, servicios: alternar(form.servicios, s.id) })} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${on ? 'border-neutral-950 bg-neutral-950 text-white' : 'border-slate-300 text-slate-700'}`}>{s.nombre}</button>
              })}
            </div>
          </div>

          <div className="md:col-span-3 flex items-center justify-between gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} /> Activo
            </label>
            <div className="flex gap-2">
              {form.id && <button type="button" onClick={() => setForm(vacio)} className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>}
              <Boton type="submit" disabled={guardando || form.sucursales.length === 0}>{form.id ? 'Guardar cambios' : 'Agregar barbero'}</Boton>
            </div>
          </div>
        </form>
        {aviso && <div className="mt-4"><Aviso tono={aviso.tono}>{aviso.texto}</Aviso></div>}
      </Tarjeta>

      <Tarjeta>
        {barberos.length === 0 ? (
          <p className="text-sm text-slate-400">Aún no hay barberos en esta barbería.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="rounded-l-lg px-3 py-2">Barbero</th>
                <th className="px-3 py-2">Sucursales</th>
                <th className="px-3 py-2">Servicios</th>
                <th className="px-3 py-2">Comisión</th>
                <th className="rounded-r-lg px-3 py-2">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {barberos.map((b) => (
                <tr key={b.id} className={b.activo ? '' : 'text-slate-400'}>
                  <td className="px-3 py-3 font-medium">{b.nombre}{!b.activo && <span className="ml-2 text-xs">(inactivo)</span>}</td>
                  <td className="px-3 py-3">{sucursalesNombre(b.sucursales)}</td>
                  <td className="px-3 py-3">{b.servicios.length} servicio(s)</td>
                  <td className="px-3 py-3">{b.comision_pct}%</td>
                  <td className="px-3 py-3">
                    <div className="flex gap-3">
                      <button onClick={() => editar(b)} className="cursor-pointer text-sm font-medium text-[#1d4ed8] hover:underline">Editar</button>
                      <button onClick={() => abrirHorarios(b)} className="cursor-pointer text-sm font-medium text-slate-600 hover:underline">Horarios</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Tarjeta>

      {horariosDe && (
        <Tarjeta>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Horarios de {horariosDe.nombre}</h2>
            <button onClick={() => setHorariosDe(null)} className="cursor-pointer text-sm text-slate-500 hover:underline">Cerrar</button>
          </div>
          <div className="space-y-2">
            {horarios.map((h) => (
              <div key={h.dia} className="grid items-center gap-3 sm:grid-cols-[10rem_1fr_6rem_6rem]">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={h.activo} onChange={(e) => cambiarHorario(h.dia, 'activo', e.target.checked)} /> {DIAS[h.dia]}
                </label>
                <select disabled={!h.activo} className={claseInput} value={h.sucursal_id} onChange={(e) => cambiarHorario(h.dia, 'sucursal_id', e.target.value)}>
                  {horariosDe.sucursales.map((id) => <option key={id} value={id}>{sucursales.find((s) => s.id === id)?.nombre ?? id}</option>)}
                </select>
                <input disabled={!h.activo} type="time" className={claseInput} value={h.entra} onChange={(e) => cambiarHorario(h.dia, 'entra', e.target.value)} />
                <input disabled={!h.activo} type="time" className={claseInput} value={h.sale} onChange={(e) => cambiarHorario(h.dia, 'sale', e.target.value)} />
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-end">
            <Boton onClick={guardarHorarios}>Guardar horarios</Boton>
          </div>
        </Tarjeta>
      )}
    </div>
  )
}
