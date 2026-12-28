// Función del Excel: B32 Recordatorio con un botón (abre WhatsApp con el texto listo; no envía nada solo)
import { useState } from 'react'
import { Badge, Boton, Encabezado, Tarjeta } from '../../components/ui'
import { mensajesPendientes as inicial } from '../../data/catalogos'

export default function Mensajes() {
  const [mensajes, setMensajes] = useState(inicial)

  function abrirWhatsapp(m) {
    const url = `https://wa.me/52${m.telefono}?text=${encodeURIComponent(m.texto)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    setMensajes(mensajes.map((x) => (x.id === m.id ? { ...x, enviado: true } : x)))
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Recordatorios" descripcion="Abre WhatsApp con el mensaje listo. Tú das clic en enviar." />
      <Tarjeta>
        <ul className="divide-y divide-slate-100">
          {mensajes.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-medium text-slate-800">{m.tipo} · {m.cliente} · {m.hora}</p>
                <p className="mt-1 text-sm text-slate-500">{m.texto}</p>
              </div>
              <div className="flex items-center gap-3">
                {m.enviado && <Badge tono="verde">Abierto</Badge>}
                <Boton variante="azul" onClick={() => abrirWhatsapp(m)}>Abrir WhatsApp</Boton>
              </div>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </div>
  )
}
