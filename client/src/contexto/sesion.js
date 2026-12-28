// Contexto de la sesión: quién entró y a qué barbería. Lo llena el Layout desde la API.
import { createContext, useContext } from 'react'

export const SesionContext = createContext(null)

export function useSesion() {
  const sesion = useContext(SesionContext)
  if (!sesion) throw new Error('useSesion debe usarse dentro del panel')
  return sesion
}
