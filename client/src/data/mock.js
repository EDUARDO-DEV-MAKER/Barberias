// Datos de ejemplo para ver el diseño. Se reemplazarán por datos de la API.
export const resumen = [
  { titulo: 'Clientes hoy', valor: '12', cambio: '+33%', nota: 'vs. semana anterior' },
  { titulo: 'Reservas confirmadas', valor: '14 / 18', cambio: null, progreso: 78, nota: '78% del total de hoy' },
  { titulo: 'Ocupación agenda', valor: '78%', cambio: '+12%', nota: 'vs. semana anterior' },
  { titulo: 'Servicios completados', valor: '16', cambio: '+23%', nota: 'vs. semana anterior' },
]

export const proximasReservas = [
  { hora: '09:00', iniciales: 'DM', cliente: 'Diego M.', servicio: 'Corte clásico', estado: 'Confirmada', color: 'azul' },
  { hora: '10:30', iniciales: 'MR', cliente: 'Marcos R.', servicio: 'Fade', estado: 'Confirmada', color: 'azul' },
  { hora: '12:00', iniciales: 'JL', cliente: 'Javier L.', servicio: 'Arreglo de barba', estado: 'Pendiente', color: 'rojo' },
  { hora: '16:00', iniciales: 'AT', cliente: 'Álvaro T.', servicio: 'Corte premium', estado: 'Confirmada', color: 'azul' },
  { hora: '17:30', iniciales: 'SD', cliente: 'Sergio D.', servicio: 'Corte + barba', estado: 'Confirmada', color: 'azul' },
]

export const serviciosMasReservados = [
  { nombre: 'Corte clásico', total: 48, porcentaje: 80 },
  { nombre: 'Fade', total: 32, porcentaje: 55 },
  { nombre: 'Corte + barba', total: 28, porcentaje: 48 },
  { nombre: 'Arreglo de barba', total: 16, porcentaje: 28 },
]

export const rendimientoBarberos = [
  { nombre: 'Diego Martín', servicios: 42, principales: 'Corte clásico, Fade', ocupacion: 92, proximoHueco: '10:30' },
  { nombre: 'Marcos Ruiz', servicios: 38, principales: 'Fade, Corte + barba', ocupacion: 85, proximoHueco: '11:00' },
  { nombre: 'Javier López', servicios: 35, principales: 'Corte clásico, Barba', ocupacion: 78, proximoHueco: '12:00' },
]

export const usuario = { nombre: 'Carlos Méndez', rol: 'Administrador', iniciales: 'CM' }
