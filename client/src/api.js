// Llamadas a la API. La cookie de sesión viaja sola (httpOnly); el cliente nunca la lee.
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export async function api(ruta, { metodo = 'GET', cuerpo } = {}) {
  const respuesta = await fetch(BASE + ruta, {
    method: metodo,
    credentials: 'include',
    headers: cuerpo ? { 'Content-Type': 'application/json' } : {},
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  const datos = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok) {
    const error = new Error(datos.error ?? 'No se pudo completar la acción.')
    error.status = respuesta.status
    error.detalle = datos.detalle
    throw error
  }
  return datos
}
