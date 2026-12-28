// Funciones del Excel: B07 Página propia con link y QR, B08 Elegir servicio, barbero y hora
import { useState } from 'react'
import { Aviso, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { barberos, negocio, servicios } from '../../data/catalogos'

const HORAS = ['09:00', '10:00', '11:00', '12:00', '13:00', '16:00', '17:00']

export default function ReservasWeb() {
  const [reservadas, setReservadas] = useState([{ barbero: 'Diego Martín', hora: '10:00' }])
  const [reserva, setReserva] = useState({ servicio: servicios[0]?.nombre ?? '', barbero: barberos[0]?.nombre ?? '', hora: '' })
  const [aviso, setAviso] = useState('')
  const libres = HORAS.filter((h) => !reservadas.some((r) => r.barbero === reserva.barbero && r.hora === h))
  const link = `${window.location.origin}/reservas/${negocio.slug}`

  function reservar(e) {
    e.preventDefault()
    setReservadas([...reservadas, { barbero: reserva.barbero, hora: reserva.hora }])
    setAviso(`Reserva confirmada: ${reserva.servicio} con ${reserva.barbero} a las ${reserva.hora}.`)
    setReserva({ ...reserva, hora: '' })
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Reservas en línea" descripcion="Así ve tu cliente la página para reservar. Solo muestra horarios libres." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Tarjeta>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Tu link</h2>
          <p className="break-all rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">{link}</p>
          <div className="mt-4 flex h-44 w-44 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-center text-xs text-slate-400">
            QR de tu link<br />(se genera al publicar)
          </div>
        </Tarjeta>
        <Tarjeta>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Vista del cliente</h2>
          <form onSubmit={reservar} className="space-y-4">
            <Campo etiqueta="Servicio">
              <select className={claseInput} value={reserva.servicio} onChange={(e) => setReserva({ ...reserva, servicio: e.target.value })}>
                {servicios.filter((s) => s.activo).map((s) => <option key={s.id}>{s.nombre}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Barbero">
              <select className={claseInput} value={reserva.barbero} onChange={(e) => setReserva({ ...reserva, barbero: e.target.value, hora: '' })}>
                {barberos.map((b) => <option key={b.id}>{b.nombre}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Hora libre">
              <select required className={claseInput} value={reserva.hora} onChange={(e) => setReserva({ ...reserva, hora: e.target.value })}>
                <option value="">Elige una hora</option>
                {libres.map((h) => <option key={h}>{h}</option>)}
              </select>
            </Campo>
            <Boton type="submit" className="w-full">Reservar</Boton>
          </form>
          <div className="mt-4"><Aviso>{aviso}</Aviso></div>
        </Tarjeta>
      </div>
    </div>
  )
}
