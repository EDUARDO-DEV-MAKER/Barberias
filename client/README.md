# Cliente: Barberías

Interfaz en React 19 con Vite.

## Comandos

```bash
npm install
npm run dev       # servidor de desarrollo en http://localhost:5173
npm run build     # genera la carpeta dist/
npm run preview   # sirve la carpeta dist/ para probarla
npm run lint      # revisa el código con ESLint
```

La API debe estar corriendo en `http://localhost:3000`. Consulta el README raíz para el orden de arranque.

## Estructura de `src/`

```
src/
├── main.jsx              Arranque y rutas (salen de modulos/registro.js)
├── config.js             Nombre y eslogan de la marca
├── formato.js            Formato de moneda
├── sesion.js             Sesión de demostración (se reemplaza por la API)
├── index.css             Tailwind y paleta del diseño
├── components/
│   ├── Layout.jsx        Barra lateral, encabezado y protección de rutas
│   └── ui.jsx            Tarjetas, badges, botones, campos
├── data/
│   ├── mock.js           Datos del panel de inicio
│   └── modulos.js        Datos de ejemplo de cada módulo
├── pages/
│   └── Login.jsx         Inicio de sesión
└── modulos/
    ├── registro.js       Lista de módulos: ruta, menú y claves del Excel
    ├── barberia/         Módulos de la barbería (Etapa 1 Arranque)
    └── admin/            Módulos de plataforma (Etapa 1 Arranque)
```

### Módulos de Etapa 1 y sus claves del Excel

| Ruta | Módulo | Claves |
|---|---|---|
| `/` | Inicio | B01 |
| `/agenda` | Agenda | B02, B03, B04 |
| `/fila` | Clientes sin cita | B05 |
| `/reservas-web` | Reservas en línea | B07, B08 |
| `/clientes` | Clientes | B10, B11 |
| `/servicios` | Servicios | B14 |
| `/equipo` | Equipo | B16, B17 |
| `/caja` | Caja y ventas | B19, B20, B21, B22 |
| `/comisiones` | Comisiones | B25, B26 |
| `/mensajes` | Recordatorios | B32 |
| `/reportes` | Reportes | B36 |
| `/configuracion` | Configuración | B45 |
| `/admin/barberias` | Barberías | A01, A02, A03 |
| `/admin/planes` | Planes | A05 |
| `/admin/mensualidades` | Mensualidades | A08, A09, A10 |
| `/admin/usuarios` | Usuarios y accesos | A13, A14, A15, A16 |
| `/admin/tablero` | Ingresos del mes | A24 |
| `/admin/seguridad` | Seguridad | A27, A28 |

Para agregar un módulo, crea su pantalla en `modulos/` y agrega una línea en `modulos/registro.js`. El menú y la ruta se generan solos.

### Seguridad del cliente

- El cliente **no guarda secretos**: no hay claves de API, contraseñas ni archivos `.env` en el repositorio.
- Los datos son de ejemplo. No hay datos reales de clientes en el código.
- El inicio de sesión es **solo de demostración**. Guardar la sesión en `localStorage` no es seguro: cualquier script de la página podría leerla. La autenticación real debe hacerse en el servidor, con cookies `httpOnly` y validación de `negocio_id` en cada consulta.
