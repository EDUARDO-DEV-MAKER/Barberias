import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import Layout from './components/Layout'
import Login from './pages/Login'
import { modulos } from './modulos/registro'

// Las rutas salen del registro de módulos (modulos/registro.js).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          {modulos.map(({ ruta, componente: Componente }) => (
            <Route key={ruta} path={ruta} element={<Componente />} />
          ))}
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
