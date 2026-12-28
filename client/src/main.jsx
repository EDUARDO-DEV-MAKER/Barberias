import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import Layout from './components/Layout'
import Inicio from './pages/Inicio'
import Login from './pages/Login'
import Seccion from './pages/Seccion'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="reservas" element={<Seccion titulo="Reservas" descripcion="Reservas y citas de la barbería." />} />
          <Route path="clientes" element={<Seccion titulo="Clientes" descripcion="Fichas, historial y clientes que no han vuelto." />} />
          <Route path="servicios" element={<Seccion titulo="Servicios" descripcion="Catálogo de servicios, precios y duración." />} />
          <Route path="equipo" element={<Seccion titulo="Equipo" descripcion="Barberos, horarios y descansos." />} />
          <Route path="agenda" element={<Seccion titulo="Agenda" descripcion="Calendario por barbero, vista de día y semana." />} />
          <Route path="marketing" element={<Seccion titulo="Marketing" descripcion="Recordatorios, reseñas y tarjeta de visitas." />} />
          <Route path="reportes" element={<Seccion titulo="Reportes" descripcion="Ventas, faltas y horas con más demanda." />} />
          <Route path="configuracion" element={<Seccion titulo="Configuración" descripcion="Datos del negocio, apariencia y reglas de citas." />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
