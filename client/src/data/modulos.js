// Datos de ejemplo para cada módulo de Etapa 1. Se reemplazarán por datos de la API.

// ---- Administrador (plataforma) ----
export const barberias = [
  { id: 1, nombre: 'Barbería Ejemplo 1', dueno: 'Nombre del dueño', telefono: '55 0000 0001', plan: 'Básico', vigenteHasta: '2026-03-03', mensualidad: 299, suspendida: false, alta: '2026-01-15' },
  { id: 2, nombre: 'Barbería Ejemplo 2', dueno: 'Nombre del dueño', telefono: '55 0000 0002', plan: 'Plus', vigenteHasta: '2026-01-30', mensualidad: 499, suspendida: false, alta: '2026-01-10' },
  { id: 3, nombre: 'Barbería Ejemplo 3', dueno: 'Nombre del dueño', telefono: '55 0000 0003', plan: 'Básico', vigenteHasta: '2025-12-10', mensualidad: 299, suspendida: false, alta: '2025-11-20' },
]

export const planesCatalogo = [
  { nombre: 'Básico', precio: 299, sucursales: 1, incluye: 'Agenda, reservas, caja y clientes sin cita' },
  { nombre: 'Plus', precio: 499, sucursales: 3, incluye: 'Todo lo del Básico más inventario, reportes y varias sucursales' },
]

export const usuariosPlataforma = [
  { id: 1, nombre: 'Carlos Méndez', correo: 'carlos@treslobos.com', rol: 'Dueño', barberia: 'Barbería Ejemplo 1', activo: true },
  { id: 2, nombre: 'Lucía Ortega', correo: 'lucia@ejemplo.com', rol: 'Recepción', barberia: 'Barbería Ejemplo 1', activo: true },
  { id: 3, nombre: 'Diego Martín', correo: 'diego@ejemplo.com', rol: 'Barbero', barberia: 'Barbería Ejemplo 2', activo: true },
  { id: 4, nombre: 'Javier López', correo: 'javier@ejemplo.com', rol: 'Barbero', barberia: 'Barbería Ejemplo 3', activo: false },
]

export const avisoPrivacidad = {
  version: '1.0',
  texto:
    'Tus datos personales se usan solo para operar tu cuenta y tus reservas. No los vendemos. Puedes pedir su corrección o eliminación en cualquier momento.',
  aceptaciones: 2,
  negocios: 3,
}

export const respaldos = [
  { fecha: '2026-01-27 03:00', tamano: '184 MB', estado: 'Correcto' },
  { fecha: '2026-01-26 03:00', tamano: '183 MB', estado: 'Correcto' },
  { fecha: '2026-01-25 03:00', tamano: '181 MB', estado: 'Correcto' },
]

// ---- Barbería ----
export const barberos = [
  { id: 1, nombre: 'Diego Martín', telefono: '55 1111 0001', comision: 50, sucursal: 'Centro', servicios: ['Corte clásico', 'Fade'], horario: 'Lun a Sáb, 09:00 a 19:00', activo: true },
  { id: 2, nombre: 'Marcos Ruiz', telefono: '55 1111 0002', comision: 45, sucursal: 'Centro', servicios: ['Fade', 'Corte + barba'], horario: 'Mar a Dom, 10:00 a 20:00', activo: true },
  { id: 3, nombre: 'Javier López', telefono: '55 1111 0003', comision: 50, sucursal: 'Centro', servicios: ['Corte clásico', 'Barba'], horario: 'Lun a Vie, 09:00 a 18:00', activo: true },
]

export const servicios = [
  { id: 1, nombre: 'Corte clásico', precio: 150, duracion: 30, activo: true },
  { id: 2, nombre: 'Fade', precio: 180, duracion: 40, activo: true },
  { id: 3, nombre: 'Corte + barba', precio: 250, duracion: 60, activo: true },
  { id: 4, nombre: 'Arreglo de barba', precio: 100, duracion: 20, activo: true },
  { id: 5, nombre: 'Corte premium', precio: 300, duracion: 60, activo: false },
]

export const clientesBarberia = [
  { id: 1, nombre: 'Diego M.', telefono: '55 2222 0001', visitas: 14, gasto: 2380, ultimaVisita: '2026-01-20', notas: 'Degradado bajo, navaja del 1', aceptaMensajes: true },
  { id: 2, nombre: 'Marcos R.', telefono: '55 2222 0002', visitas: 6, gasto: 900, ultimaVisita: '2026-01-14', notas: 'Fade alto, sin patillas', aceptaMensajes: true },
  { id: 3, nombre: 'Javier L.', telefono: '55 2222 0003', visitas: 2, gasto: 300, ultimaVisita: '2025-11-02', notas: '', aceptaMensajes: false },
  { id: 4, nombre: 'Álvaro T.', telefono: '55 2222 0004', visitas: 9, gasto: 2250, ultimaVisita: '2026-01-25', notas: 'Corte premium cada 3 semanas', aceptaMensajes: true },
]

export const citasDelDia = [
  { id: 1, hora: '09:00', barbero: 'Diego Martín', cliente: 'Diego M.', servicio: 'Corte clásico', estado: 'confirmada' },
  { id: 2, hora: '10:30', barbero: 'Diego Martín', cliente: 'Marcos R.', servicio: 'Fade', estado: 'confirmada' },
  { id: 3, hora: '12:00', barbero: 'Marcos Ruiz', cliente: 'Javier L.', servicio: 'Arreglo de barba', estado: 'pendiente' },
  { id: 4, hora: '16:00', barbero: 'Javier López', cliente: 'Álvaro T.', servicio: 'Corte premium', estado: 'confirmada' },
]

export const filaInicial = [
  { id: 1, nombre: 'Sergio D.', servicio: 'Corte + barba', barbero: 'Cualquiera', estado: 'esperando', llego: '11:12' },
  { id: 2, nombre: 'Ramiro P.', servicio: 'Corte clásico', barbero: 'Diego Martín', estado: 'en_servicio', llego: '11:20' },
]

export const cajaInicial = {
  abierta: true,
  fondo: 500,
  ventas: [
    { id: 1, concepto: 'Corte clásico', metodo: 'efectivo', monto: 150, propina: 20, barbero: 'Diego Martín' },
    { id: 2, concepto: 'Fade', metodo: 'tarjeta', monto: 180, propina: 0, barbero: 'Marcos Ruiz' },
    { id: 3, concepto: 'Arreglo de barba', metodo: 'efectivo', monto: 100, propina: 10, barbero: 'Javier López' },
  ],
  gastos: [{ id: 1, concepto: 'Toallas', monto: 80 }],
}

export const pagosComision = [{ barberoId: 1, monto: 300, fecha: '2026-01-15' }]

export const mensajesPendientes = [
  { id: 1, tipo: 'Recordatorio de cita', cliente: 'Diego M.', telefono: '5522220001', hora: '09:00', texto: 'Hola Diego, te recordamos tu cita en Tres Lobos hoy a las 09:00.' },
  { id: 2, tipo: 'Recordatorio de cita', cliente: 'Marcos R.', telefono: '5522220002', hora: '10:30', texto: 'Hola Marcos, te recordamos tu cita en Tres Lobos hoy a las 10:30.' },
]

export const ventasPorDia = [
  { dia: 'Lun 20', ventas: 1450, citas: 12 },
  { dia: 'Mar 21', ventas: 1820, citas: 15 },
  { dia: 'Mié 22', ventas: 1290, citas: 11 },
  { dia: 'Jue 23', ventas: 1990, citas: 17 },
  { dia: 'Vie 24', ventas: 2410, citas: 20 },
  { dia: 'Sáb 25', ventas: 2680, citas: 22 },
]

export const negocio = {
  nombre: 'Tres Lobos',
  slug: 'tres-lobos',
  telefono: '55 0000 0000',
  direccion: 'Av. Ejemplo 123, Centro',
  colorPrimario: '#dc2626',
  logoUrl: '',
  mensajeRecordatorio: 'Hola {cliente}, te recordamos tu cita en {negocio} el {fecha} a las {hora}.',
}
