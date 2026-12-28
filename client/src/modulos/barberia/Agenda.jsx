// Funciones del Excel: B02 Calendario por barbero, B03 Agendar, mover y cancelar, B04 Estados de la cita
import { useState } from 'react'
import { Aviso, Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { barberos, citasDelDia, servicios } from '../../data/catalogos'

const HORAS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30']
const ESTADOS = ['pendiente', 'confirmada', 'en_servicio', 'terminada', 'cancelada', 'no_asistio']
const tonoEstado = { pendiente: 'amarillo', confirmada: 'azul', en_servicio: 'azul', terminada: 'verde', cancelada: 'rojo', no_asistio: 'rojo' }
const etiquetaEstado = { pendiente: 'Pendiente', confirmada: 'Confirmada', en_servicio: 'En servicio', terminada: 'Terminada', cancelada: 'Cancelada', no_asistio: 'No asistió' }

export default function Agenda() {
  const [citas, setCitas] = useState(citasDelDia)
  const [nueva, setNueva] = useState({ hora: '11:00', barbero: barberos[0]?.nombre ?? '', cliente: '', servicio: servicios[0]?.nombre ?? '' })
  const [aviso, setAviso] = useState({ tono: 'verde', texto: '' })

  function agendar(e) {
    e.preventDefault()
    // Regla de la base: un barbero no puede tener dos citas encimadas
    const choque = citas.some((c) => c.barbero === nueva.barbero && c.hora === nueva.hora && c.estado !== 'cancelada' && c.estado !== 'no_asistio')
    if (choque) {
      setAviso({ tono: 'rojo', texto: `${nueva.barbero} ya tiene una cita a las ${nueva.hora}.` })
      return
    }
    setCitas([...citas, { id: Date.now(), ...nueva, estado: 'pendiente' }].sort((a, b) => a.hora.localeCompare(b.hora)))
    setAviso({ tono: 'verde', texto: 'Cita agendada.' })
  }

  function cambiarEstado(id, estado) {
    setCitas(citas.map((c) => (c.id === id ? { ...c, estado } : c)))
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Agenda" descripcion="Citas del día por barbero. Un barbero no puede tener dos citas encimadas." />

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Nueva cita</h2>
        <form onSubmit={agendar} className="grid gap-4 md:grid-cols-5 md:items-end">
          <Campo etiqueta="Hora">
            <select className={claseInput} value={nueva.hora} onChange={(e) => setNueva({ ...nueva, hora: e.target.value })}>
              {HORAS.map((h) => <option key={h}>{h}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Barbero">
            <select className={claseInput} value={nueva.barbero} onChange={(e) => setNueva({ ...nueva, barbero: e.target.value })}>
              {barberos.map((b) => <option key={b.id}>{b.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Cliente">
            <input required className={claseInput} value={nueva.cliente} onChange={(e) => setNueva({ ...nueva, cliente: e.target.value })} />
          </Campo>
          <Campo etiqueta="Servicio">
            <select className={claseInput} value={nueva.servicio} onChange={(e) => setNueva({ ...nueva, servicio: e.target.value })}>
              {servicios.filter((s) => s.activo).map((s) => <option key={s.id}>{s.nombre}</option>)}
            </select>
          </Campo>
          <Boton type="submit">Agendar</Boton>
        </form>
        <div className="mt-4"><Aviso tono={aviso.tono}>{aviso.texto}</Aviso></div>
      </Tarjeta>

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Citas de hoy</h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="rounded-l-lg px-3 py-2">Hora</th>
              <th className="px-3 py-2">Barbero</th>
              <th className="px-3 py-2">Cliente</th>
              <th className="px-3 py-2">Servicio</th>
              <th className="px-3 py-2">Estado</th>
              <th className="rounded-r-lg px-3 py-2">Cambiar estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {citas.map((c) => (
              <tr key={c.id}>
                <td className="px-3 py-3 font-medium">{c.hora}</td>
                <td className="px-3 py-3">{c.barbero}</td>
                <td className="px-3 py-3">{c.cliente}</td>
                <td className="px-3 py-3">{c.servicio}</td>
                <td className="px-3 py-3"><Badge tono={tonoEstado[c.estado]}>{etiquetaEstado[c.estado]}</Badge></td>
                <td className="px-3 py-3">
                  <select className={claseInput} value={c.estado} onChange={(e) => cambiarEstado(c.id, e.target.value)}>
                    {ESTADOS.map((s) => <option key={s} value={s}>{etiquetaEstado[s]}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>
    </div>
  )
}
