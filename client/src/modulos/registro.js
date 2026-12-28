// Registro de módulos: funciona como el router. Cada módulo indica su ruta, su menú
// y las claves del Excel que cubre. El menú y las rutas de main.jsx salen de esta lista.
import {
  BarChart3, Building2, CalendarDays, Clock, CreditCard, House, KeyRound, LayoutDashboard,
  MessageSquare, Percent, Scissors, Settings, ShieldCheck, Users, UserRound, Wallet, Globe,
} from 'lucide-react'
import Agenda from './barberia/Agenda'
import Caja from './barberia/Caja'
import Clientes from './barberia/Clientes'
import Comisiones from './barberia/Comisiones'
import Configuracion from './barberia/Configuracion'
import Equipo from './barberia/Equipo'
import Fila from './barberia/Fila'
import Inicio from './barberia/Inicio'
import Mensajes from './barberia/Mensajes'
import Reportes from './barberia/Reportes'
import ReservasWeb from './barberia/ReservasWeb'
import Servicios from './barberia/Servicios'
import Barberias from './admin/Barberias'
import Mensualidades from './admin/Mensualidades'
import Planes from './admin/Planes'
import Seguridad from './admin/Seguridad'
import Tablero from './admin/Tablero'
import Usuarios from './admin/Usuarios'

export const grupos = { barberia: 'Barbería', plataforma: 'Plataforma (administrador)' }

// Un módulo se muestra si el usuario es administrador (grupo plataforma)
// o si su rol en la barbería está en `roles`.
export function modulosPara(sesion) {
  const { rol, esAdmin } = sesion.usuario
  return modulos.filter((m) =>
    m.grupo === 'plataforma' ? esAdmin : Boolean(rol && m.roles?.includes(rol)),
  )
}

export const modulos = [
  // Barbería
  { ruta: '/', roles: ['dueno','encargado','recepcion','barbero'], grupo: 'barberia', texto: 'Inicio', icono: House, fin: true, claves: ['B01'], componente: Inicio },
  { ruta: '/agenda', roles: ['dueno','encargado','recepcion','barbero'], grupo: 'barberia', texto: 'Agenda', icono: CalendarDays, claves: ['B02', 'B03', 'B04'], componente: Agenda },
  { ruta: '/fila', roles: ['dueno','encargado','recepcion'], grupo: 'barberia', texto: 'Clientes sin cita', icono: Clock, claves: ['B05'], componente: Fila },
  { ruta: '/reservas-web', roles: ['dueno','encargado','recepcion'], grupo: 'barberia', texto: 'Reservas en línea', icono: Globe, claves: ['B07', 'B08'], componente: ReservasWeb },
  { ruta: '/clientes', roles: ['dueno','encargado','recepcion'], grupo: 'barberia', texto: 'Clientes', icono: Users, claves: ['B10', 'B11'], componente: Clientes },
  { ruta: '/servicios', roles: ['dueno','encargado'], grupo: 'barberia', texto: 'Servicios', icono: Scissors, claves: ['B14'], componente: Servicios },
  { ruta: '/equipo', roles: ['dueno','encargado'], grupo: 'barberia', texto: 'Equipo', icono: UserRound, claves: ['B16', 'B17'], componente: Equipo },
  { ruta: '/caja', roles: ['dueno','encargado','recepcion'], grupo: 'barberia', texto: 'Caja y ventas', icono: Wallet, claves: ['B19', 'B20', 'B21', 'B22'], componente: Caja },
  { ruta: '/comisiones', roles: ['dueno','encargado'], grupo: 'barberia', texto: 'Comisiones', icono: Percent, claves: ['B25', 'B26'], componente: Comisiones },
  { ruta: '/mensajes', roles: ['dueno','encargado','recepcion'], grupo: 'barberia', texto: 'Recordatorios', icono: MessageSquare, claves: ['B32'], componente: Mensajes },
  { ruta: '/reportes', roles: ['dueno','encargado'], grupo: 'barberia', texto: 'Reportes', icono: BarChart3, claves: ['B36'], componente: Reportes },
  { ruta: '/configuracion', roles: ['dueno'], grupo: 'barberia', texto: 'Configuración', icono: Settings, claves: ['B45'], componente: Configuracion },
  // Plataforma (solo administrador)
  { ruta: '/admin/barberias', grupo: 'plataforma', texto: 'Barberías', icono: Building2, claves: ['A01', 'A02', 'A03'], componente: Barberias },
  { ruta: '/admin/planes', grupo: 'plataforma', texto: 'Planes', icono: LayoutDashboard, claves: ['A05'], componente: Planes },
  { ruta: '/admin/mensualidades', grupo: 'plataforma', texto: 'Mensualidades', icono: CreditCard, claves: ['A08', 'A09', 'A10'], componente: Mensualidades },
  { ruta: '/admin/usuarios', grupo: 'plataforma', texto: 'Usuarios y accesos', icono: KeyRound, claves: ['A13', 'A14', 'A15', 'A16'], componente: Usuarios },
  { ruta: '/admin/tablero', grupo: 'plataforma', texto: 'Ingresos del mes', icono: BarChart3, claves: ['A24'], componente: Tablero },
  { ruta: '/admin/seguridad', grupo: 'plataforma', texto: 'Seguridad', icono: ShieldCheck, claves: ['A27', 'A28'], componente: Seguridad },
]
