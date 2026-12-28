// Sesión de demostración guardada en el navegador.
// Cuando el servidor tenga autenticación real, esto se reemplaza por el login de la API.
const CLAVE = 'rojo-azul-sesion'

export const haySesion = () => localStorage.getItem(CLAVE) === 'activa'
export const iniciarSesion = () => localStorage.setItem(CLAVE, 'activa')
export const cerrarSesion = () => localStorage.removeItem(CLAVE)
